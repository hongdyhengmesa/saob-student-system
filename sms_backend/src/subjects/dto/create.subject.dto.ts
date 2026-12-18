import {
  IsString,
  IsNumber,
  IsOptional,
  Min,
} from 'class-validator'

export class CreateSubjectDto {

  @IsString()
  name!: string

  @IsOptional()
  @IsString()
  name_kh?: string

  @IsString()
  code!: string

  @IsString()
  category!: string

  @IsString()
  grade_level!: string

  @IsString()
  teacher!: string

  @IsNumber()
  enrolled!: number

  @IsNumber()
  avg!: number

  @IsString()
  emoji!: string

  @IsOptional()
  @IsString()
  description?: string

  @IsOptional()
  @IsNumber()
  @Min(0)
  credit_hours?: number

}