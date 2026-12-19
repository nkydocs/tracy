import React, { useState } from 'react';
import { Lock, Moon, Shield, Sparkles, Sun, User } from 'lucide-react';
import { api, SessionUser, setSession } from '../lib/api';
import { ThemeMode } from '../lib/theme';

interface LoginViewProps {
  mode: 'user' | 'admin';
  theme: ThemeMode;
  onToggleTheme: () => void;
  onSuccess: (user: SessionUser) => void;
  onSwitchMode: (mode: 'user' | 'admin') => void;
}

export const LoginView: React.FC<LoginViewProps> = ({
  mode,
  theme,
  onToggleTheme,
  onSuccess,
  onSwitchMode,
}) => {
  const [username, setUsername] = useState(mode === 'admin' ? 'admin' : 'user');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await api.login(username.trim(), password);
      if (mode === 'admin' && res.user.role !== 'admin') {
        throw new Error('This account does not have admin portal privileges.');
      }
      setSession(res.token, res.user);
      onSuccess(res.user);
    } catch (err: any) {
      setError(err.message || 'Login failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-dvh flex flex-col items-center justify-center px-4 py-10">
      <div className="w-full max-w-md space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="h-10 w-10 rounded-2xl bg-panel border border-gold/50 flex items-center justify-center relative shadow-card">
              <span className="font-display text-[20px] text-foreground">T</span>
              <span className="absolute -bottom-0.5 -right-0.5 h-3 w-3 rounded-full bg-gold border-2 border-ink" />
            </div>
            <div>
              <div className="font-display text-[20px] tracking-tight text-foreground leading-none">
                TRACY
              </div>
              <div className="text-[10px] font-bold uppercase tracking-[0.14em] text-muted mt-0.5">
                Year-in-Review Analyst
              </div>
            </div>
          </div>
          <button
            onClick={onToggleTheme}
            className="h-11 w-11 rounded-full bg-panel border border-line hover:border-gold/50 flex items-center justify-center text-muted hover:text-gold transition-colors"
            aria-label="Toggle Day/Night"
          >
            {theme === 'night' ? <Sun className="h-4.5 w-4.5" /> : <Moon className="h-4.5 w-4.5" />}
          </button>
        </div>

        <div className="hero-surface rounded-[28px] border border-line-2 shadow-card p-6 sm:p-8 space-y-5">
          {/* Role switch pill bar */}
          <div className="grid grid-cols-2 gap-1.5 p-1 rounded-2xl bg-ink-2 border border-line">
            <button
              type="button"
              onClick={() => {
                onSwitchMode('user');
                setUsername('user');
                setError('');
              }}
              className={`min-h-[42px] rounded-xl text-[12px] font-bold uppercase tracking-[0.06em] inline-flex items-center justify-center gap-1.5 transition-all ${
                mode === 'user' ? 'bg-gold text-[#0B070D]' : 'text-muted hover:text-foreground'
              }`}
            >
              <User className="h-3.5 w-3.5" /> User App
            </button>
            <button
              type="button"
              onClick={() => {
                onSwitchMode('admin');
                setUsername('admin');
                setError('');
              }}
              className={`min-h-[42px] rounded-xl text-[12px] font-bold uppercase tracking-[0.06em] inline-flex items-center justify-center gap-1.5 transition-all ${
                mode === 'admin' ? 'bg-berry text-snow' : 'text-muted hover:text-foreground'
              }`}
            >
              <Shield className="h-3.5 w-3.5" /> /admin Portal
            </button>
          </div>

          <div>
            <span className="inline-flex items-center gap-1.5 text-[10.5px] font-bold uppercase tracking-[0.14em] text-gold mb-1.5">
              <Sparkles className="h-3.5 w-3.5" />
              {mode === 'admin' ? 'Staff Control Center' : 'Evidence-Backed Reflection'}
            </span>
            <h1 className="font-display text-[22px] sm:text-[26px] leading-[1.1] uppercase text-foreground">
              {mode === 'admin' ? 'Admin Sign In' : 'Sign in to Tracy'}
            </h1>
            <p className="text-[13px] text-muted mt-1.5 leading-relaxed">
              {mode === 'admin'
                ? 'Manage Gemini API keys, models, MySQL sync, user accounts, privacy rules, and audit logs.'
                : 'Turn your journals, calendars, CSVs, and retros into an honest, citation-backed reflection.'}
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-3.5">
            <div>
              <label className="label-caps block mb-1.5">Username</label>
              <input
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                autoComplete="username"
                required
                className="w-full min-h-[48px] rounded-2xl bg-ink-2 border border-line-2 px-4 text-[14px] text-foreground focus:border-gold focus:outline-none"
              />
            </div>
            <div>
              <label className="label-caps block mb-1.5">Password</label>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                autoComplete="current-password"
                placeholder="Enter password"
                required
                className="w-full min-h-[48px] rounded-2xl bg-ink-2 border border-line-2 px-4 text-[14px] text-foreground focus:border-gold focus:outline-none"
              />
            </div>

            {error && (
              <div className="rounded-xl bg-bad/15 border border-bad/40 text-bad text-[12.5px] font-medium px-3.5 py-2.5">
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className={`w-full min-h-[50px] rounded-2xl font-display text-[13px] uppercase tracking-wider inline-flex items-center justify-center gap-2 transition-all disabled:opacity-50 ${
                mode === 'admin'
                  ? 'bg-berry hover:bg-rose text-snow'
                  : 'bg-gold hover:bg-gold-2 text-[#0B070D]'
              }`}
            >
              <Lock className="h-4 w-4" />
              {loading ? 'Signing in…' : mode === 'admin' ? 'Open Admin Portal' : 'Enter Tracy'}
            </button>
          </form>

          <div className="rounded-2xl bg-ink-2/70 border border-line p-3.5 text-[11.5px] font-mono text-muted space-y-2">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <div className="flex flex-col sm:flex-row sm:items-center gap-1 sm:gap-3">
                <span>
                  {mode === 'admin' ? 'Admin' : 'User'}:{' '}
                  <strong className="text-foreground select-all">
                    {mode === 'admin' ? 'admin' : 'user'}
                  </strong>
                </span>
                <span>
                  Pass:{' '}
                  <strong className={`select-all ${mode === 'admin' ? 'text-rose' : 'text-gold'}`}>
                    {mode === 'admin' ? 'admin@007' : 'mainpass@007'}
                  </strong>
                </span>
              </div>
              <span className="text-dim">JWT · HS256</span>
            </div>
            <button
              type="button"
              onClick={() => {
                setUsername(mode === 'admin' ? 'admin' : 'user');
                setPassword(mode === 'admin' ? 'admin@007' : 'mainpass@007');
                setError('');
              }}
              className={`w-full min-h-[34px] rounded-xl bg-panel-2 border border-line-2 text-[11px] font-sans font-bold text-foreground transition-colors ${
                mode === 'admin'
                  ? 'hover:bg-berry hover:text-snow hover:border-berry'
                  : 'hover:bg-gold hover:text-[#0B070D] hover:border-gold'
              }`}
            >
              {mode === 'admin'
                ? 'Auto-fill Demo Admin Credentials'
                : 'Auto-fill Demo User Credentials'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
