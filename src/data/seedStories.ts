import { Story } from '../types.ts';

export const SEED_STORIES: Story[] = [
  {
    id: 'story-longleat-house',
    title: 'Longleat House',
    level: 'A1',
    category: 'Ünlü Yerler',
    estimatedMinutes: 2,
    source: 'curated',
    createdAt: '2026-12-01T09:00:00.000Z',
    paragraphs: [
      'Longleat House is 140 kilometres west of London, between the cities of Salisbury and Bath. The house is the home of Lord Bath. It is about 400 years old.',
      'Visitors can walk through and look at the beautiful rooms and they can see the antique furniture in the rooms. There is also a Safari Park at Longleat House. Visitors can drive through the park and see many animals there.',
      'Longleat House is open every day from 10 o\'clock in the morning to 6 o\'clock in the evening. The Safari Park is open only in the summer.'
    ],
    targetWords: [
      {
        word: 'between',
        partOfSpeech: 'edat',
        phonetic: '/bɪˈtwiːn/',
        contextualTurkish: 'arasında (iki yer veya nokta)',
        storySentence: 'Longleat House is 140 kilometres west of London, between the cities of Salisbury and Bath.',
        otherMeanings: [
          {
            turkish: 'arasında (zaman dilimi)',
            contextLabel: 'Zaman ifadesi',
            englishExample: 'The library is open between 9 a.m. and 5 p.m.',
            turkishTranslation: 'Kütüphane sabah 9 ile akşam 5 arasında açıktır.'
          },
          {
            turkish: 'aramızda / paylaşım',
            contextLabel: 'İki kişi arası',
            englishExample: 'This is a secret between you and me.',
            turkishTranslation: 'Bu seninle benim aramda bir sır.'
          }
        ]
      },
      {
        word: 'visitors',
        partOfSpeech: 'isim (çoğul)',
        phonetic: '/ˈvɪzɪtəz/',
        contextualTurkish: 'ziyaretçiler, konuklar',
        storySentence: 'Visitors can walk through and look at the beautiful rooms.',
        otherMeanings: [
          {
            turkish: 'misafirler (ev/okul)',
            contextLabel: 'Günlük yaşam',
            englishExample: 'We have visitors from Ankara this weekend.',
            turkishTranslation: 'Bu hafta sonu Ankara\'dan misafirlerimiz var.'
          },
          {
            turkish: 'deplasman takımı / konuk ekip',
            contextLabel: 'Spor bağlamı',
            englishExample: 'The visitors scored two goals in the second half.',
            turkishTranslation: 'Konuk ekip ikinci yarıda iki gol attı.'
          }
        ]
      },
      {
        word: 'through',
        partOfSpeech: 'edat / zarf',
        phonetic: '/θruː/',
        contextualTurkish: 'içinden, bir ucundan öbür ucuna',
        storySentence: 'Visitors can drive through the park and see many animals there.',
        otherMeanings: [
          {
            turkish: 'sayesinde, aracılığıyla',
            contextLabel: 'Yöntem / araç',
            englishExample: 'I learned English through reading short stories.',
            turkishTranslation: 'İngilizceyi kısa hikâyeler okuyarak öğrendim.'
          },
          {
            turkish: 'baştan sona, tamamen',
            contextLabel: 'Süreç',
            englishExample: 'She worked through the night to finish the report.',
            turkishTranslation: 'Raporu bitirmek için gece boyunca çalıştı.'
          }
        ]
      },
      {
        word: 'antique',
        partOfSpeech: 'sıfat',
        phonetic: '/ænˈtiːk/',
        contextualTurkish: 'antika, çok eski ve değerli',
        storySentence: 'They can see the antique furniture in the rooms.',
        otherMeanings: [
          {
            turkish: 'eski eser / antika eşya (isim)',
            contextLabel: 'İsim kullanımı',
            englishExample: 'My grandfather collects rare antiques.',
            turkishTranslation: 'Dedem nadir antikalar biriktirir.'
          },
          {
            turkish: 'eski moda, çağ dışı',
            contextLabel: 'Mecazi kullanım',
            englishExample: 'That computer looks antique now.',
            turkishTranslation: 'O bilgisayar artık çok eski görünüyor.'
          }
        ]
      },
      {
        word: 'furniture',
        partOfSpeech: 'isim (sayılamaz)',
        phonetic: '/ˈfɜːnɪtʃə/',
        contextualTurkish: 'mobilya, ev eşyaları',
        storySentence: 'They can see the antique furniture in the rooms.',
        otherMeanings: [
          {
            turkish: 'ofis donanımı / büro mobilyası',
            contextLabel: 'İş ortamı',
            englishExample: 'The company bought new furniture for the office.',
            turkishTranslation: 'Şirket ofis için yeni mobilyalar satın aldı.'
          },
          {
            turkish: 'demirbaş, vazgeçilmez parça',
            contextLabel: 'Mecazi kullanım',
            englishExample: 'The old café is a permanent furniture of the street.',
            turkishTranslation: 'Eski kafe sokağın değişmez bir parçasıdır.'
          }
        ]
      },
      {
        word: 'drive',
        partOfSpeech: 'fiil',
        phonetic: '/draɪv/',
        contextualTurkish: 'araba ile gezmek, araç sürmek',
        storySentence: 'Visitors can drive through the park and see many animals there.',
        otherMeanings: [
          {
            turkish: 'götürmek, arabayla bırakmak',
            contextLabel: 'Ulaşım',
            englishExample: 'Can you drive me to the station?',
            turkishTranslation: 'Beni istasyona arabayla bırakabilir misin?'
          },
          {
            turkish: 'istek, azim, enerji (isim)',
            contextLabel: 'İsim kullanımı',
            englishExample: 'She has great drive to succeed.',
            turkishTranslation: 'Başarmak için büyük bir azmi var.'
          }
        ]
      },
      {
        word: 'open',
        partOfSpeech: 'sıfat',
        phonetic: '/ˈəʊpən/',
        contextualTurkish: 'açık (ziyarete / hizmete)',
        storySentence: 'Longleat House is open every day from 10 o\'clock in the morning.',
        otherMeanings: [
          {
            turkish: 'açmak (fiil)',
            contextLabel: 'Fiil kullanımı',
            englishExample: 'Please open the window; it is warm inside.',
            turkishTranslation: 'Lütfen pencereyi aç; içerisi sıcak.'
          },
          {
            turkish: 'açık fikirli, samimi',
            contextLabel: 'Kişilik / tavır',
            englishExample: 'He is always open with his students.',
            turkishTranslation: 'Öğrencilerine karşı her zaman samimidir.'
          }
        ]
      },
      {
        word: 'summer',
        partOfSpeech: 'isim',
        phonetic: '/ˈsʌmə/',
        contextualTurkish: 'yaz mevsimi',
        storySentence: 'The Safari Park is open only in the summer.',
        otherMeanings: [
          {
            turkish: 'yazlık, yaza ait (sıfat)',
            contextLabel: 'Sıfat / tamlama',
            englishExample: 'We wear light summer clothes in July.',
            turkishTranslation: 'Temmuz ayında hafif yazlık kıyafetler giyeriz.'
          },
          {
            turkish: 'yaz tatili dönemi',
            contextLabel: 'Okul / tatil',
            englishExample: 'We spent the whole summer by the sea.',
            turkishTranslation: 'Bütün yaz tatilini deniz kenarında geçirdik.'
          }
        ]
      }
    ],
    fillBlanks: [
      {
        id: 'lh-1',
        sentenceBefore: 'Longleat House is ',
        sentenceAfter: ' the cities of Salisbury and Bath.',
        answer: 'between',
        options: ['between', 'antique', 'drive', 'summer'],
        explanationTr: 'İki şehir arasında bulunduğu için "between" (arasında) edatı kullanılır.'
      },
      {
        id: 'lh-2',
        sentenceBefore: 'Inside the house, people can see ',
        sentenceAfter: ' furniture in the beautiful rooms.',
        answer: 'antique',
        options: ['antique', 'open', 'visitors', 'through'],
        explanationTr: '400 yıllık bir evde "antique" (antika) mobilyalar bulunur.'
      },
      {
        id: 'lh-3',
        sentenceBefore: 'Visitors can ',
        sentenceAfter: ' through the Safari Park and watch the animals.',
        answer: 'drive',
        options: ['drive', 'furniture', 'between', 'summer'],
        explanationTr: 'Parkın içinde arabayla dolaşmak anlamında "drive" fiili kullanılır.'
      },
      {
        id: 'lh-4',
        sentenceBefore: 'The house is ',
        sentenceAfter: ' every day from 10:00 a.m. to 6:00 p.m.',
        answer: 'open',
        options: ['open', 'antique', 'visitors', 'drive'],
        explanationTr: 'Ziyarete açık olma durumunu "open" sıfatı ifade eder.'
      },
      {
        id: 'lh-5',
        sentenceBefore: 'The Safari Park welcomes guests only in the ',
        sentenceAfter: '.',
        answer: 'summer',
        options: ['summer', 'furniture', 'through', 'between'],
        explanationTr: 'Metinde Safari Parkı\'nın yalnızca yazın ("summer") açık olduğu belirtiliyor.'
      }
    ],
    comprehension: [
      {
        id: 'lh-c1',
        type: 'true_false',
        question: 'Longleat House is about four hundred years old.',
        options: ['Doğru (T)', 'Yanlış (F)', 'Bilgi Yok (NI)'],
        correctAnswer: 'Doğru (T)',
        explanationTr: 'Metnin ilk paragrafında evin yaklaşık 400 yaşında olduğu açıkça yazıyor.'
      },
      {
        id: 'lh-c2',
        type: 'true_false',
        question: 'You can visit the Safari Park in winter.',
        options: ['Doğru (T)', 'Yanlış (F)', 'Bilgi Yok (NI)'],
        correctAnswer: 'Yanlış (F)',
        explanationTr: 'Safari Parkı yalnızca yaz mevsiminde ("only in the summer") açıktır.'
      }
    ]
  },
  {
    id: 'story-oranges',
    title: 'The Story of Oranges',
    level: 'A2',
    category: 'Doğa & Beslenme',
    estimatedMinutes: 3,
    source: 'curated',
    createdAt: '2026-12-02T10:00:00.000Z',
    paragraphs: [
      'Everybody loves oranges. They are sweet and juicy. They are in sections, separate parts, so it is easy to eat them. Some oranges do not have any seeds, parts which grow into a new plant. Some have a thick skin, while others have a thin skin.',
      'The orange tree is beautiful. It has shiny green leaves and small white flowers that smell very sweet. An orange tree has flowers and fruit at the same time.',
      'The orange tree probably came from China. Many different kinds of wild oranges grow in nature there today. Farmers in Asia learned to raise oranges from the Chinese and later taught the Europeans. The Spanish planted orange trees in Florida, and today oranges are a very important crop there.'
    ],
    targetWords: [
      {
        word: 'juicy',
        partOfSpeech: 'sıfat',
        phonetic: '/ˈdʒuːsi/',
        contextualTurkish: 'sulu, lezzetli',
        storySentence: 'They are sweet and juicy.',
        otherMeanings: [
          {
            turkish: 'ilgi çekici, dedikodulu, renkli',
            contextLabel: 'Günlük konuşma / haber',
            englishExample: 'He told us a juicy story about his trip.',
            turkishTranslation: 'Bize gezisi hakkında çok ilginç bir hikâye anlattı.'
          },
          {
            turkish: 'kazançlı, cazip',
            contextLabel: 'İş bağlamı',
            englishExample: 'That looks like a juicy business deal.',
            turkishTranslation: 'Bu oldukça kazançlı bir iş anlaşmasına benziyor.'
          }
        ]
      },
      {
        word: 'sections',
        partOfSpeech: 'isim (çoğul)',
        phonetic: '/ˈsekʃənz/',
        contextualTurkish: 'dilimler, ayrılmış parçalar',
        storySentence: 'They are in sections, separate parts, so it is easy to eat them.',
        otherMeanings: [
          {
            turkish: 'bölümler (kitap, gazete, mağaza)',
            contextLabel: 'Yer / belge düzeni',
            englishExample: 'The fruit section is on the left side of the market.',
            turkishTranslation: 'Meyve bölümü marketin sol tarafındadır.'
          },
          {
            turkish: 'kısımlar, gruplar (topluluk)',
            contextLabel: 'Toplum / grup',
            englishExample: 'All sections of the town joined the festival.',
            turkishTranslation: 'Kasabanın tüm kesimleri festivale katıldı.'
          }
        ]
      },
      {
        word: 'seeds',
        partOfSpeech: 'isim (çoğul)',
        phonetic: '/siːdz/',
        contextualTurkish: 'çekirdekler, tohumlar',
        storySentence: 'Some oranges do not have any seeds, parts which grow into a new plant.',
        otherMeanings: [
          {
            turkish: 'başlangıç, temel, kıvılcım',
            contextLabel: 'Soyut kullanım',
            englishExample: 'Good teachers plant the seeds of curiosity.',
            turkishTranslation: 'İyi öğretmenler merak tohumlarını ekerler.'
          },
          {
            turkish: 'seri başı oyuncu (spor)',
            contextLabel: 'Tenis / turnuva',
            englishExample: 'The top seeds won their first matches easily.',
            turkishTranslation: 'Seri başı oyuncular ilk maçlarını kolayca kazandı.'
          }
        ]
      },
      {
        word: 'thick',
        partOfSpeech: 'sıfat',
        phonetic: '/θɪk/',
        contextualTurkish: 'kalın (kabuk)',
        storySentence: 'Some have a thick skin, while others have a thin skin.',
        otherMeanings: [
          {
            turkish: 'yoğun, koyu (sis, çorba)',
            contextLabel: 'Sıvı / hava',
            englishExample: 'There was thick fog on the road this morning.',
            turkishTranslation: 'Bu sabah yolda yoğun bir sis vardı.'
          },
          {
            turkish: 'sık, gür (saç, orman)',
            contextLabel: 'Yoğunluk',
            englishExample: 'They walked through a thick forest.',
            turkishTranslation: 'Sık bir ormanın içinden yürüdüler.'
          }
        ]
      },
      {
        word: 'shiny',
        partOfSpeech: 'sıfat',
        phonetic: '/ˈʃaɪni/',
        contextualTurkish: 'parlak, ışıl ışıl',
        storySentence: 'It has shiny green leaves and small white flowers.',
        otherMeanings: [
          {
            turkish: 'yepyeni, cilalı',
            contextLabel: 'Eşya / araba',
            englishExample: 'She bought a shiny new bicycle.',
            turkishTranslation: 'Parlak, yepyeni bir bisiklet aldı.'
          },
          {
            turkish: 'yağlı / parlamış (cilt)',
            contextLabel: 'Görünüm',
            englishExample: 'His nose looked shiny in the hot sun.',
            turkishTranslation: 'Sıcak güneşte burnu parlamış görünüyordu.'
          }
        ]
      },
      {
        word: 'wild',
        partOfSpeech: 'sıfat',
        phonetic: '/waɪld/',
        contextualTurkish: 'yabani, doğada kendiliğinden yetişen',
        storySentence: 'Many different kinds of wild oranges grow in nature there today.',
        otherMeanings: [
          {
            turkish: 'vahşi, evcil olmayan (hayvan)',
            contextLabel: 'Hayvanlar',
            englishExample: 'Lions and tigers are wild animals.',
            turkishTranslation: 'Aslanlar ve kaplanlar vahşi hayvanlardır.'
          },
          {
            turkish: 'çılgın, coşkulu, kontrolsüz',
            contextLabel: 'Duygu / hava',
            englishExample: 'The crowd went wild after the concert.',
            turkishTranslation: 'Kalabalık konserden sonra coşkuyla çılgına döndü.'
          }
        ]
      },
      {
        word: 'raise',
        partOfSpeech: 'fiil',
        phonetic: '/reɪz/',
        contextualTurkish: 'yetiştirmek, tarımını yapmak',
        storySentence: 'Farmers in Asia learned to raise oranges from the Chinese.',
        otherMeanings: [
          {
            turkish: 'kaldırmak, yükseltmek',
            contextLabel: 'Fiziksel hareket',
            englishExample: 'Please raise your hand if you know the answer.',
            turkishTranslation: 'Cevabı biliyorsanız lütfen elinizi kaldırın.'
          },
          {
            turkish: 'büyütmek (çocuk) / maaş zammı (isim)',
            contextLabel: 'Aile / iş hayatı',
            englishExample: 'They worked hard to raise three children.',
            turkishTranslation: 'Üç çocuk büyütmek için çok çalıştılar.'
          }
        ]
      },
      {
        word: 'crop',
        partOfSpeech: 'isim',
        phonetic: '/krɒp/',
        contextualTurkish: 'tarım ürünü, mahsul',
        storySentence: 'Today oranges are a very important crop there.',
        otherMeanings: [
          {
            turkish: 'kırpmak, kesmek (fotoğraf / saç)',
            contextLabel: 'Fiil / fotoğrafçılık',
            englishExample: 'You can crop the photo before sharing it.',
            turkishTranslation: 'Fotoğrafı paylaşmadan önce kırpabilirsin.'
          },
          {
            turkish: 'bir grup / yeni nesil',
            contextLabel: 'Mecazi kullanım',
            englishExample: 'A new crop of young writers appeared this year.',
            turkishTranslation: 'Bu yıl yeni bir genç yazar kuşağı ortaya çıktı.'
          }
        ]
      }
    ],
    fillBlanks: [
      {
        id: 'or-1',
        sentenceBefore: 'Oranges are easy to eat because they are divided into ',
        sentenceAfter: '.',
        answer: 'sections',
        options: ['sections', 'seeds', 'wild', 'raise'],
        explanationTr: 'Portakalın kolay yenmesini sağlayan şey dilimler ("sections") halinde olmasıdır.'
      },
      {
        id: 'or-2',
        sentenceBefore: 'Some oranges do not contain any ',
        sentenceAfter: ' inside.',
        answer: 'seeds',
        options: ['seeds', 'crop', 'thick', 'shiny'],
        explanationTr: 'Yeni bir bitkiye dönüşen çekirdekler için "seeds" kelimesi kullanılır.'
      },
      {
        id: 'or-3',
        sentenceBefore: 'Oranges in nature without farmers are called ',
        sentenceAfter: ' oranges.',
        answer: 'wild',
        options: ['wild', 'juicy', 'thick', 'sections'],
        explanationTr: 'Doğada kendiliğinden yetişen türler "wild" (yabani) olarak adlandırılır.'
      },
      {
        id: 'or-4',
        sentenceBefore: 'Asian farmers learned how to ',
        sentenceAfter: ' orange trees from Chinese farmers.',
        answer: 'raise',
        options: ['raise', 'crop', 'shiny', 'seeds'],
        explanationTr: 'Bitki veya ürün yetiştirmek fiili burada "raise" sözcüğüyle verilir.'
      },
      {
        id: 'or-5',
        sentenceBefore: 'Today, oranges are a major farm ',
        sentenceAfter: ' in Florida.',
        answer: 'crop',
        options: ['crop', 'thick', 'wild', 'juicy'],
        explanationTr: 'Önemli bir tarım ürünü/mahsulü anlamında "crop" kullanılır.'
      },
      {
        id: 'or-6',
        sentenceBefore: 'An orange tree has ',
        sentenceAfter: ' green leaves and sweet white flowers.',
        answer: 'shiny',
        options: ['shiny', 'sections', 'raise', 'seeds'],
        explanationTr: 'Metinde ağaç yapraklarının parlak ("shiny") yeşil olduğu anlatılıyor.'
      }
    ],
    comprehension: [
      {
        id: 'or-c1',
        type: 'multiple_choice',
        question: 'Where did the orange tree probably come from?',
        options: ['Florida', 'China', 'Spain', 'India'],
        correctAnswer: 'China',
        explanationTr: 'Metne göre portakal ağacı büyük olasılıkla Çin\'den ("China") gelmiştir.'
      },
      {
        id: 'or-c2',
        type: 'true_false',
        question: 'An orange tree can have flowers and fruit at the same time.',
        options: ['Doğru (T)', 'Yanlış (F)', 'Bilgi Yok (NI)'],
        correctAnswer: 'Doğru (T)',
        explanationTr: 'İkinci paragrafta portakal ağacının aynı anda hem çiçek hem meyve taşıdığı yazıyor.'
      }
    ]
  },
  {
    id: 'story-garston-family',
    title: 'The Garston Family',
    level: 'A1',
    category: 'Günlük Yaşam',
    estimatedMinutes: 2,
    source: 'curated',
    createdAt: '2026-12-03T11:00:00.000Z',
    paragraphs: [
      'Mr. and Mrs. Garston live in a small village near London. They have got two dogs. Their names are Bruce and Spot. The dogs eat meat, biscuits and special dog food. Mr. Garston buys their food in London because the shops in their village do not sell dog food.',
      'The Garstons have got neighbours, too, but they do not like Bruce and Spot because they have got a cat. The postman does not like the dogs, either.',
      'Mr. Garston goes to London every day because he works there. He comes home at six. The dogs always wait for him. They stand near the door and bark. They are happy because they go for a long walk in the evening with Mr. Garston.'
    ],
    targetWords: [
      {
        word: 'village',
        partOfSpeech: 'isim',
        phonetic: '/ˈvɪlɪdʒ/',
        contextualTurkish: 'köy, küçük yerleşim yeri',
        storySentence: 'Mr. and Mrs. Garston live in a small village near London.',
        otherMeanings: [
          {
            turkish: 'mahalle / köy (şehir içi semt)',
            contextLabel: 'Şehir bölgesi',
            englishExample: 'Greenwich Village is a famous neighbourhood in New York.',
            turkishTranslation: 'Greenwich Village, New York\'ta ünlü bir semttir.'
          },
          {
            turkish: 'köylüler, köy halkı',
            contextLabel: 'Topluluk',
            englishExample: 'The whole village celebrated the harvest.',
            turkishTranslation: 'Tüm köy halkı hasadı kutladı.'
          }
        ]
      },
      {
        word: 'sell',
        partOfSpeech: 'fiil',
        phonetic: '/sel/',
        contextualTurkish: 'satmak (ürün)',
        storySentence: 'The shops in their village do not sell dog food.',
        otherMeanings: [
          {
            turkish: 'ikna etmek, fikri beğendirmek',
            contextLabel: 'İş / iletişim',
            englishExample: 'She tried to sell her idea to the manager.',
            turkishTranslation: 'Fikrini müdüre kabul ettirmeye çalıştı.'
          },
          {
            turkish: 'satılmak, rağbet görmek',
            contextLabel: 'Pazar durumu',
            englishExample: 'These English books sell very well.',
            turkishTranslation: 'Bu İngilizce kitaplar çok iyi satılıyor.'
          }
        ]
      },
      {
        word: 'neighbours',
        partOfSpeech: 'isim (çoğul)',
        phonetic: '/ˈneɪbəz/',
        contextualTurkish: 'komşular',
        storySentence: 'The Garstons have got neighbours, too, but they do not like Bruce and Spot.',
        otherMeanings: [
          {
            turkish: 'komşu ülkeler / yakın bölgeler',
            contextLabel: 'Coğrafya',
            englishExample: 'Turkey has good trade relations with its neighbours.',
            turkishTranslation: 'Türkiye\'nin komşularıyla iyi ticari ilişkileri vardır.'
          },
          {
            turkish: 'yan yana oturan kişiler',
            contextLabel: 'Sınıf / seyahat',
            englishExample: 'Turn to your neighbour and ask the question.',
            turkishTranslation: 'Yanındaki arkadaşına dön ve soruyu sor.'
          }
        ]
      },
      {
        word: 'either',
        partOfSpeech: 'zarf',
        phonetic: '/ˈaɪðə/',
        contextualTurkish: 'de / da (olumsuz cümlelerde "değil")',
        storySentence: 'The postman does not like the dogs, either.',
        otherMeanings: [
          {
            turkish: 'ikisi arasından biri (zamir / belirteç)',
            contextLabel: 'Seçenek',
            englishExample: 'You can take either bus; both go downtown.',
            turkishTranslation: 'İki otobüsten birine binebilirsin; ikisi de merkeze gider.'
          },
          {
            turkish: 'ya ... ya da (either ... or)',
            contextLabel: 'Bağlaç kalıbı',
            englishExample: 'We can eat either pizza or pasta tonight.',
            turkishTranslation: 'Bu akşam ya pizza ya da makarna yiyebiliriz.'
          }
        ]
      },
      {
        word: 'wait',
        partOfSpeech: 'fiil',
        phonetic: '/weɪt/',
        contextualTurkish: 'beklemek',
        storySentence: 'The dogs always wait for him.',
        otherMeanings: [
          {
            turkish: 'garsonluk yapmak, servis etmek',
            contextLabel: 'Restoran işi',
            englishExample: 'He used to wait tables at a small café.',
            turkishTranslation: 'Küçük bir kafede garsonluk yapardı.'
          },
          {
            turkish: 'bekleyiş, bekleme süresi (isim)',
            contextLabel: 'İsim kullanımı',
            englishExample: 'There was a long wait at the airport.',
            turkishTranslation: 'Havalimanında uzun bir bekleyiş vardı.'
          }
        ]
      },
      {
        word: 'bark',
        partOfSpeech: 'fiil',
        phonetic: '/bɑːk/',
        contextualTurkish: 'havlamak (köpek)',
        storySentence: 'They stand near the door and bark.',
        otherMeanings: [
          {
            turkish: 'ağaç kabuğu (isim)',
            contextLabel: 'Doğa / bitki',
            englishExample: 'The bark of this old tree is very rough.',
            turkishTranslation: 'Bu yaşlı ağacın kabuğu çok pürüzlüdür.'
          },
          {
            turkish: 'sertçe bağırmak / emir vermek',
            contextLabel: 'Mecazi kullanım',
            englishExample: 'The coach barked instructions from the sideline.',
            turkishTranslation: 'Antrenör saha kenarından sertçe talimatlar verdi.'
          }
        ]
      },
      {
        word: 'evening',
        partOfSpeech: 'isim',
        phonetic: '/ˈiːvnɪŋ/',
        contextualTurkish: 'akşam vakti',
        storySentence: 'They go for a long walk in the evening with Mr. Garston.',
        otherMeanings: [
          {
            turkish: 'akşam etkinliği / daveti',
            contextLabel: 'Sosyal yaşam',
            englishExample: 'Thank you for a wonderful evening.',
            turkishTranslation: 'Harika bir akşam için teşekkür ederim.'
          },
          {
            turkish: 'akşamları, akşamüstü (sıfat)',
            contextLabel: 'Zamanlama',
            englishExample: 'I attend an evening English class.',
            turkishTranslation: 'Akşam İngilizce kursuna katılıyorum.'
          }
        ]
      }
    ],
    fillBlanks: [
      {
        id: 'gf-1',
        sentenceBefore: 'The Garstons live in a quiet ',
        sentenceAfter: ' outside London.',
        answer: 'village',
        options: ['village', 'neighbours', 'bark', 'sell'],
        explanationTr: 'Londra yakınındaki küçük yerleşim yeri için "village" (köy) kullanılır.'
      },
      {
        id: 'gf-2',
        sentenceBefore: 'Local shops in the village do not ',
        sentenceAfter: ' special dog food.',
        answer: 'sell',
        options: ['sell', 'wait', 'either', 'evening'],
        explanationTr: 'Dükkânların ürün satmaması anlamında "sell" fiili gelir.'
      },
      {
        id: 'gf-3',
        sentenceBefore: 'Their ',
        sentenceAfter: ' have a cat, so they do not like the two dogs.',
        answer: 'neighbours',
        options: ['neighbours', 'village', 'bark', 'wait'],
        explanationTr: 'Kedisi olan ve köpekleri sevmeyen kişiler "neighbours" (komşular) olarak geçer.'
      },
      {
        id: 'gf-4',
        sentenceBefore: 'Bruce and Spot stand near the door and ',
        sentenceAfter: ' when Mr. Garston arrives.',
        answer: 'bark',
        options: ['bark', 'sell', 'either', 'evening'],
        explanationTr: 'Köpeklerin kapıda ses çıkarması anlamında "bark" (havlamak) kullanılır.'
      },
      {
        id: 'gf-5',
        sentenceBefore: 'Mr. Garston takes the dogs for a long walk in the ',
        sentenceAfter: '.',
        answer: 'evening',
        options: ['evening', 'village', 'neighbours', 'sell'],
        explanationTr: 'İşten saat altıda döndükten sonra akşam ("evening") yürüyüşüne çıkarlar.'
      }
    ],
    comprehension: [
      {
        id: 'gf-c1',
        type: 'true_false',
        question: 'Mr. Garston works in London.',
        options: ['Doğru (T)', 'Yanlış (F)', 'Bilgi Yok (NI)'],
        correctAnswer: 'Doğru (T)',
        explanationTr: 'Metinde Bay Garston\'ın her gün Londra\'ya işe gittiği söyleniyor.'
      },
      {
        id: 'gf-c2',
        type: 'true_false',
        question: 'The postman enjoys visiting the Garston house.',
        options: ['Doğru (T)', 'Yanlış (F)', 'Bilgi Yok (NI)'],
        correctAnswer: 'Yanlış (F)',
        explanationTr: 'Postacının da köpekleri sevmediği ("does not like the dogs, either") belirtiliyor.'
      }
    ]
  },
  {
    id: 'story-ostrich',
    title: 'The Ostrich',
    level: 'A2',
    category: 'Doğa & Hayvanlar',
    estimatedMinutes: 3,
    source: 'curated',
    createdAt: '2026-12-04T14:00:00.000Z',
    paragraphs: [
      'The ostrich is the largest bird in the world. Africa and Arabia are the natural home of the ostrich, though we can see one in almost every zoo around the world. It has got wings, but they are very small, so it cannot fly.',
      'Some male ostriches can reach 2.5 metres in height and weigh from 90 to 135 kilograms. An ostrich has a small, flat head and a very long neck. Its legs are strong and thick. It is an excellent runner and can run at about 40 miles an hour. It is faster than a horse, yet there are faster animals such as the antelope.',
      'The food of the ostrich is plants and some insects. Ostriches leave their eggs in holes in the sand. Sometimes there are 20 eggs in one hole. The female ostrich looks after the eggs in the daytime and the male ostrich guards them at night.'
    ],
    targetWords: [
      {
        word: 'wings',
        partOfSpeech: 'isim (çoğul)',
        phonetic: '/wɪŋz/',
        contextualTurkish: 'kanatlar (kuş)',
        storySentence: 'It has got wings, but they are very small, so it cannot fly.',
        otherMeanings: [
          {
            turkish: 'bina kanatları / ek bölümleri',
            contextLabel: 'Mimari',
            englishExample: 'The museum opened a new east wing last year.',
            turkishTranslation: 'Müze geçen yıl yeni bir doğu kanadı açtı.'
          },
          {
            turkish: 'kanat oyuncuları / uçak kanadı',
            contextLabel: 'Spor / havacılık',
            englishExample: 'Look at the clouds below the plane\'s wing.',
            turkishTranslation: 'Uçağın kanadının altındaki bulutlara bak.'
          }
        ]
      },
      {
        word: 'weigh',
        partOfSpeech: 'fiil',
        phonetic: '/weɪ/',
        contextualTurkish: 'ağırlığında olmak, tartmak',
        storySentence: 'Some male ostriches can weigh from 90 to 135 kilograms.',
        otherMeanings: [
          {
            turkish: 'tartmak (bir şeyi terazide)',
            contextLabel: 'Mutfak / market',
            englishExample: 'The grocer will weigh the apples for you.',
            turkishTranslation: 'Manav senin için elmaları tartacak.'
          },
          {
            turkish: 'tartmak, değerlendirmek (karar)',
            contextLabel: 'Soyut düşünce',
            englishExample: 'We must weigh the advantages before deciding.',
            turkishTranslation: 'Karar vermeden önce avantajları tartmalıyız.'
          }
        ]
      },
      {
        word: 'flat',
        partOfSpeech: 'sıfat',
        phonetic: '/flæt/',
        contextualTurkish: 'düz, yassı',
        storySentence: 'An ostrich has a small, flat head and a very long neck.',
        otherMeanings: [
          {
            turkish: 'apartman dairesi (isim, İngiliz İng.)',
            contextLabel: 'Konut',
            englishExample: 'They rent a small flat near the station.',
            turkishTranslation: 'İstasyon yakınında küçük bir daire kiralıyorlar.'
          },
          {
            turkish: 'patlak (lastik) / bitmiş (pil)',
            contextLabel: 'Araç / cihaz',
            englishExample: 'My bike has a flat tyre today.',
            turkishTranslation: 'Bugün bisikletimin lastiği patlak.'
          }
        ]
      },
      {
        word: 'excellent',
        partOfSpeech: 'sıfat',
        phonetic: '/ˈeksələnt/',
        contextualTurkish: 'mükemmel, çok iyi',
        storySentence: 'It is an excellent runner and can run at about 40 miles an hour.',
        otherMeanings: [
          {
            turkish: 'harika, enfes (yemek / hizmet)',
            contextLabel: 'Değerlendirme',
            englishExample: 'The coffee shops there are excellent for the price.',
            turkishTranslation: 'Oradaki kahveciler fiyatına göre harikadır.'
          },
          {
            turkish: 'pekâlâ, harika! (ünlem)',
            contextLabel: 'Onay',
            englishExample: '"We finished all the exercises." "Excellent!"',
            turkishTranslation: '"Tüm alıştırmaları bitirdik." "Harika!"'
          }
        ]
      },
      {
        word: 'insects',
        partOfSpeech: 'isim (çoğul)',
        phonetic: '/ˈɪnsekts/',
        contextualTurkish: 'böcekler, haşereler',
        storySentence: 'The food of the ostrich is plants and some insects.',
        otherMeanings: [
          {
            turkish: 'küçük zararlılar (tarım)',
            contextLabel: 'Bahçecilik',
            englishExample: 'Farmers protect their crops from harmful insects.',
            turkishTranslation: 'Çiftçiler ürünlerini zararlı böceklerden korur.'
          }
        ]
      },
      {
        word: 'holes',
        partOfSpeech: 'isim (çoğul)',
        phonetic: '/həʊlz/',
        contextualTurkish: 'çukurlar, delikler',
        storySentence: 'Ostriches leave their eggs in holes in the sand.',
        otherMeanings: [
          {
            turkish: 'delikler (kıyafet / duvar)',
            contextLabel: 'Günlük eşya',
            englishExample: 'There is a small hole in my left sock.',
            turkishTranslation: 'Sol çorabımda küçük bir delik var.'
          },
          {
            turkish: 'boşluklar, eksikler (argüman / bilgi)',
            contextLabel: 'Mecazi kullanım',
            englishExample: 'There were several holes in his story.',
            turkishTranslation: 'Anlattığı hikâyede birkaç boşluk vardı.'
          }
        ]
      },
      {
        word: 'daytime',
        partOfSpeech: 'isim',
        phonetic: '/ˈdeɪtaɪm/',
        contextualTurkish: 'gündüz vakti',
        storySentence: 'The female ostrich looks after the eggs in the daytime.',
        otherMeanings: [
          {
            turkish: 'gündüz kuşağı / gündüz saatleri (sıfat)',
            contextLabel: 'Yayın / çalışma',
            englishExample: 'Daytime temperatures in the desert are very high.',
            turkishTranslation: 'Çölde gündüz sıcaklıkları çok yüksektir.'
          }
        ]
      },
      {
        word: 'guards',
        partOfSpeech: 'fiil',
        phonetic: '/ɡɑːdz/',
        contextualTurkish: 'korur, nöbet tutar',
        storySentence: 'The male ostrich guards them at night.',
        otherMeanings: [
          {
            turkish: 'bekçiler, güvenlik görevlileri (isim)',
            contextLabel: 'Meslek',
            englishExample: 'Two guards stood at the entrance of the museum.',
            turkishTranslation: 'Müzenin girişinde iki güvenlik görevlisi duruyordu.'
          },
          {
            turkish: 'gardiyan / koruma',
            contextLabel: 'Güvenlik',
            englishExample: 'The prison guards checked every door.',
            turkishTranslation: 'Hapishane gardiyanları her kapıyı kontrol etti.'
          }
        ]
      }
    ],
    fillBlanks: [
      {
        id: 'os-1',
        sentenceBefore: 'An ostrich cannot fly because its ',
        sentenceAfter: ' are very small.',
        answer: 'wings',
        options: ['wings', 'holes', 'weigh', 'flat'],
        explanationTr: 'Kuşların uçmasını sağlayan organ "wings" (kanatlar) kelimesidir.'
      },
      {
        id: 'os-2',
        sentenceBefore: 'Adult male ostriches can ',
        sentenceAfter: ' up to 135 kilograms.',
        answer: 'weigh',
        options: ['weigh', 'guards', 'insects', 'wings'],
        explanationTr: 'Ağırlık belirtirken "weigh" (... ağırlığında olmak) fiili kullanılır.'
      },
      {
        id: 'os-3',
        sentenceBefore: 'The bird has a small, ',
        sentenceAfter: ' head at the top of a long neck.',
        answer: 'flat',
        options: ['flat', 'excellent', 'daytime', 'holes'],
        explanationTr: 'Devekuşunun başının yassı/düz olduğu "flat" sıfatıyla anlatılır.'
      },
      {
        id: 'os-4',
        sentenceBefore: 'Along with plants, ostriches eat some ',
        sentenceAfter: '.',
        answer: 'insects',
        options: ['insects', 'wings', 'weigh', 'guards'],
        explanationTr: 'Metne göre devekuşunun besinleri bitkiler ve bazı böceklerdir ("insects").'
      },
      {
        id: 'os-5',
        sentenceBefore: 'Female ostriches sit near the eggs in the ',
        sentenceAfter: ', and males watch them at night.',
        answer: 'daytime',
        options: ['daytime', 'flat', 'holes', 'excellent'],
        explanationTr: 'Gece ("at night") ifadesinin karşıtı olarak gündüz ("daytime") gelir.'
      }
    ],
    comprehension: [
      {
        id: 'os-c1',
        type: 'true_false',
        question: 'The ostrich is faster than a horse, but slower than an antelope.',
        options: ['Doğru (T)', 'Yanlış (F)', 'Bilgi Yok (NI)'],
        correctAnswer: 'Doğru (T)',
        explanationTr: 'Atı geçebildiği ama antilop gibi daha hızlı hayvanların bulunduğu metinde yazıyor.'
      },
      {
        id: 'os-c2',
        type: 'true_false',
        question: 'Both male and female ostriches watch the eggs together at night.',
        options: ['Doğru (T)', 'Yanlış (F)', 'Bilgi Yok (NI)'],
        correctAnswer: 'Yanlış (F)',
        explanationTr: 'Dişi devekuşu gündüz, erkek devekuşu ise gece yumurtalara bakar.'
      }
    ]
  },
  {
    id: 'story-amys-restaurant',
    title: "Amy's Restaurant",
    level: 'A1',
    category: 'Şehir & Yemek',
    estimatedMinutes: 2,
    source: 'curated',
    createdAt: '2026-12-05T12:00:00.000Z',
    paragraphs: [
      "Amy's Restaurant is a very good place to eat in Greenwich Village. It is a perfect place for students to eat lunch and dinner. The dining room is clean, the service is fast, and the prices are reasonable.",
      "Amy's has a different special every day. The special includes fish or meat, fresh vegetables, a mixed salad, bread and butter, dessert, and coffee or tea—all for $3.45. The special and the other items on Amy's menu are always excellent for the price."
    ],
    targetWords: [
      {
        word: 'perfect',
        partOfSpeech: 'sıfat',
        phonetic: '/ˈpɜːfɪkt/',
        contextualTurkish: 'mükemmel, tam uygun',
        storySentence: 'It is a perfect place for students to eat lunch and dinner.',
        otherMeanings: [
          {
            turkish: 'kusursuz, hatasız',
            contextLabel: 'Başarı / çalışma',
            englishExample: 'She got a perfect score of 100 on the quiz.',
            turkishTranslation: 'Testten 100 üzerinden kusursuz bir puan aldı.'
          },
          {
            turkish: 'mükemmelleştirmek (fiil)',
            contextLabel: 'Fiil kullanımı',
            englishExample: 'He practices every morning to perfect his pronunciation.',
            turkishTranslation: 'Telaffuzunu mükemmelleştirmek için her sabah pratik yapıyor.'
          }
        ]
      },
      {
        word: 'service',
        partOfSpeech: 'isim',
        phonetic: '/ˈsɜːvɪs/',
        contextualTurkish: 'servis, hizmet hızı ve kalitesi',
        storySentence: 'The dining room is clean, the service is fast, and the prices are reasonable.',
        otherMeanings: [
          {
            turkish: 'toplu taşıma / hat seferi',
            contextLabel: 'Ulaşım',
            englishExample: 'There is a regular bus service to the airport.',
            turkishTranslation: 'Havalimanına düzenli otobüs seferi var.'
          },
          {
            turkish: 'bakım, tamir (araç/cihaz)',
            contextLabel: 'Teknik bakım',
            englishExample: 'Our car needs a service before the winter trip.',
            turkishTranslation: 'Kış yolculuğundan önce arabamızın bakıma ihtiyacı var.'
          }
        ]
      },
      {
        word: 'reasonable',
        partOfSpeech: 'sıfat',
        phonetic: '/ˈriːzənəbl/',
        contextualTurkish: 'uygun, makul (fiyat)',
        storySentence: 'The service is fast, and the prices are reasonable.',
        otherMeanings: [
          {
            turkish: 'mantıklı, makul (kişi veya karar)',
            contextLabel: 'Davranış / fikir',
            englishExample: 'That sounds like a very reasonable plan.',
            turkishTranslation: 'Bu çok mantıklı bir plan gibi görünüyor.'
          },
          {
            turkish: 'fena değil, oldukça iyi',
            contextLabel: 'Değerlendirme',
            englishExample: 'He has a reasonable knowledge of English.',
            turkishTranslation: 'Oldukça iyi düzeyde İngilizce bilgisi var.'
          }
        ]
      },
      {
        word: 'special',
        partOfSpeech: 'isim / sıfat',
        phonetic: '/ˈspeʃəl/',
        contextualTurkish: 'günün özel menüsü',
        storySentence: "Amy's has a different special every day.",
        otherMeanings: [
          {
            turkish: 'özel, sıradışı (sıfat)',
            contextLabel: 'Sıfat kullanımı',
            englishExample: 'Today is a special day for our family.',
            turkishTranslation: 'Bugün ailemiz için özel bir gün.'
          },
          {
            turkish: 'özel yapım, kişiye özel',
            contextLabel: 'Ürün / hizmet',
            englishExample: 'She ordered a special cake for the party.',
            turkishTranslation: 'Parti için özel bir pasta sipariş etti.'
          }
        ]
      },
      {
        word: 'includes',
        partOfSpeech: 'fiil',
        phonetic: '/ɪnˈkluːdz/',
        contextualTurkish: 'içerir, kapsar',
        storySentence: 'The special includes fish or meat, fresh vegetables, and salad.',
        otherMeanings: [
          {
            turkish: 'dahil etmek (bir kişiyi gruba)',
            contextLabel: 'Sosyal ortam',
            englishExample: 'The team always includes new students in the game.',
            turkishTranslation: 'Takım yeni öğrencileri her zaman oyuna dahil eder.'
          }
        ]
      },
      {
        word: 'mixed',
        partOfSpeech: 'sıfat',
        phonetic: '/mɪkst/',
        contextualTurkish: 'karışık (salata)',
        storySentence: 'The special includes fish or meat, fresh vegetables, a mixed salad...',
        otherMeanings: [
          {
            turkish: 'karışık (duygular)',
            contextLabel: 'Duygular',
            englishExample: 'I have mixed feelings about moving to another city.',
            turkishTranslation: 'Başka bir şehre taşınma konusunda karışık duygularım var.'
          },
          {
            turkish: 'karma (erkek-kız birlikte)',
            contextLabel: 'Okul / grup',
            englishExample: 'We study in a mixed group of A1 and A2 learners.',
            turkishTranslation: 'A1 ve A2 öğrencilerinden oluşan karma bir grupta çalışıyoruz.'
          }
        ]
      },
      {
        word: 'dessert',
        partOfSpeech: 'isim',
        phonetic: '/dɪˈzɜːt/',
        contextualTurkish: 'tatlı (yemek sonrası)',
        storySentence: '...bread and butter, dessert, and coffee or tea.',
        otherMeanings: [
          {
            turkish: 'tatlı ikramı / tatlı servisi',
            contextLabel: 'Menü bölümü',
            englishExample: 'Would you like fruit or ice cream for dessert?',
            turkishTranslation: 'Tatlı olarak meyve mi yoksa dondurma mı istersiniz?'
          }
        ]
      },
      {
        word: 'items',
        partOfSpeech: 'isim (çoğul)',
        phonetic: '/ˈaɪtəmz/',
        contextualTurkish: 'çeşitler, menüdeki yemekler',
        storySentence: "The special and the other items on Amy's menu are always excellent.",
        otherMeanings: [
          {
            turkish: 'eşyalar, nesneler',
            contextLabel: 'Günlük eşya',
            englishExample: 'Please check your personal items before leaving the train.',
            turkishTranslation: 'Trenden inmeden önce lütfen kişisel eşyalarınızı kontrol edin.'
          },
          {
            turkish: 'maddeler (liste / haber)',
            contextLabel: 'Liste',
            englishExample: 'There are five items on today\'s meeting list.',
            turkishTranslation: 'Bugünkü toplantı listesinde beş madde var.'
          }
        ]
      }
    ],
    fillBlanks: [
      {
        id: 'ar-1',
        sentenceBefore: "Amy's is a ",
        sentenceAfter: ' place for students on a budget.',
        answer: 'perfect',
        options: ['perfect', 'mixed', 'service', 'items'],
        explanationTr: 'Öğrenciler için çok uygun / kusursuz bir yer anlamında "perfect" kullanılır.'
      },
      {
        id: 'ar-2',
        sentenceBefore: 'Customers love the restaurant because the ',
        sentenceAfter: ' is fast.',
        answer: 'service',
        options: ['service', 'dessert', 'special', 'includes'],
        explanationTr: 'Restoranda sunulan hızlı hizmet "service" sözcüğüyle ifade edilir.'
      },
      {
        id: 'ar-3',
        sentenceBefore: 'Students eat there often because the prices are ',
        sentenceAfter: '.',
        answer: 'reasonable',
        options: ['reasonable', 'mixed', 'perfect', 'items'],
        explanationTr: 'Fiyatların makul ve uygun olması için "reasonable" sıfatı kullanılır.'
      },
      {
        id: 'ar-4',
        sentenceBefore: 'The daily meal ',
        sentenceAfter: ' fish or meat, vegetables, and a drink.',
        answer: 'includes',
        options: ['includes', 'service', 'dessert', 'reasonable'],
        explanationTr: 'Menünün neleri içerdiğini belirtmek için "includes" (içerir) fiili gelir.'
      },
      {
        id: 'ar-5',
        sentenceBefore: 'After the main dish, you can enjoy a sweet ',
        sentenceAfter: ' and tea.',
        answer: 'dessert',
        options: ['dessert', 'special', 'items', 'perfect'],
        explanationTr: 'Ana yemekten sonra yenilen tatlı "dessert" kelimesidir.'
      }
    ],
    comprehension: [
      {
        id: 'ar-c1',
        type: 'multiple_choice',
        question: 'How much does the daily special cost?',
        options: ['$2.45', '$3.45', '$4.35', '$5.00'],
        correctAnswer: '$3.45',
        explanationTr: 'Metinde günün özel menüsünün $3.45 olduğu belirtiliyor.'
      }
    ]
  },
  {
    id: 'story-remote-work-b1',
    title: 'The Rise of Remote Work',
    level: 'B1',
    category: 'İş & Yaşam',
    estimatedMinutes: 3,
    source: 'curated',
    createdAt: '2026-12-06T09:00:00.000Z',
    paragraphs: [
      'Over the past decade, working from home has shifted from a rare privilege to a common routine for millions of professionals. Instead of spending hours commuting through crowded streets, many employees now open their laptops at a kitchen table or a quiet neighbourhood café.',
      'This flexibility often leads to higher productivity because people can design their schedules around their natural energy levels. However, working remotely also creates unexpected challenges. Without regular face-to-face meetings, some workers feel isolated from their colleagues and struggle to separate office hours from personal rest.',
      'To solve this problem, modern companies encourage clear boundaries and weekly team check-ins. When balanced carefully, remote work offers both career growth and valuable time for family, hobbies, and health.'
    ],
    targetWords: [
      {
        word: 'privilege',
        partOfSpeech: 'isim',
        phonetic: '/ˈprɪvəlɪdʒ/',
        contextualTurkish: 'ayrıcalık, özel hak',
        storySentence: 'Working from home has shifted from a rare privilege to a common routine.',
        otherMeanings: [
          {
            turkish: 'onur, şeref',
            contextLabel: 'Nezaket / resmi',
            englishExample: 'It was a privilege to meet such a talented writer.',
            turkishTranslation: 'Böylesine yetenekli bir yazarla tanışmak bir onurdu.'
          },
          {
            turkish: 'erişim yetkisi (bilişim)',
            contextLabel: 'Teknoloji',
            englishExample: 'Only administrators have edit privileges in this folder.',
            turkishTranslation: 'Bu klasörde yalnızca yöneticilerin düzenleme yetkisi var.'
          }
        ]
      },
      {
        word: 'commuting',
        partOfSpeech: 'fiil / isim',
        phonetic: '/kəˈmjuːtɪŋ/',
        contextualTurkish: 'ev ile iş arasında gidip gelme',
        storySentence: 'Instead of spending hours commuting through crowded streets...',
        otherMeanings: [
          {
            turkish: 'cezayı hafifletme (hukuk)',
            contextLabel: 'Hukuk',
            englishExample: 'The court considered commuting the long sentence.',
            turkishTranslation: 'Mahkeme uzun hapis cezasını hafifletmeyi değerlendirdi.'
          }
        ]
      },
      {
        word: 'flexibility',
        partOfSpeech: 'isim',
        phonetic: '/ˌfleksəˈbɪləti/',
        contextualTurkish: 'esneklik (çalışma saatleri)',
        storySentence: 'This flexibility often leads to higher productivity.',
        otherMeanings: [
          {
            turkish: 'vücut esnekliği',
            contextLabel: 'Spor / sağlık',
            englishExample: 'Daily stretching improves your flexibility.',
            turkishTranslation: 'Günlük esneme hareketleri vücut esnekliğini artırır.'
          },
          {
            turkish: 'uyum sağlama yeteneği',
            contextLabel: 'Planlama',
            englishExample: 'Travel plans require some flexibility when flights change.',
            turkishTranslation: 'Uçuşlar değiştiğinde seyahat planları biraz esneklik gerektirir.'
          }
        ]
      },
      {
        word: 'isolated',
        partOfSpeech: 'sıfat',
        phonetic: '/ˈaɪsəleɪtɪd/',
        contextualTurkish: 'yalnız kalmış, soyutlanmış',
        storySentence: 'Some workers feel isolated from their colleagues.',
        otherMeanings: [
          {
            turkish: 'ıssız, gözden uzak (yer)',
            contextLabel: 'Coğrafya',
            englishExample: 'They spent the summer in an isolated mountain cabin.',
            turkishTranslation: 'Yazı ıssız bir dağ kulübesinde geçirdiler.'
          },
          {
            turkish: 'tekil, münferit (olay)',
            contextLabel: 'Haber / analiz',
            englishExample: 'The delay was an isolated incident, not a regular problem.',
            turkishTranslation: 'Gecikme düzenli bir sorun değil, tekil bir olaydı.'
          }
        ]
      },
      {
        word: 'boundaries',
        partOfSpeech: 'isim (çoğul)',
        phonetic: '/ˈbaʊndəriz/',
        contextualTurkish: 'sınırlar (iş ve özel hayat arası)',
        storySentence: 'Modern companies encourage clear boundaries and weekly team check-ins.',
        otherMeanings: [
          {
            turkish: 'ülke / arazi sınırları',
            contextLabel: 'Coğrafya',
            englishExample: 'The river forms a natural boundary between the two towns.',
            turkishTranslation: 'Nehir, iki kasaba arasında doğal bir sınır oluşturur.'
          }
        ]
      }
    ],
    fillBlanks: [
      {
        id: 'rw-1',
        sentenceBefore: 'Years ago, working from home was seen as a special ',
        sentenceAfter: '.',
        answer: 'privilege',
        options: ['privilege', 'boundaries', 'isolated', 'commuting'],
        explanationTr: 'Eskiden nadir tanınan bir ayrıcalık anlamında "privilege" kullanılır.'
      },
      {
        id: 'rw-2',
        sentenceBefore: 'Remote employees save time by avoiding long hours of ',
        sentenceAfter: ' in heavy traffic.',
        answer: 'commuting',
        options: ['commuting', 'flexibility', 'privilege', 'isolated'],
        explanationTr: 'İşe gidip gelme süreci için "commuting" sözcüğü uygundur.'
      },
      {
        id: 'rw-3',
        sentenceBefore: 'Having schedule ',
        sentenceAfter: ' helps people work when they feel most focused.',
        answer: 'flexibility',
        options: ['flexibility', 'boundaries', 'commuting', 'privilege'],
        explanationTr: 'Çalışma saatlerindeki esneklik "flexibility" ile ifade edilir.'
      },
      {
        id: 'rw-4',
        sentenceBefore: 'Without office conversations, some team members may feel ',
        sentenceAfter: '.',
        answer: 'isolated',
        options: ['isolated', 'flexibility', 'boundaries', 'commuting'],
        explanationTr: 'Sosyal çevreden kopuk/yalnız hissetme durumu "isolated" sıfatıyla verilir.'
      },
      {
        id: 'rw-5',
        sentenceBefore: 'Setting healthy ',
        sentenceAfter: ' keeps work from taking over evening rest.',
        answer: 'boundaries',
        options: ['boundaries', 'privilege', 'isolated', 'flexibility'],
        explanationTr: 'İş ve özel yaşam arasına net sınırlar ("boundaries") koymak gerekir.'
      }
    ],
    comprehension: [
      {
        id: 'rw-c1',
        type: 'true_false',
        question: 'Working from home always removes all workplace problems.',
        options: ['Doğru (T)', 'Yanlış (F)', 'Bilgi Yok (NI)'],
        correctAnswer: 'Yanlış (F)',
        explanationTr: 'Metinde yalnızlık ve iş-yaşam sınırlarını ayırmakta zorlanma gibi sorunlardan da bahsediliyor.'
      }
    ]
  },
  {
    id: 'story-urban-forests-b2',
    title: 'Architecture of Urban Forests',
    level: 'B2',
    category: 'Çevre & Şehir',
    estimatedMinutes: 4,
    source: 'curated',
    createdAt: '2026-12-07T09:00:00.000Z',
    paragraphs: [
      'As metropolitan centres expand, concrete surfaces trap heat and amplify summer temperatures, creating what planners call urban heat islands. In response, several forward-thinking municipalities have begun cultivating dense "pocket forests" on neglected plots between apartment blocks.',
      'Unlike ornamental parks planted with a single species of lawn grass, these compact ecosystems combine native shrubs, climbing vines, and tall canopy trees. Within just a few years, the layered vegetation begins to mitigate extreme heat, absorb heavy rainfall through permeable soil, and restore local biodiversity.',
      'Equally remarkable is the social impact of these green initiatives. Residents who once hurried past barren concrete corners now pause beneath shaded branches, demonstrating that resilient cities depend as much on living infrastructure as on steel and glass.'
    ],
    targetWords: [
      {
        word: 'amplify',
        partOfSpeech: 'fiil',
        phonetic: '/ˈæmplɪfaɪ/',
        contextualTurkish: 'artırmak, etkisini büyütmek',
        storySentence: 'Concrete surfaces trap heat and amplify summer temperatures.',
        otherMeanings: [
          {
            turkish: 'sesi yükseltmek (amfi ile)',
            contextLabel: 'Müzik / ses',
            englishExample: 'Microphones amplify the speaker\'s voice across the hall.',
            turkishTranslation: 'Mikrofonlar konuşmacının sesini salonda yükseltir.'
          },
          {
            turkish: 'ayrıntılandırmak, açıklamak',
            contextLabel: 'Yazı / sunum',
            englishExample: 'Could you amplify your main point with an example?',
            turkishTranslation: 'Ana fikrinizi bir örnekle biraz daha açabilir misiniz?'
          }
        ]
      },
      {
        word: 'canopy',
        partOfSpeech: 'isim',
        phonetic: '/ˈkænəpi/',
        contextualTurkish: 'ağaçların üst yaprak örtüsü / tacı',
        storySentence: 'These compact ecosystems combine native shrubs, climbing vines, and tall canopy trees.',
        otherMeanings: [
          {
            turkish: 'gölgelik, tente',
            contextLabel: 'Mimari / dış mekân',
            englishExample: 'Shoppers stood under the canvas canopy during the rain.',
            turkishTranslation: 'Müşteriler yağmur sırasında bez tentenin altında durdu.'
          },
          {
            turkish: 'kokpit camı (uçak)',
            contextLabel: 'Havacılık',
            englishExample: 'The pilot closed the glass canopy before takeoff.',
            turkishTranslation: 'Pilot kalkıştan önce cam kokpit kapağını kapattı.'
          }
        ]
      },
      {
        word: 'mitigate',
        partOfSpeech: 'fiil',
        phonetic: '/ˈmɪtɪɡeɪt/',
        contextualTurkish: 'hafifletmek, zararını azaltmak',
        storySentence: 'The layered vegetation begins to mitigate extreme heat.',
        otherMeanings: [
          {
            turkish: 'yatıştırmak / yumuşatmak (ceza / risk)',
            contextLabel: 'Hukuk / finans',
            englishExample: 'Diversifying investments helps mitigate financial risk.',
            turkishTranslation: 'Yatırımları çeşitlendirmek finansal riski azaltmaya yardımcı olur.'
          }
        ]
      },
      {
        word: 'barren',
        partOfSpeech: 'sıfat',
        phonetic: '/ˈbærən/',
        contextualTurkish: 'çorak, bitkisiz, boş',
        storySentence: 'Residents who once hurried past barren concrete corners now pause beneath shaded branches.',
        otherMeanings: [
          {
            turkish: 'verimsiz, sonuçsuz (tartışma / dönem)',
            contextLabel: 'Mecazi kullanım',
            englishExample: 'Hours of barren debate produced no practical solution.',
            turkishTranslation: 'Saatlerce süren verimsiz tartışma hiçbir pratik çözüm üretmedi.'
          }
        ]
      },
      {
        word: 'resilient',
        partOfSpeech: 'sıfat',
        phonetic: '/rɪˈzɪliənt/',
        contextualTurkish: 'dayanıklı, krizlere karşı dirençli',
        storySentence: 'Demonstrating that resilient cities depend as much on living infrastructure...',
        otherMeanings: [
          {
            turkish: 'esnek, çabuk toparlanan (kişi)',
            contextLabel: 'Psikoloji',
            englishExample: 'Children are often remarkably resilient after setbacks.',
            turkishTranslation: 'Çocuklar aksiliklerden sonra genellikle şaşırtıcı derecede çabuk toparlanır.'
          }
        ]
      }
    ],
    fillBlanks: [
      {
        id: 'uf-1',
        sentenceBefore: 'Dark asphalt roads trap sunlight and ',
        sentenceAfter: ' heatwaves in crowded districts.',
        answer: 'amplify',
        options: ['amplify', 'mitigate', 'barren', 'resilient'],
        explanationTr: 'Sıcaklık etkisini artırmak ve büyütmek anlamında "amplify" kullanılır.'
      },
      {
        id: 'uf-2',
        sentenceBefore: 'Tall trees form a leafy ',
        sentenceAfter: ' that shades the street below.',
        answer: 'canopy',
        options: ['canopy', 'barren', 'amplify', 'resilient'],
        explanationTr: 'Ağaçların üstte oluşturduğu yaprak tacı "canopy" olarak adlandırılır.'
      },
      {
        id: 'uf-3',
        sentenceBefore: 'Planting dense trees can ',
        sentenceAfter: ' the worst effects of summer heat.',
        answer: 'mitigate',
        options: ['mitigate', 'amplify', 'canopy', 'barren'],
        explanationTr: 'Olumsuz bir etkiyi hafifletmek için "mitigate" fiili kullanılır.'
      },
      {
        id: 'uf-4',
        sentenceBefore: 'Planners transformed ',
        sentenceAfter: ' lots into lively community gardens.',
        answer: 'barren',
        options: ['barren', 'resilient', 'canopy', 'mitigate'],
        explanationTr: 'Boş ve çorak arsalar "barren" sıfatıyla nitelendirilir.'
      },
      {
        id: 'uf-5',
        sentenceBefore: 'Green infrastructure makes modern cities more ',
        sentenceAfter: ' against floods.',
        answer: 'resilient',
        options: ['resilient', 'barren', 'amplify', 'canopy'],
        explanationTr: 'Afetlere ve strese karşı dirençli olma durumu "resilient" ile ifade edilir.'
      }
    ],
    comprehension: [
      {
        id: 'uf-c1',
        type: 'multiple_choice',
        question: 'How do pocket forests differ from traditional lawns?',
        options: [
          'They use only one type of grass',
          'They layer native shrubs, vines, and tall trees',
          'They require steel roofs',
          'They block all rainfall'
        ],
        correctAnswer: 'They layer native shrubs, vines, and tall trees',
        explanationTr: 'Metinde cep ormanlarının çalılar, sarmaşıklar ve uzun ağaçlardan oluşan katmanlı bir ekosistem kurduğu belirtiliyor.'
      }
    ]
  },
  {
    id: 'story-digital-memory-c1',
    title: 'The Paradox of Digital Memory',
    level: 'C1',
    category: 'Teknoloji & Zihin',
    estimatedMinutes: 4,
    source: 'curated',
    createdAt: '2026-12-08T09:00:00.000Z',
    paragraphs: [
      'Never before has humanity possessed such an effortless apparatus for preserving daily experience. Every lecture note, fleeting photograph, and casual conversation can be archived instantaneously in cloud servers that promise permanence. Yet cognitive psychologists observe a subtle irony: the more faithfully our devices record information, the more readily our biological memory surrenders the effort of retention.',
      'Researchers describe this phenomenon as cognitive offloading. When people assume that a fact remains retrievable with a quick search, they curate links rather than internalizing concepts. Over time, this habit breeds intellectual complacency—mistaking instant access to data for genuine comprehension.',
      'Nonetheless, external archives need not erode deep thinking. When individuals deliberately synthesize what they read—annotating ideas in their own words and revisiting them without screens—digital tools shift from passive crutches into catalysts for nuanced reflection.'
    ],
    targetWords: [
      {
        word: 'fleeting',
        partOfSpeech: 'sıfat',
        phonetic: '/ˈfliːtɪŋ/',
        contextualTurkish: 'gelip geçici, çok kısa süren',
        storySentence: 'Every lecture note, fleeting photograph, and casual conversation can be archived.',
        otherMeanings: [
          {
            turkish: 'anlık, üstünkörü (bakış / ziyaret)',
            contextLabel: 'Gözlem / zaman',
            englishExample: 'She cast a fleeting glance at the clock before speaking.',
            turkishTranslation: 'Konuşmadan önce saate şöyle bir anlık göz attı.'
          }
        ]
      },
      {
        word: 'retention',
        partOfSpeech: 'isim',
        phonetic: '/rɪˈtenʃən/',
        contextualTurkish: 'akılda tutma, bellek koruması',
        storySentence: 'Our biological memory surrenders the effort of retention.',
        otherMeanings: [
          {
            turkish: 'elde tutma (çalışan / müşteri)',
            contextLabel: 'İş dünyası / İK',
            englishExample: 'Staff retention improved after flexible hours were introduced.',
            turkishTranslation: 'Esnek saatler getirildikten sonra çalışanı elde tutma oranı arttı.'
          },
          {
            turkish: 'sıvı tutulumu (tıp)',
            contextLabel: 'Sağlık',
            englishExample: 'Excess salt can cause water retention in the body.',
            turkishTranslation: 'Aşırı tuz vücutta su tutulumuna yol açabilir.'
          }
        ]
      },
      {
        word: 'curate',
        partOfSpeech: 'fiil',
        phonetic: '/kjʊəˈreɪt/',
        contextualTurkish: 'seçip düzenlemek, derlemek (dijital içerik)',
        storySentence: 'They curate links rather than internalizing concepts.',
        otherMeanings: [
          {
            turkish: 'müze sergisi düzenlemek',
            contextLabel: 'Sanat / müzecilik',
            englishExample: 'She was invited to curate an exhibition of Ottoman calligraphy.',
            turkishTranslation: 'Bir Osmanlı hat sanatı sergisi düzenlemesi için davet edildi.'
          }
        ]
      },
      {
        word: 'complacency',
        partOfSpeech: 'isim',
        phonetic: '/kəmˈpleɪsənsi/',
        contextualTurkish: 'rehavet, aşırı kendinden eminlik',
        storySentence: 'Over time, this habit breeds intellectual complacency.',
        otherMeanings: [
          {
            turkish: 'kayıtsızlık, tedbiri elden bırakma',
            contextLabel: 'Güvenlik / yönetim',
            englishExample: 'After ten safe years, complacency led to avoidable errors.',
            turkishTranslation: 'On güvenli yılın ardından rehavet, önlenebilir hatalara yol açtı.'
          }
        ]
      },
      {
        word: 'nuanced',
        partOfSpeech: 'sıfat',
        phonetic: '/ˈnjuːɑːnst/',
        contextualTurkish: 'incelikli, çok yönlü, derinlikli',
        storySentence: 'Digital tools shift from passive crutches into catalysts for nuanced reflection.',
        otherMeanings: [
          {
            turkish: 'ton farkları içeren (sanat / performans)',
            contextLabel: 'Müzik / edebiyat',
            englishExample: 'The actor delivered a nuanced portrayal of the conflicted judge.',
            turkishTranslation: 'Oyuncu, ikilemdeki yargıcı ince ayrıntılarla işlenmiş bir yorumla canlandırdı.'
          }
        ]
      }
    ],
    fillBlanks: [
      {
        id: 'dm-1',
        sentenceBefore: 'Smartphones capture even the most ',
        sentenceAfter: ' moments in high resolution.',
        answer: 'fleeting',
        options: ['fleeting', 'nuanced', 'retention', 'curate'],
        explanationTr: 'Çok kısa süren ve gelip geçici anlar için "fleeting" sıfatı kullanılır.'
      },
      {
        id: 'dm-2',
        sentenceBefore: 'Active note-taking significantly strengthens long-term ',
        sentenceAfter: ' of complex ideas.',
        answer: 'retention',
        options: ['retention', 'complacency', 'fleeting', 'curate'],
        explanationTr: 'Bilgiyi zihinde tutma kapasitesi "retention" terimiyle ifade edilir.'
      },
      {
        id: 'dm-3',
        sentenceBefore: 'Many users ',
        sentenceAfter: ' reading lists online without ever finishing the articles.',
        answer: 'curate',
        options: ['curate', 'retention', 'nuanced', 'complacency'],
        explanationTr: 'İçerikleri özenle seçip bir araya getirmek anlamında "curate" kullanılır.'
      },
      {
        id: 'dm-4',
        sentenceBefore: 'Confusing search results with expertise can foster ',
        sentenceAfter: '.',
        answer: 'complacency',
        options: ['complacency', 'fleeting', 'retention', 'nuanced'],
        explanationTr: 'Öğrenme çabasını bıraktıran rehavet duygusu "complacency" sözcüğüdür.'
      },
      {
        id: 'dm-5',
        sentenceBefore: 'Writing summaries by hand encourages more ',
        sentenceAfter: ' analysis.',
        answer: 'nuanced',
        options: ['nuanced', 'curate', 'complacency', 'fleeting'],
        explanationTr: 'Ayrıntılara duyarlı, çok katmanlı düşünce "nuanced" ile anlatılır.'
      }
    ],
    comprehension: [
      {
        id: 'dm-c1',
        type: 'multiple_choice',
        question: 'According to the author, when do digital archives support deep thinking?',
        options: [
          'When users rely solely on instant search',
          'When users synthesize and rephrase ideas actively',
          'When cloud servers store unedited recordings',
          'When biological memory stops working'
        ],
        correctAnswer: 'When users synthesize and rephrase ideas actively',
        explanationTr: 'Son paragrafta, kullanıcılar okuduklarını kendi sözcükleriyle sentezlediğinde dijital araçların düşünmeyi derinleştirdiği vurgulanıyor.'
      }
    ]
  },
  {
    id: 'story-untranslatable-c2',
    title: 'Cartographies of Untranslatable Emotion',
    level: 'C2',
    category: 'Dil & Edebiyat',
    estimatedMinutes: 5,
    source: 'curated',
    createdAt: '2026-12-09T09:00:00.000Z',
    paragraphs: [
      'Every language draws an invisible map across human interiority, illuminating certain emotional contours while leaving others unnamed. Where one tongue relies on a sprawling clause to explain the bittersweet ache of longing for a place one has never visited, another distils that precise sentiment into a single evocative noun. Such lexical asymmetries remind translators that meaning rarely migrates intact across borders.',
      'To encounter an apparently untranslatable word is not to confront an impasse of communication, however; rather, it is an invitation to inhabit a neighbouring sensibility. Through careful juxtaposition of metaphor and context, a skilled writer can coax an unfamiliar feeling into view without flattening its tacit cultural resonance.',
      'Ultimately, studying diverse lexicons reveals that the ineffable is seldom universal silence. More often, it is simply an experience waiting for a fresh vantage point from which its subtle architecture becomes legible.'
    ],
    targetWords: [
      {
        word: 'evocative',
        partOfSpeech: 'sıfat',
        phonetic: '/ɪˈvɒkətɪv/',
        contextualTurkish: 'çağrışım gücü yüksek, duyguları uyandıran',
        storySentence: 'Another distils that precise sentiment into a single evocative noun.',
        otherMeanings: [
          {
            turkish: 'hatırlatıcı, geçmişi canlandıran',
            contextLabel: 'Duyu / anı',
            englishExample: 'The scent of roasted chestnuts is evocative of winter streets.',
            turkishTranslation: 'Közlenmiş kestane kokusu kış sokaklarını anımsatır.'
          }
        ]
      },
      {
        word: 'impasse',
        partOfSpeech: 'isim',
        phonetic: '/ˈæmpɑːs/',
        contextualTurkish: 'çıkmaz, aşılamaz düğüm',
        storySentence: 'To encounter an apparently untranslatable word is not to confront an impasse.',
        otherMeanings: [
          {
            turkish: 'diplomatik tıkanma / çıkmaz sokak',
            contextLabel: 'Siyaset / müzakere',
            englishExample: 'Negotiations reached an impasse after midnight.',
            turkishTranslation: 'Müzakereler gece yarısından sonra çıkmaza girdi.'
          }
        ]
      },
      {
        word: 'juxtaposition',
        partOfSpeech: 'isim',
        phonetic: '/ˌdʒʌkstəpəˈzɪʃən/',
        contextualTurkish: 'yan yana getirme, karşıtlık veya bağ kurma',
        storySentence: 'Through careful juxtaposition of metaphor and context, a skilled writer can coax an unfamiliar feeling.',
        otherMeanings: [
          {
            turkish: 'görsel kontrast / kompozisyon',
            contextLabel: 'Sanat / fotoğraf',
            englishExample: 'The juxtaposition of ancient stone and modern glass defines the square.',
            turkishTranslation: 'Antik taş ile modern camın yan yana gelişi meydanı tanımlar.'
          }
        ]
      },
      {
        word: 'tacit',
        partOfSpeech: 'sıfat',
        phonetic: '/ˈtæsɪt/',
        contextualTurkish: 'örtük, dile getirilmeden anlaşılan',
        storySentence: 'Without flattening its tacit cultural resonance.',
        otherMeanings: [
          {
            turkish: 'zımni, sözsüz (onay / anlaşma)',
            contextLabel: 'Hukuk / iş',
            englishExample: 'Her silence was taken as tacit approval of the proposal.',
            turkishTranslation: 'Sessizliği teklife zımni bir onay olarak yorumlandı.'
          }
        ]
      },
      {
        word: 'ineffable',
        partOfSpeech: 'sıfat',
        phonetic: '/ɪnˈefəbl/',
        contextualTurkish: 'sözcüklere sığmayan, tarifi imkânsız',
        storySentence: 'Studying diverse lexicons reveals that the ineffable is seldom universal silence.',
        otherMeanings: [
          {
            turkish: 'kutsal olduğu için telaffuz edilemeyen',
            contextLabel: 'Felsefe / teoloji',
            englishExample: 'Ancient texts often spoke of the ineffable mystery of creation.',
            turkishTranslation: 'Kadim metinler sık sık yaradılışın dile sığmaz gizeminden söz ederdi.'
          }
        ]
      }
    ],
    fillBlanks: [
      {
        id: 'ue-1',
        sentenceBefore: 'Poetry relies on ',
        sentenceAfter: ' imagery that stirs vivid memories.',
        answer: 'evocative',
        options: ['evocative', 'tacit', 'ineffable', 'impasse'],
        explanationTr: 'Güçlü çağrışımlar uyandıran anlatım için "evocative" kullanılır.'
      },
      {
        id: 'ue-2',
        sentenceBefore: 'Cultural differences need not lead translators into an ',
        sentenceAfter: '.',
        answer: 'impasse',
        options: ['impasse', 'juxtaposition', 'evocative', 'tacit'],
        explanationTr: 'Çözümsüz tıkanma veya çıkmaz "impasse" kelimesiyle verilir.'
      },
      {
        id: 'ue-3',
        sentenceBefore: 'The ',
        sentenceAfter: ' of humour and grief heightened the novel\'s impact.',
        answer: 'juxtaposition',
        options: ['juxtaposition', 'impasse', 'ineffable', 'evocative'],
        explanationTr: 'İki farklı öğeyi anlam yaratmak için yan yana koyma "juxtaposition"dır.'
      },
      {
        id: 'ue-4',
        sentenceBefore: 'Friends often share a ',
        sentenceAfter: ' understanding that needs no explanation.',
        answer: 'tacit',
        options: ['tacit', 'evocative', 'impasse', 'juxtaposition'],
        explanationTr: 'Açıkça söylenmeden hissedilen/anlaşılan bağ "tacit" sıfatıyla anlatılır.'
      },
      {
        id: 'ue-5',
        sentenceBefore: 'Music sometimes expresses the ',
        sentenceAfter: ' where ordinary prose falls short.',
        answer: 'ineffable',
        options: ['ineffable', 'tacit', 'juxtaposition', 'impasse'],
        explanationTr: 'Kelimelerle ifade edilemeyen durum "ineffable" sözcüğüyle karşılanır.'
      }
    ],
    comprehension: [
      {
        id: 'ue-c1',
        type: 'true_false',
        question: 'The author argues that untranslatable words make cross-cultural communication impossible.',
        options: ['Doğru (T)', 'Yanlış (F)', 'Bilgi Yok (NI)'],
        correctAnswer: 'Yanlış (F)',
        explanationTr: 'Yazar, çevrilemeyen kelimelerin bir iletişim çıkmazı değil, başka bir duyarlılığı tanımak için davet olduğunu savunur.'
      }
    ]
  }
];

