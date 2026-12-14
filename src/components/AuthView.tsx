import React, { useState } from 'react';
import { ChevronDown, ChevronUp, Lock, User } from 'lucide-react';
import { CEFR_LABELS, CEFR_LEVELS, CEFRLevel, UserProfile } from '../types.ts';
import { isCloudSyncEnabled, loginUser, registerUser } from '../services/api.ts';

interface AuthViewProps {
  onSuccess: (user: UserProfile) => void;
}

export const AuthView: React.FC<AuthViewProps> = ({ onSuccess }) => {
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [level, setLevel] = useState<CEFRLevel>('A1');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showSetupInfo, setShowSetupInfo] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      if (mode === 'login') {
        const res = await loginUser({ username, password });
        onSuccess(res.user);
      } else {
        const res = await registerUser({ username, password, displayName, level });
        onSuccess(res.user);
      }
    } catch (err) {
      const baseMsg = err instanceof Error ? err.message : 'İşlem başarısız oldu.';
      if (mode === 'login' && !isCloudSyncEnabled() && baseMsg.includes('hatalı')) {
        setError(
          `${baseMsg} Not: Bu statik yayında bulut veritabanı (Supabase) bağlı olmadığı için yeni kayıtlar yalnızca oluşturuldukları tarayıcıda saklanır.`
        );
      } else {
        setError(baseMsg);
      }
    } finally {
      setLoading(false);
    }
  };

  const handleDemoLogin = async () => {
    setError(null);
    setLoading(true);
    try {
      const res = await loginUser({ username: 'elif_a2', password: 'demo1234' });
      onSuccess(res.user);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Örnek hesapla giriş yapılamadı.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col justify-center px-4 py-8 sm:px-6 lg:px-8">
      <div className="max-w-md w-full mx-auto">
        <div className="surface-panel rounded-[28px] p-6 sm:p-8">
          <div className="text-center mb-6 space-y-1">
            <h1 className="text-2xl font-bold text-white tracking-tight">LexiRead</h1>
            <p className="text-xs text-slate-400">
              A1–C2 İngilizce Okuma ve Kelime Çalışma Alanı
            </p>
          </div>

          {/* Mode Switch */}
          <div className="grid grid-cols-2 gap-1.5 p-1.5 surface-inset rounded-2xl mb-6">
            <button
              type="button"
              onClick={() => {
                setMode('login');
                setError(null);
              }}
              className={`min-h-[44px] text-sm font-semibold rounded-xl transition-all whitespace-nowrap cursor-pointer ${
                mode === 'login'
                  ? 'surface-tile text-white'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              Giriş Yap
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('register');
                setError(null);
              }}
              className={`min-h-[44px] text-sm font-semibold rounded-xl transition-all whitespace-nowrap cursor-pointer ${
                mode === 'register'
                  ? 'surface-tile text-white'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              Kayıt Ol
            </button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1.5" htmlFor="auth-username">
                Kullanıcı Adı
              </label>
              <div className="relative">
                <User className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  id="auth-username"
                  type="text"
                  required
                  minLength={3}
                  maxLength={24}
                  autoComplete="username"
                  placeholder="ornek_ogrenci"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  className="w-full min-h-[46px] pl-10 pr-3.5 surface-inset rounded-2xl text-sm text-white placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-teal-400/60 transition-colors"
                />
              </div>
            </div>

            {mode === 'register' && (
              <>
                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1.5" htmlFor="auth-displayname">
                    Görünür Ad (İsteğe bağlı)
                  </label>
                  <input
                    id="auth-displayname"
                    type="text"
                    maxLength={40}
                    placeholder="Adınız Soyadınız"
                    value={displayName}
                    onChange={(e) => setDisplayName(e.target.value)}
                    className="w-full min-h-[46px] px-3.5 surface-inset rounded-2xl text-sm text-white placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-teal-400/60 transition-colors"
                  />
                </div>

                <div>
                  <span className="block text-xs font-medium text-slate-300 mb-1.5">
                    Başlangıç Seviyesi (A1–C2)
                  </span>
                  <div className="grid grid-cols-3 gap-2">
                    {CEFR_LEVELS.map((lv) => (
                      <button
                        key={lv}
                        type="button"
                        onClick={() => setLevel(lv)}
                        className={`min-h-[44px] px-2 rounded-2xl text-xs font-semibold transition-all cursor-pointer ${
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
              </>
            )}

            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1.5" htmlFor="auth-password">
                Şifre
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  id="auth-password"
                  type="password"
                  required
                  minLength={6}
                  autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                  placeholder="En az 6 karakter"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full min-h-[46px] pl-10 pr-3.5 surface-inset rounded-2xl text-sm text-white placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-teal-400/60 transition-colors"
                />
              </div>
            </div>

            {error && (
              <div className="p-3.5 rounded-2xl bg-rose-500/15 border border-rose-400/30 text-xs text-rose-200 font-medium">
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full min-h-[48px] btn-primary-soft font-bold text-sm rounded-2xl disabled:opacity-60 cursor-pointer"
            >
              {loading
                ? 'İşleniyor...'
                : mode === 'login'
                  ? 'Giriş Yap'
                  : 'Hesap Oluştur ve Başla'}
            </button>
          </form>

          <div className="mt-5 pt-5 border-t border-white/[0.06] space-y-3">
            <button
              type="button"
              disabled={loading}
              onClick={handleDemoLogin}
              className="w-full min-h-[46px] surface-tile text-slate-200 font-medium text-sm rounded-2xl cursor-pointer"
            >
              Örnek Hesap ile Hemen Dene (elif_a2)
            </button>

            <button
              type="button"
              onClick={() => setShowSetupInfo(!showSetupInfo)}
              className="w-full flex items-center justify-between text-xs text-slate-400 hover:text-slate-200 py-1 cursor-pointer"
            >
              <span>Ücretsiz Servis ve Altyapı Bilgisi</span>
              {showSetupInfo ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
            </button>

            {showSetupInfo && (
              <div className="p-4 rounded-2xl surface-inset text-xs text-slate-300 space-y-2 leading-relaxed">
                <p>
                  <strong className="text-white">1. Yapay Zekâ (Ücretsiz Katman):</strong> A1&apos;den C2 seviyesine
                  kadar hikâye ve çok anlamlı kelime üretimi sunucu tarafında Google AI Studio Gemini Free Tier
                  (Flash / Flash-Lite) ve akıllı önbellek/fallback ile çalışır.
                </p>
                <p>
                  <strong className="text-white">2. Kayıt ve Canlı Gruplar:</strong> Kullanıcı adıyla kayıt,
                  profil verileri, kelime geçmişi ve grup sohbeti Supabase PostgreSQL &amp; Realtime altyapısı
                  üzerinden ücretsiz katmanla ve kesintisiz yedek önbellekle çalışır.
                </p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
