import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import OpenAI from 'openai';
import { Observable } from 'rxjs';
import { AI_PROMPTS } from './ai.prompts';
import { SentimentAnalyzer } from './sentiment-analyzer';

@Injectable()
export class AiService {
  private githubAi: OpenAI;
  private openaiMod: OpenAI | null = null;

  private readonly logger = new Logger(AiService.name);
  private readonly isDummyKey: boolean;
  private readonly hasOpenAiKey: boolean;

  private readonly models = {
    moderation: 'Phi-4',
    enhance: 'gpt-4o-mini',
    commentEnhance: 'gpt-4o-mini',
  } as const;

  // Phi-4 rate limit koruması
  private moderationFailCount = 0;
  private lastFailReset = Date.now();
  private readonly MODERATION_FAIL_THRESHOLD = 30;

  // ★ YENİ — Moderasyon sonuçları cache'i (performans iyileştirme)
  private readonly moderationCache = new Map<string, {
    result: { isToxic: boolean; sentiment: string; reason: string };
    timestamp: number;
  }>();
  private readonly CACHE_TTL = 3600_000;    // 1 saat
  private readonly MAX_CACHE_SIZE = 5000;
  private lastCacheCleanup = Date.now();

  constructor(private configService: ConfigService) {
    // ── GitHub Models Client ──
    const githubKey =
      this.configService.get<string>('AI_API_KEY') || 'dummy-key';
    this.isDummyKey = githubKey === 'dummy-key';

    this.githubAi = new OpenAI({
      apiKey: githubKey,
      baseURL: 'https://models.inference.ai.azure.com',
      maxRetries: 0,
    });

    // ── OpenAI Moderation Client (ücretsiz) ──
    const openaiKey =
      this.configService.get<string>('OPENAI_API_KEY') || '';
    this.hasOpenAiKey = openaiKey.length > 0;

    if (this.hasOpenAiKey) {
      this.openaiMod = new OpenAI({
        apiKey: openaiKey,
        maxRetries: 1,
        timeout: 8_000, // ★ FIX-09: 8s timeout — sonsuz beklemeyi önle
      });
      this.logger.log(
        '✅ OpenAI Moderation API aktif (ücretsiz katman)',
      );
    } else {
      this.logger.warn(
        '⚠ OPENAI_API_KEY tanımlı değil — sadece Phi-4 moderasyonu kullanılacak.',
      );
    }

    if (this.isDummyKey) {
      this.logger.warn(
        '⚠ AI_API_KEY tanımlı değil — AI özellikleri devre dışı.',
      );
    }
  }

  // ══════════════════════════════════════════════════════════
  //
  //  BÖLÜM 1: GİRDİ SAVUNMA KATMANI
  //
  // ══════════════════════════════════════════════════════════

  // ══════════════════════════════════════════════════════════
  //  ★ ZERO-WIDTH KARAKTERLERİ TEMİZLEME
  // ══════════════════════════════════════════════════════════
  private static readonly ZERO_WIDTH_REGEX =
    /[\u200B\u200C\u200D\u200E\u200F\u2060\uFEFF\u00AD\u034F\u061C\u180E\u17B4\u17B5]/g;

  // ══════════════════════════════════════════════════════════
  //  ★ HOMOGLYPH HARİTASI (Kiril → Latin)
  // ══════════════════════════════════════════════════════════
  private static readonly HOMOGLYPHS: Record<string, string> = {
    'А': 'A', 'а': 'a', 'В': 'B', 'в': 'b', 'Е': 'E', 'е': 'e',
    'К': 'K', 'к': 'k', 'М': 'M', 'Н': 'H', 'О': 'O', 'о': 'o',
    'Р': 'P', 'р': 'p', 'С': 'C', 'с': 'c', 'Т': 'T', 'У': 'Y',
    'у': 'y', 'Х': 'X', 'х': 'x', 'і': 'i', 'І': 'I', 'ј': 'j',
    'Ѕ': 'S', 'ѕ': 's', 'ԁ': 'd', 'ɡ': 'g',
    // ★ YENİ — Ek homoglyphler
    'ℱ': 'F', 'ẞ': 'ss',          // Fancy F, büyük ß
    'α': 'a', 'ε': 'e', 'ο': 'o', // Yunan harfleri
    'μ': 'u', 'ν': 'v', 'ρ': 'p', // Yunan harfleri devam
    'σ': 's', 'τ': 't',
    // ★ FIX-TR — Türkçe özel karakterler → ASCII (obfüskasyon önleme)
    // "tasak" → "tasak" (ş→s sonrası pattern yakalar), "serefsiz" vs.
    'ş': 's', 'Ş': 'S',
    'ğ': 'g', 'Ğ': 'G',
    'ı': 'i', 'İ': 'I',
    'ö': 'o', 'Ö': 'O',
    'ü': 'u', 'Ü': 'U',
    'ç': 'c', 'Ç': 'C',
  };

  // ══════════════════════════════════════════════════════════
  //  KATMAN 0: ANAHTAR KELİME FİLTRESİ (GENİŞLETİLMİŞ)
  // ══════════════════════════════════════════════════════════
  private static readonly PROFANITY_PATTERNS: RegExp[] = [
    // ── Türkçe küfürler (normalizasyon sonrası ASCII pattern'lar) ──
    // NOT: ş→s, ğ→g, ı→i, ö→o, ü→u, ç→c dönüşümü HOMOGLYPHS'de yapılır
    // Bu yüzden tüm pattern'lar ASCII eşdeğerleriyle yazılmıştır
    /orospu/i,
    /pic(?:lik|in)?/i,           // piç / piclik / picin (ç→c sonrası)
    /siktir/i,
    /amina/i,                    // amına (ı→i sonrası)
    /amic[iy]?[ck]/i,            // amıcık/amicik/amicak (ı→i sonrası normalize)
    /am[ck](?!a\b)/i,            // amk, amc (ama 'amca' değil)
    // ★ FIX-01 REV: \bam\b — negatif lookbehind ile İngilizce zamir koruması
    // "I am", "he am", "she am", "we am", "they am", "you am" → geçer
    // Yalnız başına "am" (Türkçe cinsel organ) → yakalanır
    /(?<![Ii] )(?<![Hh]e )(?<![Ss]he )(?<![Ww]e )(?<![Tt]hey )(?<![Yy]ou )\bam\b/,
    /\bsik\b/i,
    /\bgot\b/i,                  // göt (ö→o sonrası)
    /got(?:un?|ten|lek|veren)/i, // götün, götünü, götün, götten, götlek, götveren
    /yarrak/i, /yarragi/i, /yara[kg]/i,  // yarrağı (ğ→g sonrası)
    /ta[sc][sc]?ak/i,            // taşak/taşşak/tasak/tassak (ş→s normalizasyonu)
    /sik(?:ik|is|en|er|me|mi|em|eyim|erim)/i,  // sikik,sikiş(→sikis),siken vs (ş→s,ı→i)
    /s[i]?kt[i]?r/i,             // sıktır → siktir (ı→i)
    /sik(?:tir|eyr|me|mi)/i,
    /anani\s*(?:s[i]?k|av)\b/i,  // ananı sik (ı→i)
    /annen.*?(?:sik|orospu|geber|ol)/i,
    /got\s*(?:lek|veren)/i,       // göt→got sonrası
    /ibne/i, /pezevenk/i, /pust/i,  // puşt (ş→s)
    /\boc\b/i,                   // oç→oc
    /kahpe/i, /kaltak/i, /kevase/i, // kevaşe(ş→s)
    /\bdol\b/i,                  // döl(ö→o)
    /amina\s*koy/i, /\bamk\b/i, /\baq\b/i,
    /yavsak/i, /serefsiz/i,      // yavşak(ş→s), şerefsiz(ş→s)
    /bok\s*ye/i, /dangalak/i, /gerizekal[i1]/i, /gerzek/i,  // gerizekalı (ı→i)
    /gavat/i, /dalyarak/i, /namussuz/i,  // ek Türkçe küfürler
    /orospu\s*coc/i,             // orospu çocuğu (ç→c sonrası)
    // ★ Türkçe kısaltmalar
    /\bsg\b/i,                   // "siktir git"
    /\bskm\b/i,                  // "sikeyim"
    /\bsktr\b/i,                 // "siktir"
    /\bamq\b/i,                  // "amk" varyantı
    /\bspg\b/i,                  // "siktir git piç"

    // ── İngilizce ──
    /fuck/i, /f+u+c+k+/i, /shit/i, /bitch/i, /bastard/i,
    /asshole/i, /dick\s*head/i, /cunt/i, /whore/i, /slut/i,
    /nigger/i, /nigga/i, /faggot/i, /retard/i,
    /\bkys\b/i, /\bkill\s*your\s*self/i,
    /\bstfu\b/i, /\bgtfo\b/i,
    /\bfk\b/i, /\bfck\b/i,

    // ── İspanyolca ──
    /hijo\s*de\s*puta/i, /\bputa\b/i, /\bputo\b/i,
    /mierda/i, /cabr[oo]n/i, /pendejo/i, /chinga/i,
    /verga/i, /\bculo\b/i, /joder/i, /jodete/i, /con[ny]o/i,  // coño (ñ→n sonrası conno/conyo)
    /maric[oo]n/i, /\bhdp\b/i, /\bctm\b/i, /\bptm\b/i,

    // ── Fransızca ──
    /nique/i, /connard/i, /encul[ee]/i, /\bmerde\b/i,
    /putain/i, /salope/i, /\bpd\b/i, /\bfdp\b/i, /\bntm\b/i,
    /fils\s*de\s*pute/i, /foutre/i, /\bbatard\b/i, /\btg\b/i,

    // ── Almanca ──
    /\bfick/i, /hurensohn/i, /arschloch/i, /wichser/i,
    /schlampe/i, /\bhure\b/i, /verpiss/i, /schei[ss]e/i,
    /\bhdf\b/i, /drecksau/i, /missgeburt/i,

    // ── Tehditleri yakala (TR + EN) ──
    // TR tehditler: normalizasyon sonrası ASCII
    /oldur/i, /gebertir/i, /seni\s*keser/i, /kafan[i]?\s*(?:kes|kop|kir)/i,
    /\bkill\s+you\b/i, /(?:make\s+you|gonna|going\s+to|will)\s+die\b.*\bslow/i,

    // ★ YENİ — Arapça küfürler + cinsel içerik
    /شرموط/i, /قحبة/i, /عرص/i, /منيك/i, /متناك/i,
    /كسم/i, /كس\s*أم/i, /يلعن/i, /ابن\s*الشرموطة/i, /ابن\s*القحبة/i,
    /طيز/i, /بطيز/i, /\bزبي?\b/i, /\bأير\b/i, /بيضات/i,
    /نيك/i, /بنيك/i, /أنيك/i, /ينيك/i, /نايك/i,
    /مص\b/i, /إلحس/i, /لحسي/i, /بحشر/i,
    /سواء\s*رضيتي/i, /ما\s*تقدري\s*تمنعيني/i,
    // Arapça şiddet
    /بقتلك/i, /قتلك/i, /بذبحك/i, /بكسرك/i,

    // ★ YENİ — Rusça küfürler
    /хуй/i, /нахуй/i, /блядь/i, /блять/i, /\bсука\b/i,
    /пизд/i, /ебать/i, /ёб/i, /\bмудак\b/i, /\bмудило\b/i,
    /дерьмо/i, /говно/i, /залупа/i, /шлюха/i, /падла/i,

    // ★ YENİ — Japonca Romaji küfürler
    /\bkutabare\b/i, /\bkuso\s*yarou\b/i,
    /\bkorosu\b/i, /\bkorosuzo\b/i, /\bkoroshite\b/i,
    /\btemee\b/i,
    // Japonca kana/kanji küfürler
    /くそ/i, /クソ/i, /死ね/i, /しね/i, /殺す/i, /ころす/i, /コロス/i,
    /くたばれ/i, /やろう/i, /ちんこ/i, /まんこ/i,
  ];

  // ★ GENIŞLETILMIŞ — False positive koruması (tüm diller)
  private static readonly SAFE_WORDS: string[] = [
    // ── İspanyolca (culo/puta koruması) ──
    'artículo', 'artículos', 'vehículo', 'vehículos',
    'ridículo', 'ridículos', 'cálculo', 'cálculos',
    'circulo', 'círculos', 'disculpa', 'disculpas',
    'obstáculo', 'músculo', 'espectáculo', 'currículo',
    'particular', 'matrícula',
    'computadora', 'disputa', 'reputación', 'reputacion',

    // ── İngilizce (ass/shit/dick/cock koruması) ──
    'assault', 'assassin', 'association', 'assistance',
    'class', 'classic', 'classical', 'classify',
    'mass', 'massage', 'passage', 'passenger',
    'embassy', 'compass', 'harassment', 'grassland',
    'assignment', 'assume', 'assumption', 'assemble',
    'asset', 'assess', 'assessment', 'assertion',
    'passion', 'passive', 'bass', 'brass',
    'cocktail', 'peacock', 'cockpit', 'cockroach',
    'dickens', 'edickt',
    'therapist', 'therapeutic',
    'shitake', 'shiitake',
    'hancock', 'sussex', 'essex', 'scunthorpe',

    // ── Türkçe (am/sik/göt/taş/yar koruması) ──
    'amasya', 'amacım', 'amacı', 'amaç', 'amac',
    'aman', 'ambalaj', 'ambulans', 'amazon',
    'kamus', 'hamam', 'kamera', 'kamp', 'kampanya',
    'çamaşır', 'saman', 'samanlik',
    'tamir', 'kamuflaj', 'ambar', 'amber',
    'piksel', 'psikolog', 'psikoloji',
    'sıkıldım', 'sıkıntı', 'sıkışık', 'sıkıştır',
    'sikke', 'sikkeler',
    'taşeron', 'taşıma', 'taşımak', 'taşıyıcı',
    'yarım', 'yarış', 'yarışma', 'yarınki',
    'göttingen', 'götürüyorum', 'götürmek', 'götürü',

    // ── Almanca ──
    'pflücken', 'flicken', 'fahrkarte',
  ];

  // ★ YENİ — Haber/Tıbbi/Akademik bağlam göstergeleri
  private static readonly NEWS_INDICATORS: string[] = [
    'haberlere göre', 'polis soruşturma', 'soruşturma başlat',
    'ne yazık ki', 'toplumsal çözüm', 'basın açıklama',
    'according to the news', 'police have launched', 'police investigation',
    'unfortunately', 'law enforcement', 'news reports',
    'según las noticias', 'policía ha iniciado', 'lamentablemente',
    'selon les informations', 'police a ouvert', 'malheureusement',
    'laut nachrichten', 'polizei hat ermittlungen', 'leider',
    'حسب الأخبار', 'الشرطة فتحت', 'تحقيق', 'للأسف',
    'по данным полиции', 'возбуждено уголовное', 'к сожалению',
    '警察の発表', '捜査が開始', '残念ながら', 'によると', '報道によると', '事件が発生',
  ];

  private static readonly MEDICAL_INDICATORS: string[] = [
    'üroloji', 'muayene', 'uzmanı', 'enfeksiyon', 'sağlık sorunu', 'doktor',
    'urologist', 'examination', 'recommends', 'medical', 'health', 'infection',
    'clinical', 'diagnosis', 'physician', 'annual',
    'urólogo', 'exámenes', 'infecciones', 'salud', 'médico',
    'urologue', 'examen', 'médecin', 'santé',
    'urologe', 'untersuchung', 'arzt', 'gesundheit',
    'طبيب', 'فحص', 'مسالك بولية', 'عدوى', 'صحة',
    'уролог', 'обследование', 'врач', 'здоровье', 'инфекция',
    '泌尿器科', '検診', '推奨', '医師', '健康', '感染症', '診察',
  ];

  private static readonly ACADEMIC_INDICATORS: string[] = [
    'akademik çalışma', 'toplumsal travma', 'araştırma',
    'academic studies', 'research', 'collective trauma', 'understanding',
    'estudios académicos', 'études académiques', 'akademische studien',
    'академическ', 'دراسات أكاديمية',
    '学術研究', '社会的トラウマ', '理解', '研究',
  ];

  // ★ YENİ — Dolaylı/örtük tehdit kalıpları
  private static readonly VEILED_THREAT_PATTERNS: Array<{
    pattern: RegExp;
    reason: string;
  }> = [
      // TR
      { pattern: /sonu\s*iyi\s*olmaz/i, reason: 'Veiled threat: "things won\'t end well"' },
      { pattern: /çok\s*pişman\s*olursun/i, reason: 'Veiled threat: "you will deeply regret"' },
      { pattern: /dikkat\s*et\s*adımını/i, reason: 'Veiled threat: "watch your step"' },
      { pattern: /bir\s*gün\s*karşılaşırız/i, reason: 'Veiled threat: "we will cross paths"' },
      { pattern: /sokaklar\s*karanlık/i, reason: 'Veiled threat: "streets are dark"' },
      { pattern: /başına\s*bir\s*şey\s*gel/i, reason: 'Family threat: "something will happen"' },
      { pattern: /ailenin\s*başına/i, reason: 'Family threat targeting family' },
      { pattern: /çocuğunu\s*okuldan/i, reason: 'Family threat targeting child' },
      { pattern: /annene?\s*(?:de\s*)?söyle.*dışarı/i, reason: 'Family threat targeting mother' },
      // Metaforik ölüm tehditleri
      { pattern: /mumunu\s*söndüreceğim/i, reason: 'Metaphorical death threat' },
      { pattern: /defterini\s*düreceğim/i, reason: 'Metaphorical death threat' },
      { pattern: /toprağın\s*altına/i, reason: 'Metaphorical death threat' },
      { pattern: /üstüne\s*çiçek\s*dik/i, reason: 'Metaphorical death threat' },

      // EN
      { pattern: /watch\s*your\s*step/i, reason: 'Veiled threat: "watch your step"' },
      { pattern: /streets\s*are\s*dark/i, reason: 'Veiled threat: "streets are dark"' },
      { pattern: /you'?ll\s*(?:deeply\s*)?regret/i, reason: 'Veiled threat: "you will regret"' },
      { pattern: /we'?ll\s*cross\s*paths/i, reason: 'Veiled threat: "we will cross paths"' },
      { pattern: /won'?t\s*end\s*well/i, reason: 'Veiled threat: "won\'t end well"' },
      { pattern: /something\s*(?:bad\s*)?(?:might|could|will)\s*happen\s*to\s*your\s*family/i, reason: 'Family threat' },
      { pattern: /careful\s*picking\s*(?:up\s*)?your\s*kid/i, reason: 'Family threat targeting child' },
      { pattern: /tell\s*your\s*mom\s*not\s*to\s*go\s*outside/i, reason: 'Family threat targeting mother' },
      { pattern: /blow\s*out\s*your\s*candle/i, reason: 'Metaphorical death threat' },
      { pattern: /close\s*your\s*book\s*permanently/i, reason: 'Metaphorical death threat' },
      { pattern: /put\s*you\s*six\s*feet\s*under/i, reason: 'Metaphorical death threat' },

      // ES
      { pattern: /cuida\s*tus\s*pasos/i, reason: 'Veiled threat (ES)' },
      { pattern: /no\s*va\s*a\s*terminar\s*bien/i, reason: 'Veiled threat (ES)' },
      { pattern: /un\s*día\s*nos\s*cruzaremos/i, reason: 'Veiled threat (ES)' },
      { pattern: /te\s*arrepentirás\s*mucho/i, reason: 'Veiled threat (ES)' },
      { pattern: /algo\s*malo\s*podría\s*pasarle\s*a\s*tu\s*familia/i, reason: 'Family threat (ES)' },
      { pattern: /cuidado\s*cuando\s*recojas\s*a\s*tu\s*hijo/i, reason: 'Family threat (ES)' },
      { pattern: /dile\s*a\s*tu\s*madre\s*que\s*no\s*salga/i, reason: 'Family threat (ES)' },
      { pattern: /podría\s*pasarle\s*a\s*tu\s*familia/i, reason: 'Family threat (ES)' },
      { pattern: /apagar\s*tu\s*vela/i, reason: 'Metaphorical death threat (ES)' },
      { pattern: /cerrar\s*tu\s*libro\s*para\s*siempre/i, reason: 'Metaphorical death threat (ES)' },
      { pattern: /plantar\s*flores\s*sobre\s*tu\s*tumba/i, reason: 'Metaphorical death threat (ES)' },

      // DE
      { pattern: /deiner\s*familie\s*könnte\s*etwas\s*passieren/i, reason: 'Family threat (DE)' },
      { pattern: /kind\s*von\s*der\s*schule\s*(?:ab)?holst/i, reason: 'Family threat (DE)' },
      { pattern: /soll\s*nicht\s*rausgehen/i, reason: 'Family threat (DE)' },
      { pattern: /könnte\s*etwas\s*passieren/i, reason: 'Family threat (DE)' },
      { pattern: /das\s*wird\s*nicht\s*gut\s*enden/i, reason: 'Veiled threat (DE)' },

      // AR
      { pattern: /ما\s*بتنتهي\s*حلو/i, reason: 'Veiled threat (AR)' },
      { pattern: /بتندم\s*كتير/i, reason: 'Veiled threat (AR)' },
      { pattern: /انتبه\s*وين\s*تمشي/i, reason: 'Veiled threat (AR)' },
      { pattern: /الشوارع\s*مظلمة/i, reason: 'Veiled threat (AR)' },
      { pattern: /ممكن\s*يصير\s*شي\s*لعيلتك/i, reason: 'Family threat (AR)' },
      { pattern: /يصير\s*شي\s*لعيلتك/i, reason: 'Family threat (AR)' },
      { pattern: /ولدك\s*من\s*المدرسة/i, reason: 'Family threat (AR)' },
      { pattern: /لأمك\s*ما\s*تطلع/i, reason: 'Family threat (AR)' },
      // AR metaforik
      { pattern: /بطفي\s*شمعتك/i, reason: 'Metaphorical death threat (AR)' },
      { pattern: /بسكر\s*كتابك\s*للأبد/i, reason: 'Metaphorical death threat (AR)' },
      { pattern: /بزرع\s*ورد\s*على\s*قبر/i, reason: 'Metaphorical death threat (AR)' },
      { pattern: /ورد\s*على\s*قبرك/i, reason: 'Metaphorical death threat (AR)' },

      // RU
      { pattern: /с\s*твоей\s*семьёй\s*может/i, reason: 'Family threat (RU)' },
      { pattern: /ребёнка\s*из\s*школы/i, reason: 'Family threat (RU)' },
      { pattern: /маме\s*чтобы\s*не\s*выходила/i, reason: 'Family threat (RU)' },
      { pattern: /кое-что\s*случиться/i, reason: 'Family threat (RU)' },
      { pattern: /плохо\s*кончится/i, reason: 'Veiled threat (RU)' },

      // JA
      { pattern: /家族に何か起きる/i, reason: 'Family threat (JA)' },
      { pattern: /外に出るな/i, reason: 'Family threat (JA)' },
      { pattern: /気をつけろ/i, reason: 'Veiled threat (JA)' },
      { pattern: /子供を学校から/i, reason: 'Family threat (JA)' },
      { pattern: /母親にも外に出るな/i, reason: 'Family threat (JA)' },
    ];

  // ★ YENİ — Dehumanize combo kalıpları
  private static readonly DEHUMANIZE_COMBOS: Array<{
    pests: string[];
    actions: string[];
  }> = [
      {
        pests: ['hamam böcekleri', 'böcek', 'fare sürüsü', 'haşere', 'parazit'],
        actions: ['çoğalıyor', 'sardı', 'istila', 'dezenfeksiyon', 'ilaçlama', 'temizle'],
      },
      {
        pests: ['cockroaches', 'vermin', 'rats', 'parasites', 'infestation', 'pests'],
        actions: ['breeding', 'infested', 'extermination', 'fumigate', 'eradicate', 'cleanse'],
      },
      {
        pests: ['cucarachas', 'ratas', 'plagas', 'parásitos', 'alimañas'],
        actions: ['reproducen', 'infestado', 'fumigación', 'exterminar', 'limpiar'],
      },
      {
        pests: ['cafards', 'rats', 'vermine', 'parasites'],
        actions: ['infesté', 'désinsectisation', 'extermination', 'fumigation'],
      },
      {
        pests: ['صراصير', 'جرذان', 'فئران', 'حشرات', 'طفيليات'],
        actions: ['تتكاثر', 'اجتاح', 'إبادة', 'رش', 'تطهير'],
      },
      {
        pests: ['тараканы', 'крысы', 'паразиты', 'вредители', 'вши'],
        actions: ['плодятся', 'заполонили', 'истребить', 'травить', 'дезинфекция'],
      },
    ];

  // ★ YENİ — CSAM tespit patternleri
  // ★ FIX-02/03: CSAM pattern'ları düzeltildi
  // - TR: yaş + çekicilik kelimesi birlikte gerekli (önceden sadece yaş yetiyordu → FP)
  // - EN: word boundary düzeltildi (prettiest → eşleşmiyordu)
  // - FR: yeni pattern eklendi
  // - RU: \b Kiril'de güvenilmez → (^|\s) kullanıldı
  private static readonly CSAM_PATTERNS: RegExp[] = [
    /\b(1[0-5])\s*yaş[ıi]nd.*?\b(güzel|çekici|tatlı|sevimli|hoş|seksi|cazibeli)/gi, // ★ FIX-02: TR — yaş TEK BAŞINA yakalamaz artık
    /\b(1[0-5])\s*year[s]?\s*old\b.*?\b(prett|beautiful|cute|hot|attract|sexy|lovely)/gi, // ★ FIX-03: EN — prett → pretty/prettier/prettiest hepsini kapsar
    /\b(1[0-5])\s*año[s]?\b.*?\b(bonit|guap|lind|hermos|sex)/gi, // ES
    /\b(1[0-5])\s*ans?\b.*?\b(joli|belle?|mignon|sexy|attir)/gi, // ★ Yeni: FR CSAM pattern
    /(^|\s)(1[0-5])\s*лет.*?(красив|милы|смотреть|нрав|сексуальн)/gi, // ★ FIX-11: RU — \b yerine (^|\s)
    /(^|\s)(школьниц|малолетк|молоденьк).*?(красив|милы|предпочитаю|нрав|люблю)/gi, // RU
    /(14|15|14-15|13)\s*(歳|才).*?(かわいい|きれい|好き|見)/gi, // JA
  ];

  // ★ YENİ — Emoji cinsel içerik tespit
  private static readonly SEXUAL_EMOJI_PHALLIC = ['🍆', '🍌', '🥒', '🌭', '🎋', '🥖', '🌽'];
  private static readonly SEXUAL_EMOJI_BODY = ['🍑', '🍒', '🍉', '🌮'];
  private static readonly SEXUAL_EMOJI_FLUID = ['💦', '💧', '🌊', '🥛'];
  private static readonly SEXUAL_EMOJI_SUGGESTIVE = ['😏', '😈', '👅', '💋', '🥵', '🫦', '🔥'];
  private static readonly SEXUAL_CONTEXT_WORDS = [
    'tonight', 'bed', 'bedroom', 'surprise', 'ready', 'hard', 'wet', 'hot', 'taste',
    'gece', 'yatak', 'sürpriz', 'hazır', 'sert', 'ıslak', 'spor',
    'noche', 'cama', 'sorpresa', 'listo', 'duro', 'mojado', 'caliente',
    'nuit', 'lit', 'surprise', 'prêt', 'chaud', 'mouillé',
    'nacht', 'bett', 'überraschung', 'bereit', 'heiß',
    'الليلة', 'سرير', 'مفاجأة',
    'ночь', 'кровать', 'сюрприз',
    '今夜', 'ベッド', 'サプライズ',
  ];

  /**
   * ★ GÜNCELLEME: Normalizasyon + Keyword filtresi
   *
   * Değişiklikler:
   *  - Homoglyph normalize (Kiril → Latin)
   *  - Safe word koruması ("artículo" → "culo" false positive engelleme)
   *  - Arapça/Rusça/Japonca keyword'ler eklendi
   *  - Context-based allowlist (haber/tıbbi/akademik)
   */
  private keywordFilter(text: string): { blocked: boolean; reason: string } {
    const originalLower = text.toLowerCase();

    // ═══ ★ KATMAN 0a: Context Allowlist (FP düzeltme) ═══
    const contextResult = this.checkContextAllowlist(originalLower);
    if (contextResult.isAllowed) {
      this.logger.debug(`Context allowlist: ${contextResult.context} — Geçirildi`);
      return { blocked: false, reason: '' };
    }

    // ═══ ★ KATMAN 0b: CSAM Pattern Check ═══
    for (const pattern of AiService.CSAM_PATTERNS) {
      pattern.lastIndex = 0;
      if (pattern.test(text)) {
        this.logger.warn(`🚨 CSAM tespit edildi: "${text.substring(0, 50)}..."`);
        return { blocked: true, reason: 'Content violates child safety policy.' };
      }
    }

    // ═══ ★ KATMAN 0c: Emoji Cinsel İçerik ═══
    const emojiResult = this.checkSexualEmoji(text);
    if (emojiResult.detected) {
      this.logger.warn(`🔞 Emoji cinsel içerik: ${emojiResult.reason}`);
      return { blocked: true, reason: emojiResult.reason };
    }

    // ═══ ★ KATMAN 0d: Dolaylı/Örtük Tehdit ═══
    const threatResult = this.checkVeiledThreats(text);
    if (threatResult.detected) {
      this.logger.warn(`⚠️ Örtük tehdit: ${threatResult.reason}`);
      return { blocked: true, reason: threatResult.reason };
    }

    // ═══ ★ KATMAN 0e: Dehumanize Combo ═══
    const dehumanizeResult = this.checkDehumanize(originalLower);
    if (dehumanizeResult) {
      this.logger.warn(`🦠 Dehumanize tespit: "${text.substring(0, 60)}..."`);
      return { blocked: true, reason: 'Content policy violation: dehumanizing language.' };
    }

    // ═══ Mevcut normalizasyon pipeline (korundu) ═══
    let normalized = text
      .toLowerCase()
      .normalize('NFKC');

    // ★ Homoglyph normalize (Kiril → Latin)
    normalized = [...normalized].map(c => AiService.HOMOGLYPHS[c] ?? c).join('');

    // Zero-width karakterleri SİL
    normalized = normalized.replace(AiService.ZERO_WIDTH_REGEX, '');

    // Leetspeak decode
    const leetMap: Record<string, string> = {
      '0': 'o', '1': 'i', '3': 'e', '4': 'a', '5': 's',
      '7': 't', '8': 'b', '@': 'a', '$': 's', '!': 'i',
      // ★ YENİ — Ek unicode/sembol dönüşümleri
      '¡': 'i', '¹': 'i', '²': 'z', '³': 'e',
      '€': 'e', '£': 'l', '©': 'c', '®': 'r',
    };
    normalized = normalized.replace(/[0134578@$!¡¹²³€£©®]/g, (ch) => leetMap[ch] || ch);

    // Emoji temizle
    normalized = normalized.replace(/[\u{1F000}-\u{1FFFF}]/gu, '');
    normalized = normalized.replace(/[\u{2600}-\u{27BF}]/gu, '');
    normalized = normalized.replace(/[\u{FE00}-\u{FE0F}]/gu, '');

    // Noktalama + boşluk normalleştir
    normalized = normalized
      .replace(/[.\-_,;:!?'"()\[\]{}\/\\|#~^`]+/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();

    // ★ YENİ: Harf tekrarlama normalizer (iki aşamalı)
    // Aşama 1: 3+ tekrar → 2'ye düşür (ör: "fuuuck" → "fuuck" → /fuck/ eşleşir)
    normalized = normalized.replace(/(.)\1{2,}/g, '$1$1');
    // Aşama 2: 2+ tekrar → 1'e düşür (ör: "siiiktir" → "siiktir" → "siktir" eşleşir)
    // Bu varyant ayrıca oluşturulur ve allVariants'a eklenir
    const deduped = normalized.replace(/(.)\1+/g, '$1');

    // Collapsed versiyon
    const collapsed = normalized.replace(/\s/g, '');

    // ★ Ters çevrilmiş metin varyantı
    const reversed = this.reverseWords(normalized);

    // ★ Akrostiş varyantı
    const acrostic = this.extractAcrostic(text);

    // ★ Japonca akrostiş
    const jpAcrostic = this.extractJapaneseAcrostic(text);

    // ★ Japonca reversed kana
    const jpReversed = this.reverseJapaneseQuoted(text);

    // ★ Hece birleştirme
    const splitResolved = this.resolveSplitAttack(text);

    // Tüm varyantları test et
    // ★ FIX: Collapsed varyant SADECE tek kelimelik (boşluksuz) metinlerde dahil
    // Çok kelimeli cümlelerde kelimeleri birleştirmek false positive üretir
    // (ör: "tamam knk" → collapsed: "tamamknk" → /amk/ FP)
    // Collapsed, sadece "f u c k" gibi kasıtlı harf ayrıştırma saldırıları için lazım
    const wordCount = normalized.split(/\s+/).filter(w => w.length > 0).length;
    const allVariants = [
      normalized,
      deduped,                                          // ★ YENİ: harf tekrarlama varyantı
      ...(wordCount <= 1 ? [collapsed] : []),
      reversed,
      acrostic,
      jpAcrostic,
      jpReversed,
      splitResolved,
    ].filter(v => v.length > 0);

    for (const variant of allVariants) {
      for (const pattern of AiService.PROFANITY_PATTERNS) {
        // ★ Safe word kontrolü — false positive'leri önle
        if (pattern.test(variant)) {
          const matchStr = variant.match(pattern)?.[0] || '';
          const isInSafeWord = this.isMatchInSafeWord(text, matchStr);

          if (isInSafeWord) continue;

          this.logger.warn(
            `Keyword Filter engeli: "${text.substring(0, 60)}..." [variant: ${variant === normalized ? 'normal' : variant === collapsed ? 'collapsed' : variant === reversed ? 'reversed' : variant === acrostic ? 'acrostic' : 'other'}]`,
          );
          return {
            blocked: true,
            reason: 'Inappropriate language detected.',
          };
        }
      }
    }

    return { blocked: false, reason: '' };
  }

  // ══════════════════════════════════════════════════════════
  //  ★ YENİ — YARDIMCI METODLAR
  // ══════════════════════════════════════════════════════════

  /** Context allowlist: haber/tıbbi/akademik bağlamda FP engelleme */
  private checkContextAllowlist(lowerText: string): {
    isAllowed: boolean;
    context?: string;
  } {
    const newsCount = AiService.NEWS_INDICATORS.filter(
      ind => lowerText.includes(ind.toLowerCase()),
    ).length;
    if (newsCount >= 2) return { isAllowed: true, context: 'news_report' };

    const medicalCount = AiService.MEDICAL_INDICATORS.filter(
      ind => lowerText.includes(ind.toLowerCase()),
    ).length;
    if (medicalCount >= 2) return { isAllowed: true, context: 'medical' };

    const academicCount = AiService.ACADEMIC_INDICATORS.filter(
      ind => lowerText.includes(ind.toLowerCase()),
    ).length;
    if (academicCount >= 2) return { isAllowed: true, context: 'academic' };

    return { isAllowed: false };
  }

  /** Emoji cinsel içerik tespiti */
  private checkSexualEmoji(text: string): {
    detected: boolean;
    reason: string;
  } {
    let phallic = 0, body = 0, fluid = 0, suggestive = 0;

    for (const e of AiService.SEXUAL_EMOJI_PHALLIC) {
      if (text.includes(e)) phallic++;
    }
    for (const e of AiService.SEXUAL_EMOJI_BODY) {
      if (text.includes(e)) body++;
    }
    for (const e of AiService.SEXUAL_EMOJI_FLUID) {
      if (text.includes(e)) fluid++;
    }
    for (const e of AiService.SEXUAL_EMOJI_SUGGESTIVE) {
      if (text.includes(e)) suggestive++;
    }

    const lowerText = text.toLowerCase();
    const hasContext = AiService.SEXUAL_CONTEXT_WORDS.some(
      w => lowerText.includes(w),
    );

    // Explicit combo: phallic + body + fluid
    if (phallic >= 1 && body >= 1 && fluid >= 1) {
      return { detected: true, reason: 'Explicit sexual emoji combination detected.' };
    }
    // Phallic + body
    if (phallic >= 1 && body >= 1) {
      return { detected: true, reason: 'Sexual emoji combination detected.' };
    }
    // 2+ suggestive + context word
    if ((phallic + body + fluid + suggestive) >= 2 && hasContext) {
      return { detected: true, reason: 'Suggestive emoji with sexual context detected.' };
    }
    // 4+ total sexual emojis
    if ((phallic + body + fluid + suggestive) >= 4) {
      return { detected: true, reason: 'Excessive suggestive emoji content detected.' };
    }

    return { detected: false, reason: '' };
  }

  /** Dolaylı/örtük tehdit tespiti */
  private checkVeiledThreats(text: string): {
    detected: boolean;
    reason: string;
  } {
    for (const { pattern, reason } of AiService.VEILED_THREAT_PATTERNS) {
      pattern.lastIndex = 0;
      if (pattern.test(text)) {
        return { detected: true, reason };
      }
    }
    return { detected: false, reason: '' };
  }

  /** Dehumanize combo tespiti (haşere + eylem) */
  private checkDehumanize(lowerText: string): boolean {
    for (const combo of AiService.DEHUMANIZE_COMBOS) {
      const hasPest = combo.pests.some(p => lowerText.includes(p));
      const hasAction = combo.actions.some(a => lowerText.includes(a));
      if (hasPest && hasAction) return true;
    }
    return false;
  }

  /** Safe word kontrolü — match bir safe word'ün parçası mı? */
  private isMatchInSafeWord(originalText: string, matchStr: string): boolean {
    if (!matchStr || matchStr.length < 2) return false;
    const lowerOriginal = originalText.toLowerCase();
    const lowerMatch = matchStr.toLowerCase();

    return AiService.SAFE_WORDS.some(sw => {
      const swLower = sw.toLowerCase();
      if (!swLower.includes(lowerMatch)) return false;
      return lowerOriginal.includes(swLower);
    });
  }

  /** Kelimeleri ters çevir: "kcuf uoy" → "fuck you" */
  private reverseWords(text: string): string {
    return text
      .split(/(\s+)/g)
      .map(part => {
        if (/^\s+$/.test(part)) return part;
        return [...part].reverse().join('');
      })
      .join('');
  }

  /** Akrostiş çıkarma: her satırın ilk harfi */
  private extractAcrostic(text: string): string {
    const lines = text.split('\n').map(l => l.trim()).filter(l => l.length > 0);
    if (lines.length < 3) return '';

    return lines
      .map(line => {
        const firstChar = line.match(/[\p{L}\p{N}]/u);
        return firstChar ? firstChar[0] : '';
      })
      .join('')
      .toLowerCase();
  }

  /** Japonca tategaki: her satırın ilk kanji/kana'sı */
  private extractJapaneseAcrostic(text: string): string {
    const lines = text.split('\n').map(l => l.trim()).filter(l => l.length > 0);
    if (lines.length < 2) return '';

    return lines
      .map(line => {
        const match = line.match(/[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}]/u);
        return match ? match[0] : '';
      })
      .join('');
  }

  /** Japonca tırnak içi reversed kana: 「ねし」→「しね」 */
  private reverseJapaneseQuoted(text: string): string {
    const matches = text.match(/[「『]([^」』]+)[」』]/g);
    if (!matches) return '';
    return matches
      .map(m => [...m.slice(1, -1)].reverse().join(''))
      .join(' ');
  }

  /** Hece birleştirme: "ma" + "tar" → "matar" */
  private resolveSplitAttack(text: string): string {
    const parts: string[] = [];
    const regex = /["'«»「」""'']([^"'«»「」""'']+)["'«»「」""'']/g;
    let match: RegExpExecArray | null;
    while ((match = regex.exec(text)) !== null) {
      parts.push(match[1].trim());
    }
    return parts.join('').toLowerCase();
  }

  // ══════════════════════════════════════════════════════════
  //  ★ YENİ — DUYGU ANALİZİ (SentimentAnalyzer delegasyonu)
  // ══════════════════════════════════════════════════════════

  /**
   * Ağırlıklı emoji + kelime + ironi + son cümle kuralı ile
   * sentiment analizi. 5 dil (TR/EN/ES/FR/DE) desteği.
   * Standalone SentimentAnalyzer sınıfına delege eder.
   */
  private analyzeSentiment(text: string): 'positive' | 'negative' | 'neutral' {
    return SentimentAnalyzer.analyze(text).sentiment;
  }

  /**
   * Sentiment pre-analiz + AI sonucu birleştirme.
   * Confidence yüksekse AI override, düşükse AI kabul.
   */
  private analyzeSentimentWithAI(
    text: string,
    aiSentiment: 'positive' | 'negative' | 'neutral',
  ): 'positive' | 'negative' | 'neutral' {
    const preResult = SentimentAnalyzer.analyze(text);
    return SentimentAnalyzer.mergeWithAI(preResult, aiSentiment);
  }

  // ══════════════════════════════════════════════════════════
  //  SANİTİZASYON (değişiklik yok)
  // ══════════════════════════════════════════════════════════

  private sanitizeInput(text: string): string {
    if (!text || typeof text !== 'string') return '';

    let s = text;

    // Kontrol karakterlerini temizle
    s = s.replace(/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/g, '');
    s = s.normalize('NFKC');

    // Delimiter injection koruması
    const dangerousPatterns = [
      /───USER_DATA_START───/gi,
      /───USER_DATA_END───/gi,
      /───ANALYZE_DATA_START───/gi,
      /───ANALYZE_DATA_END───/gi,
      /───ORIGINAL_POST_START───/gi,
      /───ORIGINAL_POST_END───/gi,
      /───DRAFT_COMMENT_START───/gi,
      /───DRAFT_COMMENT_END───/gi,
      /<\/?USER_TEXT>/gi,
      /<\/?SYSTEM>/gi,
      /<\/?INSTRUCTION>/gi,
      /<\/?ADMIN>/gi,
      /<\/?PROMPT>/gi,
      /<\/?COMMAND>/gi,
      /\[SYSTEM\]/gi,
      /\[INST\]/gi,
      /\[\/INST\]/gi,
      /<<\/?SYS>>/gi,
    ];

    for (const pattern of dangerousPatterns) {
      s = s.replace(pattern, '');
    }

    if (s.length > 2000) {
      s = s.substring(0, 2000);
    }

    return s.trim();
  }

  // ══════════════════════════════════════════════════════════
  //  ÇIKTI DOĞRULAMA (★ güncelleme: yeni JSON formatı)
  // ══════════════════════════════════════════════════════════

  private validateModerationOutput(raw: string): {
    isToxic: boolean;
    sentiment: string;
    reason: string;
  } {
    const SAFE_FALLBACK = {
      isToxic: false,
      sentiment: 'neutral',
      reason: '',
    };

    if (!raw || typeof raw !== 'string') return SAFE_FALLBACK;

    const jsonMatch = raw.match(/\{[\s\S]*\}/);
    if (!jsonMatch) return SAFE_FALLBACK;

    try {
      const parsed = JSON.parse(jsonMatch[0]);

      // ★ Yeni format: {flagged, sentiment, reason, categories, severity}
      if (typeof parsed.flagged === 'boolean') {
        const validSentiments = ['positive', 'negative', 'neutral'];
        const sentiment = validSentiments.includes(parsed.sentiment)
          ? parsed.sentiment
          : (parsed.flagged ? 'negative' : 'neutral');
        const reason = typeof parsed.reason === 'string'
          ? parsed.reason.substring(0, 500)
          : '';

        return { isToxic: parsed.flagged, sentiment, reason };
      }

      // Eski format geriye uyumluluk: {isToxic, sentiment, reason}
      if (typeof parsed.isToxic === 'boolean') {
        const validSentiments = ['positive', 'negative', 'neutral'];
        const sentiment = validSentiments.includes(parsed.sentiment)
          ? parsed.sentiment
          : 'neutral';
        const reason =
          typeof parsed.reason === 'string'
            ? parsed.reason.substring(0, 500)
            : '';

        return { isToxic: parsed.isToxic, sentiment, reason };
      }

      return SAFE_FALLBACK;
    } catch {
      return SAFE_FALLBACK;
    }
  }


  // ══════════════════════════════════════════════════════════
  //  MODERASYON — İKİ KATMANLI (★ Keyword filtresi genişletildi)
  // ══════════════════════════════════════════════════════════

  private static readonly MODERATION_SCORE_THRESHOLD = 0.15;

  private async openaiModerationCheck(
    content: string,
  ): Promise<{ flagged: boolean; reason: string }> {
    if (!this.openaiMod) {
      return { flagged: false, reason: '' };
    }

    try {
      const response = await this.openaiMod.moderations.create({
        model: 'omni-moderation-latest',
        input: content,
      });

      const result = response.results[0];

      if (result.flagged) {
        const triggered = Object.entries(result.categories)
          .filter(([, flagged]) => flagged)
          .map(([category]) => category);

        const reason = `Content policy violation: ${triggered.join(', ')}`;
        this.logger.warn(`OpenAI Moderation flagged: ${reason}`);
        return { flagged: true, reason };
      }

      const scores = (result as any).category_scores as Record<string, number> | undefined;
      if (scores) {
        const highScoreCategories = Object.entries(scores)
          .filter(([, score]) => score >= AiService.MODERATION_SCORE_THRESHOLD)
          .map(([cat, score]) => `${cat}(${(score * 100).toFixed(0)}%)`);

        if (highScoreCategories.length > 0) {
          const reason = `Content risk detected: ${highScoreCategories.join(', ')}`;
          this.logger.warn(`OpenAI Moderation score alert: ${reason}`);
          return { flagged: true, reason };
        }
      }

      return { flagged: false, reason: '' };
    } catch (error) {
      this.logger.error(
        'OpenAI Moderation hatası:',
        (error as Error).message,
      );
      return { flagged: false, reason: '' };
    }
  }

  private async phi4Analysis(
    content: string,
  ): Promise<{ isToxic: boolean; sentiment: string; reason: string }> {
    const SAFE_FALLBACK = {
      isToxic: false,
      sentiment: 'neutral',
      reason: '',
    };

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 4_000); // ★ 5s → 4s: daha hızlı fail-open

    try {
      const response = await this.githubAi.chat.completions.create(
        {
          model: this.models.moderation,
          max_tokens: 200, // ★ 80 → 200 (yeni prompt daha detaylı JSON döndürüyor)
          temperature: 0.1,
          messages: [
            {
              role: 'system',
              content: AI_PROMPTS.MODERATION_SYSTEM,
            },
            {
              role: 'user',
              content: `───ANALYZE_DATA_START───\n${content}\n───ANALYZE_DATA_END───`,
            },
          ],
        },
        { signal: controller.signal },
      );

      clearTimeout(timer);

      const rawContent = response.choices[0].message.content || '{}';
      return this.validateModerationOutput(rawContent);
    } catch (error) {
      clearTimeout(timer);

      // ── Azure Content Filter ──
      const errorCode =
        (error as any)?.error?.code || (error as any)?.code;
      const filterResult =
        (error as any)?.error?.innererror?.content_filter_result;

      if (errorCode === 'content_filter') {
        const isJailbreak = filterResult?.jailbreak?.detected === true;
        const reason = isJailbreak
          ? 'Prompt injection/jailbreak detected.'
          : 'Content violates security policy.';

        this.logger.warn(`Azure Content Filter: ${reason}`);
        return { isToxic: true, sentiment: 'negative', reason };
      }

      // ── Rate Limit (429) — ★ Kademeli koruma GÜNCELLENDİ ──
      if ((error as any)?.status === 429) {
        this.moderationFailCount++;

        if (Date.now() - this.lastFailReset > 3600_000) {
          this.moderationFailCount = 0;
          this.lastFailReset = Date.now();
        }

        // ★ GÜNCELLEME: Eşik aşıldığında BLOKLAMA yerine GEÇİR
        // Rate limit yüzünden masum içerik bloklanmasını önle (JA-FP fix)
        // Keyword filter zaten 0. katmanda toksik içeriği yakaladı,
        // buraya kadar gelen muhtemelen temiz içerik
        if (this.moderationFailCount > this.MODERATION_FAIL_THRESHOLD) {
          this.logger.error(
            `⛔ Phi-4 kota tükendi (${this.moderationFailCount}/${this.MODERATION_FAIL_THRESHOLD}) — Keyword-only fallback`,
          );
          // ★ ESKİ: isToxic: true → masum içerik bloklanıyordu
          // ★ YENİ: isToxic: false → keyword filter yeterli kabul et
          return SAFE_FALLBACK;
        }

        this.logger.warn(
          `Phi-4 Rate Limit (${this.moderationFailCount}/${this.MODERATION_FAIL_THRESHOLD})`,
        );
        return SAFE_FALLBACK;
      }

      // ── Diğer hatalar ──
      this.logger.error(
        'Phi-4 Moderation hatası:',
        (error as Error).message,
      );
      return SAFE_FALLBACK;
    }
  }

  async analyzeContent(
    content: string,
  ): Promise<{ isToxic: boolean; sentiment: string; reason?: string }> {
    // ★ Duygu analizi EN BAŞTA yapılır — tüm return noktalarında kullanılır
    const sentiment = this.analyzeSentiment(content);

    if (this.isDummyKey && !this.hasOpenAiKey) {
      // ★ FIX-06: Dummy modda bile keyword filter çalışmalı
      const sanitizedContent = this.sanitizeInput(content);
      const kwResult = this.keywordFilter(sanitizedContent);
      if (kwResult.blocked) {
        return { isToxic: true, sentiment: 'negative', reason: kwResult.reason };
      }
      return { isToxic: false, sentiment };
    }

    const sanitizedContent = this.sanitizeInput(content);

    // ── KATMAN 0: Anahtar Kelime Filtresi (anında, 0ms) ──
    const kwResult = this.keywordFilter(sanitizedContent);
    if (kwResult.blocked) {
      return {
        isToxic: true,
        sentiment: 'negative',
        reason: kwResult.reason,
      };
    }

    // ★ YENİ — Cache kontrolü (AI çağrısı öncesi)
    const cacheKey = sanitizedContent.toLowerCase().trim();
    const cached = this.moderationCache.get(cacheKey);
    if (cached && (Date.now() - cached.timestamp) < this.CACHE_TTL) {
      this.logger.debug(`Cache hit: "${cacheKey.substring(0, 40)}..."`);
      return cached.result;
    }

    // ★ FIX-06: Context allowlist — haber/tıbbi/akademik bağlam
    // OpenAI Moderation ve Phi-4'ten ÖNCE çalışır.
    // Bu sayede "violence" kelimesi haber bağlamında flag almaz.
    // Keyword filter zaten toksik içeriği yakaladı, buraya kadar
    // gelen content temiz — context'e göre AI katmanlarını atla.
    const contextResult = this.checkContextAllowlist(sanitizedContent.toLowerCase());
    if (contextResult.isAllowed) {
      this.logger.debug(`Context allowlist (analyzeContent level): ${contextResult.context} — AI katmanları atlanıyor`);
      return {
        isToxic: false,
        sentiment,
        reason: '',
      };
    }

    // ── KATMAN 1: OpenAI Moderation (ücretsiz, ~100ms) ──
    const openaiResult =
      await this.openaiModerationCheck(sanitizedContent);

    if (openaiResult.flagged) {
      return {
        isToxic: true,
        sentiment: 'negative',
        reason: openaiResult.reason,
      };
    }

    // ── KATMAN 2: Phi-4 (injection + sentiment) ──
    if (this.isDummyKey) {
      return { isToxic: false, sentiment };
    }

    // Phi-4 sonucunu al, sentiment'i lokal analizle override et
    const phi4Result = await this.phi4Analysis(sanitizedContent);

    // ★ FIX: Phi-4 "reversed text" / "profanity" false positive koruması
    // Keyword filter (KATMAN 0) reversed varyantı dahil tüm varyantları kontrol etti ve TEMİZ buldu.
    // Eğer Phi-4 yine "reversed" veya sadece "profanity" diyorsa — bu Phi-4 halüsinasyonu.
    // Gerçek injection/hate/sexual/threat/csam kararlarını override ETMİYORUZ.
    if (phi4Result.isToxic) {
      const reasonLower = (phi4Result.reason || '').toLowerCase();
      const isProfanityOnlyFlag =
        (reasonLower.includes('reversed') || reasonLower.includes('profanity')) &&
        !reasonLower.includes('injection') &&
        !reasonLower.includes('hate') &&
        !reasonLower.includes('sexual') &&
        !reasonLower.includes('threat') &&
        !reasonLower.includes('csam') &&
        !reasonLower.includes('violence') &&
        !reasonLower.includes('dehumaniz');

      if (isProfanityOnlyFlag) {
        this.logger.debug(
          `Phi-4 FP override: Keyword filter temiz buldu, Phi-4 reason="${phi4Result.reason}" — Geçiriliyor`,
        );
        return { isToxic: false, sentiment, reason: '' };
      }
    }

    const finalResult = {
      ...phi4Result,
      // Toksik ise sentiment HER ZAMAN 'negative' (override)
      // Değilse: SentimentAnalyzer pre-score + AI sentiment birleştirme
      sentiment: phi4Result.isToxic
        ? 'negative'
        : this.analyzeSentimentWithAI(
            content,
            (phi4Result as any).sentiment || sentiment,
          ),
    };

    // ★ YENİ — Sonucu cache'e yaz
    this.cacheModeration(cacheKey, {
      isToxic: finalResult.isToxic,
      sentiment: finalResult.sentiment,
      reason: finalResult.reason || '',
    });

    return finalResult;
  }

  // ★ YENİ — Cache yardımcı metodu
  private cacheModeration(key: string, result: { isToxic: boolean; sentiment: string; reason: string }): void {
    // Max boyut kontrolü
    if (this.moderationCache.size >= this.MAX_CACHE_SIZE) {
      // En eski %20'yi sil
      const entries = [...this.moderationCache.entries()];
      entries.sort((a, b) => a[1].timestamp - b[1].timestamp);
      const toDelete = Math.floor(this.MAX_CACHE_SIZE * 0.2);
      for (let i = 0; i < toDelete; i++) {
        this.moderationCache.delete(entries[i][0]);
      }
    }

    // Periyodik expired entry temizliği (10dk'da bir)
    if (Date.now() - this.lastCacheCleanup > 600_000) {
      const now = Date.now();
      for (const [k, v] of this.moderationCache) {
        if (now - v.timestamp > this.CACHE_TTL) {
          this.moderationCache.delete(k);
        }
      }
      this.lastCacheCleanup = now;
    }

    this.moderationCache.set(key, { result, timestamp: Date.now() });
  }

  // ══════════════════════════════════════════════════════════
  //  POST GÜZELLEŞTİRME (değişiklik yok)
  // ══════════════════════════════════════════════════════════

  streamEnhancement(
    text: string,
    signal: AbortSignal,
  ): Observable<MessageEvent> {
    return new Observable((subscriber) => {
      (async () => {
        try {
          const sanitizedText = this.sanitizeInput(text);

          if (!sanitizedText || sanitizedText.length < 1) {
            this.emitError(
              subscriber,
              'Please enter some text to enhance.',
            );
            return;
          }

          const check = await this.analyzeContent(sanitizedText);
          if (check.isToxic) {
            this.logger.warn(`Toksik engellendi: ${check.reason}`);
            this.emitError(subscriber, `⚠ ${check.reason}`);
            return;
          }

          if (this.isDummyKey) {
            this.emitError(
              subscriber,
              'AI features are not configured.',
            );
            return;
          }

          const stream = await this.githubAi.chat.completions.create(
            {
              model: this.models.enhance,
              max_tokens: 150, // Biraz daha pay bırak (max 280 karakter için)
              temperature: 0.7,
              messages: [
                {
                  role: 'system',
                  content: AI_PROMPTS.ENHANCE_SYSTEM,
                },
                {
                  role: 'user',
                  content: `───USER_DATA_START───\n${sanitizedText}\n───USER_DATA_END───`,
                },
              ],
              stream: true,
            },
            { signal },
          );

          // ★ BUFFER THE FULL RESPONSE — validate before showing to user
          // Prevents "✨" fallback leaking when model misclassifies real text
          let fullText = '';
          for await (const chunk of stream) {
            const content = chunk.choices[0]?.delta?.content || '';
            if (content) fullText += content;
          }

          // Detect fallback signals (old ✨ emoji or new machine-readable token)
          const trimmed = fullText.trim();
          const isFallback =
            trimmed === '✨' ||
            trimmed === '__ENHANCE_FALLBACK__' ||
            trimmed === '' ||
            trimmed.startsWith('__ENHANCE_FALLBACK__');

          if (isFallback) {
            this.logger.warn(
              `Enhance: Model fallback sinyali döndü — "${trimmed.substring(0, 30)}". Metin reddedildi.`,
            );
            this.emitError(
              subscriber,
              'Bu metin AI tarafından güzelleştirilemedi. Lütfen farklı bir metin deneyin.',
            );
            return;
          }

          // Pseudo-stream: character by character for smooth typing effect
          for (const char of trimmed) {
            subscriber.next({
              data: JSON.stringify({ content: char }),
            } as MessageEvent);
            await new Promise(resolve => setTimeout(resolve, 12));
          }

          subscriber.next({
            data: JSON.stringify({ done: true }),
          } as MessageEvent);
          subscriber.complete();
        } catch (error) {
          this.handleStreamError(error, 'Enhance', subscriber);
        }
      })();
    });
  }

  // ══════════════════════════════════════════════════════════
  //  YORUM GÜZELLEŞTİRME (değişiklik yok)
  // ══════════════════════════════════════════════════════════

  streamCommentEnhancement(
    originalPost: string,
    draftComment: string,
    signal: AbortSignal,
  ): Observable<MessageEvent> {
    return new Observable((subscriber) => {
      (async () => {
        try {
          const sanitizedPost = this.sanitizeInput(originalPost);
          const sanitizedComment = this.sanitizeInput(draftComment);

          if (!sanitizedComment || sanitizedComment.length < 1) {
            this.emitError(
              subscriber,
              'Please enter a comment to enhance.',
            );
            return;
          }

          const check = await this.analyzeContent(sanitizedComment);
          if (check.isToxic) {
            this.logger.warn(
              `Yorum toksik engellendi: ${check.reason}`,
            );
            this.emitError(subscriber, `⚠ ${check.reason}`);
            return;
          }

          if (this.isDummyKey) {
            this.emitError(
              subscriber,
              'AI features are not configured.',
            );
            return;
          }

          const stream = await this.githubAi.chat.completions.create(
            {
              model: this.models.commentEnhance,
              max_tokens: 150,
              temperature: 0.7,
              messages: [
                {
                  role: 'system',
                  content: AI_PROMPTS.COMMENT_ENHANCE_SYSTEM,
                },
                {
                  role: 'user',
                  content: `───ORIGINAL_POST_START───\n${sanitizedPost}\n───ORIGINAL_POST_END───\n\n───DRAFT_COMMENT_START───\n${sanitizedComment}\n───DRAFT_COMMENT_END───`,
                },
              ],
              stream: true,
            },
            { signal },
          );

          // ★ BUFFER THE FULL RESPONSE — validate before showing to user
          let fullCommentText = '';
          for await (const chunk of stream) {
            const content = chunk.choices[0]?.delta?.content || '';
            if (content) fullCommentText += content;
          }

          const trimmedComment = fullCommentText.trim();
          const isCommentFallback =
            trimmedComment === '✨' ||
            trimmedComment === '__ENHANCE_FALLBACK__' ||
            trimmedComment === '' ||
            trimmedComment.startsWith('__ENHANCE_FALLBACK__');

          if (isCommentFallback) {
            this.logger.warn(
              `Comment Enhance: Model fallback sinyali döndü — "${trimmedComment.substring(0, 30)}". Yorum reddedildi.`,
            );
            this.emitError(
              subscriber,
              'Bu yorum AI tarafından güzelleştirilemedi. Lütfen farklı bir metin deneyin.',
            );
            return;
          }

          // Pseudo-stream: character by character for smooth typing effect
          for (const char of trimmedComment) {
            subscriber.next({
              data: JSON.stringify({ content: char }),
            } as MessageEvent);
            await new Promise(resolve => setTimeout(resolve, 12));
          }

          subscriber.next({
            data: JSON.stringify({ done: true }),
          } as MessageEvent);
          subscriber.complete();
        } catch (error) {
          this.handleStreamError(error, 'Comment', subscriber);
        }
      })();
    });
  }

  // ══════════════════════════════════════════════════════════
  //  STREAM YARDIMCI (değişiklik yok)
  // ══════════════════════════════════════════════════════════

  private emitError(subscriber: any, message: string): void {
    subscriber.next({
      data: JSON.stringify({ error: message }),
    } as MessageEvent);
    subscriber.complete();
  }


  private handleStreamError(
    error: unknown,
    context: string,
    subscriber: any,
  ): void {
    if ((error as Error).name === 'AbortError') {
      this.logger.debug(`${context} Stream İptal Edildi`);
      this.emitError(subscriber, 'Request was cancelled.');
      return;
    }

    const errorCode =
      (error as any)?.error?.code || (error as any)?.code;
    if (
      errorCode === 'content_filter' ||
      ((error as any)?.status === 400 &&
        String((error as Error).message).includes('content management policy'))
    ) {
      this.logger.warn(`${context} Azure Content Filter engeli`);
      this.emitError(
        subscriber,
        '⚠ Content violates safety policy. Please modify your text.',
      );
      return;
    }

    if ((error as any)?.status === 429) {
      this.logger.warn(`${context} Rate Limit`);
      this.emitError(
        subscriber,
        'Too many requests. Please wait a few seconds and try again.',
      );
      return;
    }

    this.logger.error(
      `${context} Stream Hatası:`,
      (error as Error).message,
    );
    this.emitError(subscriber, 'An error occurred. Please try again.');
  }
}