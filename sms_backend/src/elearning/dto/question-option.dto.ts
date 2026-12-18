import { Type } from 'class-transformer'
import {
  IsBoolean,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  MaxLength,
  Min,
} from 'class-validator'

/** One option of a single- or multiple-choice question. */
export class QuestionOptionInputDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(500)
  label!: string

  @IsBoolean()
  is_correct!: boolean

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  sort_order?: number
}
