import { BadRequestException, NotFoundException } from '@nestjs/common'
import { Repository } from 'typeorm'

import { LessonMedia } from './entities/lesson-media.entity'
import { MediaService } from './media.service'

const video = (mimetype: string, size = 1024) => ({
  mimetype,
  size,
  buffer: Buffer.from('video bytes'),
})

describe('MediaService', () => {
  let service: MediaService
  let repository: {
    create: jest.Mock
    save: jest.Mock
    findOne: jest.Mock
  }

  beforeEach(() => {
    repository = {
      create: jest.fn((values) => values),
      save: jest.fn().mockResolvedValue(undefined),
      findOne: jest.fn().mockResolvedValue(null),
    }
    service = new MediaService(repository as unknown as Repository<LessonMedia>)
    jest.clearAllMocks()
  })

  it('stores an accepted video in the database under a random media path', async () => {
    const result = await service.upload(video('video/mp4'))

    expect(result).toMatchObject({
      content_type: 'video/mp4',
      size_bytes: 1024,
    })
    expect(result.url).toMatch(/^\/media\/lessons\/[0-9a-f-]{36}\.mp4$/)
    expect(repository.create).toHaveBeenCalledWith(
      expect.objectContaining({
        content_type: 'video/mp4',
        data: Buffer.from('video bytes'),
        size_bytes: 1024,
      }),
    )
    expect(repository.save).toHaveBeenCalledTimes(1)
  })

  it('rejects unsupported types and missing files', async () => {
    await expect(service.upload(video('text/html'))).rejects.toBeInstanceOf(
      BadRequestException,
    )
    await expect(service.upload(undefined)).rejects.toBeInstanceOf(
      BadRequestException,
    )
  })

  it('rejects files above the configured limit', async () => {
    const previous = process.env.MEDIA_MAX_UPLOAD_MB
    process.env.MEDIA_MAX_UPLOAD_MB = '0.001'
    const limited = new MediaService(
      repository as unknown as Repository<LessonMedia>,
    )

    await expect(
      limited.upload(video('video/mp4', 2 * 1024)),
    ).rejects.toBeInstanceOf(BadRequestException)

    if (previous === undefined) delete process.env.MEDIA_MAX_UPLOAD_MB
    else process.env.MEDIA_MAX_UPLOAD_MB = previous
  })

  it('only resolves random upload names from the database', async () => {
    await expect(service.findForStream('../secrets.env')).rejects.toBeInstanceOf(
      NotFoundException,
    )
    await expect(
      service.findForStream('123e4567-e89b-12d3-a456-426614174000.mp4'),
    ).rejects.toBeInstanceOf(NotFoundException)

    const stored = {
      filename: '123e4567-e89b-12d3-a456-426614174000.mp4',
      content_type: 'video/mp4',
      data: Buffer.from('video bytes'),
      size_bytes: 11,
      created_at: new Date(),
    }
    repository.findOne.mockResolvedValueOnce(stored)

    await expect(
      service.findForStream(stored.filename),
    ).resolves.toBe(stored)
    expect(repository.findOne).toHaveBeenCalledWith({
      where: { filename: stored.filename },
    })
  })
})
