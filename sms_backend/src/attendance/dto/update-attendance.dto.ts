import { IsString, IsIn, IsOptional, IsInt } from 'class-validator';

export class UpdateAttendanceDto {
  @IsOptional()
  @IsIn(['present', 'late', 'absent'])
  status?: string;

  @IsOptional()
  @IsString()
  checkInTime?: string;

  @IsOptional()
  @IsString()
  date?: string;

  @IsOptional()
  @IsInt()
  subjectId?: number;
}
