import { ExecutionContext, ForbiddenException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';

import { RolesGuard } from './roles.guard';
import { RoleId } from '../../users/entities/user.entity';

describe('RolesGuard', () => {
  const createContext = (user?: { role_id: number }) =>
    ({
      getHandler: () => () => undefined,
      getClass: () => class TestController {},
      switchToHttp: () => ({
        getRequest: () => ({ user }),
      }),
    }) as unknown as ExecutionContext;

  const createGuard = (isPublic: boolean, roles?: number[]) => {
    const reflector = {
      getAllAndOverride: jest.fn((key: string) =>
        key === 'isPublic' ? isPublic : roles,
      ),
    };

    return new RolesGuard(reflector as unknown as Reflector);
  };

  it('allows public routes even when a controller declares roles', () => {
    const guard = createGuard(true, [RoleId.ADMIN]);

    expect(guard.canActivate(createContext())).toBe(true);
  });

  it('allows an academic manager with the head teacher role', () => {
    const guard = createGuard(false, [RoleId.ADMIN, RoleId.HEAD_TEACHER]);

    expect(
      guard.canActivate(createContext({ role_id: RoleId.HEAD_TEACHER })),
    ).toBe(true);
  });

  it('rejects a teacher from academic manager routes', () => {
    const guard = createGuard(false, [RoleId.ADMIN, RoleId.HEAD_TEACHER]);

    expect(() =>
      guard.canActivate(createContext({ role_id: RoleId.TEACHER })),
    ).toThrow(ForbiddenException);
  });
});
