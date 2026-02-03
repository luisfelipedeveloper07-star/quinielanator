import { ApiProperty } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsNumber, Min } from 'class-validator';
import {
  IsArray,
  IsDateString,
  IsNotEmpty,
  IsString,
  ValidateNested,
} from 'class-validator';

export class CreateMatchDto {
  @ApiProperty()
  @IsString()
  weekId!: string;

  @ApiProperty()
  @IsString()
  homeTeam!: string;

  @ApiProperty()
  @IsString()
  awayTeam!: string;

  @ApiProperty()
  @IsDateString()
  kickoff!: string;
}

export class BulkMatchItemDto {
  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  homeTeam!: string;

  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  awayTeam!: string;

  @ApiProperty({ description: 'ISO date string' })
  @IsDateString()
  kickoff!: string;
}

export class BulkWeekUploadDto {
  @ApiProperty({ type: [BulkMatchItemDto] })
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => BulkMatchItemDto)
  matches!: BulkMatchItemDto[];
}

export class UpdateResultDto {
    @ApiProperty()
    @IsNumber()
    @Min(0)
    home!: number;
  
    @ApiProperty()
    @IsNumber()
    @Min(0)
    away!: number;
  }
