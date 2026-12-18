import { Module } from '@nestjs/common'
import { TypeOrmModule } from '@nestjs/typeorm'

import { UsersController } from './users.controller'
import { UsersService } from './users.service'
import { UserPreferencesService } from './user-preferences.service'
import { UserEntity } from './entities/user.entity'
import { UserPreferences } from './entities/user-preferences.entity'
import { Student } from '../students/entities/student.entity'
import { Teacher } from '../teachers/entities/teacher.entity'

@Module({
  imports: [
    TypeOrmModule.forFeature([UserEntity, UserPreferences, Student, Teacher]),
  ],
  controllers: [UsersController],
  providers: [UsersService, UserPreferencesService],
  exports: [UsersService],
})
export class UsersModule {}
