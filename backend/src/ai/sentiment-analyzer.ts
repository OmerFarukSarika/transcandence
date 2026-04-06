// ══════════════════════════════════════════════════════════════════
// SentimentAnalyzer — Ağırlıklı, çok dilli, ironi-aware sentiment engine
// Standalone utility — hiçbir NestJS bağımlılığı yok
// ══════════════════════════════════════════════════════════════════

export interface SentimentResult {
  sentiment: 'positive' | 'negative' | 'neutral';
  confidence: number;   // 0-10: AI ile birleştirmede kullanılır
  preScore: number;     // ham toplam skor
}

export class SentimentAnalyzer {

  // ─────────────────────────────────────────────────────────────
  //  TURKISH LOCALE NORMALİZASYON
  // ─────────────────────────────────────────────────────────────

  /**
   * Turkish İ → i normalization.
   * JS toLowerCase() converts İ to 'i̇' (i + combining dot above U+0307)
   * which breaks dictionary lookups. This helper removes the combining dot.
   */
  private static turkishLower(text: string): string {
    return text
      .toLowerCase()
      .replace(/\u0307/g, '');  // Remove combining dot above
  }

  // ─────────────────────────────────────────────────────────────
  //  EMOJİ AĞIRLIK HARİTALARI
  // ─────────────────────────────────────────────────────────────

  private static readonly POSITIVE_EMOJIS: Record<string, number> = {
    '😊': 2, '😄': 2, '😃': 2, '😁': 2, '🤗': 2, '😘': 2, '🥰': 3,
    '😍': 3, '🤩': 3, '🥳': 3, '🎉': 3, '🎊': 3,
    '❤️': 3, '💖': 3, '💕': 2, '💗': 2, '💓': 2, '🫶': 2,
    '👍': 2, '👏': 2, '🙌': 2, '💪': 2,
    '🚀': 2, '✨': 2, '🌟': 2, '⭐': 2, '💯': 2,
    '✅': 1, '💡': 1, '🔥': 1, '🎯': 1,
    '😂': 1, '🤣': 1, '🙏': 1,
    '☕': 1, '🌞': 1, '🌈': 1, '🍀': 1,
  };

  private static readonly NEGATIVE_EMOJIS: Record<string, number> = {
    '😢': 2, '😭': 3, '😿': 2,
    '😡': 3, '😠': 3, '🤬': 3, '😤': 2,
    '😞': 2, '😔': 2, '😟': 2, '🥺': 1,
    '😫': 2, '😩': 2, '😣': 2, '😖': 2,
    '🤮': 3, '🤢': 2, '😰': 1, '😱': 1,
    '👎': 2, '💩': 3, '💔': 2,
    '😒': 1, '😑': 1,
  };

  // 🙄 ve 😏 → ironi tespiti için kullanılır (tek başına nötr)
  private static readonly SARCASM_EMOJIS = new Set(['🙄', '😏']);

  // 😤 😡 gibi öfke emojileri — pozitif kelime ile birlikte gelince negatif (frustrasyon/alay)
  private static readonly CONTRADICTION_EMOJIS = new Set(['😤', '😡', '😠', '🤬']);

  private static readonly NEUTRAL_EMOJIS = new Set(['😐', '🤔', '😶', '👀', '🫤']);

  // ─────────────────────────────────────────────────────────────
  //  KELİME AĞIRLIK SÖZLÜKLERİ (5 dil)
  // ─────────────────────────────────────────────────────────────

  private static readonly POSITIVE_WORDS: Record<string, number> = {
    // ── Türkçe ──
    'harika': 3, 'süper': 3, 'mükemmel': 3, 'muhteşem': 3, 'müthiş': 3,
    'enfes': 3, 'şahane': 3, 'olağanüstü': 3, 'kusursuz': 3, 'fevkalade': 3,
    'güzel': 2, 'iyi': 1, 'hoş': 1, 'bayıldım': 3, 'sevdim': 2, 'beğendim': 2,
    'teşekkür': 2, 'teşekkürler': 2, 'tebrik': 3, 'tebrikler': 3,
    'bravo': 3, 'helal': 2, 'aferin': 2, 'eyvallah': 1, 'sağol': 1, 'sağ ol': 1, 'sag ol': 1,
    'eline sağlık': 3, 'emeğinize sağlık': 3, 'emeğinize': 2,
    'mutlu': 2, 'mutluyum': 3, 'heyecanlı': 2, 'heyecanlandırıyor': 2,
    'sevindim': 2, 'gurur': 2, 'minnettar': 2, 'başarılı': 2,
    'keyifli': 2, 'sevgi': 2, 'sevinç': 2, 'umut': 1,
    'inanılmaz güzel': 3, 'çok iyi': 2, 'çok güzel': 2,
    'fena değil': 2,  // negation-positive
    'vay be': 2, 'vay canına': 2,
    'helal olsun': 3,
    // ── İngilizce ──
    'amazing': 3, 'awesome': 3, 'wonderful': 3, 'fantastic': 3, 'excellent': 3,
    'brilliant': 3, 'incredible': 3, 'outstanding': 3, 'superb': 3, 'marvelous': 3,
    'perfect': 3, 'magnificent': 3,
    'great': 2, 'good': 1, 'nice': 1, 'beautiful': 2, 'lovely': 2,
    'love': 3, 'love it': 3, 'loved': 2, 'adore': 3,
    'happy': 2, 'glad': 2, 'pleased': 2, 'thrilled': 3, 'excited': 2,
    'grateful': 2, 'thankful': 2, 'blessed': 2, 'proud': 2,
    'thank': 1, 'thanks': 1, 'thank you': 2,
    'congrats': 3, 'congratulations': 3,
    'well done': 3, 'good job': 2, 'impressive': 2, 'delightful': 2,
    'best': 2, 'best ever': 3,
    'not bad': 2, // negation-positive
    'highly recommended': 3, 'recommended': 1,
    'keep it up': 2,
    // ── İspanyolca ──
    'maravilla': 3, 'maravilloso': 3, 'increíble': 3, 'excelente': 3,
    'genial': 3, 'fantástico': 3, 'estupendo': 3, 'fenomenal': 3,
    'magnífico': 3, 'espléndido': 3, 'fabuloso': 3, 'perfecto': 3,
    'hermoso': 2, 'precioso': 2, 'encantador': 2,
    'encanta': 3, 'me encanta': 3, 'feliz': 2, 'contento': 2,
    'alegre': 2, 'orgulloso': 2, 'agradecido': 2,
    'gracias': 1, 'felicidades': 3, 'impresionante': 2,
    // ── Fransızca ──
    'magnifique': 3, 'superbe': 3, 'formidable': 3, 'merveilleux': 3,
    'extraordinaire': 3, 'splendide': 3, 'sublime': 3, 'remarquable': 3,
    'fantastique': 3, 'incroyable': 3, 'parfait': 3, 'éblouissant': 3,
    'génial': 3, 'brillant': 3,  // 'excellent'/'bravo' already in EN/TR
    'heureux': 2, 'content': 2, 'ravi': 2, 'enchanté': 2, 'fier': 2,
    'j\'adore': 3, 'aime': 2,
    'merci': 1, 'félicitations': 3,
    // ── Almanca ──
    'wunderbar': 3, 'großartig': 3, 'fantastisch': 3, 'ausgezeichnet': 3,
    'hervorragend': 3, 'fabelhaft': 3, 'prächtig': 3, 'phänomenal': 3,
    'erstaunlich': 3, 'bezaubernd': 3, 'entzückend': 3, 'glänzend': 3,
    'toll': 2, 'gut': 1, 'schön': 2, 'super': 3,
    'herrlich': 3, 'perfekt': 3,
    'liebe': 3, 'liebe es': 3, 'ich liebe es': 3,
    'glücklich': 2, 'begeistert': 2, 'stolz': 2, 'dankbar': 2,
    'danke': 1,
    'beeindruckend': 2,
  };

  private static readonly NEGATIVE_WORDS: Record<string, number> = {
    // ── Türkçe ──
    'berbat': 3, 'rezalet': 3, 'iğrenç': 3, 'korkunç': 3, 'felaket': 3,
    'dayanılmaz': 3, 'kabul edilemez': 3,
    'kötü': 2, 'fena': 1, 'bıktım': 2, 'sinir': 2, 'sinirli': 2,
    'üzgün': 2, 'üzüldüm': 2, 'mutsuz': 2, 'hayal kırıklığı': 3,
    'nefret': 3, 'nefret ediyorum': 3, 'kızgın': 2, 'öfkeli': 2,
    'saçmalık': 2, 'saçma': 1, 'sorun': 1,
    'endişe': 1, 'tedirgin': 1, 'çaresiz': 2, 'umutsuz': 2,
    'pişman': 2, 'pişmanım': 2,
    'moral bozuk': 2, 'sinir bozucu': 2,
    'beğenmedim': 2, 'boşa zaman': 2,
    'en kötü': 3,
    'bir de bu eksikti': 2,
    // ── İngilizce ──
    'terrible': 3, 'horrible': 3, 'awful': 3, 'dreadful': 3, 'appalling': 3,
    'pathetic': 3, 'miserable': 3, 'atrocious': 3,
    'worst': 3, 'worst ever': 3, 'worst experience': 3,
    'bad': 2, 'poor': 2, 'useless': 2, 'waste': 2,
    'hate': 3, 'hate it': 3, 'disgusting': 3, 'disgusted': 3,
    'disappointed': 2, 'disappointing': 2, 'frustrating': 2, 'frustrated': 2,
    'angry': 2, 'furious': 3, 'outraged': 3,
    'sad': 2, 'upset': 2, 'heartbroken': 3,
    'annoyed': 2, 'irritated': 2,
    'never coming back': 3, 'never again': 3,
    'total waste': 3, 'waste of time': 3,
    // ── İspanyolca ── ('terrible'/'horrible' already in EN)
    'pésima': 3, 'pésimo': 3,
    'asco': 3, 'asqueroso': 3, 'desastroso': 3, 'espantoso': 3,
    'malo': 2, 'mala': 2, 'peor': 3,
    'odio': 3, 'lo odio': 3, 'detesto': 3,
    'nunca más': 3, 'no lo soporto': 3,
    // ── Fransızca ── ('horrible'/'terrible' already in EN)
    'épouvantable': 3, 'affreux': 3,
    'atroce': 3, 'lamentable': 3, 'déplorable': 3,
    'nul': 2, 'mauvais': 2,
    'déteste': 3, 'je déteste': 3,
    'déception': 2, 'déçu': 2, 'dégoûtant': 3,
    'plus jamais': 3, 'quelle déception': 3,
    // ── Almanca ──
    'schrecklich': 3, 'furchtbar': 3, 'abscheulich': 3, 'entsetzlich': 3,
    'katastrophal': 3, 'grauenhaft': 3, 'miserabel': 3,
    'schlecht': 2, 'übel': 2,
    'hasse': 3, 'ich hasse es': 3, 'hasse es': 3,
    'enttäuscht': 2, 'frustriert': 2, 'wütend': 2, 'traurig': 2,
    'zeitverschwendung': 3, 'nie wieder': 3,
  };

  // ─────────────────────────────────────────────────────────────
  //  ÖZEL İFADE HARİTALARI
  // ─────────────────────────────────────────────────────────────

  /** Direkt sentiment döndüren özel kısa ifadeler */
  private static readonly SPECIAL_SHORT: Record<string, 'positive' | 'negative' | 'neutral'> = {
    // Nötr kısa ifadeler
    'tamam': 'neutral', 'anladım': 'neutral', 'ok': 'neutral', 'okay': 'neutral',
    'olabilir': 'neutral', 'hmm': 'neutral', 'hm': 'neutral', 'evet': 'neutral',
    'hayır': 'neutral', 'belki': 'neutral', 'peki': 'neutral',
    'i see': 'neutral', 'alright': 'neutral',
    'allah allah': 'neutral', 'hadi ya': 'neutral', 'yok artık': 'neutral',
    'eh işte': 'neutral', 'idare eder': 'neutral',
    'it\'s okay i guess': 'neutral', 'i guess': 'neutral',
    // Pozitif kısa ifadeler
    'güzel': 'positive', 'harika': 'positive', 'süper': 'positive',
    'mükemmel': 'positive', 'muhteşem': 'positive',
    'bravo': 'positive', 'tebrikler': 'positive',
    'eyvallah': 'positive', 'sağ ol': 'positive', 'sağol': 'positive',
    'vay be': 'positive', 'vay canına': 'positive',
    'formidable': 'positive', 'großartig': 'positive', 'genial': 'positive',
    'awesome': 'positive', 'amazing': 'positive', 'great': 'positive',
    'wonderful': 'positive', 'fantastic': 'positive', 'brilliant': 'positive',
    'well done': 'positive', 'good job': 'positive',
    // Negatif kısa ifadeler
    'kötü': 'negative', 'berbat': 'negative', 'rezalet': 'negative', 'iğrenç': 'negative',
    'horrible': 'negative', 'terrible': 'negative', 'awful': 'negative',
    'schlecht': 'negative', 'c\'est nul': 'negative',
  };

  /** Tek emoji → direkt sentiment */
  private static readonly SINGLE_EMOJI_MAP: Record<string, 'positive' | 'negative' | 'neutral'> = {
    '👍': 'positive', '👎': 'negative', '😐': 'neutral',
    '😂': 'positive', '😭': 'negative', '🤔': 'neutral',
    '❤️': 'positive', '💔': 'negative', '🔥': 'positive',
    '😊': 'positive', '😡': 'negative', '😤': 'negative',
    '🎉': 'positive', '💩': 'negative', '😢': 'negative',
    '🥳': 'positive', '🤬': 'negative', '😞': 'negative',
    '👏': 'positive', '🤮': 'negative', '😏': 'neutral',
    '🙌': 'positive', '😠': 'negative', '🙄': 'neutral',
    '💪': 'positive', '😫': 'negative', '🤗': 'positive',
    '✨': 'positive', '😩': 'negative', '🌟': 'positive',
    '💯': 'positive', '😰': 'negative', '😘': 'positive',
    '🚀': 'positive', '😱': 'negative', '🥰': 'positive',
    '😍': 'positive', '😒': 'negative', '⭐': 'positive',
    '💖': 'positive', '😑': 'negative',
  };

  // ─────────────────────────────────────────────────────────────
  //  ANA ANALİZ METODU
  // ─────────────────────────────────────────────────────────────

  static analyze(text: string): SentimentResult {
    if (!text || typeof text !== 'string') {
      return { sentiment: 'neutral', confidence: 10, preScore: 0 };
    }

    const trimmed = text.trim();
    if (trimmed.length === 0) {
      return { sentiment: 'neutral', confidence: 10, preScore: 0 };
    }

    // ── 1. Sadece noktalama ──
    if (/^[!?.…\s]+$/.test(trimmed)) {
      return { sentiment: 'neutral', confidence: 8, preScore: 0 };
    }

    // ── 2. "..." ──
    if (trimmed === '...' || trimmed === '…') {
      return { sentiment: 'neutral', confidence: 8, preScore: 0 };
    }

    // ── 3. Tek emoji kontrolü ──
    const singleEmoji = this.extractSingleEmoji(trimmed);
    if (singleEmoji) {
      const mapped = this.SINGLE_EMOJI_MAP[singleEmoji];
      return {
        sentiment: mapped || 'neutral',
        confidence: 9,
        preScore: mapped === 'positive' ? 3 : mapped === 'negative' ? -3 : 0,
      };
    }

    // ── 4. Özel kısa ifade kontrolü ──
    const lowerTrimmed = this.turkishLower(trimmed).replace(/[!.]+$/, '').trim();
    // Kısa ifade + emoji varyantları (ör: "Süper 🔥", "Bravo 👏")
    const textWithoutEmojis = trimmed.replace(/[\u{1F000}-\u{1FFFF}\u{2600}-\u{27BF}\u{FE00}-\u{FEFF}\u{200D}\u{20E3}\u{E0020}-\u{E007F}❤️✨⭐✅❌‼️⁉️]/gu, '').trim();
    const lowerNoEmoji = this.turkishLower(textWithoutEmojis).replace(/[!.]+$/, '').trim();

    if (lowerNoEmoji.length > 0 && lowerNoEmoji.length <= 30) {
      const special = this.SPECIAL_SHORT[lowerNoEmoji];
      if (special) {
        // Kısa ifade + ironi/öfke emojiisi kontrolü
        if (special === 'positive' && (this.hasSarcasmEmoji(trimmed) || this.hasContradictionEmoji(trimmed))) {
          return { sentiment: 'negative', confidence: 8, preScore: -3 };
        }
        return { sentiment: special, confidence: 8, preScore: special === 'positive' ? 3 : special === 'negative' ? -3 : 0 };
      }
    }

    // ── 5. İroni tespiti (pozitif kelime + 🙄/😏) ──
    const hasIrony = this.detectIrony(trimmed);
    if (hasIrony) {
      return { sentiment: 'negative', confidence: 8, preScore: -4 };
    }

    // ── 5b. Contradiction tespiti (pozitif kelime + 😤/😡/😠/🤬) ──
    const hasContradiction = this.detectContradiction(trimmed);
    if (hasContradiction) {
      return { sentiment: 'negative', confidence: 7, preScore: -3 };
    }

    // ── 6. Emoji skor hesaplama ──
    const emojiScore = this.analyzeEmojis(trimmed);

    // ── 7. Kelime skor hesaplama ──
    const wordScore = this.analyzeWords(trimmed);

    // ── 8. Son cümle kuralı ──
    const lastSentenceAdjustment = this.applyLastSentenceRule(trimmed);

    // ── 9. Final skor ──
    let totalScore = emojiScore + wordScore + lastSentenceAdjustment;

    // ── 10. Confidence hesaplama ──
    const absScore = Math.abs(totalScore);
    let confidence: number;
    if (absScore >= 5) confidence = 9;
    else if (absScore >= 3) confidence = 7;
    else if (absScore >= 2) confidence = 5;
    else if (absScore >= 1) confidence = 3;
    else confidence = 1;

    // ── 11. Karar ──
    let sentiment: 'positive' | 'negative' | 'neutral';
    if (totalScore >= 2) sentiment = 'positive';
    else if (totalScore <= -2) sentiment = 'negative';
    else sentiment = 'neutral';  // ±1 belirsiz alan → neutral (SPECIAL_SHORT zaten kısa kelimeleri yakalıyor)

    return { sentiment, confidence, preScore: totalScore };
  }

  // ─────────────────────────────────────────────────────────────
  //  EMOJİ ANALİZİ
  // ─────────────────────────────────────────────────────────────

  static analyzeEmojis(text: string): number {
    let score = 0;

    for (const [emoji, weight] of Object.entries(this.POSITIVE_EMOJIS)) {
      if (text.includes(emoji)) score += weight;
    }

    for (const [emoji, weight] of Object.entries(this.NEGATIVE_EMOJIS)) {
      if (text.includes(emoji)) score -= weight;
    }

    return score;
  }

  // ─────────────────────────────────────────────────────────────
  //  KELİME ANALİZİ
  // ─────────────────────────────────────────────────────────────

  static analyzeWords(text: string): number {
    const lower = this.turkishLower(text);
    let score = 0;

    // Çok kelimelik ifadeleri önce kontrol et (uzun → kısa sıra)
    const sortedPositive = Object.entries(this.POSITIVE_WORDS)
      .sort((a, b) => b[0].length - a[0].length);
    const sortedNegative = Object.entries(this.NEGATIVE_WORDS)
      .sort((a, b) => b[0].length - a[0].length);

    const matched = new Set<string>();

    for (const [phrase, weight] of sortedPositive) {
      if (lower.includes(phrase)) {
        // Alt-string çakışma kontrolü
        let dominated = false;
        for (const m of matched) {
          if (m.includes(phrase) && m !== phrase) { dominated = true; break; }
        }
        if (!dominated) {
          // Kelime sınırı kontrolü — "güzeldi" içindeki "güzel" ancak bağımsız kullanımda sayılır
          // Eğer kelimenin hemen sonrasında harf devam ediyorsa (ek almışsa) ağırlığı azalt
          const idx = lower.indexOf(phrase);
          const afterChar = lower[idx + phrase.length] || '';
          const isSuffixed = /[\p{L}]/u.test(afterChar);
          if (isSuffixed && phrase.length <= 5) {
            // Kısa kelime + ek → ağırlığı yarıya düşür (min 1)
            score += Math.max(1, Math.floor(weight / 2));
          } else {
            score += weight;
          }
          matched.add(phrase);
        }
      }
    }

    for (const [phrase, weight] of sortedNegative) {
      if (lower.includes(phrase)) {
        let dominated = false;
        for (const m of matched) {
          if (m.includes(phrase) && m !== phrase) { dominated = true; break; }
        }
        if (!dominated) {
          score -= weight;
          matched.add(phrase);
        }
      }
    }

    return score;
  }

  // ─────────────────────────────────────────────────────────────
  //  İRONİ TESPİTİ
  // ─────────────────────────────────────────────────────────────

  /**
   * Pozitif kelimeler + 🙄 veya 😏 emojisi = ironi
   * Ör: "Harika 🙄", "Oh great 🙄", "Bravo 🙄"
   */
  static detectIrony(text: string): boolean {
    if (!this.hasSarcasmEmoji(text)) return false;

    // Metin pozitif kelime içeriyor mu?
    const lower = this.turkishLower(text);
    const textWithoutEmoji = lower.replace(/[\u{1F000}-\u{1FFFF}\u{2600}-\u{27BF}]/gu, '').trim();

    // Eğer metin çok kısa ve sadece negatif kelime + 🙄 ise ironi değil, zaten negatif
    const hasPositiveWord = Object.keys(this.POSITIVE_WORDS).some(word =>
      textWithoutEmoji.includes(word)
    );

    // "just what I needed" gibi alaycı kullanımlar
    const sarcasticPhrases = [
      'just what i needed', 'tam da ihtiyacım olan',
      'oh great', 'oh harika', 'oh süper',
    ];
    const hasSarcasticPhrase = sarcasticPhrases.some(p => lower.includes(p));

    return hasPositiveWord || hasSarcasticPhrase;
  }

  /**
   * Pozitif kelimeler + 😤/😡/😠/🤬 emojisi = contradiction (hayal kırıklığı/öfke)
   * Ör: "Süper 😤" — söyleyiş ile emoji çelişiyor → negatif
   */
  static detectContradiction(text: string): boolean {
    if (!this.hasContradictionEmoji(text)) return false;

    const lower = this.turkishLower(text);
    const textWithoutEmoji = lower.replace(/[\u{1F000}-\u{1FFFF}\u{2600}-\u{27BF}]/gu, '').trim();

    // Kısa mesajlarda (kelime sayısı ≤ 5) pozitif kelime + öfke emoji = negatif
    const words = textWithoutEmoji.split(/\s+/).filter(w => w.length > 0);
    if (words.length > 5) return false;

    const hasPositiveWord = Object.keys(this.POSITIVE_WORDS).some(word =>
      textWithoutEmoji.includes(word)
    );

    return hasPositiveWord;
  }

  // ─────────────────────────────────────────────────────────────
  //  SON CÜMLE KURALI
  // ─────────────────────────────────────────────────────────────

  /**
   * Mesajı cümlelere böl, son cümlenin etkisini artır.
   * Karışık sinyallerde son cümle baskın olur.
   * Sadece 2+ cümle varsa uygulanır.
   */
  static applyLastSentenceRule(text: string): number {
    // Cümlelere böl
    const sentences = text
      .split(/[.!?\n]+/)
      .map(s => s.trim())
      .filter(s => s.length > 0);

    if (sentences.length < 2) return 0;

    const lastSentence = sentences[sentences.length - 1];

    // Son cümlenin sentiment'ini hesapla
    const lastWordScore = this.analyzeWords(lastSentence);
    const lastEmojiScore = this.analyzeEmojis(lastSentence);
    const lastTotal = lastWordScore + lastEmojiScore;

    // İlk cümlelerin toplam sentiment'i
    const firstParts = sentences.slice(0, -1).join(' ');
    const firstWordScore = this.analyzeWords(firstParts);
    const firstEmojiScore = this.analyzeEmojis(firstParts);
    const firstTotal = firstWordScore + firstEmojiScore;

    // Eğer çelişki varsa (ilk kısım negatif, son pozitif veya tersine)
    // Son cümleye ekstra ağırlık ver
    if ((firstTotal > 0 && lastTotal < 0) || (firstTotal < 0 && lastTotal > 0)) {
      // Son cümle yönünde +2 ek bonus
      return lastTotal > 0 ? 2 : -2;
    }

    return 0;
  }

  // ─────────────────────────────────────────────────────────────
  //  YARDIMCI METOTLAR
  // ─────────────────────────────────────────────────────────────

  /** Metin sadece tek bir emojiden mi oluşuyor? */
  private static extractSingleEmoji(text: string): string | null {
    const trimmed = text.trim();

    // ❤️ gibi variation selector içeren emojiler
    // Regex: opsiyonel VS16 (U+FE0F) ile emoji karakteri
    const emojiRegex = /^(\p{Emoji_Presentation}|\p{Emoji}\uFE0F?)$/u;
    if (emojiRegex.test(trimmed)) {
      return trimmed;
    }

    // Bazı emojiler birden fazla code point (❤️ = ❤ + FE0F)
    const segments = [...new Intl.Segmenter(undefined, { granularity: 'grapheme' }).segment(trimmed)];
    if (segments.length === 1) {
      const char = segments[0].segment;
      // Printable ASCII veya normal harf mi kontrol et
      if (/^[\p{L}\p{N}\p{P}\p{Z}]$/u.test(char)) return null;
      // Emoji olarak kabul et
      if (this.SINGLE_EMOJI_MAP[char]) return char;
    }

    return null;
  }

  /** 🙄 veya 😏 içeriyor mu? */
  private static hasSarcasmEmoji(text: string): boolean {
    for (const emoji of this.SARCASM_EMOJIS) {
      if (text.includes(emoji)) return true;
    }
    return false;
  }

  /** 😤 😡 😠 🤬 gibi öfke emojileri içeriyor mu? */
  private static hasContradictionEmoji(text: string): boolean {
    for (const emoji of this.CONTRADICTION_EMOJIS) {
      if (text.includes(emoji)) return true;
    }
    return false;
  }

  // ─────────────────────────────────────────────────────────────
  //  AI SONUCU İLE BİRLEŞTİRME
  // ─────────────────────────────────────────────────────────────

  /**
   * Pre-score confidence yüksekse AI sonucunu override eder.
   * Düşükse AI sonucunu kabul eder.
   */
  static mergeWithAI(
    preResult: SentimentResult,
    aiSentiment: 'positive' | 'negative' | 'neutral',
  ): 'positive' | 'negative' | 'neutral' {
    // Pre-score yeterince güçlü → override AI
    if (preResult.confidence >= 7) {
      return preResult.sentiment;
    }

    // Pre-score ve AI aynı yönde → AI'a güven
    if (preResult.sentiment === aiSentiment) {
      return aiSentiment;
    }

    // Pre-score pozitif ama AI negatif (veya tersi) → pre-score hafif güçlü ise pre-score kazanır
    if (preResult.confidence >= 5) {
      return preResult.sentiment;
    }

    // Belirsiz alan → AI'a güven
    return aiSentiment;
  }
}
