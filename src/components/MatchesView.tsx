import React, { useEffect, useState } from 'react';
import { Search, ShieldCheck, Sparkles, UserPlus, Eye, Loader2, MapPin } from 'lucide-react';
import { apiRequest } from '../api';
import { UserAvatar } from './NexoraBrand';
import type { MatchResult } from '../types';

interface MatchesViewProps {
  onViewProfile: (userId: number) => void;
  onRequestCollab: (target: { userId: number; name: string; offers: string[]; needs: string[] }) => void;
  onToast: (type: 'success' | 'error' | 'info', text: string) => void;
}

export function MatchesView({ onViewProfile, onRequestCollab, onToast }: MatchesViewProps) {
  const [matches, setMatches] = useState<MatchResult[]>([]);
  const [loading, setLoading] = useState(true);

  // Filters
  const [skillFilter, setSkillFilter] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('All');
  const [experienceFilter, setExperienceFilter] = useState('All');
  const [locationFilter, setLocationFilter] = useState('');

  // Optional AI explanation enhancements per user_id
  const [aiExplanations, setAiExplanations] = useState<Record<number, { text: string; provider: string }>>({});
  const [explainingId, setExplainingId] = useState<number | null>(null);

  const fetchMatches = () => {
    setLoading(true);
    const params = new URLSearchParams();
    if (skillFilter.trim()) params.set('skill', skillFilter.trim());
    if (categoryFilter !== 'All') params.set('category', categoryFilter);
    if (experienceFilter !== 'All') params.set('experience', experienceFilter);
    if (locationFilter.trim()) params.set('location', locationFilter.trim());

    apiRequest<{ matches: MatchResult[] }>(`/api/matches?${params.toString()}`)
      .then((res) => setMatches(res.matches))
      .catch((err) => onToast('error', err instanceof Error ? err.message : 'Could not load matches.'))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    const timer = setTimeout(fetchMatches, 180);
    return () => clearTimeout(timer);
  }, [skillFilter, categoryFilter, experienceFilter, locationFilter]);

  const handleExplainWithAi = async (targetUserId: number) => {
    setExplainingId(targetUserId);
    try {
      const res = await apiRequest<{ explanation: string; provider: string }>('/api/ai/explain-match', {
        method: 'POST',
        body: { target_user_id: targetUserId },
      });
      setAiExplanations((prev) => ({
        ...prev,
        [targetUserId]: { text: res.explanation, provider: res.provider },
      }));
    } catch (err) {
      onToast('error', err instanceof Error ? err.message : 'AI explanation failed.');
    } finally {
      setExplainingId(null);
    }
  };

  return (
    <div className="space-y-8">
      <div className="pb-7 border-b border-[#D8D0C4] dark:border-[#352F29]">
        <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#171512] dark:text-[#F4EFE6]">
          Matches
        </h1>
        <p className="text-sm text-[#5F594F] dark:text-[#A69D90] mt-1.5 max-w-2xl leading-relaxed">
          People whose skills line up with what you need and who could use what you offer.
        </p>
      </div>

      {/* Filter Toolbar */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
        <div className="relative">
          <Search className="w-4 h-4 text-[#8E8579] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={skillFilter}
            onChange={(e) => setSkillFilter(e.target.value)}
            placeholder="Filter by skill (e.g. SQL, Video)"
            className="w-full pl-9 pr-3 py-2 text-sm rounded-lg bg-[#FFFDF9] dark:bg-[#1C1916] border border-[#D8D0C4] dark:border-[#3D362F] text-[#171512] dark:text-[#F4EFE6] focus:outline-none focus:border-[#C84B31]"
          />
        </div>
        <select
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value)}
          className="px-3 py-2 text-sm rounded-lg bg-[#FFFDF9] dark:bg-[#1C1916] border border-[#D8D0C4] dark:border-[#3D362F] text-[#171512] dark:text-[#F4EFE6]"
        >
          <option value="All">All Categories</option>
          <option value="Student">Student</option>
          <option value="Developer">Developer</option>
          <option value="Designer">Designer</option>
          <option value="Creator">Creator</option>
          <option value="Freelancer">Freelancer</option>
          <option value="Entrepreneur">Entrepreneur</option>
          <option value="Business">Business</option>
        </select>
        <select
          value={experienceFilter}
          onChange={(e) => setExperienceFilter(e.target.value)}
          className="px-3 py-2 text-sm rounded-lg bg-[#FFFDF9] dark:bg-[#1C1916] border border-[#D8D0C4] dark:border-[#3D362F] text-[#171512] dark:text-[#F4EFE6]"
        >
          <option value="All">All Experience Levels</option>
          <option value="Beginner">Beginner</option>
          <option value="Intermediate">Intermediate</option>
          <option value="Advanced">Advanced</option>
          <option value="Expert">Expert</option>
        </select>
        <input
          type="text"
          value={locationFilter}
          onChange={(e) => setLocationFilter(e.target.value)}
          placeholder="Filter by location"
          className="px-3 py-2 text-sm rounded-lg bg-[#FFFDF9] dark:bg-[#1C1916] border border-[#D8D0C4] dark:border-[#3D362F] text-[#171512] dark:text-[#F4EFE6] focus:outline-none focus:border-[#C84B31]"
        />
      </div>

      {/* Match Results */}
      {loading ? (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-64 rounded-sm bg-[#FFFDF9] dark:bg-[#1C1916] border border-[#D8D0C4] dark:border-[#3D362F] animate-pulse" />
          ))}
        </div>
      ) : matches.length === 0 ? (
        <div className="rounded-sm bg-[#FFFDF9] dark:bg-[#1C1916] border border-[#D8D0C4] dark:border-[#3D362F] p-12 text-center">
          <p className="font-display text-base font-semibold text-[#171512] dark:text-[#F4EFE6]">
            No matching profiles fit your current filters
          </p>
          <p className="text-sm text-[#787066] dark:text-[#A69D90] mt-1">
            Try clearing a filter or broadening your skill query.
          </p>
          <button
            type="button"
            onClick={() => {
              setSkillFilter('');
              setCategoryFilter('All');
              setExperienceFilter('All');
              setLocationFilter('');
            }}
            className="mt-4 px-4 py-2 text-xs font-medium rounded-lg bg-[#C84B31] text-white"
          >
            Reset Filters
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {matches.map((m) => {
            const aiNote = aiExplanations[m.user_id];
            return (
              <article
                key={m.user_id}
                className="rounded-sm bg-[#FFFDF9] dark:bg-[#1C1916] border border-[#D8D0C4] dark:border-[#3D362F] p-7 flex flex-col justify-between gap-6"
              >
                <div className="space-y-5">
                  {/* Top Row */}
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex items-start gap-3.5 min-w-0">
                      <UserAvatar name={m.full_name} size="lg" />
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                          <h2 className="font-display text-base font-semibold text-[#171512] dark:text-[#F4EFE6]">
                            {m.full_name}
                          </h2>
                          {m.is_verified && (
                            <span className="inline-flex items-center gap-1 text-xs text-[#2A6F5E] dark:text-[#5BA892]">
                              <ShieldCheck className="w-3.5 h-3.5" />
                              <span>Verified</span>
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-[#5F594F] dark:text-[#A69D90] mt-0.5">{m.headline}</p>
                        <div className="flex flex-wrap items-center gap-x-2 text-[11px] text-[#787066] dark:text-[#A69D90] mt-1.5">
                          <span>{m.category}</span>
                          <span>·</span>
                          <span>{m.experience_level}</span>
                          {m.location && (
                            <>
                              <span>·</span>
                              <span className="inline-flex items-center gap-0.5">
                                <MapPin className="w-3 h-3" />
                                {m.location}
                              </span>
                            </>
                          )}
                          {m.is_demo && (
                            <>
                              <span>·</span>
                              <span className="text-amber-600 dark:text-amber-400">Sample Profile</span>
                            </>
                          )}
                        </div>
                      </div>
                    </div>

                    <div className="text-right shrink-0">
                      <div className="font-mono tabular-nums text-2xl font-bold text-[#C84B31] dark:text-[#5BA892]">
                        {m.match_score}%
                      </div>
                      <p className="text-[11px] text-[#787066] dark:text-[#A69D90]">match</p>
                    </div>
                  </div>

                  {/* Contribution vs Receipt Matrix */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 py-4 border-y border-[#D8D0C4] dark:border-[#352F29] text-xs">
                    <div>
                      <p className="font-medium text-[#787066] dark:text-[#A69D90] mb-1">
                        How they can help you
                      </p>
                      <p className="text-[#171512] dark:text-[#F4EFE6] font-medium leading-relaxed">
                        {m.what_they_contribute.length > 0
                          ? m.what_they_contribute.join(' · ')
                          : m.skills_offered.slice(0, 3).join(' · ')}
                      </p>
                    </div>
                    <div>
                      <p className="font-medium text-[#787066] dark:text-[#A69D90] mb-1">
                        How you can help them
                      </p>
                      <p className="text-[#171512] dark:text-[#F4EFE6] font-medium leading-relaxed">
                        {m.what_they_receive.length > 0
                          ? m.what_they_receive.join(' · ')
                          : `Looking for: ${m.requirements.slice(0, 2).join(' · ') || 'Project partner'}`}
                      </p>
                    </div>
                  </div>

                  {/* Match Breakdown */}
                  <div className="grid grid-cols-4 gap-3 text-[11px]">
                    <div>
                      <span className="text-[#787066] dark:text-[#A69D90] block">Skill Match</span>
                      <span className="font-mono tabular-nums font-semibold text-[#26221E] dark:text-[#F4EFE6]">
                        {m.breakdown.need_fulfillment}%
                      </span>
                    </div>
                    <div>
                      <span className="text-[#787066] dark:text-[#A69D90] block">Two-Way Fit</span>
                      <span className="font-mono tabular-nums font-semibold text-[#26221E] dark:text-[#F4EFE6]">
                        {m.breakdown.mutual_reciprocity}%
                      </span>
                    </div>
                    <div>
                      <span className="text-[#787066] dark:text-[#A69D90] block">Shared Field</span>
                      <span className="font-mono tabular-nums font-semibold text-[#26221E] dark:text-[#F4EFE6]">
                        {m.breakdown.semantic_alignment}%
                      </span>
                    </div>
                    <div>
                      <span className="text-[#787066] dark:text-[#A69D90] block">Work Style</span>
                      <span className="font-mono tabular-nums font-semibold text-[#26221E] dark:text-[#F4EFE6]">
                        {m.breakdown.profile_compatibility}%
                      </span>
                    </div>
                  </div>

                  {/* Match Note */}
                  <div className="text-xs leading-relaxed text-[#5F594F] dark:text-[#A69D90]">
                    <p className="font-medium text-[#26221E] dark:text-[#F4EFE6] mb-1">
                      Why {m.full_name.split(' ')[0]} fits well
                    </p>
                    <p>{aiNote ? aiNote.text : m.rationale}</p>
                    {aiNote && (
                      <p className="text-[11px] text-[#2A6F5E] dark:text-[#5BA892] mt-1.5">
                        Updated quick summary
                      </p>
                    )}
                  </div>
                </div>

                {/* Actions */}
                <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-[#D8D0C4] dark:border-[#352F29]">
                  <button
                    type="button"
                    disabled={explainingId === m.user_id}
                    onClick={() => handleExplainWithAi(m.user_id)}
                    className="inline-flex items-center gap-1.5 text-xs font-medium text-[#C84B31] dark:text-[#E06348] hover:underline disabled:opacity-50 whitespace-nowrap"
                  >
                    {explainingId === m.user_id ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <Sparkles className="w-3.5 h-3.5" />
                    )}
                    <span>{aiNote ? 'Refresh summary' : 'Quick summary'}</span>
                  </button>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => onViewProfile(m.user_id)}
                      className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-[#D8D0C4] dark:border-[#3D362F] text-xs font-medium text-[#3F3A33] dark:text-[#F4EFE6] hover:border-[#C84B31] transition-colors whitespace-nowrap"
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
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#C84B31] hover:bg-[#AE3D26] text-white text-xs font-medium transition-colors whitespace-nowrap"
                    >
                      <UserPlus className="w-3.5 h-3.5" />
                      <span>Send Request</span>
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
