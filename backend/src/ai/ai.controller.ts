import { Controller, Get, Query, Sse, BadRequestException, Req, UseGuards } from '@nestjs/common';
import { AiService } from './ai.service';
import { Observable } from 'rxjs';
import { ApiTags, ApiOperation, ApiQuery, ApiBearerAuth } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import type { Request } from 'express';
import { AuthGuard } from '../auth/auth.guard';

@ApiTags('AI Modülü (Yapay Zeka)')
@Controller('ai')
export class AiController {
  constructor(private readonly aiService: AiService) { }

  @Throttle({ default: { limit: 5, ttl: 60000 } })
  @Get('enhance')
  @Sse()
  @UseGuards(AuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Metni yapay zeka ile harf harf (streaming) güzelleştirir' })
  @ApiQuery({ name: 'text', description: 'Güzelleştirilecek metin (max 500 karakter)' })
  enhance(@Query('text') text: string, @Req() req: Request): Observable<MessageEvent> {
    if (!text) {
      throw new BadRequestException('Lütfen bir metin gönderin.');
    }

    if (text.length > 500) {
      throw new BadRequestException('Metin 500 karakterden uzun olamaz.');
    }

    const abortController = new AbortController();

    req.on('close', () => {
      abortController.abort();
    });

    return this.aiService.streamEnhancement(text, abortController.signal);
  }
}