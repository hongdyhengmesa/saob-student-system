import { Test, TestingModule } from '@nestjs/testing'

import {
  ElearningController,
  LessonsController,
} from './elearning.controller'
import { ElearningService } from './elearning.service'

describe('ElearningController', () => {
  let controller: ElearningController
  let lessonsController: LessonsController

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [ElearningController, LessonsController],
      providers: [{ provide: ElearningService, useValue: {} }],
    }).compile()

    controller = module.get<ElearningController>(ElearningController)
    lessonsController = module.get<LessonsController>(LessonsController)
  })

  it('should be defined', () => {
    expect(controller).toBeDefined()
    expect(lessonsController).toBeDefined()
  })
})
