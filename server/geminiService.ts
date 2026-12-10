import { GoogleGenAI, Type } from '@google/genai';
import crypto from 'crypto';
import {
  CEFRLevel,
  GrammarExampleSentence,
  GrammarFocusType,
  GrammarPolarity,
  GrammarPracticeBlank,
  GrammarPracticeQA,
  GrammarPracticeSet,
  GrammarTopic,
  Story,
  WordLookupResult,
  WordMeaningEntry,
} from '../src/types.ts';
import { SEED_STORIES } from '../src/data/seedStories.ts';
import { FALLBACK_DICTIONARY } from '../src/data/fallbackDictionary.ts';
import { GRAMMAR_TOPICS } from '../src/data/grammarCurriculum.ts';

const PRIMARY_MODEL = 'gemini-4-hydrogen';
const FALLBACK_MODEL = 'gemini-3.5-flash-lite';

const LEVEL_GUIDANCE: Record<
  CEFRLevel,
  { wordCount: string; grammar: string; style: string }
> = {
  A1: {
    wordCount: '120 to 160 words',
    grammar: 'Present Simple, Past Simple, can/cannot, basic prepositions, simple sentences',
    style: 'Simple, concrete everyday scenes inspired by beginner graded readers',
  },
  A2: {
    wordCount: '150 to 210 words',
    grammar: 'Present/Past Simple, Present Continuous, simple modals, because/so/when/which clauses',
    style: 'Short, clear biographical, travel, or everyday cultural passages',
  },
  B1: {
    wordCount: '190 to 250 words',
    grammar: 'Present Perfect, Past Continuous, First/Second Conditionals, relative clauses, passive basics',
    style: 'Engaging narrative or lifestyle articles with practical intermediate vocabulary',
  },
  B2: {
    wordCount: '230 to 300 words',
    grammar: 'Complex clauses, passive voice, reported speech, mixed modals, discourse markers',
    style: 'Well-structured feature articles with abstract ideas and nuanced polysemous words',
  },
  C1: {
    wordCount: '260 to 340 words',
    grammar: 'Participle clauses, inversion, cleft sentences, nuanced cohesive devices',
    style: 'Editorial or analytical essays featuring rich, precise, multi-meaning vocabulary',
  },
  C2: {
    wordCount: '280 to 380 words',
    grammar: 'Sophisticated syntactic variety, subtle register shifts, idiomatic and literary structures',
    style: 'Literary or scholarly prose using subtle, evocative, and polysemous lexicon',
  },
};

function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY' || apiKey.trim().length < 10) {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

async function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function callWithRetryAndFallback<T>(
  executor: (model: string) => Promise<T>
): Promise<{ result: T; modelUsed: string }> {
  const models = [PRIMARY_MODEL, FALLBACK_MODEL];
  let lastError: unknown;

  for (const model of models) {
    for (let attempt = 0; attempt < 2; attempt++) {
      try {
        const result = await executor(model);
        return { result, modelUsed: model };
      } catch (err) {
        lastError = err;
        const msg = err instanceof Error ? err.message : String(err);
        const isTransient =
          msg.includes('429') ||
          msg.includes('RESOURCE_EXHAUSTED') ||
          msg.includes('503') ||
          msg.includes('timeout') ||
          msg.includes('network');
        if (!isTransient) {
          break;
        }
        await sleep(350 * (attempt + 1));
      }
    }
  }
  throw lastError;
}

const storyResponseSchema = {
  type: Type.OBJECT,
  properties: {
    title: { type: Type.STRING, description: 'Short engaging English title (2-6 words).' },
    category: {
      type: Type.STRING,
      description: 'Short Turkish category label such as Günlük Yaşam, Biyografi, Ünlü Yerler, Doğa, Kültür, Bilim, Toplum.',
    },
    estimatedMinutes: { type: Type.INTEGER },
    paragraphs: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
      description: '2 to 4 well-crafted English paragraphs matching the requested CEFR level.',
    },
    targetWords: {
      type: Type.ARRAY,
      description: '8 to 10 key CEFR-appropriate words that appear verbatim in the paragraphs.',
      items: {
        type: Type.OBJECT,
        properties: {
          word: { type: Type.STRING },
          partOfSpeech: { type: Type.STRING, description: 'Turkish grammar label: isim, fiil, sıfat, zarf, edat.' },
          phonetic: { type: Type.STRING },
          contextualTurkish: { type: Type.STRING, description: 'Exact Turkish meaning in this story sentence.' },
          storySentence: { type: Type.STRING, description: 'The exact sentence from the story containing this word.' },
          otherMeanings: {
            type: Type.ARRAY,
            description: '2 to 3 other common Turkish meanings of this word in different contexts.',
            items: {
              type: Type.OBJECT,
              properties: {
                turkish: { type: Type.STRING },
                contextLabel: { type: Type.STRING },
                englishExample: { type: Type.STRING },
                turkishTranslation: { type: Type.STRING },
              },
              required: ['turkish', 'contextLabel', 'englishExample', 'turkishTranslation'],
            },
          },
        },
        required: ['word', 'partOfSpeech', 'contextualTurkish', 'storySentence', 'otherMeanings'],
      },
    },
    fillBlanks: {
      type: Type.ARRAY,
      description: '5 to 6 fill-in-the-blank exercises testing the targetWords in level-appropriate sentences.',
      items: {
        type: Type.OBJECT,
        properties: {
          sentenceBefore: { type: Type.STRING },
          sentenceAfter: { type: Type.STRING },
          answer: { type: Type.STRING, description: 'Exact single word answer from targetWords.' },
          options: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
            description: '4 single-word options including the answer and 3 distractors from targetWords.',
          },
          explanationTr: { type: Type.STRING, description: 'Short Turkish explanation why this answer fits.' },
        },
        required: ['sentenceBefore', 'sentenceAfter', 'answer', 'options', 'explanationTr'],
      },
    },
    comprehension: {
      type: Type.ARRAY,
      description: '2 reading comprehension questions (multiple_choice or true_false).',
      items: {
        type: Type.OBJECT,
        properties: {
          type: { type: Type.STRING, description: 'Either true_false or multiple_choice.' },
          question: { type: Type.STRING },
          options: { type: Type.ARRAY, items: { type: Type.STRING } },
          correctAnswer: { type: Type.STRING },
          explanationTr: { type: Type.STRING },
        },
        required: ['type', 'question', 'options', 'correctAnswer', 'explanationTr'],
      },
    },
  },
  required: ['title', 'category', 'estimatedMinutes', 'paragraphs', 'targetWords', 'fillBlanks', 'comprehension'],
};

const wordLookupSchema = {
  type: Type.OBJECT,
  properties: {
    partOfSpeech: { type: Type.STRING, description: 'Turkish grammar label: isim, fiil, sıfat, zarf, edat, bağlaç.' },
    phonetic: { type: Type.STRING },
    contextualTurkish: { type: Type.STRING, description: 'Best Turkish meaning strictly in the given sentence context.' },
    otherMeanings: {
      type: Type.ARRAY,
      description: '2 to 3 distinct other Turkish meanings used in different sentences/contexts.',
      items: {
        type: Type.OBJECT,
        properties: {
          turkish: { type: Type.STRING },
          contextLabel: { type: Type.STRING },
          englishExample: { type: Type.STRING },
          turkishTranslation: { type: Type.STRING },
        },
        required: ['turkish', 'contextLabel', 'englishExample', 'turkishTranslation'],
      },
    },
  },
  required: ['partOfSpeech', 'contextualTurkish', 'otherMeanings'],
};

function validateGeneratedStory(raw: unknown): raw is Omit<Story, 'id' | 'level' | 'source' | 'createdAt'> {
  if (!raw || typeof raw !== 'object') return false;
  const obj = raw as Record<string, unknown>;
  if (typeof obj.title !== 'string' || !obj.title.trim()) return false;
  if (!Array.isArray(obj.paragraphs) || obj.paragraphs.length < 2) return false;
  if (!Array.isArray(obj.targetWords) || obj.targetWords.length < 5) return false;
  if (!Array.isArray(obj.fillBlanks) || obj.fillBlanks.length < 4) return false;
  return true;
}

export async function generateStoryForLevel(
  level: CEFRLevel,
  topic: string
): Promise<{ story: Story; usedFallback: boolean; note?: string }> {
  const ai = getGeminiClient();
  const cleanTopic = topic.trim().slice(0, 80) || 'Everyday life and culture';
  const guide = LEVEL_GUIDANCE[level];

  if (!ai) {
    const fallback = pickFallbackStory(level);
    return {
      story: fallback,
      usedFallback: true,
      note: `GEMINI_API_KEY tanımlı olmadığı için ${level} seviyesinde örnek okuma metni sunuldu.`,
    };
  }

  try {
    const prompt = `
You are an expert ESL curriculum author creating a reading passage tailored strictly to CEFR ${level}:
- CEFR Level: ${level}
- Topic: "${cleanTopic}"
- Length: 2 to 4 well-structured paragraphs (${guide.wordCount}).
- Grammar & Structure: ${guide.grammar}.
- Style: ${guide.style}.
- Target Words: Choose 8 to 10 useful ${level} English words that appear verbatim (exact spelling) in the paragraphs. Prefer words that have multiple meanings in English so Turkish learners benefit from multi-meaning contextual explanations.
- For every target word, provide:
  1) contextualTurkish: the exact Turkish meaning in the story sentence,
  2) otherMeanings: 2 to 3 other distinct Turkish meanings in different contexts with ${level}-appropriate English example sentences and natural Turkish translations.
- Fill-in-the-blank exercises: Create 5 to 6 sentences where one key word from targetWords is removed (sentenceBefore + ___ + sentenceAfter). Provide 4 single-word options (the exact answer + 3 distractors from targetWords) and a clear Turkish explanation.
- Comprehension: Create 2 reading comprehension questions (either true_false with options ["Doğru (T)", "Yanlış (F)", "Bilgi Yok (NI)"] or multiple_choice with 4 options).
Return strict JSON matching the schema.
`;

    const { result } = await callWithRetryAndFallback(async (model) => {
      const response = await ai.models.generateContent({
        model,
        contents: prompt,
        config: {
          responseMimeType: 'application/json',
          responseSchema: storyResponseSchema,
          systemInstruction:
            `Write engaging, authentic CEFR ${level} English reading passages and accurate, natural Turkish explanations. Always ensure every fill-in-the-blank answer appears verbatim in its options array.`,
        },
      });
      return JSON.parse((response.text ?? '{}').trim());
    });

    if (!validateGeneratedStory(result)) {
      throw new Error('Invalid AI story payload structure');
    }

    const storyId = `story-ai-${crypto.randomBytes(5).toString('hex')}`;
    const normalizedBlanks = result.fillBlanks.map((fb, idx) => {
      const answer = String(fb.answer).trim();
      const opts = Array.isArray(fb.options) ? fb.options.map((o) => String(o).trim()) : [];
      if (!opts.some((o) => o.toLowerCase() === answer.toLowerCase())) {
        opts.unshift(answer);
      }
      return {
        id: `${storyId}-fb-${idx + 1}`,
        sentenceBefore: String(fb.sentenceBefore ?? ''),
        sentenceAfter: String(fb.sentenceAfter ?? ''),
        answer,
        options: Array.from(new Set(opts)).slice(0, 4),
        explanationTr: String(fb.explanationTr ?? ''),
      };
    });

    const normalizedComp = (Array.isArray(result.comprehension) ? result.comprehension : []).map((cq, idx) => ({
      id: `${storyId}-cq-${idx + 1}`,
      type: cq.type === 'true_false' ? ('true_false' as const) : ('multiple_choice' as const),
      question: String(cq.question ?? ''),
      options: Array.isArray(cq.options) ? cq.options.map(String) : ['Doğru (T)', 'Yanlış (F)', 'Bilgi Yok (NI)'],
      correctAnswer: String(cq.correctAnswer ?? ''),
      explanationTr: String(cq.explanationTr ?? ''),
    }));

    const story: Story = {
      id: storyId,
      title: String(result.title).trim(),
      level,
      category: String(result.category || 'Genel Okuma').trim(),
      estimatedMinutes: Number(result.estimatedMinutes) || 3,
      paragraphs: result.paragraphs.map(String),
      targetWords: result.targetWords.map((tw) => ({
        word: String(tw.word).trim(),
        partOfSpeech: String(tw.partOfSpeech || 'kelime').trim(),
        phonetic: tw.phonetic ? String(tw.phonetic).trim() : undefined,
        contextualTurkish: String(tw.contextualTurkish).trim(),
        storySentence: String(tw.storySentence || '').trim(),
        otherMeanings: Array.isArray(tw.otherMeanings)
          ? tw.otherMeanings.slice(0, 3).map((m: WordMeaningEntry) => ({
              turkish: String(m.turkish).trim(),
              contextLabel: String(m.contextLabel || 'Diğer kullanım').trim(),
              englishExample: String(m.englishExample).trim(),
              turkishTranslation: String(m.turkishTranslation).trim(),
            }))
          : [],
      })),
      fillBlanks: normalizedBlanks,
      comprehension: normalizedComp,
      source: 'gemini',
      createdAt: new Date().toISOString(),
    };

    return { story, usedFallback: false };
  } catch (err) {
    console.warn('Gemini story generation fallback triggered:', err instanceof Error ? err.message : err);
    const fallback = pickFallbackStory(level);
    return {
      story: fallback,
      usedFallback: true,
      note: `Ücretsiz AI kotası veya bağlantı gecikmesi nedeniyle önbellekteki ${level} seviyesine yakın hikâye sunuldu.`,
    };
  }
}

function pickFallbackStory(level: CEFRLevel): Story {
  const matching = SEED_STORIES.filter((s) => s.level === level);
  const pool = matching.length > 0 ? matching : SEED_STORIES;
  const chosen = pool[Math.floor(Math.random() * pool.length)];
  return {
    ...chosen,
    source: 'cached',
  };
}

export async function lookupWordWithAI(
  word: string,
  sentence: string,
  storyTitle: string,
  level: CEFRLevel
): Promise<WordLookupResult> {
  const cleanWord = word.replace(/[^a-zA-Z'-]/g, '').toLowerCase();
  const ai = getGeminiClient();

  if (ai && cleanWord.length > 0) {
    try {
      const prompt = `
Analyze the English word "${cleanWord}" for a Turkish ${level} English learner.
Current sentence in story "${storyTitle}":
"${sentence}"

Provide:
1. partOfSpeech in Turkish (isim, fiil, sıfat, zarf, edat, etc.)
2. phonetic IPA if helpful
3. contextualTurkish: the exact Turkish meaning of "${cleanWord}" in the sentence above.
4. otherMeanings: 2 to 3 OTHER Turkish meanings of "${cleanWord}" when used in different contexts/sentences, each with a concise contextLabel (in Turkish), a clear ${level}-level English example sentence, and its Turkish translation.
`;
      const { result } = await callWithRetryAndFallback(async (model) => {
        const response = await ai.models.generateContent({
          model,
          contents: prompt,
          config: {
            responseMimeType: 'application/json',
            responseSchema: wordLookupSchema,
            systemInstruction:
              `You are a bilingual English-Turkish dictionary expert for CEFR ${level} learners. Always give clear, accurate Turkish meanings.`,
          },
        });
        return JSON.parse((response.text ?? '{}').trim());
      });

      if (result && typeof result.contextualTurkish === 'string') {
        return {
          word: cleanWord,
          partOfSpeech: String(result.partOfSpeech || 'kelime'),
          phonetic: result.phonetic ? String(result.phonetic) : undefined,
          contextualTurkish: String(result.contextualTurkish),
          storySentence: sentence,
          otherMeanings: Array.isArray(result.otherMeanings)
            ? result.otherMeanings.slice(0, 3).map((m: WordMeaningEntry) => ({
                turkish: String(m.turkish),
                contextLabel: String(m.contextLabel || 'Farklı bağlam'),
                englishExample: String(m.englishExample),
                turkishTranslation: String(m.turkishTranslation),
              }))
            : [],
          source: 'gemini',
        };
      }
    } catch (err) {
      console.warn('Gemini word lookup fallback triggered:', err instanceof Error ? err.message : err);
    }
  }

  const dictHit = FALLBACK_DICTIONARY[cleanWord];
  if (dictHit) {
    return {
      word: cleanWord,
      partOfSpeech: dictHit.partOfSpeech,
      phonetic: dictHit.phonetic,
      contextualTurkish: dictHit.contextualTurkish,
      storySentence: sentence,
      otherMeanings: dictHit.otherMeanings,
      source: 'fallback',
    };
  }

  for (const s of SEED_STORIES) {
    const match = s.targetWords.find((tw) => tw.word.toLowerCase() === cleanWord);
    if (match) {
      return {
        word: match.word,
        partOfSpeech: match.partOfSpeech,
        phonetic: match.phonetic,
        contextualTurkish: match.contextualTurkish,
        storySentence: sentence || match.storySentence,
        otherMeanings: match.otherMeanings,
        source: 'fallback',
      };
    }
  }

  return {
    word: cleanWord,
    partOfSpeech: 'kelime',
    contextualTurkish: `"${cleanWord}" kelimesinin bu cümledeki anlamı için Gemini API bağlantısı bekleniyor.`,
    storySentence: sentence,
    otherMeanings: [
      {
        turkish: 'Önbellek / çevrimdışı mod',
        contextLabel: 'Not',
        englishExample: sentence || `This sentence includes the word ${cleanWord}.`,
        turkishTranslation: 'Bu kelimeyi daha sonra tekrar inceleyerek tam sözlük anlamını alabilirsiniz.',
      },
    ],
    source: 'fallback',
  };
}

const grammarExamplesSchema = {
  type: Type.OBJECT,
  properties: {
    examples: {
      type: Type.ARRAY,
      description: 'Exactly 4 simple, clear example sentences matching the requested grammar rule, CEFR level, and context.',
      items: {
        type: Type.OBJECT,
        properties: {
          polarity: {
            type: Type.STRING,
            description: 'Must be one of: positive, negative, question',
          },
          english: {
            type: Type.STRING,
            description: 'Clear natural English sentence following the grammar rule.',
          },
          turkish: {
            type: Type.STRING,
            description: 'Accurate, natural Turkish translation.',
          },
          grammarNote: {
            type: Type.STRING,
            description: 'Concise 1-sentence Turkish explanation highlighting subject, auxiliary verb, verb form, time, or place.',
          },
        },
        required: ['polarity', 'english', 'turkish', 'grammarNote'],
      },
    },
  },
  required: ['examples'],
};

export async function generateGrammarExamples(params: {
  topicId: string;
  focusType: GrammarFocusType;
  contextPrompt: string;
}): Promise<{ examples: GrammarExampleSentence[]; usedFallback: boolean; note?: string }> {
  const topic = GRAMMAR_TOPICS.find((t) => t.id === params.topicId) || GRAMMAR_TOPICS[0];
  const cleanContext = params.contextPrompt.trim().slice(0, 100) || 'Günlük hayat';
  const ai = getGeminiClient();

  const fallbackExamples = (): GrammarExampleSentence[] => {
    if (params.focusType === 'mixed') {
      return topic.defaultExamples;
    }
    const filtered = topic.defaultExamples.filter((ex) => ex.polarity === params.focusType);
    return filtered.length > 0 ? filtered : topic.defaultExamples;
  };

  if (!ai) {
    return {
      examples: fallbackExamples(),
      usedFallback: true,
      note: 'GEMINI_API_KEY tanımlı olmadığı için konu içi hazır örnekler gösterildi.',
    };
  }

  const focusInstruction =
    params.focusType === 'mixed'
      ? 'Include a balanced mix of positive, negative, and question sentences (e.g. 2 positive, 1 negative, 1 question).'
      : `ALL 4 sentences MUST be "${params.focusType}" form.`;

  try {
    const prompt = `
Create 4 simple, crystal-clear English grammar example sentences for a Turkish learner:
- Grammar Topic: ${topic.title} (${topic.turkishTitle})
- CEFR Level: ${topic.level}
- Formula: ${topic.formulaText} (${topic.auxiliaryInfoTr || ''})
- Requested Theme / Situation: "${cleanContext}"
- Sentence Focus: ${focusInstruction}
- Keep vocabulary strictly appropriate for CEFR ${topic.level}, clear word order (Subject + Auxiliary + Verb + Object + Place + Time where natural), accurate Turkish translations, and a short beginner-friendly Turkish grammarNote per example.
`;

    const { result } = await callWithRetryAndFallback(async (model) => {
      const response = await ai.models.generateContent({
        model,
        contents: prompt,
        config: {
          responseMimeType: 'application/json',
          responseSchema: grammarExamplesSchema,
          systemInstruction:
            'You are an experienced English-Turkish grammar instructor. Write clear, accurate examples with concise Turkish explanations.',
        },
      });
      return JSON.parse((response.text ?? '{}').trim()) as { examples?: unknown[] };
    });

    if (!result || !Array.isArray(result.examples) || result.examples.length === 0) {
      throw new Error('Invalid grammar examples payload');
    }

    const normalized: GrammarExampleSentence[] = result.examples.slice(0, 6).map((item) => {
      const rec = item as Record<string, unknown>;
      const pol: GrammarPolarity =
        rec.polarity === 'negative'
          ? 'negative'
          : rec.polarity === 'question'
            ? 'question'
            : 'positive';
      return {
        polarity: pol,
        english: String(rec.english || '').trim(),
        turkish: String(rec.turkish || '').trim(),
        grammarNote: String(rec.grammarNote || '').trim(),
      };
    }).filter((ex) => ex.english.length > 0 && ex.turkish.length > 0);

    if (normalized.length === 0) {
      throw new Error('Empty normalized grammar examples');
    }

    return { examples: normalized, usedFallback: false };
  } catch (err) {
    console.warn('Gemini grammar examples fallback triggered:', err instanceof Error ? err.message : err);
    return {
      examples: fallbackExamples(),
      usedFallback: true,
      note: 'AI kotası veya bağlantı gecikmesi nedeniyle konuya ait özenle hazırlanmış örnekler sunuldu.',
    };
  }
}

const CURATED_PRACTICE_BY_TOPIC: Record<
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
        sentenceBefore: 'He didn\'t ',
        sentenceAfter: ' to school last Monday.',
        answer: 'go',
        options: ['went', 'go', 'goes', 'going'],
        hintTr: 'didn\'t yardımcı fiilinden sonra fiilin hali.',
        explanationTr: 'didn\'t kullanıldığında ana fiil daima 1. haline (V1: go) döner.',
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
        explanationTr: 'didn\'t sonrası fiil yalın (go) kalır.',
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

function buildTopicPracticeFallback(topic: GrammarTopic): {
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

  // Dynamic fallback derived from topic.pronounTable & defaultExamples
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

const grammarPracticeSchema = {
  type: Type.OBJECT,
  properties: {
    fillBlanks: {
      type: Type.ARRAY,
      description: 'Exactly 4 fill-in-the-blank grammar exercises testing this exact tense/rule.',
      items: {
        type: Type.OBJECT,
        properties: {
          sentenceBefore: { type: Type.STRING },
          sentenceAfter: { type: Type.STRING },
          answer: { type: Type.STRING, description: 'Exact word or short verb phrase that fills the blank.' },
          options: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
            description: '4 concise options including the exact answer and 3 realistic grammar distractors.',
          },
          hintTr: { type: Type.STRING, description: 'Short Turkish hint without giving away the answer.' },
          explanationTr: { type: Type.STRING, description: 'Clear Turkish explanation why this form is correct.' },
        },
        required: ['sentenceBefore', 'sentenceAfter', 'answer', 'options', 'hintTr', 'explanationTr'],
      },
    },
    qaItems: {
      type: Type.ARRAY,
      description: 'Exactly 3 interactive question-and-answer / transformation items testing this grammar rule.',
      items: {
        type: Type.OBJECT,
        properties: {
          question: { type: Type.STRING, description: 'An English question, Turkish->English prompt, or sentence question.' },
          promptTr: { type: Type.STRING, description: 'Short Turkish instruction for the learner.' },
          options: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
            description: '3 clear answer options where only one is grammatically accurate and natural.',
          },
          correctAnswer: { type: Type.STRING, description: 'Must match one option verbatim.' },
          explanationTr: { type: Type.STRING, description: 'Clear Turkish grammar explanation.' },
        },
        required: ['question', 'promptTr', 'options', 'correctAnswer', 'explanationTr'],
      },
    },
  },
  required: ['fillBlanks', 'qaItems'],
};

export async function generateGrammarPractice(params: {
  topicId: string;
  contextPrompt: string;
}): Promise<GrammarPracticeSet> {
  const topic = GRAMMAR_TOPICS.find((t) => t.id === params.topicId) || GRAMMAR_TOPICS[0];
  const cleanContext = params.contextPrompt.trim().slice(0, 100) || 'Günlük hayat';
  const ai = getGeminiClient();

  if (!ai) {
    const fb = buildTopicPracticeFallback(topic);
    return {
      topicId: topic.id,
      fillBlanks: fb.fillBlanks,
      qaItems: fb.qaItems,
      usedFallback: true,
      note: 'GEMINI_API_KEY tanımlı olmadığı için konu içi hazır alıştırmalar sunuldu.',
    };
  }

  try {
    const prompt = `
Create an active grammar practice set for a Turkish English learner:
- Grammar Topic: ${topic.title} (${topic.turkishTitle})
- CEFR Level: ${topic.level}
- Formula: ${topic.formulaText} (${topic.auxiliaryInfoTr || ''})
- Requested Situation / Theme: "${cleanContext}"

Requirements:
1. "fillBlanks": Exactly 4 fill-in-the-blank items testing the core verb conjugation, auxiliary verb (do/does/am/is/are/did/will/have/had), or target grammar structure of ${topic.title}. Provide 4 options per item (the exact answer + 3 realistic grammatical distractors), a helpful Turkish hintTr, and a concise Turkish explanationTr.
2. "qaItems": Exactly 3 interactive Q&A items (e.g. answering a question in the same tense, choosing the correct negative/question form, or selecting the sentence with proper word order Subject + Aux + Verb + Object + Place + Time). Provide 3 options per item, verbatim correctAnswer, and Turkish explanationTr.
`;

    const { result } = await callWithRetryAndFallback(async (model) => {
      const response = await ai.models.generateContent({
        model,
        contents: prompt,
        config: {
          responseMimeType: 'application/json',
          responseSchema: grammarPracticeSchema,
          systemInstruction:
            'You are an expert English-Turkish grammar coach. Ensure every correctAnswer/answer appears verbatim in its options array.',
        },
      });
      return JSON.parse((response.text ?? '{}').trim()) as {
        fillBlanks?: unknown[];
        qaItems?: unknown[];
      };
    });

    if (
      !result ||
      !Array.isArray(result.fillBlanks) ||
      result.fillBlanks.length === 0 ||
      !Array.isArray(result.qaItems) ||
      result.qaItems.length === 0
    ) {
      throw new Error('Invalid grammar practice payload');
    }

    const fillBlanks: GrammarPracticeBlank[] = result.fillBlanks.slice(0, 5).map((raw, idx) => {
      const rec = raw as Record<string, unknown>;
      const answer = String(rec.answer || '').trim();
      const opts = Array.isArray(rec.options) ? rec.options.map((o) => String(o).trim()).filter(Boolean) : [];
      if (answer && !opts.some((o) => o.toLowerCase() === answer.toLowerCase())) {
        opts.unshift(answer);
      }
      return {
        id: `${topic.id}-ai-fb-${idx + 1}`,
        sentenceBefore: String(rec.sentenceBefore ?? ''),
        sentenceAfter: String(rec.sentenceAfter ?? ''),
        answer,
        options: Array.from(new Set(opts)).slice(0, 4),
        hintTr: String(rec.hintTr || ''),
        explanationTr: String(rec.explanationTr || ''),
      };
    }).filter((fb) => fb.answer.length > 0 && fb.options.length >= 2);

    const qaItems: GrammarPracticeQA[] = result.qaItems.slice(0, 4).map((raw, idx) => {
      const rec = raw as Record<string, unknown>;
      const correctAnswer = String(rec.correctAnswer || '').trim();
      const opts = Array.isArray(rec.options) ? rec.options.map((o) => String(o).trim()).filter(Boolean) : [];
      if (correctAnswer && !opts.includes(correctAnswer)) {
        opts.unshift(correctAnswer);
      }
      return {
        id: `${topic.id}-ai-qa-${idx + 1}`,
        question: String(rec.question || ''),
        promptTr: String(rec.promptTr || ''),
        options: Array.from(new Set(opts)).slice(0, 4),
        correctAnswer,
        explanationTr: String(rec.explanationTr || ''),
      };
    }).filter((qa) => qa.question.length > 0 && qa.correctAnswer.length > 0 && qa.options.length >= 2);

    if (fillBlanks.length === 0 || qaItems.length === 0) {
      throw new Error('Empty normalized grammar practice items');
    }

    return {
      topicId: topic.id,
      fillBlanks,
      qaItems,
      usedFallback: false,
    };
  } catch (err) {
    console.warn('Gemini grammar practice fallback triggered:', err instanceof Error ? err.message : err);
    const fb = buildTopicPracticeFallback(topic);
    return {
      topicId: topic.id,
      fillBlanks: fb.fillBlanks,
      qaItems: fb.qaItems,
      usedFallback: true,
      note: 'AI kotası veya bağlantı gecikmesi nedeniyle konuya özel hazır alıştırma seti sunuldu.',
    };
  }
}

export function getFallbackGrammarPractice(topicId: string, note?: string): GrammarPracticeSet {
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

