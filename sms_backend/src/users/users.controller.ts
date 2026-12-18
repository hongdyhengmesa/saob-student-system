import {
  Body,
  Controller,
  Delete,
  Get,
  Header,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  Put,
} from '@nestjs/common'

import { Throttle } from '@nestjs/throttler'

import { UsersService } from './users.service'
import { UpdatePreferencesDto } from './dto/update-preferences.dto'
import { UserPreferencesService } from './user-preferences.service'
import { CreateUserDto } from './dto/create-user.dto'
import { UpdateUserDto } from './dto/update-user.dto'
import { UpdateProfileDto } from './dto/update-profile.dto'
import { Roles, ADMIN_ROLES } from '../auth/decorators/roles.decorator'
import { CurrentUser } from '../auth/decorators/current-user.decorator'
import { UserEntity } from './entities/user.entity'

@Controller('users')
export class UsersController {
  constructor(
    private readonly usersService: UsersService,
    private readonly preferencesService: UserPreferencesService,
  ) {}

  // Profile routes are available to every signed-in user; they come before
  // `:id` so "me" is never parsed as an integer id.
  @Get('me')
  getMe(@CurrentUser() user: UserEntity) {
    return this.usersService.toSafeUser(user)
  }

  @Get('me/preferences')
  getPreferences(@CurrentUser() user: UserEntity) {
    return this.preferencesService.get(user.id)
  }

  @Put('me/preferences')
  updatePreferences(
    @CurrentUser() user: UserEntity,
    @Body() dto: UpdatePreferencesDto,
  ) {
    return this.preferencesService.update(user.id, dto)
  }

  @Patch('me')
  updateMe(
    @CurrentUser() user: UserEntity,
    @Body() dto: UpdateProfileDto,
  ) {
    return this.usersService.updateProfile(user.id, dto)
  }

  @Get()
  @Roles(...ADMIN_ROLES)
  findAll() {
    return this.usersService.findAll()
  }

  // One-time export of student login credentials. Each call resets existing
  // student account passwords, so it is throttled and admin-only.
  @Post('student-credentials')
  @Roles(...ADMIN_ROLES)
  @Throttle({ default: { limit: 3, ttl: 60_000 } })
  @Header('Cache-Control', 'no-store')
  exportStudentCredentials() {
    return this.usersService.exportStudentCredentials()
  }

  // One-time export of teacher login credentials. Each call resets existing
  // teacher account passwords, so it is throttled and admin-only.
  @Post('teacher-credentials')
  @Roles(...ADMIN_ROLES)
  @Throttle({ default: { limit: 3, ttl: 60_000 } })
  @Header('Cache-Control', 'no-store')
  exportTeacherCredentials() {
    return this.usersService.exportTeacherCredentials()
  }

  @Get(':id')
  @Roles(...ADMIN_ROLES)
  findOne(@Param('id', ParseIntPipe) id: number) {
    return this.usersService
      .findById(id)
      .then((user) => this.usersService.toSafeUser(user))
  }

  @Post()
  @Roles(...ADMIN_ROLES)
  create(@Body() createUserDto: CreateUserDto) {
    return this.usersService.create(createUserDto)
  }

  @Patch(':id')
  @Roles(...ADMIN_ROLES)
  update(
    @Param('id', ParseIntPipe) id: number,
    @Body() updateUserDto: UpdateUserDto,
  ) {
    return this.usersService.update(id, updateUserDto)
  }

  @Delete(':id')
  @Roles(...ADMIN_ROLES)
  remove(@Param('id', ParseIntPipe) id: number) {
    return this.usersService.remove(id)
  }
}
