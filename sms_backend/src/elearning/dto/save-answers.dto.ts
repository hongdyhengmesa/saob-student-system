import { Type } from 'class-transformer'
import {
  ArrayMaxSize,
  IsArray,
  IsInt,
  Min,
  ValidateNested,
} from 'class-validator'

import { AttemptAnswerInputDto } from './attempt-answer-input.dto'

export class SaveAnswersDto {
  @IsArray()
  @ArrayMaxSize(100)
  @ValidateNested({ each: true })
  @Type(() => AttemptAnswerInputDto)
  answers!: AttemptAnswerInputDto[]
}
