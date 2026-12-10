import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  BookOpenCheck,
  CheckCircle2,
  ChevronRight,
  ClipboardCheck,
  HelpCircle,
  MessageSquareMore,
  MinusCircle,
  PenLine,
  RefreshCw,
  RotateCcw,
  Table2,
  Volume2,
  X,
  XCircle,
} from 'lucide-react';
import {
  CEFR_LABELS,
  CEFR_LEVELS,
  CEFRLevel,
  GrammarExampleSentence,
  GrammarFocusType,
  GrammarFormulaSegment,
  GrammarPracticeSet,
  GrammarTopic,
} from '../types.ts';
import { GRAMMAR_TOPICS } from '../data/grammarCurriculum.ts';
import { generateGrammarExamples, generateGrammarPractice } from '../services/api.ts';

interface GrammarViewProps {
  userLevel: CEFRLevel;
}

const ROLE_TEXT_COLORS: Record<GrammarFormulaSegment['role'], string> = {
  subject: 'text-amber-300',
  aux: 'text-teal-300',
  verb: 'text-rose-300',
  object: 'text-violet-300',
  time: 'text-sky-300',
  place: 'text-slate-200',
  other: 'text-slate-400',
};

const QUICK_THEMES = ['Günlük Yaşam', 'Seyahat ve Tatil', 'İş ve Okul', 'Spor ve Hobi'];

const POLARITY_META: Record<
  GrammarExampleSentence['polarity'],
  { label: string; colorClass: string; Icon: typeof CheckCircle2 }
> = {
  positive: {
    label: 'Olumlu',
    colorClass: 'text-lime-300',
    Icon: CheckCircle2,
  },
  negative: {
    label: 'Olumsuz',
    colorClass: 'text-rose-300',
    Icon: MinusCircle,
  },
  question: {
    label: 'Soru',
    colorClass: 'text-sky-300',
    Icon: HelpCircle,
  },
};

export const GrammarView: React.FC<GrammarViewProps> = ({ userLevel }) => {
  const [viewMode, setViewMode] = useState<'topics' | 'reference'>('topics');
  const [levelFilter, setLevelFilter] = useState<CEFRLevel | 'ALL'>('ALL');
  const [selectedTopicId, setSelectedTopicId] = useState<string>(() => {
    const match = GRAMMAR_TOPICS.find((t) => t.level === userLevel);
    return match ? match.id : GRAMMAR_TOPICS[0].id;
  });

  // On-demand example generator state per topic
  const [contextPrompt, setContextPrompt] = useState('');
  const [focusType, setFocusType] = useState<GrammarFocusType>('mixed');
  const [generatedByTopic, setGeneratedByTopic] = useState<
    Record<string, { examples: GrammarExampleSentence[]; note?: string; fromAI: boolean }>
  >({});
  const [generating, setGenerating] = useState(false);
  const [genError, setGenError] = useState<string | null>(null);

  // Active exercise (Boşluk Doldurma + Soru-Cevap panels) state per topic
  const [practiceOpenByTopic, setPracticeOpenByTopic] = useState<Record<string, boolean>>({});
  const [practiceByTopic, setPracticeByTopic] = useState<Record<string, GrammarPracticeSet>>({});
  const [practiceLoading, setPracticeLoading] = useState(false);
  const [practiceError, setPracticeError] = useState<string | null>(null);
  const [activePanelTab, setActivePanelTab] = useState<'all' | 'blanks' | 'qa'>('all');
  const [blankAnswersByTopic, setBlankAnswersByTopic] = useState<
    Record<string, Record<string, string>>
  >({});
  const [qaAnswersByTopic, setQaAnswersByTopic] = useState<
    Record<string, Record<string, string>>
  >({});
  const [practiceCheckedByTopic, setPracticeCheckedByTopic] = useState<Record<string, boolean>>({});

  const filteredTopics = useMemo(() => {
    if (levelFilter === 'ALL') return GRAMMAR_TOPICS;
    return GRAMMAR_TOPICS.filter((t) => t.level === levelFilter);
  }, [levelFilter]);

  const activeTopic: GrammarTopic = useMemo(() => {
    return (
      GRAMMAR_TOPICS.find((t) => t.id === selectedTopicId) ||
      filteredTopics[0] ||
      GRAMMAR_TOPICS[0]
    );
  }, [selectedTopicId, filteredTopics]);

  useEffect(() => {
    if (levelFilter !== 'ALL' && activeTopic.level !== levelFilter && filteredTopics.length > 0) {
      setSelectedTopicId(filteredTopics[0].id);
    }
  }, [levelFilter, activeTopic.level, filteredTopics]);

  const referenceTopics = useMemo(
    () => GRAMMAR_TOPICS.filter((t) => t.inReferenceChart),
    []
  );

  const speakEnglish = (text: string) => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    try {
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.lang = 'en-US';
      utterance.rate = 0.92;
      window.speechSynthesis.speak(utterance);
    } catch {
      // ignore speech synthesis errors on unsupported browsers
    }
  };

  const handleGenerateExamples = async (fresh = false) => {
    setGenError(null);
    setGenerating(true);
    try {
      const res = await generateGrammarExamples({
        topicId: activeTopic.id,
        focusType,
        contextPrompt: contextPrompt.trim() || 'Günlük hayat',
        fresh,
      });
      setGeneratedByTopic((prev) => ({
        ...prev,
        [activeTopic.id]: {
          examples: res.examples,
          note: res.note,
          fromAI: !res.usedFallback,
        },
      }));
    } catch (err) {
      setGenError(err instanceof Error ? err.message : 'Örnekler oluşturulamadı.');
    } finally {
      setGenerating(false);
    }
  };

  const activeExampleState = generatedByTopic[activeTopic.id];
  const displayedExamples = activeExampleState?.examples || activeTopic.defaultExamples;

  const isPracticeOpen = Boolean(practiceOpenByTopic[activeTopic.id]);
  const activePractice = practiceByTopic[activeTopic.id];
  const activeBlankAnswers = blankAnswersByTopic[activeTopic.id] || {};
  const activeQaAnswers = qaAnswersByTopic[activeTopic.id] || {};
  const isPracticeChecked = Boolean(practiceCheckedByTopic[activeTopic.id]);

  const loadPracticeForTopic = async (fresh = false) => {
    setPracticeError(null);
    setPracticeLoading(true);
    try {
      const data = await generateGrammarPractice({
        topicId: activeTopic.id,
        contextPrompt: contextPrompt.trim() || 'Günlük hayat',
        fresh,
      });
      setPracticeByTopic((prev) => ({
        ...prev,
        [activeTopic.id]: data,
      }));
      setBlankAnswersByTopic((prev) => ({
        ...prev,
        [activeTopic.id]: {},
      }));
      setQaAnswersByTopic((prev) => ({
        ...prev,
        [activeTopic.id]: {},
      }));
      setPracticeCheckedByTopic((prev) => ({
        ...prev,
        [activeTopic.id]: false,
      }));
    } catch (err) {
      setPracticeError(err instanceof Error ? err.message : 'Aktif etkinlik oluşturulamadı.');
    } finally {
      setPracticeLoading(false);
    }
  };

  const handleTogglePracticeArea = async () => {
    if (isPracticeOpen) {
      setPracticeOpenByTopic((prev) => ({ ...prev, [activeTopic.id]: false }));
      return;
    }
    setPracticeOpenByTopic((prev) => ({ ...prev, [activeTopic.id]: true }));
    if (!activePractice) {
      await loadPracticeForTopic(false);
    }
  };

  const handleSelectBlankOption = (blankId: string, option: string) => {
    if (isPracticeChecked) return;
    setBlankAnswersByTopic((prev) => ({
      ...prev,
      [activeTopic.id]: {
        ...(prev[activeTopic.id] || {}),
        [blankId]: option,
      },
    }));
  };

  const handleSelectQaOption = (qaId: string, option: string) => {
    if (isPracticeChecked) return;
    setQaAnswersByTopic((prev) => ({
      ...prev,
      [activeTopic.id]: {
        ...(prev[activeTopic.id] || {}),
        [qaId]: option,
      },
    }));
  };

  const handleResetPracticeAttempt = () => {
    setBlankAnswersByTopic((prev) => ({ ...prev, [activeTopic.id]: {} }));
    setQaAnswersByTopic((prev) => ({ ...prev, [activeTopic.id]: {} }));
    setPracticeCheckedByTopic((prev) => ({ ...prev, [activeTopic.id]: false }));
  };

  const practiceStats = useMemo(() => {
    if (!activePractice) {
      return { total: 0, answered: 0, correct: 0, score: 0 };
    }
    const total = activePractice.fillBlanks.length + activePractice.qaItems.length;
    const answeredBlanks = activePractice.fillBlanks.filter((b) => Boolean(activeBlankAnswers[b.id])).length;
    const answeredQa = activePractice.qaItems.filter((q) => Boolean(activeQaAnswers[q.id])).length;
    const correctBlanks = activePractice.fillBlanks.filter(
      (b) => (activeBlankAnswers[b.id] || '').trim().toLowerCase() === b.answer.trim().toLowerCase()
    ).length;
    const correctQa = activePractice.qaItems.filter(
      (q) => (activeQaAnswers[q.id] || '').trim() === q.correctAnswer.trim()
    ).length;
    const correct = correctBlanks + correctQa;
    const score = total > 0 ? Math.round((correct / total) * 100) : 0;
    return {
      total,
      answered: answeredBlanks + answeredQa,
      correct,
      score,
    };
  }, [activePractice, activeBlankAnswers, activeQaAnswers]);

  return (
    <div className="space-y-6 pb-8">
      {/* Header & View Mode Switch */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white tracking-tight">
            İngilizce Gramer Rehberi
          </h1>
          <p className="text-xs text-slate-400 mt-1">
            A1&apos;den C2&apos;ye tüm zamanlar ve yapılar · Açıklamalı inceleme ve talebe göre örnek üretimi
          </p>
        </div>

        <div className="flex items-center gap-1.5 p-1.5 surface-inset rounded-[18px] self-start">
          <button
            type="button"
            onClick={() => setViewMode('topics')}
            className={`min-h-[40px] px-4 rounded-[14px] text-xs font-semibold inline-flex items-center gap-2 whitespace-nowrap shrink-0 transition-all cursor-pointer ${
              viewMode === 'topics' ? 'surface-tile text-white' : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <BookOpenCheck className="w-4 h-4 text-amber-300" />
            <span>Konu Anlatımları (A1–C2)</span>
          </button>
          <button
            type="button"
            onClick={() => setViewMode('reference')}
            className={`min-h-[40px] px-4 rounded-[14px] text-xs font-semibold inline-flex items-center gap-2 whitespace-nowrap shrink-0 transition-all cursor-pointer ${
              viewMode === 'reference' ? 'surface-tile text-white' : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <Table2 className="w-4 h-4 text-teal-300" />
            <span>Referans Zaman Tablosu</span>
          </button>
        </div>
      </div>

      {/* Reference Tense Matrix Mode (Matches user's reference charts directly) */}
      {viewMode === 'reference' && (
        <div className="space-y-5">
          <div className="surface-panel rounded-[28px] p-5 sm:p-6 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <h2 className="text-lg font-bold text-white">
                  Temel Zamanlar Karşılaştırma Tablosu
                </h2>
                <p className="text-xs text-slate-400 mt-0.5">
                  Detaylı açıklama ve özel örnek oluşturmak için herhangi bir zaman satırına dokunun.
                </p>
              </div>
              <span className="text-xs text-teal-300 font-medium">
                4 Temel Zaman · Olumlu / Olumsuz / Soru
              </span>
            </div>

            <div className="overflow-x-auto rounded-[20px] surface-inset p-1">
              <table className="w-full min-w-[820px] text-left border-collapse text-xs sm:text-sm">
                <thead>
                  <tr className="border-b border-white/[0.08] text-slate-400 text-[11px] font-semibold">
                    <th className="py-3 px-3.5">Zaman</th>
                    <th className="py-3 px-3.5">Yapı</th>
                    <th className="py-3 px-3.5">Zamirler ve Fiil</th>
                    <th className="py-3 px-3.5 text-lime-300">Olumlu</th>
                    <th className="py-3 px-3.5 text-rose-300">Olumsuz</th>
                    <th className="py-3 px-3.5 text-sky-300">Soru</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/[0.06]">
                  {referenceTopics.map((topic) =>
                    topic.pronounTable.map((row, rIdx) => (
                      <tr
                        key={`${topic.id}-${rIdx}`}
                        onClick={() => {
                          setSelectedTopicId(topic.id);
                          setLevelFilter('ALL');
                          setViewMode('topics');
                        }}
                        className="hover:bg-white/[0.04] transition-colors cursor-pointer align-top"
                      >
                        {rIdx === 0 && (
                          <td
                            rowSpan={topic.pronounTable.length}
                            className="py-3.5 px-3.5 border-r border-white/[0.05] align-middle"
                          >
                            <div className="space-y-0.5">
                              <span className="text-[11px] font-num text-teal-300 font-semibold block">
                                {topic.level}
                              </span>
                              <span className="font-bold text-white block">{topic.title}</span>
                              <span className="text-xs text-slate-400 block">
                                ({topic.turkishTitle})
                              </span>
                            </div>
                          </td>
                        )}
                        {rIdx === 0 && (
                          <td
                            rowSpan={topic.pronounTable.length}
                            className="py-3.5 px-3.5 border-r border-white/[0.05] align-middle"
                          >
                            <p className="font-semibold text-amber-300 text-xs leading-relaxed">
                              {topic.formulaText}
                            </p>
                            {topic.auxiliaryInfoTr && (
                              <p className="text-xs text-teal-300 mt-1">{topic.auxiliaryInfoTr}</p>
                            )}
                          </td>
                        )}
                        <td className="py-3 px-3.5 border-r border-white/[0.05]">
                          <span className="text-amber-200 font-medium block">{row.pronouns}</span>
                          <span className="text-rose-300 font-num text-xs">→ {row.verbForm}</span>
                        </td>
                        <td className="py-3 px-3.5 border-r border-white/[0.05]">
                          <p className="text-white font-medium">{row.positiveEn}</p>
                          <p className="text-xs text-slate-400 mt-0.5">({row.positiveTr})</p>
                        </td>
                        <td className="py-3 px-3.5 border-r border-white/[0.05]">
                          <p className="text-slate-100 font-medium">{row.negativeEn}</p>
                          <p className="text-xs text-slate-400 mt-0.5">({row.negativeTr})</p>
                        </td>
                        <td className="py-3 px-3.5">
                          <p className="text-slate-100 font-medium">{row.questionEn}</p>
                          <p className="text-xs text-slate-400 mt-0.5">({row.questionTr})</p>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>

            {/* Bottom Sentence Order Strip from reference sheets */}
            <div className="surface-tile rounded-[20px] px-4 py-3.5 flex flex-wrap items-center justify-center gap-2 text-xs sm:text-sm font-semibold">
              <span className="text-slate-400 mr-1">Cümle Dizilimi:</span>
              <span className="text-amber-300">Subject</span>
              <span className="text-slate-500">+</span>
              <span className="text-teal-300">YF (Yardımcı Fiil)</span>
              <span className="text-slate-500">+</span>
              <span className="text-rose-300">Verb</span>
              <span className="text-slate-500">+</span>
              <span className="text-violet-300">Object</span>
              <span className="text-slate-500">+</span>
              <span className="text-sky-300">Time</span>
              <span className="text-slate-500">+</span>
              <span className="text-slate-200">Place</span>
            </div>
          </div>
        </div>
      )}

      {/* Topics Explorer Mode (A1 - C2 Curriculum + Explanations + AI Examples) */}
      {viewMode === 'topics' && (
        <div className="space-y-5">
          {/* CEFR Level Filter Bar */}
          <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
            <button
              type="button"
              onClick={() => setLevelFilter('ALL')}
              className={`min-h-[42px] px-4 rounded-[16px] text-xs font-semibold whitespace-nowrap shrink-0 transition-all cursor-pointer ${
                levelFilter === 'ALL' ? 'metric-bar-teal text-teal-200' : 'surface-tile text-slate-300'
              }`}
            >
              Tümü (A1–C2)
            </button>
            {CEFR_LEVELS.map((lv) => (
              <button
                key={lv}
                type="button"
                onClick={() => setLevelFilter(lv)}
                className={`min-h-[42px] px-4 rounded-[16px] text-xs font-semibold whitespace-nowrap shrink-0 transition-all cursor-pointer ${
                  levelFilter === lv ? 'metric-bar-teal text-teal-200' : 'surface-tile text-slate-300'
                }`}
              >
                {lv} · {CEFR_LABELS[lv]}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Left Topic Directory */}
            <aside className="lg:col-span-4 space-y-2.5 lg:sticky lg:top-20">
              {filteredTopics.map((topic) => {
                const isSelected = topic.id === activeTopic.id;
                return (
                  <button
                    key={topic.id}
                    type="button"
                    onClick={() => {
                      setSelectedTopicId(topic.id);
                      setGenError(null);
                    }}
                    className={`w-full text-left rounded-[22px] px-4 py-3.5 flex items-center justify-between gap-3 transition-all cursor-pointer ${
                      isSelected ? 'metric-bar-teal' : 'surface-tile'
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 text-[11px] text-slate-400">
                        <span className="font-num font-bold text-teal-300">{topic.level}</span>
                        <span aria-hidden="true">·</span>
                        <span className="truncate">{topic.category}</span>
                        {topic.inReferenceChart && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="text-amber-300 font-medium">Temel Tablo</span>
                          </>
                        )}
                      </div>
                      <p className="text-sm font-bold text-white truncate mt-0.5">
                        {topic.title}
                      </p>
                      <p className="text-xs text-slate-400 truncate">{topic.turkishTitle}</p>
                    </div>
                    <ChevronRight
                      className={`w-4 h-4 shrink-0 ${
                        isSelected ? 'text-teal-300' : 'text-slate-500'
                      }`}
                    />
                  </button>
                );
              })}
            </aside>

            {/* Right Active Topic Detail + Interactive Matrix + Example Generator */}
            <div className="lg:col-span-8 space-y-5">
              {/* 1. Topic Explanation & Formula Card */}
              <section className="surface-panel rounded-[28px] p-5 sm:p-6 space-y-5">
                <div className="space-y-2">
                  <div className="flex flex-wrap items-center gap-2 text-xs text-slate-400">
                    <span className="font-num font-bold text-teal-300">
                      {activeTopic.level} · {CEFR_LABELS[activeTopic.level]}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>{activeTopic.category}</span>
                  </div>
                  <h2 className="text-xl sm:text-2xl font-bold text-white tracking-tight">
                    {activeTopic.title}{' '}
                    <span className="text-slate-300 font-medium">
                      — {activeTopic.turkishTitle}
                    </span>
                  </h2>
                  <p className="text-sm text-slate-300 leading-relaxed">
                    {activeTopic.summaryTr}
                  </p>
                </div>

                {/* Color-coded Formula Strip */}
                <div className="surface-inset rounded-[20px] p-4 space-y-3">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-slate-300">Yapı Formülü</span>
                    {activeTopic.auxiliaryInfoTr && (
                      <span className="text-xs font-medium text-teal-300">
                        {activeTopic.auxiliaryInfoTr}
                      </span>
                    )}
                  </div>
                  <p className="text-sm sm:text-base font-bold font-num text-white">
                    {activeTopic.formulaText}
                  </p>
                  <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1.5 pt-2 border-t border-white/[0.06] text-xs font-semibold">
                    {activeTopic.formulaSegments.map((seg, idx) => (
                      <React.Fragment key={`${seg.role}-${idx}`}>
                        {idx > 0 && seg.label !== ',' && (
                          <span className="text-slate-600">+</span>
                        )}
                        <span className={ROLE_TEXT_COLORS[seg.role]}>{seg.label}</span>
                      </React.Fragment>
                    ))}
                  </div>
                </div>

                {/* When to Use */}
                <div className="space-y-2.5">
                  <h3 className="text-sm font-bold text-white">Ne Zaman ve Nasıl Kullanılır?</h3>
                  <ul className="space-y-2">
                    {activeTopic.whenToUseTr.map((point, idx) => (
                      <li
                        key={idx}
                        className="text-sm text-slate-300 leading-relaxed flex items-start gap-2.5"
                      >
                        <span className="font-num text-xs font-bold text-teal-300 mt-1 shrink-0">
                          0{idx + 1}.
                        </span>
                        <span>{point}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                {/* Time Signals & Common Mistake */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 pt-1">
                  <div className="surface-inset rounded-[20px] p-4 space-y-1.5">
                    <span className="text-xs font-semibold text-sky-300 block">
                      İpucu Zaman İfadeleri
                    </span>
                    <p className="text-xs sm:text-sm text-slate-200 leading-relaxed">
                      {activeTopic.timeSignals.join(' · ')}
                    </p>
                  </div>

                  <div className="metric-bar-rose rounded-[20px] p-4 space-y-1.5">
                    <span className="text-xs font-semibold text-rose-200 inline-flex items-center gap-1.5">
                      <AlertCircle className="w-3.5 h-3.5" />
                      Dikkat Edilecek Nokta
                    </span>
                    <p className="text-xs sm:text-sm text-slate-100 leading-relaxed">
                      {activeTopic.commonMistakeTr}
                    </p>
                  </div>
                </div>
              </section>

              {/* 2. Pronoun & Positive / Negative / Question Table */}
              <section className="surface-panel rounded-[28px] p-5 sm:p-6 space-y-4">
                <div>
                  <h3 className="text-base font-bold text-white">
                    Zamirler ve Olumlu / Olumsuz / Soru Çekimleri
                  </h3>
                  <p className="text-xs text-slate-400 mt-0.5">
                    Her satırdaki ses ikonuna basarak İngilizce telaffuzu dinleyebilirsiniz.
                  </p>
                </div>

                <div className="space-y-3">
                  {activeTopic.pronounTable.map((row, idx) => (
                    <div
                      key={idx}
                      className="surface-tile rounded-[22px] p-4 space-y-3"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-white/[0.06]">
                        <span className="text-xs font-bold text-amber-300">{row.pronouns}</span>
                        <span className="text-xs font-num font-semibold text-rose-300">
                          → {row.verbForm}
                        </span>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                        {/* Olumlu */}
                        <div className="surface-inset rounded-[16px] p-3 space-y-1.5">
                          <div className="flex items-center justify-between">
                            <span className="text-[11px] font-semibold text-lime-300">
                              Olumlu
                            </span>
                            <button
                              type="button"
                              onClick={() => speakEnglish(row.positiveEn)}
                              aria-label="Olumlu cümleyi dinle"
                              className="w-8 h-8 rounded-full btn-circle flex items-center justify-center text-slate-300 hover:text-white cursor-pointer"
                            >
                              <Volume2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                          <p className="text-sm font-medium text-white leading-snug">
                            {row.positiveEn}
                          </p>
                          <p className="text-xs text-slate-400">{row.positiveTr}</p>
                        </div>

                        {/* Olumsuz */}
                        <div className="surface-inset rounded-[16px] p-3 space-y-1.5">
                          <div className="flex items-center justify-between">
                            <span className="text-[11px] font-semibold text-rose-300">
                              Olumsuz
                            </span>
                            <button
                              type="button"
                              onClick={() => speakEnglish(row.negativeEn)}
                              aria-label="Olumsuz cümleyi dinle"
                              className="w-8 h-8 rounded-full btn-circle flex items-center justify-center text-slate-300 hover:text-white cursor-pointer"
                            >
                              <Volume2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                          <p className="text-sm font-medium text-white leading-snug">
                            {row.negativeEn}
                          </p>
                          <p className="text-xs text-slate-400">{row.negativeTr}</p>
                        </div>

                        {/* Soru */}
                        <div className="surface-inset rounded-[16px] p-3 space-y-1.5">
                          <div className="flex items-center justify-between">
                            <span className="text-[11px] font-semibold text-sky-300">
                              Soru
                            </span>
                            <button
                              type="button"
                              onClick={() => speakEnglish(row.questionEn)}
                              aria-label="Soru cümlesini dinle"
                              className="w-8 h-8 rounded-full btn-circle flex items-center justify-center text-slate-300 hover:text-white cursor-pointer"
                            >
                              <Volume2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                          <p className="text-sm font-medium text-white leading-snug">
                            {row.questionEn}
                          </p>
                          <p className="text-xs text-slate-400">{row.questionTr}</p>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </section>

              {/* 3. On-Demand Simple & Clear Examples Generator */}
              <section className="surface-panel rounded-[28px] p-5 sm:p-6 space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div>
                    <h3 className="text-base font-bold text-white">
                      Talebe Göre Örnek Cümleler Oluştur
                    </h3>
                    <p className="text-xs text-slate-400 mt-0.5">
                      İstediğiniz konuyu veya durumu yazın; {activeTopic.title} ({activeTopic.level}) yapısında basit ve anlaşılır örnekler üretilsin.
                    </p>
                  </div>
                </div>

                <div className="space-y-3">
                  <div className="flex flex-col sm:flex-row gap-2.5">
                    <input
                      type="text"
                      maxLength={100}
                      value={contextPrompt}
                      onChange={(e) => setContextPrompt(e.target.value)}
                      placeholder="Örnek durumu yazın (örn: kahve içmek, tatil planı, iş görüşmesi...)"
                      className="flex-1 min-h-[46px] px-4 rounded-[18px] surface-inset text-sm text-slate-100 placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-teal-400/50"
                    />
                    <button
                      type="button"
                      disabled={generating}
                      onClick={() => handleGenerateExamples(false)}
                      className="min-h-[46px] px-5 rounded-[18px] btn-primary-soft disabled:opacity-55 text-sm font-bold inline-flex items-center justify-center gap-2 whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <RefreshCw className={`w-4 h-4 ${generating ? 'animate-spin' : ''}`} />
                      <span>
                        {generating ? 'Üretiliyor...' : 'Örnek Cümleler Oluştur'}
                      </span>
                    </button>
                  </div>

                  {/* Quick Theme Buttons + Polarity Focus Selector */}
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex flex-wrap items-center gap-2">
                      {QUICK_THEMES.map((theme) => (
                        <button
                          key={theme}
                          type="button"
                          onClick={() => setContextPrompt(theme)}
                          className={`min-h-[38px] px-3 rounded-[14px] text-xs font-medium transition-all cursor-pointer ${
                            contextPrompt === theme
                              ? 'metric-bar-teal text-teal-200'
                              : 'surface-tile text-slate-300'
                          }`}
                        >
                          {theme}
                        </button>
                      ))}
                    </div>

                    <div className="flex items-center gap-1 p-1 surface-inset rounded-[16px]">
                      {(
                        [
                          { key: 'mixed', label: 'Karışık' },
                          { key: 'positive', label: 'Olumlu' },
                          { key: 'negative', label: 'Olumsuz' },
                          { key: 'question', label: 'Soru' },
                        ] as { key: GrammarFocusType; label: string }[]
                      ).map((f) => (
                        <button
                          key={f.key}
                          type="button"
                          onClick={() => setFocusType(f.key)}
                          className={`min-h-[34px] px-3 rounded-[12px] text-xs font-semibold transition-all cursor-pointer ${
                            focusType === f.key
                              ? 'surface-tile text-white'
                              : 'text-slate-400 hover:text-slate-200'
                          }`}
                        >
                          {f.label}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                {genError && (
                  <div className="p-3.5 rounded-[18px] metric-bar-rose text-xs text-rose-200">
                    {genError}
                  </div>
                )}

                {activeExampleState?.note && (
                  <p className="text-xs text-amber-300">{activeExampleState.note}</p>
                )}

                {/* Rendered Examples */}
                <div className="space-y-3 pt-1">
                  {displayedExamples.map((ex, idx) => {
                    const meta = POLARITY_META[ex.polarity];
                    const PolarityIcon = meta.Icon;
                    return (
                      <div
                        key={`${ex.english}-${idx}`}
                        className="surface-tile rounded-[22px] p-4 space-y-2"
                      >
                        <div className="flex items-start justify-between gap-3">
                          <div className="space-y-1 min-w-0">
                            <div
                              className={`inline-flex items-center gap-1.5 text-xs font-semibold ${meta.colorClass}`}
                            >
                              <PolarityIcon className="w-3.5 h-3.5 shrink-0" />
                              <span>{meta.label}</span>
                            </div>
                            <p className="text-base font-bold text-white leading-snug">
                              {ex.english}
                            </p>
                            <p className="text-sm text-teal-300 font-medium">{ex.turkish}</p>
                          </div>

                          <button
                            type="button"
                            onClick={() => speakEnglish(ex.english)}
                            aria-label="Örnek cümleyi sesli dinle"
                            className="w-10 h-10 rounded-full btn-circle flex items-center justify-center text-slate-300 hover:text-white shrink-0 cursor-pointer"
                          >
                            <Volume2 className="w-4 h-4" />
                          </button>
                        </div>

                        <p className="text-xs text-slate-400 pt-2 border-t border-white/[0.06] leading-relaxed">
                          {ex.grammarNote}
                        </p>
                      </div>
                    );
                  })}
                </div>

                {/* Trigger CTA inside Examples Section */}
                <div className="pt-3 border-t border-white/[0.06] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <p className="text-sm font-bold text-white">
                      Bu Örneklerle Aktif Alıştırma Yap
                    </p>
                    <p className="text-xs text-slate-400 mt-0.5">
                      {activeTopic.title} konusuna özel boşluk doldurma ve soru-cevap panellerini açın.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={handleTogglePracticeArea}
                    className={`min-h-[46px] px-5 rounded-[18px] text-sm font-bold inline-flex items-center justify-center gap-2 whitespace-nowrap shrink-0 transition-all cursor-pointer ${
                      isPracticeOpen
                        ? 'metric-bar-teal text-teal-100'
                        : 'btn-primary-soft'
                    }`}
                  >
                    <ClipboardCheck className="w-4 h-4 shrink-0" />
                    <span>
                      {isPracticeOpen
                        ? 'Aktif Etkinliği Gizle'
                        : 'Aktif Etkinlik Yap (Boşluk Doldurma & Soru-Cevap)'}
                    </span>
                  </button>
                </div>
              </section>

              {/* 4. Active Interactive Practice Panels (Boşluk Doldurma + Soru-Cevap) */}
              {isPracticeOpen && (
                <section className="surface-panel rounded-[28px] p-5 sm:p-6 space-y-5">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div>
                      <div className="flex flex-wrap items-center gap-2 text-xs text-teal-300 font-semibold">
                        <span>Aktif Etkinlik Alanı</span>
                        <span aria-hidden="true">·</span>
                        <span className="font-num">{activeTopic.level}</span>
                        <span aria-hidden="true">·</span>
                        <span>{activeTopic.title}</span>
                      </div>
                      <h3 className="text-lg font-bold text-white mt-0.5">
                        Boşluk Doldurma ve Soru-Cevap Panelleri
                      </h3>
                    </div>

                    <div className="flex items-center gap-2 self-start sm:self-auto">
                      <button
                        type="button"
                        disabled={practiceLoading}
                        onClick={() => loadPracticeForTopic(true)}
                        className="min-h-[42px] px-4 rounded-[16px] surface-tile text-xs font-semibold text-slate-200 hover:text-white inline-flex items-center gap-2 cursor-pointer disabled:opacity-55"
                      >
                        <RefreshCw className={`w-3.5 h-3.5 ${practiceLoading ? 'animate-spin' : ''}`} />
                        <span>Yeni Etkinlik Üret</span>
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setPracticeOpenByTopic((prev) => ({ ...prev, [activeTopic.id]: false }))
                        }
                        aria-label="Aktif etkinlik alanını kapat"
                        className="w-10 h-10 rounded-full btn-circle flex items-center justify-center text-slate-300 hover:text-white cursor-pointer"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  {/* Panel Switcher */}
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-1 p-1 surface-inset rounded-[16px]">
                      {(
                        [
                          { key: 'all', label: 'Tüm Paneller' },
                          { key: 'blanks', label: 'Boşluk Doldurma' },
                          { key: 'qa', label: 'Soru - Cevap' },
                        ] as { key: 'all' | 'blanks' | 'qa'; label: string }[]
                      ).map((tab) => (
                        <button
                          key={tab.key}
                          type="button"
                          onClick={() => setActivePanelTab(tab.key)}
                          className={`min-h-[36px] px-3.5 rounded-[12px] text-xs font-semibold transition-all cursor-pointer ${
                            activePanelTab === tab.key
                              ? 'surface-tile text-white'
                              : 'text-slate-400 hover:text-slate-200'
                          }`}
                        >
                          {tab.label}
                        </button>
                      ))}
                    </div>

                    {activePractice && (
                      <span className="text-xs font-medium text-slate-400 font-num">
                        Yanıtlanan: {practiceStats.answered} / {practiceStats.total}
                      </span>
                    )}
                  </div>

                  {practiceError && (
                    <div className="p-3.5 rounded-[18px] metric-bar-rose text-xs text-rose-200">
                      {practiceError}
                    </div>
                  )}

                  {activePractice?.note && !practiceLoading && (
                    <p className="text-xs text-amber-300">{activePractice.note}</p>
                  )}

                  {practiceLoading ? (
                    <div className="surface-inset rounded-[22px] p-8 flex flex-col items-center justify-center gap-3 text-center">
                      <RefreshCw className="w-6 h-6 text-teal-300 animate-spin" />
                      <p className="text-sm font-semibold text-white">
                        {activeTopic.title} için boşluk doldurma ve soru-cevap etkinlikleri hazırlanıyor...
                      </p>
                      <p className="text-xs text-slate-400">
                        Seçili tema ve zaman kuralına göre sorular oluşturuluyor.
                      </p>
                    </div>
                  ) : activePractice ? (
                    <div className="space-y-6">
                      {/* Panel 1: Boşluk Doldurma */}
                      {(activePanelTab === 'all' || activePanelTab === 'blanks') && (
                        <div className="surface-inset rounded-[24px] p-4 sm:p-5 space-y-4">
                          <div className="flex items-center justify-between gap-2">
                            <div className="flex items-center gap-2">
                              <PenLine className="w-4 h-4 text-teal-300" />
                              <h4 className="text-sm font-bold text-white">
                                Panel 1 · Boşluk Doldurma
                              </h4>
                            </div>
                            <span className="text-xs text-slate-400 font-num">
                              {activePractice.fillBlanks.length} Soru
                            </span>
                          </div>

                          <div className="space-y-3.5">
                            {activePractice.fillBlanks.map((blank, idx) => {
                              const selected = activeBlankAnswers[blank.id];
                              const isCorrect =
                                selected?.trim().toLowerCase() === blank.answer.trim().toLowerCase();
                              const fullSentence = `${blank.sentenceBefore}${blank.answer}${blank.sentenceAfter}`;

                              return (
                                <div
                                  key={blank.id}
                                  className="surface-tile rounded-[20px] p-4 space-y-3"
                                >
                                  <div className="flex items-start justify-between gap-3">
                                    <div className="space-y-1 min-w-0">
                                      <div className="flex flex-wrap items-center gap-2 text-xs text-slate-400">
                                        <span className="font-num font-bold text-teal-300">
                                          0{idx + 1}.
                                        </span>
                                        <span>{blank.hintTr}</span>
                                      </div>

                                      <p className="text-base font-semibold text-white leading-relaxed pt-1">
                                        <span>{blank.sentenceBefore}</span>
                                        <span
                                          className={`inline-flex items-center px-2.5 py-0.5 mx-1 rounded-[10px] font-bold transition-colors ${
                                            isPracticeChecked
                                              ? isCorrect
                                                ? 'metric-bar-lime text-lime-200'
                                                : 'metric-bar-rose text-rose-200'
                                              : selected
                                                ? 'metric-bar-teal text-teal-200'
                                                : 'surface-inset text-amber-300'
                                          }`}
                                        >
                                          {selected || '_____'}
                                        </span>
                                        <span>{blank.sentenceAfter}</span>
                                      </p>
                                    </div>

                                    <button
                                      type="button"
                                      onClick={() => speakEnglish(fullSentence)}
                                      aria-label="Tamamlanmış cümleyi dinle"
                                      className="w-9 h-9 rounded-full btn-circle flex items-center justify-center text-slate-300 hover:text-white shrink-0 cursor-pointer"
                                    >
                                      <Volume2 className="w-4 h-4" />
                                    </button>
                                  </div>

                                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                                    {blank.options.map((opt) => {
                                      const isSelected = selected === opt;
                                      const isRightOpt =
                                        opt.trim().toLowerCase() === blank.answer.trim().toLowerCase();

                                      let btnStyle =
                                        'surface-inset text-slate-200 hover:text-white hover:bg-white/[0.06]';
                                      if (isPracticeChecked) {
                                        if (isRightOpt) {
                                          btnStyle = 'metric-bar-lime text-lime-100 font-bold';
                                        } else if (isSelected) {
                                          btnStyle = 'metric-bar-rose text-rose-100 font-semibold';
                                        } else {
                                          btnStyle = 'surface-inset text-slate-500';
                                        }
                                      } else if (isSelected) {
                                        btnStyle = 'metric-bar-teal text-teal-100 font-bold';
                                      }

                                      return (
                                        <button
                                          key={opt}
                                          type="button"
                                          disabled={isPracticeChecked}
                                          onClick={() => handleSelectBlankOption(blank.id, opt)}
                                          className={`min-h-[44px] px-3 rounded-[14px] text-xs sm:text-sm transition-all cursor-pointer disabled:cursor-default ${btnStyle}`}
                                        >
                                          {opt}
                                        </button>
                                      );
                                    })}
                                  </div>

                                  {isPracticeChecked && (
                                    <div
                                      className={`rounded-[16px] p-3 text-xs space-y-1 ${
                                        isCorrect ? 'metric-bar-lime' : 'metric-bar-rose'
                                      }`}
                                    >
                                      <div className="flex items-center gap-1.5 font-bold">
                                        {isCorrect ? (
                                          <>
                                            <CheckCircle2 className="w-4 h-4 text-lime-300 shrink-0" />
                                            <span className="text-lime-200">Doğru</span>
                                          </>
                                        ) : (
                                          <>
                                            <XCircle className="w-4 h-4 text-rose-300 shrink-0" />
                                            <span className="text-rose-200">
                                              Yanlış · Doğru cevap: {blank.answer}
                                            </span>
                                          </>
                                        )}
                                      </div>
                                      <p className="text-slate-100 leading-relaxed">
                                        {blank.explanationTr}
                                      </p>
                                    </div>
                                  )}
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      )}

                      {/* Panel 2: Soru - Cevap */}
                      {(activePanelTab === 'all' || activePanelTab === 'qa') && (
                        <div className="surface-inset rounded-[24px] p-4 sm:p-5 space-y-4">
                          <div className="flex items-center justify-between gap-2">
                            <div className="flex items-center gap-2">
                              <MessageSquareMore className="w-4 h-4 text-amber-300" />
                              <h4 className="text-sm font-bold text-white">
                                Panel 2 · Soru - Cevap
                              </h4>
                            </div>
                            <span className="text-xs text-slate-400 font-num">
                              {activePractice.qaItems.length} Soru
                            </span>
                          </div>

                          <div className="space-y-3.5">
                            {activePractice.qaItems.map((qa, idx) => {
                              const selected = activeQaAnswers[qa.id];
                              const isCorrect =
                                selected?.trim() === qa.correctAnswer.trim();

                              return (
                                <div
                                  key={qa.id}
                                  className="surface-tile rounded-[20px] p-4 space-y-3"
                                >
                                  <div className="flex items-start justify-between gap-3">
                                    <div className="space-y-1 min-w-0">
                                      <div className="flex flex-wrap items-center gap-2 text-xs text-slate-400">
                                        <span className="font-num font-bold text-amber-300">
                                          0{idx + 1}.
                                        </span>
                                        <span>{qa.promptTr}</span>
                                      </div>
                                      <p className="text-base font-bold text-white leading-snug pt-0.5">
                                        {qa.question}
                                      </p>
                                    </div>

                                    <button
                                      type="button"
                                      onClick={() => speakEnglish(qa.question)}
                                      aria-label="Soruyu sesli dinle"
                                      className="w-9 h-9 rounded-full btn-circle flex items-center justify-center text-slate-300 hover:text-white shrink-0 cursor-pointer"
                                    >
                                      <Volume2 className="w-4 h-4" />
                                    </button>
                                  </div>

                                  <div className="space-y-2">
                                    {qa.options.map((opt, optIdx) => {
                                      const isSelected = selected === opt;
                                      const isRightOpt =
                                        opt.trim() === qa.correctAnswer.trim();
                                      const letter = String.fromCharCode(65 + optIdx);

                                      let optStyle =
                                        'surface-inset text-slate-200 hover:text-white hover:bg-white/[0.06]';
                                      if (isPracticeChecked) {
                                        if (isRightOpt) {
                                          optStyle = 'metric-bar-lime text-lime-100 font-semibold';
                                        } else if (isSelected) {
                                          optStyle = 'metric-bar-rose text-rose-100 font-semibold';
                                        } else {
                                          optStyle = 'surface-inset text-slate-500';
                                        }
                                      } else if (isSelected) {
                                        optStyle = 'metric-bar-teal text-teal-100 font-semibold';
                                      }

                                      return (
                                        <button
                                          key={opt}
                                          type="button"
                                          disabled={isPracticeChecked}
                                          onClick={() => handleSelectQaOption(qa.id, opt)}
                                          className={`w-full min-h-[44px] px-4 py-2.5 rounded-[16px] text-left text-xs sm:text-sm flex items-center justify-between gap-3 transition-all cursor-pointer disabled:cursor-default ${optStyle}`}
                                        >
                                          <span className="flex items-center gap-2.5 min-w-0">
                                            <span className="font-num text-xs font-bold text-slate-400 shrink-0">
                                              {letter}.
                                            </span>
                                            <span>{opt}</span>
                                          </span>
                                          {isPracticeChecked && isRightOpt && (
                                            <CheckCircle2 className="w-4 h-4 text-lime-300 shrink-0" />
                                          )}
                                          {isPracticeChecked && isSelected && !isRightOpt && (
                                            <XCircle className="w-4 h-4 text-rose-300 shrink-0" />
                                          )}
                                        </button>
                                      );
                                    })}
                                  </div>

                                  {isPracticeChecked && (
                                    <div
                                      className={`rounded-[16px] p-3 text-xs space-y-1 ${
                                        isCorrect ? 'metric-bar-lime' : 'metric-bar-rose'
                                      }`}
                                    >
                                      <div className="flex items-center gap-1.5 font-bold">
                                        {isCorrect ? (
                                          <>
                                            <CheckCircle2 className="w-4 h-4 text-lime-300 shrink-0" />
                                            <span className="text-lime-200">Doğru Yanıt</span>
                                          </>
                                        ) : (
                                          <>
                                            <XCircle className="w-4 h-4 text-rose-300 shrink-0" />
                                            <span className="text-rose-200">
                                              Yanlış · Doğru yanıt: {qa.correctAnswer}
                                            </span>
                                          </>
                                        )}
                                      </div>
                                      <p className="text-slate-100 leading-relaxed">
                                        {qa.explanationTr}
                                      </p>
                                    </div>
                                  )}
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      )}

                      {/* Evaluation & Score Bar */}
                      {!isPracticeChecked ? (
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1">
                          <p className="text-xs text-slate-400">
                            {practiceStats.answered === practiceStats.total
                              ? 'Tüm sorular yanıtlandı, cevaplarınızı kontrol edebilirsiniz.'
                              : `Şimdiye kadar ${practiceStats.answered} / ${practiceStats.total} soru yanıtlandı.`}
                          </p>
                          <button
                            type="button"
                            disabled={practiceStats.answered === 0}
                            onClick={() =>
                              setPracticeCheckedByTopic((prev) => ({
                                ...prev,
                                [activeTopic.id]: true,
                              }))
                            }
                            className="min-h-[46px] px-6 rounded-[18px] btn-primary-soft disabled:opacity-50 text-sm font-bold inline-flex items-center justify-center gap-2 cursor-pointer"
                          >
                            <CheckCircle2 className="w-4 h-4" />
                            <span>Cevapları Kontrol Et</span>
                          </button>
                        </div>
                      ) : (
                        <div
                          className={`rounded-[22px] p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 ${
                            practiceStats.score >= 70
                              ? 'metric-bar-lime'
                              : practiceStats.score >= 40
                                ? 'metric-bar-teal'
                                : 'metric-bar-rose'
                          }`}
                        >
                          <div className="space-y-1">
                            <p className="text-xs font-semibold text-slate-200">
                              Etkinlik Sonucu · {activeTopic.title}
                            </p>
                            <p className="text-xl font-bold font-num text-white">
                              %{practiceStats.score} Başarı · {practiceStats.correct} /{' '}
                              {practiceStats.total} Doğru
                            </p>
                          </div>

                          <div className="flex flex-wrap items-center gap-2.5">
                            <button
                              type="button"
                              onClick={handleResetPracticeAttempt}
                              className="min-h-[42px] px-4 rounded-[16px] surface-tile text-xs font-semibold text-white inline-flex items-center gap-2 cursor-pointer"
                            >
                              <RotateCcw className="w-3.5 h-3.5" />
                              <span>Tekrar Dene</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => loadPracticeForTopic(true)}
                              className="min-h-[42px] px-4 rounded-[16px] btn-primary-soft text-xs font-bold inline-flex items-center gap-2 cursor-pointer"
                            >
                              <RefreshCw className="w-3.5 h-3.5" />
                              <span>Yeni Etkinlik Üret</span>
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  ) : null}
                </section>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
