import { Controller, Get, Post, Body, Patch, Param, Delete, UseGuards, Req, UseInterceptors, Sse, Query, BadRequestException, UnauthorizedException, ParseIntPipe } from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import { PostsService } from './posts.service';
import { CreatePostDto } from './dto/create-post.dto';
import { UpdatePostDto } from './dto/update-post.dto';
import { AuthGuard } from '../auth/auth.guard';
import { OptionalAuthGuard } from '../auth/guards/optional-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { ApiBearerAuth, ApiTags, ApiOperation, ApiResponse, ApiParam, ApiQuery } from '@nestjs/swagger';
import { ModerationInterceptor } from '../ai/moderation.interceptor';
import { CreateCommentDto } from './dto/create-comment.dto';
import { AiService } from '../ai/ai.service';
import { Observable } from 'rxjs';

@ApiTags('Gönderiler (Posts)')
@Controller('posts')
export class PostsController {
  constructor(
    private readonly postsService: PostsService,
    private readonly aiService: AiService,
  ) { }

  @Get()
  @UseGuards(OptionalAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Sistemdeki tüm onaylanmış gönderileri (Feed) getirir' })
  @ApiQuery({ name: 'page', required: false, description: 'Sayfa numarası (Varsayılan: 1)', example: 1 })
  @ApiQuery({ name: 'limit', required: false, description: 'Sayfa başına gönderi (Varsayılan: 20)', example: 20 })
  findAll(@Req() req, @Query('page') page: number = 1, @Query('limit') limit: number = 20) {
    const currentUserId = req.user?.sub || req.user?.id;
    return this.postsService.findAll(currentUserId, page, limit);
  }

  @Throttle({ default: { limit: 60, ttl: 60000 } })
  @Post()
  @UseGuards(AuthGuard)
  @UseInterceptors(ModerationInterceptor)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Yeni bir gönderi atar (AI Moderasyonundan geçer)' })
  create(@Body() createPostDto: CreatePostDto, @Req() req) {
    const userId = req.user.id || req.user.sub;
    const sentiment = req.sentiment || 'neutral';
    return this.postsService.create(createPostDto, userId, sentiment);
  }

  @Get('trends')
  @ApiOperation({ summary: 'Belirtilen zaman diliminde en çok kullanılan hashtagleri (trendleri) getirir' })
  @ApiQuery({ name: 'period', required: false, description: 'Gün sayısı (1: Bugün, 7: Son Hafta, 30: Son Ay, 0: Tüm Zamanlar)', example: 1 })
  getTrendingTags(@Query('period') period: string) {
    return this.postsService.getTrendingTags(period ? parseInt(period, 10) : 1);
  }

  @Get('search')
  @UseGuards(OptionalAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Gönderiler, Kullanıcılar veya Etiketler arasında arama yapar' })
  @ApiQuery({ name: 'q', description: 'Aranacak kelime', required: true })
  @ApiQuery({ name: 'type', description: 'Arama tipi (posts, users, tags)', required: true })
  @ApiQuery({ name: 'page', required: false, description: 'Sayfa numarası', example: 1 })
  @ApiQuery({ name: 'limit', required: false, description: 'Sayfa başına veri', example: 20 })
  @ApiQuery({ name: 'sortBy', required: false, description: 'Sıralama (newest, popular, views)', example: 'newest' })
  @ApiQuery({ name: 'dateRange', required: false, description: 'Tarih aralığı (all, today, this_week, this_month)', example: 'all' })
  @ApiQuery({ name: 'sentiment', required: false, description: 'Duygu durumu (all, positive, neutral, negative)', example: 'all' })
  search(
    @Query('q') q: string,
    @Query('type') type: string,
    @Req() req,
    @Query('page') page: number = 1,
    @Query('limit') limit: number = 20,
    @Query('sortBy') sortBy?: string,
    @Query('dateRange') dateRange?: string,
    @Query('sentiment') sentiment?: string
  ) {
    const currentUserId = req.user?.sub || req.user?.id;
    return this.postsService.search(q, type, currentUserId, page, limit, sortBy, dateRange, sentiment);
  }

  @Delete('admin/:id')
  @UseGuards(AuthGuard, RolesGuard)
  @Roles('admin', 'moderator')
  @ApiBearerAuth()
  @ApiOperation({ summary: '(ADMİN/MOD) Kural ihlali yapan herhangi bir postu anında siler' })
  adminDeletePost(@Param('id', ParseIntPipe) id: number, @Req() req) {
    return this.postsService.adminDeletePost(+id, req.user.sub || req.user.id);
  }

  @Delete('admin/comment/:id')
  @UseGuards(AuthGuard, RolesGuard)
  @Roles('admin', 'moderator')
  @ApiBearerAuth()
  @ApiOperation({ summary: '(ADMİN/MOD) Kural ihlali yapan herhangi bir yorumu anında siler' })
  adminDeleteComment(@Param('id', ParseIntPipe) id: number, @Req() req) {
    return this.postsService.adminDeleteComment(+id, req.user.sub || req.user.id);
  }

  // =========================================================================
  // 🌍 3. DİNAMİK ROTALAR (:id, :nickname, :tag gibi)
  // =========================================================================

  @Get('user/:nickname')
  @UseGuards(OptionalAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Belirli bir kullanıcının attığı gönderileri profil sayfası için getirir' })
  @ApiParam({ name: 'nickname', description: 'Kullanıcının @takma_adı' })
  @ApiQuery({ name: 'page', required: false, description: 'Sayfa numarası', example: 1 })
  @ApiQuery({ name: 'limit', required: false, description: 'Sayfa başına gönderi', example: 20 })
  findAllByUser(@Param('nickname') nickname: string, @Req() req, @Query('page') page: number = 1, @Query('limit') limit: number = 20) {
    const currentUserId = req.user?.sub || req.user?.id;
    return this.postsService.findAllByUserNickname(nickname, currentUserId, page, limit);
  }

  @Get('user/:nickname/likes')
  @UseGuards(OptionalAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Belirli bir kullanıcının beğendiği gönderileri getirir (Profil - Beğeniler sekmesi)' })
  @ApiParam({ name: 'nickname', description: 'Kullanıcının @takma_adı' })
  @ApiQuery({ name: 'page', required: false, description: 'Sayfa numarası', example: 1 })
  @ApiQuery({ name: 'limit', required: false, description: 'Sayfa başına gönderi', example: 20 })
  findLikedByUser(@Param('nickname') nickname: string, @Req() req, @Query('page') page: number = 1, @Query('limit') limit: number = 20) {
    const currentUserId = req.user?.sub || req.user?.id;
    return this.postsService.findLikedByUserNickname(nickname, currentUserId, page, limit);
  }

  @Get('tag/:tag')
  @UseGuards(OptionalAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Belirli bir hashtag (#etiket) içeren gönderileri getirir' })
  @ApiParam({ name: 'tag', description: 'Aranacak etiket (Örn: 42 veya #42)' })
  @ApiQuery({ name: 'page', required: false, description: 'Sayfa numarası', example: 1 })
  @ApiQuery({ name: 'limit', required: false, description: 'Sayfa başına gönderi', example: 20 })
  findAllByHashtag(@Param('tag') tag: string, @Req() req, @Query('page') page: number = 1, @Query('limit') limit: number = 20) {
    const currentUserId = req.user?.sub || req.user?.id;
    return this.postsService.findAllByHashtag(tag, currentUserId, page, limit);
  }

  @Throttle({ default: { limit: 20, ttl: 60000 } })
  @Delete('comments/:commentId')
  @UseGuards(AuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Bir yorumu siler (Sadece yazar silebilir)' })
  removeComment(@Param('commentId', ParseIntPipe) commentId: number, @Req() req) {
    const userId = req.user.id || req.user.sub;
    return this.postsService.removeComment(+commentId, userId);
  }

  @Throttle({ default: { limit: 30, ttl: 60000 } })
  @Post('comments/:commentId/like')
  @UseGuards(AuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Bir yorumu beğenir veya beğeniyi geri çeker (Toggle)' })
  toggleCommentLike(@Param('commentId', ParseIntPipe) commentId: number, @Req() req) {
    const userId = req.user.id || req.user.sub;
    return this.postsService.toggleCommentLike(+commentId, userId);
  }

  @Get(':id')
  @UseGuards(OptionalAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'ID numarasına göre tek bir gönderiyi getirir' })
  findOne(@Param('id', ParseIntPipe) id: number, @Req() req) {
    const currentUserId = req.user?.sub || req.user?.id;
    return this.postsService.findOne(+id, currentUserId);
  }

  @Throttle({ default: { limit: 20, ttl: 60000 } })
  @Patch(':id')
  @UseGuards(AuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Mevcut bir gönderiyi günceller (Sadece kendi gönderisi)' })
  update(@Param('id', ParseIntPipe) id: number, @Body() updatePostDto: UpdatePostDto, @Req() req) {
    const userId = req.user.id || req.user.sub;
    return this.postsService.update(+id, userId, updatePostDto);
  }

  @Throttle({ default: { limit: 20, ttl: 60000 } })
  @Delete(':id')
  @UseGuards(AuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Bir gönderiyi siler (Sadece kendi gönderisi)' })
  remove(@Param('id', ParseIntPipe) id: number, @Req() req) {
    const userId = req.user.id || req.user.sub;
    return this.postsService.remove(+id, userId);
  }

  @Throttle({ default: { limit: 30, ttl: 60000 } })
  @Post(':id/like')
  @UseGuards(AuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Bir gönderiyi beğenir veya beğeniyi geri çeker (Toggle)' })
  @ApiParam({ name: 'id', description: 'Beğenilecek gönderinin ID numarası', example: 1 })
  toggleLike(@Param('id', ParseIntPipe) id: number, @Req() req) {
    const userId = req.user.id || req.user.sub;
    return this.postsService.toggleLike(+id, userId);
  }

  @Throttle({ default: { limit: 15, ttl: 60000 } })
  @Post(':id/view')
  @UseGuards(AuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Bir gönderinin görüntülenme sayısını 1 artırır' })
  @ApiParam({ name: 'id', description: 'Görüntülenen gönderinin ID numarası' })
  incrementView(@Param('id', ParseIntPipe) id: number) {
    return this.postsService.incrementViewCount(+id);
  }

  @Get(':id/likes')
  @ApiOperation({ summary: 'Bir gönderiyi beğenen kullanıcıları (sayfalamalı) getirir' })
  @ApiParam({ name: 'id', description: 'Gönderinin ID numarası' })
  @ApiQuery({ name: 'page', required: false, description: 'Sayfa numarası', example: 1 })
  @ApiQuery({ name: 'limit', required: false, description: 'Sayfa başına veri', example: 20 })
  getLikes(
    @Param('id', ParseIntPipe) id: number,
    @Query('page') page: number = 1,
    @Query('limit') limit: number = 20
  ) {
    return this.postsService.getLikes(+id, +page, +limit);
  }

  @Throttle({ default: { limit: 10, ttl: 60000 } })
  @Post(':id/comments')
  @UseGuards(AuthGuard)
  @UseInterceptors(ModerationInterceptor)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Bir gönderiye yeni bir yorum (veya yanıt) yapar' })
  addComment(@Param('id', ParseIntPipe) id: number, @Body() createCommentDto: CreateCommentDto, @Req() req) {
    const userId = req.user.id || req.user.sub;
    return this.postsService.addComment(+id, userId, createCommentDto.content, createCommentDto.parentId);
  }

  @Get(':id/comments')
  @UseGuards(OptionalAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Bir gönderinin altındaki yorumları (sayfalamalı) getirir' })
  @ApiParam({ name: 'id', description: 'Gönderinin ID numarası' })
  @ApiQuery({ name: 'page', required: false, description: 'Sayfa numarası', example: 1 })
  @ApiQuery({ name: 'limit', required: false, description: 'Sayfa başına veri', example: 20 })
  getComments(
    @Param('id', ParseIntPipe) id: number,
    @Req() req,
    @Query('page') page: number = 1,
    @Query('limit') limit: number = 20
  ) {
    const currentUserId = req.user?.sub || req.user?.id;
    return this.postsService.getComments(+id, currentUserId, page, limit);
  }

  @Throttle({ default: { limit: 5, ttl: 60000 } })
  @Get(':id/enhance-comment')
  @Sse()
  @UseGuards(AuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Taslak yorumu, asıl gönderiye (ID) bakarak AI ile harf harf güzelleştirir' })
  @ApiParam({ name: 'id', description: 'Yorum yapılacak asıl gönderinin ID numarası' })
  async enhanceComment(
    @Param('id', ParseIntPipe) id: number,
    @Query('draftComment') draftComment: string,
    @Req() req
  ): Promise<Observable<MessageEvent>> {

    if (!draftComment) {
      throw new BadRequestException('Lütfen taslak bir yorum (draftComment) gönderin.');
    }

    if (draftComment.length > 500) {
      throw new BadRequestException('Taslak yorum 500 karakterden uzun olamaz.');
    }

    const post = await this.postsService.findOne(+id);

    const abortController = new AbortController();
    req.on('close', () => abortController.abort());

    return this.aiService.streamCommentEnhancement(post.content, draftComment, abortController.signal);
  }

  @Throttle({ default: { limit: 30, ttl: 60000 } })
  @Post(':id/repost')
  @UseGuards(AuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Bir gönderiyi repost eder veya repostu geri çeker (Toggle)' })
  @ApiParam({ name: 'id', description: 'Repost edilecek gönderinin ID numarası' })
  toggleRepost(@Param('id', ParseIntPipe) id: number, @Req() req) {
    const userId = req.user.id || req.user.sub;
    return this.postsService.toggleRepost(+id, userId);
  }
}