import { Transform } from 'class-transformer'
import { ArrayMaxSize, ArrayMinSize, IsArray, IsInt, Min } from 'class-validator'

export class AttachQuestionsDto {
  // JSON bodies already contain numbers, but form clients may send strings.
  @Transform(({ value }) =>
    Array.isArray(value) ? value.map((id) => Number(id)) : value,
  )
  @IsArray()
  @ArrayMinSize(1)
  @ArrayMaxSize(100)
  @IsInt({ each: true })
  @Min(1, { each: true })
  question_ids!: number[]
}
