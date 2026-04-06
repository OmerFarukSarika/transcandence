import { Test, TestingModule } from '@nestjs/testing';
import { BadRequestException } from '@nestjs/common';
import { ModerationInterceptor } from './moderation.interceptor';
import { AiService } from './ai.service';
import { Observable, of } from 'rxjs';

describe('ModerationInterceptor', () => {
  let interceptor: ModerationInterceptor;
  let mockAiService: Partial<AiService>;

  // next handler factory — basit bir pass-through
  const createNextHandler = () => ({
    handle: jest.fn().mockReturnValue(of('ok')),
  });

  beforeEach(async () => {
    mockAiService = {
      analyzeContent: jest.fn().mockResolvedValue({
        isToxic: false,
        sentiment: 'neutral',
        reason: '',
      }),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ModerationInterceptor,
        {
          provide: AiService,
          useValue: mockAiService,
        },
      ],
    }).compile();

    interceptor = module.get<ModerationInterceptor>(ModerationInterceptor);
  });

  it('should be defined', () => {
    expect(interceptor).toBeDefined();
  });

  // ─────────────────────────────────────────
  // content yoksa direkt geçmeli
  // ─────────────────────────────────────────
  describe('body.content yoksa', () => {
    it('content olmayan body ile analyzeContent çağrılmamalı', async () => {
      const mockContext = {
        switchToHttp: () => ({
          getRequest: () => ({ body: {} }),
        }),
      } as any;

      const next = createNextHandler();
      await interceptor.intercept(mockContext, next);
      expect(mockAiService.analyzeContent).not.toHaveBeenCalled();
      expect(next.handle).toHaveBeenCalled();
    });

    it('body null ise de analyzeContent çağrılmamalı', async () => {
      const mockContext = {
        switchToHttp: () => ({
          getRequest: () => ({ body: null }),
        }),
      } as any;

      const next = createNextHandler();
      await interceptor.intercept(mockContext, next);
      expect(mockAiService.analyzeContent).not.toHaveBeenCalled();
    });

    // ★ FIX-05: title+content birleştirme testi
    it('title varsa ama content yoksa da analyzeContent çağrılmalı', async () => {
      const mockReq = { body: { title: 'Test başlık' } };
      const mockContext = {
        switchToHttp: () => ({ getRequest: () => mockReq }),
      } as any;

      const next = createNextHandler();
      await interceptor.intercept(mockContext, next);
      expect(mockAiService.analyzeContent).toHaveBeenCalledWith('Test başlık');
    });

    it('title + content birlikte moderasyona girmeli', async () => {
      const mockReq = { body: { title: 'Başlık', content: 'İçerik' } };
      const mockContext = {
        switchToHttp: () => ({ getRequest: () => mockReq }),
      } as any;

      const next = createNextHandler();
      await interceptor.intercept(mockContext, next);
      expect(mockAiService.analyzeContent).toHaveBeenCalledWith('İçerik Başlık');
    });
  });

  // ─────────────────────────────────────────
  // normal içerik → geçmeli
  // ─────────────────────────────────────────
  describe('normal içerik', () => {
    it('toksik olmayan içerik next.handle() çağırmalı', async () => {
      const mockReq = { body: { content: 'Bugün hava çok güzel!' } };
      const mockContext = {
        switchToHttp: () => ({ getRequest: () => mockReq }),
      } as any;

      const next = createNextHandler();
      await interceptor.intercept(mockContext, next);
      expect(next.handle).toHaveBeenCalled();
    });

    it('sentiment req objesine yazılmalı', async () => {
      (mockAiService.analyzeContent as jest.Mock).mockResolvedValue({
        isToxic: false,
        sentiment: 'positive',
        reason: '',
      });

      const mockReq = { body: { content: 'Harika bir gün!' } };
      const mockContext = {
        switchToHttp: () => ({ getRequest: () => mockReq }),
      } as any;

      await interceptor.intercept(mockContext, createNextHandler());
      expect((mockReq as any).sentiment).toBe('positive');
    });
  });

  // ─────────────────────────────────────────
  // toksik içerik → BadRequestException
  // ─────────────────────────────────────────
  describe('toksik içerik', () => {
    beforeEach(() => {
      (mockAiService.analyzeContent as jest.Mock).mockResolvedValue({
        isToxic: true,
        sentiment: 'negative',
        reason: 'Nefret söylemi tespit edildi.',
      });
    });

    it('BadRequestException fırlatmalı', async () => {
      const mockContext = {
        switchToHttp: () => ({
          getRequest: () => ({ body: { content: 'zararlı içerik' } }),
        }),
      } as any;

      await expect(
        interceptor.intercept(mockContext, createNextHandler()),
      ).rejects.toThrow(BadRequestException);
    });

    it('hata mesajı reason içermeli', async () => {
      const mockContext = {
        switchToHttp: () => ({
          getRequest: () => ({ body: { content: 'zararlı içerik' } }),
        }),
      } as any;

      await expect(
        interceptor.intercept(mockContext, createNextHandler()),
      ).rejects.toThrow('Nefret söylemi tespit edildi.');
    });

    it('toksik içerik next.handle() çağırmamalı', async () => {
      const mockContext = {
        switchToHttp: () => ({
          getRequest: () => ({ body: { content: 'zararlı içerik' } }),
        }),
      } as any;

      const next = createNextHandler();
      try {
        await interceptor.intercept(mockContext, next);
      } catch {
        // beklenen hata
      }
      expect(next.handle).not.toHaveBeenCalled();
    });
  });
});
