import { Reflector } from '@nestjs/core'
import { Test, TestingModule } from '@nestjs/testing'

import { MaintenanceController } from './maintenance.controller'
import { MaintenanceService } from './maintenance.service'
import { IS_PUBLIC_KEY } from '../auth/decorators/public.decorator'
import { ROLES_KEY } from '../auth/decorators/roles.decorator'
import { RoleId } from '../users/entities/user.entity'

describe('MaintenanceController', () => {
  let controller: MaintenanceController
  const reflector = new Reflector()

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [MaintenanceController],
      providers: [{ provide: MaintenanceService, useValue: {} }],
    }).compile()

    controller = module.get(MaintenanceController)
  })

  it('keeps the status endpoint public', () => {
    expect(reflector.get(IS_PUBLIC_KEY, controller.getStatus)).toBe(true)
  })

  it('restricts the runtime toggle to admins', () => {
    expect(reflector.get(ROLES_KEY, controller.update)).toEqual([RoleId.ADMIN])
  })
})
