import { IsEmail, IsNotEmpty, IsString, MaxLength, MinLength } from 'class-validator';

export class StudentRegisterDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(120)
  student_code!: string;

  @IsEmail()
  email!: string;

  @IsString()
  @IsNotEmpty()
  @MaxLength(80)
  phone!: string;

  @IsString()
  @IsNotEmpty()
  @MaxLength(120)
  username!: string;

  @IsString()
  @MinLength(8)
  password!: string;
}
