import { Body, Controller, Get, Post, Query, Param, Patch } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { MatchesService } from './matches.service';
import { CreateMatchDto } from './dto';
import { BulkWeekUploadDto, UpdateResultDto } from './dto';

@ApiTags('matches')
@Controller('matches')
export class MatchesController {
  constructor(private readonly service: MatchesService) { }

  @Get('/health')
  health() {
    return { ok: true };
  }

  @Post()
  create(@Body() dto: CreateMatchDto) {
    return this.service.create(dto);
  }

  @Get()
  list(@Query('weekId') weekId: string) {
    return this.service.findByWeek(weekId);
  }

  @Post('/weeks/:weekId/bulk')
  bulkWeek(
    @Param('weekId') weekId: string,
    @Body() dto: BulkWeekUploadDto
  ) {
    return this.service.bulkUploadWeek(weekId, dto);
  }

  @Patch('/:matchId/result')
  updateResult(
    @Param('matchId') matchId: string,
    @Body() dto: UpdateResultDto,
  ) {
    return this.service.updateResult(matchId, dto);
  }

  @Get('/weeks')
  listWeeks() {
    return this.service.listWeeks();
  }
  
  // opcional
  @Get('/active-week')
  activeWeek() {
    return this.service.getActiveWeek();
  }
}
