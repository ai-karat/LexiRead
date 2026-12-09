import React, { useState } from 'react';
import { Award, BookCheck, BookMarked, LogOut, TrendingUp } from 'lucide-react';
import { CEFR_LABELS, CEFR_LEVELS, CEFRLevel, UserProfile } from '../types.ts';
import { logoutUser, updateProfile } from '../services/api.ts';

interface ProfileViewProps {
  user: UserProfile;
  onUserUpdated: (user: UserProfile) => void;
  onLoggedOut: () => void;
  onOpenStory: (storyId: string) => void;
}

export const ProfileView: React.FC<ProfileViewProps> = ({
  user,
  onUserUpdated,
  onLoggedOut,
  onOpenStory,
}) => {
  const [displayName, setDisplayName] = useState(user.displayName);
  const [level, setLevel] = useState<CEFRLevel>(user.level);
  const [saving, setSaving] = useState(false);
  const [savedMsg, setSavedMsg] = useState<string | null>(null);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setSavedMsg(null);
    try {
      const res = await updateProfile({ displayName, level });
      onUserUpdated(res.user);
      setSavedMsg('Profil güncellendi.');
    } catch {
      setSavedMsg('Güncelleme başarısız.');
    } finally {
      setSaving(false);
    }
  };

  const handleLogout = async () => {
    await logoutUser().catch(() => {});
    onLoggedOut();
  };

  return (
    <div className="space-y-6 pb-8">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white tracking-tight">
            {user.displayName}
          </h1>
          <p className="text-xs text-slate-400 mt-1">
            @{user.username} · {user.level} Seviyesi · {user.joinedGroupIds.length} grup üyeliği
          </p>
        </div>

        <button
          type="button"
          onClick={handleLogout}
          className="min-h-[44px] px-4 py-2 rounded-[18px] surface-tile text-xs font-semibold text-slate-200 hover:text-rose-300 inline-flex items-center gap-2 cursor-pointer"
        >
          <LogOut className="w-4 h-4" />
          <span>Çıkış Yap</span>
        </button>
      </div>

      {/* 4 KPI Metric Bars inspired by the reference Health card */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
        <div className="metric-bar-lime rounded-[24px] p-4 sm:p-5 flex items-center justify-between gap-3">
          <div className="space-y-1">
            <span className="text-xs font-medium text-lime-200/80 block">
              Toplam Puan
            </span>
            <p className="text-2xl font-bold font-num text-white">
              {user.totalPoints}
            </p>
          </div>
          <div className="w-11 h-11 rounded-full btn-circle flex items-center justify-center shrink-0">
            <Award className="w-5 h-5 text-lime-300" />
          </div>
        </div>

        <div className="metric-bar-teal rounded-[24px] p-4 sm:p-5 flex items-center justify-between gap-3">
          <div className="space-y-1">
            <span className="text-xs font-medium text-teal-200/80 block">
              Tamamlanan Hikâye
            </span>
            <p className="text-2xl font-bold font-num text-white">
              {user.completedStoriesCount}
            </p>
          </div>
          <div className="w-11 h-11 rounded-full btn-circle flex items-center justify-center shrink-0">
            <BookCheck className="w-5 h-5 text-teal-300" />
          </div>
        </div>

        <div className="metric-bar-sky rounded-[24px] p-4 sm:p-5 flex items-center justify-between gap-3">
          <div className="space-y-1">
            <span className="text-xs font-medium text-sky-200/80 block">
              Ortalama Başarı
            </span>
            <p className="text-2xl font-bold font-num text-white">
              %{user.averageScore}
            </p>
          </div>
          <div className="w-11 h-11 rounded-full btn-circle flex items-center justify-center shrink-0">
            <TrendingUp className="w-5 h-5 text-sky-300" />
          </div>
        </div>

        <div className="metric-bar-rose rounded-[24px] p-4 sm:p-5 flex items-center justify-between gap-3">
          <div className="space-y-1">
            <span className="text-xs font-medium text-rose-200/80 block">
              İncelenen Kelime
            </span>
            <p className="text-2xl font-bold font-num text-white">
              {user.studiedWords.length}
            </p>
          </div>
          <div className="w-11 h-11 rounded-full btn-circle flex items-center justify-center shrink-0">
            <BookMarked className="w-5 h-5 text-rose-300" />
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Settings Form */}
        <form
          onSubmit={handleSave}
          className="lg:col-span-5 surface-panel rounded-[28px] p-5 sm:p-6 space-y-5"
        >
          <h2 className="text-base font-bold text-white">Profil Ayarları</h2>

          <div>
            <label className="block text-xs font-medium text-slate-300 mb-1.5">
              Görünür Ad
            </label>
            <input
              type="text"
              required
              maxLength={40}
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              className="w-full min-h-[46px] px-4 rounded-[18px] surface-inset text-sm text-slate-100 focus:outline-none focus:ring-2 focus:ring-teal-400/50"
            />
          </div>

          <div>
            <span className="block text-xs font-medium text-slate-300 mb-2">
              Varsayılan Okuma Seviyesi (A1–C2)
            </span>
            <div className="grid grid-cols-3 gap-2">
              {CEFR_LEVELS.map((lv) => (
                <button
                  key={lv}
                  type="button"
                  onClick={() => setLevel(lv)}
                  className={`min-h-[44px] px-2 rounded-[16px] text-xs font-semibold transition-all cursor-pointer ${
                    level === lv
                      ? 'metric-bar-teal text-teal-200'
                      : 'surface-tile text-slate-300'
                  }`}
                >
                  {lv} · {CEFR_LABELS[lv]}
                </button>
              ))}
            </div>
          </div>

          {savedMsg && (
            <p className="text-xs font-medium text-teal-300">{savedMsg}</p>
          )}

          <button
            type="submit"
            disabled={saving}
            className="w-full min-h-[46px] rounded-[18px] btn-primary-soft text-sm font-bold cursor-pointer"
          >
            {saving ? 'Kaydediliyor...' : 'Değişiklikleri Kaydet'}
          </button>
        </form>

        {/* Completed Story History */}
        <div className="lg:col-span-7 surface-panel rounded-[28px] p-5 sm:p-6 space-y-4">
          <h2 className="text-base font-bold text-white">
            Tamamlanan Hikâyeler ve Puanlar
          </h2>

          {user.completedStories.length === 0 ? (
            <p className="text-sm text-slate-400 leading-relaxed">
              Henüz tamamladığınız bir hikâye yok. Okuma sekmesinden bir parça seçip boşlukları doldurun.
            </p>
          ) : (
            <div className="space-y-2.5">
              {user.completedStories.map((item) => (
                <button
                  key={item.storyId}
                  type="button"
                  onClick={() => onOpenStory(item.storyId)}
                  className="w-full text-left px-4 py-3.5 surface-tile rounded-[20px] flex items-center justify-between gap-4 cursor-pointer"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-bold text-white truncate">
                      {item.storyTitle}
                    </p>
                    <p className="text-xs text-slate-400 font-num mt-0.5">
                      {item.level} · {item.correctBlanks}/{item.totalBlanks} boşluk doğru
                    </p>
                  </div>
                  <span className="text-base font-bold font-num text-teal-300 shrink-0">
                    {item.score}/100
                  </span>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
