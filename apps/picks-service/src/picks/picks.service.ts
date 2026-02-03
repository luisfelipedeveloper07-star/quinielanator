import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { Pick } from './pick.schema';
import { SubmitPicksDto } from './dto';
import { AdminBulkWeekPicksDto } from './admin-bulk.dto';

@Injectable()
export class PicksService {
  constructor(@InjectModel(Pick.name) private readonly model: Model<Pick>) { }

  async submitWeekPicks(weekId: string, userId: string, dto: SubmitPicksDto) {
    await Promise.all(
      dto.picks.map((p) =>
        this.model.updateOne(
          { weekId, matchId: p.matchId, userId },
          { $set: { guess: { home: p.home, away: p.away } } },
          { upsert: true },
        ),
      ),
    );

    return { ok: true, weekId, userId, count: dto.picks.length };
  }

  getMyWeekPicks(weekId: string, userId: string) {
    return this.model.find({ weekId, userId }).lean();
  }

  getAllWeekPicks(weekId: string) {
    return this.model.find({ weekId }).lean();
  }

  async adminUpsertWeekPicks(weekId: string, dto: AdminBulkWeekPicksDto) {
    const overwrite = dto.overwrite ?? true;

    const ops = dto.users.flatMap((u) =>
      u.picks.map((p) => ({
        updateOne: {
          filter: { weekId, userId: u.userId, matchId: p.matchId },
          update: {
            $set: {
              weekId,
              userId: u.userId,
              matchId: p.matchId,
              guess: { home: p.home, away: p.away },
              updatedAt: new Date(),
            },
            $setOnInsert: { createdAt: new Date() },
          },
          upsert: true,
        },
      })),
    );

    if (!ops.length) return { weekId, upserted: 0 };

    // Si overwrite=false, solo crear si NO existe (no tocar existentes)
    if (!overwrite) {
      // versión simple: filtra por existencia (más lenta, pero OK para pocos usuarios)
      let upserted = 0;
      for (const u of dto.users) {
        for (const p of u.picks) {
          const exists = await this.model.exists({ weekId, userId: u.userId, matchId: p.matchId });
          if (exists) continue;
          await this.model.create({
            weekId,
            userId: u.userId,
            matchId: p.matchId,
            guess: { home: p.home, away: p.away },
          });
          upserted++;
        }
      }
      return { weekId, upserted, overwrite: false };
    }

    const res = await this.model.bulkWrite(ops, { ordered: false });
    return {
      weekId,
      overwrite: true,
      matched: res.matchedCount ?? 0,
      modified: res.modifiedCount ?? 0,
      upserted: res.upsertedCount ?? 0,
    };
  }
}
