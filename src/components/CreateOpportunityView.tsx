import React, { useEffect, useState } from 'react';
import {
  Sparkles,
  Loader2,
  Send,
  Trash2,
  CheckCircle2,
  AlertTriangle,
  Plus,
  X,
  Star,
  ShieldCheck,
  UserPlus,
  MessageSquare,
  Eye,
  Filter,
  ArrowRight,
  MapPin,
} from 'lucide-react';
import { apiRequest } from '../api';
import { UserAvatar } from './NexoraBrand';
import type {
  ExtractedIntent,
  NavTab,
  OpportunityItem,
  ProjectGapAnalysisResult,
} from '../types';

interface CreateOpportunityViewProps {
  onPublished: () => void;
  onNavigate: (tab: NavTab) => void;
  onViewProfile: (userId: number) => void;
  onOpenMessage: (partnerId: number) => void;
  onRequestCollab: (target: {
    userId: number;
    name: string;
    offers: string[];
    needs: string[];
  }) => void;
  onToast: (type: 'success' | 'error' | 'info', text: string) => void;
}

const PROJECT_EXAMPLES = [
  {
    label: 'AI SaaS Web App + Launch Video',
    text: 'I want to build an AI-powered analytics web application with a Python backend, a PostgreSQL/SQL database, a responsive React frontend, polished UI/UX design, a 90-second launch trailer video, and a go-to-market SEO growth campaign.',
  },
  {
    label: 'Hardware Brand Storefront',
    text: 'I am launching a minimalist desk hardware brand and need a custom React TypeScript storefront, studio product photography and 3D renders, a brand identity kit, and an SQL catalog database for digital assets.',
  },
  {
    label: 'Creator Education Platform',
    text: 'I want to create an interactive Python learning portal with clean graphic design, edited video tutorials, backend SQL progress tracking, and growth marketing to attract students.',
  },
];

const EXAMPLE_INTENT_PROMPTS = [
  'I know Python and want to develop an AI application, but I need someone who understands SQL and another person who can design the interface.',
  'I can offer UI/UX design and Figma prototypes for SaaS founders, and I am looking for a video editor to help produce a 2-minute launch trailer.',
  'I specialize in React frontend development and TypeScript. I need commercial product photography or 3D renders for my minimalist hardware side project.',
];

export function CreateOpportunityView({
  onPublished,
  onNavigate,
  onViewProfile,
  onOpenMessage,
  onRequestCollab,
  onToast,
}: CreateOpportunityViewProps) {
  const [studioMode, setStudioMode] = useState<'gap-finder' | 'opportunity-builder'>('gap-finder');

  // === Mode 1: AI Project Skill-Gap & Best-Rated People Finder ===
  const [projectInfo, setProjectInfo] = useState('');
  const [analyzingGap, setAnalyzingGap] = useState(false);
  const [gapError, setGapError] = useState<string | null>(null);
  const [gapResult, setGapResult] = useState<ProjectGapAnalysisResult | null>(null);
  const [selectedMissingSkill, setSelectedMissingSkill] = useState<string>('ALL');

  // === Mode 2: Opportunity Intent Extraction & Publisher ===
  const [naturalPrompt, setNaturalPrompt] = useState('');
  const [analyzing, setAnalyzing] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);
  const [providerUsed, setProviderUsed] = useState<string | null>(null);

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [skillsOffered, setSkillsOffered] = useState<string[]>([]);
  const [skillsRequired, setSkillsRequired] = useState<string[]>([]);
  const [resourcesOffered, setResourcesOffered] = useState<string[]>([]);
  const [resourcesRequired, setResourcesRequired] = useState<string[]>([]);
  const [objectives, setObjectives] = useState('');
  const [category, setCategory] = useState('AI & Data');
  const [experienceReq, setExperienceReq] = useState('Intermediate');
  const [collabType, setCollabType] = useState('Skill Exchange');
  const [expectedOutcome, setExpectedOutcome] = useState('');

  const [newOfferSkill, setNewOfferSkill] = useState('');
  const [newNeedSkill, setNewNeedSkill] = useState('');
  const [newResOffer, setNewResOffer] = useState('');
  const [newResNeed, setNewResNeed] = useState('');

  const [showEditor, setShowEditor] = useState(false);
  const [publishing, setPublishing] = useState(false);
  const [myOpportunities, setMyOpportunities] = useState<OpportunityItem[]>([]);

  const loadMyOpportunities = () => {
    apiRequest<{ opportunities: OpportunityItem[] }>('/api/opportunities?mine=true')
      .then((res) => setMyOpportunities(res.opportunities))
      .catch(() => {});
  };

  useEffect(() => {
    loadMyOpportunities();
  }, []);

  const handleAnalyzeProjectGap = async () => {
    if (projectInfo.trim().length < 10) {
      setGapError('Please describe your project (at least 10 characters) so AI can determine required skills.');
      return;
    }
    setGapError(null);
    setAnalyzingGap(true);
    try {
      const res = await apiRequest<{ analysis: ProjectGapAnalysisResult }>('/api/ai/project-gap-match', {
        method: 'POST',
        body: { project_info: projectInfo.trim() },
      });
      setGapResult(res.analysis);
      setSelectedMissingSkill('ALL');
      onToast(
        'success',
        `Identified ${res.analysis.required_skills.length} required skills: ${res.analysis.covered_skills.length} in your portfolio and ${res.analysis.missing_skills.length} missing.`
      );
    } catch (err) {
      setGapError(err instanceof Error ? err.message : 'Unable to analyze project skill gaps.');
    } finally {
      setAnalyzingGap(false);
    }
  };

  const handleConvertGapToOpportunity = () => {
    if (!gapResult) return;
    setNaturalPrompt(projectInfo);
    setTitle(gapResult.project_title);
    setDescription(gapResult.project_summary || projectInfo);
    setSkillsOffered(gapResult.user_portfolio_skills.slice(0, 5));
    setSkillsRequired(gapResult.missing_skills.map((m) => m.missing_skill));
    setCategory(gapResult.suggested_category || 'Product & Startup');
    setObjectives(`Recruit collaborators for missing skills to build ${gapResult.project_title}.`);
    setExpectedOutcome(`Ship ${gapResult.project_title} with a balanced cross-functional team.`);
    setProviderUsed(gapResult.provider);
    setAiError(null);
    setShowEditor(true);
    setStudioMode('opportunity-builder');
    onToast('info', 'Pre-filled your Opportunity draft with your portfolio skills and filtered missing skills.');
  };

  const handleAnalyzeWithAi = async () => {
    if (naturalPrompt.trim().length < 10) {
      setAiError('Write at least one sentence describing what you can offer and what you need.');
      return;
    }
    setAiError(null);
    setAnalyzing(true);
    try {
      const res = await apiRequest<{ extracted: ExtractedIntent }>('/api/ai/extract-intent', {
        method: 'POST',
        body: { prompt: naturalPrompt.trim() },
      });
      const ex = res.extracted;
      setTitle(ex.title);
      setDescription(naturalPrompt.trim());
      setSkillsOffered(ex.skills_offered);
      setSkillsRequired(ex.skills_required);
      setResourcesOffered(ex.resources_offered);
      setResourcesRequired(ex.resources_required);
      setObjectives(ex.collaboration_objectives);
      setCategory(ex.category || 'General');
      setExperienceReq(ex.experience_requirement || 'Any');
      setCollabType(ex.preferred_collaboration_type || 'Skill Exchange');
      setExpectedOutcome(ex.expected_outcome);
      setProviderUsed(ex.provider ?? 'AI Intent Engine');
      setShowEditor(true);
      onToast('success', 'Intent extracted! Review or refine any details before publishing.');
    } catch (err) {
      const message = err instanceof Error ? err.message : 'AI extraction failed.';
      setAiError(`${message} You can still complete and publish the fields manually below.`);
      setDescription(naturalPrompt.trim());
      setShowEditor(true);
    } finally {
      setAnalyzing(false);
    }
  };

  const handlePublish = async (e: React.FormEvent) => {
    e.preventDefault();
    setPublishing(true);
    try {
      const res = await apiRequest<{
        opportunity_id: number;
        matches_found: number;
        cycles_unlocked: number;
      }>('/api/opportunities', {
        method: 'POST',
        body: {
          title,
          description: description || naturalPrompt,
          natural_prompt: naturalPrompt,
          skills_offered: skillsOffered,
          skills_required: skillsRequired,
          resources_offered: resourcesOffered,
          resources_required: resourcesRequired,
          collaboration_objectives: objectives,
          category,
          experience_requirement: experienceReq,
          preferred_collaboration_type: collabType,
          expected_outcome: expectedOutcome,
        },
      });
      onToast(
        'success',
        `Opportunity published! Found ${res.matches_found} matches and ${res.cycles_unlocked} circular exchanges involving you.`
      );
      setNaturalPrompt('');
      setTitle('');
      setDescription('');
      setSkillsOffered([]);
      setSkillsRequired([]);
      setResourcesOffered([]);
      setResourcesRequired([]);
      setObjectives('');
      setExpectedOutcome('');
      setProviderUsed(null);
      loadMyOpportunities();
      onPublished();
    } catch (err) {
      onToast('error', err instanceof Error ? err.message : 'Failed to publish opportunity.');
    } finally {
      setPublishing(false);
    }
  };

  const handleDeleteOpportunity = async (id: number) => {
    try {
      await apiRequest(`/api/opportunities/${id}`, { method: 'DELETE' });
      setMyOpportunities((prev) => prev.filter((o) => o.id !== id));
      onPublished();
      onToast('info', 'Opportunity deleted.');
    } catch (err) {
      onToast('error', err instanceof Error ? err.message : 'Failed to delete opportunity.');
    }
  };

  const addChip = (val: string, list: string[], setter: (v: string[]) => void, clear: () => void) => {
    const cleaned = val.trim();
    if (!cleaned) return;
    if (!list.some((item) => item.toLowerCase() === cleaned.toLowerCase())) setter([...list, cleaned]);
    clear();
  };

  const visibleMissingGroups =
    gapResult?.missing_skills.filter(
      (g) => selectedMissingSkill === 'ALL' || g.missing_skill === selectedMissingSkill
    ) ?? [];

  return (
    <div className="space-y-9">
      {/* Header + Mode Switcher */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-5 pb-7 border-b border-[#D8D0C4] dark:border-[#352F29]">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#171512] dark:text-[#F4EFE6]">
            {studioMode === 'gap-finder'
              ? 'Project Skill Finder'
              : 'Post a New Collaboration'}
          </h1>
          <p className="text-sm text-[#5F594F] dark:text-[#A69D90] mt-1.5 max-w-2xl leading-relaxed">
            {studioMode === 'gap-finder'
              ? 'Describe what you want to build. We list the skills needed, compare them with your portfolio, filter the missing ones, and show the best-rated people for each skill.'
              : 'Write what you can offer and what help you need, review the details, and post it so others can reach out.'}
          </p>
        </div>

        <div className="inline-flex items-center gap-1 p-1 rounded-lg bg-[#E2DBD0]/70 dark:bg-[#1C1916] border border-[#D8D0C4] dark:border-[#3D362F] self-start shrink-0">
          <button
            type="button"
            onClick={() => setStudioMode('gap-finder')}
            className={`px-4 py-2 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
              studioMode === 'gap-finder'
                ? 'bg-[#FFFDF9] dark:bg-[#231F1B] text-[#171512] dark:text-[#F4EFE6] shadow-sm'
                : 'text-[#5F594F] dark:text-[#A69D90]'
            }`}
          >
            Find Missing Skills
          </button>
          <button
            type="button"
            onClick={() => setStudioMode('opportunity-builder')}
            className={`px-4 py-2 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
              studioMode === 'opportunity-builder'
                ? 'bg-[#FFFDF9] dark:bg-[#231F1B] text-[#171512] dark:text-[#F4EFE6] shadow-sm'
                : 'text-[#5F594F] dark:text-[#A69D90]'
            }`}
          >
            Post & Manage ({myOpportunities.length})
          </button>
        </div>
      </div>

      {studioMode === 'gap-finder' ? (
        <div className="space-y-9">
          {/* Project Input Panel */}
          <section className="rounded-sm bg-[#FFFDF9] dark:bg-[#1C1916] border border-[#D8D0C4] dark:border-[#3D362F] p-7 sm:p-8">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-3.5">
              <label
                htmlFor="project-info-input"
                className="font-display text-sm font-semibold text-[#171512] dark:text-[#F4EFE6]"
              >
                What are you planning to build?
              </label>
              <span className="text-xs text-[#787066] dark:text-[#A69D90]">
                Automatically checked against your portfolio
              </span>
            </div>

            <textarea
              id="project-info-input"
              rows={4}
              value={projectInfo}
              onChange={(e) => setProjectInfo(e.target.value)}
              placeholder="Example: I want to build a web app with a Python backend, an SQL database, clean UI design, and a short launch video."
              className="w-full px-4 py-3.5 text-sm leading-relaxed rounded-lg bg-[#F5F2EC] dark:bg-[#13110F] border border-[#C9BFB0] dark:border-[#3D362F] text-[#171512] dark:text-[#F4EFE6] placeholder:text-[#8E8579] dark:placeholder:text-[#787066] focus:outline-none focus:border-[#C84B31] dark:focus:border-[#C84B31]"
            />

            <div className="mt-4 flex flex-wrap items-center gap-2 text-xs">
              <span className="text-[#787066] dark:text-[#A69D90]">Quick ideas:</span>
              {PROJECT_EXAMPLES.map((ex) => (
                <button
                  key={ex.label}
                  type="button"
                  onClick={() => setProjectInfo(ex.text)}
                  className="px-3 py-1.5 rounded-md border border-[#D8D0C4] dark:border-[#3D362F] bg-[#F5F2EC] dark:bg-[#231F1B] text-[#3F3A33] dark:text-[#A69D90] hover:text-[#171512] dark:hover:text-[#F4EFE6] hover:border-[#C84B31] transition-colors whitespace-nowrap"
                >
                  {ex.label}
                </button>
              ))}
            </div>

            {gapError && (
              <div className="mt-4 flex items-start gap-2.5 px-4 py-3 rounded-lg bg-rose-500/10 border border-rose-500/35 text-rose-700 dark:text-rose-300 text-xs">
                <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{gapError}</span>
              </div>
            )}

            <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
              <button
                type="button"
                disabled={analyzingGap}
                onClick={handleAnalyzeProjectGap}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#C84B31] hover:bg-[#AE3D26] dark:bg-[#C84B31] dark:hover:bg-[#AE3D26] text-white text-sm font-medium transition-colors disabled:opacity-60 whitespace-nowrap"
              >
                {analyzingGap ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
                <span>
                  {analyzingGap
                    ? 'Checking skills & finding top-rated people...'
                    : 'Find Missing Skills & Top People'}
                </span>
              </button>

              {gapResult && (
                <button
                  type="button"
                  onClick={handleConvertGapToOpportunity}
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg border border-[#D8D0C4] dark:border-[#3D362F] text-xs font-medium text-[#3F3A33] dark:text-[#F4EFE6] hover:border-[#2A6F5E] transition-colors whitespace-nowrap"
                >
                  <span>Post Missing Skills as a Request</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </section>

          {/* Gap Analysis Output */}
          {gapResult && (
            <div className="space-y-8">
              {/* Summary & Covered vs Missing Portfolio Audit */}
              <section className="rounded-sm bg-[#FFFDF9] dark:bg-[#1C1916] border border-[#D8D0C4] dark:border-[#3D362F] p-7 sm:p-8 space-y-7">
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 pb-6 border-b border-[#D8D0C4] dark:border-[#352F29]">
                  <div>
                    <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
                      <h2 className="font-display text-lg font-bold text-[#171512] dark:text-[#F4EFE6]">
                        {gapResult.project_title}
                      </h2>
                      <span className="text-xs text-[#787066] dark:text-[#A69D90]">
                        · {gapResult.suggested_category}
                      </span>
                    </div>
                    <p className="text-sm text-[#5F594F] dark:text-[#A69D90] mt-1.5 max-w-3xl leading-relaxed">
                      {gapResult.project_summary}
                    </p>
                  </div>

                  <div className="flex items-center gap-6 shrink-0 text-right">
                    <div>
                      <p className="font-mono tabular-nums text-xl font-bold text-[#2A6F5E] dark:text-[#5BA892]">
                        {gapResult.covered_skills.length}/{gapResult.required_skills.length}
                      </p>
                      <p className="text-[11px] text-[#787066] dark:text-[#A69D90]">already covered</p>
                    </div>
                    <div>
                      <p className="font-mono tabular-nums text-xl font-bold text-[#C84B31] dark:text-[#E06348]">
                        {gapResult.missing_skills.length}
                      </p>
                      <p className="text-[11px] text-[#787066] dark:text-[#A69D90]">skills needed</p>
                    </div>
                  </div>
                </div>

                {/* Two-Column Portfolio Coverage Breakdown */}
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                  {/* Already Covered in User's Portfolio */}
                  <div>
                    <h3 className="font-display text-sm font-semibold text-[#171512] dark:text-[#F4EFE6] mb-1">
                      Skills You Already Have ({gapResult.covered_skills.length})
                    </h3>
                    <p className="text-xs text-[#787066] dark:text-[#A69D90] mb-4">
                      Found in your saved portfolio, so you can handle these yourself.
                    </p>

                    {gapResult.covered_skills.length === 0 ? (
                      <p className="text-xs text-[#787066] dark:text-[#A69D90] py-3 border-t border-[#D8D0C4] dark:border-[#352F29]">
                        None of the required skills matched your current portfolio yet. Add skills in My Portfolio to track what you cover.
                      </p>
                    ) : (
                      <div className="divide-y divide-[#E4DDD2] dark:divide-[#352F29] border-t border-[#D8D0C4] dark:border-[#352F29]">
                        {gapResult.covered_skills.map((item) => (
                          <div key={item.skill} className="py-3 flex items-start gap-2.5">
                            <CheckCircle2 className="w-4 h-4 text-[#2A6F5E] dark:text-[#5BA892] shrink-0 mt-0.5" />
                            <div className="min-w-0">
                              <div className="flex flex-wrap items-center gap-x-2 text-sm">
                                <span className="font-semibold text-[#171512] dark:text-[#F4EFE6]">
                                  {item.skill}
                                </span>
                                <span className="text-xs text-[#2A6F5E] dark:text-[#5BA892]">
                                  · Matched via “{item.covered_by_portfolio_skill}”
                                </span>
                              </div>
                              <p className="text-xs text-[#787066] dark:text-[#A69D90] mt-0.5">
                                {item.reason}
                              </p>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Missing Skills Filtered Out */}
                  <div>
                    <h3 className="font-display text-sm font-semibold text-[#171512] dark:text-[#F4EFE6] mb-1">
                      Skills Missing from Your Portfolio ({gapResult.missing_skills.length})
                    </h3>
                    <p className="text-xs text-[#787066] dark:text-[#A69D90] mb-4">
                      Pick any skill below to view the highest-rated people who offer it.
                    </p>

                    {gapResult.missing_skills.length === 0 ? (
                      <p className="text-xs text-[#2A6F5E] dark:text-[#5BA892] py-3 border-t border-[#D8D0C4] dark:border-[#352F29]">
                        Your portfolio already covers every skill needed for this project!
                      </p>
                    ) : (
                      <div className="divide-y divide-[#E4DDD2] dark:divide-[#352F29] border-t border-[#D8D0C4] dark:border-[#352F29]">
                        {gapResult.missing_skills.map((item) => (
                          <div key={item.missing_skill} className="py-3.5 flex items-start justify-between gap-3">
                            <div className="min-w-0">
                              <div className="flex flex-wrap items-center gap-x-2 text-sm">
                                <span className="font-semibold text-[#171512] dark:text-[#F4EFE6]">
                                  {item.missing_skill}
                                </span>
                                <span className="text-xs text-[#787066] dark:text-[#A69D90]">
                                  · {item.priority} · {item.candidates.length}{' '}
                                  {item.candidates.length === 1 ? 'person' : 'people'} available
                                </span>
                              </div>
                              <p className="text-xs text-[#787066] dark:text-[#A69D90] mt-1 leading-relaxed">
                                {item.reason}
                              </p>
                            </div>
                            <button
                              type="button"
                              onClick={() => setSelectedMissingSkill(item.missing_skill)}
                              className="text-xs font-medium text-[#C84B31] dark:text-[#E06348] hover:underline whitespace-nowrap shrink-0 mt-0.5"
                            >
                              Show people
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              </section>

              {/* Best-Rated People for Each Missing Skill */}
              {gapResult.missing_skills.length > 0 && (
                <section className="space-y-6">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div>
                      <h2 className="font-display text-lg font-bold text-[#171512] dark:text-[#F4EFE6]">
                        Top-Rated People for Your Missing Skills
                      </h2>
                      <p className="text-xs text-[#787066] dark:text-[#A69D90] mt-1">
                        Sorted by highest review rating, verified portfolio work, and skill fit.
                      </p>
                    </div>

                    {/* Interactive Missing-Skill Filter Controls */}
                    <div className="flex flex-wrap items-center gap-1.5">
                      <Filter className="w-3.5 h-3.5 text-[#8E8579] mr-1" />
                      <button
                        type="button"
                        onClick={() => setSelectedMissingSkill('ALL')}
                        className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors whitespace-nowrap ${
                          selectedMissingSkill === 'ALL'
                            ? 'bg-[#C84B31] dark:bg-[#C84B31] text-white border-[#C84B31] dark:border-[#C84B31]'
                            : 'bg-[#FFFDF9] dark:bg-[#1C1916] border-[#D8D0C4] dark:border-[#3D362F] text-[#3F3A33] dark:text-[#A69D90]'
                        }`}
                      >
                        All Missing ({gapResult.missing_skills.length})
                      </button>
                      {gapResult.missing_skills.map((g) => (
                        <button
                          key={g.missing_skill}
                          type="button"
                          onClick={() => setSelectedMissingSkill(g.missing_skill)}
                          className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors whitespace-nowrap ${
                            selectedMissingSkill === g.missing_skill
                              ? 'bg-[#C84B31] dark:bg-[#C84B31] text-white border-[#C84B31] dark:border-[#C84B31]'
                              : 'bg-[#FFFDF9] dark:bg-[#1C1916] border-[#D8D0C4] dark:border-[#3D362F] text-[#3F3A33] dark:text-[#A69D90]'
                          }`}
                        >
                          {g.missing_skill} ({g.candidates.length})
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="space-y-6">
                    {visibleMissingGroups.map((group) => (
                      <div
                        key={group.missing_skill}
                        className="rounded-sm bg-[#FFFDF9] dark:bg-[#1C1916] border border-[#D8D0C4] dark:border-[#3D362F] p-6"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2 pb-4 border-b border-[#D8D0C4] dark:border-[#352F29]">
                          <div>
                            <h3 className="font-display text-base font-bold text-[#171512] dark:text-[#F4EFE6]">
                              Missing Skill: {group.missing_skill}
                            </h3>
                            <p className="text-xs text-[#787066] dark:text-[#A69D90] mt-0.5">
                              {group.priority} · {group.reason}
                            </p>
                          </div>
                          <span className="font-mono tabular-nums text-xs text-[#787066] dark:text-[#A69D90]">
                            {group.candidates.length}{' '}
                            {group.candidates.length === 1 ? 'top-rated match' : 'top-rated matches'}
                          </span>
                        </div>

                        {group.candidates.length === 0 ? (
                          <div className="py-6 text-xs text-[#787066] dark:text-[#A69D90] flex flex-wrap items-center justify-between gap-3">
                            <span>
                              No network members currently list “{group.missing_skill}”. Publish this as an open opportunity so new specialists can find you.
                            </span>
                            <button
                              type="button"
                              onClick={handleConvertGapToOpportunity}
                              className="text-[#C84B31] dark:text-[#E06348] font-medium hover:underline whitespace-nowrap"
                            >
                              Publish Opportunity
                            </button>
                          </div>
                        ) : (
                          <div className="divide-y divide-[#E4DDD2] dark:divide-[#352F29]">
                            {group.candidates.map((cand, idx) => (
                              <article
                                key={cand.user_id}
                                className="py-4 first:pt-4 last:pb-0 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
                              >
                                <div className="flex items-start gap-3.5 min-w-0 flex-1">
                                  <UserAvatar name={cand.full_name} size="md" />
                                  <div className="min-w-0 flex-1">
                                    <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                                      <span className="font-mono tabular-nums text-xs font-semibold text-[#C84B31] dark:text-[#E06348]">
                                        #{idx + 1}
                                      </span>
                                      <h4 className="font-display text-sm font-semibold text-[#171512] dark:text-[#F4EFE6]">
                                        {cand.full_name}
                                      </h4>
                                      {cand.is_verified && (
                                        <span className="inline-flex items-center gap-1 text-xs text-[#2A6F5E] dark:text-[#5BA892]">
                                          <ShieldCheck className="w-3.5 h-3.5" />
                                          <span>Verified</span>
                                        </span>
                                      )}
                                      <span className="text-xs text-[#787066] dark:text-[#A69D90]">
                                        · {cand.headline}
                                      </span>
                                      {cand.is_demo && (
                                        <span className="text-[11px] text-amber-600 dark:text-amber-400">
                                          · Sample Profile
                                        </span>
                                      )}
                                    </div>

                                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 mt-1.5 text-xs text-[#5F594F] dark:text-[#A69D90]">
                                      <span className="inline-flex items-center gap-1 font-mono tabular-nums font-semibold text-amber-600 dark:text-amber-400">
                                        <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                                        {cand.average_rating !== null
                                          ? `${cand.average_rating.toFixed(1)} (${cand.review_count} ${
                                              cand.review_count === 1 ? 'review' : 'reviews'
                                            })`
                                          : 'New collaborator'}
                                      </span>
                                      <span>·</span>
                                      <span>
                                        Offers <strong className="text-[#171512] dark:text-[#F4EFE6]">{cand.matched_skill}</strong> ({cand.proficiency}, {cand.years_experience}y)
                                      </span>
                                      <span>·</span>
                                      <span className="font-mono tabular-nums text-[#2A6F5E] dark:text-[#5BA892]">
                                        {cand.skill_strength}% skill match
                                      </span>
                                      {cand.location && (
                                        <>
                                          <span>·</span>
                                          <span className="inline-flex items-center gap-0.5">
                                            <MapPin className="w-3 h-3" />
                                            {cand.location}
                                          </span>
                                        </>
                                      )}
                                    </div>

                                    {cand.latest_review_snippet && (
                                      <p className="text-xs italic text-[#787066] dark:text-[#A69D90] mt-1.5 line-clamp-1">
                                        “{cand.latest_review_snippet}”
                                      </p>
                                    )}
                                  </div>
                                </div>

                                <div className="flex flex-wrap items-center gap-2 shrink-0">
                                  <button
                                    type="button"
                                    onClick={() => onViewProfile(cand.user_id)}
                                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#D8D0C4] dark:border-[#3D362F] text-xs font-medium text-[#3F3A33] dark:text-[#F4EFE6] hover:border-[#C84B31] whitespace-nowrap"
                                  >
                                    <Eye className="w-3.5 h-3.5" />
                                    <span>Profile</span>
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => onOpenMessage(cand.user_id)}
                                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#D8D0C4] dark:border-[#3D362F] text-xs font-medium text-[#3F3A33] dark:text-[#F4EFE6] hover:border-[#2A6F5E] whitespace-nowrap"
                                  >
                                    <MessageSquare className="w-3.5 h-3.5" />
                                    <span>Message</span>
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() =>
                                      onRequestCollab({
                                        userId: cand.user_id,
                                        name: cand.full_name,
                                        offers: [cand.matched_skill, ...cand.offers],
                                        needs: cand.needs,
                                      })
                                    }
                                    className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-[#C84B31] hover:bg-[#AE3D26] dark:bg-[#C84B31] dark:hover:bg-[#AE3D26] text-white text-xs font-medium whitespace-nowrap"
                                  >
                                    <UserPlus className="w-3.5 h-3.5" />
                                    <span>Invite</span>
                                  </button>
                                </div>
                              </article>
                            ))}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                </section>
              )}
            </div>
          )}
        </div>
      ) : (
        /* Mode 2: Conversational Opportunity Builder & Published List */
        <div className="space-y-9">
          <section className="rounded-sm bg-[#FFFDF9] dark:bg-[#1C1916] border border-[#D8D0C4] dark:border-[#3D362F] p-7 sm:p-8">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-3.5">
              <label htmlFor="nl-intent" className="font-display text-sm font-semibold text-[#171512] dark:text-[#F4EFE6]">
                Write what you offer and what you need
              </label>
              <span className="text-xs text-[#787066] dark:text-[#A69D90]">
                Auto-fills the form fields below
              </span>
            </div>

            <textarea
              id="nl-intent"
              rows={4}
              value={naturalPrompt}
              onChange={(e) => setNaturalPrompt(e.target.value)}
              placeholder='Example: "I know Python and want to build a web app, and I am looking for someone who knows SQL and someone who can help with UI design."'
              className="w-full px-4 py-3.5 text-sm leading-relaxed rounded-lg bg-[#F5F2EC] dark:bg-[#13110F] border border-[#C9BFB0] dark:border-[#3D362F] text-[#171512] dark:text-[#F4EFE6] placeholder:text-[#8E8579] dark:placeholder:text-[#787066] focus:outline-none focus:border-[#C84B31]"
            />

            <div className="mt-4 flex flex-wrap items-center gap-2 text-xs">
              <span className="text-[#787066] dark:text-[#A69D90]">Quick examples:</span>
              {EXAMPLE_INTENT_PROMPTS.map((ex, i) => (
                <button
                  key={i}
                  type="button"
                  onClick={() => setNaturalPrompt(ex)}
                  className="px-3 py-1.5 rounded-md border border-[#D8D0C4] dark:border-[#3D362F] bg-[#F5F2EC] dark:bg-[#231F1B] text-[#3F3A33] dark:text-[#A69D90] hover:text-[#171512] dark:hover:text-[#F4EFE6] hover:border-[#C84B31] transition-colors whitespace-nowrap"
                >
                  {i === 0 ? 'Python + SQL + UI/UX' : i === 1 ? 'Figma UI ↔ Video Editing' : 'React ↔ Product Photo'}
                </button>
              ))}
            </div>

            {aiError && (
              <div className="mt-4 flex items-start gap-2.5 px-4 py-3 rounded-lg bg-amber-500/10 border border-amber-500/35 text-amber-800 dark:text-amber-300 text-xs">
                <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{aiError}</span>
              </div>
            )}

            <div className="mt-6 flex flex-wrap items-center gap-3">
              <button
                type="button"
                disabled={analyzing}
                onClick={handleAnalyzeWithAi}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#C84B31] hover:bg-[#AE3D26] dark:bg-[#C84B31] dark:hover:bg-[#AE3D26] text-white text-sm font-medium transition-colors disabled:opacity-60 whitespace-nowrap"
              >
                {analyzing ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
                <span>{analyzing ? 'Drafting details...' : 'Fill Details Automatically'}</span>
              </button>

              <button
                type="button"
                onClick={() => setShowEditor((v) => !v)}
                className="px-4 py-2.5 rounded-lg border border-[#D8D0C4] dark:border-[#3D362F] text-xs font-medium text-[#3F3A33] dark:text-[#F4EFE6] hover:border-[#C84B31] transition-colors whitespace-nowrap"
              >
                {showEditor ? 'Hide Form' : 'Fill Manually'}
              </button>

              {providerUsed && (
                <span className="inline-flex items-center gap-1.5 text-xs text-[#2A6F5E] dark:text-[#5BA892] ml-auto">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>Details drafted — review below</span>
                </span>
              )}
            </div>
          </section>

          {showEditor && (
            <form
              onSubmit={handlePublish}
              className="rounded-sm bg-[#FFFDF9] dark:bg-[#1C1916] border border-[#D8D0C4] dark:border-[#3D362F] p-7 sm:p-8 space-y-6"
            >
              <div className="border-b border-[#D8D0C4] dark:border-[#352F29] pb-4">
                <h2 className="font-display text-base font-semibold text-[#171512] dark:text-[#F4EFE6]">
                  Review Your Post Details
                </h2>
                <p className="text-xs text-[#787066] dark:text-[#A69D90] mt-1 leading-relaxed">
                  Double-check the skills and timeline below before sharing with the community.
                </p>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
                <div className="lg:col-span-2">
                  <label className="block text-xs font-medium text-[#3F3A33] dark:text-[#A69D90] mb-1.5">
                    Opportunity Title
                  </label>
                  <input
                    type="text"
                    required
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="e.g., Building an AI App — Offering Python, Seeking SQL & UI/UX"
                    className="w-full px-3.5 py-2.5 text-sm rounded-lg bg-[#F5F2EC] dark:bg-[#13110F] border border-[#C9BFB0] dark:border-[#3D362F] text-[#171512] dark:text-[#F4EFE6]"
                  />
                </div>

                <div className="lg:col-span-2">
                  <label className="block text-xs font-medium text-[#3F3A33] dark:text-[#A69D90] mb-1.5">
                    Detailed Description
                  </label>
                  <textarea
                    rows={3}
                    required
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    className="w-full px-3.5 py-2.5 text-sm rounded-lg bg-[#F5F2EC] dark:bg-[#13110F] border border-[#C9BFB0] dark:border-[#3D362F] text-[#171512] dark:text-[#F4EFE6]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-[#3F3A33] dark:text-[#A69D90] mb-1.5">
                    Skills You Offer
                  </label>
                  <div className="flex gap-2 mb-2">
                    <input
                      type="text"
                      value={newOfferSkill}
                      onChange={(e) => setNewOfferSkill(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          addChip(newOfferSkill, skillsOffered, setSkillsOffered, () => setNewOfferSkill(''));
                        }
                      }}
                      placeholder="Add offered skill"
                      className="flex-1 px-3 py-2 text-xs rounded-lg bg-[#F5F2EC] dark:bg-[#13110F] border border-[#C9BFB0] dark:border-[#3D362F] text-[#171512] dark:text-[#F4EFE6]"
                    />
                    <button
                      type="button"
                      onClick={() => addChip(newOfferSkill, skillsOffered, setSkillsOffered, () => setNewOfferSkill(''))}
                      className="px-3 py-2 rounded-lg border border-[#D8D0C4] dark:border-[#3D362F] text-[#3F3A33] dark:text-[#F4EFE6] hover:border-[#C84B31] text-xs"
                      aria-label="Add offered skill"
                    >
                      <Plus className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {skillsOffered.map((s) => (
                      <button
                        key={s}
                        type="button"
                        onClick={() => setSkillsOffered(skillsOffered.filter((x) => x !== s))}
                        className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-[#5BA892]/15 text-[#2A6F5E] dark:text-[#5BA892] text-xs font-medium hover:bg-rose-500/15 hover:text-rose-500"
                      >
                        <span>{s}</span>
                        <X className="w-3 h-3" />
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-medium text-[#3F3A33] dark:text-[#A69D90] mb-1.5">
                    Skills You Require
                  </label>
                  <div className="flex gap-2 mb-2">
                    <input
                      type="text"
                      value={newNeedSkill}
                      onChange={(e) => setNewNeedSkill(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          addChip(newNeedSkill, skillsRequired, setSkillsRequired, () => setNewNeedSkill(''));
                        }
                      }}
                      placeholder="Add required skill"
                      className="flex-1 px-3 py-2 text-xs rounded-lg bg-[#F5F2EC] dark:bg-[#13110F] border border-[#C9BFB0] dark:border-[#3D362F] text-[#171512] dark:text-[#F4EFE6]"
                    />
                    <button
                      type="button"
                      onClick={() => addChip(newNeedSkill, skillsRequired, setSkillsRequired, () => setNewNeedSkill(''))}
                      className="px-3 py-2 rounded-lg border border-[#D8D0C4] dark:border-[#3D362F] text-[#3F3A33] dark:text-[#F4EFE6] hover:border-[#C84B31] text-xs"
                      aria-label="Add required skill"
                    >
                      <Plus className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {skillsRequired.map((s) => (
                      <button
                        key={s}
                        type="button"
                        onClick={() => setSkillsRequired(skillsRequired.filter((x) => x !== s))}
                        className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-[#C84B31]/15 text-[#C84B31] dark:text-[#E06348] text-xs font-medium hover:bg-rose-500/15 hover:text-rose-500"
                      >
                        <span>{s}</span>
                        <X className="w-3 h-3" />
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-medium text-[#3F3A33] dark:text-[#A69D90] mb-1.5">
                    Resources Provided
                  </label>
                  <div className="flex gap-2 mb-2">
                    <input
                      type="text"
                      value={newResOffer}
                      onChange={(e) => setNewResOffer(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          addChip(newResOffer, resourcesOffered, setResourcesOffered, () => setNewResOffer(''));
                        }
                      }}
                      placeholder="e.g., Codebase, dataset, mentoring hours"
                      className="flex-1 px-3 py-2 text-xs rounded-lg bg-[#F5F2EC] dark:bg-[#13110F] border border-[#C9BFB0] dark:border-[#3D362F] text-[#171512] dark:text-[#F4EFE6]"
                    />
                    <button
                      type="button"
                      onClick={() => addChip(newResOffer, resourcesOffered, setResourcesOffered, () => setNewResOffer(''))}
                      className="px-3 py-2 rounded-lg border border-[#D8D0C4] dark:border-[#3D362F] text-[#3F3A33] dark:text-[#F4EFE6] hover:border-[#C84B31] text-xs"
                      aria-label="Add provided resource"
                    >
                      <Plus className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {resourcesOffered.map((r) => (
                      <button
                        key={r}
                        type="button"
                        onClick={() => setResourcesOffered(resourcesOffered.filter((x) => x !== r))}
                        className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border border-[#D8D0C4] dark:border-[#3D362F] text-xs text-[#3F3A33] dark:text-[#A69D90]"
                      >
                        <span>{r}</span>
                        <X className="w-3 h-3" />
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-medium text-[#3F3A33] dark:text-[#A69D90] mb-1.5">
                    Resources Needed
                  </label>
                  <div className="flex gap-2 mb-2">
                    <input
                      type="text"
                      value={newResNeed}
                      onChange={(e) => setNewResNeed(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          addChip(newResNeed, resourcesRequired, setResourcesRequired, () => setNewResNeed(''));
                        }
                      }}
                      placeholder="e.g., Figma files, edited video, schema review"
                      className="flex-1 px-3 py-2 text-xs rounded-lg bg-[#F5F2EC] dark:bg-[#13110F] border border-[#C9BFB0] dark:border-[#3D362F] text-[#171512] dark:text-[#F4EFE6]"
                    />
                    <button
                      type="button"
                      onClick={() => addChip(newResNeed, resourcesRequired, setResourcesRequired, () => setNewResNeed(''))}
                      className="px-3 py-2 rounded-lg border border-[#D8D0C4] dark:border-[#3D362F] text-[#3F3A33] dark:text-[#F4EFE6] hover:border-[#C84B31] text-xs"
                      aria-label="Add needed resource"
                    >
                      <Plus className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {resourcesRequired.map((r) => (
                      <button
                        key={r}
                        type="button"
                        onClick={() => setResourcesRequired(resourcesRequired.filter((x) => x !== r))}
                        className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border border-[#D8D0C4] dark:border-[#3D362F] text-xs text-[#3F3A33] dark:text-[#A69D90]"
                      >
                        <span>{r}</span>
                        <X className="w-3 h-3" />
                      </button>
                    ))}
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 lg:col-span-2">
                  <div>
                    <label className="block text-xs font-medium text-[#3F3A33] dark:text-[#A69D90] mb-1.5">
                      Opportunity Category
                    </label>
                    <select
                      value={category}
                      onChange={(e) => setCategory(e.target.value)}
                      className="w-full px-3 py-2 text-sm rounded-lg bg-[#F5F2EC] dark:bg-[#13110F] border border-[#C9BFB0] dark:border-[#3D362F] text-[#171512] dark:text-[#F4EFE6]"
                    >
                      <option value="AI & Data">AI & Data</option>
                      <option value="Engineering">Engineering</option>
                      <option value="Design & Media">Design & Media</option>
                      <option value="Marketing & Growth">Marketing & Growth</option>
                      <option value="Web & Visuals">Web & Visuals</option>
                      <option value="Education & Code">Education & Code</option>
                      <option value="Product & Startup">Product & Startup</option>
                      <option value="General">General</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#3F3A33] dark:text-[#A69D90] mb-1.5">
                      Experience Requirement
                    </label>
                    <select
                      value={experienceReq}
                      onChange={(e) => setExperienceReq(e.target.value)}
                      className="w-full px-3 py-2 text-sm rounded-lg bg-[#F5F2EC] dark:bg-[#13110F] border border-[#C9BFB0] dark:border-[#3D362F] text-[#171512] dark:text-[#F4EFE6]"
                    >
                      <option value="Any">Any</option>
                      <option value="Beginner">Beginner</option>
                      <option value="Intermediate">Intermediate</option>
                      <option value="Advanced">Advanced</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#3F3A33] dark:text-[#A69D90] mb-1.5">
                      Preferred Collaboration Type
                    </label>
                    <select
                      value={collabType}
                      onChange={(e) => setCollabType(e.target.value)}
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
                  <label className="block text-xs font-medium text-[#3F3A33] dark:text-[#A69D90] mb-1.5">
                    Collaboration Objectives
                  </label>
                  <input
                    type="text"
                    value={objectives}
                    onChange={(e) => setObjectives(e.target.value)}
                    placeholder="Primary milestone you want to hit together"
                    className="w-full px-3.5 py-2.5 text-sm rounded-lg bg-[#F5F2EC] dark:bg-[#13110F] border border-[#C9BFB0] dark:border-[#3D362F] text-[#171512] dark:text-[#F4EFE6]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-[#3F3A33] dark:text-[#A69D90] mb-1.5">
                    Expected Outcome
                  </label>
                  <input
                    type="text"
                    value={expectedOutcome}
                    onChange={(e) => setExpectedOutcome(e.target.value)}
                    placeholder="Concrete deliverable both parties walk away with"
                    className="w-full px-3.5 py-2.5 text-sm rounded-lg bg-[#F5F2EC] dark:bg-[#13110F] border border-[#C9BFB0] dark:border-[#3D362F] text-[#171512] dark:text-[#F4EFE6]"
                  />
                </div>
              </div>

              <div className="flex items-center justify-end gap-3 pt-4 border-t border-[#D8D0C4] dark:border-[#352F29]">
                <button
                  type="submit"
                  disabled={publishing}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#2A6F5E] hover:bg-[#2A6F5E] dark:bg-[#5BA892] dark:hover:bg-[#2BB5A2] text-white dark:text-[#13110F] text-sm font-semibold transition-colors disabled:opacity-60 whitespace-nowrap"
                >
                  <Send className="w-4 h-4" />
                  <span>{publishing ? 'Publishing...' : 'Publish Opportunity'}</span>
                </button>
              </div>
            </form>
          )}

          {/* Published Posts */}
          <section className="rounded-sm bg-[#FFFDF9] dark:bg-[#1C1916] border border-[#D8D0C4] dark:border-[#3D362F] p-7">
            <div className="flex items-center justify-between mb-5">
              <div>
                <h2 className="font-display text-base font-semibold text-[#171512] dark:text-[#F4EFE6]">
                  Your Active Posts
                </h2>
                <p className="text-xs text-[#787066] dark:text-[#A69D90] mt-1">
                  Posts you publish here appear in Matches and Group Skill Exchanges.
                </p>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('matches')}
                className="text-xs font-medium text-[#C84B31] dark:text-[#E06348] hover:underline whitespace-nowrap"
              >
                View matches
              </button>
            </div>

            {myOpportunities.length === 0 ? (
              <p className="text-sm text-[#787066] dark:text-[#A69D90] py-6 border-t border-[#D8D0C4] dark:border-[#352F29]">
                You haven’t published any opportunities yet.
              </p>
            ) : (
              <div className="divide-y divide-[#E4DDD2] dark:divide-[#352F29] border-t border-[#D8D0C4] dark:border-[#352F29]">
                {myOpportunities.map((opp) => (
                  <article key={opp.id} className="py-4 flex items-start justify-between gap-4">
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-x-2.5 gap-y-0.5">
                        <h3 className="font-display text-sm font-semibold text-[#171512] dark:text-[#F4EFE6]">
                          {opp.title}
                        </h3>
                        <span className="text-xs text-[#787066] dark:text-[#A69D90]">
                          · {opp.category} · {opp.preferred_collaboration_type}
                        </span>
                      </div>
                      <p className="text-xs text-[#5F594F] dark:text-[#A69D90] mt-1 leading-relaxed">
                        {opp.description}
                      </p>
                      <div className="flex flex-wrap gap-x-6 gap-y-1 mt-2.5 text-xs">
                        <span>
                          <span className="text-[#787066] dark:text-[#A69D90]">Offering: </span>
                          <span className="text-[#2A6F5E] dark:text-[#5BA892] font-medium">
                            {opp.skills_offered.join(', ') || 'General'}
                          </span>
                        </span>
                        <span>
                          <span className="text-[#787066] dark:text-[#A69D90]">Seeking: </span>
                          <span className="text-[#C84B31] dark:text-[#E06348] font-medium">
                            {opp.skills_required.join(', ') || 'Open'}
                          </span>
                        </span>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleDeleteOpportunity(opp.id)}
                      className="text-[#8E8579] hover:text-rose-500 p-1.5 shrink-0"
                      aria-label={`Delete ${opp.title}`}
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </article>
                ))}
              </div>
            )}
          </section>
        </div>
      )}
    </div>
  );
}
