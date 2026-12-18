import {
  IsString,
  IsInt,
  IsOptional,
  Min,
  Max,
} from 'class-validator'

import { Type } from 'class-transformer'

export class FindScoresQueryDto {
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(12)
  month?: number

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(2)
  semester?: number

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(2000)
  @Max(2100)
  year?: number

  @IsOptional()
  @IsString()
  class_name?: string

  @IsOptional()
  @IsString()
  search?: string
}
