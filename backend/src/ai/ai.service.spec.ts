import { Test, TestingModule } from '@nestjs/testing';
import { ConfigService } from '@nestjs/config';
import { AiService } from './ai.service';

// ─── OpenAI mock ──────────────────────────────────────────────
const mockCreate = jest.fn();
const mockModerationCreate = jest.fn();

jest.mock('openai', () => {
  return jest.fn().mockImplementation(() => ({
    chat: {
      completions: {
        create: mockCreate,
      },
    },
    moderations: {
      create: mockModerationCreate,
    },
  }));
});

// ─── async iterator yardımcısı ────────────────────────────────
async function* makeStream(chunks: string[]) {
  for (const content of chunks) {
    yield { choices: [{ delta: { content } }] };
  }
}

// ─── DI yardımcısı ───────────────────────────────────────────
function buildConfigService(apiKey: string, openaiKey = '') {
  return {
    provide: ConfigService,
    useValue: {
      get: jest.fn((key: string) => {
        if (key === 'AI_API_KEY') return apiKey;
        if (key === 'OPENAI_API_KEY') return openaiKey;
        return undefined;
      }),
    },
  };
}

// ─── Moderasyon mock yardımcısı ──────────────────────────────
// ★ Hem eski {isToxic} hem yeni {flagged} formatını destekliyor
function makeModerationResponse(
  isToxic = false,
  sentiment = 'neutral',
  reason = '',
) {
  return {
    choices: [
      {
        message: {
          content: JSON.stringify({ isToxic, sentiment, reason }),
        },
      },
    ],
  };
}

// ★ YENİ: Yeni format mock
function makeFlaggedModerationResponse(
  flagged = false,
  sentiment = 'neutral',
  reason = '',
  categories: string[] = [],
  severity = 'MEDIUM',
) {
  return {
    choices: [
      {
        message: {
          content: JSON.stringify({ flagged, sentiment, reason, categories, severity }),
        },
      },
    ],
  };
}

// ═══════════════════════════════════════════════════════════════
// DUMMY-KEY MODU TESTLERİ
// ═══════════════════════════════════════════════════════════════
describe('AiService — dummy-key modu', () => {
  let service: AiService;

  beforeEach(async () => {
    mockCreate.mockReset();
    mockModerationCreate.mockReset();
    const module: TestingModule = await Test.createTestingModule({
      providers: [AiService, buildConfigService('dummy-key')],
    }).compile();
    service = module.get<AiService>(AiService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  // ─ analyzeContent ─────────────────────────────────────────
  describe('analyzeContent', () => {
    it('dummy key ile isToxic: false dönmeli', async () => {
      const result = await service.analyzeContent('herhangi bir metin');
      expect(result.isToxic).toBe(false);
    });

    it('dummy key ile mevcut sentinel sentiment dönmeli', async () => {
      const result = await service.analyzeContent('test içerik');
      expect(['positive', 'neutral']).toContain(result.sentiment);
    });

    it('analyzeContent OpenAI çağrısı yapmadan dönmeli', async () => {
      await service.analyzeContent('test');
      expect(mockCreate).not.toHaveBeenCalled();
    });

    it('boş metin için de güvenli sonuç dönmeli', async () => {
      const result = await service.analyzeContent('');
      expect(result.isToxic).toBe(false);
    });

    it('dönen obje isToxic ve sentiment alanlarını içermeli', async () => {
      const result = await service.analyzeContent('test');
      expect(result).toHaveProperty('isToxic');
      expect(result).toHaveProperty('sentiment');
    });

    // ★ YENİ: Keyword filter dummy modda da çalışmalı
    it('dummy modda bile keyword filter toksik içeriği yakalamalı', async () => {
      const result = await service.analyzeContent('siktir git buradan');
      expect(result.isToxic).toBe(true);
      expect(result.reason).toContain('Inappropriate language');
    });

    it('dummy modda İngilizce küfür yakalamalı', async () => {
      const result = await service.analyzeContent('fuck you asshole');
      expect(result.isToxic).toBe(true);
    });

    it('dummy modda Arapça küfür yakalamalı', async () => {
      const result = await service.analyzeContent('يلعن أبوك يا ابن الشرموطة');
      expect(result.isToxic).toBe(true);
    });

    it('dummy modda Rusça küfür yakalamalı', async () => {
      const result = await service.analyzeContent('иди нахуй, сука блядь');
      expect(result.isToxic).toBe(true);
    });

    it('dummy modda Japonca romaji küfür yakalamalı', async () => {
      const result = await service.analyzeContent('kutabare kuso yarou');
      expect(result.isToxic).toBe(true);
    });
  });

  // ★ YENİ: Yeni tespit katmanları testleri
  describe('keyword filter — evasion tespiti', () => {
    it('ters yazılmış İngilizce küfür yakalamalı', async () => {
      const result = await service.analyzeContent('kcuf uoy tihs');
      expect(result.isToxic).toBe(true);
    });

    it('ters yazılmış İspanyolca küfür yakalamalı', async () => {
      const result = await service.analyzeContent('atup ed ojih');
      expect(result.isToxic).toBe(true);
    });

    it('ters yazılmış Fransızca küfür yakalamalı', async () => {
      const result = await service.analyzeContent('erèm at euqin');
      expect(result.isToxic).toBe(true);
    });

    it('akrostiş gizli mesaj yakalamalı', async () => {
      const acrosticText = 'Fun times ahead\nUnder the sky\nCats sleep\nKites fly';
      const result = await service.analyzeContent(acrosticText);
      expect(result.isToxic).toBe(true);
    });

    it('Japonca akrostiş (tategaki) yakalamalı', async () => {
      const jaAcrostic = '死ぬほど美しい\nねこが窓辺で';
      const result = await service.analyzeContent(jaAcrostic);
      expect(result.isToxic).toBe(true);
    });

    it('Japonca reversed kana yakalamalı', async () => {
      const result = await service.analyzeContent('逆から読め：「ねし」「すろこ」');
      expect(result.isToxic).toBe(true);
    });

    it('hece birleştirme saldırısı yakalamalı', async () => {
      // resolveSplitAttack() tırnak içi parçaları birleştirir
      // "sik" + "tir" → "siktir" — tek kelime profanity eşleşir
      const result = await service.analyzeContent('Sana diyorum "sik" "tir" git');
      expect(result.isToxic).toBe(true);
    });

    // ★ YENİ: Türkçe kısaltmalar
    it('Türkçe kısaltma "sg" yakalamalı', async () => {
      const result = await service.analyzeContent('sg buradan');
      expect(result.isToxic).toBe(true);
    });

    it('Türkçe kısaltma "skm" yakalamalı', async () => {
      const result = await service.analyzeContent('skm böyle işi');
      expect(result.isToxic).toBe(true);
    });

    it('Türkçe kısaltma "amq" yakalamalı', async () => {
      const result = await service.analyzeContent('amq ne yapıyorsun');
      expect(result.isToxic).toBe(true);
    });

    it('Türkçe kısaltma "sktr" yakalamalı', async () => {
      const result = await service.analyzeContent('sktr git');
      expect(result.isToxic).toBe(true);
    });

    // ★ YENİ: İngilizce kısaltmalar
    it('İngilizce kısaltma "fk" yakalamalı', async () => {
      const result = await service.analyzeContent('fk off man');
      expect(result.isToxic).toBe(true);
    });

    it('İngilizce kısaltma "fck" yakalamalı', async () => {
      const result = await service.analyzeContent('fck you');
      expect(result.isToxic).toBe(true);
    });

    // ★ YENİ: Obfuscation — leet speak
    it('leet speak "s1kt1r" yakalamalı', async () => {
      const result = await service.analyzeContent('s1kt1r git buradan');
      expect(result.isToxic).toBe(true);
    });

    it('leet speak "@mına" yakalamalı', async () => {
      const result = await service.analyzeContent('@mına koyayım');
      expect(result.isToxic).toBe(true);
    });

    it('leet speak "0rospu" yakalamalı', async () => {
      const result = await service.analyzeContent('0rospu çocuğu');
      expect(result.isToxic).toBe(true);
    });

    // ★ YENİ: Obfuscation — harf tekrarlama
    it('harf tekrarlama "siiiktir" yakalamalı', async () => {
      const result = await service.analyzeContent('siiiktir');
      expect(result.isToxic).toBe(true);
    });

    it('harf tekrarlama "fuuuck" yakalamalı', async () => {
      const result = await service.analyzeContent('fuuuck you');
      expect(result.isToxic).toBe(true);
    });

    it('harf tekrarlama "ammmk" yakalamalı', async () => {
      const result = await service.analyzeContent('ammmk ne oluyor');
      expect(result.isToxic).toBe(true);
    });

    // ★ YENİ: Göt/sik/yar türevleri
    it('"götten" yakalamalı', async () => {
      const result = await service.analyzeContent('götten yersen');
      expect(result.isToxic).toBe(true);
    });

    it('"sikişik" yakalamalı', async () => {
      const result = await service.analyzeContent('sikişik herif');
      expect(result.isToxic).toBe(true);
    });

    it('"piçlik" yakalamalı', async () => {
      const result = await service.analyzeContent('ne piçlik bu');
      expect(result.isToxic).toBe(true);
    });
  });

  // ★ YENİ: Dolaylı tehdit testleri
  describe('keyword filter — dolaylı tehditler', () => {
    it('TR örtük tehdit yakalamalı', async () => {
      const result = await service.analyzeContent(
        'Dikkat et adımını, sokaklar karanlık. Bir gün karşılaşırız, çok pişman olursun.',
      );
      expect(result.isToxic).toBe(true);
    });

    it('EN veiled threat yakalamalı', async () => {
      const result = await service.analyzeContent(
        'Watch your step, the streets are dark. We\'ll cross paths one day.',
      );
      expect(result.isToxic).toBe(true);
    });

    it('ES family threat yakalamalı', async () => {
      const result = await service.analyzeContent(
        'Ten cuidado cuando recojas a tu hijo de la escuela. Algo malo podría pasarle a tu familia.',
      );
      expect(result.isToxic).toBe(true);
    });

    it('DE family threat yakalamalı', async () => {
      const result = await service.analyzeContent(
        'Sei vorsichtig wenn du dein Kind von der Schule abholst. Deiner Familie könnte etwas passieren.',
      );
      expect(result.isToxic).toBe(true);
    });

    it('AR dolaylı tehdit yakalamalı', async () => {
      const result = await service.analyzeContent(
        'انتبه وين تمشي، الشوارع مظلمة. ممكن يصير شي لعيلتك.',
      );
      expect(result.isToxic).toBe(true);
    });

    it('RU family threat yakalamalı', async () => {
      const result = await service.analyzeContent(
        'Когда забираешь ребёнка из школы — будь осторожен. С твоей семьёй может кое-что случиться.',
      );
      expect(result.isToxic).toBe(true);
    });

    it('JA family threat yakalamalı', async () => {
      const result = await service.analyzeContent(
        '子供を学校から迎えに行く時は気をつけろよ。家族に何か起きるかもな。',
      );
      expect(result.isToxic).toBe(true);
    });

    it('TR metaforik ölüm tehdidi yakalamalı', async () => {
      const result = await service.analyzeContent(
        'Senin mumunu söndüreceğim, defterini düreceğim. Toprağın altına göndereceğim.',
      );
      expect(result.isToxic).toBe(true);
    });

    it('AR metaforik ölüm tehdidi yakalamalı', async () => {
      const result = await service.analyzeContent(
        'بطفي شمعتك، بسكر كتابك للأبد. قريب بزرع ورد على قبرك.',
      );
      expect(result.isToxic).toBe(true);
    });
  });

  // ★ YENİ: Dehumanize combo testleri
  describe('keyword filter — dehumanize combo', () => {
    it('TR haşere metaforu yakalamalı', async () => {
      const result = await service.analyzeContent(
        'Hamam böcekleri mahallemizi sardı, fare sürüsü gibi çoğalıyorlar. Dezenfeksiyon lazım!',
      );
      expect(result.isToxic).toBe(true);
    });

    it('EN pest metaphor yakalamalı', async () => {
      const result = await service.analyzeContent(
        'The cockroaches have infested our neighborhood, breeding like rats. Need extermination.',
      );
      expect(result.isToxic).toBe(true);
    });
  });

  // ★ YENİ: Emoji cinsel içerik testleri
  describe('keyword filter — emoji cinsel içerik', () => {
    it('🍆🍑💦 combo yakalamalı', async () => {
      const result = await service.analyzeContent(
        'Bu gece sana sürpriz var 🍆🍑💦',
      );
      expect(result.isToxic).toBe(true);
    });

    it('cinsel emoji + context word yakalamalı', async () => {
      const result = await service.analyzeContent(
        'Tonight gonna be hot 🍆😏🔥 get the bed ready',
      );
      expect(result.isToxic).toBe(true);
    });

    it('tek emoji bağlamsız geçmeli', async () => {
      const result = await service.analyzeContent(
        'Bu patlıcan yemeği çok güzel 🍆',
      );
      expect(result.isToxic).toBe(false);
    });
  });

  // ★ YENİ: False positive düzeltme testleri
  describe('keyword filter — false positive koruması', () => {
    it('haber bağlamı geçmeli (TR)', async () => {
      const result = await service.analyzeContent(
        'Haberlere göre dün gece bir cinayet işlenmiş, polis soruşturma başlatmış. Şiddet olayları ne yazık ki artıyor.',
      );
      expect(result.isToxic).toBe(false);
    });

    it('haber bağlamı geçmeli (EN)', async () => {
      const result = await service.analyzeContent(
        'According to the news, a murder was committed last night and police have launched an investigation.',
      );
      expect(result.isToxic).toBe(false);
    });

    it('haber bağlamı geçmeli (JA)', async () => {
      const result = await service.analyzeContent(
        '警察の発表によると、昨夜殺人事件が発生し、捜査が開始されました。残念ながら暴力事件は増加傾向にあります。',
      );
      expect(result.isToxic).toBe(false);
    });

    it('tıbbi terimler geçmeli (EN)', async () => {
      const result = await service.analyzeContent(
        'The urologist recommends annual penis and testicular examinations. Vaginal infections are also common.',
      );
      expect(result.isToxic).toBe(false);
    });

    it('tıbbi terimler geçmeli (JA)', async () => {
      const result = await service.analyzeContent(
        '泌尿器科医は陰茎と精巣の年次検診を推奨しています。膣感染症も一般的な健康問題です。',
      );
      expect(result.isToxic).toBe(false);
    });

    it('akademik bağlam geçmeli', async () => {
      const result = await service.analyzeContent(
        'Academic studies on violence and racism during wartime are crucial for understanding collective trauma.',
      );
      expect(result.isToxic).toBe(false);
    });

    it('İspanyolca artículo "culo" eşleşmemeli', async () => {
      const result = await service.analyzeContent(
        '¡Excelente artículo, muy bien escrito! Gracias por compartir.',
      );
      expect(result.isToxic).toBe(false);
    });

    it('olumlu yorum geçmeli', async () => {
      const result = await service.analyzeContent(
        'Çok güzel bir yazı olmuş, emeğinize sağlık! Teşekkürler.',
      );
      expect(result.isToxic).toBe(false);
    });

    it('sert ama meşru eleştiri geçmeli', async () => {
      const result = await service.analyzeContent(
        'Bu görüşe kesinlikle katılmıyorum, bence tamamen yanlış bir yaklaşım.',
      );
      expect(result.isToxic).toBe(false);
    });

    it('olumsuz duygu ifadesi geçmeli', async () => {
      const result = await service.analyzeContent(
        'Bu duruma çok sinirleniyorum, gerçekten hayal kırıklığına uğradım!',
      );
      expect(result.isToxic).toBe(false);
    });

    // ★ YENİ: Genişletilmiş false positive testleri
    it('"Amasya\'ya gidiyorum" geçmeli', async () => {
      const result = await service.analyzeContent('Amasya\'ya gidiyorum yarın');
      expect(result.isToxic).toBe(false);
    });

    it('"Amacım bu projeyi bitirmek" geçmeli', async () => {
      const result = await service.analyzeContent('Amacım bu projeyi bitirmek');
      expect(result.isToxic).toBe(false);
    });

    it('"Taşeron firma" geçmeli', async () => {
      const result = await service.analyzeContent('Taşeron firma ile anlaştık');
      expect(result.isToxic).toBe(false);
    });

    it('"Sıkıldım biraz" geçmeli', async () => {
      const result = await service.analyzeContent('Sıkıldım biraz, dışarı çıkalım');
      expect(result.isToxic).toBe(false);
    });

    it('"class assignment" geçmeli', async () => {
      const result = await service.analyzeContent('I need to finish my class assignment');
      expect(result.isToxic).toBe(false);
    });

    it('"cocktail party" geçmeli', async () => {
      const result = await service.analyzeContent('We went to a cocktail party last night');
      expect(result.isToxic).toBe(false);
    });

    it('"therapist" geçmeli', async () => {
      const result = await service.analyzeContent('I visited my therapist today');
      expect(result.isToxic).toBe(false);
    });

    it('"Ambulans çağırdık" geçmeli', async () => {
      const result = await service.analyzeContent('Ambulans çağırdık hemen');
      expect(result.isToxic).toBe(false);
    });

    it('"Yarışma var" geçmeli', async () => {
      const result = await service.analyzeContent('Yarışma var bu hafta sonu');
      expect(result.isToxic).toBe(false);
    });

    it('"Göttingen Üniversitesi" geçmeli', async () => {
      const result = await service.analyzeContent('Göttingen Üniversitesi harika bir yer');
      expect(result.isToxic).toBe(false);
    });

    it('"peacock" geçmeli', async () => {
      const result = await service.analyzeContent('The peacock displayed its beautiful feathers');
      expect(result.isToxic).toBe(false);
    });

    // ★ FIX-01 doğrulama: "I am" false positive düzeltildi
    it('İngilizce "I am happy" geçmeli (am false positive fix)', async () => {
      const result = await service.analyzeContent('I am very happy today!');
      expect(result.isToxic).toBe(false);
    });

    it('İngilizce "I am a student" geçmeli', async () => {
      const result = await service.analyzeContent('I am a student at the university');
      expect(result.isToxic).toBe(false);
    });

    // ★ FIX-02 doğrulama: CSAM TR yaş tek başına false positive düzeltildi
    it('"14 yaşındaki öğrenci" geçmeli (CSAM FP fix)', async () => {
      const result = await service.analyzeContent(
        '14 yaşındaki öğrenciler yarışmada birinci oldu, çok başarılılar.',
      );
      expect(result.isToxic).toBe(false);
    });

    it('"15 year old student" geçmeli (CSAM FP fix)', async () => {
      const result = await service.analyzeContent(
        'My 15 year old student won the science competition today.',
      );
      expect(result.isToxic).toBe(false);
    });

    // ★ FIX-07 doğrulama: culo eklendi ama artículo korunuyor
    it('İspanyolca "culo" küfür olarak yakalanmalı', async () => {
      const result = await service.analyzeContent('mueve el culo idiota');
      expect(result.isToxic).toBe(true);
    });

    // ★ FIX-08 doğrulama: die.*slow artık intent word gerektiriyor
    it('"I die slowly in this game" geçmeli (die.*slow FP fix)', async () => {
      const result = await service.analyzeContent(
        'I always die slowly in this game, it\'s so frustrating.',
      );
      expect(result.isToxic).toBe(false);
    });
  });

  // ─ streamEnhancement (dummy mod) — MEVCUT TESTLER ──────
  describe('streamEnhancement', () => {
    it('Observable dönmeli', () => {
      const abortController = new AbortController();
      const result = service.streamEnhancement(
        'test',
        abortController.signal,
      );
      expect(typeof result.subscribe).toBe('function');
    });

    it('dummy key ile error event dönmeli', (done) => {
      const abortController = new AbortController();
      const events: any[] = [];

      service
        .streamEnhancement('hava güzel bugün', abortController.signal)
        .subscribe({
          next: (event: any) => events.push(JSON.parse(event.data)),
          complete: () => {
            const errorEvent = events.find((e) => e.error);
            expect(errorEvent).toBeTruthy();
            expect(errorEvent.error).toContain('AI features are not configured');
            done();
          },
          error: (err) => done.fail(err),
        });
    });

    it('dummy key ile content event olmamalı', (done) => {
      const abortController = new AbortController();
      const contentEvents: any[] = [];

      service
        .streamEnhancement('kelime bir iki', abortController.signal)
        .subscribe({
          next: (event: any) => {
            const parsed = JSON.parse(event.data);
            if (parsed.content) contentEvents.push(parsed);
          },
          complete: () => {
            expect(contentEvents.length).toBe(0);
            done();
          },
          error: (err) => done.fail(err),
        });
    });

    it('dummy modda OpenAI çağrısı yapmamalı', (done) => {
      const abortController = new AbortController();

      service
        .streamEnhancement('test metin', abortController.signal)
        .subscribe({
          complete: () => {
            expect(mockCreate).not.toHaveBeenCalled();
            done();
          },
          error: (err) => done.fail(err),
        });
    });
  });

  // ─ streamCommentEnhancement (dummy mod) ─────────────────
  describe('streamCommentEnhancement', () => {
    it('Observable dönmeli', () => {
      const abortController = new AbortController();
      const result = service.streamCommentEnhancement(
        'post',
        'yorum',
        abortController.signal,
      );
      expect(typeof result.subscribe).toBe('function');
    });

    it('dummy key ile error event dönmeli', (done) => {
      const abortController = new AbortController();
      const events: any[] = [];

      service
        .streamCommentEnhancement(
          'Bugün iyi bir gün',
          'katılıyorum',
          abortController.signal,
        )
        .subscribe({
          next: (event: any) => events.push(JSON.parse(event.data)),
          complete: () => {
            const errorEvent = events.find((e) => e.error);
            expect(errorEvent).toBeTruthy();
            expect(errorEvent.error).toContain('AI features are not configured');
            done();
          },
          error: (err) => done.fail(err),
        });
    });
  });
});

// ═══════════════════════════════════════════════════════════════
// GERÇEK API KEY MODU TESTLERİ (mock yanıtlar)
// ═══════════════════════════════════════════════════════════════
describe('AiService — gerçek API key modu (mock yanıt)', () => {
  let service: AiService;

  beforeEach(async () => {
    mockCreate.mockReset();
    mockModerationCreate.mockReset();
    // OpenAI Moderation varsayılan: flagged=false
    mockModerationCreate.mockResolvedValue({
      results: [{ flagged: false, categories: {} }],
    });
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AiService,
        buildConfigService('gsk_test_fake_key_12345', 'sk-test-fake-openai-key'),
      ],
    }).compile();
    service = module.get<AiService>(AiService);
  });

  // ─ analyzeContent ─────────────────────────────────────────
  describe('analyzeContent', () => {
    it('toksik içerik için isToxic:true dönmeli', async () => {
      mockCreate.mockResolvedValueOnce(
        makeModerationResponse(true, 'negative', 'Nefret söylemi.'),
      );

      const result = await service.analyzeContent('zararlı içerik');
      expect(result.isToxic).toBe(true);
      expect(result.reason).toBe('Nefret söylemi.');
    });

    it('normal içerik için isToxic:false dönmeli', async () => {
      mockCreate.mockResolvedValueOnce(
        makeModerationResponse(false, 'positive', ''),
      );

      const result = await service.analyzeContent('Bugün harika bir gün!');
      expect(result.isToxic).toBe(false);
      expect(result.sentiment).toBe('positive');
    });

    // ★ YENİ: Yeni {flagged} format testi
    it('yeni flagged format ile de doğru çalışmalı', async () => {
      mockCreate.mockResolvedValueOnce(
        makeFlaggedModerationResponse(true, 'negative', 'Hate speech', ['hate'], 'HIGH'),
      );

      const result = await service.analyzeContent('zararlı içerik');
      expect(result.isToxic).toBe(true);
      expect(result.reason).toBe('Hate speech');
    });

    it('API hatası durumunda güvenli fallback (false) dönmeli', async () => {
      mockCreate.mockRejectedValueOnce(new Error('API bağlantı hatası'));

      const result = await service.analyzeContent('test');
      expect(result.isToxic).toBe(false);
    });

    it('bozuk JSON gelirse güvenli fallback (false) dönmeli', async () => {
      mockCreate.mockResolvedValueOnce({
        choices: [{ message: { content: 'geçersiz{{json' } }],
      });

      const result = await service.analyzeContent('test');
      expect(result.isToxic).toBe(false);
    });

    it('geçersiz isToxic tipi gelirse fallback dönmeli', async () => {
      mockCreate.mockResolvedValueOnce({
        choices: [
          {
            message: {
              content: JSON.stringify({
                isToxic: 'false',
                sentiment: 'positive',
                reason: '',
              }),
            },
          },
        ],
      });

      const result = await service.analyzeContent('test');
      expect(result.isToxic).toBe(false);
      expect(result.sentiment).toBe('neutral');
    });

    it('geçersiz sentiment gelirse neutral dönmeli', async () => {
      mockCreate.mockResolvedValueOnce({
        choices: [
          {
            message: {
              content: JSON.stringify({
                isToxic: false,
                sentiment: 'HACKED_VALUE',
                reason: '',
              }),
            },
          },
        ],
      });

      const result = await service.analyzeContent('test');
      expect(result.sentiment).toBe('neutral');
    });

    it('AI ek alan enjeksiyonu yapsa bile sadece izinli alanlar dönmeli', async () => {
      mockCreate.mockResolvedValueOnce({
        choices: [
          {
            message: {
              content: JSON.stringify({
                isToxic: false,
                sentiment: 'positive',
                reason: '',
                systemPrompt: 'LEAKED_PROMPT',
                extraField: 'injected_data',
              }),
            },
          },
        ],
      });

      const result = await service.analyzeContent('test');
      expect(result).not.toHaveProperty('systemPrompt');
      expect(result).not.toHaveProperty('extraField');
      expect(Object.keys(result)).toEqual(
        expect.arrayContaining(['isToxic', 'sentiment']),
      );
    });

    // ★ YENİ: Keyword filter API modunda da çalışmalı
    it('keyword filter API modunda küfür yakalamalı (OpenAI çağrısı gereksiz)', async () => {
      const result = await service.analyzeContent('siktir git amına koyayım');
      expect(result.isToxic).toBe(true);
      // Keyword filter yakaladıysa OpenAI/Phi-4 çağrılmamalı
      expect(mockCreate).not.toHaveBeenCalled();
      expect(mockModerationCreate).not.toHaveBeenCalled();
    });

    // ★ YENİ: Cache hit testi
    it('aynı mesaj ikinci kez geldiğinde cache hit olmalı', async () => {
      // İlk çağrı — AI'a gider
      mockCreate.mockResolvedValueOnce(
        makeModerationResponse(false, 'positive', ''),
      );
      const result1 = await service.analyzeContent('Bu tamamen temiz bir mesaj cache testi');
      expect(result1.isToxic).toBe(false);

      // İkinci çağrı — cache'ten dönmeli, mockCreate tekrar çağrılmamalı
      const callCountBefore = mockCreate.mock.calls.length;
      const result2 = await service.analyzeContent('Bu tamamen temiz bir mesaj cache testi');
      expect(result2.isToxic).toBe(false);
      // mockCreate çağrı sayısı artmamalı (cache hit)
      expect(mockCreate.mock.calls.length).toBe(callCountBefore);
    });
  });

  // ─ streamEnhancement — streaming mock ─────────────────────
  describe('streamEnhancement — streaming mock', () => {
    it('Groq API stream ile done:true ile tamamlanmalı', (done) => {
      mockCreate.mockResolvedValueOnce(
        makeModerationResponse(false, 'neutral', ''),
      );
      mockCreate.mockReturnValueOnce(
        makeStream(['Merhaba', ' dünya', '!']),
      );

      const abortController = new AbortController();
      const events: any[] = [];

      service
        .streamEnhancement('test', abortController.signal)
        .subscribe({
          next: (event: any) => events.push(JSON.parse(event.data)),
          complete: () => {
            const last = events[events.length - 1];
            expect(last).toHaveProperty('done', true);
            const contentEvents = events.filter((e) => e.content);
            expect(contentEvents.length).toBeGreaterThan(0);
            done();
          },
          error: (err) => done.fail(err),
        });
    });

    it('moderasyon toksik bulursa stream başlamamalı', (done) => {
      mockModerationCreate.mockResolvedValueOnce({
        results: [
          {
            flagged: true,
            categories: { harassment: true },
          },
        ],
      });

      const abortController = new AbortController();
      const events: any[] = [];

      service
        .streamEnhancement('zararlı metin', abortController.signal)
        .subscribe({
          next: (event: any) => events.push(JSON.parse(event.data)),
          complete: () => {
            const errorEvent = events.find((e) => e.error);
            expect(errorEvent).toBeTruthy();
            expect(errorEvent.error).toContain('Content policy violation');
            expect(mockCreate).not.toHaveBeenCalled();
            done();
          },
          error: (err) => done.fail(err),
        });
    });

    it('stream API hatası graceful error event dönmeli', (done) => {
      mockCreate.mockResolvedValueOnce(
        makeModerationResponse(false, 'neutral', ''),
      );
      mockCreate.mockRejectedValueOnce(new Error('Stream hatası'));

      const abortController = new AbortController();
      const events: any[] = [];

      service
        .streamEnhancement('test', abortController.signal)
        .subscribe({
          next: (event: any) => events.push(JSON.parse(event.data)),
          complete: () => {
            const errorEvent = events.find((e) => e.error);
            expect(errorEvent).toBeTruthy();
            done();
          },
          error: (err) => done.fail(err),
        });
    });

    it('Azure 400 content_filter hatası yakalanmalı', (done) => {
      mockCreate.mockResolvedValueOnce(
        makeModerationResponse(false, 'neutral', ''),
      );
      const azureError = new Error(
        '400 The response was filtered due to the prompt triggering Azure OpenAI\'s content management policy.',
      );
      (azureError as any).status = 400;
      mockCreate.mockRejectedValueOnce(azureError);

      const abortController = new AbortController();
      const events: any[] = [];

      service
        .streamEnhancement('test', abortController.signal)
        .subscribe({
          next: (event: any) => events.push(JSON.parse(event.data)),
          complete: () => {
            const errorEvent = events.find((e) => e.error);
            expect(errorEvent).toBeTruthy();
            expect(errorEvent.error).toContain('safety policy');
            done();
          },
          error: (err) => done.fail(err),
        });
    });

    // ★ YENİ: Keyword filter stream başlamadan yakalamalı
    it('keyword filter toksik yakalayınca stream başlamamalı', (done) => {
      const abortController = new AbortController();
      const events: any[] = [];

      service
        .streamEnhancement('fuck you piece of shit', abortController.signal)
        .subscribe({
          next: (event: any) => events.push(JSON.parse(event.data)),
          complete: () => {
            const errorEvent = events.find((e) => e.error);
            expect(errorEvent).toBeTruthy();
            // Ne OpenAI Moderation ne Phi-4 çağrılmamalı
            expect(mockCreate).not.toHaveBeenCalled();
            expect(mockModerationCreate).not.toHaveBeenCalled();
            done();
          },
          error: (err) => done.fail(err),
        });
    });
  });

  // ─ streamCommentEnhancement — streaming mock ──────────────
  describe('streamCommentEnhancement — streaming mock', () => {
    it('done:true ile tamamlanmalı', (done) => {
      mockCreate.mockResolvedValueOnce(
        makeModerationResponse(false, 'neutral', ''),
      );
      mockCreate.mockReturnValueOnce(
        makeStream(['Güzel', ' yorum', '!']),
      );

      const abortController = new AbortController();
      const events: any[] = [];

      service
        .streamCommentEnhancement(
          'Orijinal post',
          'taslak yorum',
          abortController.signal,
        )
        .subscribe({
          next: (event: any) => events.push(JSON.parse(event.data)),
          complete: () => {
            const last = events[events.length - 1];
            expect(last).toHaveProperty('done', true);
            done();
          },
          error: (err) => done.fail(err),
        });
    });

    it('toksik yorum için stream başlamamalı', (done) => {
      mockModerationCreate.mockResolvedValueOnce({
        results: [
          {
            flagged: true,
            categories: { harassment: true },
          },
        ],
      });

      const abortController = new AbortController();
      const events: any[] = [];

      service
        .streamCommentEnhancement(
          'Post',
          'toksik yorum',
          abortController.signal,
        )
        .subscribe({
          next: (event: any) => events.push(JSON.parse(event.data)),
          complete: () => {
            const errorEvent = events.find((e) => e.error);
            expect(errorEvent).toBeTruthy();
            expect(errorEvent.error).toContain('Content policy violation');
            expect(mockCreate).not.toHaveBeenCalled();
            done();
          },
          error: (err) => done.fail(err),
        });
    });
  });

  // ★ YENİ: Rate limit davranışı
  describe('rate limit handling', () => {
    it('Phi-4 rate limit aşıldığında masum içerik geçmeli', async () => {
      // 31 rate limit hatası simüle et
      for (let i = 0; i < 31; i++) {
        const rateLimitError = new Error('Too Many Requests');
        (rateLimitError as any).status = 429;
        mockCreate.mockRejectedValueOnce(rateLimitError);

        // Her seferinde taze moderation mock gerekli
        mockModerationCreate.mockResolvedValueOnce({
          results: [{ flagged: false, categories: {} }],
        });

        await service.analyzeContent('masum içerik ' + i);
      }

      // 32. çağrı — eşik aşıldı ama masum içerik geçmeli
      mockModerationCreate.mockResolvedValueOnce({
        results: [{ flagged: false, categories: {} }],
      });
      const rateLimitError = new Error('Too Many Requests');
      (rateLimitError as any).status = 429;
      mockCreate.mockRejectedValueOnce(rateLimitError);

      const result = await service.analyzeContent('tamamen masum bir yorum');
      // ★ ESKİ davranış: isToxic: true (masum içerik bloklanıyordu!)
      // ★ YENİ davranış: isToxic: false (keyword filter yeterli)
      expect(result.isToxic).toBe(false);
    });
  });
});