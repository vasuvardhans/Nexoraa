import React, { useEffect, useState } from 'react';
import { ArrowRight, ArrowUpRight, BookOpen, Eye, EyeOff, Sun, Moon, RotateCw } from 'lucide-react';
import { apiRequest } from '../api';
import { NexoraLogo, UserAvatar } from './NexoraBrand';
import type { DemoAccountPreview, UserProfileBundle } from '../types';

const USER_CATEGORIES = [
  'Student',
  'Developer',
  'Freelancer',
  'Designer',
  'Creator',
  'Entrepreneur',
  'Business',
  'Other',
];

const LEDGER_SWAP = [
  {
    index: '01',
    name: 'Maya Lin',
    role: 'Data & Python',
    gives: 'Python pipelines',
    needs: 'Product UI',
    dot: 'bg-[#C84B31]',
  },
  {
    index: '02',
    name: 'Devon Brooks',
    role: 'Interface Design',
    gives: 'Product UI',
    needs: 'Launch copy',
    dot: 'bg-[#2A6F5E]',
  },
  {
    index: '03',
    name: 'Sofia Reyes',
    role: 'Growth & Content',
    gives: 'Launch copy',
    needs: 'Python pipelines',
    dot: 'bg-[#B45309]',
  },
];

interface AuthPageProps {
  theme: 'dark' | 'light';
  onToggleTheme: () => void;
  onOpenReadMe?: () => void;
  onAuthenticated: (token: string, user: UserProfileBundle) => void;
  onToast: (type: 'success' | 'error' | 'info', text: string) => void;
}

export function AuthPage({ theme, onToggleTheme, onOpenReadMe, onAuthenticated, onToast }: AuthPageProps) {
  const [mode, setMode] = useState<'signin' | 'signup' | 'forgot'>('signin');
  const [demoAccounts, setDemoAccounts] = useState<DemoAccountPreview[]>([]);
  const [showDemoDrawer, setShowDemoDrawer] = useState(false);

  // Sign In state
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [rememberMe, setRememberMe] = useState(true);
  const [showPass, setShowPass] = useState(false);

  // Sign Up state
  const [fullName, setFullName] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [category, setCategory] = useState('Developer');
  const [agreedTerms, setAgreedTerms] = useState(false);

  const [loading, setLoading] = useState(false);
  const [demoLoadingEmail, setDemoLoadingEmail] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [infoMsg, setInfoMsg] = useState<string | null>(null);

  useEffect(() => {
    apiRequest<{ accounts: DemoAccountPreview[] }>('/api/demo/accounts')
      .then((res) => setDemoAccounts(res.accounts))
      .catch(() => {
        // Non-blocking
      });
  }, []);

  const handleSignIn = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setInfoMsg(null);
    setLoading(true);
    try {
      const res = await apiRequest<{ token: string; user: UserProfileBundle }>('/api/auth/login', {
        method: 'POST',
        body: { email, password, rememberMe },
      });
      onToast('success', `Welcome back, ${res.user.full_name}.`);
      onAuthenticated(res.token, res.user);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to sign in.');
    } finally {
      setLoading(false);
    }
  };

  const handleSignUp = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setInfoMsg(null);
    setLoading(true);
    try {
      const res = await apiRequest<{ token: string; user: UserProfileBundle }>('/api/auth/signup', {
        method: 'POST',
        body: { fullName, email, password, confirmPassword, category, agreedTerms },
      });
      onToast('success', 'Account created. Let’s set up your NEXORA profile.');
      onAuthenticated(res.token, res.user);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to create account.');
    } finally {
      setLoading(false);
    }
  };

  const handleForgot = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setInfoMsg(null);
    setLoading(true);
    try {
      const res = await apiRequest<{ message: string }>('/api/auth/forgot-password', {
        method: 'POST',
        body: { email },
      });
      setInfoMsg(res.message);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to process request.');
    } finally {
      setLoading(false);
    }
  };

  const handleDemoEnter = async (demoEmail: string) => {
    setErrorMsg(null);
    setDemoLoadingEmail(demoEmail);
    try {
      const res = await apiRequest<{ token: string; user: UserProfileBundle }>('/api/auth/demo-login', {
        method: 'POST',
        body: { email: demoEmail },
      });
      onToast('info', `Signed in to sample profile: ${res.user.full_name}.`);
      onAuthenticated(res.token, res.user);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Demo sign-in failed.');
    } finally {
      setDemoLoadingEmail(null);
    }
  };

  return (
    <div className="min-h-screen flex flex-col lg:flex-row bg-[#F5F2EC] dark:bg-[#13110F] text-[#171512] dark:text-[#F4EFE6]">
      {/* Left Editorial Broadsheet Panel */}
      <section className="lg:w-[54%] xl:w-[56%] relative flex flex-col justify-between p-7 sm:p-11 lg:p-14 xl:p-16 bg-[#EFEAE0] dark:bg-[#181512] editorial-grid border-b lg:border-b-0 lg:border-r border-[#D8D0C4] dark:border-[#352F29]">
        {/* Masthead */}
        <header className="flex items-center justify-between gap-4 pb-5 border-b border-[#D8D0C4] dark:border-[#352F29]">
          <div className="flex items-center gap-4 min-w-0">
            <NexoraLogo />
            <span className="hidden sm:inline-block h-4 w-px bg-[#C9BFB0] dark:bg-[#423B33]" aria-hidden="true" />
            <span className="hidden sm:inline-block font-mono text-[10px] tracking-[0.14em] uppercase text-[#5F594F] dark:text-[#A69D90] whitespace-nowrap">
              Skill Exchange Ledger
            </span>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            {onOpenReadMe && (
              <button
                type="button"
                onClick={onOpenReadMe}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-sm border border-[#C9BFB0] dark:border-[#423B33] bg-[#FFFDF9]/80 dark:bg-[#1C1916] text-[#171512] dark:text-[#F4EFE6] hover:border-[#C84B31] hover:text-[#C84B31] dark:hover:text-[#E06348] transition-colors whitespace-nowrap"
              >
                <BookOpen className="w-3.5 h-3.5" />
                <span>Guide</span>
              </button>
            )}
            <button
              type="button"
              onClick={onToggleTheme}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-sm border border-[#C9BFB0] dark:border-[#423B33] bg-[#FFFDF9]/80 dark:bg-[#1C1916] text-[#5F594F] dark:text-[#A69D90] hover:text-[#171512] dark:hover:text-[#F4EFE6] transition-colors whitespace-nowrap"
              aria-label="Toggle color theme"
            >
              {theme === 'dark' ? <Sun className="w-3.5 h-3.5" /> : <Moon className="w-3.5 h-3.5" />}
              <span>{theme === 'dark' ? 'Paper' : 'Ink'}</span>
            </button>
          </div>
        </header>

        {/* Main Statement & Exchange Ledger */}
        <div className="my-10 lg:my-8 max-w-xl">
          <div className="inline-flex items-center gap-2 mb-5">
            <span className="w-6 h-[1.5px] bg-[#C84B31] dark:bg-[#E06348]" aria-hidden="true" />
            <span className="font-mono text-[11px] uppercase tracking-[0.14em] text-[#C84B31] dark:text-[#E06348]">
              Beyond Networking. Into Opportunity.
            </span>
          </div>

          <h1 className="font-serif text-[2.8rem] sm:text-[3.5rem] xl:text-[4rem] leading-[1.02] text-[#171512] dark:text-[#F4EFE6] mb-5">
            Trade what you know.{' '}
            <span className="italic text-[#C84B31] dark:text-[#E06348]">Build</span> what you can’t alone.
          </h1>

          <p className="text-[15px] sm:text-[16px] leading-[1.65] text-[#4C473F] dark:text-[#B8AFA2] max-w-lg mb-9">
            Skip cold outreach and endless job boards. Post what you’re making, list the craft you bring to
            the table, and pair directly with people in balanced skill swaps.
          </p>

          {/* Editorial 3-Person Swap Ledger Card */}
          <div className="bg-[#FFFDF9] dark:bg-[#1C1916] border border-[#C9BFB0] dark:border-[#3D362F] rounded-sm overflow-hidden">
            <div className="flex items-center justify-between px-4 py-2.5 border-b border-[#D8D0C4] dark:border-[#352F29] bg-[#F5F2EC] dark:bg-[#231F1B]">
              <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-[#5F594F] dark:text-[#A69D90]">
                Example · 3-Person Closed Loop
              </span>
              <span className="font-mono text-[10px] uppercase tracking-[0.12em] text-[#2A6F5E] dark:text-[#5BA892] flex items-center gap-1.5">
                <span className="w-1.5 h-1.5 rounded-full bg-[#2A6F5E] dark:bg-[#5BA892]" />
                Balanced
              </span>
            </div>

            <div className="divide-y divide-[#E4DDD2] dark:divide-[#2E2924]">
              {LEDGER_SWAP.map((row) => (
                <div key={row.index} className="grid grid-cols-[auto_1fr_auto] items-center gap-3.5 px-4 py-3">
                  <span className="font-mono text-[11px] text-[#787066] dark:text-[#8E8579] tabular-nums">
                    {row.index}
                  </span>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${row.dot}`} />
                      <span className="text-[13px] font-semibold text-[#171512] dark:text-[#F4EFE6] truncate">
                        {row.name}
                      </span>
                      <span className="hidden sm:inline font-mono text-[10px] text-[#787066] dark:text-[#8E8579] truncate">
                        {row.role}
                      </span>
                    </div>
                  </div>
                  <div className="text-right font-mono text-[11px] leading-tight shrink-0">
                    <span className="text-[#171512] dark:text-[#F4EFE6]">{row.gives}</span>
                    <span className="text-[#C84B31] dark:text-[#E06348] mx-1.5">→</span>
                    <span className="text-[#5F594F] dark:text-[#A69D90]">{row.needs}</span>
                  </div>
                </div>
              ))}
            </div>

            <div className="px-4 py-2.5 border-t border-[#D8D0C4] dark:border-[#352F29] bg-[#FAF7F2] dark:bg-[#191613] flex items-center justify-between gap-2 text-[11px] text-[#5F594F] dark:text-[#A69D90]">
              <span>Every contributor gives one skill and receives what they need.</span>
              <span className="font-mono text-[10px] text-[#171512] dark:text-[#F4EFE6] whitespace-nowrap">
                7 demo profiles
              </span>
            </div>
          </div>
        </div>

        {/* Colophon */}
        <footer className="grid grid-cols-3 gap-4 pt-5 border-t border-[#D8D0C4] dark:border-[#352F29]">
          <div>
            <p className="font-mono text-[10px] uppercase tracking-[0.12em] text-[#787066] dark:text-[#8E8579]">
              Matching
            </p>
            <p className="text-xs font-medium text-[#171512] dark:text-[#F4EFE6] mt-0.5">
              Skill-gap checks
            </p>
          </div>
          <div>
            <p className="font-mono text-[10px] uppercase tracking-[0.12em] text-[#787066] dark:text-[#8E8579]">
              Trust
            </p>
            <p className="text-xs font-medium text-[#171512] dark:text-[#F4EFE6] mt-0.5">
              Verified portfolios
            </p>
          </div>
          <div>
            <p className="font-mono text-[10px] uppercase tracking-[0.12em] text-[#787066] dark:text-[#8E8579]">
              Deals
            </p>
            <p className="text-xs font-medium text-[#171512] dark:text-[#F4EFE6] mt-0.5">
              Group agreements
            </p>
          </div>
        </footer>
      </section>

      {/* Right Authentication Sheet */}
      <section className="flex-1 flex flex-col justify-center items-center p-6 sm:p-10 lg:p-14 bg-[#F5F2EC] dark:bg-[#13110F]">
        <div className="w-full max-w-[430px]">
          {/* Editorial Underline Tab Switcher */}
          <div className="flex items-center gap-6 border-b border-[#D8D0C4] dark:border-[#352F29] mb-7">
            <button
              type="button"
              onClick={() => {
                setMode('signin');
                setErrorMsg(null);
                setInfoMsg(null);
              }}
              className={`pb-3 text-[13px] font-semibold tracking-tight transition-colors border-b-2 -mb-[1px] whitespace-nowrap ${
                mode === 'signin'
                  ? 'border-[#C84B31] dark:border-[#E06348] text-[#171512] dark:text-[#F4EFE6]'
                  : 'border-transparent text-[#787066] dark:text-[#8E8579] hover:text-[#171512] dark:hover:text-[#F4EFE6]'
              }`}
            >
              Sign in
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('signup');
                setErrorMsg(null);
                setInfoMsg(null);
              }}
              className={`pb-3 text-[13px] font-semibold tracking-tight transition-colors border-b-2 -mb-[1px] whitespace-nowrap ${
                mode === 'signup'
                  ? 'border-[#C84B31] dark:border-[#E06348] text-[#171512] dark:text-[#F4EFE6]'
                  : 'border-transparent text-[#787066] dark:text-[#8E8579] hover:text-[#171512] dark:hover:text-[#F4EFE6]'
              }`}
            >
              Create account
            </button>
          </div>

          <div className="bg-[#FFFDF9] dark:bg-[#1C1916] border border-[#D8D0C4] dark:border-[#352F29] rounded-sm p-7 sm:p-8">
            {/* Heading + Drafting Stamp Illustration */}
            <div className="flex items-start justify-between gap-4 mb-6 pb-5 border-b border-[#EAE3D8] dark:border-[#2E2924]">
              <div className="min-w-0">
                <h2 className="font-serif text-[2rem] leading-[1.08] text-[#171512] dark:text-[#F4EFE6]">
                  {mode === 'signin'
                    ? 'Welcome back'
                    : mode === 'signup'
                      ? 'Open your profile'
                      : 'Reset access'}
                </h2>
                <p className="text-[13.5px] text-[#5F594F] dark:text-[#A69D90] mt-2 leading-relaxed">
                  {mode === 'signin'
                    ? 'Check your portfolio, active swaps, and messages.'
                    : mode === 'signup'
                      ? 'Set up your profile and start finding people to build with.'
                      : 'Enter your email and we will send recovery details.'}
                </p>
              </div>

              {/* Hand-crafted geometric print stamp */}
              <svg
                viewBox="0 0 64 64"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
                className="w-14 h-14 shrink-0 mt-0.5"
                aria-hidden="true"
              >
                <circle cx="32" cy="32" r="28" className="stroke-[#C9BFB0] dark:stroke-[#423B33]" strokeWidth="1" strokeDasharray="3 3" />
                <circle cx="32" cy="32" r="20" className="stroke-[#171512] dark:stroke-[#F4EFE6]" strokeWidth="1.2" />
                <path d="M32 16L45 40H19L32 16Z" className="stroke-[#C84B31] dark:stroke-[#E06348]" strokeWidth="1.4" strokeLinejoin="miter" />
                <circle cx="32" cy="16" r="2.8" className="fill-[#C84B31] dark:fill-[#E06348]" />
                <circle cx="45" cy="40" r="2.8" className="fill-[#2A6F5E] dark:fill-[#5BA892]" />
                <circle cx="19" cy="40" r="2.8" className="fill-[#171512] dark:fill-[#F4EFE6]" />
              </svg>
            </div>

            {errorMsg && (
              <div className="mb-5 px-3.5 py-2.5 rounded-sm bg-[#C84B31]/10 border border-[#C84B31]/30 text-[#9F331E] dark:text-[#F09A86] text-xs leading-relaxed">
                {errorMsg}
              </div>
            )}
            {infoMsg && (
              <div className="mb-5 px-3.5 py-2.5 rounded-sm bg-[#2A6F5E]/10 border border-[#2A6F5E]/35 text-[#1F5648] dark:text-[#6EC2A9] text-xs leading-relaxed">
                {infoMsg}
              </div>
            )}

            {mode === 'signin' && (
              <form onSubmit={handleSignIn} className="space-y-4">
                <div>
                  <label htmlFor="signin-email" className="block font-mono text-[10px] uppercase tracking-[0.12em] text-[#5F594F] dark:text-[#A69D90] mb-1.5">
                    Email address
                  </label>
                  <input
                    id="signin-email"
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@domain.com"
                    className="w-full px-3 py-2.5 text-sm rounded-sm bg-[#F5F2EC]/65 dark:bg-[#13110F] border border-[#C9BFB0] dark:border-[#3D362F] text-[#171512] dark:text-[#F4EFE6] placeholder:text-[#90877B] focus:outline-none focus:border-[#C84B31] dark:focus:border-[#E06348] transition-colors"
                  />
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label htmlFor="signin-pass" className="font-mono text-[10px] uppercase tracking-[0.12em] text-[#5F594F] dark:text-[#A69D90]">
                      Password
                    </label>
                    <button
                      type="button"
                      onClick={() => {
                        setMode('forgot');
                        setErrorMsg(null);
                        setInfoMsg(null);
                      }}
                      className="text-[11px] font-medium text-[#C84B31] dark:text-[#E06348] hover:underline"
                    >
                      Forgot password?
                    </button>
                  </div>
                  <div className="relative">
                    <input
                      id="signin-pass"
                      type={showPass ? 'text' : 'password'}
                      required
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Enter your password"
                      className="w-full px-3 py-2.5 pr-10 text-sm rounded-sm bg-[#F5F2EC]/65 dark:bg-[#13110F] border border-[#C9BFB0] dark:border-[#3D362F] text-[#171512] dark:text-[#F4EFE6] placeholder:text-[#90877B] focus:outline-none focus:border-[#C84B31] dark:focus:border-[#E06348] transition-colors"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPass((v) => !v)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-[#787066] hover:text-[#171512] dark:hover:text-[#F4EFE6]"
                      aria-label={showPass ? 'Hide password' : 'Show password'}
                    >
                      {showPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                <label className="flex items-center gap-2.5 text-xs text-[#5F594F] dark:text-[#A69D90] cursor-pointer select-none pt-0.5">
                  <input
                    type="checkbox"
                    checked={rememberMe}
                    onChange={(e) => setRememberMe(e.target.checked)}
                    className="rounded-sm border-[#C9BFB0] dark:border-[#3D362F] accent-[#C84B31]"
                  />
                  <span>Keep me signed in on this device</span>
                </label>

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-sm bg-[#171512] hover:bg-[#C84B31] dark:bg-[#E06348] dark:hover:bg-[#C84B31] text-[#F5F2EC] text-sm font-medium transition-colors disabled:opacity-60 whitespace-nowrap"
                >
                  <span>{loading ? 'Signing in...' : 'Sign in to workspace'}</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </form>
            )}

            {mode === 'signup' && (
              <form onSubmit={handleSignUp} className="space-y-3.5">
                <div>
                  <label htmlFor="signup-name" className="block font-mono text-[10px] uppercase tracking-[0.12em] text-[#5F594F] dark:text-[#A69D90] mb-1">
                    Full name
                  </label>
                  <input
                    id="signup-name"
                    type="text"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="Alex Rivera"
                    className="w-full px-3 py-2 text-sm rounded-sm bg-[#F5F2EC]/65 dark:bg-[#13110F] border border-[#C9BFB0] dark:border-[#3D362F] text-[#171512] dark:text-[#F4EFE6] placeholder:text-[#90877B] focus:outline-none focus:border-[#C84B31] dark:focus:border-[#E06348]"
                  />
                </div>

                <div>
                  <label htmlFor="signup-email" className="block font-mono text-[10px] uppercase tracking-[0.12em] text-[#5F594F] dark:text-[#A69D90] mb-1">
                    Email address
                  </label>
                  <input
                    id="signup-email"
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="alex@studio.io"
                    className="w-full px-3 py-2 text-sm rounded-sm bg-[#F5F2EC]/65 dark:bg-[#13110F] border border-[#C9BFB0] dark:border-[#3D362F] text-[#171512] dark:text-[#F4EFE6] placeholder:text-[#90877B] focus:outline-none focus:border-[#C84B31] dark:focus:border-[#E06348]"
                  />
                </div>

                <div>
                  <label htmlFor="signup-cat" className="block font-mono text-[10px] uppercase tracking-[0.12em] text-[#5F594F] dark:text-[#A69D90] mb-1">
                    Primary craft
                  </label>
                  <select
                    id="signup-cat"
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    className="w-full px-3 py-2 text-sm rounded-sm bg-[#F5F2EC]/65 dark:bg-[#13110F] border border-[#C9BFB0] dark:border-[#3D362F] text-[#171512] dark:text-[#F4EFE6] focus:outline-none focus:border-[#C84B31] dark:focus:border-[#E06348]"
                  >
                    {USER_CATEGORIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label htmlFor="signup-pass" className="block font-mono text-[10px] uppercase tracking-[0.12em] text-[#5F594F] dark:text-[#A69D90] mb-1">
                      Password
                    </label>
                    <input
                      id="signup-pass"
                      type="password"
                      required
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="8+ chars, number"
                      className="w-full px-3 py-2 text-sm rounded-sm bg-[#F5F2EC]/65 dark:bg-[#13110F] border border-[#C9BFB0] dark:border-[#3D362F] text-[#171512] dark:text-[#F4EFE6] placeholder:text-[#90877B] focus:outline-none focus:border-[#C84B31] dark:focus:border-[#E06348]"
                    />
                  </div>
                  <div>
                    <label htmlFor="signup-confirm" className="block font-mono text-[10px] uppercase tracking-[0.12em] text-[#5F594F] dark:text-[#A69D90] mb-1">
                      Confirm
                    </label>
                    <input
                      id="signup-confirm"
                      type="password"
                      required
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      placeholder="Repeat password"
                      className="w-full px-3 py-2 text-sm rounded-sm bg-[#F5F2EC]/65 dark:bg-[#13110F] border border-[#C9BFB0] dark:border-[#3D362F] text-[#171512] dark:text-[#F4EFE6] placeholder:text-[#90877B] focus:outline-none focus:border-[#C84B31] dark:focus:border-[#E06348]"
                    />
                  </div>
                </div>

                <label className="flex items-start gap-2.5 text-xs text-[#5F594F] dark:text-[#A69D90] cursor-pointer pt-0.5">
                  <input
                    type="checkbox"
                    checked={agreedTerms}
                    onChange={(e) => setAgreedTerms(e.target.checked)}
                    className="mt-0.5 rounded-sm border-[#C9BFB0] dark:border-[#3D362F] accent-[#C84B31]"
                  />
                  <span>I agree to NEXORA’s fair-exchange guidelines and privacy terms.</span>
                </label>

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-sm bg-[#C84B31] hover:bg-[#AE3D26] text-[#FFFDF9] text-sm font-medium transition-colors disabled:opacity-60 whitespace-nowrap"
                >
                  <span>{loading ? 'Creating profile...' : 'Create account'}</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </form>
            )}

            {mode === 'forgot' && (
              <form onSubmit={handleForgot} className="space-y-4">
                <div>
                  <label htmlFor="forgot-email" className="block font-mono text-[10px] uppercase tracking-[0.12em] text-[#5F594F] dark:text-[#A69D90] mb-1.5">
                    Account email address
                  </label>
                  <input
                    id="forgot-email"
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@domain.com"
                    className="w-full px-3 py-2.5 text-sm rounded-sm bg-[#F5F2EC]/65 dark:bg-[#13110F] border border-[#C9BFB0] dark:border-[#3D362F] text-[#171512] dark:text-[#F4EFE6] focus:outline-none focus:border-[#C84B31] dark:focus:border-[#E06348]"
                  />
                </div>
                <button
                  type="submit"
                  disabled={loading}
                  className="w-full py-2.5 px-4 rounded-sm bg-[#171512] hover:bg-[#C84B31] dark:bg-[#E06348] dark:hover:bg-[#C84B31] text-[#F5F2EC] text-sm font-medium transition-colors disabled:opacity-60"
                >
                  {loading ? 'Submitting...' : 'Send recovery instructions'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMode('signin');
                    setErrorMsg(null);
                    setInfoMsg(null);
                  }}
                  className="w-full py-1.5 text-xs font-medium text-[#5F594F] dark:text-[#A69D90] hover:text-[#171512] dark:hover:text-[#F4EFE6]"
                >
                  Back to sign in
                </button>
              </form>
            )}

            {/* Directory Demo Switcher */}
            <div className="mt-7 pt-5 border-t border-[#EAE3D8] dark:border-[#2E2924]">
              <div className="flex items-center justify-between gap-2 mb-3">
                <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-[#5F594F] dark:text-[#A69D90]">
                  Preview a sample profile
                </span>
                {demoAccounts.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setShowDemoDrawer((v) => !v)}
                    className="font-mono text-[10px] uppercase tracking-[0.08em] text-[#C84B31] dark:text-[#E06348] hover:underline whitespace-nowrap"
                  >
                    {showDemoDrawer ? 'Collapse' : `All ${demoAccounts.length}`}
                  </button>
                )}
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  disabled={demoLoadingEmail !== null}
                  onClick={() => handleDemoEnter('maya@demo.nexora.ai')}
                  className="group flex items-center justify-between gap-2 px-3 py-2.5 rounded-sm border border-[#D8D0C4] dark:border-[#352F29] bg-[#F5F2EC]/70 dark:bg-[#231F1B] hover:border-[#C84B31] dark:hover:border-[#E06348] text-left transition-colors"
                >
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-[#171512] dark:text-[#F4EFE6] truncate">
                      Maya Lin
                    </p>
                    <p className="font-mono text-[10px] text-[#5F594F] dark:text-[#A69D90] truncate mt-0.5">
                      Python · 3-way
                    </p>
                  </div>
                  {demoLoadingEmail === 'maya@demo.nexora.ai' ? (
                    <RotateCw className="w-3.5 h-3.5 text-[#C84B31] animate-spin shrink-0" />
                  ) : (
                    <ArrowUpRight className="w-3.5 h-3.5 text-[#787066] group-hover:text-[#C84B31] shrink-0 transition-colors" />
                  )}
                </button>

                <button
                  type="button"
                  disabled={demoLoadingEmail !== null}
                  onClick={() => handleDemoEnter('arjun@demo.nexora.ai')}
                  className="group flex items-center justify-between gap-2 px-3 py-2.5 rounded-sm border border-[#D8D0C4] dark:border-[#352F29] bg-[#F5F2EC]/70 dark:bg-[#231F1B] hover:border-[#2A6F5E] dark:hover:border-[#5BA892] text-left transition-colors"
                >
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-[#171512] dark:text-[#F4EFE6] truncate">
                      Arjun Patel
                    </p>
                    <p className="font-mono text-[10px] text-[#5F594F] dark:text-[#A69D90] truncate mt-0.5">
                      SQL · 4-way
                    </p>
                  </div>
                  {demoLoadingEmail === 'arjun@demo.nexora.ai' ? (
                    <RotateCw className="w-3.5 h-3.5 text-[#2A6F5E] animate-spin shrink-0" />
                  ) : (
                    <ArrowUpRight className="w-3.5 h-3.5 text-[#787066] group-hover:text-[#2A6F5E] shrink-0 transition-colors" />
                  )}
                </button>
              </div>

              {showDemoDrawer && demoAccounts.length > 0 && (
                <div className="mt-3 max-h-52 overflow-y-auto divide-y divide-[#E4DDD2] dark:divide-[#2E2924] rounded-sm border border-[#D8D0C4] dark:border-[#352F29] bg-[#F5F2EC]/70 dark:bg-[#13110F]">
                  {demoAccounts.map((acc) => (
                    <button
                      key={acc.id}
                      type="button"
                      disabled={demoLoadingEmail !== null}
                      onClick={() => handleDemoEnter(acc.email)}
                      className="w-full flex items-center gap-3 px-3 py-2.5 text-left hover:bg-[#EAE4D9] dark:hover:bg-[#231F1B] transition-colors"
                    >
                      <UserAvatar name={acc.full_name} size="sm" />
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-semibold text-[#171512] dark:text-[#F4EFE6] truncate">
                            {acc.full_name}
                          </span>
                          <span className="font-mono text-[10px] text-[#2A6F5E] dark:text-[#5BA892] whitespace-nowrap">
                            {acc.cycle_group}
                          </span>
                        </div>
                        <p className="text-[11px] text-[#5F594F] dark:text-[#A69D90] truncate">
                          {acc.offers.join(', ')} → {acc.needs.join(', ')}
                        </p>
                      </div>
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
