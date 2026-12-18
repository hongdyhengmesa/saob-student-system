import { Type } from 'class-transformer'
import {
  IsIn,
  IsInt,
  IsOptional,
  IsString,
  Max,
  Min,
} from 'class-validator'

export const TEACHER_SORTABLE_FIELDS = [
  'id',
  'first_name',
  'last_name',
  'email',
  'position',
  'main_subject',
  'created_at',
] as const

export class FindTeachersQueryDto {
  @IsOptional()
  @IsString()
  search?: string

  @IsOptional()
  @IsString()
  main_subject?: string

  @IsOptional()
  @IsIn(TEACHER_SORTABLE_FIELDS)
  sort?: (typeof TEACHER_SORTABLE_FIELDS)[number]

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
