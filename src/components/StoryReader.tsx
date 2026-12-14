import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  HelpCircle,
  RotateCcw,
  Share2,
  Volume2,
  XCircle,
} from 'lucide-react';
import {
  Story,
  StudyGroup,
  UserProfile,
  WordLookupResult,
} from '../types.ts';
import {
  lookupWord,
  sendGroupMessage,
  submitStoryAnswers,
  SubmitStoryResponse,
} from '../services/api.ts';
import { WordPopupModal } from './WordPopupModal.tsx';

interface StoryReaderProps {
  story: Story;
  user: UserProfile;
  groups: StudyGroup[];
  notice?: string | null;
  onBack: () => void;
  onUserUpdated: (user: UserProfile) => void;
  onSharedToGroup: (groupId: string) => void;
}

function extractSentenceForWord(paragraph: string, charIndex: number): string {
  const sentences = paragraph.match(/[^.!?]+[.!?]*/g) || [paragraph];
  let cursor = 0;
  for (const s of sentences) {
    const start = cursor;
    const end = cursor + s.length;
    if (charIndex >= start && charIndex <= end) {
      return s.trim();
    }
    cursor = end;
  }
  return paragraph.trim();
}

export const StoryReader: React.FC<StoryReaderProps> = ({
  story,
  user,
  groups,
  notice,
  onBack,
  onUserUpdated,
  onSharedToGroup,
}) => {
  const [blankAnswers, setBlankAnswers] = useState<Record<string, string>>({});
  const [activeBlankId, setActiveBlankId] = useState<string | null>(
    story.fillBlanks[0]?.id ?? null
  );
  const [compAnswers, setCompAnswers] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [result, setResult] = useState<SubmitStoryResponse | null>(null);

  const [popupWord, setPopupWord] = useState<string | null>(null);
  const [lookupLoading, setLookupLoading] = useState(false);
  const [lookupResult, setLookupResult] = useState<WordLookupResult | null>(null);
  const [lookupError, setLookupError] = useState<string | null>(null);

  const [shareOpen, setShareOpen] = useState(false);
  const [shareNote, setShareNote] = useState('');
  const [sharingGroupId, setSharingGroupId] = useState<string>(
    user.joinedGroupIds[0] || ''
  );
  const [shareDone, setShareDone] = useState(false);

  const targetWordSet = useMemo(() => {
    return new Set(story.targetWords.map((tw) => tw.word.toLowerCase()));
  }, [story.targetWords]);

  const wordBank = useMemo(() => {
    const set = new Set<string>();
    story.fillBlanks.forEach((fb) => {
      set.add(fb.answer);
      fb.options.forEach((o) => set.add(o));
    });
    return Array.from(set).sort((a, b) => a.localeCompare(b));
  }, [story.fillBlanks]);

  const handleWordClick = async (rawToken: string, paragraph: string, charOffset: number) => {
    const clean = rawToken.replace(/[^a-zA-Z'-]/g, '');
    if (!clean || clean.length < 2) return;

    const sentence = extractSentenceForWord(paragraph, charOffset);
    setPopupWord(clean);
    setLookupLoading(true);
    setLookupResult(null);
    setLookupError(null);

    try {
      const res = await lookupWord({
        word: clean,
        sentence,
        storyId: story.id,
        storyTitle: story.title,
        level: story.level,
      });
      setLookupResult(res.lookup);
      if (res.user) {
        onUserUpdated(res.user);
      }
    } catch (err) {
      setLookupError(err instanceof Error ? err.message : 'Kelime anlamı alınamadı.');
    } finally {
      setLookupLoading(false);
    }
  };

  const speakStory = () => {
    if ('speechSynthesis' in window) {
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(story.paragraphs.join(' '));
      utterance.lang = 'en-US';
      const rates = { A1: 0.85, A2: 0.9, B1: 0.94, B2: 0.97, C1: 1.0, C2: 1.0 };
      utterance.rate = rates[story.level] ?? 0.95;
      window.speechSynthesis.speak(utterance);
    }
  };

  const handleWordBankPick = (word: string) => {
    if (result) return;
    const targetId =
      activeBlankId ||
      story.fillBlanks.find((fb) => !blankAnswers[fb.id])?.id ||
      story.fillBlanks[0]?.id;
    if (!targetId) return;

    const updated = { ...blankAnswers, [targetId]: word };
    setBlankAnswers(updated);

    const nextUnanswered = story.fillBlanks.find(
      (fb) => fb.id !== targetId && !updated[fb.id]
    );
    if (nextUnanswered) {
      setActiveBlankId(nextUnanswered.id);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setSubmitError(null);
    try {
      const res = await submitStoryAnswers(story.id, blankAnswers, compAnswers);
      setResult(res);
      onUserUpdated(res.user);
      setShareNote(
        `"${story.title}" (${story.level}) hikâyesini ${res.score}/100 puanla tamamladım!`
      );
    } catch (err) {
      setSubmitError(err instanceof Error ? err.message : 'Değerlendirme yapılamadı.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleReset = () => {
    setBlankAnswers({});
    setCompAnswers({});
    setResult(null);
    setShareDone(false);
    setActiveBlankId(story.fillBlanks[0]?.id ?? null);
  };

  const handleShareScore = async () => {
    if (!sharingGroupId || !result) return;
    try {
      await sendGroupMessage(sharingGroupId, {
        text:
          shareNote.trim() ||
          `"${story.title}" hikâyesinden ${result.score}/100 puan aldım!`,
        type: 'story_share',
        sharedStory: {
          storyId: story.id,
          storyTitle: story.title,
          level: story.level,
          score: result.score,
        },
      });
      setShareDone(true);
      setShareOpen(false);
      onSharedToGroup(sharingGroupId);
    } catch {
      // ignore
    }
  };

  const joinedGroups = groups.filter((g) => user.joinedGroupIds.includes(g.id));

  return (
    <div className="space-y-6 pb-8">
      {/* Top reader bar with circular tactile buttons */}
      <div className="flex items-center justify-between gap-4">
        <button
          type="button"
          onClick={() => {
            if ('speechSynthesis' in window) window.speechSynthesis.cancel();
            onBack();
          }}
          className="inline-flex items-center gap-3 text-sm font-medium text-slate-300 hover:text-white transition-colors cursor-pointer"
        >
          <span className="w-11 h-11 rounded-full btn-circle flex items-center justify-center text-white">
            <ArrowLeft className="w-4 h-4" />
          </span>
          <span>Hikâyelere Dön</span>
        </button>

        <button
          type="button"
          onClick={speakStory}
          className="min-h-[44px] inline-flex items-center gap-2.5 px-4 py-2 rounded-full btn-circle text-xs font-semibold text-slate-200 cursor-pointer"
        >
          <Volume2 className="w-4 h-4 text-sky-300" />
          <span>Metni Dinle</span>
        </button>
      </div>

      {notice && (
        <div className="p-3.5 rounded-2xl bg-amber-500/15 border border-amber-400/30 text-xs text-amber-200 leading-relaxed">
          {notice}
        </div>
      )}

      {/* Main 2-column responsive layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Reading Passage */}
        <article className="lg:col-span-7 surface-panel rounded-[28px] p-5 sm:p-8 space-y-5">
          <header className="space-y-2 pb-4 border-b border-white/[0.06]">
            <div className="flex items-center gap-2 text-xs text-slate-400">
              <span className="font-semibold text-teal-300">{story.level} Seviyesi</span>
              <span aria-hidden="true">·</span>
              <span>{story.category}</span>
              <span aria-hidden="true">·</span>
              <span className="font-num">{story.estimatedMinutes} dk okuma</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-bold text-white text-balance">
              {story.title}
            </h1>
            <p className="text-xs text-slate-400">
              Altı çizili hedef kelimelere veya herhangi bir kelimeye dokunarak bağlama duyarlı Türkçe anlamlarını görün.
            </p>
          </header>

          <div className="space-y-5 font-reading text-[17px] leading-[1.9] text-slate-100">
            {story.paragraphs.map((paragraph, pIdx) => {
              let offset = 0;
              const tokens = paragraph.split(/(\s+)/);
              return (
                <p key={pIdx}>
                  {tokens.map((token, tIdx) => {
                    const currentOffset = offset;
                    offset += token.length;
                    if (/^\s+$/.test(token)) {
                      return <span key={tIdx}>{token}</span>;
                    }
                    const bare = token.replace(/[^a-zA-Z'-]/g, '').toLowerCase();
                    const isTarget = targetWordSet.has(bare);
                    if (!bare || bare.length < 2) {
                      return <span key={tIdx}>{token}</span>;
                    }
                    return (
                      <button
                        key={tIdx}
                        type="button"
                        onClick={() => handleWordClick(token, paragraph, currentOffset)}
                        className={`inline text-left rounded-md px-0.5 -mx-0.5 transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-teal-400 ${
                          isTarget
                            ? 'underline decoration-teal-400/80 decoration-2 underline-offset-4 font-medium text-white hover:bg-teal-400/15'
                            : 'hover:bg-white/10'
                        }`}
                      >
                        {token}
                      </button>
                    );
                  })}
                </p>
              );
            })}
          </div>

          {/* Target words quick index */}
          <div className="pt-4 border-t border-white/[0.06] space-y-3">
            <p className="text-xs font-semibold text-slate-400">
              Hedef Kelimeler ({story.targetWords.length}) — Dokun ve Keşfet
            </p>
            <div className="flex flex-wrap gap-2">
              {story.targetWords.map((tw) => (
                <button
                  key={tw.word}
                  type="button"
                  onClick={() => {
                    setPopupWord(tw.word);
                    setLookupLoading(false);
                    setLookupError(null);
                    setLookupResult({
                      word: tw.word,
                      partOfSpeech: tw.partOfSpeech,
                      phonetic: tw.phonetic,
                      contextualTurkish: tw.contextualTurkish,
                      storySentence: tw.storySentence,
                      otherMeanings: tw.otherMeanings,
                      source: 'story',
                    });
                    lookupWord({
                      word: tw.word,
                      sentence: tw.storySentence,
                      storyId: story.id,
                      storyTitle: story.title,
                      level: story.level,
                    })
                      .then((res) => {
                        if (res.user) onUserUpdated(res.user);
                      })
                      .catch(() => {});
                  }}
                  className="min-h-[38px] px-3.5 py-1.5 rounded-xl surface-tile text-xs font-medium text-slate-100 hover:text-teal-300 cursor-pointer"
                >
                  {tw.word}
                </button>
              ))}
            </div>
          </div>
        </article>

        {/* Right column: Fill-in-the-blank & 100-Point Scoring */}
        <div className="lg:col-span-5 space-y-5">
          {result && (
            <section className="surface-panel rounded-[28px] p-5 sm:p-6 space-y-4">
              <div className="flex items-center justify-between gap-4">
                <div>
                  <p className="text-xs font-medium text-slate-400">Değerlendirme Sonucu</p>
                  <div className="flex items-baseline gap-2 mt-1">
                    <span className="text-4xl font-bold font-num text-lime-300">
                      {result.score}
                    </span>
                    <span className="text-sm font-medium text-slate-400">/ 100 Puan</span>
                  </div>
                </div>
                <div className="text-right">
                  <p className="text-xs text-slate-400">Boşluk Doğruluğu</p>
                  <p className="text-lg font-bold font-num text-white">
                    {result.correctBlanks} / {result.totalBlanks}
                  </p>
                </div>
              </div>

              <div className="w-full h-2.5 surface-inset rounded-full overflow-hidden">
                <div
                  className={`h-full transition-all duration-300 rounded-full ${
                    result.score >= 70
                      ? 'bg-gradient-to-r from-teal-400 to-lime-400'
                      : 'bg-gradient-to-r from-amber-400 to-rose-400'
                  }`}
                  style={{ width: `${result.score}%` }}
                />
              </div>

              <div className="flex flex-wrap gap-2.5 pt-1">
                {joinedGroups.length > 0 && !shareDone && (
                  <button
                    type="button"
                    onClick={() => setShareOpen(!shareOpen)}
                    className="flex-1 min-h-[46px] inline-flex items-center justify-center gap-2 px-4 py-2 rounded-2xl btn-primary-soft text-xs font-bold cursor-pointer"
                  >
                    <Share2 className="w-4 h-4" />
                    <span>Gruba Puanı Paylaş</span>
                  </button>
                )}
                {shareDone && (
                  <div className="flex-1 min-h-[46px] inline-flex items-center justify-center gap-2 px-4 py-2 rounded-2xl metric-bar-teal text-teal-200 text-xs font-semibold">
                    <CheckCircle2 className="w-4 h-4" />
                    <span>Grupta Paylaşıldı</span>
                  </div>
                )}
                <button
                  type="button"
                  onClick={handleReset}
                  className="min-h-[46px] inline-flex items-center justify-center gap-2 px-4 py-2 rounded-2xl surface-tile text-slate-200 text-xs font-semibold cursor-pointer"
                >
                  <RotateCcw className="w-4 h-4" />
                  <span>Tekrar Çöz</span>
                </button>
              </div>

              {shareOpen && joinedGroups.length > 0 && (
                <div className="pt-3 border-t border-white/[0.06] space-y-2.5">
                  <label className="block text-xs font-medium text-slate-300">
                    Paylaşılacak Grup
                  </label>
                  <select
                    value={sharingGroupId}
                    onChange={(e) => setSharingGroupId(e.target.value)}
                    className="w-full min-h-[44px] px-3.5 rounded-2xl surface-inset text-sm text-white"
                  >
                    {joinedGroups.map((g) => (
                      <option key={g.id} value={g.id} className="bg-[#21252e]">
                        {g.name}
                      </option>
                    ))}
                  </select>
                  <input
                    type="text"
                    value={shareNote}
                    onChange={(e) => setShareNote(e.target.value)}
                    placeholder="Grup mesajınız..."
                    className="w-full min-h-[44px] px-3.5 rounded-2xl surface-inset text-sm text-white"
                  />
                  <button
                    type="button"
                    onClick={handleShareScore}
                    className="w-full min-h-[44px] rounded-2xl btn-primary-soft text-xs font-bold cursor-pointer"
                  >
                    Gönder ve Paylaş
                  </button>
                </div>
              )}
            </section>
          )}

          {/* Exercise Form */}
          <form
            onSubmit={handleSubmit}
            className="surface-panel rounded-[28px] p-5 sm:p-6 space-y-5"
          >
            <div className="space-y-1">
              <h2 className="text-lg font-bold text-white">
                Boşluk Doldurma Etkinliği
              </h2>
              <p className="text-xs text-slate-400">
                Her boşluğa uygun kelimeyi yazın veya kelime bankasından dokunarak seçin.
              </p>
            </div>

            {!result && (
              <div className="p-4 rounded-2xl surface-inset space-y-2.5">
                <p className="text-xs font-medium text-slate-300">
                  Kelime Bankası (Aktif boşluğa eklemek için dokunun)
                </p>
                <div className="flex flex-wrap gap-2">
                  {wordBank.map((w) => (
                    <button
                      key={w}
                      type="button"
                      onClick={() => handleWordBankPick(w)}
                      className="min-h-[36px] px-3 py-1 rounded-xl surface-tile text-xs font-medium text-slate-100 hover:text-teal-300 cursor-pointer"
                    >
                      {w}
                    </button>
                  ))}
                </div>
              </div>
            )}

            <div className="space-y-3.5">
              {story.fillBlanks.map((fb, idx) => {
                const resItem = result?.blankResults.find((r) => r.id === fb.id);
                const val = blankAnswers[fb.id] || '';
                const isActive = activeBlankId === fb.id && !result;

                return (
                  <div
                    key={fb.id}
                    onClick={() => !result && setActiveBlankId(fb.id)}
                    className={`p-4 rounded-2xl transition-all space-y-3 ${
                      resItem
                        ? resItem.isCorrect
                          ? 'metric-bar-lime'
                          : 'metric-bar-rose'
                        : isActive
                          ? 'metric-bar-teal'
                          : 'surface-tile'
                    }`}
                  >
                    <p className="text-sm text-slate-100 leading-relaxed">
                      <span className="font-num font-semibold text-slate-400 mr-1.5">
                        {idx + 1}.
                      </span>
                      <span>{fb.sentenceBefore}</span>
                      <input
                        type="text"
                        disabled={Boolean(result)}
                        value={val}
                        onFocus={() => setActiveBlankId(fb.id)}
                        onChange={(e) =>
                          setBlankAnswers((prev) => ({
                            ...prev,
                            [fb.id]: e.target.value,
                          }))
                        }
                        placeholder="kelime..."
                        aria-label={`${idx + 1}. boşluk`}
                        className="inline-block w-28 sm:w-32 mx-1 px-2.5 py-1 text-center font-semibold text-sm border-b-2 border-teal-400 surface-inset rounded-lg text-white focus:outline-none"
                      />
                      <span>{fb.sentenceAfter}</span>
                    </p>

                    {!result && (
                      <div className="flex flex-wrap gap-1.5">
                        {fb.options.map((opt) => (
                          <button
                            key={opt}
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setBlankAnswers((prev) => ({ ...prev, [fb.id]: opt }));
                            }}
                            className={`min-h-[36px] px-3 py-1 rounded-xl text-xs font-medium transition-all cursor-pointer ${
                              val.toLowerCase() === opt.toLowerCase()
                                ? 'btn-primary-soft font-bold'
                                : 'surface-inset text-slate-300 hover:text-white'
                            }`}
                          >
                            {opt}
                          </button>
                        ))}
                      </div>
                    )}

                    {resItem && (
                      <div className="pt-2 border-t border-white/10 space-y-1 text-xs">
                        <div className="flex items-center gap-1.5 font-semibold">
                          {resItem.isCorrect ? (
                            <>
                              <CheckCircle2 className="w-4 h-4 text-lime-300 shrink-0" />
                              <span className="text-lime-200">Doğru cevap</span>
                            </>
                          ) : (
                            <>
                              <XCircle className="w-4 h-4 text-rose-300 shrink-0" />
                              <span className="text-rose-200">
                                Doğru cevap: <strong className="text-white">{resItem.correctAnswer}</strong>
                              </span>
                            </>
                          )}
                        </div>
                        <p className="text-slate-300">{resItem.explanationTr}</p>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            {story.comprehension.length > 0 && (
              <div className="pt-4 border-t border-white/[0.06] space-y-3">
                <div className="flex items-center gap-2">
                  <HelpCircle className="w-4 h-4 text-sky-300" />
                  <h3 className="text-sm font-bold text-white">
                    Okuduğunu Anlama Soruları (Ek Pratik)
                  </h3>
                </div>

                {story.comprehension.map((cq, cIdx) => {
                  const compRes = result?.compResults.find((r) => r.id === cq.id);
                  const picked = compAnswers[cq.id] || '';
                  return (
                    <div
                      key={cq.id}
                      className="p-4 rounded-2xl surface-inset space-y-3"
                    >
                      <p className="text-sm font-medium text-slate-100">
                        {cIdx + 1}. {cq.question}
                      </p>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        {cq.options.map((opt) => (
                          <button
                            key={opt}
                            type="button"
                            disabled={Boolean(result)}
                            onClick={() =>
                              setCompAnswers((prev) => ({ ...prev, [cq.id]: opt }))
                            }
                            className={`min-h-[40px] px-3 py-1.5 rounded-xl text-left text-xs font-medium transition-all cursor-pointer ${
                              picked === opt
                                ? 'btn-primary-soft font-bold'
                                : 'surface-tile text-slate-200'
                            }`}
                          >
                            {opt}
                          </button>
                        ))}
                      </div>
                      {compRes && (
                        <div className="text-xs pt-1 space-y-0.5">
                          <p
                            className={`font-semibold ${
                              compRes.isCorrect ? 'text-lime-300' : 'text-rose-300'
                            }`}
                          >
                            {compRes.isCorrect
                              ? 'Doğru'
                              : `Doğru cevap: ${compRes.correctAnswer}`}
                          </p>
                          <p className="text-slate-300">{compRes.explanationTr}</p>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}

            {submitError && (
              <p className="text-xs text-rose-300 font-medium">{submitError}</p>
            )}

            {!result && (
              <button
                type="submit"
                disabled={submitting}
                className="w-full min-h-[48px] rounded-2xl btn-primary-soft font-bold text-sm disabled:opacity-60 cursor-pointer"
              >
                {submitting ? 'Puanlanıyor...' : 'Testi Tamamla ve Puanla (0–100)'}
              </button>
            )}
          </form>
        </div>
      </div>

      {popupWord && (
        <WordPopupModal
          word={popupWord}
          loading={lookupLoading}
          result={lookupResult}
          error={lookupError}
          onClose={() => setPopupWord(null)}
        />
      )}
    </div>
  );
};
