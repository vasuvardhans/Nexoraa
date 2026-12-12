import React, { useEffect, useState } from 'react';
import {
  CheckCircle2,
  XCircle,
  Clock,
  FileText,
  Star,
  UserPlus,
  MessageSquare,
  ShieldCheck,
  Edit3,
} from 'lucide-react';
import { apiRequest } from '../api';
import type {
  CollaborationRequestItem,
  OpportunityItem,
  StoredExchangeNetwork,
} from '../types';

interface CollaborationsViewProps {
  currentUserId: number;
  onViewProfile: (userId: number) => void;
  onOpenMessage: (partnerId: number) => void;
  onRequestCollab: (target: {
    userId: number;
    name: string;
    offers: string[];
    needs: string[];
    opportunityId?: number;
    opportunityTitle?: string;
  }) => void;
  onToast: (type: 'success' | 'error' | 'info', text: string) => void;
}

const STATUS_LABELS: Record<string, string> = {
  proposed: 'Proposed',
  awaiting_confirmation: 'Awaiting Confirmation',
  accepted: 'Accepted',
  active: 'Active',
  completed: 'Completed',
  cancelled: 'Cancelled',
  pending: 'Pending Response',
  changes_proposed: 'Changes Proposed',
  rejected: 'Declined',
  withdrawn: 'Withdrawn',
};

export function CollaborationsView({
  currentUserId,
  onViewProfile,
  onOpenMessage,
  onRequestCollab,
  onToast,
}: CollaborationsViewProps) {
  const [subTab, setSubTab] = useState<'exchanges' | 'requests' | 'opportunities'>('exchanges');
  const [exchanges, setExchanges] = useState<StoredExchangeNetwork[]>([]);
  const [requests, setRequests] = useState<CollaborationRequestItem[]>([]);
  const [opportunities, setOpportunities] = useState<OpportunityItem[]>([]);
  const [loading, setLoading] = useState(true);

  // Propose changes state
  const [editingChangesId, setEditingChangesId] = useState<number | null>(null);
  const [changesNote, setChangesNote] = useState('');

  // Leave review modal state
  const [reviewTarget, setReviewTarget] = useState<{
    userId: number;
    name: string;
    collaborationId: number;
  } | null>(null);
  const [rating, setRating] = useState(5);
  const [reviewComment, setReviewComment] = useState('');
  const [submittingReview, setSubmittingReview] = useState(false);

  const loadAll = () => {
    setLoading(true);
    Promise.all([
      apiRequest<{ requests: CollaborationRequestItem[]; exchanges: StoredExchangeNetwork[] }>(
        '/api/collaborations'
      ),
      apiRequest<{ opportunities: OpportunityItem[] }>('/api/opportunities'),
    ])
      .then(([collabRes, oppRes]) => {
        setRequests(collabRes.requests);
        setExchanges(collabRes.exchanges);
        setOpportunities(oppRes.opportunities);
      })
      .catch((err) => onToast('error', err instanceof Error ? err.message : 'Failed to load collaborations.'))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadAll();
  }, [currentUserId]);

  const handleConfirmExchange = async (exchangeId: number, confirmDemoPartners = false) => {
    try {
      const res = await apiRequest<{
        status: string;
        all_confirmed: boolean;
        stored_exchanges: StoredExchangeNetwork[];
      }>(`/api/exchanges/${exchangeId}/confirm`, {
        method: 'POST',
        body: { confirm_demo_partners: confirmDemoPartners },
      });
      setExchanges(res.stored_exchanges);
      onToast(
        'success',
        res.all_confirmed
          ? 'All participants confirmed! This circular exchange is now Active.'
          : 'Your confirmation has been recorded. Waiting on remaining participants.'
      );
    } catch (err) {
      onToast('error', err instanceof Error ? err.message : 'Could not confirm exchange.');
    }
  };

  const handleExchangeStatus = async (exchangeId: number, status: 'completed' | 'cancelled') => {
    try {
      const res = await apiRequest<{ stored_exchanges: StoredExchangeNetwork[] }>(
        `/api/exchanges/${exchangeId}/status`,
        {
          method: 'POST',
          body: { status },
        }
      );
      setExchanges(res.stored_exchanges);
      onToast('info', `Exchange marked as ${status}.`);
    } catch (err) {
      onToast('error', err instanceof Error ? err.message : 'Failed to update exchange status.');
    }
  };

  const handleRequestAction = async (
    id: number,
    action: 'accept' | 'reject' | 'withdraw' | 'propose_changes' | 'complete',
    proposed_changes?: string
  ) => {
    try {
      await apiRequest(`/api/collaborations/${id}`, {
        method: 'PATCH',
        body: { action, proposed_changes },
      });
      setEditingChangesId(null);
      setChangesNote('');
      onToast('success', 'Collaboration updated.');
      loadAll();
    } catch (err) {
      onToast('error', err instanceof Error ? err.message : 'Action failed.');
    }
  };

  const handleSubmitReview = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!reviewTarget || submittingReview) return;
    setSubmittingReview(true);
    try {
      await apiRequest('/api/reviews', {
        method: 'POST',
        body: {
          reviewee_id: reviewTarget.userId,
          collaboration_id: reviewTarget.collaborationId,
          rating,
          comment: reviewComment.trim(),
        },
      });
      onToast('success', `Review submitted for ${reviewTarget.name}.`);
      setReviewTarget(null);
      setReviewComment('');
      setRating(5);
    } catch (err) {
      onToast('error', err instanceof Error ? err.message : 'Could not submit review.');
    } finally {
      setSubmittingReview(false);
    }
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-5 pb-7 border-b border-slate-200 dark:border-[#1E2B44]">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-900 dark:text-[#F4F6FC]">
            Collaborations
          </h1>
          <p className="text-sm text-slate-600 dark:text-[#9AA8BD] mt-1.5 leading-relaxed">
            Confirm group skill swaps, reply to direct invites, and browse open posts from other members.
          </p>
        </div>

        <div className="inline-flex items-center gap-1 p-1 rounded-lg bg-slate-200/70 dark:bg-[#121A2B] border border-slate-200 dark:border-[#24324D] self-start">
          <button
            type="button"
            onClick={() => setSubTab('exchanges')}
            className={`px-4 py-2 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
              subTab === 'exchanges'
                ? 'bg-white dark:bg-[#182338] text-slate-900 dark:text-[#F4F6FC] shadow-sm'
                : 'text-slate-600 dark:text-[#9AA8BD]'
            }`}
          >
            Group Swaps ({exchanges.length})
          </button>
          <button
            type="button"
            onClick={() => setSubTab('requests')}
            className={`px-4 py-2 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
              subTab === 'requests'
                ? 'bg-white dark:bg-[#182338] text-slate-900 dark:text-[#F4F6FC] shadow-sm'
                : 'text-slate-600 dark:text-[#9AA8BD]'
            }`}
          >
            Direct Invites ({requests.length})
          </button>
          <button
            type="button"
            onClick={() => setSubTab('opportunities')}
            className={`px-4 py-2 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
              subTab === 'opportunities'
                ? 'bg-white dark:bg-[#182338] text-slate-900 dark:text-[#F4F6FC] shadow-sm'
                : 'text-slate-600 dark:text-[#9AA8BD]'
            }`}
          >
            Open Posts ({opportunities.length})
          </button>
        </div>
      </div>

      {loading ? (
        <div className="space-y-4">
          {[1, 2].map((i) => (
            <div key={i} className="h-44 rounded-xl bg-white dark:bg-[#121A2B] border border-slate-200 dark:border-[#24324D] animate-pulse" />
          ))}
        </div>
      ) : subTab === 'exchanges' ? (
        exchanges.length === 0 ? (
          <div className="rounded-xl bg-white dark:bg-[#121A2B] border border-slate-200 dark:border-[#24324D] p-12 text-center">
            <p className="font-display text-base font-semibold text-slate-900 dark:text-[#F4F6FC]">
              No group skill swaps started yet
            </p>
            <p className="text-sm text-slate-500 dark:text-[#9AA8BD] mt-1 max-w-md mx-auto">
              Visit Skill Exchanges to explore 3-person or 4-person loops and click “Start This Skill Swap”.
            </p>
          </div>
        ) : (
          <div className="space-y-6">
            {exchanges.map((ex) => {
              const myEntry = ex.participants.find((p) => p.user_id === currentUserId);
              const confirmedCount = ex.participants.filter((p) => p.confirmed).length;
              const hasUnconfirmedDemoPartners = ex.participants.some(
                (p) => p.is_demo && !p.confirmed && p.user_id !== currentUserId
              );

              return (
                <article
                  key={ex.id}
                  className="rounded-xl bg-white dark:bg-[#121A2B] border border-slate-200 dark:border-[#24324D] p-6 space-y-5"
                >
                  <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 pb-4 border-b border-slate-200 dark:border-[#1E2B44]">
                    <div>
                      <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                        <h2 className="font-display text-lg font-bold text-slate-900 dark:text-[#F4F6FC]">
                          {ex.title}
                        </h2>
                        <span
                          className={`text-xs font-semibold ${
                            ex.status === 'active' || ex.status === 'completed'
                              ? 'text-[#0F766E] dark:text-[#35C9B5]'
                              : ex.status === 'cancelled'
                                ? 'text-rose-500'
                                : 'text-amber-600 dark:text-amber-400'
                          }`}
                        >
                          · {STATUS_LABELS[ex.status] ?? ex.status}
                        </span>
                      </div>
                      <p className="text-xs font-mono tabular-nums text-slate-500 dark:text-[#9AA8BD] mt-1">
                        {confirmedCount} of {ex.participants.length} participants confirmed · Multi-party agreement
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      {ex.status !== 'completed' && ex.status !== 'cancelled' && (
                        <>
                          {myEntry && !myEntry.confirmed && (
                            <button
                              type="button"
                              onClick={() => handleConfirmExchange(ex.id, false)}
                              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#796BFF] hover:bg-[#6A5AEF] text-white text-xs font-medium whitespace-nowrap"
                            >
                              <CheckCircle2 className="w-3.5 h-3.5" />
                              <span>Confirm My Part</span>
                            </button>
                          )}
                          {hasUnconfirmedDemoPartners && (
                            <button
                              type="button"
                              onClick={() => handleConfirmExchange(ex.id, true)}
                              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#35C9B5] hover:bg-[#2BB5A2] text-[#0B1020] text-xs font-semibold whitespace-nowrap"
                            >
                              <CheckCircle2 className="w-3.5 h-3.5" />
                              <span>Confirm Demo Partners</span>
                            </button>
                          )}
                          {ex.status === 'active' && (
                            <button
                              type="button"
                              onClick={() => handleExchangeStatus(ex.id, 'completed')}
                              className="px-3.5 py-2 rounded-lg bg-[#35C9B5] hover:bg-[#2BB5A2] text-[#0B1020] text-xs font-semibold whitespace-nowrap"
                            >
                              Mark Completed
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => handleExchangeStatus(ex.id, 'cancelled')}
                            className="px-3 py-2 rounded-lg border border-slate-200 dark:border-[#24324D] text-xs font-medium text-slate-600 dark:text-[#9AA8BD] hover:text-rose-500 whitespace-nowrap"
                          >
                            Cancel
                          </button>
                        </>
                      )}
                    </div>
                  </div>

                  {/* Participant Confirmation Grid */}
                  <div className="divide-y divide-slate-200 dark:divide-[#1E2B44]">
                    {ex.participants.map((p) => (
                      <div key={p.user_id} className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
                        <div>
                          <button
                            type="button"
                            onClick={() => onViewProfile(p.user_id)}
                            className="font-display font-semibold text-slate-900 dark:text-[#F4F6FC] hover:text-[#796BFF]"
                          >
                            {p.full_name}
                          </button>
                          <span className="text-slate-500 dark:text-[#9AA8BD]">
                            {' '}— Contributes <strong className="text-slate-800 dark:text-[#F4F6FC]">{p.gives_skill}</strong> to {p.gives_to_name} · Receives <strong className="text-[#0F766E] dark:text-[#35C9B5]">{p.receives_skill}</strong> from {p.receives_from_name}
                          </span>
                        </div>
                        <span
                          className={`inline-flex items-center gap-1 font-medium whitespace-nowrap ${
                            p.confirmed ? 'text-[#0F766E] dark:text-[#35C9B5]' : 'text-amber-600 dark:text-amber-400'
                          }`}
                        >
                          {p.confirmed ? <CheckCircle2 className="w-3.5 h-3.5" /> : <Clock className="w-3.5 h-3.5" />}
                          <span>{p.confirmed ? 'Confirmed' : 'Awaiting confirmation'}</span>
                        </span>
                      </div>
                    ))}
                  </div>

                  {/* Exchange Agreement Summary */}
                  <div className="pt-4 border-t border-slate-200 dark:border-[#1E2B44]">
                    <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-800 dark:text-[#F4F6FC] mb-1.5">
                      <FileText className="w-3.5 h-3.5 text-[#796BFF]" />
                      <span>Exchange Agreement Summary</span>
                    </div>
                    <pre className="whitespace-pre-wrap font-sans text-xs leading-relaxed text-slate-600 dark:text-[#9AA8BD]">
                      {ex.agreement_summary}
                    </pre>
                  </div>
                </article>
              );
            })}
          </div>
        )
      ) : subTab === 'requests' ? (
        requests.length === 0 ? (
          <div className="rounded-xl bg-white dark:bg-[#121A2B] border border-slate-200 dark:border-[#24324D] p-12 text-center">
            <p className="font-display text-base font-semibold text-slate-900 dark:text-[#F4F6FC]">
              No direct invites yet
            </p>
            <p className="text-sm text-slate-500 dark:text-[#9AA8BD] mt-1">
              Explore Matches or Open Posts to send your first collaboration invite.
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {requests.map((r) => {
              const isIncoming = r.receiver_id === currentUserId;
              const partnerId = isIncoming ? r.sender_id : r.receiver_id;
              const partnerName = isIncoming ? r.sender_name : r.receiver_name;
              const partnerHeadline = isIncoming ? r.sender_headline : r.receiver_headline;

              return (
                <article
                  key={r.id}
                  className="rounded-xl bg-white dark:bg-[#121A2B] border border-slate-200 dark:border-[#24324D] p-6 space-y-4"
                >
                  <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                    <div>
                      <div className="flex flex-wrap items-center gap-x-2 text-xs text-slate-500 dark:text-[#9AA8BD] mb-1">
                        <span className="font-medium text-slate-800 dark:text-[#F4F6FC]">
                          {isIncoming ? 'Incoming Request' : 'Sent Request'}
                        </span>
                        <span>·</span>
                        <button
                          type="button"
                          onClick={() => onViewProfile(partnerId)}
                          className="text-[#5B4CEB] dark:text-[#A78BFA] hover:underline font-medium"
                        >
                          {partnerName}
                        </button>
                        <span>({partnerHeadline})</span>
                        <span>·</span>
                        <span className="font-medium text-slate-900 dark:text-[#F4F6FC]">
                          {STATUS_LABELS[r.status] ?? r.status}
                        </span>
                      </div>
                      <h3 className="font-display text-base font-semibold text-slate-900 dark:text-[#F4F6FC]">
                        {r.title}
                      </h3>
                      {r.message && (
                        <p className="text-xs text-slate-600 dark:text-[#9AA8BD] mt-1.5 leading-relaxed">
                          {r.message}
                        </p>
                      )}
                    </div>

                    <button
                      type="button"
                      onClick={() => onOpenMessage(partnerId)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-[#24324D] text-xs font-medium text-slate-700 dark:text-[#F4F6FC] hover:border-[#796BFF] self-start whitespace-nowrap"
                    >
                      <MessageSquare className="w-3.5 h-3.5" />
                      <span>Message</span>
                    </button>
                  </div>

                  <div className="flex flex-wrap gap-x-6 gap-y-1 text-xs text-slate-600 dark:text-[#9AA8BD]">
                    {r.proposed_offer && (
                      <span>
                        Offered: <strong className="text-slate-900 dark:text-[#F4F6FC]">{r.proposed_offer}</strong>
                      </span>
                    )}
                    {r.proposed_need && (
                      <span>
                        Requested: <strong className="text-slate-900 dark:text-[#F4F6FC]">{r.proposed_need}</strong>
                      </span>
                    )}
                  </div>

                  {r.proposed_changes && (
                    <div className="px-3.5 py-2.5 rounded-lg bg-amber-500/10 border border-amber-500/30 text-xs text-amber-800 dark:text-amber-300">
                      <strong>Proposed adjustments:</strong> {r.proposed_changes}
                    </div>
                  )}

                  {editingChangesId === r.id && (
                    <div className="flex flex-col sm:flex-row gap-2 pt-2">
                      <input
                        type="text"
                        value={changesNote}
                        onChange={(e) => setChangesNote(e.target.value)}
                        placeholder="Describe your counter-proposal or timeline adjustments..."
                        className="flex-1 px-3 py-2 text-xs rounded-lg bg-slate-50 dark:bg-[#0B1020] border border-slate-300 dark:border-[#24324D] text-slate-900 dark:text-[#F4F6FC]"
                      />
                      <button
                        type="button"
                        disabled={!changesNote.trim()}
                        onClick={() => handleRequestAction(r.id, 'propose_changes', changesNote.trim())}
                        className="px-3.5 py-2 rounded-lg bg-[#5B4CEB] dark:bg-[#796BFF] text-white text-xs font-medium disabled:opacity-50 whitespace-nowrap"
                      >
                        Send Proposal
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setEditingChangesId(null);
                          setChangesNote('');
                        }}
                        className="px-3 py-2 rounded-lg border border-slate-200 dark:border-[#24324D] text-xs text-slate-700 dark:text-[#F4F6FC]"
                      >
                        Cancel
                      </button>
                    </div>
                  )}

                  {/* Workflow Action Buttons */}
                  <div className="flex flex-wrap items-center gap-2 pt-3 border-t border-slate-200 dark:border-[#1E2B44]">
                    {(r.status === 'pending' || r.status === 'changes_proposed') && (
                      <>
                        {(isIncoming || r.status === 'changes_proposed') && (
                          <button
                            type="button"
                            onClick={() => handleRequestAction(r.id, 'accept')}
                            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-[#35C9B5] text-[#0B1020] text-xs font-semibold whitespace-nowrap"
                          >
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            <span>Accept</span>
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => setEditingChangesId(r.id)}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-[#24324D] text-xs font-medium text-slate-700 dark:text-[#F4F6FC] whitespace-nowrap"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                          <span>Propose Changes</span>
                        </button>
                        {isIncoming ? (
                          <button
                            type="button"
                            onClick={() => handleRequestAction(r.id, 'reject')}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-[#24324D] text-xs font-medium text-rose-500 whitespace-nowrap"
                          >
                            <XCircle className="w-3.5 h-3.5" />
                            <span>Decline</span>
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => handleRequestAction(r.id, 'withdraw')}
                            className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-[#24324D] text-xs font-medium text-slate-500 hover:text-rose-500 whitespace-nowrap"
                          >
                            Withdraw Request
                          </button>
                        )}
                      </>
                    )}

                    {r.status === 'accepted' && (
                      <button
                        type="button"
                        onClick={() => handleRequestAction(r.id, 'complete')}
                        className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-[#796BFF] text-white text-xs font-medium whitespace-nowrap"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>Mark Completed</span>
                      </button>
                    )}

                    {r.status === 'completed' && (
                      <button
                        type="button"
                        onClick={() =>
                          setReviewTarget({ userId: partnerId, name: partnerName, collaborationId: r.id })
                        }
                        className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg border border-[#35C9B5]/45 text-xs font-medium text-[#0F766E] dark:text-[#35C9B5] whitespace-nowrap"
                      >
                        <Star className="w-3.5 h-3.5" />
                        <span>Rate & Review {partnerName.split(' ')[0]}</span>
                      </button>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        )
      ) : (
        /* All Network Opportunities Directory */
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {opportunities.map((opp) => (
            <article
              key={opp.id}
              className="rounded-xl bg-white dark:bg-[#121A2B] border border-slate-200 dark:border-[#24324D] p-6 flex flex-col justify-between gap-4"
            >
              <div>
                <div className="flex items-center justify-between gap-2 text-xs text-slate-500 dark:text-[#9AA8BD] mb-2">
                  <button
                    type="button"
                    onClick={() => onViewProfile(opp.user_id)}
                    className="inline-flex items-center gap-1.5 font-medium text-slate-900 dark:text-[#F4F6FC] hover:text-[#796BFF]"
                  >
                    <span>{opp.creator_name}</span>
                    {opp.creator_is_verified && <ShieldCheck className="w-3.5 h-3.5 text-[#35C9B5]" />}
                  </button>
                  <span>
                    {opp.category} · {opp.preferred_collaboration_type}
                  </span>
                </div>

                <h3 className="font-display text-base font-semibold text-slate-900 dark:text-[#F4F6FC]">
                  {opp.title}
                </h3>
                <p className="text-xs text-slate-600 dark:text-[#9AA8BD] mt-2 leading-relaxed">
                  {opp.description}
                </p>

                <div className="grid grid-cols-2 gap-4 mt-4 pt-4 border-t border-slate-200 dark:border-[#1E2B44] text-xs">
                  <div>
                    <p className="text-slate-500 dark:text-[#9AA8BD] mb-0.5">Skills Offered</p>
                    <p className="font-medium text-[#0F766E] dark:text-[#35C9B5]">
                      {opp.skills_offered.join(' · ') || 'General'}
                    </p>
                  </div>
                  <div>
                    <p className="text-slate-500 dark:text-[#9AA8BD] mb-0.5">Skills Required</p>
                    <p className="font-medium text-[#5B4CEB] dark:text-[#A78BFA]">
                      {opp.skills_required.join(' · ') || 'Open'}
                    </p>
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-between pt-3 border-t border-slate-200 dark:border-[#1E2B44]">
                <span className="text-[11px] text-slate-500 dark:text-[#9AA8BD]">
                  {opp.expected_outcome ? `Outcome: ${opp.expected_outcome.slice(0, 48)}` : opp.experience_requirement}
                </span>
                {opp.user_id !== currentUserId && (
                  <button
                    type="button"
                    onClick={() =>
                      onRequestCollab({
                        userId: opp.user_id,
                        name: opp.creator_name || 'Creator',
                        offers: opp.skills_offered,
                        needs: opp.skills_required,
                        opportunityId: opp.id,
                        opportunityTitle: opp.title,
                      })
                    }
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#796BFF] hover:bg-[#6A5AEF] text-white text-xs font-medium whitespace-nowrap"
                  >
                    <UserPlus className="w-3.5 h-3.5" />
                    <span>Collaborate</span>
                  </button>
                )}
              </div>
            </article>
          ))}
        </div>
      )}

      {/* Review Submission Modal */}
      {reviewTarget && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4"
          onClick={(e) => {
            if (e.target === e.currentTarget && !submittingReview) setReviewTarget(null);
          }}
        >
          <form
            onSubmit={handleSubmitReview}
            className="w-full max-w-md rounded-xl bg-white dark:bg-[#121A2B] border border-slate-200 dark:border-[#24324D] p-6 space-y-4"
          >
            <h3 className="font-display text-lg font-bold text-slate-900 dark:text-[#F4F6FC]">
              Review {reviewTarget.name}
            </h3>
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-[#9AA8BD] mb-2">
                Rating (1–5 stars)
              </label>
              <div className="flex items-center gap-2">
                {[1, 2, 3, 4, 5].map((star) => (
                  <button
                    key={star}
                    type="button"
                    onClick={() => setRating(star)}
                    className="p-1"
                    aria-label={`${star} stars`}
                  >
                    <Star
                      className={`w-6 h-6 ${
                        star <= rating ? 'text-amber-400 fill-amber-400' : 'text-slate-300 dark:text-slate-600'
                      }`}
                    />
                  </button>
                ))}
              </div>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-[#9AA8BD] mb-1.5">
                Collaboration feedback
              </label>
              <textarea
                rows={3}
                required
                value={reviewComment}
                onChange={(e) => setReviewComment(e.target.value)}
                placeholder="Share concrete feedback on communication, reliability, and deliverable quality."
                className="w-full px-3 py-2 text-sm rounded-lg bg-slate-50 dark:bg-[#0B1020] border border-slate-300 dark:border-[#24324D] text-slate-900 dark:text-[#F4F6FC]"
              />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                disabled={submittingReview}
                onClick={() => setReviewTarget(null)}
                className="px-4 py-2 rounded-lg border border-slate-200 dark:border-[#24324D] text-xs font-medium text-slate-700 dark:text-[#F4F6FC]"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submittingReview || !reviewComment.trim()}
                className="px-4 py-2 rounded-lg bg-[#5B4CEB] dark:bg-[#796BFF] text-white text-xs font-medium disabled:opacity-50"
              >
                {submittingReview ? 'Submitting...' : 'Submit Review'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
