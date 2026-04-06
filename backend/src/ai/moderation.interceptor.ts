import { Injectable, NestInterceptor, ExecutionContext, CallHandler, BadRequestException, Logger } from '@nestjs/common';
import { Observable } from 'rxjs';
import { AiService } from './ai.service';

@Injectable()
export class ModerationInterceptor implements NestInterceptor {
  private readonly logger = new Logger(ModerationInterceptor.name);

  constructor(private readonly aiService: AiService) {}

  async intercept(context: ExecutionContext, next: CallHandler): Promise<Observable<any>> {
    const req = context.switchToHttp().getRequest();
    const body = req.body;

    // ★ FIX-05: title + content birleştirerek kontrol et
    // Önceden sadece body.content kontrol ediliyordu — title'daki küfürler geçiyordu
    const textsToModerate = [body?.content, body?.title]
      .filter(Boolean)
      .join(' ');

    if (!textsToModerate) {
      return next.handle();
    }

    const result = await this.aiService.analyzeContent(textsToModerate);

    if (result.isToxic) {
      throw new BadRequestException(`Moderasyon Engeli: ${result.reason || 'Uygunsuz içerik tespit edildi.'}`);
    }

    req.sentiment = result.sentiment;
    
    return next.handle();
  }
}