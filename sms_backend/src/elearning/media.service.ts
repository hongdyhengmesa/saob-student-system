import { randomUUID } from 'node:crypto'

import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common'
import { InjectRepository } from '@nestjs/typeorm'
import { Repository } from 'typeorm'

import { LessonMedia } from './entities/lesson-media.entity'

/** The subset of the express multer file that upload handling needs. */
export interface UploadedVideo {
  buffer: Buffer
  mimetype: string
  size: number
}

const ALLOWED_TYPES: Record<string, string> = {
  'video/mp4': 'mp4',
  'video/webm': 'webm',
  'video/ogg': 'ogg',
  'video/quicktime': 'mov',
}

const ALLOWED_DOC_TYPES: Record<string, string> = {
  'application/pdf': 'pdf',
  'application/msword': 'doc',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document': 'docx',
  'application/vnd.ms-excel': 'xls',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet': 'xlsx',
  'application/vnd.ms-powerpoint': 'ppt',
  'application/vnd.openxmlformats-officedocument.presentationml.presentation': 'pptx',
  'text/plain': 'txt',
  'image/png': 'png',
  'image/jpeg': 'jpg',
  'image/webp': 'webp',
  'application/zip': 'zip',
}

const FILE_PATTERN = /^[0-9a-f-]{36}\.(mp4|webm|ogg|mov|pdf|doc|docx|xls|xlsx|ppt|pptx|txt|png|jpg|webp|zip)$/

function maxUploadBytes(): number {
  const configured = Number(process.env.MEDIA_MAX_UPLOAD_MB)
  const megabytes =
    Number.isFinite(configured) && configured > 0 ? configured : 50
  return megabytes * 1024 * 1024
}

@Injectable()
export class MediaService {
  constructor(
    @InjectRepository(LessonMedia)
    private readonly mediaRepository: Repository<LessonMedia>,
  ) {}

  async upload(file?: UploadedVideo) {
    if (!file?.buffer || !file.buffer.length) {
      throw new BadRequestException('A video file is required')
    }

    const extension = ALLOWED_TYPES[file.mimetype]
    if (!extension) {
      throw new BadRequestException(
        'Only mp4, webm, ogg and mov videos are supported',
      )
    }

    if (file.size > this.maxBytes) {
      throw new BadRequestException(
        `Video must be smaller than ${this.maxBytes / (1024 * 1024)} MB`,
      )
    }

    const filename = `${randomUUID()}.${extension}`
    const media = this.mediaRepository.create({
      filename,
      content_type: file.mimetype,
      size_bytes: file.size,
      data: file.buffer,
    })

    await this.mediaRepository.save(media)

    return {
      url: `/media/lessons/${filename}`,
      content_type: media.content_type,
      size_bytes: media.size_bytes,
    }
  }

  async uploadDocument(file?: UploadedVideo) {
    if (!file?.buffer || !file.buffer.length) {
      throw new BadRequestException('A file is required')
    }

    const extension = ALLOWED_DOC_TYPES[file.mimetype]
    if (!extension) {
      throw new BadRequestException(
        'Only pdf, doc/docx, xls/xlsx, ppt/pptx, txt, png, jpg, webp and zip files are supported',
      )
    }

    if (file.size > this.maxBytes) {
      throw new BadRequestException(
        `File must be smaller than ${this.maxBytes / (1024 * 1024)} MB`,
      )
    }

    const filename = `${randomUUID()}.${extension}`
    const media = this.mediaRepository.create({
      filename,
      content_type: file.mimetype,
      size_bytes: file.size,
      data: file.buffer,
    })

    await this.mediaRepository.save(media)

    return {
      url: `/media/lessons/${filename}`,
      name: (file as any).originalname || filename,
      content_type: media.content_type,
      size_bytes: media.size_bytes,
    }
  }

  /** Look up a video by its public filename, never by a caller-supplied path. */
  async findForStream(filename: string): Promise<LessonMedia> {
    if (!FILE_PATTERN.test(filename)) {
      throw new NotFoundException('Video was not found')
    }

    const media = await this.mediaRepository.findOne({
      where: { filename },
    })

    if (!media) {
      throw new NotFoundException('Video was not found')
    }

    return media
  }

  private readonly maxBytes = maxUploadBytes()
}
