import { Controller, Get, Param } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { ScoreboardService } from './scoreboard.service';

@ApiTags('scoreboard')
@Controller('scoreboard')
export class ScoreboardController {
  constructor(private readonly service: ScoreboardService) {}

  @Get('/health')
  health() {
    return { ok: true };
  }

  @Get('/weeks/:weekId')
  week(@Param('weekId') weekId: string) {
    return this.service.getWeekLeaderboard(weekId);
  }
}
