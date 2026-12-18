import { Type } from 'class-transformer'
import {
  IsIn,
  IsInt,
  IsOptional,
  IsPositive,
} from 'class-validator'

import { COURSE_STATUSES } from './create-course.dto'

export class FindCoursesQueryDto {
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @IsPositive()
  subjectId?: number

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @IsPositive()
  classId?: number

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @IsPositive()
  semester?: number

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @IsPositive()
  year?: number

  @IsOptional()
  @IsIn(COURSE_STATUSES)
  status?: string
}
