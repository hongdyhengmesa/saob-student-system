import { Body, Controller, Get, Patch } from '@nestjs/common'

import { MaintenanceService } from './maintenance.service'
import { UpdateMaintenanceDto } from './dto/update-maintenance.dto'
import { Public } from '../auth/decorators/public.decorator'
import { ADMIN_ROLES, Roles } from '../auth/decorators/roles.decorator'

@Controller('maintenance')
export class MaintenanceController {
  constructor(private readonly maintenanceService: MaintenanceService) {}

  // Public so the frontend can detect maintenance before a user signs in.
  @Public()
  @Get()
  getStatus() {
    return this.maintenanceService.getStatus()
  }

  // Admin-only runtime switch; takes effect without a backend restart.
  @Patch()
  @Roles(...ADMIN_ROLES)
  update(@Body() dto: UpdateMaintenanceDto) {
    return this.maintenanceService.update(dto)
  }
}
