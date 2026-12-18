import {
  Controller,
  Get,
  NotFoundException,
  Param,
  Post,
  Req,
  Res,
  UploadedFile,
  UseInterceptors,
} from '@nestjs/common'
import { FileInterceptor } from '@nestjs/platform-express'
import { Public } from '../auth/decorators/public.decorator'
import {
  ACADEMIC_MANAGER_ROLES,
  Roles,
  STUDENT_ROLES,
} from '../auth/decorators/roles.decorator'
import { CurrentUser } from '../auth/decorators/current-user.decorator'
import type { Request, Response } from 'express'

import { assertElearningManager } from './elearning-access'
import { MediaService, UploadedVideo } from './media.service'
import { UserEntity } from '../users/entities/user.entity'

@Controller('media')
export class MediaController {
  constructor(private readonly mediaService: MediaService) {}

  @Post('videos')
  @Roles(...ACADEMIC_MANAGER_ROLES)
  @UseInterceptors(FileInterceptor('file'))
  async upload(
    @UploadedFile() file: UploadedVideo | undefined,
    @CurrentUser() user: UserEntity,
  ) {
    assertElearningManager(user)
    return this.mediaService.upload(file)
  }

  @Post('documents')
  @Roles(...ACADEMIC_MANAGER_ROLES)
  @UseInterceptors(FileInterceptor('file'))
  async uploadDocument(
    @UploadedFile() file: UploadedVideo | undefined,
    @CurrentUser() user: UserEntity,
  ) {
    assertElearningManager(user)
    return this.mediaService.uploadDocument(file)
  }

  @Post('submissions')
  @Roles(...STUDENT_ROLES)
  @UseInterceptors(FileInterceptor('file'))
  async uploadSubmission(
    @UploadedFile() file: UploadedVideo | undefined,
  ) {
    return this.mediaService.uploadDocument(file)
  }
}

/** Native <video> elements cannot send an Authorization header. */
@Controller('media/lessons')
export class MediaStreamController {
  constructor(private readonly mediaService: MediaService) {}

  @Get(':file')
  @Public()
  async stream(
    @Param('file') file: string,
    @Req() req: Request,
    @Res() res: Response,
  ) {
    let media
    try {
      media = await this.mediaService.findForStream(file)
    } catch (error) {
      if (error instanceof NotFoundException) {
        res.status(404).json({ statusCode: 404, message: 'Video was not found' })
        return
      }
      throw error
    }

    const total = media.data.length
    res.setHeader('Content-Type', media.content_type)
    res.setHeader('Accept-Ranges', 'bytes')
    res.setHeader('Cache-Control', 'private, max-age=3600')

    const range = req.headers.range
    if (!range) {
      res.setHeader('Content-Length', String(total))
      res.send(media.data)
      return
    }

    const match = /^bytes=(\d*)-(\d*)$/.exec(range)
    if (!match) {
      res.status(416)
      res.setHeader('Content-Range', `bytes */${total}`)
      res.end()
      return
    }

    let start = match[1] ? Number(match[1]) : total - Number(match[2] || 0)
    let end = match[1] && match[2] ? Number(match[2]) : total - 1

    if (
      !Number.isFinite(start) ||
      !Number.isFinite(end) ||
      start < 0 ||
      start > end ||
      start >= total
    ) {
      res.status(416)
      res.setHeader('Content-Range', `bytes */${total}`)
      res.end()
      return
    }

    end = Math.min(end, total - 1)
    res.status(206)
    res.setHeader('Content-Range', `bytes ${start}-${end}/${total}`)
    res.setHeader('Content-Length', String(end - start + 1))
    res.send(media.data.subarray(start, end + 1))
  }
}
