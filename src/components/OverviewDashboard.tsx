import React, { useEffect, useState } from 'react';
import {
  ArrowRight,
  Plus,
  ShieldCheck,
  GitBranch,
  UserPlus,
  Eye,
} from 'lucide-react';
import { apiRequest } from '../api';
import { UserAvatar } from './NexoraBrand';
import type { DiscoveredCycle, MatchResult, NavTab, UserProfileBundle } from '../types';

interface DashboardPayload {
  user: UserProfileBundle;
  stats: {
    total_matches: number;
    potential_collaborations: number;
    active_collaborations: number;
    pending_requests: number;
    discovered_cycles: number;
    unread_notifications: number;
    unread_messages: number;
  };
  recommended_connections: MatchResult[];
  featured_cycle: DiscoveredCycle | null;
  network_preview: {
    nodes: {
      user_id: number;
      full_name: string;
      category: string;
      headline: string;
      is_current: boolean;
      is_demo: boolean;
    }[];
    edges: {
      from_user_id: number;
      from_name: string;
      to_user_id: number;
      to_name: string;
      skill_exchanged: string;
      match_type: 'exact' | 'semantic';
      strength: number;
    }[];
  };
}

interface OverviewDashboardProps {
  user: UserProfileBundle;
  theme: 'dark' | 'light';
  onNavigate: (tab: NavTab) => void;
  onViewProfile: (userId: number) => void;
  onRequestCollab: (target: { userId: number; name: string; offers: string[]; needs: string[] }) => void;
  onStatsSync: (counts: { unreadNotifications: number; unreadMessages: number }) => void;
}

function getGreeting(): string {
  const hour = new Date().getHours();
  if (hour < 12) return 'Good morning';
  if (hour < 18) return 'Good afternoon';
  return 'Good evening';
}

export function OverviewDashboard({
  user,
  theme,
  onNavigate,
  onViewProfile,
  onRequestCollab,
  onStatsSync,
}: OverviewDashboardProps) {
  const [data, setData] = useState<DashboardPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [hoveredNodeId, setHoveredNodeId] = useState<number | null>(null);

  useEffect(() => {
    let active = true;
    setLoading(true);
    apiRequest<DashboardPayload>('/api/dashboard')
      .then((res) => {
        if (!active) return;
        setData(res);
        onStatsSync({
          unreadNotifications: res.stats.unread_notifications,
          unreadMessages: res.stats.unread_messages,
        });
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [user.id, user.profile_completion, user.opportunities.length]);

  const firstName = user.full_name.split(' ')[0];

  // Layout preview graph nodes cleanly on an ellipse
  const previewNodes = data?.network_preview.nodes ?? [];
  const previewEdges = data?.network_preview.edges ?? [];
  const nodePositions = new Map<number, { x: number; y: number }>();
  const cx = 260;
  const cy = 148;
  const rx = 185;
  const ry = 104;

  previewNodes.forEach((n, idx) => {
    const angle = (2 * Math.PI * idx) / Math.max(previewNodes.length, 1) - Math.PI / 2;
    nodePositions.set(n.user_id, {
      x: cx + rx * Math.cos(angle),
      y: cy + ry * Math.sin(angle),
    });
  });

  return (
    <div className="space-y-9">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-5 pb-7 border-b border-[#D8D0C4] dark:border-[#352F29]">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#171512] dark:text-[#F4EFE6]">
            {getGreeting()}, {firstName}
          </h1>
          <p className="text-sm text-[#5F594F] dark:text-[#A69D90] mt-1.5 leading-relaxed">
            Here is a quick look at your skills, top matches, and active group swaps.
          </p>
        </div>
        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={() => onNavigate('exchanges')}
            className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-medium rounded-lg border border-[#D8D0C4] dark:border-[#3D362F] bg-[#FFFDF9] dark:bg-[#1C1916] text-[#3F3A33] dark:text-[#F4EFE6] hover:border-[#2A6F5E] dark:hover:border-[#5BA892] transition-colors whitespace-nowrap"
          >
            <GitBranch className="w-3.5 h-3.5 text-[#2A6F5E] dark:text-[#5BA892]" />
            <span>View Skill Swaps</span>
          </button>
          <button
            type="button"
            onClick={() => onNavigate('create-opportunity')}
            className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-medium rounded-lg bg-[#C84B31] hover:bg-[#AE3D26] dark:bg-[#C84B31] dark:hover:bg-[#AE3D26] text-white transition-colors whitespace-nowrap"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>New Project Post</span>
          </button>
        </div>
      </div>

      {/* Profile & Activity Summary */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-7">
        <section className="rounded-sm bg-[#FFFDF9] dark:bg-[#1C1916] border border-[#D8D0C4] dark:border-[#3D362F] p-7">
          <div className="flex items-center justify-between mb-6">
            <div>
              <h2 className="font-display text-sm font-semibold text-[#171512] dark:text-[#F4EFE6]">
                Your Profile
              </h2>
              <p className="text-xs text-[#787066] dark:text-[#A69D90] mt-0.5">
                Skills and needs listed on your page
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('portfolio')}
              className="text-xs font-medium text-[#C84B31] dark:text-[#E06348] hover:underline whitespace-nowrap"
            >
              Edit portfolio
            </button>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-5">
            <div>
              <p className="text-xs text-[#787066] dark:text-[#A69D90]">Profile Ready</p>
              <p className="font-mono tabular-nums text-2xl font-semibold text-[#171512] dark:text-[#F4EFE6] mt-1.5">
                {user.profile_completion}%
              </p>
            </div>
            <div>
              <p className="text-xs text-[#787066] dark:text-[#A69D90]">Skills Listed</p>
              <p className="font-mono tabular-nums text-2xl font-semibold text-[#171512] dark:text-[#F4EFE6] mt-1.5">
                {user.skills.length}
              </p>
            </div>
            <div>
              <p className="text-xs text-[#787066] dark:text-[#A69D90]">Services</p>
              <p className="font-mono tabular-nums text-2xl font-semibold text-[#171512] dark:text-[#F4EFE6] mt-1.5">
                {user.services.length}
              </p>
            </div>
            <div>
              <p className="text-xs text-[#787066] dark:text-[#A69D90]">Open Needs</p>
              <p className="font-mono tabular-nums text-2xl font-semibold text-[#171512] dark:text-[#F4EFE6] mt-1.5">
                {user.profile.looking_for.length + user.opportunities.reduce((a, o) => a + o.skills_required.length, 0)}
              </p>
            </div>
          </div>
        </section>

        <section className="rounded-sm bg-[#FFFDF9] dark:bg-[#1C1916] border border-[#D8D0C4] dark:border-[#3D362F] p-7">
          <div className="flex items-center justify-between mb-6">
            <div>
              <h2 className="font-display text-sm font-semibold text-[#171512] dark:text-[#F4EFE6]">
                Collaboration Activity
              </h2>
              <p className="text-xs text-[#787066] dark:text-[#A69D90] mt-0.5">
                Matches, invites, and active work
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('collaborations')}
              className="text-xs font-medium text-[#2A6F5E] dark:text-[#5BA892] hover:underline whitespace-nowrap"
            >
              Open collaborations
            </button>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-5">
            <div>
              <p className="text-xs text-[#787066] dark:text-[#A69D90]">People Matched</p>
              <p className="font-mono tabular-nums text-2xl font-semibold text-[#171512] dark:text-[#F4EFE6] mt-1.5">
                {loading ? '—' : data?.stats.total_matches ?? 0}
              </p>
            </div>
            <div>
              <p className="text-xs text-[#787066] dark:text-[#A69D90]">Strong Fits</p>
              <p className="font-mono tabular-nums text-2xl font-semibold text-[#C84B31] dark:text-[#E06348] mt-1.5">
                {loading ? '—' : data?.stats.potential_collaborations ?? 0}
              </p>
            </div>
            <div>
              <p className="text-xs text-[#787066] dark:text-[#A69D90]">In Progress</p>
              <p className="font-mono tabular-nums text-2xl font-semibold text-[#2A6F5E] dark:text-[#5BA892] mt-1.5">
                {loading ? '—' : data?.stats.active_collaborations ?? 0}
              </p>
            </div>
            <div>
              <p className="text-xs text-[#787066] dark:text-[#A69D90]">Waiting Reply</p>
              <p className="font-mono tabular-nums text-2xl font-semibold text-[#171512] dark:text-[#F4EFE6] mt-1.5">
                {loading ? '—' : data?.stats.pending_requests ?? 0}
              </p>
            </div>
          </div>
        </section>
      </div>

      {/* Focal Action Banner — Project Skill Check */}
      <section className="relative overflow-hidden rounded-sm border border-[#D8D0C4] dark:border-[#3D362F] bg-[#FFFDF9] dark:bg-[#1C1916]">
        <img
          src="/src/assets/images/nexora_ai_discovery_1797044177242.jpg"
          alt="Project team collaboration network"
          referrerPolicy="no-referrer"
          className="absolute inset-0 w-full h-full object-cover opacity-15 dark:opacity-40"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-white/95 via-white/92 to-indigo-50/75 dark:from-[#13110F]/95 dark:via-[#1C1916]/88 dark:to-[#1C1916]/60" />
        <div className="relative z-10 p-8 sm:p-10 flex flex-col lg:flex-row lg:items-center justify-between gap-7">
          <div className="max-w-xl">
            <p className="text-xs font-semibold text-[#2A6F5E] dark:text-[#5BA892] mb-2">
              Project Skill Finder
            </p>
            <h2 className="font-display text-xl sm:text-2xl font-bold text-[#171512] dark:text-[#F4EFE6] leading-snug">
              Planning a new project? See which skills you are missing.
            </h2>
            <p className="text-sm text-[#5F594F] dark:text-[#A69D90] mt-2.5 leading-relaxed">
              Write a few lines about what you want to build. We check the skills needed against your portfolio,
              highlight the gaps, and show you the highest-rated people who can help.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => onNavigate('create-opportunity')}
              className="inline-flex items-center gap-2 px-5 py-3 rounded-lg bg-[#C84B31] hover:bg-[#AE3D26] dark:bg-[#C84B31] dark:hover:bg-[#AE3D26] text-white text-sm font-medium transition-colors whitespace-nowrap"
            >
              <span>Check My Project Skills</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </section>

      {/* People Suggestions + Network Map */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-8 items-start">
        {/* People You Might Work Well With (7 cols) */}
        <section className="xl:col-span-7 rounded-sm bg-[#FFFDF9] dark:bg-[#1C1916] border border-[#D8D0C4] dark:border-[#3D362F] p-7">
          <div className="flex items-center justify-between gap-3 mb-6">
            <div>
              <h2 className="font-display text-base font-semibold text-[#171512] dark:text-[#F4EFE6]">
                Suggested Collaborators
              </h2>
              <p className="text-xs text-[#787066] dark:text-[#A69D90] mt-1">
                People whose skills match what you are looking for right now.
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('matches')}
              className="text-xs font-medium text-[#C84B31] dark:text-[#E06348] hover:underline whitespace-nowrap"
            >
              See all matches
            </button>
          </div>

          {loading ? (
            <div className="space-y-4">
              {[1, 2, 3].map((n) => (
                <div key={n} className="h-24 rounded-lg bg-[#ECE7DE] dark:bg-[#231F1B] animate-pulse" />
              ))}
            </div>
          ) : !data || data.recommended_connections.length === 0 ? (
            <div className="py-10 text-center">
              <p className="text-sm text-[#5F594F] dark:text-[#A69D90]">
                Add a few skills and needs in your Portfolio to see suggested collaborators here.
              </p>
              <button
                type="button"
                onClick={() => onNavigate('portfolio')}
                className="mt-4 px-4 py-2 text-xs font-medium rounded-lg bg-[#C84B31] dark:bg-[#C84B31] text-white"
              >
                Update Portfolio
              </button>
            </div>
          ) : (
            <div className="divide-y divide-[#E4DDD2] dark:divide-[#352F29]">
              {data.recommended_connections.map((m) => (
                <article key={m.user_id} className="py-5 first:pt-0 last:pb-0">
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex items-start gap-3.5 min-w-0">
                      <UserAvatar name={m.full_name} size="md" />
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                          <h3 className="font-display text-sm font-semibold text-[#171512] dark:text-[#F4EFE6]">
                            {m.full_name}
                          </h3>
                          {m.is_verified && (
                            <ShieldCheck className="w-3.5 h-3.5 text-[#5BA892] shrink-0" aria-label="Verified Portfolio" />
                          )}
                          <span className="text-xs text-[#787066] dark:text-[#A69D90]">
                            · {m.category}{m.is_demo ? ' · Sample Profile' : ''}
                          </span>
                        </div>
                        <p className="text-xs text-[#5F594F] dark:text-[#A69D90] mt-0.5 truncate">
                          {m.headline}
                        </p>
                      </div>
                    </div>
                    <div className="text-right shrink-0">
                      <span className="font-mono tabular-nums text-base font-semibold text-[#C84B31] dark:text-[#5BA892]">
                        {m.match_score}%
                      </span>
                      <p className="text-[11px] text-[#787066] dark:text-[#A69D90]">match</p>
                    </div>
                  </div>

                  <div className="mt-3 pl-[54px] space-y-1.5 text-xs">
                    <p className="text-[#3F3A33] dark:text-[#F4EFE6]/90">
                      <span className="text-[#787066] dark:text-[#A69D90]">Offers: </span>
                      {m.skills_offered.slice(0, 3).join(' · ') || 'Not specified'}
                    </p>
                    <p className="text-[#3F3A33] dark:text-[#F4EFE6]/90">
                      <span className="text-[#787066] dark:text-[#A69D90]">Needs: </span>
                      {m.requirements.slice(0, 3).join(' · ') || 'Open to collaboration'}
                    </p>
                    <div className="flex items-center gap-3 pt-2">
                      <button
                        type="button"
                        onClick={() => onViewProfile(m.user_id)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md border border-[#D8D0C4] dark:border-[#3D362F] text-xs font-medium text-[#3F3A33] dark:text-[#F4EFE6] hover:border-[#C84B31] transition-colors whitespace-nowrap"
                      >
                        <Eye className="w-3.5 h-3.5" />
                        <span>View Profile</span>
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          onRequestCollab({
                            userId: m.user_id,
                            name: m.full_name,
                            offers: m.skills_offered,
                            needs: m.requirements,
                          })
                        }
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-[#C84B31] hover:bg-[#AE3D26] text-white text-xs font-medium transition-colors whitespace-nowrap"
                      >
                        <UserPlus className="w-3.5 h-3.5" />
                        <span>Connect</span>
                      </button>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>

        {/* Network Map Preview (5 cols) */}
        <section className="xl:col-span-5 rounded-sm bg-[#FFFDF9] dark:bg-[#1C1916] border border-[#D8D0C4] dark:border-[#3D362F] p-7">
          <div className="flex items-center justify-between gap-2 mb-4">
            <div>
              <h2 className="font-display text-base font-semibold text-[#171512] dark:text-[#F4EFE6]">
                Skill Connections Map
              </h2>
              <p className="text-xs text-[#787066] dark:text-[#A69D90] mt-1">
                See how active members can help each other across skills.
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('exchanges')}
              className="text-xs font-medium text-[#2A6F5E] dark:text-[#5BA892] hover:underline whitespace-nowrap"
            >
              Full view
            </button>
          </div>

          <div className="rounded-lg bg-[#F5F2EC] dark:bg-[#13110F] border border-[#D8D0C4] dark:border-[#352F29] p-2 overflow-hidden">
            <svg viewBox="0 0 520 300" className="w-full h-auto block" role="img" aria-label="Interactive opportunity network graph">
              <defs>
                <marker
                  id="preview-arrow"
                  viewBox="0 0 10 10"
                  refX="18"
                  refY="5"
                  markerWidth="5.5"
                  markerHeight="5.5"
                  orient="auto-start-reverse"
                >
                  <path
                    d="M 0 1.5 L 10 5 L 0 8.5 z"
                    fill={theme === 'dark' ? '#5BA892' : '#2A6F5E'}
                    fillOpacity="0.9"
                  />
                </marker>
              </defs>

              {/* Directed Edges */}
              {previewEdges.map((edge, idx) => {
                const p1 = nodePositions.get(edge.from_user_id);
                const p2 = nodePositions.get(edge.to_user_id);
                if (!p1 || !p2) return null;
                const highlighted =
                  hoveredNodeId === null ||
                  hoveredNodeId === edge.from_user_id ||
                  hoveredNodeId === edge.to_user_id;
                const exactStroke = theme === 'dark' ? '#5BA892' : '#2A6F5E';
                const semStroke = theme === 'dark' ? '#C84B31' : '#C84B31';
                return (
                  <line
                    key={`${edge.from_user_id}-${edge.to_user_id}-${idx}`}
                    x1={p1.x}
                    y1={p1.y}
                    x2={p2.x}
                    y2={p2.y}
                    stroke={edge.match_type === 'exact' ? exactStroke : semStroke}
                    strokeOpacity={highlighted ? 0.65 : 0.14}
                    strokeWidth={highlighted ? 1.6 : 1}
                    markerEnd="url(#preview-arrow)"
                  />
                );
              })}

              {/* Participant Nodes */}
              {previewNodes.map((node) => {
                const pos = nodePositions.get(node.user_id);
                if (!pos) return null;
                const isHover = hoveredNodeId === node.user_id;
                const nodeFill = node.is_current
                  ? theme === 'dark'
                    ? '#C84B31'
                    : '#C84B31'
                  : theme === 'dark'
                    ? '#231F1B'
                    : '#FFFFFF';
                const nodeStroke = node.is_current
                  ? theme === 'dark'
                    ? '#E06348'
                    : '#4338CA'
                  : isHover
                    ? theme === 'dark'
                      ? '#5BA892'
                      : '#2A6F5E'
                    : theme === 'dark'
                      ? '#43557A'
                      : '#CBD5E1';
                const initialsColor = node.is_current
                  ? '#FFFFFF'
                  : theme === 'dark'
                    ? '#F4EFE6'
                    : '#0F172A';
                const labelColor = node.is_current
                  ? theme === 'dark'
                    ? '#F4EFE6'
                    : '#0F172A'
                  : theme === 'dark'
                    ? '#A69D90'
                    : '#475569';

                return (
                  <g
                    key={node.user_id}
                    transform={`translate(${pos.x}, ${pos.y})`}
                    onMouseEnter={() => setHoveredNodeId(node.user_id)}
                    onMouseLeave={() => setHoveredNodeId(null)}
                    onClick={() => onViewProfile(node.user_id)}
                    className="cursor-pointer"
                  >
                    <circle
                      r={node.is_current ? 18 : isHover ? 16 : 13}
                      fill={nodeFill}
                      stroke={nodeStroke}
                      strokeWidth={node.is_current || isHover ? 2 : 1.25}
                    />
                    <text
                      textAnchor="middle"
                      dy="4"
                      fill={initialsColor}
                      fontSize="9.5"
                      fontWeight="600"
                      fontFamily="Plus Jakarta Sans, sans-serif"
                    >
                      {node.full_name
                        .split(' ')
                        .map((s) => s[0])
                        .join('')
                        .slice(0, 2)}
                    </text>
                    <text
                      y={node.is_current ? 31 : 26}
                      textAnchor="middle"
                      fill={labelColor}
                      fontSize="10"
                      fontWeight={node.is_current ? '600' : '500'}
                    >
                      {node.full_name.split(' ')[0]}
                    </text>
                  </g>
                );
              })}
            </svg>
          </div>

          {data?.featured_cycle && (
            <div className="mt-5 pt-5 border-t border-[#D8D0C4] dark:border-[#352F29]">
              <div className="flex items-center justify-between text-xs mb-1.5">
                <span className="font-semibold text-[#171512] dark:text-[#F4EFE6]">
                  {data.featured_cycle.cycle_length}-Person Skill Swap Ready
                </span>
                <span className="font-mono tabular-nums text-[#2A6F5E] dark:text-[#5BA892]">
                  {data.featured_cycle.average_strength}% fit
                </span>
              </div>
              <p className="text-xs text-[#5F594F] dark:text-[#A69D90] leading-relaxed">
                {data.featured_cycle.participants.map((p) => p.full_name.split(' ')[0]).join(' → ')} →{' '}
                {data.featured_cycle.participants[0]?.full_name.split(' ')[0]}
              </p>
              <button
                type="button"
                onClick={() => onNavigate('exchanges')}
                className="mt-3.5 inline-flex items-center gap-1.5 text-xs font-medium text-[#C84B31] dark:text-[#E06348] hover:underline"
              >
                <span>View this group swap</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
