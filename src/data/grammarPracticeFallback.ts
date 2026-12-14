import {
  GrammarPracticeBlank,
  GrammarPracticeQA,
  GrammarPracticeSet,
  GrammarTopic,
} from '../types.ts';
import { GRAMMAR_TOPICS } from './grammarCurriculum.ts';

export const CURATED_PRACTICE_BY_TOPIC: Record<
  string,
  { fillBlanks: Omit<GrammarPracticeBlank, 'id'>[]; qaItems: Omit<GrammarPracticeQA, 'id'>[] }
> = {
  'present-simple': {
    fillBlanks: [
      {
        sentenceBefore: 'She ',
        sentenceAfter: ' tennis every weekend in the garden.',
        answer: 'plays',
        options: ['play', 'plays', 'playing', 'is play'],
        hintTr: 'He/She/It öznelerinde geniş zamanda fiile -s eklenir.',
        explanationTr: 'Özne "She" olduğu için olumlu geniş zaman cümlesinde fiil "plays" olur.',
      },
      {
        sentenceBefore: 'They ',
        sentenceAfter: ' like tea in the morning.',
        answer: "don't",
        options: ["don't", "doesn't", "aren't", 'not'],
        hintTr: 'They öznesiyle geniş zaman olumsuzu.',
        explanationTr: 'I/You/We/They öznelerinde geniş zaman olumsuzunda "don\'t" kullanılır.',
      },
      {
        sentenceBefore: '',
        sentenceAfter: ' your brother speak English at work?',
        answer: 'Does',
        options: ['Do', 'Does', 'Is', 'Are'],
        hintTr: 'Tekil üçüncü şahıs (your brother = he) soru yardımcı fiili.',
        explanationTr: 'He/She/It öznelerinde soru "Does" ile başlar ve ana fiil yalın (speak) kalır.',
      },
      {
        sentenceBefore: 'I usually ',
        sentenceAfter: ' coffee before leaving home.',
        answer: 'drink',
        options: ['drink', 'drinks', 'am drinking', 'drank'],
        hintTr: 'Alışkanlık bildiren "usually" zarfıyla I öznesi.',
        explanationTr: 'Rutin ve alışkanlıklarda I öznesi ile yalın fiil (V1: drink) kullanılır.',
      },
    ],
    qaItems: [
      {
        question: 'Does she play tennis every weekend?',
        promptTr: 'Bu soruya olumlu ve gramer açısından doğru kısa/tam yanıtı seçin.',
        options: [
          'Yes, she plays tennis every weekend.',
          'Yes, she play tennis every weekend.',
          'Yes, she is playing tennis every weekend.',
        ],
        correctAnswer: 'Yes, she plays tennis every weekend.',
        explanationTr: 'Geniş zamanda sorulan soruya yine geniş zamanda ve "she" için "-s" takısıyla yanıt verilir.',
      },
      {
        question: '"Onlar çayı sevmezler." cümlesinin doğru İngilizcesi hangisidir?',
        promptTr: 'Yardımcı fiil uyumuna dikkat edin.',
        options: ["They doesn't like tea.", "They don't like tea.", 'They not like tea.'],
        correctAnswer: "They don't like tea.",
        explanationTr: '"They" öznesi çoğul olduğu için olumsuzda "don\'t" kullanılır.',
      },
      {
        question: 'Hangi cümle kelime dizilimi (Subject + Verb + Object + Place + Time) kuralına uyar?',
        promptTr: 'Yer (Place) ve Zaman (Time) sırasını kontrol edin.',
        options: [
          'I play every weekend in the garden tennis.',
          'I play tennis in the garden every weekend.',
          'Play I tennis in the garden every weekend.',
        ],
        correctAnswer: 'I play tennis in the garden every weekend.',
        explanationTr: 'İngilizcede standart dizilim Özne + Fiil + Nesne + Yer + Zaman şeklindedir.',
      },
    ],
  },
  'present-continuous': {
    fillBlanks: [
      {
        sentenceBefore: 'I ',
        sentenceAfter: ' English in the library now.',
        answer: 'am studying',
        options: ['study', 'am studying', 'is studying', 'studying'],
        hintTr: '"now" (şu anda) ile I öznesi.',
        explanationTr: 'Şu anda süren eylemde I → am + V-ing (am studying) kullanılır.',
      },
      {
        sentenceBefore: 'Look! She ',
        sentenceAfter: ' a movie on TV right now.',
        answer: 'is watching',
        options: ['watches', 'is watching', 'are watching', 'watching'],
        hintTr: 'She öznesiyle şimdiki zaman.',
        explanationTr: 'He/She/It öznelerinde şimdiki zaman için "is + V-ing" kullanılır.',
      },
      {
        sentenceBefore: 'They ',
        sentenceAfter: ' sleeping at the moment.',
        answer: "aren't",
        options: ["isn't", "aren't", "don't", 'not'],
        hintTr: 'They öznesiyle olumsuz şimdiki zaman.',
        explanationTr: 'They → are not (aren\'t) + V-ing.',
      },
      {
        sentenceBefore: '',
        sentenceAfter: ' you listening to me right now?',
        answer: 'Are',
        options: ['Do', 'Is', 'Are', 'Am'],
        hintTr: 'You öznesi ile şimdiki zaman sorusu.',
        explanationTr: 'You öznesinde şimdiki zaman sorusu "Are" yardımcı fiiliyle başlar.',
      },
    ],
    qaItems: [
      {
        question: 'What are they doing in the library now?',
        promptTr: 'Soruya aynı zamanda doğru yanıtı seçin.',
        options: [
          'They are studying English now.',
          'They study English now.',
          'They studying English now.',
        ],
        correctAnswer: 'They are studying English now.',
        explanationTr: 'Present Continuous ile sorulan soruya "are + V-ing" ile cevap verilir.',
      },
      {
        question: '"O şu anda uyumuyor." cümlesi nasıl kurulur?',
        promptTr: 'Yardımcı fiil ve -ing ekini kontrol edin.',
        options: ["He doesn't sleeping.", "He isn't sleeping.", 'He not sleeping.'],
        correctAnswer: "He isn't sleeping.",
        explanationTr: 'Şimdiki zaman olumsuzunda don\'t değil am/is/are + not kullanılır.',
      },
      {
        question: 'Hangi cümle şu an gerçekleşen bir eylemi anlatır?',
        promptTr: 'Doğru zaman yapısını seçin.',
        options: [
          'I am eating breakfast right now.',
          'I eat breakfast right now.',
          'I will eat breakfast right now.',
        ],
        correctAnswer: 'I am eating breakfast right now.',
        explanationTr: '"Right now" (tam şu anda) ifadesi Present Continuous gerektirir.',
      },
    ],
  },
  'past-simple': {
    fillBlanks: [
      {
        sentenceBefore: 'We ',
        sentenceAfter: ' the museum in Turkey yesterday.',
        answer: 'visited',
        options: ['visit', 'visited', 'visiting', 'will visit'],
        hintTr: '"yesterday" geçmiş zaman belirtir (visit düzenli fiil).',
        explanationTr: 'Düzenli fiil olan "visit" geçmiş zamanda -ed alarak "visited" olur.',
      },
      {
        sentenceBefore: "He didn't ",
        sentenceAfter: ' to school last Monday.',
        answer: 'go',
        options: ['went', 'go', 'goes', 'going'],
        hintTr: "didn't yardımcı fiilinden sonra fiilin hali.",
        explanationTr: "didn't kullanıldığında ana fiil daima 1. haline (V1: go) döner.",
      },
      {
        sentenceBefore: '',
        sentenceAfter: ' you call your friend yesterday evening?',
        answer: 'Did',
        options: ['Do', 'Does', 'Did', 'Were'],
        hintTr: 'Geçmiş zamanda eylem fiiliyle soru kurma.',
        explanationTr: 'Past Simple sorularında tüm özneler için başa "Did" gelir.',
      },
      {
        sentenceBefore: 'She ',
        sentenceAfter: ' a delicious sandwich an hour ago.',
        answer: 'ate',
        options: ['eat', 'eats', 'ate', 'eaten'],
        hintTr: 'eat düzensiz fiilinin 2. hali (V2).',
        explanationTr: '"an hour ago" geçmiş zaman ifade eder ve eat fiilinin V2 hali "ate"dir.',
      },
    ],
    qaItems: [
      {
        question: 'Did you visit the museum yesterday?',
        promptTr: 'Bu soruya olumlu geçmiş zaman yanıtı hangisidir?',
        options: [
          'Yes, we visited the museum yesterday.',
          'Yes, we visit the museum yesterday.',
          'Yes, we did visited the museum yesterday.',
        ],
        correctAnswer: 'Yes, we visited the museum yesterday.',
        explanationTr: 'Olumlu düz cümlede "did" kullanılmaz, doğrudan fiilin V2 hali (visited) yazılır.',
      },
      {
        question: '"O okula gitmedi." cümlesinin doğru hali hangisidir?',
        promptTr: 'Olumsuz Past Simple kuralını uygulayın.',
        options: ["He didn't went to school.", "He didn't go to school.", "He wasn't go to school."],
        correctAnswer: "He didn't go to school.",
        explanationTr: "didn't sonrası fiil yalın (go) kalır.",
      },
      {
        question: 'Hangi fiil Past Simple dönüşümünde düzensizdir?',
        promptTr: 'V2 biçimini inceleyin.',
        options: ['play → played', 'visit → visited', 'go → went'],
        correctAnswer: 'go → went',
        explanationTr: 'play ve visit -ed alırken go tamamen değişerek "went" olur.',
      },
    ],
  },
  'future-simple': {
    fillBlanks: [
      {
        sentenceBefore: 'I ',
        sentenceAfter: ' call you tomorrow morning.',
        answer: 'will',
        options: ['am', 'will', 'did', 'do'],
        hintTr: 'Söz verme ve gelecek zaman yardımcı fiili.',
        explanationTr: 'Gelecek zamanda anlık karar ve sözler için "will + V1" kullanılır.',
      },
      {
        sentenceBefore: 'She ',
        sentenceAfter: ' come to the meeting today.',
        answer: "won't",
        options: ["won't", "isn't", "didn't", "doesn't"],
        hintTr: '"will not" kısaltılmış olumsuz biçimi.',
        explanationTr: 'Gelecek zaman olumsuzunda "will not" veya "won\'t" kullanılır.',
      },
      {
        sentenceBefore: 'Will they ',
        sentenceAfter: ' to Izmir soon?',
        answer: 'travel',
        options: ['travels', 'traveled', 'travel', 'traveling'],
        hintTr: 'Will sonrasında gelen fiilin hali.',
        explanationTr: 'Will yardımcı fiilinden sonra ana fiil her zaman yalın (V1: travel) kalır.',
      },
      {
        sentenceBefore: 'I think it will ',
        sentenceAfter: ' later this afternoon.',
        answer: 'rain',
        options: ['rains', 'raining', 'rained', 'rain'],
        hintTr: 'Tahmin cümlesinde will + V1.',
        explanationTr: 'will sonrası fiil ek almaz (rain).',
      },
    ],
    qaItems: [
      {
        question: 'Will they travel soon?',
        promptTr: 'Bu soruya uygun olumsuz yanıt hangisidir?',
        options: [
          "No, they won't travel soon.",
          "No, they don't will travel soon.",
          'No, they not travel soon.',
        ],
        correctAnswer: "No, they won't travel soon.",
        explanationTr: 'will ile sorulan soruya olumsuzda "won\'t + V1" ile yanıt verilir.',
      },
      {
        question: '"Seni yarın arayacağım." cümlesinin doğru İngilizcesi hangisidir?',
        promptTr: 'Gelecek zaman yapısını seçin.',
        options: ['I calling you tomorrow.', 'I will call you tomorrow.', 'I called you tomorrow.'],
        correctAnswer: 'I will call you tomorrow.',
        explanationTr: 'Yarın (tomorrow) için söz verirken "I will call you tomorrow." kullanılır.',
      },
      {
        question: 'Future Simple (will) hakkında hangi bilgi doğrudur?',
        promptTr: 'Özne-fiil uyumunu düşünün.',
        options: [
          'He/She/It öznelerinde "wills" olur.',
          'Tüm öznelerde "will + V1" olarak aynı kalır.',
          'Soruda "Do you will" şeklinde başlar.',
        ],
        correctAnswer: 'Tüm öznelerde "will + V1" olarak aynı kalır.',
        explanationTr: 'will bir modal yardımcı fiildir; I, you, he, she, they fark etmeksizin değişmez.',
      },
    ],
  },
};

export function buildTopicPracticeFallback(topic: GrammarTopic): {
  fillBlanks: GrammarPracticeBlank[];
  qaItems: GrammarPracticeQA[];
} {
  const curated = CURATED_PRACTICE_BY_TOPIC[topic.id];
  if (curated) {
    return {
      fillBlanks: curated.fillBlanks.map((fb, idx) => ({
        ...fb,
        id: `${topic.id}-fb-${idx + 1}`,
      })),
      qaItems: curated.qaItems.map((qa, idx) => ({
        ...qa,
        id: `${topic.id}-qa-${idx + 1}`,
      })),
    };
  }

  const row = topic.pronounTable[0];
  const fillBlanks: GrammarPracticeBlank[] = topic.defaultExamples.slice(0, 4).map((ex, idx) => {
    const tokens = ex.english.split(' ');
    const targetIdx = Math.min(Math.max(1, Math.floor(tokens.length / 3)), tokens.length - 1);
    const rawTarget = tokens[targetIdx].replace(/[.,!?]/g, '');
    const before = tokens.slice(0, targetIdx).join(' ') + (targetIdx > 0 ? ' ' : '');
    const after = (targetIdx < tokens.length - 1 ? ' ' : '') + tokens.slice(targetIdx + 1).join(' ');
    const distractors = ['is', 'were', 'has', 'had', 'will', 'did', 'not', 'would']
      .filter((d) => d.toLowerCase() !== rawTarget.toLowerCase())
      .slice(0, 3);
    const options = Array.from(new Set([rawTarget, ...distractors])).slice(0, 4);

    return {
      id: `${topic.id}-fb-${idx + 1}`,
      sentenceBefore: before,
      sentenceAfter: after,
      answer: rawTarget,
      options,
      hintTr: `${topic.title} (${topic.level}) yapısına uygun sözcüğü seçin.`,
      explanationTr: `${ex.turkish} — ${ex.grammarNote}`,
    };
  });

  const qaItems: GrammarPracticeQA[] = [
    {
      id: `${topic.id}-qa-1`,
      question: row ? row.questionEn : `Which sentence correctly uses ${topic.title}?`,
      promptTr: `${topic.turkishTitle} yapısına uygun doğru cümleyi seçin.`,
      options: row
        ? [row.positiveEn, row.negativeEn.replace(/\bnot\b/i, 'never not'), row.questionEn.replace('?', '.')]
        : topic.defaultExamples.slice(0, 3).map((e) => e.english),
      correctAnswer: row ? row.positiveEn : topic.defaultExamples[0].english,
      explanationTr: row ? row.positiveTr : topic.defaultExamples[0].grammarNote,
    },
    {
      id: `${topic.id}-qa-2`,
      question: `"${row ? row.negativeTr : topic.defaultExamples[0].turkish}" ifadesinin doğru formu hangisidir?`,
      promptTr: `${topic.level} seviyesindeki ${topic.title} kalıbını kontrol edin.`,
      options: row
        ? [row.negativeEn, row.positiveEn, row.questionEn]
        : [
            topic.defaultExamples[0].english,
            topic.defaultExamples[1]?.english || topic.formulaText,
          ],
      correctAnswer: row ? row.negativeEn : topic.defaultExamples[0].english,
      explanationTr: topic.commonMistakeTr,
    },
    {
      id: `${topic.id}-qa-3`,
      question: `${topic.title} konusunda temel yapı formülü hangisidir?`,
      promptTr: 'Yardımcı fiil ve ana fiil uyumunu hatırlayın.',
      options: [
        topic.formulaText,
        'Subject + V-ing (yardımcı fiilsiz)',
        'Verb + Subject + Always',
      ],
      correctAnswer: topic.formulaText,
      explanationTr: topic.summaryTr,
    },
  ];

  return { fillBlanks, qaItems };
}

export function getFallbackGrammarPracticeSet(topicId: string, note?: string): GrammarPracticeSet {
  const topic = GRAMMAR_TOPICS.find((t) => t.id === topicId) || GRAMMAR_TOPICS[0];
  const fb = buildTopicPracticeFallback(topic);
  return {
    topicId: topic.id,
    fillBlanks: fb.fillBlanks,
    qaItems: fb.qaItems,
    usedFallback: true,
    note: note || 'Konuya özel hazır alıştırma seti sunuldu.',
  };
}
