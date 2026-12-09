import React from 'react';
import { BookMarked, Volume2, X } from 'lucide-react';
import { WordLookupResult } from '../types.ts';

interface WordPopupModalProps {
  word: string;
  loading: boolean;
  result: WordLookupResult | null;
  error: string | null;
  onClose: () => void;
}

export const WordPopupModal: React.FC<WordPopupModalProps> = ({
  word,
  loading,
  result,
  error,
  onClose,
}) => {
  const speakWord = () => {
    if ('speechSynthesis' in window) {
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(result?.word || word);
      utterance.lang = 'en-US';
      utterance.rate = 0.9;
      window.speechSynthesis.speak(utterance);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/65 backdrop-blur-sm"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={`${word} kelime anlamı`}
    >
      <div
        className="w-full sm:max-w-lg surface-panel rounded-t-[32px] sm:rounded-[28px] max-h-[85vh] flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Drag handle for mobile */}
        <div className="sm:hidden pt-3 pb-1 flex justify-center">
          <div className="w-10 h-1.5 bg-slate-600 rounded-full" />
        </div>

        {/* Header */}
        <div className="flex items-start justify-between gap-4 px-6 pt-3 sm:pt-6 pb-4 border-b border-white/[0.06]">
          <div className="min-w-0">
            <div className="flex items-center gap-3">
              <h2 className="text-2xl font-bold text-white tracking-tight truncate">
                {result?.word || word}
              </h2>
              <button
                type="button"
                onClick={speakWord}
                aria-label="Kelimeyi sesli dinle"
                className="w-10 h-10 rounded-full btn-circle flex items-center justify-center text-sky-300 cursor-pointer shrink-0"
              >
                <Volume2 className="w-4 h-4" />
              </button>
            </div>
            {result && (
              <div className="flex items-center gap-2 text-xs text-slate-400 mt-1">
                <span>{result.partOfSpeech}</span>
                {result.phonetic && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="font-num">{result.phonetic}</span>
                  </>
                )}
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Kapat"
            className="w-11 h-11 rounded-full btn-circle flex items-center justify-center text-slate-300 hover:text-white cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="px-6 py-5 overflow-y-auto space-y-5">
          {loading && (
            <div className="py-10 text-center space-y-3">
              <div className="w-7 h-7 border-2 border-teal-400 border-t-transparent rounded-full animate-spin mx-auto" />
              <p className="text-sm text-slate-300">
                Cümle bağlamı ve Türkçe anlamları analiz ediliyor...
              </p>
            </div>
          )}

          {error && !loading && (
            <div className="p-4 rounded-2xl bg-rose-500/15 border border-rose-400/30 text-sm text-rose-200">
              {error}
            </div>
          )}

          {result && !loading && (
            <>
              {/* 1. Contextual meaning in current story */}
              <section className="p-4 rounded-2xl metric-bar-teal space-y-2">
                <p className="text-xs font-semibold text-teal-300">
                  1. Bu Hikâyedeki Anlamı
                </p>
                <p className="text-lg font-bold text-white">
                  {result.contextualTurkish}
                </p>
                {result.storySentence && (
                  <p className="text-sm font-reading italic text-slate-200 pt-2 border-t border-white/10">
                    “{result.storySentence}”
                  </p>
                )}
              </section>

              {/* 2. Other meanings in different sentences */}
              <section className="space-y-3">
                <p className="text-xs font-semibold text-slate-400">
                  2. Farklı Bağlamlardaki Diğer Türkçe Karşılıkları
                </p>

                {result.otherMeanings.length === 0 ? (
                  <p className="text-sm text-slate-400">
                    Bu kelime genellikle aynı temel anlamda kullanılır.
                  </p>
                ) : (
                  <div className="space-y-2.5">
                    {result.otherMeanings.map((meaning, idx) => (
                      <div key={idx} className="p-4 rounded-2xl surface-tile space-y-1.5">
                        <div className="flex items-baseline justify-between gap-2">
                          <span className="text-sm font-bold text-white">
                            {meaning.turkish}
                          </span>
                          <span className="text-xs text-sky-300 shrink-0">
                            {meaning.contextLabel}
                          </span>
                        </div>
                        <p className="text-sm text-slate-200 font-reading">
                          {meaning.englishExample}
                        </p>
                        <p className="text-xs text-slate-400">
                          {meaning.turkishTranslation}
                        </p>
                      </div>
                    ))}
                  </div>
                )}
              </section>

              <div className="flex items-center gap-2 text-xs text-slate-400 pt-1">
                <BookMarked className="w-4 h-4 text-teal-400 shrink-0" />
                <span>“İncelenen Kelimeler” listenize kaydedildi.</span>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
};
