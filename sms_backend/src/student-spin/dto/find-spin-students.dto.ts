import { Type } from 'class-transformer'
import { IsInt, IsPositive } from 'class-validator'

/** Students who can be picked from one class. */
export class FindSpinStudentsDto {
  @Type(() => Number)
  @IsInt()
  @IsPositive()
  class_id!: number
}
