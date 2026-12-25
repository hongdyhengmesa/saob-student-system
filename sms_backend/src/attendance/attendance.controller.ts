import {
  Controller,
  Get,
  Post,
  Put,
  Delete,
  Body,
  Param,
  ParseIntPipe,
  Query,
  HttpCode,
  Header,
  HttpStatus,
} from '@nestjs/common';

import { AttendanceService } from './attendance.service';
import { CreateAttendanceDto } from './dto/create-attendance.dto';
import { UpdateAttendanceDto } from './dto/update-attendance.dto';
import { AttendanceQrDto, LessonDto, StudentCheckInDto } from './dto/attendance-qr.dto';
import { CheckInDto } from './dto/check-in.dto';
import { MarkAttendanceDto } from './dto/mark-attendance.dto';
import { ResetAttendanceDto } from './dto/reset-attendance.dto';
import { Public } from '../auth/decorators/public.decorator';
import {
  ACADEMIC_MANAGER_ROLES,
  Roles,
} from '../auth/decorators/roles.decorator';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { UserEntity } from '../users/entities/user.entity';

@Controller('attendance')
export class AttendanceController {
  constructor(private readonly attendanceService: AttendanceService) {}

  @Public()
  @Get('policy')
  async getPolicy() {
    return this.attendanceService.getPolicy();
  }

  @Post()
  @Roles(...ACADEMIC_MANAGER_ROLES, 2)
  async create(@Body() createAttendanceDto: CreateAttendanceDto, @CurrentUser() user: UserEntity) {
    return this.attendanceService.create(createAttendanceDto, user);
  }

  @Get()
  async findAll() {
    return this.attendanceService.findAll();
  }

  @Get('class/:classId')
  async findByClass(
    @Param('classId', ParseIntPipe) classId: number,
    @Query('date') date?: string,
    @Query('subjectId') subjectId?: string,
  ) {
    return this.attendanceService.findByClass(classId, date, subjectId);
  }

  @Get('class/:classId/today')
  async getTodayAttendance(
    @Param('classId', ParseIntPipe) classId: number,
    @Query('subjectId') subjectId?: string,
  ) {
    return this.attendanceService.getTodayAttendanceByClass(classId, subjectId);
  }

  @Get('search')
  async search(
    @Query('classId', new ParseIntPipe({ optional: true })) classId?: number,
    @Query('query') query?: string,
    @Query('date') date?: string,
    @Query('subjectId') subjectId?: string,
  ) {
    return this.attendanceService.searchAttendance(classId, query, date, subjectId);
  }

  @Get('student/:studentId')
  async findByStudent(@Param('studentId', ParseIntPipe) studentId: number) {
    return this.attendanceService.findByStudent(studentId);
  }

  @Get('student/:studentId/history')
  async getStudentHistory(
    @Param('studentId', ParseIntPipe) studentId: number,
    @Query('limit', new ParseIntPipe({ optional: true })) limit?: number,
  ) {
    return this.attendanceService.getStudentAttendanceHistory(studentId, limit);
  }

  @Get('stats/global')
  async getGlobalStats(
    @Query('date') date?: string,
    @Query('subjectId') subjectId?: string,
  ) {
    return this.attendanceService.getGlobalStats(date, subjectId);
  }

  @Get('stats/class/:classId')
  async getClassStats(
    @Param('classId', ParseIntPipe) classId: number,
    @Query('date') date?: string,
    @Query('subjectId') subjectId?: string,
  ) {
    return this.attendanceService.getClassStats(classId, date, subjectId);
  }

  @Post('check-in/qr')
  @Roles(...ACADEMIC_MANAGER_ROLES, 2)
  @Header('Cache-Control', 'no-store')
  async issueQr(@Body() body: LessonDto, @CurrentUser() user: UserEntity) {
    return this.attendanceService.issueQr(body, user);
  }

  @Public()
  @Post('check-in/verify')
  @HttpCode(HttpStatus.OK)
  @Header('Cache-Control', 'no-store')
  async verifyQr(@Body() body: AttendanceQrDto) {
    return this.attendanceService.verifyQr(body);
  }

  @Public()
  @Post('check-in')
  // A whole class may share one public IP. Use the global 120/minute limit.
  @HttpCode(HttpStatus.OK)
  async checkIn(@Body() body: StudentCheckInDto) {
    return this.attendanceService.studentCheckIn(body);
  }

  @Post('check-in/staff')
  @Roles(...ACADEMIC_MANAGER_ROLES, 2)
  @HttpCode(HttpStatus.OK)
  async staffCheckIn(@Body() body: CheckInDto, @CurrentUser() user: UserEntity) {
    return this.attendanceService.staffCheckIn(body, user);
  }

  @Public()
  @Get('check-in/class/:classId')
  async getCheckInClassInfo(
    @Param('classId', ParseIntPipe) classId: number,
    @Query('subjectId') subjectId?: string,
  ) {
    return this.attendanceService.getCheckInClassInfo(classId, subjectId);
  }

  @Get(':id')
  async findOne(@Param('id', ParseIntPipe) id: number) {
    return this.attendanceService.findOne(id);
  }

  @Put(':id')
  @Roles(...ACADEMIC_MANAGER_ROLES, 2)
  async update(
    @Param('id', ParseIntPipe) id: number,
    @Body() updateDto: UpdateAttendanceDto,
    @CurrentUser() user: UserEntity,
  ) {
    return this.attendanceService.updateAttendance(id, updateDto, user);
  }

  @Post('mark/:studentId')
  @Roles(...ACADEMIC_MANAGER_ROLES, 2)
  async markAttendance(
    @Param('studentId', ParseIntPipe) studentId: number,
    @Body() body: MarkAttendanceDto,
    @CurrentUser() user: UserEntity,
  ) {
    return this.attendanceService.markAttendance(
      studentId,
      body.status,
      body.checkInTime,
      body.date,
      body.subjectId,
      user,
    );
  }

  @Post('bulk/:classId')
  @Roles(...ACADEMIC_MANAGER_ROLES, 2)
  async bulkMarkAttendance(
    @Param('classId', ParseIntPipe) classId: number,
    @Body() body: MarkAttendanceDto,
    @CurrentUser() user: UserEntity,
  ) {
    return this.attendanceService.bulkMarkAttendance(
      classId,
      body.status,
      body.checkInTime,
      body.date,
      body.subjectId,
      user,
    );
  }

  @Post('reset/:classId')
  @Roles(...ACADEMIC_MANAGER_ROLES, 2)
  async resetClassAttendance(
    @Param('classId', ParseIntPipe) classId: number,
    @Body() body: ResetAttendanceDto,
    @CurrentUser() user: UserEntity,
  ) {
    return this.attendanceService.resetClassAttendance(
      classId,
      body.date,
      body.subjectId,
      user,
    );
  }

  @Delete(':id')
  @Roles(...ACADEMIC_MANAGER_ROLES, 2)
  @HttpCode(HttpStatus.NO_CONTENT)
  async remove(@Param('id', ParseIntPipe) id: number, @CurrentUser() user: UserEntity) {
    return this.attendanceService.remove(id, user);
  }

  @Delete('date/:date')
  @Roles(...ACADEMIC_MANAGER_ROLES)
  async removeByDate(@Param('date') date: string) {
    return this.attendanceService.removeByDate(date);
  }
}
