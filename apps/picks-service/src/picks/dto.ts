import { ApiProperty } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsArray, IsNotEmpty, IsNumber, IsString, Min, ValidateNested } from 'class-validator';

export class PickItemDto {
  @ApiProperty() @IsString() @IsNotEmpty()
  matchId!: string;

  @ApiProperty() @IsNumber() @Min(0)
  home!: number;

  @ApiProperty() @IsNumber() @Min(0)
  away!: number;
}

export class SubmitPicksDto {
  @ApiProperty({ type: [PickItemDto] })
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => PickItemDto)
  picks!: PickItemDto[];
}
