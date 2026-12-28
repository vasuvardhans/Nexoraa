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
      <div className="flex items-end justify-between gap-4 pb-7 border-b border-[#D8D0C4] dark:border-[#352F29]">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#171512] dark:text-[#F4EFE6]">
            Messages
          </h1>
          <p className="text-sm text-[#5F594F] dark:text-[#A69D90] mt-1.5 leading-relaxed">
            Chat directly with collaborators to plan timelines, share links, and agree on next steps.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setShowNewChatPicker((v) => !v)}
          className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg bg-[#C84B31] hover:bg-[#AE3D26] dark:bg-[#C84B31] dark:hover:bg-[#AE3D26] text-white text-xs font-medium whitespace-nowrap"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>New Chat</span>
        </button>
      </div>

      {showNewChatPicker && (
        <div className="rounded-sm bg-[#FFFDF9] dark:bg-[#1C1916] border border-[#D8D0C4] dark:border-[#3D362F] p-4">
          <p className="text-xs font-semibold text-[#3F3A33] dark:text-[#A69D90] mb-3">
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
                className="flex items-center gap-2.5 p-2.5 rounded-lg border border-[#D8D0C4] dark:border-[#3D362F] hover:border-[#C84B31] text-left"
              >
                <UserAvatar name={m.full_name} size="sm" />
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-[#171512] dark:text-[#F4EFE6] truncate">{m.full_name}</p>
                  <p className="text-[11px] text-[#787066] dark:text-[#A69D90] truncate">{m.headline}</p>
                </div>
              </button>
            ))}
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 rounded-sm bg-[#FFFDF9] dark:bg-[#1C1916] border border-[#D8D0C4] dark:border-[#3D362F] overflow-hidden min-h-[540px]">
        {/* Conversation List */}
        <aside className="lg:col-span-4 border-b lg:border-b-0 lg:border-r border-[#D8D0C4] dark:border-[#352F29] divide-y divide-[#E4DDD2] dark:divide-[#352F29]">
          {conversations.length === 0 ? (
            <div className="p-6 text-xs text-[#787066] dark:text-[#A69D90]">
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
                    active ? 'bg-[#ECE7DE] dark:bg-[#231F1B]' : 'hover:bg-[#F5F2EC] dark:hover:bg-[#151F33]'
                  }`}
                >
                  <UserAvatar name={c.partner_name} size="md" />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-display text-sm font-semibold text-[#171512] dark:text-[#F4EFE6] truncate">
                        {c.partner_name}
                      </span>
                      {c.unread_count > 0 && (
                        <span className="font-mono tabular-nums text-[11px] font-semibold text-[#C84B31] dark:text-[#5BA892]">
                          {c.unread_count} new
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-[#787066] dark:text-[#A69D90] truncate mt-0.5">{c.last_message}</p>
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
              <div className="px-5 py-4 border-b border-[#D8D0C4] dark:border-[#352F29] flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <UserAvatar name={selectedPartnerMeta.name} size="sm" />
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <h2 className="font-display text-sm font-semibold text-[#171512] dark:text-[#F4EFE6] truncate">
                        {selectedPartnerMeta.name}
                      </h2>
                      {selectedPartnerMeta.isVerified && (
                        <ShieldCheck className="w-3.5 h-3.5 text-[#5BA892] shrink-0" />
                      )}
                    </div>
                    <p className="text-xs text-[#787066] dark:text-[#A69D90] truncate">
                      {selectedPartnerMeta.headline}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => onViewProfile(selectedPartnerId)}
                  className="text-xs font-medium text-[#C84B31] dark:text-[#E06348] hover:underline whitespace-nowrap"
                >
                  View Profile
                </button>
              </div>

              <div className="flex-1 p-5 space-y-3 overflow-y-auto max-h-[420px]">
                {messages.length === 0 ? (
                  <p className="text-xs text-[#787066] dark:text-[#A69D90] text-center py-12">
                    Start the conversation with {selectedPartnerMeta.name}. Discuss scope, timelines, or exchange deliverables.
                  </p>
                ) : (
                  messages.map((m) => {
                    const isMine = m.sender_id === currentUserId;
                    return (
                      <div key={m.id} className={`flex ${isMine ? 'justify-end' : 'justify-start'}`}>
                        <div
                          className={`max-w-[78%] rounded-sm px-4 py-2.5 text-sm leading-relaxed ${
                            isMine
                              ? 'bg-[#C84B31] text-white'
                              : 'bg-[#ECE7DE] dark:bg-[#231F1B] text-[#171512] dark:text-[#F4EFE6]'
                          }`}
                        >
                          <p>{m.content}</p>
                          <p
                            className={`text-[10px] font-mono tabular-nums mt-1 ${
                              isMine ? 'text-white/75 text-right' : 'text-[#787066] dark:text-[#A69D90]'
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
                className="p-4 border-t border-[#D8D0C4] dark:border-[#352F29] flex items-center gap-2.5"
              >
                <input
                  type="text"
                  value={draft}
                  onChange={(e) => setDraft(e.target.value)}
                  placeholder={`Message ${selectedPartnerMeta.name}...`}
                  className="flex-1 px-3.5 py-2.5 text-sm rounded-lg bg-[#F5F2EC] dark:bg-[#13110F] border border-[#C9BFB0] dark:border-[#3D362F] text-[#171512] dark:text-[#F4EFE6] focus:outline-none focus:border-[#C84B31]"
                />
                <button
                  type="submit"
                  disabled={sending || !draft.trim()}
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg bg-[#C84B31] hover:bg-[#AE3D26] text-white text-xs font-medium disabled:opacity-50 whitespace-nowrap"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>Send</span>
                </button>
              </form>
            </>
          ) : (
            <div className="flex-1 flex items-center justify-center p-10 text-sm text-[#787066] dark:text-[#A69D90]">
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
      <div className="flex items-end justify-between gap-4 pb-7 border-b border-[#D8D0C4] dark:border-[#352F29]">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#171512] dark:text-[#F4EFE6]">
            Notifications
          </h1>
          <p className="text-sm text-[#5F594F] dark:text-[#A69D90] mt-1.5 leading-relaxed">
            Updates on new matches, collaboration invites, group swaps, and reviews.
          </p>
        </div>
        {items.some((i) => !i.is_read) && (
          <button
            type="button"
            onClick={markAllRead}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg border border-[#D8D0C4] dark:border-[#3D362F] text-xs font-medium text-[#3F3A33] dark:text-[#F4EFE6] hover:border-[#2A6F5E] dark:hover:border-[#5BA892] whitespace-nowrap"
          >
            <CheckCheck className="w-3.5 h-3.5 text-[#2A6F5E] dark:text-[#5BA892]" />
            <span>Mark all read</span>
          </button>
        )}
      </div>

      {loading ? (
        <div className="h-52 rounded-sm bg-[#FFFDF9] dark:bg-[#1C1916] border border-[#D8D0C4] dark:border-[#3D362F] animate-pulse" />
      ) : items.length === 0 ? (
        <div className="rounded-sm bg-[#FFFDF9] dark:bg-[#1C1916] border border-[#D8D0C4] dark:border-[#3D362F] p-12 text-center">
          <Bell className="w-7 h-7 text-[#8E8579] mx-auto mb-3" />
          <p className="text-sm font-medium text-[#3F3A33] dark:text-[#F4EFE6]">You are all caught up.</p>
        </div>
      ) : (
        <div className="rounded-sm bg-[#FFFDF9] dark:bg-[#1C1916] border border-[#D8D0C4] dark:border-[#3D362F] divide-y divide-[#E4DDD2] dark:divide-[#352F29]">
          {items.map((n) => (
            <div
              key={n.id}
              className={`p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                !n.is_read ? 'bg-[#C84B31]/[0.04]' : ''
              }`}
            >
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <h2 className="font-display text-sm font-semibold text-[#171512] dark:text-[#F4EFE6]">
                    {n.title}
                  </h2>
                  {!n.is_read && (
                    <span className="text-[11px] font-semibold text-[#C84B31] dark:text-[#5BA892]">· Unread</span>
                  )}
                </div>
                <p className="text-xs text-[#5F594F] dark:text-[#A69D90] mt-1">{n.body}</p>
                <p className="text-[11px] font-mono tabular-nums text-[#8E8579] dark:text-[#787066] mt-1.5">
                  {new Date(n.created_at.replace(' ', 'T') + 'Z').toLocaleString()}
                </p>
              </div>
              <button
                type="button"
                onClick={() => handleOpen(n)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md border border-[#D8D0C4] dark:border-[#3D362F] text-xs font-medium text-[#3F3A33] dark:text-[#F4EFE6] hover:border-[#C84B31] self-start sm:self-center whitespace-nowrap"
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
