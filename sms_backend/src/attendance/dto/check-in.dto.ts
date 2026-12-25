import {
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  Matches,
  MaxLength,
  Min,
} from 'class-validator';

/** Authenticated staff scanning a student ID card. */
export class CheckInDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  studentCode!: string;

  @IsOptional()
  @IsInt()
  @Min(1)
  classId?: number;

  @IsOptional()
  @IsString()
  @Matches(/^\d{4}-\d{2}-\d{2}$/, {
    message: 'date must use the YYYY-MM-DD format',
  })
  date?: string;

  @IsOptional()
  @IsInt()
  @Min(1)
  subjectId?: number;
}
