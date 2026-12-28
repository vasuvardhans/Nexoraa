import React, { useEffect, useState } from 'react';
import { ArrowRight, BookOpen, Eye, EyeOff, Sun, Moon, Users, RefreshCw } from 'lucide-react';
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
      onToast('info', `Signed in to sample demo profile: ${res.user.full_name}.`);
      onAuthenticated(res.token, res.user);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Demo sign-in failed.');
    } finally {
      setDemoLoadingEmail(null);
    }
  };

  return (
    <div className="min-h-screen flex flex-col lg:flex-row bg-[#F6F7F5] dark:bg-[#0A1214] text-[#0F1F1C] dark:text-[#F1F5F4]">
      {/* Left Narrative & Illustration Panel */}
      <section className="lg:w-[52%] xl:w-[55%] relative flex flex-col justify-between p-8 sm:p-12 lg:p-16 bg-white dark:bg-[#0F1A1D] border-b lg:border-b-0 lg:border-r border-[#E2E8E4] dark:border-[#1F353B]">
        <div className="flex items-center justify-between gap-4">
          <NexoraLogo />
          <div className="flex items-center gap-2.5 shrink-0">
            {onOpenReadMe && (
              <button
                type="button"
                onClick={onOpenReadMe}
                className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg border border-[#DCE5E0] dark:border-[#243E45] text-[#1E3330] dark:text-[#E6F1EF] hover:border-[#0F766E] hover:text-[#0F766E] dark:hover:text-[#2DD4BF] transition-colors whitespace-nowrap shrink-0"
              >
                <BookOpen className="w-3.5 h-3.5" />
                <span>Read Me</span>
              </button>
            )}
            <button
              type="button"
              onClick={onToggleTheme}
              className="inline-flex items-center gap-2 px-3 py-2 text-xs font-medium rounded-lg border border-[#DCE5E0] dark:border-[#243E45] text-[#4A625D] dark:text-[#8FB0AA] hover:text-[#0F1F1C] dark:hover:text-[#F1F5F4] hover:bg-[#F1F5F2] dark:hover:bg-[#172A30] transition-colors whitespace-nowrap shrink-0"
              aria-label="Toggle color theme"
            >
              {theme === 'dark' ? <Sun className="w-3.5 h-3.5" /> : <Moon className="w-3.5 h-3.5" />}
              <span>{theme === 'dark' ? 'Light theme' : 'Dark theme'}</span>
            </button>
          </div>
        </div>

        <div className="my-10 lg:my-8 max-w-xl">
          <p className="text-xs font-semibold tracking-wider uppercase text-[#0F766E] dark:text-[#2DD4BF] mb-3.5">
            Skill Sharing & Project Collaboration
          </p>
          <h1 className="font-display text-3xl sm:text-4xl xl:text-[2.75rem] font-bold tracking-tight leading-[1.14] text-[#0F1F1C] dark:text-[#F1F5F4] mb-5">
            Beyond Networking. Into Opportunity.
          </h1>
          <p className="text-[15px] sm:text-base leading-relaxed text-[#4A625D] dark:text-[#98B3AE] mb-9">
            Find people with the skills your project needs, share what you know best, and team up on real work
            without cold outreach.
          </p>

          {/* Editorial Network Illustration */}
          <div className="relative overflow-hidden rounded-2xl border border-[#DCE5E0] dark:border-[#243E45] bg-[#0A1214] aspect-[4/3] max-h-[340px] w-full shadow-sm">
            <img
              src="/src/assets/images/nexora_auth_network_1797044177573.jpg"
              alt="People collaborating across complementary skills and shared projects"
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#0A1214]/90 via-[#0F2A2E]/20 to-transparent pointer-events-none" />
            <div className="absolute bottom-4 left-5 right-5 flex flex-wrap items-center justify-between gap-2 text-xs text-[#F1F5F4]/90">
              <span>Project Skill Check · Rated Collaborators · 3+ Person Skill Swaps</span>
              <span className="font-mono tabular-nums text-[#2DD4BF]">7 sample profiles ready</span>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-4 pt-6 border-t border-[#E2E8E4] dark:border-[#1F353B] text-xs text-[#59706B] dark:text-[#8FB0AA]">
          <span>Share what you do well · Find the skills you are missing</span>
          <span>Verified portfolios · Direct chat · Group agreements</span>
        </div>
      </section>

      {/* Right Authentication Card Panel */}
      <section className="flex-1 flex flex-col justify-center items-center p-6 sm:p-10 lg:p-14 bg-gradient-to-br from-[#F2F6F3] via-[#F6F7F5] to-[#ECF3EF] dark:from-[#0A1214] dark:via-[#0D171A] dark:to-[#102124]">
        <div className="w-full max-w-[440px]">
          {/* Mode Switcher */}
          <div className="flex items-center gap-1 p-1 rounded-xl bg-[#E4ECE7] dark:bg-[#122126] border border-[#D4E0DA] dark:border-[#1F353B] mb-6">
            <button
              type="button"
              onClick={() => {
                setMode('signin');
                setErrorMsg(null);
                setInfoMsg(null);
              }}
              className={`flex-1 py-2 px-3 text-sm font-medium rounded-lg transition-colors whitespace-nowrap ${
                mode === 'signin'
                  ? 'bg-white dark:bg-[#1A3138] text-[#0F1F1C] dark:text-[#F1F5F4] shadow-sm'
                  : 'text-[#4A625D] dark:text-[#8FB0AA] hover:text-[#0F1F1C] dark:hover:text-[#F1F5F4]'
              }`}
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('signup');
                setErrorMsg(null);
                setInfoMsg(null);
              }}
              className={`flex-1 py-2 px-3 text-sm font-medium rounded-lg transition-colors whitespace-nowrap ${
                mode === 'signup'
                  ? 'bg-white dark:bg-[#1A3138] text-[#0F1F1C] dark:text-[#F1F5F4] shadow-sm'
                  : 'text-[#4A625D] dark:text-[#8FB0AA] hover:text-[#0F1F1C] dark:hover:text-[#F1F5F4]'
              }`}
            >
              Create Account
            </button>
          </div>

          <div className="rounded-2xl bg-white dark:bg-[#122126] border border-[#DCE5E0] dark:border-[#1F353B] p-7 sm:p-9 shadow-sm">
            {/* Compact Collaboration Illustration */}
            <div className="mb-5 rounded-xl bg-gradient-to-r from-teal-50 via-emerald-50 to-amber-50/70 dark:from-[#162C31] dark:via-[#14292C] dark:to-[#24231A] border border-teal-200/70 dark:border-[#244149] p-3 flex items-center gap-3.5">
              <svg
                viewBox="0 0 96 64"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
                className="w-20 h-14 shrink-0"
                aria-hidden="true"
              >
                <rect x="2" y="2" width="92" height="60" rx="10" className="fill-white/80 dark:fill-[#0E1D21]" />
                <path
                  d="M24 38C36 20 60 20 72 38"
                  stroke="#14B8A6"
                  strokeWidth="2"
                  strokeDasharray="4 3"
                  strokeLinecap="round"
                />
                <path
                  d="M28 42H68"
                  stroke="#F59E0B"
                  strokeWidth="1.6"
                  strokeOpacity="0.6"
                  strokeLinecap="round"
                />
                <circle cx="24" cy="40" r="9" className="fill-teal-500/20 stroke-[#0F766E] dark:stroke-[#2DD4BF]" strokeWidth="1.8" />
                <circle cx="24" cy="37.5" r="3" fill="#0F766E" />
                <path d="M19 45C20 42 28 42 29 45" stroke="#0F766E" strokeWidth="1.6" strokeLinecap="round" />

                <circle cx="48" cy="22" r="10" className="fill-amber-400/25 stroke-[#D97706] dark:stroke-[#FBBF24]" strokeWidth="1.8" />
                <circle cx="48" cy="19.5" r="3.2" fill="#D97706" />
                <path d="M42.5 27.5C43.7 24.5 52.3 24.5 53.5 27.5" stroke="#D97706" strokeWidth="1.6" strokeLinecap="round" />

                <circle cx="72" cy="40" r="9" className="fill-emerald-500/20 stroke-[#059669] dark:stroke-[#34D399]" strokeWidth="1.8" />
                <circle cx="72" cy="37.5" r="3" fill="#059669" />
                <path d="M67 45C68 42 76 42 77 45" stroke="#059669" strokeWidth="1.6" strokeLinecap="round" />

                <circle cx="15" cy="16" r="2" fill="#14B8A6" fillOpacity="0.65" />
                <circle cx="81" cy="18" r="2.2" fill="#F59E0B" fillOpacity="0.7" />
              </svg>
              <div className="min-w-0">
                <p className="font-display text-xs font-semibold tracking-wide text-[#0F766E] dark:text-[#2DD4BF]">
                  {mode === 'signin'
                    ? 'Your network is active'
                    : mode === 'signup'
                      ? 'Build together faster'
                      : 'Account recovery'}
                </p>
                <p className="text-[11px] leading-snug text-[#4A625D] dark:text-[#98B3AE] mt-0.5">
                  Match skills, launch ideas, and swap expertise with verified builders.
                </p>
              </div>
            </div>

            <div className="mb-6">
              <h2 className="font-display text-2xl font-bold tracking-tight text-[#0F1F1C] dark:text-[#F1F5F4]">
                {mode === 'signin'
                  ? 'Welcome back'
                  : mode === 'signup'
                    ? 'Create your account'
                    : 'Reset your password'}
              </h2>
              <p className="font-display text-sm font-medium text-[#4A625D] dark:text-[#98B3AE] mt-1.5 leading-relaxed">
                {mode === 'signin'
                  ? 'Sign in to check your portfolio, messages, and skill matches.'
                  : mode === 'signup'
                    ? 'Set up your profile and start finding people to build with.'
                    : 'Enter your email address and we will help you recover access.'}
              </p>
            </div>

            {errorMsg && (
              <div className="mb-5 px-3.5 py-2.5 rounded-lg bg-rose-500/10 border border-rose-500/30 text-rose-700 dark:text-rose-300 text-xs leading-relaxed">
                {errorMsg}
              </div>
            )}
            {infoMsg && (
              <div className="mb-5 px-3.5 py-2.5 rounded-lg bg-[#35C9B5]/10 border border-[#35C9B5]/35 text-teal-800 dark:text-[#35C9B5] text-xs leading-relaxed">
                {infoMsg}
              </div>
            )}

            {mode === 'signin' && (
              <form onSubmit={handleSignIn} className="space-y-4">
                <div>
                  <label htmlFor="signin-email" className="block text-xs font-medium text-slate-700 dark:text-[#9AA8BD] mb-1.5">
                    Email address
                  </label>
                  <input
                    id="signin-email"
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@domain.com"
                    className="w-full px-3.5 py-2.5 text-sm rounded-lg bg-slate-50 dark:bg-[#0A1214] border border-[#CFDAD4] dark:border-[#243E45] text-[#0F1F1C] dark:text-[#F1F5F4] placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:border-[#0F766E] dark:focus:border-[#2DD4BF]"
                  />
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label htmlFor="signin-pass" className="text-xs font-medium text-slate-700 dark:text-[#9AA8BD]">
                      Password
                    </label>
                    <button
                      type="button"
                      onClick={() => {
                        setMode('forgot');
                        setErrorMsg(null);
                        setInfoMsg(null);
                      }}
                      className="text-xs text-[#0F766E] dark:text-[#2DD4BF] hover:underline"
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
                      className="w-full px-3.5 py-2.5 pr-10 text-sm rounded-lg bg-slate-50 dark:bg-[#0A1214] border border-[#CFDAD4] dark:border-[#243E45] text-[#0F1F1C] dark:text-[#F1F5F4] placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:border-[#0F766E] dark:focus:border-[#2DD4BF]"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPass((v) => !v)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
                      aria-label={showPass ? 'Hide password' : 'Show password'}
                    >
                      {showPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                <label className="flex items-center gap-2.5 text-xs text-slate-600 dark:text-[#9AA8BD] cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={rememberMe}
                    onChange={(e) => setRememberMe(e.target.checked)}
                    className="rounded border-slate-300 dark:border-[#243E45] accent-[#0F766E]"
                  />
                  <span>Remember me on this session</span>
                </label>

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-lg bg-[#0F766E] hover:bg-[#0D655E] dark:bg-[#14B8A6] dark:hover:bg-[#0D9488] text-white dark:text-[#071A19] text-sm font-semibold transition-colors disabled:opacity-60 whitespace-nowrap"
                >
                  <span>{loading ? 'Signing in...' : 'Sign In'}</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </form>
            )}

            {mode === 'signup' && (
              <form onSubmit={handleSignUp} className="space-y-3.5">
                <div>
                  <label htmlFor="signup-name" className="block text-xs font-medium text-slate-700 dark:text-[#9AA8BD] mb-1">
                    Full name
                  </label>
                  <input
                    id="signup-name"
                    type="text"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="Alex Rivera"
                    className="w-full px-3.5 py-2.5 text-sm rounded-lg bg-slate-50 dark:bg-[#0A1214] border border-[#CFDAD4] dark:border-[#243E45] text-[#0F1F1C] dark:text-[#F1F5F4] focus:outline-none focus:border-[#0F766E] dark:focus:border-[#2DD4BF]"
                  />
                </div>

                <div>
                  <label htmlFor="signup-email" className="block text-xs font-medium text-slate-700 dark:text-[#9AA8BD] mb-1">
                    Email address
                  </label>
                  <input
                    id="signup-email"
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="alex@studio.io"
                    className="w-full px-3.5 py-2.5 text-sm rounded-lg bg-slate-50 dark:bg-[#0A1214] border border-[#CFDAD4] dark:border-[#243E45] text-[#0F1F1C] dark:text-[#F1F5F4] focus:outline-none focus:border-[#0F766E] dark:focus:border-[#2DD4BF]"
                  />
                </div>

                <div>
                  <label htmlFor="signup-cat" className="block text-xs font-medium text-slate-700 dark:text-[#9AA8BD] mb-1">
                    User category
                  </label>
                  <select
                    id="signup-cat"
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    className="w-full px-3.5 py-2.5 text-sm rounded-lg bg-slate-50 dark:bg-[#0A1214] border border-[#CFDAD4] dark:border-[#243E45] text-[#0F1F1C] dark:text-[#F1F5F4] focus:outline-none focus:border-[#0F766E] dark:focus:border-[#2DD4BF]"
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
                    <label htmlFor="signup-pass" className="block text-xs font-medium text-slate-700 dark:text-[#9AA8BD] mb-1">
                      Password
                    </label>
                    <input
                      id="signup-pass"
                      type="password"
                      required
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Min 8 chars + number"
                      className="w-full px-3.5 py-2.5 text-sm rounded-lg bg-slate-50 dark:bg-[#0A1214] border border-[#CFDAD4] dark:border-[#243E45] text-[#0F1F1C] dark:text-[#F1F5F4] focus:outline-none focus:border-[#0F766E] dark:focus:border-[#2DD4BF]"
                    />
                  </div>
                  <div>
                    <label htmlFor="signup-confirm" className="block text-xs font-medium text-slate-700 dark:text-[#9AA8BD] mb-1">
                      Confirm password
                    </label>
                    <input
                      id="signup-confirm"
                      type="password"
                      required
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      placeholder="Re-enter password"
                      className="w-full px-3.5 py-2.5 text-sm rounded-lg bg-slate-50 dark:bg-[#0A1214] border border-[#CFDAD4] dark:border-[#243E45] text-[#0F1F1C] dark:text-[#F1F5F4] focus:outline-none focus:border-[#0F766E] dark:focus:border-[#2DD4BF]"
                    />
                  </div>
                </div>

                <label className="flex items-start gap-2.5 text-xs text-slate-600 dark:text-[#9AA8BD] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={agreedTerms}
                    onChange={(e) => setAgreedTerms(e.target.checked)}
                    className="mt-0.5 rounded border-slate-300 dark:border-[#243E45] accent-[#0F766E]"
                  />
                  <span>I agree to NEXORA’s collaboration guidelines, fair-exchange principles, and privacy terms.</span>
                </label>

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-lg bg-[#0F766E] hover:bg-[#0D655E] dark:bg-[#14B8A6] dark:hover:bg-[#0D9488] text-white dark:text-[#071A19] text-sm font-semibold transition-colors disabled:opacity-60 whitespace-nowrap"
                >
                  <span>{loading ? 'Creating Account...' : 'Create Account'}</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </form>
            )}

            {mode === 'forgot' && (
              <form onSubmit={handleForgot} className="space-y-4">
                <div>
                  <label htmlFor="forgot-email" className="block text-xs font-medium text-slate-700 dark:text-[#9AA8BD] mb-1.5">
                    Account email address
                  </label>
                  <input
                    id="forgot-email"
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@domain.com"
                    className="w-full px-3.5 py-2.5 text-sm rounded-lg bg-slate-50 dark:bg-[#0A1214] border border-[#CFDAD4] dark:border-[#243E45] text-[#0F1F1C] dark:text-[#F1F5F4] focus:outline-none focus:border-[#0F766E] dark:focus:border-[#2DD4BF]"
                  />
                </div>
                <button
                  type="submit"
                  disabled={loading}
                  className="w-full py-2.5 px-4 rounded-lg bg-[#0F766E] hover:bg-[#0D655E] dark:bg-[#14B8A6] dark:hover:bg-[#0D9488] text-white dark:text-[#071A19] text-sm font-semibold transition-colors disabled:opacity-60"
                >
                  {loading ? 'Submitting...' : 'Send Recovery Instructions'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMode('signin');
                    setErrorMsg(null);
                    setInfoMsg(null);
                  }}
                  className="w-full py-2 text-xs font-medium text-slate-500 dark:text-[#9AA8BD] hover:text-slate-900 dark:hover:text-[#F4F6FC]"
                >
                  Back to Sign In
                </button>
              </form>
            )}

            {/* Quick Demo Sign-In */}
            <div className="mt-7 pt-6 border-t border-[#E2E8E4] dark:border-[#1F353B]">
              <div className="flex items-center justify-between gap-2 mb-3.5">
                <div>
                  <p className="text-xs font-semibold text-[#0F1F1C] dark:text-[#F1F5F4]">
                    Try a sample account
                  </p>
                  <p className="text-[11px] text-[#59706B] dark:text-[#8FB0AA] mt-0.5">
                    Jump right in with pre-filled portfolios and active skill swaps
                  </p>
                </div>
                {demoAccounts.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setShowDemoDrawer((v) => !v)}
                    className="text-xs font-medium text-[#0F766E] dark:text-[#2DD4BF] hover:underline whitespace-nowrap shrink-0"
                  >
                    {showDemoDrawer ? 'Hide list' : `See all ${demoAccounts.length}`}
                  </button>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <button
                  type="button"
                  disabled={demoLoadingEmail !== null}
                  onClick={() => handleDemoEnter('maya@demo.nexora.ai')}
                  className="flex items-center justify-between gap-2.5 px-3.5 py-3 rounded-lg border border-[#DCE5E0] dark:border-[#243E45] bg-[#F6F8F7] dark:bg-[#172A30] hover:border-[#0F766E] dark:hover:border-[#2DD4BF] text-left transition-colors"
                >
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-[#0F1F1C] dark:text-[#F1F5F4] truncate">
                      Maya Lin
                    </p>
                    <p className="text-[11px] text-[#59706B] dark:text-[#8FB0AA] truncate mt-0.5">
                      Python · 3-person swap
                    </p>
                  </div>
                  <RefreshCw
                    className={`w-3.5 h-3.5 text-[#0F766E] dark:text-[#2DD4BF] shrink-0 ${
                      demoLoadingEmail === 'maya@demo.nexora.ai' ? 'animate-spin' : ''
                    }`}
                  />
                </button>

                <button
                  type="button"
                  disabled={demoLoadingEmail !== null}
                  onClick={() => handleDemoEnter('arjun@demo.nexora.ai')}
                  className="flex items-center justify-between gap-2.5 px-3.5 py-3 rounded-lg border border-[#DCE5E0] dark:border-[#243E45] bg-[#F6F8F7] dark:bg-[#172A30] hover:border-[#D97706] dark:hover:border-[#FBBF24] text-left transition-colors"
                >
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-[#0F1F1C] dark:text-[#F1F5F4] truncate">
                      Arjun Patel
                    </p>
                    <p className="text-[11px] text-[#59706B] dark:text-[#8FB0AA] truncate mt-0.5">
                      SQL · 4-person swap
                    </p>
                  </div>
                  <Users
                    className={`w-3.5 h-3.5 text-[#D97706] dark:text-[#FBBF24] shrink-0 ${
                      demoLoadingEmail === 'arjun@demo.nexora.ai' ? 'animate-spin' : ''
                    }`}
                  />
                </button>
              </div>

              {showDemoDrawer && demoAccounts.length > 0 && (
                <div className="mt-3 max-h-56 overflow-y-auto divide-y divide-[#E2E8E4] dark:divide-[#1F353B] rounded-lg border border-[#DCE5E0] dark:border-[#243E45] bg-[#F6F8F7] dark:bg-[#0A1214]">
                  {demoAccounts.map((acc) => (
                    <button
                      key={acc.id}
                      type="button"
                      disabled={demoLoadingEmail !== null}
                      onClick={() => handleDemoEnter(acc.email)}
                      className="w-full flex items-center gap-3 px-3 py-2.5 text-left hover:bg-[#EAF0EC] dark:hover:bg-[#172A30] transition-colors"
                    >
                      <UserAvatar name={acc.full_name} size="sm" />
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-semibold text-[#0F1F1C] dark:text-[#F1F5F4] truncate">
                            {acc.full_name}
                          </span>
                          <span className="text-[11px] text-[#0F766E] dark:text-[#2DD4BF] whitespace-nowrap">
                            {acc.cycle_group}
                          </span>
                        </div>
                        <p className="text-[11px] text-[#59706B] dark:text-[#8FB0AA] truncate">
                          Offers: {acc.offers.join(', ')} · Needs: {acc.needs.join(', ')}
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
