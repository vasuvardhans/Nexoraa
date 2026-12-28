import React, { useEffect, useState } from 'react';
import {
  X,
  ShieldCheck,
  MapPin,
  Star,
  ExternalLink,
  MessageSquare,
  UserPlus,
  Flag,
  Ban,
  Sun,
  Moon,
  Lock,
  CheckCircle2,
  Circle,
} from 'lucide-react';
import { apiRequest } from '../api';
import { UserAvatar } from './NexoraBrand';
import type { UserProfileBundle } from '../types';

export function UserProfileModal({
  userId,
  currentUserId,
  onClose,
  onMessage,
  onRequestCollab,
  onBlocked,
  onToast,
}: {
  userId: number;
  currentUserId: number;
  onClose: () => void;
  onMessage: (partnerId: number) => void;
  onRequestCollab: (target: { userId: number; name: string; offers: string[]; needs: string[] }) => void;
  onBlocked: () => void;
  onToast: (type: 'success' | 'error' | 'info', text: string) => void;
}) {
  const [profile, setProfile] = useState<UserProfileBundle | null>(null);
  const [loading, setLoading] = useState(true);
  const [showReport, setShowReport] = useState(false);
  const [reportReason, setReportReason] = useState('Misleading portfolio information');
  const [reportDetails, setReportDetails] = useState('');

  useEffect(() => {
    setLoading(true);
    apiRequest<{ user: UserProfileBundle }>(`/api/users/${userId}`)
      .then((res) => setProfile(res.user))
      .catch((err) => {
        onToast('error', err instanceof Error ? err.message : 'Unable to load profile.');
        onClose();
      })
      .finally(() => setLoading(false));
  }, [userId]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  const handleReport = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiRequest('/api/safety/report', {
        method: 'POST',
        body: { reported_user_id: userId, reason: reportReason, details: reportDetails },
      });
      onToast('info', 'Safety report submitted for review.');
      setShowReport(false);
      setReportDetails('');
    } catch (err) {
      onToast('error', err instanceof Error ? err.message : 'Could not submit report.');
    }
  };

  const handleBlock = async () => {
    try {
      await apiRequest('/api/safety/block', {
        method: 'POST',
        body: { blocked_user_id: userId },
      });
      onToast('info', `${profile?.full_name ?? 'User'} has been blocked and removed from your matches & network.`);
      onBlocked();
      onClose();
    } catch (err) {
      onToast('error', err instanceof Error ? err.message : 'Could not block user.');
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-4 overflow-y-auto"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-2xl rounded-sm bg-[#FFFDF9] dark:bg-[#1C1916] border border-[#D8D0C4] dark:border-[#3D362F] overflow-hidden my-auto max-h-[90vh] flex flex-col">
        <div className="px-6 py-4 border-b border-[#D8D0C4] dark:border-[#352F29] flex items-center justify-between">
          <span className="font-display text-sm font-semibold text-[#171512] dark:text-[#F4EFE6]">
            Collaborator Profile
          </span>
          <button
            type="button"
            onClick={onClose}
            className="text-[#8E8579] hover:text-[#3F3A33] dark:hover:text-white p-1"
            aria-label="Close profile modal"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 overflow-y-auto space-y-6">
          {loading || !profile ? (
            <div className="h-48 animate-pulse bg-[#ECE7DE] dark:bg-[#231F1B] rounded-lg" />
          ) : (
            <>
              <div className="flex flex-col sm:flex-row sm:items-start gap-4">
                <UserAvatar name={profile.full_name} avatarUrl={profile.profile.avatar_url} size="xl" />
                <div className="flex-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
                    <h2 className="font-display text-xl font-bold text-[#171512] dark:text-[#F4EFE6]">
                      {profile.full_name}
                    </h2>
                    {profile.is_verified && (
                      <span className="inline-flex items-center gap-1 text-xs font-medium text-[#2A6F5E] dark:text-[#5BA892]">
                        <ShieldCheck className="w-3.5 h-3.5" />
                        <span>Verified Portfolio</span>
                      </span>
                    )}
                    {profile.is_demo && (
                      <span className="text-xs text-amber-600 dark:text-amber-400">· Sample Demo Account</span>
                    )}
                  </div>
                  <p className="text-sm text-[#3F3A33] dark:text-[#F4EFE6]/90 mt-0.5">
                    {profile.profile.headline || profile.category}
                  </p>
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[#787066] dark:text-[#A69D90] mt-2">
                    {profile.profile.location && (
                      <>
                        <span className="inline-flex items-center gap-1">
                          <MapPin className="w-3.5 h-3.5" />
                          {profile.profile.location}
                        </span>
                        <span>·</span>
                      </>
                    )}
                    <span>{profile.profile.experience_level}</span>
                    <span>·</span>
                    <span className="font-mono tabular-nums">
                      {profile.completed_collaborations} completed collabs
                    </span>
                    {profile.average_rating !== null && (
                      <>
                        <span>·</span>
                        <span className="inline-flex items-center gap-1 font-mono tabular-nums text-amber-500">
                          <Star className="w-3.5 h-3.5 fill-amber-500" />
                          {profile.average_rating} ({profile.reviews.length})
                        </span>
                      </>
                    )}
                  </div>
                </div>
              </div>

              {profile.profile.bio && (
                <p className="text-sm leading-relaxed text-[#5F594F] dark:text-[#A69D90]">
                  {profile.profile.bio}
                </p>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 py-4 border-y border-[#D8D0C4] dark:border-[#352F29] text-xs">
                <div>
                  <h3 className="font-semibold text-[#26221E] dark:text-[#F4EFE6] mb-2">Skills & Services</h3>
                  <ul className="space-y-1.5 text-[#5F594F] dark:text-[#A69D90]">
                    {profile.skills.map((s) => (
                      <li key={s.id} className="flex justify-between gap-2">
                        <span className="text-[#26221E] dark:text-[#F4EFE6]">{s.skill_name}</span>
                        <span className="font-mono tabular-nums">{s.proficiency} · {s.years_experience}y</span>
                      </li>
                    ))}
                  </ul>
                </div>
                <div>
                  <h3 className="font-semibold text-[#26221E] dark:text-[#F4EFE6] mb-2">Looking For</h3>
                  <ul className="space-y-1.5 text-[#3F3A33] dark:text-[#F4EFE6]">
                    {profile.profile.looking_for.length === 0 ? (
                      <li className="text-[#787066] dark:text-[#A69D90]">Open to project ideas</li>
                    ) : (
                      profile.profile.looking_for.map((item) => <li key={item}>{item}</li>)
                    )}
                  </ul>
                </div>
              </div>

              {profile.projects.length > 0 && (
                <div>
                  <h3 className="text-xs font-semibold text-[#26221E] dark:text-[#F4EFE6] mb-2.5">
                    Portfolio Evidence
                  </h3>
                  <div className="space-y-3">
                    {profile.projects.map((p) => (
                      <div key={p.id} className="text-xs">
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-semibold text-[#171512] dark:text-[#F4EFE6]">{p.title}</span>
                          <div className="flex items-center gap-3">
                            {p.project_url && (
                              <a
                                href={p.project_url}
                                target="_blank"
                                rel="noreferrer"
                                className="inline-flex items-center gap-1 text-[#C84B31] dark:text-[#E06348] hover:underline"
                              >
                                <span>Live</span>
                                <ExternalLink className="w-3 h-3" />
                              </a>
                            )}
                            {p.github_url && (
                              <a
                                href={p.github_url}
                                target="_blank"
                                rel="noreferrer"
                                className="inline-flex items-center gap-1 text-[#2A6F5E] dark:text-[#5BA892] hover:underline"
                              >
                                <span>GitHub</span>
                                <ExternalLink className="w-3 h-3" />
                              </a>
                            )}
                          </div>
                        </div>
                        <p className="text-[#787066] dark:text-[#A69D90] mt-0.5">{p.description}</p>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {profile.reviews.length > 0 && (
                <div className="pt-4 border-t border-[#D8D0C4] dark:border-[#352F29]">
                  <h3 className="text-xs font-semibold text-[#26221E] dark:text-[#F4EFE6] mb-2.5">
                    Collaborator Reviews
                  </h3>
                  <div className="space-y-3">
                    {profile.reviews.map((rev) => (
                      <div key={rev.id} className="text-xs">
                        <div className="flex items-center justify-between">
                          <span className="font-medium text-[#171512] dark:text-[#F4EFE6]">{rev.reviewer_name}</span>
                          <span className="font-mono tabular-nums text-amber-500">{rev.rating}/5 ★</span>
                        </div>
                        <p className="text-[#5F594F] dark:text-[#A69D90] mt-0.5">{rev.comment}</p>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {showReport && (
                <form
                  onSubmit={handleReport}
                  className="p-4 rounded-lg bg-[#F5F2EC] dark:bg-[#13110F] border border-[#D8D0C4] dark:border-[#3D362F] space-y-3"
                >
                  <p className="text-xs font-semibold text-[#171512] dark:text-[#F4EFE6]">Report User</p>
                  <select
                    value={reportReason}
                    onChange={(e) => setReportReason(e.target.value)}
                    className="w-full px-3 py-2 text-xs rounded-lg bg-[#FFFDF9] dark:bg-[#1C1916] border border-[#C9BFB0] dark:border-[#3D362F] text-[#171512] dark:text-[#F4EFE6]"
                  >
                    <option value="Misleading portfolio information">Misleading portfolio information</option>
                    <option value="Unprofessional or abusive conduct">Unprofessional or abusive conduct</option>
                    <option value="Spam or commercial solicitation">Spam or commercial solicitation</option>
                    <option value="Unfulfilled exchange commitment">Unfulfilled exchange commitment</option>
                  </select>
                  <textarea
                    rows={2}
                    value={reportDetails}
                    onChange={(e) => setReportDetails(e.target.value)}
                    placeholder="Provide brief context for Trust & Safety review..."
                    className="w-full px-3 py-2 text-xs rounded-lg bg-[#FFFDF9] dark:bg-[#1C1916] border border-[#C9BFB0] dark:border-[#3D362F] text-[#171512] dark:text-[#F4EFE6]"
                  />
                  <div className="flex justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => setShowReport(false)}
                      className="px-3 py-1.5 text-xs rounded-md border border-[#D8D0C4] dark:border-[#3D362F] text-[#3F3A33] dark:text-[#F4EFE6]"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      className="px-3 py-1.5 text-xs rounded-md bg-rose-600 text-white font-medium"
                    >
                      Submit Report
                    </button>
                  </div>
                </form>
              )}
            </>
          )}
        </div>

        {profile && profile.id !== currentUserId && (
          <div className="px-6 py-4 border-t border-[#D8D0C4] dark:border-[#352F29] flex flex-wrap items-center justify-between gap-3 bg-[#F5F2EC] dark:bg-[#181512]">
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setShowReport((v) => !v)}
                className="inline-flex items-center gap-1 text-xs text-[#787066] hover:text-amber-500"
              >
                <Flag className="w-3.5 h-3.5" />
                <span>Report</span>
              </button>
              <button
                type="button"
                onClick={handleBlock}
                className="inline-flex items-center gap-1 text-xs text-[#787066] hover:text-rose-500"
              >
                <Ban className="w-3.5 h-3.5" />
                <span>Block</span>
              </button>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onMessage(profile.id);
                }}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-[#D8D0C4] dark:border-[#3D362F] bg-[#FFFDF9] dark:bg-[#1C1916] text-xs font-medium text-[#26221E] dark:text-[#F4EFE6] whitespace-nowrap"
              >
                <MessageSquare className="w-3.5 h-3.5" />
                <span>Message</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onRequestCollab({
                    userId: profile.id,
                    name: profile.full_name,
                    offers: profile.skills.map((s) => s.skill_name),
                    needs: profile.profile.looking_for,
                  });
                }}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#C84B31] hover:bg-[#AE3D26] text-white text-xs font-medium whitespace-nowrap"
              >
                <UserPlus className="w-3.5 h-3.5" />
                <span>Send Collaboration Request</span>
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export function CollabRequestModal({
  target,
  myOffers,
  onClose,
  onSent,
  onToast,
}: {
  target: {
    userId: number;
    name: string;
    offers: string[];
    needs: string[];
    opportunityId?: number;
    opportunityTitle?: string;
  };
  myOffers: string[];
  onClose: () => void;
  onSent: () => void;
  onToast: (type: 'success' | 'error' | 'info', text: string) => void;
}) {
  const [title, setTitle] = useState(
    target.opportunityTitle ? `Re: ${target.opportunityTitle}` : `Skill Exchange with ${target.name}`
  );
  const [proposedOffer, setProposedOffer] = useState(myOffers.slice(0, 2).join(', '));
  const [proposedNeed, setProposedNeed] = useState(target.offers.slice(0, 2).join(', '));
  const [message, setMessage] = useState(
    `Hi ${target.name.split(' ')[0]}, I saw our complementary profiles on NEXORA and would love to explore collaborating.`
  );
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !submitting) onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose, submitting]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await apiRequest('/api/collaborations', {
        method: 'POST',
        body: {
          receiver_id: target.userId,
          opportunity_id: target.opportunityId ?? null,
          title,
          proposed_offer: proposedOffer,
          proposed_need: proposedNeed,
          message,
        },
      });
      onToast('success', `Collaboration request sent to ${target.name}!`);
      onSent();
      onClose();
    } catch (err) {
      onToast('error', err instanceof Error ? err.message : 'Failed to send request.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget && !submitting) onClose();
      }}
    >
      <form
        onSubmit={handleSubmit}
        className="w-full max-w-lg rounded-sm bg-[#FFFDF9] dark:bg-[#1C1916] border border-[#D8D0C4] dark:border-[#3D362F] p-6 space-y-4"
      >
        <div className="flex items-center justify-between pb-3 border-b border-[#D8D0C4] dark:border-[#352F29]">
          <h3 className="font-display text-base font-bold text-[#171512] dark:text-[#F4EFE6]">
            Send Collaboration Request to {target.name}
          </h3>
          <button type="button" onClick={onClose} className="text-[#8E8579] hover:text-[#5F594F] p-1">
            <X className="w-4 h-4" />
          </button>
        </div>

        <div>
          <label className="block text-xs font-medium text-[#3F3A33] dark:text-[#A69D90] mb-1">
            Proposal Title
          </label>
          <input
            type="text"
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            className="w-full px-3 py-2 text-sm rounded-lg bg-[#F5F2EC] dark:bg-[#13110F] border border-[#C9BFB0] dark:border-[#3D362F] text-[#171512] dark:text-[#F4EFE6]"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-medium text-[#3F3A33] dark:text-[#A69D90] mb-1">
              What you can contribute
            </label>
            <input
              type="text"
              value={proposedOffer}
              onChange={(e) => setProposedOffer(e.target.value)}
              className="w-full px-3 py-2 text-xs rounded-lg bg-[#F5F2EC] dark:bg-[#13110F] border border-[#C9BFB0] dark:border-[#3D362F] text-[#171512] dark:text-[#F4EFE6]"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#3F3A33] dark:text-[#A69D90] mb-1">
              What you hope to receive
            </label>
            <input
              type="text"
              value={proposedNeed}
              onChange={(e) => setProposedNeed(e.target.value)}
              className="w-full px-3 py-2 text-xs rounded-lg bg-[#F5F2EC] dark:bg-[#13110F] border border-[#C9BFB0] dark:border-[#3D362F] text-[#171512] dark:text-[#F4EFE6]"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-medium text-[#3F3A33] dark:text-[#A69D90] mb-1">
            Personal Message
          </label>
          <textarea
            rows={3}
            required
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            className="w-full px-3 py-2 text-sm rounded-lg bg-[#F5F2EC] dark:bg-[#13110F] border border-[#C9BFB0] dark:border-[#3D362F] text-[#171512] dark:text-[#F4EFE6]"
          />
        </div>

        <div className="flex justify-end gap-2 pt-2">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-lg border border-[#D8D0C4] dark:border-[#3D362F] text-xs font-medium text-[#3F3A33] dark:text-[#F4EFE6]"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={submitting}
            className="px-4 py-2 rounded-lg bg-[#C84B31] hover:bg-[#AE3D26] text-white text-xs font-medium disabled:opacity-60"
          >
            {submitting ? 'Sending...' : 'Send Request'}
          </button>
        </div>
      </form>
    </div>
  );
}

export function SettingsView({
  user,
  theme,
  onToggleTheme,
  onUserUpdated,
  onUnblocked,
  onToast,
}: {
  user: UserProfileBundle;
  theme: 'dark' | 'light';
  onToggleTheme: () => void;
  onUserUpdated: (updated: UserProfileBundle) => void;
  onUnblocked?: () => void;
  onToast: (type: 'success' | 'error' | 'info', text: string) => void;
}) {
  const [fullName, setFullName] = useState(user.full_name);
  const [headline, setHeadline] = useState(user.profile.headline);
  const [location, setLocation] = useState(user.profile.location);
  const [profession, setProfession] = useState(user.profile.profession);
  const [bio, setBio] = useState(user.profile.bio);
  const [experienceLevel, setExperienceLevel] = useState(user.profile.experience_level);
  const [preferredCollab, setPreferredCollab] = useState(user.profile.preferred_collaboration_type);
  const [savingProfile, setSavingProfile] = useState(false);

  const [currPass, setCurrPass] = useState('');
  const [newPass, setNewPass] = useState('');
  const [savingPass, setSavingPass] = useState(false);

  const [blockedUsers, setBlockedUsers] = useState<
    { user_id: number; full_name: string; headline: string; created_at: string }[]
  >([]);
  const [reports, setReports] = useState<
    { id: number; reported_name: string; reason: string; status: string; created_at: string }[]
  >([]);

  const loadSafety = () => {
    apiRequest<{
      blocked: { user_id: number; full_name: string; headline: string; created_at: string }[];
      reports: { id: number; reported_name: string; reason: string; status: string; created_at: string }[];
    }>('/api/safety/blocks')
      .then((res) => {
        setBlockedUsers(res.blocked);
        setReports(res.reports);
      })
      .catch(() => {});
  };

  useEffect(() => {
    setFullName(user.full_name);
    setHeadline(user.profile.headline);
    setLocation(user.profile.location);
    setProfession(user.profile.profession);
    setBio(user.profile.bio);
    setExperienceLevel(user.profile.experience_level);
    setPreferredCollab(user.profile.preferred_collaboration_type);
    loadSafety();
  }, [user.id]);

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingProfile(true);
    try {
      const res = await apiRequest<{ user: UserProfileBundle }>('/api/profile', {
        method: 'PUT',
        body: {
          full_name: fullName,
          headline,
          location,
          profession,
          bio,
          experience_level: experienceLevel,
          preferred_collaboration_type: preferredCollab,
        },
      });
      onUserUpdated(res.user);
      onToast('success', 'Profile settings saved.');
    } catch (err) {
      onToast('error', err instanceof Error ? err.message : 'Failed to save settings.');
    } finally {
      setSavingProfile(false);
    }
  };

  const handleUpdatePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingPass(true);
    try {
      const res = await apiRequest<{ message: string }>('/api/settings/password', {
        method: 'PUT',
        body: { current_password: currPass, new_password: newPass },
      });
      setCurrPass('');
      setNewPass('');
      onToast('success', res.message);
    } catch (err) {
      onToast('error', err instanceof Error ? err.message : 'Could not update password.');
    } finally {
      setSavingPass(false);
    }
  };

  const handleUnblock = async (blockedUserId: number) => {
    try {
      await apiRequest(`/api/safety/block/${blockedUserId}`, { method: 'DELETE' });
      setBlockedUsers((prev) => prev.filter((b) => b.user_id !== blockedUserId));
      onUnblocked?.();
      onToast('info', 'User unblocked.');
    } catch (err) {
      onToast('error', err instanceof Error ? err.message : 'Could not unblock user.');
    }
  };

  return (
    <div className="space-y-9 max-w-4xl">
      <div className="pb-7 border-b border-[#D8D0C4] dark:border-[#352F29]">
        <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#171512] dark:text-[#F4EFE6]">
          Settings & Safety
        </h1>
        <p className="text-sm text-[#5F594F] dark:text-[#A69D90] mt-1.5 leading-relaxed">
          Update your profile details, switch light or dark mode, change your password, and manage blocked accounts.
        </p>
      </div>

      {/* Appearance */}
      <section className="rounded-sm bg-[#FFFDF9] dark:bg-[#1C1916] border border-[#D8D0C4] dark:border-[#3D362F] p-7 flex items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-sm font-semibold text-[#171512] dark:text-[#F4EFE6]">
            Appearance
          </h2>
          <p className="text-xs text-[#787066] dark:text-[#A69D90] mt-1">
            Switch between the light theme and dark theme whenever you like.
          </p>
        </div>
        <button
          type="button"
          onClick={onToggleTheme}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg border border-[#D8D0C4] dark:border-[#3D362F] bg-[#F5F2EC] dark:bg-[#231F1B] text-xs font-medium text-[#171512] dark:text-[#F4EFE6] hover:border-[#C84B31] transition-colors whitespace-nowrap"
        >
          {theme === 'dark' ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4 text-[#C84B31]" />}
          <span>{theme === 'dark' ? 'Switch to Light Mode' : 'Switch to Dark Mode'}</span>
        </button>
      </section>

      {/* Profile Editor */}
      <form
        onSubmit={handleSaveProfile}
        className="rounded-sm bg-[#FFFDF9] dark:bg-[#1C1916] border border-[#D8D0C4] dark:border-[#3D362F] p-7 space-y-5"
      >
        <h2 className="font-display text-base font-semibold text-[#171512] dark:text-[#F4EFE6]">
          Profile Details
        </h2>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-medium text-[#3F3A33] dark:text-[#A69D90] mb-1">Full Name</label>
            <input
              type="text"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              className="w-full px-3 py-2 text-sm rounded-lg bg-[#F5F2EC] dark:bg-[#13110F] border border-[#C9BFB0] dark:border-[#3D362F] text-[#171512] dark:text-[#F4EFE6]"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#3F3A33] dark:text-[#A69D90] mb-1">Location</label>
            <input
              type="text"
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              className="w-full px-3 py-2 text-sm rounded-lg bg-[#F5F2EC] dark:bg-[#13110F] border border-[#C9BFB0] dark:border-[#3D362F] text-[#171512] dark:text-[#F4EFE6]"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#3F3A33] dark:text-[#A69D90] mb-1">Headline</label>
            <input
              type="text"
              value={headline}
              onChange={(e) => setHeadline(e.target.value)}
              className="w-full px-3 py-2 text-sm rounded-lg bg-[#F5F2EC] dark:bg-[#13110F] border border-[#C9BFB0] dark:border-[#3D362F] text-[#171512] dark:text-[#F4EFE6]"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#3F3A33] dark:text-[#A69D90] mb-1">
              Education / Profession
            </label>
            <input
              type="text"
              value={profession}
              onChange={(e) => setProfession(e.target.value)}
              className="w-full px-3 py-2 text-sm rounded-lg bg-[#F5F2EC] dark:bg-[#13110F] border border-[#C9BFB0] dark:border-[#3D362F] text-[#171512] dark:text-[#F4EFE6]"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#3F3A33] dark:text-[#A69D90] mb-1">
              Experience Level
            </label>
            <select
              value={experienceLevel}
              onChange={(e) => setExperienceLevel(e.target.value)}
              className="w-full px-3 py-2 text-sm rounded-lg bg-[#F5F2EC] dark:bg-[#13110F] border border-[#C9BFB0] dark:border-[#3D362F] text-[#171512] dark:text-[#F4EFE6]"
            >
              <option value="Beginner">Beginner</option>
              <option value="Intermediate">Intermediate</option>
              <option value="Advanced">Advanced</option>
              <option value="Expert">Expert</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-[#3F3A33] dark:text-[#A69D90] mb-1">
              Preferred Collaboration
            </label>
            <select
              value={preferredCollab}
              onChange={(e) => setPreferredCollab(e.target.value)}
              className="w-full px-3 py-2 text-sm rounded-lg bg-[#F5F2EC] dark:bg-[#13110F] border border-[#C9BFB0] dark:border-[#3D362F] text-[#171512] dark:text-[#F4EFE6]"
            >
              <option value="Skill Exchange">Skill Exchange</option>
              <option value="Project Collaboration">Project Collaboration</option>
              <option value="Mentorship">Mentorship</option>
              <option value="Co-Creation">Co-Creation</option>
              <option value="Advisory">Advisory</option>
            </select>
          </div>
        </div>

        <div>
          <label className="block text-xs font-medium text-[#3F3A33] dark:text-[#A69D90] mb-1">Biography</label>
          <textarea
            rows={3}
            value={bio}
            onChange={(e) => setBio(e.target.value)}
            className="w-full px-3 py-2 text-sm rounded-lg bg-[#F5F2EC] dark:bg-[#13110F] border border-[#C9BFB0] dark:border-[#3D362F] text-[#171512] dark:text-[#F4EFE6]"
          />
        </div>

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={savingProfile}
            className="px-4 py-2 rounded-lg bg-[#C84B31] hover:bg-[#AE3D26] text-white text-xs font-medium"
          >
            {savingProfile ? 'Saving...' : 'Save Profile Changes'}
          </button>
        </div>
      </form>

      {/* Verification Status & Security */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <section className="rounded-sm bg-[#FFFDF9] dark:bg-[#1C1916] border border-[#D8D0C4] dark:border-[#3D362F] p-6">
          <div className="flex items-center justify-between mb-3">
            <h2 className="font-display text-sm font-semibold text-[#171512] dark:text-[#F4EFE6]">
              Portfolio Verification
            </h2>
            <span className={`text-xs font-medium ${user.is_verified ? 'text-[#5BA892]' : 'text-amber-500'}`}>
              {user.is_verified ? 'Verified' : 'Unverified'}
            </span>
          </div>
          <div className="space-y-2">
            {(user.verification_criteria ?? []).map((c) => (
              <div key={c.label} className="flex items-start gap-2 text-xs">
                {c.met ? (
                  <CheckCircle2 className="w-4 h-4 text-[#5BA892] shrink-0 mt-0.5" />
                ) : (
                  <Circle className="w-4 h-4 text-[#8E8579] shrink-0 mt-0.5" />
                )}
                <span className="text-[#5F594F] dark:text-[#A69D90]">{c.label}</span>
              </div>
            ))}
          </div>
        </section>

        <form
          onSubmit={handleUpdatePassword}
          className="rounded-sm bg-[#FFFDF9] dark:bg-[#1C1916] border border-[#D8D0C4] dark:border-[#3D362F] p-6 space-y-3"
        >
          <div className="flex items-center gap-2">
            <Lock className="w-4 h-4 text-[#C84B31]" />
            <h2 className="font-display text-sm font-semibold text-[#171512] dark:text-[#F4EFE6]">
              Account Password
            </h2>
          </div>
          {user.is_demo ? (
            <p className="text-xs text-[#787066] dark:text-[#A69D90] leading-relaxed">
              You are exploring a Sample Demo Account. Sign out and create a personal account to configure custom password credentials.
            </p>
          ) : (
            <>
              <input
                type="password"
                required
                value={currPass}
                onChange={(e) => setCurrPass(e.target.value)}
                placeholder="Current password"
                className="w-full px-3 py-2 text-xs rounded-lg bg-[#F5F2EC] dark:bg-[#13110F] border border-[#C9BFB0] dark:border-[#3D362F] text-[#171512] dark:text-[#F4EFE6]"
              />
              <input
                type="password"
                required
                value={newPass}
                onChange={(e) => setNewPass(e.target.value)}
                placeholder="New password (min 8 chars + number)"
                className="w-full px-3 py-2 text-xs rounded-lg bg-[#F5F2EC] dark:bg-[#13110F] border border-[#C9BFB0] dark:border-[#3D362F] text-[#171512] dark:text-[#F4EFE6]"
              />
              <button
                type="submit"
                disabled={savingPass}
                className="px-4 py-2 rounded-lg bg-[#C84B31] text-white text-xs font-medium"
              >
                {savingPass ? 'Updating...' : 'Update Password'}
              </button>
            </>
          )}
        </form>
      </div>

      {/* Blocked Users & Safety Reports */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <section className="rounded-sm bg-[#FFFDF9] dark:bg-[#1C1916] border border-[#D8D0C4] dark:border-[#3D362F] p-6">
          <h2 className="font-display text-sm font-semibold text-[#171512] dark:text-[#F4EFE6] mb-3">
            Blocked Accounts ({blockedUsers.length})
          </h2>
          {blockedUsers.length === 0 ? (
            <p className="text-xs text-[#787066] dark:text-[#A69D90]">No blocked users.</p>
          ) : (
            <div className="divide-y divide-[#E4DDD2] dark:divide-[#352F29]">
              {blockedUsers.map((b) => (
                <div key={b.user_id} className="py-2.5 flex items-center justify-between gap-2 text-xs">
                  <div>
                    <p className="font-medium text-[#171512] dark:text-[#F4EFE6]">{b.full_name}</p>
                    <p className="text-[#787066] dark:text-[#A69D90]">{b.headline}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleUnblock(b.user_id)}
                    className="text-[#C84B31] dark:text-[#E06348] hover:underline font-medium"
                  >
                    Unblock
                  </button>
                </div>
              ))}
            </div>
          )}
        </section>

        <section className="rounded-sm bg-[#FFFDF9] dark:bg-[#1C1916] border border-[#D8D0C4] dark:border-[#3D362F] p-6">
          <h2 className="font-display text-sm font-semibold text-[#171512] dark:text-[#F4EFE6] mb-3">
            Submitted Safety Reports ({reports.length})
          </h2>
          {reports.length === 0 ? (
            <p className="text-xs text-[#787066] dark:text-[#A69D90]">No safety reports filed.</p>
          ) : (
            <div className="divide-y divide-[#E4DDD2] dark:divide-[#352F29]">
              {reports.map((r) => (
                <div key={r.id} className="py-2.5 text-xs">
                  <div className="flex justify-between">
                    <span className="font-medium text-[#171512] dark:text-[#F4EFE6]">{r.reported_name}</span>
                    <span className="text-amber-500 capitalize">{r.status}</span>
                  </div>
                  <p className="text-[#787066] dark:text-[#A69D90] mt-0.5">{r.reason}</p>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
