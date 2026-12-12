import React, { useEffect, useRef, useState } from 'react';
import { Send, CheckCheck, Bell, ShieldCheck, ArrowRight, Plus } from 'lucide-react';
import { apiRequest } from '../api';
import { UserAvatar } from './NexoraBrand';
import type {
  ConversationSummary,
  MatchResult,
  MessageItem,
  NavTab,
  NotificationItem,
  UserProfileBundle,
} from '../types';

interface MessagesViewProps {
  currentUserId: number;
  initialPartnerId: number | null;
  onViewProfile: (userId: number) => void;
  onUnreadChange: () => void;
  onToast: (type: 'success' | 'error' | 'info', text: string) => void;
}

export function MessagesView({
  currentUserId,
  initialPartnerId,
  onViewProfile,
  onUnreadChange,
  onToast,
}: MessagesViewProps) {
  const [conversations, setConversations] = useState<ConversationSummary[]>([]);
  const [selectedPartnerId, setSelectedPartnerId] = useState<number | null>(initialPartnerId);
  const [selectedPartnerMeta, setSelectedPartnerMeta] = useState<{
    name: string;
    headline: string;
    isVerified: boolean;
  } | null>(null);
  const [messages, setMessages] = useState<MessageItem[]>([]);
  const [draft, setDraft] = useState('');
  const [sending, setSending] = useState(false);
  const [showNewChatPicker, setShowNewChatPicker] = useState(false);
  const [directory, setDirectory] = useState<MatchResult[]>([]);
  const endRef = useRef<HTMLDivElement | null>(null);

  const loadConversations = () => {
    apiRequest<{ conversations: ConversationSummary[] }>('/api/messages/conversations')
      .then((res) => {
        setConversations(res.conversations);
        if (!selectedPartnerId && !initialPartnerId && res.conversations.length > 0) {
          setSelectedPartnerId(res.conversations[0].partner_id);
        }
      })
      .catch(() => {});
  };

  useEffect(() => {
    loadConversations();
    apiRequest<{ matches: MatchResult[] }>('/api/matches')
      .then((res) => setDirectory(res.matches))
      .catch(() => {});
  }, [currentUserId]);

  useEffect(() => {
    if (initialPartnerId) {
      setSelectedPartnerId(initialPartnerId);
    }
  }, [initialPartnerId]);

  useEffect(() => {
    if (!selectedPartnerId) return;
    let active = true;
    const found = conversations.find((c) => c.partner_id === selectedPartnerId);
    if (found) {
      setSelectedPartnerMeta({
        name: found.partner_name,
        headline: found.partner_headline,
        isVerified: found.partner_is_verified,
      });
      return;
    }
    const fromDir = directory.find((d) => d.user_id === selectedPartnerId);
    if (fromDir) {
      setSelectedPartnerMeta({
        name: fromDir.full_name,
        headline: fromDir.headline,
        isVerified: fromDir.is_verified,
      });
      return;
    }

    apiRequest<{ user: UserProfileBundle }>(`/api/users/${selectedPartnerId}`)
      .then((res) => {
        if (!active) return;
        setSelectedPartnerMeta({
          name: res.user.full_name,
          headline: res.user.profile.headline || res.user.category,
          isVerified: res.user.is_verified,
        });
      })
      .catch(() => {});

    return () => {
      active = false;
    };
  }, [selectedPartnerId, conversations, directory]);

  useEffect(() => {
    if (!selectedPartnerId) return;
    apiRequest<{ messages: MessageItem[] }>(`/api/messages/${selectedPartnerId}`)
      .then((res) => {
        setMessages(res.messages);
        loadConversations();
        onUnreadChange();
      })
      .catch((err) => onToast('error', err instanceof Error ? err.message : 'Unable to load thread.'));
  }, [selectedPartnerId]);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages.length]);

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedPartnerId || !draft.trim()) return;
    setSending(true);
    try {
      const res = await apiRequest<{ message: MessageItem }>('/api/messages', {
        method: 'POST',
        body: { receiver_id: selectedPartnerId, content: draft.trim() },
      });
      setMessages((prev) => [...prev, res.message]);
      setDraft('');
      loadConversations();
    } catch (err) {
      onToast('error', err instanceof Error ? err.message : 'Failed to send message.');
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="space-y-8">
      <div className="flex items-end justify-between gap-4 pb-7 border-b border-slate-200 dark:border-[#1E2B44]">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-900 dark:text-[#F4F6FC]">
            Messages
          </h1>
          <p className="text-sm text-slate-600 dark:text-[#9AA8BD] mt-1.5 leading-relaxed">
            Chat directly with collaborators to plan timelines, share links, and agree on next steps.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setShowNewChatPicker((v) => !v)}
          className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg bg-[#5B4CEB] hover:bg-[#4F40DC] dark:bg-[#796BFF] dark:hover:bg-[#6A5AEF] text-white text-xs font-medium whitespace-nowrap"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>New Chat</span>
        </button>
      </div>

      {showNewChatPicker && (
        <div className="rounded-xl bg-white dark:bg-[#121A2B] border border-slate-200 dark:border-[#24324D] p-4">
          <p className="text-xs font-semibold text-slate-700 dark:text-[#9AA8BD] mb-3">
            Start a conversation with a collaborator
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
            {directory.map((m) => (
              <button
                key={m.user_id}
                type="button"
                onClick={() => {
                  setSelectedPartnerId(m.user_id);
                  setSelectedPartnerMeta({
                    name: m.full_name,
                    headline: m.headline,
                    isVerified: m.is_verified,
                  });
                  setShowNewChatPicker(false);
                }}
                className="flex items-center gap-2.5 p-2.5 rounded-lg border border-slate-200 dark:border-[#24324D] hover:border-[#796BFF] text-left"
              >
                <UserAvatar name={m.full_name} size="sm" />
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-slate-900 dark:text-[#F4F6FC] truncate">{m.full_name}</p>
                  <p className="text-[11px] text-slate-500 dark:text-[#9AA8BD] truncate">{m.headline}</p>
                </div>
              </button>
            ))}
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 rounded-xl bg-white dark:bg-[#121A2B] border border-slate-200 dark:border-[#24324D] overflow-hidden min-h-[540px]">
        {/* Conversation List */}
        <aside className="lg:col-span-4 border-b lg:border-b-0 lg:border-r border-slate-200 dark:border-[#1E2B44] divide-y divide-slate-200 dark:divide-[#1E2B44]">
          {conversations.length === 0 ? (
            <div className="p-6 text-xs text-slate-500 dark:text-[#9AA8BD]">
              No conversations yet. Click “New Chat” above to message a collaborator.
            </div>
          ) : (
            conversations.map((c) => {
              const active = selectedPartnerId === c.partner_id;
              return (
                <button
                  key={c.partner_id}
                  type="button"
                  onClick={() => setSelectedPartnerId(c.partner_id)}
                  className={`w-full flex items-start gap-3 p-4 text-left transition-colors ${
                    active ? 'bg-slate-100 dark:bg-[#182338]' : 'hover:bg-slate-50 dark:hover:bg-[#151F33]'
                  }`}
                >
                  <UserAvatar name={c.partner_name} size="md" />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-display text-sm font-semibold text-slate-900 dark:text-[#F4F6FC] truncate">
                        {c.partner_name}
                      </span>
                      {c.unread_count > 0 && (
                        <span className="font-mono tabular-nums text-[11px] font-semibold text-[#5B4CEB] dark:text-[#35C9B5]">
                          {c.unread_count} new
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-slate-500 dark:text-[#9AA8BD] truncate mt-0.5">{c.last_message}</p>
                  </div>
                </button>
              );
            })
          )}
        </aside>

        {/* Active Message Thread */}
        <section className="lg:col-span-8 flex flex-col">
          {selectedPartnerId && selectedPartnerMeta ? (
            <>
              <div className="px-5 py-4 border-b border-slate-200 dark:border-[#1E2B44] flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <UserAvatar name={selectedPartnerMeta.name} size="sm" />
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <h2 className="font-display text-sm font-semibold text-slate-900 dark:text-[#F4F6FC] truncate">
                        {selectedPartnerMeta.name}
                      </h2>
                      {selectedPartnerMeta.isVerified && (
                        <ShieldCheck className="w-3.5 h-3.5 text-[#35C9B5] shrink-0" />
                      )}
                    </div>
                    <p className="text-xs text-slate-500 dark:text-[#9AA8BD] truncate">
                      {selectedPartnerMeta.headline}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => onViewProfile(selectedPartnerId)}
                  className="text-xs font-medium text-[#5B4CEB] dark:text-[#A78BFA] hover:underline whitespace-nowrap"
                >
                  View Profile
                </button>
              </div>

              <div className="flex-1 p-5 space-y-3 overflow-y-auto max-h-[420px]">
                {messages.length === 0 ? (
                  <p className="text-xs text-slate-500 dark:text-[#9AA8BD] text-center py-12">
                    Start the conversation with {selectedPartnerMeta.name}. Discuss scope, timelines, or exchange deliverables.
                  </p>
                ) : (
                  messages.map((m) => {
                    const isMine = m.sender_id === currentUserId;
                    return (
                      <div key={m.id} className={`flex ${isMine ? 'justify-end' : 'justify-start'}`}>
                        <div
                          className={`max-w-[78%] rounded-xl px-4 py-2.5 text-sm leading-relaxed ${
                            isMine
                              ? 'bg-[#796BFF] text-white'
                              : 'bg-slate-100 dark:bg-[#182338] text-slate-900 dark:text-[#F4F6FC]'
                          }`}
                        >
                          <p>{m.content}</p>
                          <p
                            className={`text-[10px] font-mono tabular-nums mt-1 ${
                              isMine ? 'text-white/75 text-right' : 'text-slate-500 dark:text-[#9AA8BD]'
                            }`}
                          >
                            {new Date(m.created_at.replace(' ', 'T') + 'Z').toLocaleTimeString([], {
                              hour: '2-digit',
                              minute: '2-digit',
                            })}
                          </p>
                        </div>
                      </div>
                    );
                  })
                )}
                <div ref={endRef} />
              </div>

              <form
                onSubmit={handleSend}
                className="p-4 border-t border-slate-200 dark:border-[#1E2B44] flex items-center gap-2.5"
              >
                <input
                  type="text"
                  value={draft}
                  onChange={(e) => setDraft(e.target.value)}
                  placeholder={`Message ${selectedPartnerMeta.name}...`}
                  className="flex-1 px-3.5 py-2.5 text-sm rounded-lg bg-slate-50 dark:bg-[#0B1020] border border-slate-300 dark:border-[#24324D] text-slate-900 dark:text-[#F4F6FC] focus:outline-none focus:border-[#796BFF]"
                />
                <button
                  type="submit"
                  disabled={sending || !draft.trim()}
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg bg-[#796BFF] hover:bg-[#6A5AEF] text-white text-xs font-medium disabled:opacity-50 whitespace-nowrap"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>Send</span>
                </button>
              </form>
            </>
          ) : (
            <div className="flex-1 flex items-center justify-center p-10 text-sm text-slate-500 dark:text-[#9AA8BD]">
              Select a conversation or start a new one to message collaborators.
            </div>
          )}
        </section>
      </div>
    </div>
  );
}

export function NotificationsView({
  onNavigate,
  onUnreadChange,
}: {
  onNavigate: (tab: NavTab) => void;
  onUnreadChange: () => void;
}) {
  const [items, setItems] = useState<NotificationItem[]>([]);
  const [loading, setLoading] = useState(true);

  const load = () => {
    setLoading(true);
    apiRequest<{ notifications: NotificationItem[] }>('/api/notifications')
      .then((res) => setItems(res.notifications))
      .catch(() => {})
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
  }, []);

  const markAllRead = async () => {
    try {
      await apiRequest('/api/notifications/mark-read', { method: 'POST', body: {} });
      setItems((prev) => prev.map((n) => ({ ...n, is_read: true })));
      onUnreadChange();
    } catch {
      // Ignore transient errors
    }
  };

  const handleOpen = async (n: NotificationItem) => {
    if (!n.is_read) {
      try {
        await apiRequest('/api/notifications/mark-read', { method: 'POST', body: { id: n.id } });
        setItems((prev) => prev.map((item) => (item.id === n.id ? { ...item, is_read: true } : item)));
        onUnreadChange();
      } catch {
        // Navigate even if mark-read fails
      }
    }
    const validTabs: NavTab[] = [
      'overview',
      'portfolio',
      'create-opportunity',
      'matches',
      'exchanges',
      'messages',
      'collaborations',
      'notifications',
      'readme',
      'settings',
    ];
    if (validTabs.includes(n.link_tab as NavTab)) {
      onNavigate(n.link_tab as NavTab);
    }
  };

  return (
    <div className="space-y-8">
      <div className="flex items-end justify-between gap-4 pb-7 border-b border-slate-200 dark:border-[#1E2B44]">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-900 dark:text-[#F4F6FC]">
            Notifications
          </h1>
          <p className="text-sm text-slate-600 dark:text-[#9AA8BD] mt-1.5 leading-relaxed">
            Updates on new matches, collaboration invites, group swaps, and reviews.
          </p>
        </div>
        {items.some((i) => !i.is_read) && (
          <button
            type="button"
            onClick={markAllRead}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg border border-slate-200 dark:border-[#24324D] text-xs font-medium text-slate-700 dark:text-[#F4F6FC] hover:border-[#0D9488] dark:hover:border-[#35C9B5] whitespace-nowrap"
          >
            <CheckCheck className="w-3.5 h-3.5 text-[#0D9488] dark:text-[#35C9B5]" />
            <span>Mark all read</span>
          </button>
        )}
      </div>

      {loading ? (
        <div className="h-52 rounded-xl bg-white dark:bg-[#121A2B] border border-slate-200 dark:border-[#24324D] animate-pulse" />
      ) : items.length === 0 ? (
        <div className="rounded-xl bg-white dark:bg-[#121A2B] border border-slate-200 dark:border-[#24324D] p-12 text-center">
          <Bell className="w-7 h-7 text-slate-400 mx-auto mb-3" />
          <p className="text-sm font-medium text-slate-700 dark:text-[#F4F6FC]">You are all caught up.</p>
        </div>
      ) : (
        <div className="rounded-xl bg-white dark:bg-[#121A2B] border border-slate-200 dark:border-[#24324D] divide-y divide-slate-200 dark:divide-[#1E2B44]">
          {items.map((n) => (
            <div
              key={n.id}
              className={`p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                !n.is_read ? 'bg-[#796BFF]/[0.04]' : ''
              }`}
            >
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <h2 className="font-display text-sm font-semibold text-slate-900 dark:text-[#F4F6FC]">
                    {n.title}
                  </h2>
                  {!n.is_read && (
                    <span className="text-[11px] font-semibold text-[#5B4CEB] dark:text-[#35C9B5]">· Unread</span>
                  )}
                </div>
                <p className="text-xs text-slate-600 dark:text-[#9AA8BD] mt-1">{n.body}</p>
                <p className="text-[11px] font-mono tabular-nums text-slate-400 dark:text-slate-500 mt-1.5">
                  {new Date(n.created_at.replace(' ', 'T') + 'Z').toLocaleString()}
                </p>
              </div>
              <button
                type="button"
                onClick={() => handleOpen(n)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md border border-slate-200 dark:border-[#24324D] text-xs font-medium text-slate-700 dark:text-[#F4F6FC] hover:border-[#796BFF] self-start sm:self-center whitespace-nowrap"
              >
                <span>Open</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
