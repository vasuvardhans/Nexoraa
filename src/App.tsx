import React, { useCallback, useEffect, useState } from 'react';
import {
  LayoutDashboard,
  Briefcase,
  Sparkles,
  Users,
  GitBranch,
  MessageSquare,
  Handshake,
  Bell,
  BookOpen,
  Settings,
  LogOut,
  Menu,
  X,
  Sun,
  Moon,
  ShieldCheck,
} from 'lucide-react';
import { apiRequest, setAuthToken } from './api';
import { NexoraLogo, ToastStack, UserAvatar, type ToastMessage } from './components/NexoraBrand';
import { AuthPage } from './components/AuthPage';
import { OnboardingFlow } from './components/OnboardingFlow';
import { OverviewDashboard } from './components/OverviewDashboard';
import { PortfolioView } from './components/PortfolioView';
import { CreateOpportunityView } from './components/CreateOpportunityView';
import { MatchesView } from './components/MatchesView';
import { ExchangesView } from './components/ExchangesView';
import { CollaborationsView } from './components/CollaborationsView';
import { MessagesView, NotificationsView } from './components/MessagesAndNotifications';
import { CollabRequestModal, SettingsView, UserProfileModal } from './components/SettingsAndModals';
import { ReadMeView } from './components/ReadMeView';
import type { NavTab, UserProfileBundle } from './types';

const NAV_ITEMS: { id: NavTab; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: 'overview', label: 'Home', icon: LayoutDashboard },
  { id: 'portfolio', label: 'My Portfolio', icon: Briefcase },
  { id: 'create-opportunity', label: 'Project & Post', icon: Sparkles },
  { id: 'matches', label: 'Matches', icon: Users },
  { id: 'exchanges', label: 'Skill Exchanges', icon: GitBranch },
  { id: 'messages', label: 'Messages', icon: MessageSquare },
  { id: 'collaborations', label: 'Collaborations', icon: Handshake },
  { id: 'notifications', label: 'Notifications', icon: Bell },
  { id: 'readme', label: 'Read Me', icon: BookOpen },
  { id: 'settings', label: 'Settings', icon: Settings },
];

const TAB_TITLES: Record<NavTab, string> = {
  overview: 'Home',
  portfolio: 'My Portfolio',
  'create-opportunity': 'Project & Post',
  matches: 'Matches',
  exchanges: 'Skill Exchanges',
  messages: 'Messages',
  collaborations: 'Collaborations',
  notifications: 'Notifications',
  readme: 'Read Me',
  settings: 'Settings',
};

export default function App() {
  const [theme, setTheme] = useState<'dark' | 'light'>(() => {
    try {
      const saved = window.localStorage.getItem('nexora_theme');
      return saved === 'dark' ? 'dark' : 'light';
    } catch {
      return 'light';
    }
  });
  const [user, setUser] = useState<UserProfileBundle | null>(null);
  const [restoringSession, setRestoringSession] = useState(true);
  const [showPublicReadMe, setShowPublicReadMe] = useState(false);
  const [activeTab, setActiveTab] = useState<NavTab>('overview');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [unreadNotifications, setUnreadNotifications] = useState(0);
  const [unreadMessages, setUnreadMessages] = useState(0);
  const [messagePartnerId, setMessagePartnerId] = useState<number | null>(null);
  const [inspectProfileId, setInspectProfileId] = useState<number | null>(null);
  const [collabModalTarget, setCollabModalTarget] = useState<{
    userId: number;
    name: string;
    offers: string[];
    needs: string[];
    opportunityId?: number;
    opportunityTitle?: string;
  } | null>(null);

  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const [refreshTick, setRefreshTick] = useState(0);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark');
    try {
      window.localStorage.setItem('nexora_theme', theme);
    } catch {
      // Ignore storage errors in restricted iframes
    }
  }, [theme]);

  const pushToast = useCallback((type: 'success' | 'error' | 'info', text: string) => {
    const id = Date.now() + Math.floor(Math.random() * 1000);
    setToasts((prev) => [...prev.slice(-3), { id, type, text }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4500);
  }, []);

  const dismissToast = useCallback((id: number) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const toggleTheme = useCallback(() => {
    setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));
  }, []);

  const refreshUnreadCounts = useCallback(() => {
    apiRequest<{ unread_count: number }>('/api/notifications')
      .then((res) => setUnreadNotifications(res.unread_count))
      .catch(() => {});
    apiRequest<{ conversations: { unread_count: number }[] }>('/api/messages/conversations')
      .then((res) => {
        setUnreadMessages(res.conversations.reduce((sum, c) => sum + c.unread_count, 0));
      })
      .catch(() => {});
  }, []);

  const refreshMe = useCallback(() => {
    apiRequest<{ user: UserProfileBundle }>('/api/auth/me')
      .then((res) => setUser(res.user))
      .catch(() => {});
  }, []);

  useEffect(() => {
    let active = true;
    apiRequest<{ user: UserProfileBundle }>('/api/auth/me')
      .then((res) => {
        if (!active) return;
        setUser(res.user);
        setTimeout(refreshUnreadCounts, 50);
      })
      .catch(() => {
        // Not signed in yet
      })
      .finally(() => {
        if (active) setRestoringSession(false);
      });
    return () => {
      active = false;
    };
  }, [refreshUnreadCounts]);

  const handleAuthenticated = (token: string, authedUser: UserProfileBundle) => {
    setAuthToken(token);
    setUser(authedUser);
    setActiveTab('overview');
    setTimeout(refreshUnreadCounts, 50);
  };

  const handleLogout = async () => {
    try {
      await apiRequest('/api/auth/logout', { method: 'POST' });
    } catch {
      // Clear local session regardless
    }
    setAuthToken(null);
    setUser(null);
    setActiveTab('overview');
    setMobileMenuOpen(false);
    pushToast('info', 'Signed out of NEXORA.');
  };

  const handleSwitchDemoPersona = async (email: string) => {
    try {
      const res = await apiRequest<{ token: string; user: UserProfileBundle }>('/api/auth/demo-login', {
        method: 'POST',
        body: { email },
      });
      setAuthToken(res.token);
      setUser(res.user);
      setRefreshTick((t) => t + 1);
      pushToast('info', `Switched to demo profile: ${res.user.full_name}.`);
      setTimeout(refreshUnreadCounts, 50);
    } catch (err) {
      pushToast('error', err instanceof Error ? err.message : 'Unable to switch demo account.');
    }
  };

  const handleOpenMessage = (partnerId: number) => {
    setMessagePartnerId(partnerId);
    setActiveTab('messages');
  };

  if (restoringSession) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#F7F8FC] dark:bg-[#0B1020] text-slate-600 dark:text-[#9AA8BD]">
        <div className="flex flex-col items-center gap-4">
          <NexoraLogo />
          <p className="text-xs">Loading your workspace...</p>
        </div>
      </div>
    );
  }

  // Page 1: Split-screen Authentication (or Public Read Me Guide)
  if (!user) {
    if (showPublicReadMe) {
      return (
        <>
          <ReadMeView
            standalone
            theme={theme}
            onToggleTheme={toggleTheme}
            onBackToAuth={() => setShowPublicReadMe(false)}
          />
          <ToastStack toasts={toasts} onDismiss={dismissToast} />
        </>
      );
    }

    return (
      <>
        <AuthPage
          theme={theme}
          onToggleTheme={toggleTheme}
          onOpenReadMe={() => setShowPublicReadMe(true)}
          onAuthenticated={handleAuthenticated}
          onToast={pushToast}
        />
        <ToastStack toasts={toasts} onDismiss={dismissToast} />
      </>
    );
  }

  // Page 2: Onboarding & Profile Creation for new users
  if (!user.onboarding_completed) {
    return (
      <>
        <OnboardingFlow
          user={user}
          onComplete={(updated) => {
            setUser(updated);
            setActiveTab('portfolio');
          }}
          onToast={pushToast}
        />
        <ToastStack toasts={toasts} onDismiss={dismissToast} />
      </>
    );
  }

  // Pages 3–10: Authenticated SaaS Workspace
  return (
    <div className="min-h-screen flex bg-[#F7F8FC] dark:bg-[#0B1020] text-slate-900 dark:text-[#F4F6FC]">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:flex-col w-64 shrink-0 bg-white dark:bg-[#121A2B] border-r border-slate-200 dark:border-[#1E2B44] sticky top-0 h-screen">
        <div className="h-16 px-5 flex items-center border-b border-slate-200 dark:border-[#1E2B44]">
          <button
            type="button"
            onClick={() => setActiveTab('overview')}
            className="focus:outline-none"
          >
            <NexoraLogo />
          </button>
        </div>

        <nav className="flex-1 px-4 py-5 space-y-1.5 overflow-y-auto" aria-label="Primary sidebar navigation">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            const count =
              item.id === 'messages'
                ? unreadMessages
                : item.id === 'notifications'
                  ? unreadNotifications
                  : 0;

            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`w-full flex items-center justify-between gap-2.5 px-3.5 py-2.5 rounded-lg text-sm font-medium transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#796BFF]/40 ${
                  active
                    ? 'bg-[#796BFF]/12 text-[#5B4CEB] dark:text-[#F4F6FC]'
                    : 'text-slate-600 dark:text-[#9AA8BD] hover:text-slate-900 dark:hover:text-[#F4F6FC] hover:bg-slate-100/80 dark:hover:bg-[#182338]'
                }`}
              >
                <span className="inline-flex items-center gap-3 min-w-0">
                  <Icon
                    className={`w-4 h-4 shrink-0 ${
                      active ? 'text-[#5B4CEB] dark:text-[#35C9B5]' : 'text-slate-400 dark:text-[#9AA8BD]'
                    }`}
                  />
                  <span className="truncate">{item.label}</span>
                </span>
                {count > 0 && (
                  <span className="font-mono tabular-nums text-[11px] font-semibold text-[#5B4CEB] dark:text-[#35C9B5]">
                    {count}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        <div className="p-4 border-t border-slate-200 dark:border-[#1E2B44] space-y-2.5">
          <div className="flex items-center gap-3 px-2 py-1.5">
            <UserAvatar name={user.full_name} avatarUrl={user.profile.avatar_url} size="sm" />
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-1.5">
                <p className="text-xs font-semibold text-slate-900 dark:text-[#F4F6FC] truncate">
                  {user.full_name}
                </p>
                {user.is_verified && <ShieldCheck className="w-3.5 h-3.5 text-[#0D9488] dark:text-[#35C9B5] shrink-0" />}
              </div>
              <p className="text-[11px] text-slate-500 dark:text-[#9AA8BD] truncate">
                {user.is_demo ? 'Demo Account' : user.category}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={handleLogout}
            className="w-full flex items-center gap-3 px-3.5 py-2.5 rounded-lg text-xs font-medium text-slate-600 dark:text-[#9AA8BD] hover:text-rose-600 dark:hover:text-rose-400 hover:bg-slate-100 dark:hover:bg-[#182338] transition-colors whitespace-nowrap"
          >
            <LogOut className="w-4 h-4 shrink-0" />
            <span>Sign out</span>
          </button>
        </div>
      </aside>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="w-64 bg-white dark:bg-[#121A2B] border-r border-slate-200 dark:border-[#1E2B44] flex flex-col h-full">
            <div className="h-16 px-5 flex items-center justify-between border-b border-slate-200 dark:border-[#1E2B44]">
              <NexoraLogo />
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                className="p-1 text-slate-500"
                aria-label="Close navigation menu"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
              {NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                const active = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      setActiveTab(item.id);
                      setMobileMenuOpen(false);
                    }}
                    className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium ${
                      active
                        ? 'bg-[#796BFF]/14 text-[#5B4CEB] dark:text-[#F4F6FC]'
                        : 'text-slate-600 dark:text-[#9AA8BD]'
                    }`}
                  >
                    <Icon className="w-4 h-4" />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </nav>
            <div className="p-3 border-t border-slate-200 dark:border-[#1E2B44]">
              <button
                type="button"
                onClick={handleLogout}
                className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium text-rose-500"
              >
                <LogOut className="w-4 h-4" />
                <span>Logout</span>
              </button>
            </div>
          </div>
          <div className="flex-1 bg-black/50" onClick={() => setMobileMenuOpen(false)} />
        </div>
      )}

      {/* Main Viewport */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Contextual Top Bar */}
        <header className="h-16 px-5 sm:px-10 flex items-center justify-between gap-4 border-b border-slate-200 dark:border-[#1E2B44] bg-white/95 dark:bg-[#121A2B]/95 backdrop-blur sticky top-0 z-30">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden p-2 rounded-lg text-slate-600 dark:text-[#9AA8BD] hover:bg-slate-100 dark:hover:bg-[#182338]"
              aria-label="Open menu"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-[#9AA8BD] truncate">
              <span className="font-semibold text-slate-900 dark:text-[#F4F6FC]">NEXORA</span>
              <span aria-hidden="true">/</span>
              <span className="truncate">{TAB_TITLES[activeTab]}</span>
            </div>
          </div>

          <div className="flex items-center gap-3.5 shrink-0">
            {user.is_demo && (
              <div className="hidden md:flex items-center gap-2 text-xs text-amber-700 dark:text-amber-300 pr-3 border-r border-slate-200 dark:border-[#24324D]">
                <span>Demo account:</span>
                <button
                  type="button"
                  onClick={() =>
                    handleSwitchDemoPersona(
                      user.email === 'maya@demo.nexora.ai'
                        ? 'arjun@demo.nexora.ai'
                        : 'maya@demo.nexora.ai'
                    )
                  }
                  className="font-medium underline hover:text-[#5B4CEB] dark:hover:text-[#35C9B5] whitespace-nowrap"
                >
                  Switch to {user.email === 'maya@demo.nexora.ai' ? 'Arjun (4-person swap)' : 'Maya (3-person swap)'}
                </button>
              </div>
            )}

            <button
              type="button"
              onClick={toggleTheme}
              className="p-2.5 rounded-lg border border-slate-200 dark:border-[#24324D] text-slate-600 dark:text-[#9AA8BD] hover:text-slate-900 dark:hover:text-[#F4F6FC] hover:bg-slate-50 dark:hover:bg-[#182338] transition-colors"
              aria-label="Toggle dark or light theme"
            >
              {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('create-opportunity')}
              className="px-4 py-2 rounded-lg bg-[#5B4CEB] hover:bg-[#4F40DC] dark:bg-[#796BFF] dark:hover:bg-[#6A5AEF] text-white text-xs font-medium transition-colors whitespace-nowrap shrink-0"
            >
              New Project Post
            </button>
          </div>
        </header>

        {/* Active Page Canvas */}
        <main className="flex-1 w-full max-w-[1260px] mx-auto px-5 sm:px-10 py-9 sm:py-10">
          {activeTab === 'overview' && (
            <OverviewDashboard
              key={`ov-${user.id}-${refreshTick}`}
              user={user}
              theme={theme}
              onNavigate={setActiveTab}
              onViewProfile={setInspectProfileId}
              onRequestCollab={setCollabModalTarget}
              onStatsSync={({ unreadNotifications: un, unreadMessages: um }) => {
                setUnreadNotifications(un);
                setUnreadMessages(um);
              }}
            />
          )}

          {activeTab === 'portfolio' && (
            <PortfolioView key={`port-${user.id}`} user={user} onUserUpdated={setUser} onToast={pushToast} />
          )}

          {activeTab === 'create-opportunity' && (
            <CreateOpportunityView
              key={`create-${user.id}`}
              onPublished={() => {
                refreshMe();
                refreshUnreadCounts();
              }}
              onNavigate={setActiveTab}
              onViewProfile={setInspectProfileId}
              onOpenMessage={handleOpenMessage}
              onRequestCollab={setCollabModalTarget}
              onToast={pushToast}
            />
          )}

          {activeTab === 'matches' && (
            <MatchesView
              key={`mat-${user.id}-${refreshTick}`}
              onViewProfile={setInspectProfileId}
              onRequestCollab={setCollabModalTarget}
              onToast={pushToast}
            />
          )}

          {activeTab === 'exchanges' && (
            <ExchangesView
              key={`ex-${user.id}-${refreshTick}`}
              currentUserId={user.id}
              theme={theme}
              onViewProfile={setInspectProfileId}
              onNavigate={setActiveTab}
              onToast={pushToast}
            />
          )}

          {activeTab === 'messages' && (
            <MessagesView
              key={`msg-${user.id}`}
              currentUserId={user.id}
              initialPartnerId={messagePartnerId}
              onViewProfile={setInspectProfileId}
              onUnreadChange={refreshUnreadCounts}
              onToast={pushToast}
            />
          )}

          {activeTab === 'collaborations' && (
            <CollaborationsView
              key={`col-${user.id}-${refreshTick}`}
              currentUserId={user.id}
              onViewProfile={setInspectProfileId}
              onOpenMessage={handleOpenMessage}
              onRequestCollab={setCollabModalTarget}
              onToast={pushToast}
            />
          )}

          {activeTab === 'notifications' && (
            <NotificationsView
              key={`notif-${user.id}-${refreshTick}`}
              onNavigate={setActiveTab}
              onUnreadChange={refreshUnreadCounts}
            />
          )}

          {activeTab === 'readme' && <ReadMeView onNavigate={setActiveTab} />}

          {activeTab === 'settings' && (
            <SettingsView
              key={`set-${user.id}`}
              user={user}
              theme={theme}
              onToggleTheme={toggleTheme}
              onUserUpdated={setUser}
              onUnblocked={() => setRefreshTick((t) => t + 1)}
              onToast={pushToast}
            />
          )}
        </main>
      </div>

      {/* Global Profile Inspection Modal */}
      {inspectProfileId !== null && (
        <UserProfileModal
          userId={inspectProfileId}
          currentUserId={user.id}
          onClose={() => setInspectProfileId(null)}
          onMessage={handleOpenMessage}
          onRequestCollab={setCollabModalTarget}
          onBlocked={() => setRefreshTick((t) => t + 1)}
          onToast={pushToast}
        />
      )}

      {/* Global Collaboration Request Modal */}
      {collabModalTarget && (
        <CollabRequestModal
          target={collabModalTarget}
          myOffers={[...user.services.map((s) => s.title), ...user.skills.map((s) => s.skill_name)]}
          onClose={() => setCollabModalTarget(null)}
          onSent={() => {
            setRefreshTick((t) => t + 1);
            refreshUnreadCounts();
          }}
          onToast={pushToast}
        />
      )}

      <ToastStack toasts={toasts} onDismiss={dismissToast} />
    </div>
  );
}
