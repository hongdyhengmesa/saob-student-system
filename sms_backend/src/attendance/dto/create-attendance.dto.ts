import { IsInt, IsNotEmpty, IsString, IsIn, IsOptional } from 'class-validator';

export class CreateAttendanceDto {
  @IsInt()
  @IsNotEmpty()
  studentId!: number;

  @IsString()
  @IsNotEmpty()
  @IsIn(['present', 'late', 'absent'])
  status!: string;

  @IsString()
  @IsOptional()
  checkInTime?: string;

  @IsString()
  @IsNotEmpty()
  date!: string; // Format: YYYY-MM-DD

  @IsOptional()
  @IsInt()
  subjectId?: number;
}
