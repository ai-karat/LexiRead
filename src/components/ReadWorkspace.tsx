import React, { useState } from 'react';
import { BookOpen, ChevronRight, Sparkles } from 'lucide-react';
import { CEFR_LEVELS, CEFRLevel, Story, StudyGroup, UserProfile } from '../types.ts';
import { generateStory } from '../services/api.ts';
import { StoryReader } from './StoryReader.tsx';

interface ReadWorkspaceProps {
  stories: Story[];
  user: UserProfile;
  groups: StudyGroup[];
  selectedStoryId: string | null;
  onSelectStory: (storyId: string | null) => void;
  onStoryCreated: (story: Story) => void;
  onUserUpdated: (user: UserProfile) => void;
  onSharedToGroup: (groupId: string) => void;
}

const SUGGESTED_TOPICS = [
  'A Weekend in Istanbul',
  'A Clever Street Cat',
  'The First Train Journey',
  'Architecture of Memory',
  'A Famous Young Inventor',
  'The Future of Cities',
];

const LEVEL_ACCENT: Record<CEFRLevel, string> = {
  A1: 'text-lime-300',
  A2: 'text-teal-300',
  B1: 'text-sky-300',
  B2: 'text-indigo-300',
  C1: 'text-pink-300',
  C2: 'text-amber-300',
};

export const ReadWorkspace: React.FC<ReadWorkspaceProps> = ({
  stories,
  user,
  groups,
  selectedStoryId,
  onSelectStory,
  onStoryCreated,
  onUserUpdated,
  onSharedToGroup,
}) => {
  const [levelFilter, setLevelFilter] = useState<'ALL' | CEFRLevel>('ALL');
  const [genLevel, setGenLevel] = useState<CEFRLevel>(user.level);
  const [topic, setTopic] = useState('');
  const [generating, setGenerating] = useState(false);
  const [genNotice, setGenNotice] = useState<string | null>(null);
  const [genError, setGenError] = useState<string | null>(null);

  const activeStory = stories.find((s) => s.id === selectedStoryId) || null;

  if (activeStory) {
    return (
      <StoryReader
        key={activeStory.id}
        story={activeStory}
        user={user}
        groups={groups}
        notice={genNotice}
        onBack={() => {
          setGenNotice(null);
          onSelectStory(null);
        }}
        onUserUpdated={onUserUpdated}
        onSharedToGroup={onSharedToGroup}
      />
    );
  }

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    setGenerating(true);
    setGenNotice(null);
    setGenError(null);
    try {
      const res = await generateStory({
        level: genLevel,
        topic: topic.trim() || SUGGESTED_TOPICS[Math.floor(Math.random() * SUGGESTED_TOPICS.length)],
        fresh: Boolean(topic.trim()),
      });
      if (!stories.some((s) => s.id === res.story.id)) {
        onStoryCreated(res.story);
      }
      if (res.note) {
        setGenNotice(res.note);
      }
      onSelectStory(res.story.id);
    } catch (err) {
      setGenError(err instanceof Error ? err.message : 'Hikâye üretilemedi.');
    } finally {
      setGenerating(false);
    }
  };

  const filteredStories = stories.filter((s) =>
    levelFilter === 'ALL' ? true : s.level === levelFilter
  );

  return (
    <div className="space-y-6 pb-8">
      {/* AI Story Generator Panel */}
      <section className="surface-panel rounded-[28px] p-5 sm:p-7 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="text-lg font-bold text-white">
              Yeni A1–C2 Hikâye Üret
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">
              Seçtiğiniz CEFR seviyesinde 8–10 hedef kelimeli ve boşluk doldurmalı yeni okuma parçası oluşturun.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-1.5 p-1.5 surface-inset rounded-2xl self-start">
            {CEFR_LEVELS.map((lv) => (
              <button
                key={lv}
                type="button"
                onClick={() => setGenLevel(lv)}
                className={`min-h-[38px] px-3.5 text-xs font-semibold rounded-xl transition-all whitespace-nowrap cursor-pointer ${
                  genLevel === lv
                    ? 'surface-tile text-white'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                {lv}
              </button>
            ))}
          </div>
        </div>

        <form onSubmit={handleGenerate} className="flex flex-col sm:flex-row gap-3">
          <input
            type="text"
            value={topic}
            onChange={(e) => setTopic(e.target.value)}
            maxLength={80}
            placeholder="Konu yazın (örn: A coffee shop in London, Digital memory...)"
            className="flex-1 min-h-[48px] px-4 rounded-2xl surface-inset text-sm text-white placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-teal-400/60"
          />
          <button
            type="submit"
            disabled={generating}
            className="min-h-[48px] px-6 rounded-2xl btn-primary-soft text-sm font-bold inline-flex items-center justify-center gap-2 whitespace-nowrap shrink-0 disabled:opacity-60 cursor-pointer"
          >
            <Sparkles className="w-4 h-4" />
            <span>{generating ? 'Hikâye Hazırlanıyor...' : 'Hikâye Oluştur'}</span>
          </button>
        </form>

        <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
          <span className="text-xs text-slate-400 shrink-0">Hızlı konular:</span>
          {SUGGESTED_TOPICS.map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setTopic(t)}
              className="min-h-[34px] px-3.5 py-1 rounded-xl surface-tile text-xs text-slate-200 hover:text-white whitespace-nowrap shrink-0 cursor-pointer"
            >
              {t}
            </button>
          ))}
        </div>

        {genNotice && (
          <div className="p-3.5 rounded-2xl bg-amber-500/15 border border-amber-400/30 text-xs text-amber-200">
            {genNotice}
          </div>
        )}
        {genError && (
          <div className="p-3.5 rounded-2xl bg-rose-500/15 border border-rose-400/30 text-xs text-rose-200">
            {genError}
          </div>
        )}
      </section>

      {/* Story Library */}
      <section className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <h2 className="text-lg font-bold text-white">
            Okuma Kütüphanesi ({filteredStories.length})
          </h2>

          <div className="flex items-center gap-1.5 p-1.5 surface-inset rounded-2xl overflow-x-auto no-scrollbar max-w-full">
            {(['ALL', ...CEFR_LEVELS] as const).map((lv) => (
              <button
                key={lv}
                type="button"
                onClick={() => setLevelFilter(lv)}
                className={`min-h-[36px] px-3 text-xs font-semibold rounded-xl transition-all whitespace-nowrap shrink-0 cursor-pointer ${
                  levelFilter === lv
                    ? 'surface-tile text-white'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                {lv === 'ALL' ? 'Tümü' : lv}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredStories.map((story) => {
            const completed = user.completedStories.find((c) => c.storyId === story.id);
            return (
              <button
                key={story.id}
                type="button"
                onClick={() => onSelectStory(story.id)}
                className="text-left surface-tile rounded-[24px] p-5 flex flex-col justify-between gap-4 cursor-pointer group"
              >
                <div className="space-y-2.5">
                  <div className="flex items-center gap-2 text-xs text-slate-400">
                    <span className={`font-bold ${LEVEL_ACCENT[story.level]}`}>
                      {story.level}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>{story.category}</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-num">{story.estimatedMinutes} dk</span>
                  </div>

                  <h3 className="text-base font-bold text-white group-hover:text-teal-300 transition-colors">
                    {story.title}
                  </h3>

                  <p className="text-sm text-slate-300 line-clamp-2 leading-relaxed">
                    {story.paragraphs[0]}
                  </p>
                </div>

                <div className="flex items-center justify-between pt-3 border-t border-white/[0.06] text-xs">
                  <div className="flex items-center gap-1.5 text-slate-400">
                    <BookOpen className="w-3.5 h-3.5" />
                    <span className="font-num">{story.targetWords.length} kelime</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-num">{story.fillBlanks.length} boşluk</span>
                  </div>

                  {completed ? (
                    <span className="font-num font-bold text-lime-300">
                      {completed.score}/100
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 font-semibold text-slate-200 group-hover:text-teal-300">
                      <span>Oku</span>
                      <ChevronRight className="w-3.5 h-3.5" />
                    </span>
                  )}
                </div>
              </button>
            );
          })}
        </div>
      </section>
    </div>
  );
};
