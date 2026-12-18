import { IsNotEmpty, IsString, MaxLength } from 'class-validator'

export class CreateAnswerDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(5000)
  body!: string
}
