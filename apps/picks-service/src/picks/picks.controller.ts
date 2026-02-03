import {
  Body,
  Controller,
  Get,
  Headers,
  Param,
  Post,
  Req,
  UseGuards,
  UnauthorizedException,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { PicksService } from './picks.service';
import { SubmitPicksDto } from './dto';
import { Auth0JwtGuard } from '../auth0.guard';
import { AdminBulkWeekPicksDto } from './admin-bulk.dto';

const CLAIM =
  process.env.MONGO_USER_ID_CLAIM || 'https://felipe-dev.com/quinielanator/mongo_user_id';

@ApiTags('picks')
@Controller('picks')
export class PicksController {
  constructor(private readonly service: PicksService) { }

  @Get('/health')
  health() {
    return { ok: true };
  }

  @ApiBearerAuth()
  @UseGuards(Auth0JwtGuard)
  @Post('/weeks/:weekId')
  submit(@Param('weekId') weekId: string, @Req() req: any, @Body() dto: SubmitPicksDto) {
    const userId = req.user?.[CLAIM];
    if (!userId) throw new UnauthorizedException(`Token sin claim: ${CLAIM}`);
    return this.service.submitWeekPicks(weekId, String(userId), dto);
  }

  @ApiBearerAuth()
  @UseGuards(Auth0JwtGuard)
  @Get('/weeks/:weekId/me')
  myPicks(@Param('weekId') weekId: string, @Req() req: any) {
    const userId = req.user?.[CLAIM];
    if (!userId) throw new UnauthorizedException(`Token sin claim: ${CLAIM}`);
    return this.service.getMyWeekPicks(weekId, String(userId));
  }

  @ApiBearerAuth()
  @UseGuards(Auth0JwtGuard)
  @Get('/weeks/:weekId')
  allPicksForWeek(@Param('weekId') weekId: string) {
    // Para tu quiniela entre amigos está bien que todos vean picks.
    // (Luego lo podemos restringir por “liga” o por status de partido)
    return this.service.getAllWeekPicks(weekId);
  }

  @Get('/internal/weeks/:weekId')
  allWeek(@Param('weekId') weekId: string) {
    return this.service.getAllWeekPicks(weekId);
  }

  @Post('/internal/weeks/:weekId/bulk')
  async adminBulkWeek(
    @Param('weekId') weekId: string,
    @Headers('x-admin-secret') secret: string | undefined,
    @Body() dto: AdminBulkWeekPicksDto,
  ) {
    if (!process.env.ADMIN_SECRET) {
      throw new UnauthorizedException('ADMIN_SECRET not configured');
    }
    if (!secret || secret !== process.env.ADMIN_SECRET) {
      throw new UnauthorizedException('Invalid admin secret');
    }

    return this.service.adminUpsertWeekPicks(weekId, dto);
  }
}
