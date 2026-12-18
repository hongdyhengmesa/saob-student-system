import { SetMetadata } from '@nestjs/common'

export const IS_PUBLIC_KEY = 'isPublic'

/**
 * Mark a route as publicly accessible so the global JWT guard skips it.
 */
export const Public = () => SetMetadata(IS_PUBLIC_KEY, true)
