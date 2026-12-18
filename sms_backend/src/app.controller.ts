import { Controller, Get, Header } from '@nestjs/common'
import { AppService } from './app.service'
import { Public } from './auth/decorators/public.decorator'

@Controller()
export class AppController {
  constructor(private readonly appService: AppService) {}

  @Public()
  @Get()
  @Header('Cache-Control', 'public, max-age=30')
  getHello() {
    return this.appService.getInfo()
  }

  @Public()
  @Get('health')
  @Header('Cache-Control', 'no-store')
  getHealth() {
    return this.appService.getHealth()
  }
}
