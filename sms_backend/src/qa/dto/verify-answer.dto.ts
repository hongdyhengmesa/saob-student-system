import { IsBoolean } from 'class-validator'

export class VerifyAnswerDto {
  @IsBoolean()
  verified!: boolean
}
