import React, { useState } from 'react';
import { BookMarked, ChevronRight, Search } from 'lucide-react';
import { StudiedWord, WordLookupResult } from '../types.ts';
import { WordPopupModal } from './WordPopupModal.tsx';

interface VocabularyViewProps {
  studiedWords: StudiedWord[];
  onGoToRead: () => void;
}

export const VocabularyView: React.FC<VocabularyViewProps> = ({
  studiedWords,
  onGoToRead,
}) => {
  const [query, setQuery] = useState('');
  const [selectedWord, setSelectedWord] = useState<StudiedWord | null>(null);

  const filtered = studiedWords.filter((w) => {
    const q = query.trim().toLowerCase();
    if (!q) return true;
    return (
      w.word.toLowerCase().includes(q) ||
      w.contextualTurkish.toLowerCase().includes(q) ||
      w.storyTitle.toLowerCase().includes(q)
    );
  });

  const modalResult: WordLookupResult | null = selectedWord
    ? {
        word: selectedWord.word,
        partOfSpeech: selectedWord.partOfSpeech,
        contextualTurkish: selectedWord.contextualTurkish,
        storySentence: '',
        otherMeanings: selectedWord.otherMeanings,
        source: 'cache',
      }
    : null;

  return (
    <div className="space-y-6 pb-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white tracking-tight">
            İncelenen Kelimeler
          </h1>
          <p className="text-xs text-slate-400 mt-1">
            Okuma sırasında dokunduğunuz kelimeler, hikâye anlamları ve diğer kullanımlarıyla burada saklanır.
          </p>
        </div>

        <div className="relative w-full sm:w-72">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Kelime veya anlam ara..."
            className="w-full min-h-[46px] pl-10 pr-4 rounded-[18px] surface-inset text-sm text-slate-100 placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-teal-400/50"
          />
        </div>
      </div>

      {studiedWords.length === 0 ? (
        <div className="surface-panel rounded-[28px] p-8 sm:p-10 text-center space-y-5">
          <div className="w-14 h-14 rounded-full btn-circle flex items-center justify-center mx-auto">
            <BookMarked className="w-6 h-6 text-teal-300" />
          </div>
          <div className="space-y-1.5">
            <h2 className="text-lg font-bold text-white">
              Henüz kelime incelemediniz
            </h2>
            <p className="text-sm text-slate-400 max-w-md mx-auto leading-relaxed">
              Bir okuma parçasını açın ve bilmediğiniz kelimelere dokunun. Bağlama uygun Türkçe anlamları otomatik olarak buraya kaydedilecektir.
            </p>
          </div>
          <button
            type="button"
            onClick={onGoToRead}
            className="min-h-[46px] px-6 py-2.5 rounded-[18px] btn-primary-soft text-sm font-bold cursor-pointer"
          >
            Okuma Parçalarına Git
          </button>
        </div>
      ) : filtered.length === 0 ? (
        <div className="surface-panel rounded-[28px] p-8 text-center text-sm text-slate-400">
          Aramanızla eşleşen kelime bulunamadı.
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map((item) => (
            <button
              key={item.word}
              type="button"
              onClick={() => setSelectedWord(item)}
              className="w-full text-left surface-tile rounded-[24px] px-5 py-4 flex items-center justify-between gap-4 cursor-pointer min-h-[72px]"
            >
              <div className="min-w-0 space-y-1">
                <div className="flex items-baseline gap-2.5">
                  <span className="text-base font-bold text-white">
                    {item.word}
                  </span>
                  <span className="text-xs text-slate-400">{item.partOfSpeech}</span>
                </div>
                <p className="text-sm font-medium text-teal-300 truncate">
                  {item.contextualTurkish}
                </p>
                <div className="flex items-center gap-2 text-xs text-slate-400">
                  <span className="truncate">{item.storyTitle}</span>
                  <span aria-hidden="true">·</span>
                  <span className="font-num shrink-0 text-slate-300">
                    +{item.otherMeanings.length} farklı anlam
                  </span>
                </div>
              </div>

              <div className="flex items-center gap-3 shrink-0">
                <span className="text-xs font-num text-slate-400 surface-inset px-2.5 py-1 rounded-xl">
                  {item.lookupCount}×
                </span>
                <span className="w-9 h-9 rounded-full btn-circle flex items-center justify-center">
                  <ChevronRight className="w-4 h-4 text-slate-300" />
                </span>
              </div>
            </button>
          ))}
        </div>
      )}

      {selectedWord && modalResult && (
        <WordPopupModal
          word={selectedWord.word}
          loading={false}
          result={modalResult}
          error={null}
          onClose={() => setSelectedWord(null)}
        />
      )}
    </div>
  );
};
