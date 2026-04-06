import { Controller, Get, Post, Body, Patch, Put, Param, Delete, UseInterceptors, UploadedFile, UseGuards, Request, Req, Query, Res, ClassSerializerInterceptor, BadRequestException, ParseIntPipe } from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import { UsersService } from './users.service';
import { FriendshipService } from './friendship.service';
import { UpdateUserDto } from './dto/update-user.dto';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { FileInterceptor } from '@nestjs/platform-express';
import { ApiParam, ApiTags, ApiOperation, ApiResponse, ApiBearerAuth, ApiConsumes, ApiBody, ApiQuery } from '@nestjs/swagger';
import { diskStorage } from 'multer';
import { extname } from 'path';
import { AuthGuard } from '../auth/auth.guard';
import type { Response } from 'express';
import { ChangePasswordDto } from './dto/change-password.dto';
import { AdminEditUserDto } from './dto/admin-edit-user.dto';

@ApiTags('Kullanıcı İşlemleri (Users)')
@Controller('users')
@UseInterceptors(ClassSerializerInterceptor)
export class UsersController {
  constructor(
    private readonly usersService: UsersService,
    private readonly friendshipService: FriendshipService
  ) { }

  // =========================================================================
  // 👫 0. ARKADAŞLIK (FRIENDS) SİSTEMİ
  // =========================================================================

  @Throttle({ default: { limit: 15, ttl: 60000 } })
  @UseGuards(AuthGuard)
  @Post('friends/request/:nickname')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Bir kullanıcıya arkadaşlık isteği gönderir' })
  sendFriendRequest(@Param('nickname') nickname: string, @Req() req) {
    const senderId = req.user.sub || req.user.id;
    return this.friendshipService.sendFriendRequest(senderId, nickname);
  }

  @Throttle({ default: { limit: 15, ttl: 60000 } })
  @UseGuards(AuthGuard)
  @Post('friends/accept/:id')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Gelen bir arkadaşlık isteğini kabul eder' })
  acceptFriendRequest(@Param('id', ParseIntPipe) id: number, @Req() req) {
    const userId = req.user.sub || req.user.id;
    return this.friendshipService.acceptFriendRequest(userId, id);
  }

  @Throttle({ default: { limit: 15, ttl: 60000 } })
  @UseGuards(AuthGuard)
  @Post('friends/decline/:id')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Gelen bir arkadaşlık isteğini reddeder' })
  declineFriendRequest(@Param('id', ParseIntPipe) id: number, @Req() req) {
    const userId = req.user.sub || req.user.id;
    return this.friendshipService.declineFriendRequest(userId, id);
  }

  @Throttle({ default: { limit: 15, ttl: 60000 } })
  @UseGuards(AuthGuard)
  @Delete('friends/:nickname')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Arkadaşlıktan çıkarır veya isteği iptal eder' })
  removeFriend(@Param('nickname') nickname: string, @Req() req) {
    const userId = req.user.sub || req.user.id;
    return this.friendshipService.removeFriend(userId, nickname);
  }

  @Throttle({ default: { limit: 60, ttl: 60000 } })
  @Get('friends/list/:nickname')
  @ApiOperation({ summary: 'Belirli bir kullanıcının onaylanmış arkadaşlarını (sayfalamalı) listeler' })
  @ApiQuery({ name: 'page', required: false, description: 'Sayfa numarası', example: 1 })
  @ApiQuery({ name: 'limit', required: false, description: 'Sayfa başına veri', example: 20 })
  getFriendsList(
    @Param('nickname') nickname: string,
    @Query('page') page: number = 1,
    @Query('limit') limit: number = 20
  ) {
    return this.friendshipService.getFriendsList(nickname, +page, +limit);
  }

  @Get('friends/pending')
  @UseGuards(AuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Kullanıcıya gelen bekleyen arkadaşlık isteklerini (sayfalamalı) getirir' })
  @ApiQuery({ name: 'page', required: false, description: 'Sayfa numarası', example: 1 })
  @ApiQuery({ name: 'limit', required: false, description: 'Sayfa başına veri', example: 20 })
  getPendingRequests(
    @Req() req,
    @Query('page') page: number = 1,
    @Query('limit') limit: number = 20
  ) {
    const userId = req.user.sub || req.user.id;
    return this.friendshipService.getPendingRequests(userId, +page, +limit);
  }

  @UseGuards(AuthGuard)
  @Get('friends/status/:nickname')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'İki kullanıcı arasındaki arkadaşlık ilişkisi durumunu döndürür' })
  getFriendshipStatus(@Param('nickname') nickname: string, @Req() req) {
    const userId = req.user.sub || req.user.id;
    return this.friendshipService.getFriendshipStatus(userId, nickname);
  }

  // =========================================================================
  // 1. STATİK VE GENEL ROTALAR
  // =========================================================================

  @Throttle({ default: { limit: 60, ttl: 60000 } })
  @Get('countries')
  @ApiOperation({ summary: 'Kayıt formları için geçerli global ülkelerin tam listesini döndürür' })
  getCountries() {
    return [
      "Türkiye", "Almanya", "Amerika Birleşik Devletleri", "Arjantin", "Avustralya",
      "Avusturya", "Azerbaycan", "Belçika", "Birleşik Arap Emirlikleri", "Brezilya",
      "Bulgaristan", "Çin", "Danimarka", "Endonezya", "Fransa", "Güney Afrika",
      "Güney Kore", "Hindistan", "Hollanda", "İngiltere", "İran", "İrlanda",
      "İspanya", "İsrail", "İsveç", "İsviçre", "İtalya", "Japonya", "Kanada",
      "Katar", "Meksika", "Mısır", "Nijerya", "Norveç", "Polonya", "Portekiz",
      "Rusya", "Suudi Arabistan", "Yunanistan", "Diğer"
    ];
  }

  @UseGuards(AuthGuard)
  @Get('suggestions')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Arkadaşımın arkadaşı mantığıyla önerilen kullanıcıları getirir' })
  getSuggestions(@Req() req) {
    const currentUserId = req.user.sub || req.user.id;
    if (!currentUserId || isNaN(Number(currentUserId))) {
      return [];
    }
    return this.usersService.getSuggestions(Number(currentUserId));
  }

  @Get('analytics/me')
  @UseGuards(AuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Kullanıcının kendi detaylı analitik verilerini getirir' })
  @ApiQuery({ name: 'period', required: false, description: 'Gün sayısı', example: 0 })
  @ApiQuery({ name: 'startDate', required: false, description: 'Yıl-Ay-Gün' })
  @ApiQuery({ name: 'endDate', required: false, description: 'Yıl-Ay-Gün' })
  getMyAnalytics(
    @Req() req, 
    @Query('period') period: string,
    @Query('startDate') startDate?: string,
    @Query('endDate') endDate?: string
  ) {
    const userId = req.user.sub || req.user.id;
    return this.usersService.getUserAdvancedAnalytics(
      userId, 
      period ? parseInt(period, 10) : 0,
      startDate,
      endDate
    );
  }

  // =========================================================================
  // 👑 2. ADMİN BÖLÜMÜ
  // =========================================================================

  @Get('admin/list')
  @UseGuards(AuthGuard, RolesGuard)
  @Roles('admin', 'moderator')
  @ApiBearerAuth()
  @ApiOperation({ summary: '(ADMİN/MOD) Sayfalamalı ve filtreli kullanıcı listesi' })
  async getAdminUserList(
    @Query('page') page: string, @Query('limit') limit: string, @Query('search') search: string, @Query('role') role: string, @Query('status') status: string, @Req() req
  ) {
    const adminId = req.user.sub || req.user.id;
    return this.usersService.getAdminUserList(adminId, { page: parseInt(page) || 1, limit: parseInt(limit) || 20, search, role, status });
  }

  @Put('admin/edit/:nickname')
  @UseGuards(AuthGuard, RolesGuard)
  @Roles('admin')
  @ApiBearerAuth()
  @ApiOperation({ summary: '(SADECE ADMİN) Hedef kullanıcının profilini düzenler' })
  async adminEditUserProfile(@Param('nickname') nickname: string, @Body() updates: AdminEditUserDto, @Req() req) {
    const adminId = req.user.sub || req.user.id;
    return this.usersService.adminEditUserProfile(adminId, nickname, updates);
  }

  @Delete('admin/delete/:nickname')
  @UseGuards(AuthGuard, RolesGuard)
  @Roles('admin')
  @ApiBearerAuth()
  @ApiOperation({ summary: '(SADECE ADMİN) Hedef kullanıcıyı kalıcı olarak siler' })
  async adminDeleteUser(@Param('nickname') nickname: string, @Req() req) {
    const adminId = req.user.sub || req.user.id;
    return this.usersService.adminDeleteUser(adminId, nickname);
  }

  @Get('admin/logs')
  @UseGuards(AuthGuard, RolesGuard)
  @Roles('admin')
  @ApiBearerAuth()
  @ApiOperation({ summary: '(SADECE ADMİN) Yöneticilerin yaptığı hareketlerin güvenlik günlüğünü getirir' })
  async getAdminLogs(@Query('page') page: string, @Query('limit') limit: string, @Req() req) {
    const adminId = req.user.sub || req.user.id;
    return this.usersService.getAdminLogs(adminId, parseInt(page) || 1, parseInt(limit) || 50);
  }

  @Throttle({ default: { limit: 1, ttl: 60000 } })
  @Post('admin/broadcast')
  @UseGuards(AuthGuard, RolesGuard)
  @Roles('admin')
  @ApiBearerAuth()
  @ApiOperation({ summary: '(SADECE ADMİN) Sistemdeki tüm aktif kullanıcılara sistem duyurusu gönderir' })
  async sendBroadcast(@Body('title') title: string, @Body('message') message: string, @Req() req) {
    const adminId = req.user.sub || req.user.id;
    if (!title || !message) {
      throw new BadRequestException('Başlık (title) ve Mesaj (message) zorunludur.');
    }
    if (title.length > 200) {
      throw new BadRequestException('Başlık 200 karakterden uzun olamaz.');
    }
    if (message.length > 2000) {
      throw new BadRequestException('Mesaj 2000 karakterden uzun olamaz.');
    }
    return this.usersService.sendBroadcast(adminId, title, message);
  }

  @Get('admin/stats')
  @UseGuards(AuthGuard, RolesGuard)
  @Roles('admin') // 🚨 DÜZELTİLDİ: SADECE ADMİN (Moderatör analitik göremez)
  @ApiBearerAuth()
  @ApiOperation({ summary: '(SADECE ADMİN) Sistemin genel istatistikleri' })
  getSystemAdminStats(@Req() req, @Query('period') period: string) {
    const adminId = req.user.sub || req.user.id;
    return this.usersService.getSystemAdminStats(adminId, period ? parseInt(period, 10) : 0);
  }

  @Get('admin/appeals')
  @UseGuards(AuthGuard, RolesGuard)
  @Roles('admin', 'moderator') // 🛡️ MODERATÖR GÖREBİLİR
  @ApiBearerAuth()
  @ApiOperation({ summary: '(ADMİN/MOD) Bekleyen ban itirazlarını listeler' })
  getPendingAppeals(@Req() req, @Query('page') page: string, @Query('limit') limit: string) {
    const adminId = req.user.sub || req.user.id;
    return this.usersService.getPendingAppeals(adminId, parseInt(page) || 1, parseInt(limit) || 50);
  }

  @Get('admin/analytics/:nickname')
  @UseGuards(AuthGuard, RolesGuard)
  @Roles('admin') // 🚨 DÜZELTİLDİ: SADECE ADMİN (Moderatör analitik göremez)
  @ApiBearerAuth()
  @ApiOperation({ summary: '(SADECE ADMİN) Hedef analizi' })
  getTargetUserAnalytics(@Param('nickname') nickname: string, @Query('period') period: string, @Req() req) {
    const adminId = req.user.sub || req.user.id;
    return this.usersService.getTargetUserAnalyticsAsAdmin(adminId, nickname, period ? parseInt(period, 10) : 0);
  }

  @Get('admin/:nickname/content')
  @UseGuards(AuthGuard, RolesGuard)
  @Roles('admin', 'moderator') // 🛡️ MODERATÖR GÖREBİLİR
  @ApiBearerAuth()
  @ApiOperation({ summary: '(ADMİN/MOD) Hedef kullanıcının içerik geçmişini (post ve yorumlar) getirir' })
  async getTargetUserContentHistory(
    @Param('nickname') nickname: string,
    @Query('page') page: string,
    @Query('limit') limit: string,
    @Req() req
  ) {
    const adminId = req.user.sub || req.user.id;
    return this.usersService.getTargetUserContentHistory(adminId, nickname, parseInt(page) || 1, parseInt(limit) || 20);
  }

  @Throttle({ default: { limit: 30, ttl: 60000 } })
  @Patch('admin/ban/:nickname')
  @UseGuards(AuthGuard, RolesGuard)
  @Roles('admin', 'moderator') // 🛡️ MODERATÖR BAN ATABİLİR
  @ApiBearerAuth()
  @ApiOperation({ summary: '(ADMİN/MOD) Ban/Unban işlemi uygular' })
  toggleBanUser(@Param('nickname') nickname: string, @Body('reason') reason: string, @Req() req) {
    // 🛡️ Ban sebebi uzunluk kontrolü
    if (reason && reason.length > 500) {
      throw new BadRequestException('Ban sebebi 500 karakterden uzun olamaz.');
    }
    const adminId = req.user.sub || req.user.id;
    return this.usersService.toggleBanUser(adminId, nickname, reason);
  }

  @Patch('admin/appeals/:nickname/resolve')
  @UseGuards(AuthGuard, RolesGuard)
  @Roles('admin', 'moderator') // 🛡️ MODERATÖR İTİRAZ DEĞERLENDİREBİLİR
  @ApiBearerAuth()
  @ApiOperation({ summary: '(ADMİN/MOD) İtirazı onayla veya reddet' })
  resolveBanAppeal(@Param('nickname') nickname: string, @Body('action') action: 'accept' | 'reject', @Req() req) {
    const adminId = req.user.sub || req.user.id;
    return this.usersService.resolveBanAppeal(adminId, nickname, action);
  }

  @Throttle({ default: { limit: 5, ttl: 60000 } })
  @Patch('admin/role/:nickname')
  @UseGuards(AuthGuard, RolesGuard)
  @Roles('admin') // 🚨 SADECE ADMİN RÜTBE DAĞITABİLİR
  @ApiBearerAuth()
  @ApiOperation({ summary: '(SADECE ADMİN) Rütbe değiştirir' })
  changeUserRole(@Param('nickname') nickname: string, @Body('role') role: string, @Req() req) {
    // 🛡️ Geçerli roller whitelist
    const validRoles = ['user', 'moderator', 'admin'];
    if (!role || !validRoles.includes(role)) {
      throw new BadRequestException(`Geçersiz rol. Geçerli roller: ${validRoles.join(', ')}`);
    }
    const adminId = req.user.sub || req.user.id;
    return this.usersService.changeUserRole(adminId, nickname, role);
  }

  // =========================================================================
  // 📜 3. BAN İTİRAZ (APPEAL) ROTASI
  // =========================================================================

  @Throttle({ default: { limit: 2, ttl: 300000 } })
  @Post('appeal')
  @UseGuards(AuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Banlı kullanıcının itiraz dilekçesi göndermesini sağlar' })
  submitBanAppeal(@Body() body: { appealText: string }, @Req() req) {
    // 🛡️ İtiraz metni uzunluk kontrolü
    if (!body.appealText || body.appealText.trim().length === 0) {
      throw new BadRequestException('İtiraz metni boş bırakılamaz.');
    }
    if (body.appealText.length > 2000) {
      throw new BadRequestException('İtiraz metni 2000 karakterden uzun olamaz.');
    }
    const userId = req.user.sub || req.user.id;
    return this.usersService.submitBanAppeal(userId, body.appealText);
  }

  // =========================================================================
  // 👤 4. "ME" ROTALARI (Giriş Yapan Kullanıcının İşlemleri)
  // =========================================================================

  @Throttle({ default: { limit: 10, ttl: 60000 } })
  @UseGuards(AuthGuard)
  @Patch('me/update')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Kendi profilini günceller' })
  async update(@Request() req, @Body() updateUserDto: UpdateUserDto) {
    const userId = req.user.sub || req.user.id;
    return this.usersService.update(userId, updateUserDto);
  }

  @Throttle({ default: { limit: 5, ttl: 60000 } })
  @UseGuards(AuthGuard)
  @Patch('me/password')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Kullanıcının profil ayarlarından güvenli bir şekilde şifresini değiştirmesini sağlar' })
  async setPassword(@Request() req, @Body() body: ChangePasswordDto) {
    const userId = req.user.sub || req.user.id;
    return this.usersService.changePassword(userId, body.currentPassword, body.newPassword);
  }

  @Throttle({ default: { limit: 2, ttl: 60000 } })
  @UseGuards(AuthGuard)
  @Delete('me/delete')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Kendi hesabını sistemden tamamen siler' })
  remove(@Request() req) {
    const userId = req.user.sub || req.user.id;
    return this.usersService.remove(userId);
  }

  @Throttle({ default: { limit: 10, ttl: 60000 } })
  @Post('me/avatar')
  @UseGuards(AuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Kendi profil resmini günceller' })
  @ApiConsumes('multipart/form-data')
  @ApiBody({
    schema: {
      type: 'object',
      properties: {
        file: {
          type: 'string',
          format: 'binary',
        },
      },
    },
  })
  @UseInterceptors(FileInterceptor('file', {
    storage: diskStorage({
      destination: './uploads/avatars',
      filename: (req, file, cb) => {
        const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1e9);
        const ext = extname(file.originalname);
        cb(null, `avatar-${uniqueSuffix}${ext}`);
      }
    }),
    fileFilter: (req, file, cb) => {
      const allowedMimes = ['image/jpeg', 'image/png', 'image/webp'];
      if (!file.originalname.match(/\.(jpg|jpeg|png|webp)$/i) || !allowedMimes.includes(file.mimetype)) return cb(new BadRequestException('Sadece resim dosyaları (.jpg, .jpeg, .png, .webp) yüklenebilir!'), false);
      cb(null, true);
    },
    limits: { fileSize: 5 * 1024 * 1024 }
  }))
  uploadAvatar(@UploadedFile() file: any, @Request() req) {
    if (!file) {
      throw new BadRequestException('Lütfen bir resim dosyası seçin.');
    }
    const userId = req.user.sub || req.user.id;
    const fileUrl = `/uploads/avatars/${file.filename}`;
    return this.usersService.updateAvatar(userId, fileUrl);
  }

  @Throttle({ default: { limit: 10, ttl: 60000 } })
  @Post('me/banner')
  @UseGuards(AuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Kendi profil banner (kapak) resmini günceller' })
  @ApiConsumes('multipart/form-data')
  @ApiBody({
    schema: {
      type: 'object',
      properties: {
        file: {
          type: 'string',
          format: 'binary',
        },
      },
    },
  })
  @UseInterceptors(FileInterceptor('file', {
    storage: diskStorage({
      destination: './uploads/banners',
      filename: (req: any, file, cb) => {
        const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1e9);
        const ext = extname(file.originalname);
        cb(null, `banner-${uniqueSuffix}${ext}`);
      }
    }),
    fileFilter: (req, file, cb) => {
      const allowedMimes = ['image/jpeg', 'image/png', 'image/webp'];
      if (!file.originalname.match(/\.(jpg|jpeg|png|webp)$/i) || !allowedMimes.includes(file.mimetype)) return cb(new BadRequestException('Sadece resim dosyaları (.jpg, .jpeg, .png, .webp) yüklenebilir!'), false);
      cb(null, true);
    },
    limits: { fileSize: 5 * 1024 * 1024 }
  }))
  uploadBanner(@UploadedFile() file: any, @Request() req) {
    if (!file) {
      throw new BadRequestException('Lütfen bir resim dosyası seçin.');
    }
    const userId = req.user.sub || req.user.id;
    const fileUrl = `/uploads/banners/${file.filename}`;
    return this.usersService.updateBanner(userId, fileUrl);
  }

  @Throttle({ default: { limit: 10, ttl: 60000 } })
  @UseGuards(AuthGuard)
  @Delete('me/avatar')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Kendi profil resmini kaldırıp varsayılan (default) resme döner' })
  deleteAvatar(@Request() req) {
    const userId = req.user.sub || req.user.id;
    return this.usersService.deleteAvatar(userId);
  }

  @Throttle({ default: { limit: 10, ttl: 60000 } })
  @UseGuards(AuthGuard)
  @Delete('me/banner')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Kendi profil banner resmini kaldırır' })
  deleteBanner(@Request() req) {
    const userId = req.user.sub || req.user.id;
    return this.usersService.deleteBanner(userId);
  }

  @Throttle({ default: { limit: 3, ttl: 60000 } })
  @UseGuards(AuthGuard)
  @Post('me/api-key')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Geliştiriciler için yeni bir API Key üretir' })
  generateApiKey(@Request() req) {
    const userId = req.user.sub || req.user.id;
    return this.usersService.generateApiKey(userId);
  }

  // =========================================================================
  // 🌍 5. DİNAMİK ROTALAR
  // =========================================================================

  @UseGuards(AuthGuard)
  @Get(':nickname')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Benzersiz takma ada (@nickname) göre kullanıcı profilini getirir' })
  findOne(@Param('nickname') nickname: string) {
    return this.usersService.findOneByNickname(nickname);
  }

  @Get(':nickname/stats')
  @ApiOperation({ summary: 'Kullanıcının toplam gönderi, beğeni ve katılım tarihi özetini verir' })
  getUserStats(@Param('nickname') nickname: string) {
    return this.usersService.getUserStats(nickname);
  }

}