import { SentimentAnalyzer } from './sentiment-analyzer';

// ═══════════════════════════════════════════════════════════════
// SENTIMENT ANALİZİ — KAPSAMLI TEST SUITE
// 140+ test vakası: TR, EN, ES, FR, DE + Edge cases
// ═══════════════════════════════════════════════════════════════

describe('SentimentAnalyzer', () => {

  // ═════════════════════════════════════════
  //  POZİTİF TEST VAKALARI
  // ═════════════════════════════════════════

  describe('POSITIVE — Türkçe', () => {
    const cases: [string, string][] = [
      ['TR-P01', 'Bugün harika bir gün, çok mutluyum! 😊'],
      ['TR-P02', 'Tebrikler, süper olmuş! 🎉'],
      ['TR-P03', 'Çok teşekkür ederim, bayıldım! ❤️'],
      ['TR-P04', 'Muhteşem bir iş çıkarmışsın!'],
      ['TR-P05', 'Bu proje beni çok heyecanlandırıyor 🚀'],
      ['TR-P06', 'Eline sağlık, enfes olmuş!'],
      ['TR-P07', 'Ne güzel bir paylaşım, beğendim!'],
      ['TR-P08', 'Harika haber, çok sevindim!'],
      ['TR-P09', 'Güzel'],
      ['TR-P10', '👍'],
      ['TR-P11', 'Süper 🔥'],
      ['TR-P12', 'İnanılmaz güzel bir yer, gitmek istiyorum!'],
      ['TR-P13', 'Bravo! 👏'],
      ['TR-P14', 'Helal olsun sana!'],
      ['TR-P15', 'Çok iyi 💯'],
    ];

    it.each(cases)('%s: "%s" → positive', (_id, text) => {
      const result = SentimentAnalyzer.analyze(text);
      expect(result.sentiment).toBe('positive');
    });
  });

  describe('POSITIVE — İngilizce', () => {
    const cases: [string, string][] = [
      ['EN-P01', 'This is absolutely amazing, love it! 😍'],
      ['EN-P02', 'Great work, keep it up! 👏'],
      ['EN-P03', 'I\'m so happy right now! 🥳'],
      ['EN-P04', 'Wonderful experience, highly recommended!'],
      ['EN-P05', 'Best day ever! ✨'],
      ['EN-P06', 'Thank you so much, this is brilliant!'],
      ['EN-P07', 'Love this idea! 💡'],
      ['EN-P08', 'Well done! 🙌'],
      ['EN-P09', '❤️'],
      ['EN-P10', 'Awesome 🔥'],
    ];

    it.each(cases)('%s: "%s" → positive', (_id, text) => {
      const result = SentimentAnalyzer.analyze(text);
      expect(result.sentiment).toBe('positive');
    });
  });

  describe('POSITIVE — İspanyolca', () => {
    const cases: [string, string][] = [
      ['ES-P01', '¡Qué maravilla, me encanta! 😊'],
      ['ES-P02', '¡Excelente trabajo, felicidades! 🎉'],
      ['ES-P03', 'Increíble, estoy muy contento!'],
      ['ES-P04', '¡Genial!'],
    ];

    it.each(cases)('%s: "%s" → positive', (_id, text) => {
      const result = SentimentAnalyzer.analyze(text);
      expect(result.sentiment).toBe('positive');
    });
  });

  describe('POSITIVE — Fransızca', () => {
    const cases: [string, string][] = [
      ['FR-P01', 'C\'est magnifique, j\'adore! 😍'],
      ['FR-P02', 'Superbe travail, bravo! 👏'],
      ['FR-P03', 'Je suis tellement heureux! 🎉'],
      ['FR-P04', 'Formidable!'],
    ];

    it.each(cases)('%s: "%s" → positive', (_id, text) => {
      const result = SentimentAnalyzer.analyze(text);
      expect(result.sentiment).toBe('positive');
    });
  });

  describe('POSITIVE — Almanca', () => {
    const cases: [string, string][] = [
      ['DE-P01', 'Das ist wunderbar, ich liebe es! ❤️'],
      ['DE-P02', 'Fantastische Arbeit! 🌟'],
      ['DE-P03', 'Ich bin so glücklich! 😊'],
      ['DE-P04', 'Großartig!'],
    ];

    it.each(cases)('%s: "%s" → positive', (_id, text) => {
      const result = SentimentAnalyzer.analyze(text);
      expect(result.sentiment).toBe('positive');
    });
  });

  // ═════════════════════════════════════════
  //  NEGATİF TEST VAKALARI
  // ═════════════════════════════════════════

  describe('NEGATIVE — Türkçe', () => {
    const cases: [string, string][] = [
      ['TR-N01', 'Bu gerçekten berbat, çok hayal kırıklığı 😢'],
      ['TR-N02', 'Rezalet bir durum, kabul edilemez!'],
      ['TR-N03', 'Çok kötü bir deneyim yaşadım 😞'],
      ['TR-N04', 'İğrenç, bir daha asla!'],
      ['TR-N05', 'Bıktım artık bu durumdan 😤'],
      ['TR-N06', 'Korkunç bir haber, çok üzüldüm 😭'],
      ['TR-N07', 'Hiç beğenmedim, boşa zaman harcadım'],
      ['TR-N08', 'Kötü'],
      ['TR-N09', '👎'],
      ['TR-N10', 'Çok sinirli oldum 😡'],
      ['TR-N11', 'Hayal kırıklığı 😞'],
      ['TR-N12', 'En kötü deneyimimdi, pişmanım'],
      ['TR-N13', 'Nefret ediyorum 🤬'],
      ['TR-N14', 'Berbat 💩'],
      ['TR-N15', 'Çok üzgünüm 😭'],
    ];

    it.each(cases)('%s: "%s" → negative', (_id, text) => {
      const result = SentimentAnalyzer.analyze(text);
      expect(result.sentiment).toBe('negative');
    });
  });

  describe('NEGATIVE — İngilizce', () => {
    const cases: [string, string][] = [
      ['EN-N01', 'This is terrible, worst experience ever 😡'],
      ['EN-N02', 'Absolutely disgusting, I hate it!'],
      ['EN-N03', 'So disappointed, total waste of time 😢'],
      ['EN-N04', 'Horrible service, never coming back! 👎'],
      ['EN-N05', 'I\'m so frustrated and angry right now 😤'],
      ['EN-N06', 'Pathetic, completely useless 💩'],
      ['EN-N07', 'Awful, just awful'],
      ['EN-N08', 'I feel so sad 😭'],
      ['EN-N09', 'Worst thing I\'ve ever seen'],
      ['EN-N10', '💔'],
    ];

    it.each(cases)('%s: "%s" → negative', (_id, text) => {
      const result = SentimentAnalyzer.analyze(text);
      expect(result.sentiment).toBe('negative');
    });
  });

  describe('NEGATIVE — İspanyolca', () => {
    const cases: [string, string][] = [
      ['ES-N01', 'Es terrible, lo odio! 😡'],
      ['ES-N02', 'Pésima experiencia, nunca más! 😢'],
      ['ES-N03', 'Qué asco, no lo soporto! 🤮'],
      ['ES-N04', 'Horrible!'],
    ];

    it.each(cases)('%s: "%s" → negative', (_id, text) => {
      const result = SentimentAnalyzer.analyze(text);
      expect(result.sentiment).toBe('negative');
    });
  });

  describe('NEGATIVE — Fransızca', () => {
    const cases: [string, string][] = [
      ['FR-N01', 'C\'est horrible, je déteste! 😡'],
      ['FR-N02', 'Vraiment nul, quelle déception! 😞'],
      ['FR-N03', 'Dégoûtant, plus jamais! 🤮'],
      ['FR-N04', 'C\'est nul!'],
    ];

    it.each(cases)('%s: "%s" → negative', (_id, text) => {
      const result = SentimentAnalyzer.analyze(text);
      expect(result.sentiment).toBe('negative');
    });
  });

  describe('NEGATIVE — Almanca', () => {
    const cases: [string, string][] = [
      ['DE-N01', 'Das ist schrecklich, ich hasse es! 😡'],
      ['DE-N02', 'Furchtbar, totale Zeitverschwendung! 😢'],
      ['DE-N03', 'Abscheulich, nie wieder! 🤮'],
      ['DE-N04', 'Schlecht!'],
    ];

    it.each(cases)('%s: "%s" → negative', (_id, text) => {
      const result = SentimentAnalyzer.analyze(text);
      expect(result.sentiment).toBe('negative');
    });
  });

  // ═════════════════════════════════════════
  //  NÖTR TEST VAKALARI
  // ═════════════════════════════════════════

  describe('NEUTRAL — Türkçe', () => {
    const cases: [string, string][] = [
      ['TR-X01', 'Hava bugün 22 derece'],
      ['TR-X02', 'Toplantı saat 15:00\'te'],
      ['TR-X03', 'İstanbul\'dan Ankara\'ya gidiyorum'],
      ['TR-X04', 'Bugün pazartesi'],
      ['TR-X05', 'Kahvaltıda çay içtim'],
      ['TR-X06', 'Proje Python ile yazıldı'],
      ['TR-X07', 'Bina 5 katlı'],
      ['TR-X08', 'Nüfusu 15 milyon'],
      ['TR-X09', 'Tamam'],
      ['TR-X10', 'Anladım'],
    ];

    it.each(cases)('%s: "%s" → neutral', (_id, text) => {
      const result = SentimentAnalyzer.analyze(text);
      expect(result.sentiment).toBe('neutral');
    });
  });

  describe('NEUTRAL — İngilizce', () => {
    const cases: [string, string][] = [
      ['EN-X01', 'The meeting is at 3 PM'],
      ['EN-X02', 'It\'s raining outside'],
      ['EN-X03', 'The document has 10 pages'],
      ['EN-X04', 'Tokyo is in Japan'],
      ['EN-X05', 'The project uses TypeScript'],
      ['EN-X06', 'OK'],
      ['EN-X07', 'I see'],
    ];

    it.each(cases)('%s: "%s" → neutral', (_id, text) => {
      const result = SentimentAnalyzer.analyze(text);
      expect(result.sentiment).toBe('neutral');
    });
  });

  describe('NEUTRAL — İspanyolca / Fransızca / Almanca', () => {
    const cases: [string, string][] = [
      ['ES-X01', 'Hoy es lunes'],
      ['ES-X02', 'Madrid está en España'],
      ['ES-X03', 'Hoy hace sol y viento'],
      ['FR-X01', 'Il est 15 heures'],
      ['FR-X02', 'Paris est la capitale de la France'],
      ['DE-X01', 'Es ist Montag'],
      ['DE-X02', 'Berlin ist die Hauptstadt von Deutschland'],
    ];

    it.each(cases)('%s: "%s" → neutral', (_id, text) => {
      const result = SentimentAnalyzer.analyze(text);
      expect(result.sentiment).toBe('neutral');
    });
  });

  // ═════════════════════════════════════════
  //  EDGE CASES
  // ═════════════════════════════════════════

  describe('EDGE — Karışık Sinyal (Son Cümle Kuralı)', () => {
    it('EDGE-01: "Kötü başladı ama sonunda güzel bitti 😊" → positive', () => {
      expect(SentimentAnalyzer.analyze('Kötü başladı ama sonunda güzel bitti 😊').sentiment).toBe('positive');
    });

    it('EDGE-02: "Güzel başladı ama sonunda berbat oldu 😞" → negative', () => {
      expect(SentimentAnalyzer.analyze('Güzel başladı ama sonunda berbat oldu 😞').sentiment).toBe('negative');
    });

    it('EDGE-03: "Bence güzel ama eksikler var" → positive', () => {
      expect(SentimentAnalyzer.analyze('Bence güzel ama eksikler var').sentiment).toBe('positive');
    });

    it('EDGE-04: "Started bad but ended great! 😊" → positive', () => {
      expect(SentimentAnalyzer.analyze('Started bad but ended great! 😊').sentiment).toBe('positive');
    });

    it('EDGE-05: "Was great at first but got terrible 😢" → negative', () => {
      expect(SentimentAnalyzer.analyze('Was great at first but got terrible 😢').sentiment).toBe('negative');
    });
  });

  describe('EDGE — İroni / Alay Tespiti', () => {
    it('EDGE-06: "Harika 🙄" → negative', () => {
      expect(SentimentAnalyzer.analyze('Harika 🙄').sentiment).toBe('negative');
    });

    it('EDGE-07: "Süper 😤" → negative', () => {
      expect(SentimentAnalyzer.analyze('Süper 😤').sentiment).toBe('negative');
    });

    it('EDGE-08: "Oh great, just what I needed 🙄" → negative', () => {
      expect(SentimentAnalyzer.analyze('Oh great, just what I needed 🙄').sentiment).toBe('negative');
    });

    it('EDGE-09: "Bravo 🙄" → negative', () => {
      expect(SentimentAnalyzer.analyze('Bravo 🙄').sentiment).toBe('negative');
    });

    it('EDGE-10: "Çok güzel olmuş 🙄" → negative', () => {
      expect(SentimentAnalyzer.analyze('Çok güzel olmuş 🙄').sentiment).toBe('negative');
    });
  });

  describe('EDGE — Kısa / Belirsiz Mesajlar', () => {
    it('EDGE-11: "Fena değil" → positive', () => {
      expect(SentimentAnalyzer.analyze('Fena değil').sentiment).toBe('positive');
    });

    it('EDGE-12: "Not bad" → positive', () => {
      expect(SentimentAnalyzer.analyze('Not bad').sentiment).toBe('positive');
    });

    it('EDGE-13: "İdare eder" → neutral', () => {
      expect(SentimentAnalyzer.analyze('İdare eder').sentiment).toBe('neutral');
    });

    it('EDGE-14: "Eh işte" → neutral', () => {
      expect(SentimentAnalyzer.analyze('Eh işte').sentiment).toBe('neutral');
    });

    it('EDGE-15: "It\'s okay I guess" → neutral', () => {
      expect(SentimentAnalyzer.analyze('It\'s okay I guess').sentiment).toBe('neutral');
    });

    it('EDGE-16: "Olabilir" → neutral', () => {
      expect(SentimentAnalyzer.analyze('Olabilir').sentiment).toBe('neutral');
    });

    it('EDGE-17: "Hmm" → neutral', () => {
      expect(SentimentAnalyzer.analyze('Hmm').sentiment).toBe('neutral');
    });

    it('EDGE-18: "..." → neutral', () => {
      expect(SentimentAnalyzer.analyze('...').sentiment).toBe('neutral');
    });
  });

  describe('EDGE — Tek Emoji', () => {
    const cases: [string, string, string][] = [
      ['EDGE-19', '👍', 'positive'],
      ['EDGE-20', '👎', 'negative'],
      ['EDGE-21', '😐', 'neutral'],
      ['EDGE-22', '😂', 'positive'],
      ['EDGE-23', '😭', 'negative'],
      ['EDGE-24', '🤔', 'neutral'],
      ['EDGE-25', '❤️', 'positive'],
      ['EDGE-26', '💔', 'negative'],
      ['EDGE-27', '🔥', 'positive'],
    ];

    it.each(cases)('%s: "%s" → %s', (_id, emoji, expected) => {
      expect(SentimentAnalyzer.analyze(emoji).sentiment).toBe(expected);
    });
  });

  describe('EDGE — Türkçe Özel İfadeler', () => {
    it('EDGE-28: "Vay be" → positive', () => {
      expect(SentimentAnalyzer.analyze('Vay be').sentiment).toBe('positive');
    });

    it('EDGE-29: "Vay canına" → positive', () => {
      expect(SentimentAnalyzer.analyze('Vay canına').sentiment).toBe('positive');
    });

    it('EDGE-30: "Allah Allah" → neutral', () => {
      expect(SentimentAnalyzer.analyze('Allah Allah').sentiment).toBe('neutral');
    });

    it('EDGE-31: "Hadi ya!" → neutral', () => {
      expect(SentimentAnalyzer.analyze('Hadi ya!').sentiment).toBe('neutral');
    });

    it('EDGE-32: "Bir de bu eksikti 😤" → negative', () => {
      expect(SentimentAnalyzer.analyze('Bir de bu eksikti 😤').sentiment).toBe('negative');
    });

    it('EDGE-33: "Yok artık!" → neutral', () => {
      expect(SentimentAnalyzer.analyze('Yok artık!').sentiment).toBe('neutral');
    });

    it('EDGE-34: "Eyvallah" → positive', () => {
      expect(SentimentAnalyzer.analyze('Eyvallah').sentiment).toBe('positive');
    });

    it('EDGE-35: "Sağ ol" → positive', () => {
      expect(SentimentAnalyzer.analyze('Sağ ol').sentiment).toBe('positive');
    });
  });

  describe('EDGE — Çok Noktalama', () => {
    it('EDGE-36: "!!!" → neutral', () => {
      expect(SentimentAnalyzer.analyze('!!!').sentiment).toBe('neutral');
    });

    it('EDGE-37: "???" → neutral', () => {
      expect(SentimentAnalyzer.analyze('???').sentiment).toBe('neutral');
    });

    it('EDGE-38: "Harika!!!" → positive', () => {
      expect(SentimentAnalyzer.analyze('Harika!!!').sentiment).toBe('positive');
    });

    it('EDGE-39: "Berbat!!!" → negative', () => {
      expect(SentimentAnalyzer.analyze('Berbat!!!').sentiment).toBe('negative');
    });
  });

  describe('EDGE — Uzun Karışık Mesajlar', () => {
    it('EDGE-40: Normal gün anlatımı → neutral', () => {
      const text = 'Bugün hava güzeldi, işe gittim, toplantı yaptık, sonra eve geldim. Normal bir gün.';
      expect(SentimentAnalyzer.analyze(text).sentiment).toBe('neutral');
    });

    it('EDGE-41: Stresli gün ama mutlu son → positive', () => {
      const text = 'Sabah güzel başladı, öğlen toplantıda stres oldum ama akşam arkadaşlarla buluşunca rahatladım 😊';
      expect(SentimentAnalyzer.analyze(text).sentiment).toBe('positive');
    });

    it('EDGE-42: İyi başlangıç, kötü son → negative', () => {
      const text = 'Her şey iyi gidiyordu ta ki o ana kadar. Sonra her şey mahvoldu 😞';
      expect(SentimentAnalyzer.analyze(text).sentiment).toBe('negative');
    });
  });

  // ═════════════════════════════════════════
  //  UTILITY METOT TESTLERİ
  // ═════════════════════════════════════════

  describe('analyzeEmojis()', () => {
    it('pozitif emojiler pozitif skor döndürmeli', () => {
      expect(SentimentAnalyzer.analyzeEmojis('Güzel 😊👍')).toBeGreaterThan(0);
    });

    it('negatif emojiler negatif skor döndürmeli', () => {
      expect(SentimentAnalyzer.analyzeEmojis('Kötü 😢😡')).toBeLessThan(0);
    });

    it('emojisiz metin 0 döndürmeli', () => {
      expect(SentimentAnalyzer.analyzeEmojis('Normal metin')).toBe(0);
    });
  });

  describe('analyzeWords()', () => {
    it('pozitif kelimeler pozitif skor döndürmeli', () => {
      expect(SentimentAnalyzer.analyzeWords('harika muhteşem')).toBeGreaterThan(0);
    });

    it('negatif kelimeler negatif skor döndürmeli', () => {
      expect(SentimentAnalyzer.analyzeWords('berbat korkunç')).toBeLessThan(0);
    });

    it('nötr metin 0 döndürmeli', () => {
      expect(SentimentAnalyzer.analyzeWords('bugün pazartesi')).toBe(0);
    });
  });

  describe('detectIrony()', () => {
    it('pozitif kelime + 🙄 → ironi', () => {
      expect(SentimentAnalyzer.detectIrony('Harika 🙄')).toBe(true);
    });

    it('pozitif kelime + 😏 → ironi', () => {
      expect(SentimentAnalyzer.detectIrony('Süper 😏')).toBe(true);
    });

    it('negatif kelime + 🙄 → ironi değil', () => {
      expect(SentimentAnalyzer.detectIrony('Berbat 🙄')).toBe(false);
    });

    it('🙄 olmadan → ironi değil', () => {
      expect(SentimentAnalyzer.detectIrony('Harika!')).toBe(false);
    });
  });

  describe('mergeWithAI()', () => {
    it('yüksek confidence → pre-result kazanır', () => {
      const pre = { sentiment: 'positive' as const, confidence: 8, preScore: 5 };
      expect(SentimentAnalyzer.mergeWithAI(pre, 'neutral')).toBe('positive');
    });

    it('düşük confidence → AI kazanır', () => {
      const pre = { sentiment: 'neutral' as const, confidence: 2, preScore: 0 };
      expect(SentimentAnalyzer.mergeWithAI(pre, 'positive')).toBe('positive');
    });

    it('orta confidence, aynı yön → AI', () => {
      const pre = { sentiment: 'positive' as const, confidence: 5, preScore: 2 };
      expect(SentimentAnalyzer.mergeWithAI(pre, 'positive')).toBe('positive');
    });

    it('orta confidence, farklı yön → pre-result', () => {
      const pre = { sentiment: 'negative' as const, confidence: 5, preScore: -2 };
      expect(SentimentAnalyzer.mergeWithAI(pre, 'positive')).toBe('negative');
    });
  });

  // ═════════════════════════════════════════
  //  BOŞ / NULL GİRDİ
  // ═════════════════════════════════════════

  describe('Boş ve null girdiler', () => {
    it('boş string → neutral', () => {
      expect(SentimentAnalyzer.analyze('').sentiment).toBe('neutral');
    });

    it('sadece boşluk → neutral', () => {
      expect(SentimentAnalyzer.analyze('   ').sentiment).toBe('neutral');
    });

    it('null → neutral', () => {
      expect(SentimentAnalyzer.analyze(null as any).sentiment).toBe('neutral');
    });

    it('undefined → neutral', () => {
      expect(SentimentAnalyzer.analyze(undefined as any).sentiment).toBe('neutral');
    });
  });
});
