import { Type } from 'class-transformer'
import {
  ArrayMaxSize,
  ArrayMinSize,
  IsArray,
  IsIn,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
  ValidateNested,
} from 'class-validator'

import { QuestionOptionInputDto } from './question-option.dto'

export const QUESTION_TYPES = [
  'single_choice',
  'multiple_choice',
  'long_answer',
] as const

export class CreateQuestionDto {
  @Type(() => Number)
  @IsInt()
  @Min(1)
  course_id!: number

  @IsOptional()
  @IsIn(QUESTION_TYPES)
  type?: string

  @IsString()
  @IsNotEmpty()
  @MaxLength(2000)
  prompt!: string

  @IsOptional()
  @IsString()
  @MaxLength(4000)
  expected_answer?: string | null

  /** Reference note such as a formula; shown to students while answering. */
  @IsOptional()
  @IsString()
  @MaxLength(2000)
  formula_note?: string | null

  @IsOptional()
  @IsString()
  @MaxLength(1000)
  explanation?: string | null

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100)
  points?: number

  @IsOptional()
  @IsArray()
  @ArrayMinSize(2)
  @ArrayMaxSize(8)
  @ValidateNested({ each: true })
  @Type(() => QuestionOptionInputDto)
  options?: QuestionOptionInputDto[]
}
