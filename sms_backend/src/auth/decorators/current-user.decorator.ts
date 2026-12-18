import { createParamDecorator, ExecutionContext } from '@nestjs/common'

/**
 * Inject the authenticated user (set by the JWT strategy) into a handler.
 */
export const CurrentUser = createParamDecorator(
  (data: string | undefined, context: ExecutionContext) => {
    const request = context.switchToHttp().getRequest()
    return data ? request.user?.[data] : request.user
  },
)
