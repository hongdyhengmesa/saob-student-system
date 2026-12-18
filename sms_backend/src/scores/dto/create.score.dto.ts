import {
  IsString,
  IsNumber,
  IsInt,
  IsOptional,
  IsPositive,
  ValidateIf,
  Min,
  Max,
} from 'class-validator'

import { Type } from 'class-transformer'

export class CreateScoreDto {
  // Link the result to an enrolled student. When supplied, the service fills
  // in the name, class and gender from the student record.
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @IsPositive()
  student_id?: number

  @ValidateIf((dto: CreateScoreDto) => dto.student_id == null)
  @IsString()
  student_name?: string

  @ValidateIf((dto: CreateScoreDto) => dto.student_id == null)
  @IsString()
  class_name?: string

  @ValidateIf((dto: CreateScoreDto) => dto.student_id == null)
  @IsString()
  gender?: string

  // ======================
  // PERIOD
  // ======================

  // 1 = January ... 12 = December
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(12)
  month!: number

  // Defaults to the current year when omitted
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(2000)
  @Max(2100)
  year?: number

  // ======================
  // SUBJECTS
  // ======================

  // 100 in grades 7, 8 and 9; 50 otherwise. Service applies grade-aware max.
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  @Max(100)
  math!: number

  // 100 in grades 7, 8 and 9; 50 otherwise. Service applies grade-aware max.
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  @Max(100)
  khmer!: number

  // 50 in every grade.
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  @Max(50)
  physics!: number

  @Type(() => Number)
  @IsNumber()
  @Min(0)
  @Max(50)
  chemistry!: number

  // Biology, Geography, History and Chemistry are out of 35 in Grade 9 (50 otherwise).
  // DTO bound stays 50 (highest across grades); service applies grade-aware max.
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  @Max(50)
  biology!: number

  @Type(() => Number)
  @IsNumber()
  @Min(0)
  @Max(50)
  geography!: number

  @Type(() => Number)
  @IsNumber()
  @Min(0)
  @Max(50)
  history!: number

  @Type(() => Number)
  @IsNumber()
  @Min(0)
  @Max(50)
  english!: number
}
