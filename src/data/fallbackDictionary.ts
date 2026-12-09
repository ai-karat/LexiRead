import { WordMeaningEntry } from '../types.ts';

export interface FallbackWordEntry {
  partOfSpeech: string;
  phonetic?: string;
  contextualTurkish: string;
  otherMeanings: WordMeaningEntry[];
}

export const FALLBACK_DICTIONARY: Record<string, FallbackWordEntry> = {
  company: {
    partOfSpeech: 'isim',
    phonetic: '/ˈkʌmpəni/',
    contextualTurkish: 'şirket, firma',
    otherMeanings: [
      {
        turkish: 'arkadaşlık, eşlik etme',
        contextLabel: 'Sosyal yaşam',
        englishExample: 'I really enjoy your company during lunch.',
        turkishTranslation: 'Öğle yemeğinde bana eşlik etmenden çok keyif alıyorum.'
      },
      {
        turkish: 'misafirler, konuklar',
        contextLabel: 'Ev ortamı',
        englishExample: 'We are expecting company tonight.',
        turkishTranslation: 'Bu akşam misafir bekliyoruz.'
      }
    ]
  },
  popular: {
    partOfSpeech: 'sıfat',
    phonetic: '/ˈpɒpjələ/',
    contextualTurkish: 'sevilen, popüler, yaygın',
    otherMeanings: [
      {
        turkish: 'halka ait, genel',
        contextLabel: 'Toplum / siyaset',
        englishExample: 'The park is open to popular visits all year.',
        turkishTranslation: 'Park yıl boyunca halkın ziyaretine açıktır.'
      }
    ]
  },
  custom: {
    partOfSpeech: 'isim',
    phonetic: '/ˈkʌstəm/',
    contextualTurkish: 'gelenek, âdet, görenek',
    otherMeanings: [
      {
        turkish: 'özel sipariş / kişiye özel (sıfat)',
        contextLabel: 'Tasarım / ürün',
        englishExample: 'He ordered a custom suit for the wedding.',
        turkishTranslation: 'Düğün için özel dikim bir takım elbise sipariş etti.'
      },
      {
        turkish: 'gümrük (customs - çoğul)',
        contextLabel: 'Seyahat',
        englishExample: 'We waited twenty minutes at customs.',
        turkishTranslation: 'Gümrükte yirmi dakika bekledik.'
      }
    ]
  },
  active: {
    partOfSpeech: 'sıfat',
    phonetic: '/ˈæktɪv/',
    contextualTurkish: 'hareketli, enerjik, etkin',
    otherMeanings: [
      {
        turkish: 'faal, çalışır durumda',
        contextLabel: 'Üyelik / sistem',
        englishExample: 'Your study group is still active.',
        turkishTranslation: 'Çalışma grubunuz hâlâ aktif.'
      },
      {
        turkish: 'etken (dilbilgisi)',
        contextLabel: 'Dilbilgisi',
        englishExample: 'Use the active voice in short sentences.',
        turkishTranslation: 'Kısa cümlelerde etken çatı kullanın.'
      }
    ]
  },
  famous: {
    partOfSpeech: 'sıfat',
    phonetic: '/ˈfeɪməs/',
    contextualTurkish: 'ünlü, meşhur, tanınmış',
    otherMeanings: [
      {
        turkish: 'harika, çok iyi (eski/günlük)',
        contextLabel: 'Günlük ifade',
        englishExample: 'The small bakery makes famous bread.',
        turkishTranslation: 'Küçük fırın çok meşhur ve harika ekmek yapar.'
      }
    ]
  },
  capital: {
    partOfSpeech: 'isim',
    phonetic: '/ˈkæpɪtl/',
    contextualTurkish: 'başkent',
    otherMeanings: [
      {
        turkish: 'sermaye, ana para',
        contextLabel: 'Ekonomi / iş',
        englishExample: 'They needed extra capital to open the café.',
        turkishTranslation: 'Kafeyi açmak için ek sermayeye ihtiyaçları vardı.'
      },
      {
        turkish: 'büyük harf',
        contextLabel: 'Yazım',
        englishExample: 'Start every sentence with a capital letter.',
        turkishTranslation: 'Her cümleye büyük harfle başlayın.'
      }
    ]
  },
  return: {
    partOfSpeech: 'fiil',
    phonetic: '/rɪˈtɜːn/',
    contextualTurkish: 'geri dönmek',
    otherMeanings: [
      {
        turkish: 'geri vermek, iade etmek',
        contextLabel: 'Alışveriş / kütüphane',
        englishExample: 'Please return the book before Friday.',
        turkishTranslation: 'Lütfen kitabı cuma gününden önce iade et.'
      },
      {
        turkish: 'dönüş / getiri (isim)',
        contextLabel: 'Seyahat / finans',
        englishExample: 'We bought a return ticket to Izmir.',
        turkishTranslation: 'İzmir\'e gidiş-dönüş bileti aldık.'
      }
    ]
  },
  enjoy: {
    partOfSpeech: 'fiil',
    phonetic: '/ɪnˈdʒɔɪ/',
    contextualTurkish: 'keyif almak, hoşlanmak',
    otherMeanings: [
      {
        turkish: 'tadını çıkarmak, sahip olmak',
        contextLabel: 'Deneyim / avantaj',
        englishExample: 'The town enjoys clean air and quiet streets.',
        turkishTranslation: 'Kasaba temiz havanın ve sakin sokakların tadını çıkarıyor.'
      }
    ]
  }
};
