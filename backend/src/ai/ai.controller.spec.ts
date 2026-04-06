import { Test, TestingModule } from '@nestjs/testing';
import { BadRequestException } from '@nestjs/common';
import { AiController } from './ai.controller';
import { AiService } from './ai.service';
import { AuthGuard } from '../auth/auth.guard';
import { Observable } from 'rxjs';

// ★ FIX-04: AuthGuard mock — gerçek JwtService/UsersService gerektirmesin
const mockAuthGuard = { canActivate: jest.fn(() => true) };

describe('AiController', () => {
  let controller: AiController;
  let mockAiService: Partial<AiService>;

  beforeEach(async () => {
    // AiService'i mock'la — gerçek Groq API'si çağrılmasın
    mockAiService = {
      streamEnhancement: jest.fn().mockReturnValue(
        new Observable((subscriber) => {
          subscriber.next({ data: JSON.stringify({ content: 'test ' }) } as MessageEvent);
          subscriber.next({ data: JSON.stringify({ content: 'içerik' }) } as MessageEvent);
          subscriber.next({ data: JSON.stringify({ done: true }) } as MessageEvent);
          subscriber.complete();
        }),
      ),
    };

    const module: TestingModule = await Test.createTestingModule({
      controllers: [AiController],
      providers: [
        {
          provide: AiService,
          useValue: mockAiService,
        },
      ],
    })
      .overrideGuard(AuthGuard)
      .useValue(mockAuthGuard)
      .compile();

    controller = module.get<AiController>(AiController);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });

  // ─────────────────────────────────────────
  // enhance endpoint testleri
  // ─────────────────────────────────────────
  describe('enhance()', () => {
    it('geçerli text ile Observable dönmeli', () => {
      const mockReq = { on: jest.fn() } as any;
      const result = controller.enhance('güzel bir sosyal medya gönderisi', mockReq);
      expect(result).toBeInstanceOf(Observable);
    });

    it('text boş string ise BadRequestException fırlatmalı', () => {
      const mockReq = { on: jest.fn() } as any;
      expect(() => controller.enhance('', mockReq)).toThrow(BadRequestException);
    });

    it('text undefined ise BadRequestException fırlatmalı', () => {
      const mockReq = { on: jest.fn() } as any;
      expect(() => controller.enhance(undefined as any, mockReq)).toThrow(BadRequestException);
    });

    it('AbortController için req.on("close") dinlenmeli', () => {
      const mockReq = { on: jest.fn() } as any;
      controller.enhance('test metin', mockReq);
      expect(mockReq.on).toHaveBeenCalledWith('close', expect.any(Function));
    });

    it('streamEnhancement doğru text ve AbortSignal ile çağrılmalı', () => {
      const mockReq = { on: jest.fn() } as any;
      controller.enhance('merhaba dünya', mockReq);
      expect(mockAiService.streamEnhancement).toHaveBeenCalledWith(
        'merhaba dünya',
        expect.any(AbortSignal),
      );
    });

    it('streaming event\'leri doğru JSON formatında dönmeli', (done) => {
      const mockReq = { on: jest.fn() } as any;

      const result = controller.enhance('test', mockReq);
      const events: any[] = [];

      result.subscribe({
        next: (event: any) => {
          events.push(JSON.parse(event.data));
        },
        complete: () => {
          // Son event done: true olmalı
          expect(events[events.length - 1]).toHaveProperty('done', true);
          // İçerik eventleri de olmalı
          expect(events.some((e) => e.content)).toBe(true);
          done();
        },
      });
    });
  });
});
