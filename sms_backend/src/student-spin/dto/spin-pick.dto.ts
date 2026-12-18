import { Type } from 'class-transformer'
import { IsInt, IsOptional, IsPositive } from 'class-validator'

/**
 * `exclude_id` avoids picking the same student twice in a row when the class
 * has more than one eligible student.
 */
export class SpinPickDto {
  @Type(() => Number)
  @IsInt()
  @IsPositive()
  class_id!: number

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @IsPositive()
  exclude_id?: number
}
