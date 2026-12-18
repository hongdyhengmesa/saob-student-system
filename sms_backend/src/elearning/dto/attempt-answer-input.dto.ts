import { Type } from 'class-transformer'
import {
  ArrayMaxSize,
  IsArray,
  IsInt,
  IsOptional,
  IsString,
  MaxLength,
  Min,
} from 'class-validator'

export class AttemptAnswerInputDto {
  @Type(() => Number)
  @IsInt()
  @Min(1)
  question_id!: number

  /** Single-choice answer. */
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  option_id?: number

  /** Multiple-choice answer; ids are sent as one array per question. */
  @IsOptional()
  @IsArray()
  @ArrayMaxSize(8)
  @Type(() => Number)
  @IsInt({ each: true })
  @Min(1, { each: true })
  option_ids?: number[]

  /** Long-answer response. */
  @IsOptional()
  @IsString()
  @MaxLength(10000)
  answer_text?: string
}
