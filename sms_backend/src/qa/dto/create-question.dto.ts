import { Type } from 'class-transformer'
import {
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsPositive,
  IsString,
  MaxLength,
  MinLength,
} from 'class-validator'

export class CreateQuestionDto {
  @Type(() => Number)
  @IsInt()
  @IsPositive()
  subject_id!: number

  @IsString()
  @MinLength(3)
  @MaxLength(200)
  title!: string

  @IsString()
  @IsNotEmpty()
  @MaxLength(5000)
  body!: string

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @IsPositive()
  course_id?: number

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @IsPositive()
  lesson_id?: number
}
