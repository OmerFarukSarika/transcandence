import { Controller, Get, Post, Put, Delete, Param, Body, UseGuards, Req, ParseIntPipe, UnauthorizedException, Query } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiSecurity } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import { ApiKeyGuard } from '../auth/guards/api-key.guard';
import { PostsService } from './posts.service';
import { CreatePostDto } from './dto/create-post.dto';
import { UpdatePostDto } from './dto/update-post.dto';

@ApiTags('Public API (Geliştiriciler İçin)')
@Controller('api/v1')
@UseGuards(ApiKeyGuard)
@ApiSecurity('api-key')
export class PublicApiController {
  constructor(private readonly postsService: PostsService) { }

  @Get('posts')
  @Throttle({ default: { limit: 30, ttl: 60000 } })
  @ApiOperation({ summary: 'SADECE API anahtarı sahibine ait gönderileri listeler' })
  getMyPosts(@Req() req, @Query('page') page: number = 1, @Query('limit') limit: number = 20) {
    return this.postsService.findAllByUserNickname(req.user.nickname, req.user.id, +page, +limit);
  }

  @Get('posts/:id')
  @Throttle({ default: { limit: 30, ttl: 60000 } })
  @ApiOperation({ summary: 'API anahtarı sahibine ait spesifik bir gönderiyi getirir' })
  async getMyPostById(@Param('id', ParseIntPipe) id: number, @Req() req) {
    const post = await this.postsService.findOne(id, req.user.id);

    if (post.author_id !== req.user.id) {
      throw new UnauthorizedException('Güvenlik İhlali: Sadece kendi gönderilerinize erişebilirsiniz!');
    }
    return post;
  }

  @Post('posts')
  @Throttle({ default: { limit: 60, ttl: 60000 } })
  @ApiOperation({ summary: 'API üzerinden kendi hesabına yeni bir gönderi oluşturur' })
  createPost(@Body() createPostDto: CreatePostDto, @Req() req) {
    return this.postsService.create(createPostDto, req.user.id, 'neutral');
  }

  @Put('posts/:id')
  @Throttle({ default: { limit: 60, ttl: 60000 } })
  @ApiOperation({ summary: 'API üzerinden SADECE kendi gönderisini günceller' })
  updatePost(@Param('id', ParseIntPipe) id: number, @Body() updatePostDto: UpdatePostDto, @Req() req) {
    return this.postsService.update(id, req.user.id, updatePostDto);
  }

  @Delete('posts/:id')
  @Throttle({ default: { limit: 60, ttl: 60000 } })
  @ApiOperation({ summary: 'API üzerinden SADECE kendi gönderisini siler' })
  deletePost(@Param('id', ParseIntPipe) id: number, @Req() req) {
    return this.postsService.remove(id, req.user.id);
  }
}