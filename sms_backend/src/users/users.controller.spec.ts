import { Reflector } from '@nestjs/core';
import { Test, TestingModule } from '@nestjs/testing';
import { UsersController } from './users.controller';
import { UsersService } from './users.service';
import { UserPreferencesService } from './user-preferences.service';
import { ROLES_KEY } from '../auth/decorators/roles.decorator';
import { RoleId } from './entities/user.entity';

describe('UsersController', () => {
  let controller: UsersController;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [UsersController],
      providers: [
        { provide: UsersService, useValue: {} },
        { provide: UserPreferencesService, useValue: {} },
      ],
    }).compile();

    controller = module.get<UsersController>(UsersController);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });

  const rolesFor = (handler: unknown) =>
    new Reflector().get(ROLES_KEY, handler as () => unknown);

  it('leaves profile routes open to every signed-in user', () => {
    expect(rolesFor(controller.getMe)).toBeUndefined();
    expect(rolesFor(controller.updateMe)).toBeUndefined();
    expect(rolesFor(controller.getPreferences)).toBeUndefined();
    expect(rolesFor(controller.updatePreferences)).toBeUndefined();
  });

  it('restricts account management to admins', () => {
    expect(rolesFor(controller.findAll)).toEqual([RoleId.ADMIN]);
    expect(rolesFor(controller.create)).toEqual([RoleId.ADMIN]);
    expect(rolesFor(controller.update)).toEqual([RoleId.ADMIN]);
    expect(rolesFor(controller.remove)).toEqual([RoleId.ADMIN]);
    expect(rolesFor(controller.exportStudentCredentials)).toEqual([
      RoleId.ADMIN,
    ]);
    expect(rolesFor(controller.exportTeacherCredentials)).toEqual([
      RoleId.ADMIN,
    ]);
  });
});
