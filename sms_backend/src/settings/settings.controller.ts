import {
  Body,
  Controller,
  Get,
  Param,
  ParseIntPipe,
  Patch,
} from '@nestjs/common'

import { SettingsService } from './settings.service'
import { UpdateSettingsDto } from './dto/update-settings.dto'
import { Roles } from '../auth/decorators/roles.decorator'
import { Public } from '../auth/decorators/public.decorator'

@Controller('settings')
export class SettingsController {
  constructor(
    private readonly settingsService: SettingsService,
  ) {}

  // Public, read-only school info for the landing and check-in pages.
  // Must be declared before `:id` so it isn't captured as an id param.
  @Public()
  @Get('public/info')
  findPublicInfo() {
    return this.settingsService.findPublicInfo()
  }

  @Get(':id')
  findOne(@Param('id', ParseIntPipe) id: number) {
    return this.settingsService.findOne(id)
  }

  @Patch(':id')
  @Roles(1)
  update(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateSettingsDto,
  ) {
    return this.settingsService.update(id, dto)
  }
}
