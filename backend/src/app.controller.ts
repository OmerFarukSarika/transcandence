import { Controller, Get } from '@nestjs/common';
import { ApiTags, ApiOperation } from '@nestjs/swagger';
import { AppService } from './app.service';

@ApiTags('Sistem Durumu (Health Check)')
@Controller()
export class AppController {
  constructor(private readonly appService: AppService) {}

  @Get('status')
  @ApiOperation({ summary: 'API Sistem Durumunu Kontrol Eder (Health Check)' })
  getSystemStatus() {
    return this.appService.getSystemStatus();
  }
}