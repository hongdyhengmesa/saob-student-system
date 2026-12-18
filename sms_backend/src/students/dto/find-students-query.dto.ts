import { Type } from 'class-transformer'
import {
  IsIn,
  IsInt,
  IsOptional,
  IsString,
  Max,
  Min,
} from 'class-validator'

export const STUDENT_SORTABLE_FIELDS = [
  'id',
  'student_code',
  'first_name',
  'last_name',
  'email',
  'class_id',
  'gpa',
  'status',
] as const

export class FindStudentsQueryDto {
  @IsOptional()
  @IsString()
  search?: string

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  class_id?: number

  @IsOptional()
  @IsString()
  status?: string

  @IsOptional()
  @IsIn(STUDENT_SORTABLE_FIELDS)
  sort?: (typeof STUDENT_SORTABLE_FIELDS)[number]

  @IsOptional()
  @IsIn(['ASC', 'DESC'])
  order?: 'ASC' | 'DESC'

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page?: number

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100)
  limit?: number
}
