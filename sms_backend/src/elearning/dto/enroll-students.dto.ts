import { Transform } from 'class-transformer'
import {
  ArrayNotEmpty,
  IsArray,
  IsInt,
  IsPositive,
} from 'class-validator'

export class EnrollStudentsDto {
  // JSON bodies already contain numbers, but form clients may send strings.
  @Transform(({ value }) =>
    Array.isArray(value) ? value.map((id) => Number(id)) : value,
  )
  @IsArray()
  @ArrayNotEmpty()
  @IsInt({ each: true })
  @IsPositive({ each: true })
  student_ids!: number[]
}
