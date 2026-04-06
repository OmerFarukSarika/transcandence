import { Controller, Get, Post, Body, Param, UseGuards, Req, Patch, ParseIntPipe, Query } from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import { ChatService } from './chat.service';
import { AuthGuard } from '../auth/auth.guard';
import { ApiTags, ApiBearerAuth, ApiOperation, ApiParam, ApiResponse, ApiQuery } from '@nestjs/swagger';
import { SendMessageDto } from './dto/send-message.dto';

@ApiTags('Mesajlaşma (DM)')
@ApiBearerAuth()
@UseGuards(AuthGuard)
@Controller('chat')
export class ChatController {
  constructor(private readonly chatService: ChatService) {}

  @Throttle({ default: { limit: 60, ttl: 60000 } })
  @Get('conversations')
  @ApiOperation({ summary: 'Kullanıcının tüm sohbet odalarını (Gelen Kutusu / DM Listesi) getirir' })
  @ApiQuery({ name: 'page', required: false, description: 'Sayfa numarası (Örn: 1)', example: 1 })
  @ApiQuery({ name: 'limit', required: false, description: 'Sayfa başı getirilecek sohbet sayısı (Max 50)', example: 20 })
  @ApiResponse({ status: 200, description: 'Sohbet odaları listesi başarıyla getirildi.' })
  getConversations(@Req() req, @Query('page') page: number = 1, @Query('limit') limit: number = 20) {
    const userId = req.user.sub || req.user.id;
    return this.chatService.getConversations(userId, page, limit);
  }

  @Throttle({ default: { limit: 60, ttl: 60000 } })
  @Get('unread-count')
  @ApiOperation({ summary: 'Kullanıcının toplam okunmamış mesaj sayısını getirir' })
  @ApiResponse({ status: 200, description: 'Okunmamış mesaj sayısı başarıyla getirildi.' })
  getUnreadCount(@Req() req) {
    const userId = req.user.sub || req.user.id;
    return this.chatService.countUnreadMessages(userId);
  }

  @Throttle({ default: { limit: 45, ttl: 60000 } })
  @Post(':nickname/send')
  @ApiOperation({ summary: 'Belirli bir kullanıcıya doğrudan mesaj (DM) gönderir' })
  @ApiParam({ name: 'nickname', description: 'Mesaj gönderilecek kişinin @takma_adı', example: 'ogokkaya' })
  @ApiResponse({ status: 201, description: 'Mesaj başarıyla veritabanına kaydedildi ve iletildi.' })
  sendMessage(@Param('nickname') nickname: string, @Body() sendMessageDto: SendMessageDto, @Req() req) {
    const senderId = req.user.sub || req.user.id;
    return this.chatService.sendMessage(senderId, nickname, sendMessageDto.content);
  }

  @Throttle({ default: { limit: 60, ttl: 60000 } })
  @Get('conversations/:id/messages')
  @ApiOperation({ summary: 'Belirli bir sohbet odasının (Conversation) içindeki mesaj geçmişini getirir' })
  @ApiParam({ name: 'id', description: 'Sohbet odasının (Conversation) ID numarası', example: 1 })
  @ApiQuery({ name: 'page', required: false, description: 'Sayfa numarası (Örn: 1)', example: 1 })
  @ApiQuery({ name: 'limit', required: false, description: 'Sayfa başı getirilecek mesaj sayısı (Max 100)', example: 50 })
  @ApiResponse({ status: 200, description: 'Mesajlar getirildi. Karşı tarafın attığı ve henüz okunmayan mesajlar okundu (mavi tik) yapıldı.' })
  getMessages(
    @Param('id', ParseIntPipe) id: number, 
    @Req() req,
    @Query('page') page: number = 1, 
    @Query('limit') limit: number = 50
  ) {
    const userId = req.user.sub || req.user.id;
    return this.chatService.getMessages(id, userId, page, limit); // Servise sayfalama verileri gönderildi
  }

  @Throttle({ default: { limit: 60, ttl: 60000 } })
  @Patch('conversations/:id/read')
  @ApiOperation({ summary: 'Sohbet penceresi açıkken anlık olarak mesajları okundu (mavi tik) yapar' })
  @ApiParam({ name: 'id', description: 'Sohbet odasının (Conversation) ID numarası', example: 1 })
  @ApiResponse({ status: 200, description: 'Mesajlar okundu işaretlendi ve karşı tarafa anlık WebSocket sinyali gönderildi.' })
  markAsRead(@Param('id', ParseIntPipe) id: number, @Req() req) {
    const userId = req.user.sub || req.user.id;
    return this.chatService.markAsRead(id, userId);
  }
}