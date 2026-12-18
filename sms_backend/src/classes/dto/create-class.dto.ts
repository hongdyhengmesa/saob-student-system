import {
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
  Max,
  Min,
} from 'class-validator'

import {
  Transform,
  Type,
} from 'class-transformer'

const toStringValue = ({ value }: { value: unknown }) =>
  value === null || value === undefined
    ? value
    : String(value)

export class CreateClassDto {

  @IsString()
  @IsNotEmpty()
  name!: string

  @IsString()
  @IsNotEmpty()
  @Transform(toStringValue)
  grade_level!: string

  @IsOptional()
  @IsString()
  @Transform(toStringValue)
  teacher?: string

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  students?: number

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(1)
  capacity?: number

  @IsOptional()
  @IsString()
  room?: string

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  @Max(4)
  gpa?: number

  @IsOptional()
  @IsString()
  status?: string

}
