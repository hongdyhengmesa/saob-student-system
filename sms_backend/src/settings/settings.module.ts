import { Module } from '@nestjs/common'
import { TypeOrmModule } from '@nestjs/typeorm'

import { SettingsController } from './settings.controller'
import { SettingsService } from './settings.service'
import { SchoolSetting } from './entities/school-setting.entity'

@Module({
  imports: [
    TypeOrmModule.forFeature([SchoolSetting]),
  ],
  controllers: [SettingsController],
  providers: [SettingsService],
})
export class SettingsModule {}
