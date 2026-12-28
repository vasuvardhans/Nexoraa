import React, { useEffect, useState } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  GitBranch,
  RefreshCw,
  ShieldCheck,
  Users,
  Eye,
} from 'lucide-react';
import { apiRequest } from '../api';
import { UserAvatar } from './NexoraBrand';
import type { DiscoveredCycle, NavTab, StoredExchangeNetwork } from '../types';

interface ExchangesViewProps {
  currentUserId: number;
  theme: 'dark' | 'light';
  onViewProfile: (userId: number) => void;
  onNavigate: (tab: NavTab) => void;
  onToast: (type: 'success' | 'error' | 'info', text: string) => void;
}

export function ExchangesView({
  currentUserId,
  theme,
  onViewProfile,
  onNavigate,
  onToast,
}: ExchangesViewProps) {
  const [cycles, setCycles] = useState<DiscoveredCycle[]>([]);
  const [storedExchanges, setStoredExchanges] = useState<StoredExchangeNetwork[]>([]);
  const [graphSummary, setGraphSummary] = useState({
    total_nodes: 0,
    total_directed_edges: 0,
    max_depth_searched: 5,
  });
  const [maxLength, setMaxLength] = useState(5);
  const [onlyMine, setOnlyMine] = useState(false);
  const [selectedSig, setSelectedSig] = useState<string | null>(null);
  const [hoveredEdgeIdx, setHoveredEdgeIdx] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);
  const [proposing, setProposing] = useState(false);

  const loadExchanges = () => {
    setLoading(true);
    const params = new URLSearchParams({
      minLength: '3',
      maxLength: String(maxLength),
      onlyMine: String(onlyMine),
    });
    apiRequest<{
      cycles: DiscoveredCycle[];
      graph_summary: { total_nodes: number; total_directed_edges: number; max_depth_searched: number };
      stored_exchanges: StoredExchangeNetwork[];
    }>(`/api/exchanges/discover?${params.toString()}`)
      .then((res) => {
        setCycles(res.cycles);
        setGraphSummary(res.graph_summary);
        setStoredExchanges(res.stored_exchanges);
        if (res.cycles.length > 0) {
          setSelectedSig((prev) =>
            prev && res.cycles.some((c) => c.cycle_signature === prev)
              ? prev
              : res.cycles[0].cycle_signature
          );
        } else {
          setSelectedSig(null);
        }
      })
      .catch((err) => onToast('error', err instanceof Error ? err.message : 'Failed to discover exchanges.'))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadExchanges();
  }, [maxLength, onlyMine]);

  const selectedCycle = cycles.find((c) => c.cycle_signature === selectedSig) ?? cycles[0] ?? null;

  const handleProposeExchange = async (cycle: DiscoveredCycle) => {
    setProposing(true);
    try {
      const res = await apiRequest<{
        exchange_id: number;
        already_exists?: boolean;
        stored_exchanges: StoredExchangeNetwork[];
      }>('/api/exchanges/propose', {
        method: 'POST',
        body: { cycle_signature: cycle.cycle_signature },
      });
      setStoredExchanges(res.stored_exchanges);
      onToast(
        res.already_exists ? 'info' : 'success',
        res.already_exists
          ? 'This skill swap is already started. Opening Collaborations to track confirmations.'
          : 'Skill swap started! Invites sent to everyone in the group for confirmation.'
      );
      if (res.already_exists) {
        onNavigate('collaborations');
        return;
      }
      loadExchanges();
    } catch (err) {
      onToast('error', err instanceof Error ? err.message : 'Could not propose exchange.');
    } finally {
      setProposing(false);
    }
  };

  // Compute interactive SVG geometry for the selected cycle
  const svgW = 640;
  const svgH = 400;
  const cx = svgW / 2;
  const cy = svgH / 2;
  const radius = selectedCycle && selectedCycle.cycle_length >= 5 ? 142 : 128;

  const nodeCoords = (selectedCycle?.participants ?? []).map((p, idx, arr) => {
    const angle = (2 * Math.PI * idx) / arr.length - Math.PI / 2;
    return {
      ...p,
      x: cx + radius * Math.cos(angle),
      y: cy + radius * Math.sin(angle),
      angle,
    };
  });

  return (
    <div className="space-y-9">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-5 pb-7 border-b border-[#D8D0C4] dark:border-[#352F29]">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#171512] dark:text-[#F4EFE6]">
            Skill Exchanges
          </h1>
          <p className="text-sm text-[#5F594F] dark:text-[#A69D90] mt-1.5 max-w-2xl leading-relaxed">
            Find group skill swaps with 3 or more people where everyone shares something they know and gets
            the help they need in return.
          </p>
        </div>

        {/* Interactive Filter Controls */}
        <div className="flex flex-wrap items-center gap-3 shrink-0">
          <div className="inline-flex items-center gap-1 p-1 rounded-lg bg-[#E2DBD0]/70 dark:bg-[#1C1916] border border-[#D8D0C4] dark:border-[#3D362F]">
            <button
              type="button"
              onClick={() => setOnlyMine(false)}
              className={`px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                !onlyMine
                  ? 'bg-[#FFFDF9] dark:bg-[#231F1B] text-[#171512] dark:text-[#F4EFE6] shadow-sm'
                  : 'text-[#5F594F] dark:text-[#A69D90]'
              }`}
            >
              All Group Swaps
            </button>
            <button
              type="button"
              onClick={() => setOnlyMine(true)}
              className={`px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                onlyMine
                  ? 'bg-[#FFFDF9] dark:bg-[#231F1B] text-[#171512] dark:text-[#F4EFE6] shadow-sm'
                  : 'text-[#5F594F] dark:text-[#A69D90]'
              }`}
            >
              Involving Me
            </button>
          </div>

          <select
            value={maxLength}
            onChange={(e) => setMaxLength(Number(e.target.value))}
            aria-label="Maximum group size"
            className="px-3 py-2 text-xs font-medium rounded-lg bg-[#FFFDF9] dark:bg-[#1C1916] border border-[#D8D0C4] dark:border-[#3D362F] text-[#26221E] dark:text-[#F4EFE6]"
          >
            <option value={3}>Up to 3 people</option>
            <option value={4}>Up to 4 people</option>
            <option value={5}>Up to 5 people</option>
            <option value={6}>Up to 6 people</option>
          </select>

          <button
            type="button"
            onClick={loadExchanges}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-[#D8D0C4] dark:border-[#3D362F] bg-[#FFFDF9] dark:bg-[#1C1916] text-xs font-medium text-[#3F3A33] dark:text-[#F4EFE6] hover:border-[#C84B31] whitespace-nowrap"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            <span>Refresh</span>
          </button>
        </div>
      </div>

      {/* Summary Line */}
      <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-xs text-[#5F594F] dark:text-[#A69D90]">
        <span>
          Active Members: <strong className="font-mono tabular-nums text-[#171512] dark:text-[#F4EFE6]">{graphSummary.total_nodes}</strong>
        </span>
        <span aria-hidden="true">·</span>
        <span>
          Skill Matches: <strong className="font-mono tabular-nums text-[#171512] dark:text-[#F4EFE6]">{graphSummary.total_directed_edges}</strong>
        </span>
        <span aria-hidden="true">·</span>
        <span>
          Group Swaps Ready: <strong className="font-mono tabular-nums text-[#2A6F5E] dark:text-[#5BA892]">{cycles.length}</strong>
        </span>
        <span aria-hidden="true">·</span>
        <span>
          Your Active Swaps: <strong className="font-mono tabular-nums text-[#C84B31] dark:text-[#E06348]">{storedExchanges.length}</strong>
        </span>
      </div>

      {loading ? (
        <div className="h-96 rounded-sm bg-[#FFFDF9] dark:bg-[#1C1916] border border-[#D8D0C4] dark:border-[#3D362F] animate-pulse" />
      ) : cycles.length === 0 ? (
        <div className="rounded-sm bg-[#FFFDF9] dark:bg-[#1C1916] border border-[#D8D0C4] dark:border-[#3D362F] overflow-hidden grid grid-cols-1 lg:grid-cols-12 items-center">
          <div className="lg:col-span-5 aspect-[16/9] lg:aspect-auto lg:h-full bg-[#13110F]">
            <img
              src="/src/assets/images/nexora_exchange_cycle_1797044177417.jpg"
              alt="Three interconnected specialists forming a circular value exchange loop"
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover"
            />
          </div>
          <div className="lg:col-span-7 p-8">
            <h2 className="font-display text-lg font-bold text-[#171512] dark:text-[#F4EFE6]">
              No circular exchanges match your current filter
            </h2>
            <p className="text-sm text-[#5F594F] dark:text-[#A69D90] mt-2 leading-relaxed">
              {onlyMine
                ? 'To join a group skill swap, add both what you can offer and what you need in My Portfolio or Project & Post — or switch to "All Group Swaps" to see the 3-person and 4-person sample loops.'
                : 'Try increasing the group size limit or posting a project with clear offered and needed skills.'}
            </p>
            <div className="flex flex-wrap gap-3 mt-5">
              {onlyMine && (
                <button
                  type="button"
                  onClick={() => setOnlyMine(false)}
                  className="px-4 py-2 rounded-lg bg-[#C84B31] dark:bg-[#C84B31] text-white text-xs font-medium"
                >
                  Show All Group Swaps
                </button>
              )}
              <button
                type="button"
                onClick={() => onNavigate('create-opportunity')}
                className="px-4 py-2 rounded-lg border border-[#D8D0C4] dark:border-[#3D362F] text-xs font-medium text-[#26221E] dark:text-[#F4EFE6]"
              >
                New Project Post
              </button>
            </div>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-8 items-start">
          {/* Left 4 cols: Available Group Swaps */}
          <aside className="xl:col-span-4 space-y-3.5">
            <h2 className="font-display text-xs font-semibold text-[#787066] dark:text-[#A69D90] px-1">
              Available Skill Swaps ({cycles.length})
            </h2>
            <div className="space-y-3">
              {cycles.map((c) => {
                const isSelected = selectedCycle?.cycle_signature === c.cycle_signature;
                return (
                  <button
                    key={c.cycle_signature}
                    type="button"
                    onClick={() => setSelectedSig(c.cycle_signature)}
                    className={`w-full text-left p-4 rounded-sm border transition-colors ${
                      isSelected
                        ? 'bg-[#FFFDF9] dark:bg-[#231F1B] border-[#C84B31]'
                        : 'bg-[#FFFDF9] dark:bg-[#1C1916] border-[#D8D0C4] dark:border-[#3D362F] hover:border-[#C9BFB0] dark:hover:border-[#34486E]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 mb-1.5">
                      <span className="inline-flex items-center gap-1.5 font-display text-sm font-semibold text-[#171512] dark:text-[#F4EFE6]">
                        <GitBranch className="w-3.5 h-3.5 text-[#5BA892]" />
                        <span>{c.cycle_length}-Person Loop</span>
                      </span>
                      <span className="font-mono tabular-nums text-xs font-semibold text-[#2A6F5E] dark:text-[#5BA892]">
                        {c.average_strength}% fit
                      </span>
                    </div>

                    <p className="text-xs text-[#3F3A33] dark:text-[#F4EFE6]/90 leading-snug">
                      {c.participants.map((p) => p.full_name.split(' ')[0]).join(' → ')} →{' '}
                      {c.participants[0]?.full_name.split(' ')[0]}
                    </p>

                    <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 mt-2 text-[11px] text-[#787066] dark:text-[#A69D90]">
                      {c.includes_current_user && (
                        <span className="text-[#C84B31] dark:text-[#E06348] font-medium">Includes you</span>
                      )}
                      {c.includes_current_user && <span aria-hidden="true">·</span>}
                      <span>{c.is_mutually_beneficial ? '100% needs satisfied' : 'Partial'}</span>
                      {c.existing_status && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="text-[#2A6F5E] dark:text-[#5BA892] capitalize">
                            {c.existing_status.replace('_', ' ')}
                          </span>
                        </>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          </aside>

          {/* Right 8 cols: Interactive Circular Network Graph & Benefit Matrix */}
          {selectedCycle && (
            <div className="xl:col-span-8 space-y-6">
              <section className="rounded-sm bg-[#FFFDF9] dark:bg-[#1C1916] border border-[#D8D0C4] dark:border-[#3D362F] overflow-hidden">
                <div className="p-7 border-b border-[#D8D0C4] dark:border-[#352F29] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div>
                    <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
                      <h2 className="font-display text-lg font-bold text-[#171512] dark:text-[#F4EFE6]">
                        {selectedCycle.cycle_length}-Person Skill Swap
                      </h2>
                      {selectedCycle.is_mutually_beneficial && (
                        <span className="inline-flex items-center gap-1 text-xs font-medium text-[#2A6F5E] dark:text-[#5BA892]">
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          <span>Everyone gets what they need</span>
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-[#787066] dark:text-[#A69D90] mt-1">
                      Click any person in the diagram to view their full profile and past work.
                    </p>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    {selectedCycle.existing_exchange_id ? (
                      <button
                        type="button"
                        onClick={() => onNavigate('collaborations')}
                        className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#2A6F5E] hover:bg-[#2A6F5E] dark:bg-[#5BA892] dark:hover:bg-[#2BB5A2] text-white dark:text-[#13110F] text-xs font-semibold transition-colors whitespace-nowrap"
                      >
                        <span>View Active Swap</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </button>
                    ) : selectedCycle.includes_current_user ? (
                      <button
                        type="button"
                        disabled={proposing}
                        onClick={() => handleProposeExchange(selectedCycle)}
                        className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#C84B31] hover:bg-[#AE3D26] dark:bg-[#C84B31] dark:hover:bg-[#AE3D26] text-white text-xs font-semibold transition-colors disabled:opacity-60 whitespace-nowrap"
                      >
                        <Users className="w-3.5 h-3.5" />
                        <span>{proposing ? 'Sending invites...' : 'Start This Skill Swap'}</span>
                      </button>
                    ) : (
                      <span className="text-xs text-[#787066] dark:text-[#A69D90]">
                        Only members in this loop can start it
                      </span>
                    )}
                  </div>
                </div>

                {/* Interactive SVG Directed Cycle Graph */}
                <div className="bg-[#F5F2EC] dark:bg-[#13110F] p-4 sm:p-6">
                  <svg
                    viewBox={`0 0 ${svgW} ${svgH}`}
                    className="w-full h-auto max-h-[420px] block mx-auto"
                    role="img"
                    aria-label="Interactive circular exchange network diagram"
                  >
                    <defs>
                      <marker
                        id="cycle-arrow-active"
                        viewBox="0 0 10 10"
                        refX="8"
                        refY="5"
                        markerWidth="6.5"
                        markerHeight="6.5"
                        orient="auto-start-reverse"
                      >
                        <path d="M 0 1 L 10 5 L 0 9 z" fill={theme === 'dark' ? '#5BA892' : '#2A6F5E'} />
                      </marker>
                      <marker
                        id="cycle-arrow-indigo"
                        viewBox="0 0 10 10"
                        refX="8"
                        refY="5"
                        markerWidth="6.5"
                        markerHeight="6.5"
                        orient="auto-start-reverse"
                      >
                        <path d="M 0 1 L 10 5 L 0 9 z" fill={theme === 'dark' ? '#E06348' : '#C84B31'} />
                      </marker>
                    </defs>

                    {/* Subtle Guide Orbit */}
                    <circle
                      cx={cx}
                      cy={cy}
                      r={radius}
                      fill="none"
                      stroke={theme === 'dark' ? '#3D362F' : '#CBD5E1'}
                      strokeDasharray="4 5"
                      strokeWidth="1"
                    />

                    {/* Center Label */}
                    <text
                      x={cx}
                      y={cy - 6}
                      textAnchor="middle"
                      fill={theme === 'dark' ? '#A69D90' : '#64748B'}
                      fontSize="11"
                      fontFamily="Plus Jakarta Sans, sans-serif"
                    >
                      Balanced Value Loop
                    </text>
                    <text
                      x={cx}
                      y={cy + 14}
                      textAnchor="middle"
                      fill={theme === 'dark' ? '#5BA892' : '#2A6F5E'}
                      fontSize="14"
                      fontWeight="700"
                      fontFamily="JetBrains Mono, monospace"
                    >
                      {selectedCycle.cycle_length} Participants
                    </text>

                    {/* Curved Directional Edges with Skill Labels */}
                    {nodeCoords.map((fromNode, idx) => {
                      const toNode = nodeCoords[(idx + 1) % nodeCoords.length];
                      const edge = selectedCycle.edges[idx];

                      // Offset start/end away from node circles (r=30)
                      const dx = toNode.x - fromNode.x;
                      const dy = toNode.y - fromNode.y;
                      const dist = Math.hypot(dx, dy) || 1;
                      const ux = dx / dist;
                      const uy = dy / dist;

                      const startX = fromNode.x + ux * 36;
                      const startY = fromNode.y + uy * 36;
                      const endX = toNode.x - ux * 38;
                      const endY = toNode.y - uy * 38;

                      // Curve slightly outward from center
                      const midX = (startX + endX) / 2;
                      const midY = (startY + endY) / 2;
                      const outX = midX - cx;
                      const outY = midY - cy;
                      const outLen = Math.hypot(outX, outY) || 1;
                      const ctrlX = midX + (outX / outLen) * 34;
                      const ctrlY = midY + (outY / outLen) * 34;

                      // Label position along curve peak
                      const labelX = 0.25 * startX + 0.5 * ctrlX + 0.25 * endX;
                      const labelY = 0.25 * startY + 0.5 * ctrlY + 0.25 * endY;

                      const isHovered = hoveredEdgeIdx === idx;
                      const isExact = edge?.match_type === 'exact';
                      const exactCol = theme === 'dark' ? '#5BA892' : '#2A6F5E';
                      const semCol = theme === 'dark' ? '#E06348' : '#C84B31';

                      return (
                        <g
                          key={`edge-${fromNode.user_id}-${toNode.user_id}`}
                          onMouseEnter={() => setHoveredEdgeIdx(idx)}
                          onMouseLeave={() => setHoveredEdgeIdx(null)}
                        >
                          <path
                            d={`M ${startX} ${startY} Q ${ctrlX} ${ctrlY} ${endX} ${endY}`}
                            fill="none"
                            stroke={isExact ? exactCol : semCol}
                            strokeWidth={isHovered ? 3 : 2}
                            strokeOpacity={hoveredEdgeIdx === null || isHovered ? 0.92 : 0.35}
                            markerEnd={isExact ? 'url(#cycle-arrow-active)' : 'url(#cycle-arrow-indigo)'}
                          />
                          <g transform={`translate(${labelX}, ${labelY})`}>
                            <rect
                              x={-Math.min(72, Math.max(46, (edge?.skill_exchanged.length ?? 8) * 3.8))}
                              y={-11}
                              width={Math.min(144, Math.max(92, (edge?.skill_exchanged.length ?? 8) * 7.6))}
                              height={22}
                              rx={5}
                              fill={theme === 'dark' ? '#1C1916' : '#FFFFFF'}
                              stroke={isExact ? exactCol : semCol}
                              strokeOpacity={theme === 'dark' ? '0.55' : '0.45'}
                              strokeWidth="1"
                            />
                            <text
                              textAnchor="middle"
                              dy="3.5"
                              fill={theme === 'dark' ? '#F4EFE6' : '#0F172A'}
                              fontSize="10"
                              fontWeight="600"
                              fontFamily="DM Sans, sans-serif"
                            >
                              {(edge?.skill_exchanged ?? '').slice(0, 20)}
                            </text>
                          </g>
                        </g>
                      );
                    })}

                    {/* Clickable Participant Nodes */}
                    {nodeCoords.map((node) => {
                      const isMe = node.user_id === currentUserId;
                      const circleFill = isMe
                        ? theme === 'dark'
                          ? '#C84B31'
                          : '#C84B31'
                        : theme === 'dark'
                          ? '#231F1B'
                          : '#FFFFFF';
                      const circleStroke = isMe
                        ? theme === 'dark'
                          ? '#F4EFE6'
                          : '#4338CA'
                        : theme === 'dark'
                          ? '#5BA892'
                          : '#2A6F5E';
                      const initialsColor = isMe
                        ? '#FFFFFF'
                        : theme === 'dark'
                          ? '#F4EFE6'
                          : '#0F172A';
                      const nameColor = theme === 'dark' ? '#F4EFE6' : '#0F172A';
                      const subColor = theme === 'dark' ? '#A69D90' : '#64748B';

                      return (
                        <g
                          key={`node-${node.user_id}`}
                          transform={`translate(${node.x}, ${node.y})`}
                          onClick={() => onViewProfile(node.user_id)}
                          className="cursor-pointer group"
                        >
                          <circle
                            r="28"
                            fill={circleFill}
                            stroke={circleStroke}
                            strokeWidth={isMe ? 2.5 : 1.8}
                          />
                          <text
                            textAnchor="middle"
                            dy="4"
                            fill={initialsColor}
                            fontSize="12"
                            fontWeight="700"
                            fontFamily="Plus Jakarta Sans, sans-serif"
                          >
                            {node.full_name
                              .split(' ')
                              .map((s) => s[0])
                              .join('')
                              .slice(0, 2)}
                          </text>
                          <text
                            y="44"
                            textAnchor="middle"
                            fill={nameColor}
                            fontSize="12"
                            fontWeight="600"
                            fontFamily="Plus Jakarta Sans, sans-serif"
                          >
                            {node.full_name}
                          </text>
                          <text
                            y="58"
                            textAnchor="middle"
                            fill={subColor}
                            fontSize="10"
                          >
                            {node.category}{isMe ? ' (You)' : ''}
                          </text>
                        </g>
                      );
                    })}
                  </svg>
                </div>

                {/* Participant-by-Participant Benefit Breakdown */}
                <div className="p-7">
                  <h3 className="font-display text-sm font-semibold text-[#171512] dark:text-[#F4EFE6] mb-1">
                    Who Gives What in This Swap
                  </h3>
                  <p className="text-xs text-[#787066] dark:text-[#A69D90] mb-4">
                    Each person helps one member of the group and gets help from another.
                  </p>

                  <div className="divide-y divide-[#E4DDD2] dark:divide-[#352F29] border-t border-[#D8D0C4] dark:border-[#352F29]">
                    {selectedCycle.participants.map((p) => (
                      <div key={p.user_id} className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                        <div className="flex items-center gap-3 min-w-0">
                          <UserAvatar name={p.full_name} size="sm" />
                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5">
                              <span className="font-display text-sm font-semibold text-[#171512] dark:text-[#F4EFE6]">
                                {p.full_name}
                              </span>
                              {p.is_verified && <ShieldCheck className="w-3.5 h-3.5 text-[#5BA892]" />}
                              {p.is_demo && (
                                <span className="text-[11px] text-amber-600 dark:text-amber-400">· Sample</span>
                              )}
                            </div>
                            <p className="text-xs text-[#5F594F] dark:text-[#A69D90] mt-0.5">
                              Provides <strong className="text-[#171512] dark:text-[#F4EFE6]">{p.gives_skill}</strong> to{' '}
                              {p.gives_to_name} · Receives{' '}
                              <strong className="text-[#2A6F5E] dark:text-[#5BA892]">{p.receives_skill}</strong> from{' '}
                              {p.receives_from_name}
                            </p>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => onViewProfile(p.user_id)}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md border border-[#D8D0C4] dark:border-[#3D362F] text-xs font-medium text-[#3F3A33] dark:text-[#F4EFE6] hover:border-[#C84B31] self-start sm:self-center whitespace-nowrap shrink-0"
                        >
                          <Eye className="w-3.5 h-3.5" />
                          <span>Profile</span>
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              </section>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
