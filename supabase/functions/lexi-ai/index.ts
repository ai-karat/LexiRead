// Supabase Edge Function: lexi-ai
// Server-side Gemini AI proxy for GitHub Pages / static deployments.
// Holds GEMINI_API_KEY strictly on Supabase server secrets (never exposed to browsers).

declare const Deno: {
  env: { get(key: string): string | undefined };
  serve(handler: (req: Request) => Promise<Response> | Response): void;
};

const PRIMARY_MODEL = 'gemini-3.5-flash-lite';
const FALLBACK_MODEL = 'gemini-3.8-flash';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

type CEFRLevel = 'A1' | 'A2' | 'B1' | 'B2' | 'C1' | 'C2';

const LEVEL_GUIDANCE: Record<CEFRLevel, { wordCount: string; grammar: string; style: string }> = {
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

function jsonResponse(payload: unknown, status = 200): Response {
  return new Response(JSON.stringify(payload), {
    status,
    headers: {
      ...corsHeaders,
      'Content-Type': 'application/json',
    },
  });
}

async function callGeminiJson(
  apiKey: string,
  prompt: string,
  systemInstruction: string,
  responseSchema: Record<string, unknown>
): Promise<unknown> {
  const models = [PRIMARY_MODEL, FALLBACK_MODEL];
  let lastErr: Error | null = null;

  for (const model of models) {
    for (let attempt = 0; attempt < 2; attempt++) {
      try {
        const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`;
        const res = await fetch(endpoint, {
          method: 'POST',
          signal: AbortSignal.timeout(45000),
          headers: {
            'Content-Type': 'application/json',
            'x-goog-api-key': apiKey,
            'User-Agent': 'aistudio-build',
          },
          body: JSON.stringify({
            systemInstruction: { parts: [{ text: systemInstruction }] },
            contents: [{ role: 'user', parts: [{ text: prompt }] }],
            generationConfig: {
              responseMimeType: 'application/json',
              responseSchema,
            },
          }),
        });

        if (!res.ok) {
          const errText = await res.text().catch(() => '');
          const isTransient = res.status === 429 || res.status === 503;
          lastErr = new Error(`Gemini HTTP ${res.status}: ${errText.slice(0, 200)}`);
          if (!isTransient) break;
          await new Promise((r) => setTimeout(r, 350 * (attempt + 1)));
          continue;
        }

        const data = await res.json();
        const text = data?.candidates?.[0]?.content?.parts?.[0]?.text;
        if (typeof text !== 'string' || !text.trim()) {
          throw new Error('Empty Gemini JSON response');
        }
        return JSON.parse(text.trim());
      } catch (err) {
        lastErr = err instanceof Error ? err : new Error(String(err));
      }
    }
  }

  throw lastErr || new Error('Gemini request failed');
}

const storySchema = {
  type: 'OBJECT',
  properties: {
    title: { type: 'STRING' },
    category: { type: 'STRING' },
    estimatedMinutes: { type: 'INTEGER' },
    paragraphs: { type: 'ARRAY', items: { type: 'STRING' } },
    targetWords: {
      type: 'ARRAY',
      items: {
        type: 'OBJECT',
        properties: {
          word: { type: 'STRING' },
          partOfSpeech: { type: 'STRING' },
          phonetic: { type: 'STRING' },
          contextualTurkish: { type: 'STRING' },
          storySentence: { type: 'STRING' },
          otherMeanings: {
            type: 'ARRAY',
            items: {
              type: 'OBJECT',
              properties: {
                turkish: { type: 'STRING' },
                contextLabel: { type: 'STRING' },
                englishExample: { type: 'STRING' },
                turkishTranslation: { type: 'STRING' },
              },
              required: ['turkish', 'contextLabel', 'englishExample', 'turkishTranslation'],
            },
          },
        },
        required: ['word', 'partOfSpeech', 'contextualTurkish', 'storySentence', 'otherMeanings'],
      },
    },
    fillBlanks: {
      type: 'ARRAY',
      items: {
        type: 'OBJECT',
        properties: {
          sentenceBefore: { type: 'STRING' },
          sentenceAfter: { type: 'STRING' },
          answer: { type: 'STRING' },
          options: { type: 'ARRAY', items: { type: 'STRING' } },
          explanationTr: { type: 'STRING' },
        },
        required: ['sentenceBefore', 'sentenceAfter', 'answer', 'options', 'explanationTr'],
      },
    },
    comprehension: {
      type: 'ARRAY',
      items: {
        type: 'OBJECT',
        properties: {
          type: { type: 'STRING' },
          question: { type: 'STRING' },
          options: { type: 'ARRAY', items: { type: 'STRING' } },
          correctAnswer: { type: 'STRING' },
          explanationTr: { type: 'STRING' },
        },
        required: ['type', 'question', 'options', 'correctAnswer', 'explanationTr'],
      },
    },
  },
  required: ['title', 'category', 'estimatedMinutes', 'paragraphs', 'targetWords', 'fillBlanks', 'comprehension'],
};

const wordLookupSchema = {
  type: 'OBJECT',
  properties: {
    partOfSpeech: { type: 'STRING' },
    phonetic: { type: 'STRING' },
    contextualTurkish: { type: 'STRING' },
    otherMeanings: {
      type: 'ARRAY',
      items: {
        type: 'OBJECT',
        properties: {
          turkish: { type: 'STRING' },
          contextLabel: { type: 'STRING' },
          englishExample: { type: 'STRING' },
          turkishTranslation: { type: 'STRING' },
        },
        required: ['turkish', 'contextLabel', 'englishExample', 'turkishTranslation'],
      },
    },
  },
  required: ['partOfSpeech', 'contextualTurkish', 'otherMeanings'],
};

const grammarExamplesSchema = {
  type: 'OBJECT',
  properties: {
    examples: {
      type: 'ARRAY',
      items: {
        type: 'OBJECT',
        properties: {
          polarity: { type: 'STRING' },
          english: { type: 'STRING' },
          turkish: { type: 'STRING' },
          grammarNote: { type: 'STRING' },
        },
        required: ['polarity', 'english', 'turkish', 'grammarNote'],
      },
    },
  },
  required: ['examples'],
};

const grammarPracticeSchema = {
  type: 'OBJECT',
  properties: {
    fillBlanks: {
      type: 'ARRAY',
      items: {
        type: 'OBJECT',
        properties: {
          sentenceBefore: { type: 'STRING' },
          sentenceAfter: { type: 'STRING' },
          answer: { type: 'STRING' },
          options: { type: 'ARRAY', items: { type: 'STRING' } },
          hintTr: { type: 'STRING' },
          explanationTr: { type: 'STRING' },
        },
        required: ['sentenceBefore', 'sentenceAfter', 'answer', 'options', 'hintTr', 'explanationTr'],
      },
    },
    qaItems: {
      type: 'ARRAY',
      items: {
        type: 'OBJECT',
        properties: {
          question: { type: 'STRING' },
          promptTr: { type: 'STRING' },
          options: { type: 'ARRAY', items: { type: 'STRING' } },
          correctAnswer: { type: 'STRING' },
          explanationTr: { type: 'STRING' },
        },
        required: ['question', 'promptTr', 'options', 'correctAnswer', 'explanationTr'],
      },
    },
  },
  required: ['fillBlanks', 'qaItems'],
};

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  if (req.method !== 'POST') {
    return jsonResponse({ error: 'Method not allowed' }, 405);
  }

  const apiKey = (Deno.env.get('GEMINI_API_KEY') || '').trim();
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    return jsonResponse({ error: 'GEMINI_API_KEY is not configured in Supabase Edge Function secrets.' }, 503);
  }

  let body: Record<string, unknown>;
  try {
    body = await req.json();
  } catch {
    return jsonResponse({ error: 'Invalid JSON request body' }, 400);
  }

  const action = String(body.action || '');

  try {
    if (action === 'generate_story') {
      const rawLevel = String(body.level || 'A1').toUpperCase();
      const level: CEFRLevel = (['A1', 'A2', 'B1', 'B2', 'C1', 'C2'].includes(rawLevel)
        ? rawLevel
        : 'A1') as CEFRLevel;
      const cleanTopic = String(body.topic || 'Everyday life and culture').trim().slice(0, 80) || 'Everyday life';
      const guide = LEVEL_GUIDANCE[level];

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

      const raw = (await callGeminiJson(
        apiKey,
        prompt,
        `Write engaging, authentic CEFR ${level} English reading passages and accurate, natural Turkish explanations. Always ensure every fill-in-the-blank answer appears verbatim in its options array.`,
        storySchema
      )) as Record<string, unknown>;

      if (
        !raw ||
        typeof raw.title !== 'string' ||
        !Array.isArray(raw.paragraphs) ||
        raw.paragraphs.length < 2 ||
        !Array.isArray(raw.fillBlanks) ||
        raw.fillBlanks.length < 3
      ) {
        return jsonResponse({ error: 'Invalid AI story payload' }, 502);
      }

      const storyId = `story-ai-${crypto.randomUUID().slice(0, 10)}`;
      const fillBlanks = (raw.fillBlanks as Record<string, unknown>[]).map((fb, idx) => {
        const answer = String(fb.answer || '').trim();
        const opts = Array.isArray(fb.options) ? fb.options.map((o) => String(o).trim()).filter(Boolean) : [];
        if (answer && !opts.some((o) => o.toLowerCase() === answer.toLowerCase())) {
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

      const comprehension = (Array.isArray(raw.comprehension) ? raw.comprehension : []).map(
        (cq: Record<string, unknown>, idx: number) => ({
          id: `${storyId}-cq-${idx + 1}`,
          type: cq.type === 'true_false' ? 'true_false' : 'multiple_choice',
          question: String(cq.question ?? ''),
          options: Array.isArray(cq.options)
            ? cq.options.map(String)
            : ['Doğru (T)', 'Yanlış (F)', 'Bilgi Yok (NI)'],
          correctAnswer: String(cq.correctAnswer ?? ''),
          explanationTr: String(cq.explanationTr ?? ''),
        })
      );

      const story = {
        id: storyId,
        title: String(raw.title).trim(),
        level,
        category: String(raw.category || 'Genel Okuma').trim(),
        estimatedMinutes: Number(raw.estimatedMinutes) || 3,
        paragraphs: raw.paragraphs.map(String),
        targetWords: Array.isArray(raw.targetWords) ? raw.targetWords : [],
        fillBlanks,
        comprehension,
        source: 'gemini',
        createdAt: new Date().toISOString(),
      };

      return jsonResponse({ story, usedFallback: false });
    }

    if (action === 'lookup_word') {
      const cleanWord = String(body.word || '').replace(/[^a-zA-Z'-]/g, '').toLowerCase();
      if (!cleanWord) return jsonResponse({ error: 'Invalid word' }, 400);
      const sentence = String(body.sentence || '').trim().slice(0, 320);
      const storyTitle = String(body.storyTitle || 'Okuma Parçası').slice(0, 80);
      const level = String(body.level || 'A1');

      const prompt = `
Analyze the English word "${cleanWord}" for a Turkish learner (CEFR ${level}).
Story title: "${storyTitle}"
Exact sentence context: "${sentence || `I noticed the word ${cleanWord} today.`}"
Provide:
1. partOfSpeech in Turkish (isim, fiil, sıfat, zarf, edat, bağlaç)
2. IPA phonetic transcription
3. contextualTurkish: exact Turkish meaning in this specific sentence
4. otherMeanings: 2 to 3 other common Turkish meanings with short English example sentences and Turkish translations.
`;

      const parsed = (await callGeminiJson(
        apiKey,
        prompt,
        'You are an accurate English-Turkish bilingual dictionary expert.',
        wordLookupSchema
      )) as Record<string, unknown>;

      return jsonResponse({
        lookup: {
          word: cleanWord,
          partOfSpeech: String(parsed.partOfSpeech || 'kelime'),
          phonetic: parsed.phonetic ? String(parsed.phonetic) : undefined,
          contextualTurkish: String(parsed.contextualTurkish || cleanWord),
          storySentence: sentence,
          otherMeanings: Array.isArray(parsed.otherMeanings) ? parsed.otherMeanings : [],
          source: 'gemini',
        },
      });
    }

    if (action === 'grammar_examples') {
      const topicTitle = String(body.topicTitle || 'Present Simple').slice(0, 80);
      const turkishTitle = String(body.turkishTitle || '').slice(0, 80);
      const level = String(body.level || 'A1');
      const formulaText = String(body.formulaText || '').slice(0, 120);
      const focusType = String(body.focusType || 'mixed');
      const contextPrompt = String(body.contextPrompt || 'Günlük hayat').trim().slice(0, 100);

      const prompt = `
Create 3 simple, super-clear English grammar example sentences for a Turkish learner:
- Grammar Topic: ${topicTitle} (${turkishTitle})
- CEFR Level: ${level}
- Formula: ${formulaText}
- Requested Polarity Focus: ${focusType}
- Requested Topic / Situation: "${contextPrompt}"
For each sentence provide: polarity ("positive" | "negative" | "question"), english, turkish, and a short beginner-friendly grammarNote in Turkish.
`;

      const parsed = (await callGeminiJson(
        apiKey,
        prompt,
        'You are an English-Turkish grammar coach.',
        grammarExamplesSchema
      )) as { examples?: unknown[] };

      return jsonResponse({ examples: parsed.examples || [], usedFallback: false });
    }

    if (action === 'grammar_practice') {
      const topicId = String(body.topicId || 'present-simple');
      const topicTitle = String(body.topicTitle || 'Present Simple').slice(0, 80);
      const turkishTitle = String(body.turkishTitle || '').slice(0, 80);
      const level = String(body.level || 'A1');
      const formulaText = String(body.formulaText || '').slice(0, 120);
      const contextPrompt = String(body.contextPrompt || 'Günlük hayat').trim().slice(0, 100);

      const prompt = `
Create an active grammar practice set for a Turkish English learner:
- Grammar Topic: ${topicTitle} (${turkishTitle}), CEFR Level: ${level}, Formula: ${formulaText}
- Situation / Theme: "${contextPrompt}"
1. "fillBlanks": Exactly 4 fill-in-the-blank items testing this tense/rule with 4 options, Turkish hintTr, and Turkish explanationTr.
2. "qaItems": Exactly 3 interactive Q&A items with 3 options, verbatim correctAnswer, and Turkish explanationTr.
`;

      const parsed = (await callGeminiJson(
        apiKey,
        prompt,
        'You are an expert English-Turkish grammar coach. Ensure every answer/correctAnswer matches one option verbatim.',
        grammarPracticeSchema
      )) as { fillBlanks?: Record<string, unknown>[]; qaItems?: Record<string, unknown>[] };

      return jsonResponse({
        topicId,
        fillBlanks: (parsed.fillBlanks || []).map((fb, idx) => ({
          ...fb,
          id: `${topicId}-edge-fb-${idx + 1}`,
        })),
        qaItems: (parsed.qaItems || []).map((qa, idx) => ({
          ...qa,
          id: `${topicId}-edge-qa-${idx + 1}`,
        })),
        usedFallback: false,
      });
    }

    return jsonResponse({ error: `Unsupported action: ${action}` }, 400);
  } catch (err) {
    return jsonResponse(
      { error: err instanceof Error ? err.message : 'AI generation failed' },
      502
    );
  }
});
