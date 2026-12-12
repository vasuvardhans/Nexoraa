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
    <div className="min-h-screen flex flex-col lg:flex-row bg-[#F7F8FC] dark:bg-[#0B1020] text-slate-900 dark:text-[#F4F6FC]">
      {/* Left Narrative & Illustration Panel */}
      <section className="lg:w-[52%] xl:w-[55%] relative flex flex-col justify-between p-8 sm:p-12 lg:p-16 bg-white dark:bg-[#0E1528] border-b lg:border-b-0 lg:border-r border-slate-200 dark:border-[#1E2B44]">
        <div className="flex items-center justify-between gap-4">
          <NexoraLogo />
          <div className="flex items-center gap-2.5 shrink-0">
            {onOpenReadMe && (
              <button
                type="button"
                onClick={onOpenReadMe}
                className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg border border-slate-200 dark:border-[#24324D] text-slate-700 dark:text-[#F4F6FC] hover:border-[#5B4CEB] hover:text-[#5B4CEB] dark:hover:text-[#35C9B5] transition-colors whitespace-nowrap shrink-0"
              >
                <BookOpen className="w-3.5 h-3.5" />
                <span>Read Me</span>
              </button>
            )}
            <button
              type="button"
              onClick={onToggleTheme}
              className="inline-flex items-center gap-2 px-3 py-2 text-xs font-medium rounded-lg border border-slate-200 dark:border-[#24324D] text-slate-600 dark:text-[#9AA8BD] hover:text-slate-900 dark:hover:text-[#F4F6FC] hover:bg-slate-50 dark:hover:bg-[#182338] transition-colors whitespace-nowrap shrink-0"
              aria-label="Toggle color theme"
            >
              {theme === 'dark' ? <Sun className="w-3.5 h-3.5" /> : <Moon className="w-3.5 h-3.5" />}
              <span>{theme === 'dark' ? 'Light theme' : 'Dark theme'}</span>
            </button>
          </div>
        </div>

        <div className="my-10 lg:my-8 max-w-xl">
          <p className="text-xs font-semibold tracking-wide text-[#5B4CEB] dark:text-[#A78BFA] mb-3.5">
            Skill Sharing & Project Collaboration
          </p>
          <h1 className="font-display text-3xl sm:text-4xl xl:text-[2.75rem] font-bold tracking-tight leading-[1.14] text-slate-900 dark:text-[#F4F6FC] mb-5">
            Beyond Networking. Into Opportunity.
          </h1>
          <p className="text-[15px] sm:text-base leading-relaxed text-slate-600 dark:text-[#9AA8BD] mb-9">
            Find people with the skills your project needs, share what you know best, and team up on real work
            without cold outreach.
          </p>

          {/* Editorial Network Illustration */}
          <div className="relative overflow-hidden rounded-xl border border-slate-200 dark:border-[#24324D] bg-[#0B1020] aspect-[4/3] max-h-[340px] w-full">
            <img
              src="/src/assets/images/nexora_auth_network_1797044177573.jpg"
              alt="People collaborating across complementary skills and shared projects"
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#0B1020]/85 via-transparent to-transparent pointer-events-none" />
            <div className="absolute bottom-4 left-5 right-5 flex flex-wrap items-center justify-between gap-2 text-xs text-[#F4F6FC]/90">
              <span>Project Skill Check · Rated Collaborators · 3+ Person Skill Swaps</span>
              <span className="font-mono tabular-nums text-[#35C9B5]">7 sample profiles ready</span>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-4 pt-6 border-t border-slate-200 dark:border-[#1E2B44] text-xs text-slate-500 dark:text-[#9AA8BD]">
          <span>Share what you do well · Find the skills you are missing</span>
          <span>Verified portfolios · Direct chat · Group agreements</span>
        </div>
      </section>

      {/* Right Authentication Card Panel */}
      <section className="flex-1 flex flex-col justify-center items-center p-6 sm:p-10 lg:p-14">
        <div className="w-full max-w-[440px]">
          {/* Mode Switcher */}
          <div className="flex items-center gap-1 p-1 rounded-lg bg-slate-200/70 dark:bg-[#121A2B] border border-slate-200 dark:border-[#1E2B44] mb-6">
            <button
              type="button"
              onClick={() => {
                setMode('signin');
                setErrorMsg(null);
                setInfoMsg(null);
              }}
              className={`flex-1 py-2 px-3 text-sm font-medium rounded-md transition-colors whitespace-nowrap ${
                mode === 'signin'
                  ? 'bg-white dark:bg-[#182338] text-slate-900 dark:text-[#F4F6FC] shadow-sm'
                  : 'text-slate-600 dark:text-[#9AA8BD] hover:text-slate-900 dark:hover:text-[#F4F6FC]'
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
              className={`flex-1 py-2 px-3 text-sm font-medium rounded-md transition-colors whitespace-nowrap ${
                mode === 'signup'
                  ? 'bg-white dark:bg-[#182338] text-slate-900 dark:text-[#F4F6FC] shadow-sm'
                  : 'text-slate-600 dark:text-[#9AA8BD] hover:text-slate-900 dark:hover:text-[#F4F6FC]'
              }`}
            >
              Create Account
            </button>
          </div>

          <div className="rounded-xl bg-white dark:bg-[#121A2B] border border-slate-200 dark:border-[#24324D] p-7 sm:p-9">
            <div className="mb-7">
              <h2 className="font-display text-xl font-bold text-slate-900 dark:text-[#F4F6FC]">
                {mode === 'signin'
                  ? 'Welcome back'
                  : mode === 'signup'
                    ? 'Create your account'
                    : 'Reset your password'}
              </h2>
              <p className="text-sm text-slate-600 dark:text-[#9AA8BD] mt-1.5 leading-relaxed">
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
                    className="w-full px-3.5 py-2.5 text-sm rounded-lg bg-slate-50 dark:bg-[#0B1020] border border-slate-300 dark:border-[#24324D] text-slate-900 dark:text-[#F4F6FC] placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:border-[#796BFF]"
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
                      className="text-xs text-[#5B4CEB] dark:text-[#A78BFA] hover:underline"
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
                      className="w-full px-3.5 py-2.5 pr-10 text-sm rounded-lg bg-slate-50 dark:bg-[#0B1020] border border-slate-300 dark:border-[#24324D] text-slate-900 dark:text-[#F4F6FC] placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:border-[#796BFF]"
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
                    className="rounded border-slate-300 dark:border-[#24324D] accent-[#796BFF]"
                  />
                  <span>Remember me on this session</span>
                </label>

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-lg bg-[#796BFF] hover:bg-[#6A5AEF] text-white text-sm font-medium transition-colors disabled:opacity-60 whitespace-nowrap"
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
                    className="w-full px-3.5 py-2.5 text-sm rounded-lg bg-slate-50 dark:bg-[#0B1020] border border-slate-300 dark:border-[#24324D] text-slate-900 dark:text-[#F4F6FC] focus:outline-none focus:border-[#796BFF]"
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
                    className="w-full px-3.5 py-2.5 text-sm rounded-lg bg-slate-50 dark:bg-[#0B1020] border border-slate-300 dark:border-[#24324D] text-slate-900 dark:text-[#F4F6FC] focus:outline-none focus:border-[#796BFF]"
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
                    className="w-full px-3.5 py-2.5 text-sm rounded-lg bg-slate-50 dark:bg-[#0B1020] border border-slate-300 dark:border-[#24324D] text-slate-900 dark:text-[#F4F6FC] focus:outline-none focus:border-[#796BFF]"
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
                      className="w-full px-3.5 py-2.5 text-sm rounded-lg bg-slate-50 dark:bg-[#0B1020] border border-slate-300 dark:border-[#24324D] text-slate-900 dark:text-[#F4F6FC] focus:outline-none focus:border-[#796BFF]"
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
                      className="w-full px-3.5 py-2.5 text-sm rounded-lg bg-slate-50 dark:bg-[#0B1020] border border-slate-300 dark:border-[#24324D] text-slate-900 dark:text-[#F4F6FC] focus:outline-none focus:border-[#796BFF]"
                    />
                  </div>
                </div>

                <label className="flex items-start gap-2.5 text-xs text-slate-600 dark:text-[#9AA8BD] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={agreedTerms}
                    onChange={(e) => setAgreedTerms(e.target.checked)}
                    className="mt-0.5 rounded border-slate-300 dark:border-[#24324D] accent-[#796BFF]"
                  />
                  <span>I agree to NEXORA’s collaboration guidelines, fair-exchange principles, and privacy terms.</span>
                </label>

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-lg bg-[#796BFF] hover:bg-[#6A5AEF] text-white text-sm font-medium transition-colors disabled:opacity-60 whitespace-nowrap"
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
                    className="w-full px-3.5 py-2.5 text-sm rounded-lg bg-slate-50 dark:bg-[#0B1020] border border-slate-300 dark:border-[#24324D] text-slate-900 dark:text-[#F4F6FC] focus:outline-none focus:border-[#796BFF]"
                  />
                </div>
                <button
                  type="submit"
                  disabled={loading}
                  className="w-full py-2.5 px-4 rounded-lg bg-[#796BFF] hover:bg-[#6A5AEF] text-white text-sm font-medium transition-colors disabled:opacity-60"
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
            <div className="mt-7 pt-6 border-t border-slate-200 dark:border-[#24324D]">
              <div className="flex items-center justify-between gap-2 mb-3.5">
                <div>
                  <p className="text-xs font-semibold text-slate-800 dark:text-[#F4F6FC]">
                    Try a sample account
                  </p>
                  <p className="text-[11px] text-slate-500 dark:text-[#9AA8BD] mt-0.5">
                    Jump right in with pre-filled portfolios and active skill swaps
                  </p>
                </div>
                {demoAccounts.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setShowDemoDrawer((v) => !v)}
                    className="text-xs font-medium text-[#5B4CEB] dark:text-[#35C9B5] hover:underline whitespace-nowrap shrink-0"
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
                  className="flex items-center justify-between gap-2.5 px-3.5 py-3 rounded-lg border border-slate-200 dark:border-[#24324D] bg-slate-50 dark:bg-[#182338] hover:border-[#796BFF] text-left transition-colors"
                >
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-slate-900 dark:text-[#F4F6FC] truncate">
                      Maya Lin
                    </p>
                    <p className="text-[11px] text-slate-500 dark:text-[#9AA8BD] truncate mt-0.5">
                      Python · 3-person swap
                    </p>
                  </div>
                  <RefreshCw
                    className={`w-3.5 h-3.5 text-[#5B4CEB] dark:text-[#796BFF] shrink-0 ${
                      demoLoadingEmail === 'maya@demo.nexora.ai' ? 'animate-spin' : ''
                    }`}
                  />
                </button>

                <button
                  type="button"
                  disabled={demoLoadingEmail !== null}
                  onClick={() => handleDemoEnter('arjun@demo.nexora.ai')}
                  className="flex items-center justify-between gap-2.5 px-3.5 py-3 rounded-lg border border-slate-200 dark:border-[#24324D] bg-slate-50 dark:bg-[#182338] hover:border-[#35C9B5] text-left transition-colors"
                >
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-slate-900 dark:text-[#F4F6FC] truncate">
                      Arjun Patel
                    </p>
                    <p className="text-[11px] text-slate-500 dark:text-[#9AA8BD] truncate mt-0.5">
                      SQL · 4-person swap
                    </p>
                  </div>
                  <Users
                    className={`w-3.5 h-3.5 text-[#0D9488] dark:text-[#35C9B5] shrink-0 ${
                      demoLoadingEmail === 'arjun@demo.nexora.ai' ? 'animate-spin' : ''
                    }`}
                  />
                </button>
              </div>

              {showDemoDrawer && demoAccounts.length > 0 && (
                <div className="mt-3 max-h-56 overflow-y-auto divide-y divide-slate-200 dark:divide-[#24324D] rounded-lg border border-slate-200 dark:border-[#24324D] bg-slate-50 dark:bg-[#0B1020]">
                  {demoAccounts.map((acc) => (
                    <button
                      key={acc.id}
                      type="button"
                      disabled={demoLoadingEmail !== null}
                      onClick={() => handleDemoEnter(acc.email)}
                      className="w-full flex items-center gap-3 px-3 py-2.5 text-left hover:bg-slate-100 dark:hover:bg-[#182338] transition-colors"
                    >
                      <UserAvatar name={acc.full_name} size="sm" />
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-semibold text-slate-900 dark:text-[#F4F6FC] truncate">
                            {acc.full_name}
                          </span>
                          <span className="text-[11px] text-[#5B4CEB] dark:text-[#A78BFA] whitespace-nowrap">
                            {acc.cycle_group}
                          </span>
                        </div>
                        <p className="text-[11px] text-slate-500 dark:text-[#9AA8BD] truncate">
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
