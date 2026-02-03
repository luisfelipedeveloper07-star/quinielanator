import { IsArray, IsBoolean, IsInt, IsNotEmpty, IsOptional, IsString, Min, ValidateNested } from 'class-validator';
import { Type } from 'class-transformer';

export class AdminPickItemDto {
  @IsString()
  @IsNotEmpty()
  matchId!: string;

  @IsInt()
  @Min(0)
  home!: number;

  @IsInt()
  @Min(0)
  away!: number;
}

export class AdminUserPicksDto {
  @IsString()
  @IsNotEmpty()
  userId!: string;

  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => AdminPickItemDto)
  picks!: AdminPickItemDto[];
}

export class AdminBulkWeekPicksDto {
  @IsOptional()
  @IsBoolean()
  overwrite?: boolean = true;

  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => AdminUserPicksDto)
  users!: AdminUserPicksDto[];
}
