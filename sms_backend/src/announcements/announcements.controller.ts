import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  Req,
} from '@nestjs/common';

import { AnnouncementsService } from './announcements.service';
import { CreateAnnouncementDto } from './dto/create-announcement.dto';
import { UpdateAnnouncementDto } from './dto/update-announcement.dto';
import { Public } from '../auth/decorators/public.decorator';
import { Roles } from '../auth/decorators/roles.decorator';

const ANNOUNCEMENT_MANAGER_ROLES = [1, 2, 4];

@Controller('announcements')
export class AnnouncementsController {
  constructor(private readonly announcementsService: AnnouncementsService) {}

  // Public read for the landing page. Declared before `:id`.
  @Public()
  @Get()
  findPublic() {
    return this.announcementsService.findPublic();
  }

  // Authenticated in-app feed (filtered by audience + read state).
  @Get('feed')
  findFeed(@Req() req: any) {
    return this.announcementsService.findFeed(req.user);
  }

  @Get('unread-count')
  unreadCount(@Req() req: any) {
    return this.announcementsService.unreadCount(req.user);
  }

  @Post('read-all')
  markAllRead(@Req() req: any) {
    return this.announcementsService.markAllRead(req.user);
  }

  // Admin/teacher management list (includes drafts and expired items).
  @Get('admin')
  @Roles(...ANNOUNCEMENT_MANAGER_ROLES)
  findAll() {
    return this.announcementsService.findAll();
  }

  @Get(':id')
  @Roles(...ANNOUNCEMENT_MANAGER_ROLES)
  findOne(@Param('id', ParseIntPipe) id: number) {
    return this.announcementsService.findOne(id);
  }

  @Post()
  @Roles(...ANNOUNCEMENT_MANAGER_ROLES)
  create(@Body() dto: CreateAnnouncementDto) {
    return this.announcementsService.create(dto);
  }

  @Post(':id/read')
  markRead(@Param('id', ParseIntPipe) id: number, @Req() req: any) {
    return this.announcementsService.markRead(id, req.user);
  }

  @Patch(':id')
  @Roles(...ANNOUNCEMENT_MANAGER_ROLES)
  update(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateAnnouncementDto,
  ) {
    return this.announcementsService.update(id, dto);
  }

  @Delete(':id')
  @Roles(...ANNOUNCEMENT_MANAGER_ROLES)
  remove(@Param('id', ParseIntPipe) id: number) {
    return this.announcementsService.remove(id);
  }
}
