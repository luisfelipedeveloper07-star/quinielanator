import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { Match } from './match.schema';
import { CreateMatchDto, BulkWeekUploadDto, UpdateResultDto } from './dto';

@Injectable()
export class MatchesService {
  constructor(
    @InjectModel(Match.name) private readonly model: Model<Match>,
  ) {}

  create(dto: CreateMatchDto) {
    return this.model.create({
      ...dto,
      kickoff: new Date(dto.kickoff),
    });
  }

  findByWeek(weekId: string) {
    return this.model.find({ weekId }).sort({ kickoff: 1 });
  }

  /**
   * NEW: List all available weekIds (sorted)
   * Used by UI to compute accumulated leaderboard across all weeks.
   */
  async listWeeks(): Promise<string[]> {
    const weeks = (await this.model.distinct('weekId')) as string[];
    // sort: simple alphabetical works if weekId is like "2026-W01"
    return weeks.sort();
  }

  async bulkUploadWeek(weekId: string, dto: BulkWeekUploadDto) {
    // Replace week fixtures (simple MVP behavior)
    await this.model.deleteMany({ weekId });

    if (!dto.matches.length) {
      return { weekId, inserted: 0 };
    }

    const docs = dto.matches.map((m) => ({
      weekId,
      homeTeam: m.homeTeam.trim(),
      awayTeam: m.awayTeam.trim(),
      kickoff: new Date(m.kickoff),
      status: 'scheduled',
      score: null,
    }));

    const inserted = await this.model.insertMany(docs);
    return { weekId, inserted: inserted.length };
  }

  async updateResult(matchId: string, dto: UpdateResultDto) {
    const match = await this.model.findById(matchId);
    if (!match) {
      throw new NotFoundException('Match not found');
    }

    match.status = 'final';
    match.score = {
      home: dto.home,
      away: dto.away,
    };

    await match.save();
    return match;
  }

  /**
   * OPTIONAL NEW: Determine the "active week" with 24h rule.
   * Rule:
   * - Find the latest week that has matches.
   * - If ALL matches in current week are final, and the last kickoff ended 24h ago,
   *   then return next week if it exists.
   * For now, it returns a best-effort weekId.
   */
  async getActiveWeek(): Promise<{ weekId: string | null; reason: string }> {
    const weeks = await this.listWeeks();
    if (!weeks.length) return { weekId: null, reason: 'no_weeks' };

    // Choose the most recent week (sorted, last element)
    const currentWeek = weeks[weeks.length - 1];

    const matches = await this.model.find({ weekId: currentWeek }).sort({ kickoff: 1 }).lean();
    if (!matches.length) return { weekId: currentWeek, reason: 'week_has_no_matches' };

    const allFinal = matches.every((m: any) => m.status === 'final');
    if (!allFinal) return { weekId: currentWeek, reason: 'week_in_progress' };

    // Find latest kickoff in that week (best effort)
    const lastKickoff = matches.reduce((max: number, m: any) => {
      const t = new Date(m.kickoff).getTime();
      return t > max ? t : max;
    }, 0);

    const now = Date.now();
    const hoursSinceLastKickoff = (now - lastKickoff) / (1000 * 60 * 60);

    if (hoursSinceLastKickoff < 24) {
      return { weekId: currentWeek, reason: 'finished_but_waiting_24h' };
    }

    // If there's a "next week" already uploaded, use it (if present)
    // (In MVP, "next week" would be one after currentWeek in list if you keep both)
    const idx = weeks.indexOf(currentWeek);
    const nextWeek = idx >= 0 && idx < weeks.length - 1 ? weeks[idx + 1] : null;

    return { weekId: nextWeek ?? currentWeek, reason: nextWeek ? 'moved_to_next_week' : 'no_next_week_available' };
  }
}
