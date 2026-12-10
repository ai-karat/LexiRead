export type CEFRLevel = 'A1' | 'A2' | 'B1' | 'B2' | 'C1' | 'C2';

export const CEFR_LEVELS: CEFRLevel[] = ['A1', 'A2', 'B1', 'B2', 'C1', 'C2'];

export const CEFR_LABELS: Record<CEFRLevel, string> = {
  A1: 'Temel',
  A2: 'Başlangıç-Orta',
  B1: 'Orta',
  B2: 'Orta-Üstü',
  C1: 'İleri',
  C2: 'Uzman',
};

export type GroupLevelFocus = CEFRLevel | 'A1-A2' | 'B1-B2' | 'C1-C2' | 'A1-C2';

export function isValidCEFRLevel(value: unknown): value is CEFRLevel {
  return typeof value === 'string' && (CEFR_LEVELS as string[]).includes(value);
}

export interface WordMeaningEntry {
  turkish: string;
  contextLabel: string;
  englishExample: string;
  turkishTranslation: string;
}

export interface TargetWord {
  word: string;
  partOfSpeech: string;
  phonetic?: string;
  contextualTurkish: string;
  storySentence: string;
  otherMeanings: WordMeaningEntry[];
}

export interface FillBlankItem {
  id: string;
  sentenceBefore: string;
  sentenceAfter: string;
  answer: string;
  options: string[];
  explanationTr: string;
}

export interface ComprehensionQuestion {
  id: string;
  type: 'true_false' | 'multiple_choice';
  question: string;
  options: string[];
  correctAnswer: string;
  explanationTr: string;
}

export interface Story {
  id: string;
  title: string;
  level: CEFRLevel;
  category: string;
  estimatedMinutes: number;
  paragraphs: string[];
  targetWords: TargetWord[];
  fillBlanks: FillBlankItem[];
  comprehension: ComprehensionQuestion[];
  source: 'curated' | 'gemini' | 'cached';
  createdAt: string;
}

export interface StudiedWord {
  word: string;
  partOfSpeech: string;
  contextualTurkish: string;
  storyTitle: string;
  storyId: string;
  otherMeanings: WordMeaningEntry[];
  studiedAt: string;
  lookupCount: number;
}

export interface CompletedStoryRecord {
  storyId: string;
  storyTitle: string;
  level: CEFRLevel;
  score: number;
  correctBlanks: number;
  totalBlanks: number;
  comprehensionCorrect?: number;
  comprehensionTotal?: number;
  completedAt: string;
}

export interface UserProfile {
  id: string;
  username: string;
  displayName: string;
  level: CEFRLevel;
  totalPoints: number;
  completedStoriesCount: number;
  averageScore: number;
  joinedGroupIds: string[];
  studiedWords: StudiedWord[];
  completedStories: CompletedStoryRecord[];
  createdAt: string;
}

export interface GroupMemberSummary {
  userId: string;
  username: string;
  displayName: string;
  level: CEFRLevel;
  totalPoints: number;
  completedStoriesCount: number;
  averageScore: number;
}

export interface GroupMessage {
  id: string;
  groupId: string;
  senderId: string;
  senderUsername: string;
  senderDisplayName: string;
  type: 'text' | 'story_share';
  text: string;
  sharedStory?: {
    storyId: string;
    storyTitle: string;
    level: CEFRLevel;
    score?: number;
  };
  createdAt: string;
}

export interface StudyGroup {
  id: string;
  name: string;
  description: string;
  inviteCode: string;
  levelFocus: GroupLevelFocus;
  createdBy: string;
  memberIds: string[];
  members?: GroupMemberSummary[];
  createdAt: string;
}

export interface WordLookupResult {
  word: string;
  partOfSpeech: string;
  phonetic?: string;
  contextualTurkish: string;
  storySentence: string;
  otherMeanings: WordMeaningEntry[];
  source: 'story' | 'cache' | 'gemini' | 'fallback';
}

export type GrammarPolarity = 'positive' | 'negative' | 'question';
export type GrammarFocusType = 'mixed' | GrammarPolarity;

export interface GrammarFormulaSegment {
  role: 'subject' | 'aux' | 'verb' | 'object' | 'time' | 'place' | 'other';
  label: string;
}

export interface GrammarPronounRow {
  pronouns: string;
  verbForm: string;
  positiveEn: string;
  positiveTr: string;
  negativeEn: string;
  negativeTr: string;
  questionEn: string;
  questionTr: string;
}

export interface GrammarExampleSentence {
  polarity: GrammarPolarity;
  english: string;
  turkish: string;
  grammarNote: string;
}

export interface GrammarTopic {
  id: string;
  title: string;
  turkishTitle: string;
  level: CEFRLevel;
  category: 'Zamanlar' | 'Temel Yapılar' | 'Koşul & Bağlaç' | 'İleri Yapılar';
  inReferenceChart?: boolean;
  summaryTr: string;
  whenToUseTr: string[];
  formulaText: string;
  auxiliaryInfoTr?: string;
  formulaSegments: GrammarFormulaSegment[];
  timeSignals: string[];
  commonMistakeTr: string;
  pronounTable: GrammarPronounRow[];
  defaultExamples: GrammarExampleSentence[];
}

export interface GrammarPracticeBlank {
  id: string;
  sentenceBefore: string;
  sentenceAfter: string;
  answer: string;
  options: string[];
  hintTr: string;
  explanationTr: string;
}

export interface GrammarPracticeQA {
  id: string;
  question: string;
  promptTr: string;
  options: string[];
  correctAnswer: string;
  explanationTr: string;
}

export interface GrammarPracticeSet {
  topicId: string;
  fillBlanks: GrammarPracticeBlank[];
  qaItems: GrammarPracticeQA[];
  usedFallback: boolean;
  fromCache?: boolean;
  note?: string;
}


