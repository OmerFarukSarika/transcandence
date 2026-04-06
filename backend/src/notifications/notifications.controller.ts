import { Controller, Get, Patch, Param, UseGuards, Req, Delete, ParseIntPipe, Query } from '@nestjs/common';
import { NotificationsService } from './notifications.service';
import { AuthGuard } from '../auth/auth.guard';
import { Throttle } from '@nestjs/throttler';
import { ApiBearerAuth, ApiOperation, ApiTags, ApiQuery } from '@nestjs/swagger';

@ApiTags('Bildirimler (Notifications)')
@Controller('notifications')
@UseGuards(AuthGuard)
@ApiBearerAuth()
export class NotificationsController {
  constructor(private readonly notificationsService: NotificationsService) {}

  @Throttle({ default: { limit: 60, ttl: 60000 } })
  @Get()
  @ApiOperation({ summary: 'Kullanıcının kendi bildirimlerini (sayfalamalı) getirir' })
  @ApiQuery({ name: 'page', required: false, description: 'Sayfa numarası (Varsayılan: 1)', example: 1 })
  @ApiQuery({ name: 'limit', required: false, description: 'Sayfa başına bildirim sayısı (Varsayılan: 20, Maks: 50)', example: 20 })
  getUserNotifications(
    @Req() req,
    @Query('page') page: string,
    @Query('limit') limit: string
  ) {
    const userId = req.user.sub || req.user.id;
    return this.notificationsService.getUserNotifications(
      userId, 
      parseInt(page) || 1, 
      parseInt(limit) || 20
    );
  }

  @Throttle({ default: { limit: 60, ttl: 60000 } })
  @Patch(':id/read')
  @ApiOperation({ summary: 'Tek bir bildirimi okundu olarak işaretler' })
  markAsRead(@Param('id', ParseIntPipe) id: number, @Req() req) {
    const userId = req.user.sub || req.user.id;
    return this.notificationsService.markAsRead(id, userId);
  }

  @Throttle({ default: { limit: 60, ttl: 60000 } })
  @Patch('read-all')
  @ApiOperation({ summary: 'Kullanıcının tüm bildirimlerini okundu olarak işaretler' })
  markAllAsRead(@Req() req) {
    const userId = req.user.sub || req.user.id;
    return this.notificationsService.markAllAsRead(userId);
  }

  @Throttle({ default: { limit: 60, ttl: 60000 } })
  @Delete()
  @ApiOperation({ summary: 'Kullanıcının tüm bildirimlerini kalıcı olarak siler' })
  deleteAll(@Req() req) {
    const userId = req.user.sub || req.user.id;
    return this.notificationsService.deleteAll(userId);
  }
}