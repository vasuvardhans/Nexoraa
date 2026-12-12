import React, { useState } from 'react';
import {
  Plus,
  Trash2,
  ExternalLink,
  CheckCircle2,
  Circle,
  ShieldCheck,
  Star,
  MapPin,
} from 'lucide-react';
import { apiRequest } from '../api';
import { UserAvatar } from './NexoraBrand';
import type { UserProfileBundle } from '../types';

interface PortfolioViewProps {
  user: UserProfileBundle;
  onUserUpdated: (updated: UserProfileBundle) => void;
  onToast: (type: 'success' | 'error' | 'info', text: string) => void;
}

export function PortfolioView({ user, onUserUpdated, onToast }: PortfolioViewProps) {
  const [activeSubTab, setActiveSubTab] = useState<'manage' | 'preview'>('manage');

  // Skill form
  const [skillName, setSkillName] = useState('');
  const [proficiency, setProficiency] = useState('Intermediate');
  const [yearsExp, setYearsExp] = useState('2');

  // Project form
  const [projTitle, setProjTitle] = useState('');
  const [projDesc, setProjDesc] = useState('');
  const [projTech, setProjTech] = useState('');
  const [projUrl, setProjUrl] = useState('');
  const [projGithub, setProjGithub] = useState('');

  // Service form
  const [srvTitle, setSrvTitle] = useState('');
  const [srvDesc, setSrvDesc] = useState('');
  const [srvCat, setSrvCat] = useState('Engineering');

  // Looking for form
  const [needInput, setNeedInput] = useState('');
  const [busy, setBusy] = useState(false);

  const handleAddSkill = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!skillName.trim()) return;
    setBusy(true);
    try {
      const res = await apiRequest<{ user: UserProfileBundle }>('/api/portfolio/skills', {
        method: 'POST',
        body: {
          skill_name: skillName.trim(),
          proficiency,
          years_experience: Number(yearsExp) || 1,
        },
      });
      onUserUpdated(res.user);
      setSkillName('');
      onToast('success', `Added skill "${skillName.trim()}".`);
    } catch (err) {
      onToast('error', err instanceof Error ? err.message : 'Failed to add skill.');
    } finally {
      setBusy(false);
    }
  };

  const handleDeleteSkill = async (id: number) => {
    try {
      const res = await apiRequest<{ user: UserProfileBundle }>(`/api/portfolio/skills/${id}`, {
        method: 'DELETE',
      });
      onUserUpdated(res.user);
      onToast('info', 'Skill removed from portfolio.');
    } catch (err) {
      onToast('error', err instanceof Error ? err.message : 'Failed to remove skill.');
    }
  };

  const handleAddProject = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!projTitle.trim()) return;
    setBusy(true);
    try {
      const res = await apiRequest<{ user: UserProfileBundle }>('/api/portfolio/projects', {
        method: 'POST',
        body: {
          title: projTitle.trim(),
          description: projDesc.trim(),
          technologies: projTech
            .split(',')
            .map((t) => t.trim())
            .filter(Boolean),
          project_url: projUrl.trim(),
          github_url: projGithub.trim(),
        },
      });
      onUserUpdated(res.user);
      setProjTitle('');
      setProjDesc('');
      setProjTech('');
      setProjUrl('');
      setProjGithub('');
      onToast('success', 'Project published to your portfolio.');
    } catch (err) {
      onToast('error', err instanceof Error ? err.message : 'Failed to add project.');
    } finally {
      setBusy(false);
    }
  };

  const handleDeleteProject = async (id: number) => {
    try {
      const res = await apiRequest<{ user: UserProfileBundle }>(`/api/portfolio/projects/${id}`, {
        method: 'DELETE',
      });
      onUserUpdated(res.user);
      onToast('info', 'Project removed.');
    } catch (err) {
      onToast('error', err instanceof Error ? err.message : 'Failed to remove project.');
    }
  };

  const handleAddService = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!srvTitle.trim()) return;
    setBusy(true);
    try {
      const res = await apiRequest<{ user: UserProfileBundle }>('/api/portfolio/services', {
        method: 'POST',
        body: {
          title: srvTitle.trim(),
          description: srvDesc.trim(),
          category: srvCat,
        },
      });
      onUserUpdated(res.user);
      setSrvTitle('');
      setSrvDesc('');
      onToast('success', 'Offered service saved.');
    } catch (err) {
      onToast('error', err instanceof Error ? err.message : 'Failed to add service.');
    } finally {
      setBusy(false);
    }
  };

  const handleDeleteService = async (id: number) => {
    try {
      const res = await apiRequest<{ user: UserProfileBundle }>(`/api/portfolio/services/${id}`, {
        method: 'DELETE',
      });
      onUserUpdated(res.user);
      onToast('info', 'Service removed.');
    } catch (err) {
      onToast('error', err instanceof Error ? err.message : 'Failed to remove service.');
    }
  };

  const handleAddNeed = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = needInput.trim();
    if (!cleaned) return;
    if (user.profile.looking_for.some((n) => n.toLowerCase() === cleaned.toLowerCase())) {
      onToast('info', `"${cleaned}" is already in your current needs.`);
      setNeedInput('');
      return;
    }
    setBusy(true);
    try {
      const updatedNeeds = [...user.profile.looking_for, cleaned];
      const res = await apiRequest<{ user: UserProfileBundle }>('/api/profile', {
        method: 'PUT',
        body: { looking_for: updatedNeeds },
      });
      onUserUpdated(res.user);
      setNeedInput('');
      onToast('success', `Added "${cleaned}" to your current needs.`);
    } catch (err) {
      onToast('error', err instanceof Error ? err.message : 'Failed to update needs.');
    } finally {
      setBusy(false);
    }
  };

  const handleRemoveNeed = async (need: string) => {
    try {
      const updatedNeeds = user.profile.looking_for.filter((n) => n !== need);
      const res = await apiRequest<{ user: UserProfileBundle }>('/api/profile', {
        method: 'PUT',
        body: { looking_for: updatedNeeds },
      });
      onUserUpdated(res.user);
    } catch (err) {
      onToast('error', err instanceof Error ? err.message : 'Failed to remove item.');
    }
  };

  return (
    <div className="space-y-9">
      {/* Header Banner */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6 pb-7 border-b border-slate-200 dark:border-[#1E2B44]">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-900 dark:text-[#F4F6FC]">
            My Portfolio
          </h1>
          <p className="text-sm text-slate-600 dark:text-[#9AA8BD] mt-1.5 leading-relaxed">
            Keep your skills, past projects, services, and current needs up to date.
          </p>
        </div>

        <div className="inline-flex items-center gap-1 p-1 rounded-lg bg-slate-200/70 dark:bg-[#121A2B] border border-slate-200 dark:border-[#24324D] self-start">
          <button
            type="button"
            onClick={() => setActiveSubTab('manage')}
            className={`px-4 py-2 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
              activeSubTab === 'manage'
                ? 'bg-white dark:bg-[#182338] text-slate-900 dark:text-[#F4F6FC] shadow-sm'
                : 'text-slate-600 dark:text-[#9AA8BD] hover:text-slate-900 dark:hover:text-[#F4F6FC]'
            }`}
          >
            Edit Portfolio
          </button>
          <button
            type="button"
            onClick={() => setActiveSubTab('preview')}
            className={`px-4 py-2 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
              activeSubTab === 'preview'
                ? 'bg-white dark:bg-[#182338] text-slate-900 dark:text-[#F4F6FC] shadow-sm'
                : 'text-slate-600 dark:text-[#9AA8BD] hover:text-slate-900 dark:hover:text-[#F4F6FC]'
            }`}
          >
            Public Preview
          </button>
        </div>
      </div>

      {activeSubTab === 'manage' ? (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-8">
          {/* Left 8 cols: Skills, Services, Projects, Looking For */}
          <div className="xl:col-span-8 space-y-8">
            {/* 1. Skills */}
            <section className="rounded-xl bg-white dark:bg-[#121A2B] border border-slate-200 dark:border-[#24324D] p-7">
              <div className="flex items-center justify-between mb-5">
                <div>
                  <h2 className="font-display text-base font-semibold text-slate-900 dark:text-[#F4F6FC]">
                    Skills & Experience
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-[#9AA8BD] mt-1">
                    Used to check what you already cover on new projects and match you with teammates.
                  </p>
                </div>
                <span className="font-mono tabular-nums text-xs text-slate-500 dark:text-[#9AA8BD]">
                  {user.skills.length} skills
                </span>
              </div>

              <form onSubmit={handleAddSkill} className="grid grid-cols-1 sm:grid-cols-12 gap-3 mb-5">
                <input
                  type="text"
                  value={skillName}
                  onChange={(e) => setSkillName(e.target.value)}
                  placeholder="e.g., Python, SQL, UI/UX Design"
                  className="sm:col-span-5 px-3 py-2 text-sm rounded-lg bg-slate-50 dark:bg-[#0B1020] border border-slate-300 dark:border-[#24324D] text-slate-900 dark:text-[#F4F6FC] focus:outline-none focus:border-[#796BFF]"
                />
                <select
                  value={proficiency}
                  onChange={(e) => setProficiency(e.target.value)}
                  className="sm:col-span-3 px-3 py-2 text-sm rounded-lg bg-slate-50 dark:bg-[#0B1020] border border-slate-300 dark:border-[#24324D] text-slate-900 dark:text-[#F4F6FC] focus:outline-none focus:border-[#796BFF]"
                >
                  <option value="Beginner">Beginner</option>
                  <option value="Intermediate">Intermediate</option>
                  <option value="Advanced">Advanced</option>
                  <option value="Expert">Expert</option>
                </select>
                <input
                  type="number"
                  step="0.5"
                  min="0"
                  max="40"
                  value={yearsExp}
                  onChange={(e) => setYearsExp(e.target.value)}
                  placeholder="Years"
                  aria-label="Years of experience"
                  className="sm:col-span-2 px-3 py-2 text-sm rounded-lg bg-slate-50 dark:bg-[#0B1020] border border-slate-300 dark:border-[#24324D] text-slate-900 dark:text-[#F4F6FC] font-mono tabular-nums focus:outline-none focus:border-[#796BFF]"
                />
                <button
                  type="submit"
                  disabled={busy}
                  className="sm:col-span-2 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg bg-[#796BFF] hover:bg-[#6A5AEF] text-white text-xs font-medium transition-colors whitespace-nowrap"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add</span>
                </button>
              </form>

              {user.skills.length === 0 ? (
                <p className="text-sm text-slate-500 dark:text-[#9AA8BD] py-4 border-t border-slate-200 dark:border-[#1E2B44]">
                  No skills added yet. Add at least two skills above to unlock stronger matches.
                </p>
              ) : (
                <div className="divide-y divide-slate-200 dark:divide-[#1E2B44] border-t border-slate-200 dark:border-[#1E2B44]">
                  {user.skills.map((s) => (
                    <div key={s.id} className="flex items-center justify-between py-3 gap-4">
                      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm">
                        <span className="font-medium text-slate-900 dark:text-[#F4F6FC]">{s.skill_name}</span>
                        <span className="text-slate-400 dark:text-slate-600" aria-hidden="true">·</span>
                        <span className="text-xs text-[#5B4CEB] dark:text-[#A78BFA]">{s.proficiency}</span>
                        <span className="text-slate-400 dark:text-slate-600" aria-hidden="true">·</span>
                        <span className="text-xs font-mono tabular-nums text-slate-500 dark:text-[#9AA8BD]">
                          {s.years_experience} {s.years_experience === 1 ? 'yr' : 'yrs'}
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleDeleteSkill(s.id)}
                        className="text-slate-400 hover:text-rose-500 transition-colors p-1"
                        aria-label={`Remove ${s.skill_name}`}
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </section>

            {/* 2. Services Offered & Things Looking For */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <section className="rounded-xl bg-white dark:bg-[#121A2B] border border-slate-200 dark:border-[#24324D] p-6">
                <h2 className="font-display text-base font-semibold text-slate-900 dark:text-[#F4F6FC] mb-1">
                  Services I Can Offer
                </h2>
                <p className="text-xs text-slate-500 dark:text-[#9AA8BD] mb-4">
                  Concrete deliverables you can contribute in exchanges.
                </p>

                <form onSubmit={handleAddService} className="space-y-3 mb-5">
                  <input
                    type="text"
                    value={srvTitle}
                    onChange={(e) => setSrvTitle(e.target.value)}
                    placeholder="e.g., Python tutoring, Web development"
                    className="w-full px-3 py-2 text-sm rounded-lg bg-slate-50 dark:bg-[#0B1020] border border-slate-300 dark:border-[#24324D] text-slate-900 dark:text-[#F4F6FC] focus:outline-none focus:border-[#796BFF]"
                  />
                  <input
                    type="text"
                    value={srvDesc}
                    onChange={(e) => setSrvDesc(e.target.value)}
                    placeholder="Brief description of scope or format"
                    className="w-full px-3 py-2 text-sm rounded-lg bg-slate-50 dark:bg-[#0B1020] border border-slate-300 dark:border-[#24324D] text-slate-900 dark:text-[#F4F6FC] focus:outline-none focus:border-[#796BFF]"
                  />
                  <div className="flex gap-2">
                    <select
                      value={srvCat}
                      onChange={(e) => setSrvCat(e.target.value)}
                      className="flex-1 px-3 py-2 text-xs rounded-lg bg-slate-50 dark:bg-[#0B1020] border border-slate-300 dark:border-[#24324D] text-slate-900 dark:text-[#F4F6FC]"
                    >
                      <option value="Engineering">Engineering</option>
                      <option value="Design">Design</option>
                      <option value="Media Production">Media Production</option>
                      <option value="Education & Code">Education & Code</option>
                      <option value="Marketing & Growth">Marketing & Growth</option>
                    </select>
                    <button
                      type="submit"
                      disabled={busy}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#796BFF] hover:bg-[#6A5AEF] text-white text-xs font-medium whitespace-nowrap"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Add Service</span>
                    </button>
                  </div>
                </form>

                <div className="divide-y divide-slate-200 dark:divide-[#1E2B44] border-t border-slate-200 dark:border-[#1E2B44]">
                  {user.services.length === 0 ? (
                    <p className="text-xs text-slate-500 dark:text-[#9AA8BD] py-4">
                      No services listed yet.
                    </p>
                  ) : (
                    user.services.map((srv) => (
                      <div key={srv.id} className="py-3 flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <p className="text-sm font-medium text-slate-900 dark:text-[#F4F6FC]">{srv.title}</p>
                          {srv.description && (
                            <p className="text-xs text-slate-500 dark:text-[#9AA8BD] mt-0.5 leading-relaxed">
                              {srv.description}
                            </p>
                          )}
                          <p className="text-[11px] text-[#0F766E] dark:text-[#35C9B5] mt-1">
                            {srv.category} · {srv.delivery_format}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleDeleteService(srv.id)}
                          className="text-slate-400 hover:text-rose-500 p-1 shrink-0"
                          aria-label={`Remove ${srv.title}`}
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ))
                  )}
                </div>
              </section>

              <section className="rounded-xl bg-white dark:bg-[#121A2B] border border-slate-200 dark:border-[#24324D] p-6">
                <h2 className="font-display text-base font-semibold text-slate-900 dark:text-[#F4F6FC] mb-1">
                  Things I Am Looking For
                </h2>
                <p className="text-xs text-slate-500 dark:text-[#9AA8BD] mb-4">
                  Tell NEXORA what help or skills would accelerate your goals.
                </p>

                <form onSubmit={handleAddNeed} className="flex gap-2 mb-5">
                  <input
                    type="text"
                    value={needInput}
                    onChange={(e) => setNeedInput(e.target.value)}
                    placeholder="e.g., UI designer for my app, SQL mentor"
                    className="flex-1 px-3 py-2 text-sm rounded-lg bg-slate-50 dark:bg-[#0B1020] border border-slate-300 dark:border-[#24324D] text-slate-900 dark:text-[#F4F6FC] focus:outline-none focus:border-[#35C9B5]"
                  />
                  <button
                    type="submit"
                    disabled={busy}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#35C9B5] hover:bg-[#2BB5A2] text-[#0B1020] text-xs font-semibold whitespace-nowrap"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Add</span>
                  </button>
                </form>

                <div className="divide-y divide-slate-200 dark:divide-[#1E2B44] border-t border-slate-200 dark:border-[#1E2B44]">
                  {user.profile.looking_for.length === 0 ? (
                    <p className="text-xs text-slate-500 dark:text-[#9AA8BD] py-4">
                      Add at least one requirement so circular exchange discovery can connect you.
                    </p>
                  ) : (
                    user.profile.looking_for.map((need) => (
                      <div key={need} className="py-3 flex items-center justify-between gap-3">
                        <span className="text-sm text-slate-800 dark:text-[#F4F6FC]">{need}</span>
                        <button
                          type="button"
                          onClick={() => handleRemoveNeed(need)}
                          className="text-slate-400 hover:text-rose-500 p-1"
                          aria-label={`Remove ${need}`}
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ))
                  )}
                </div>
              </section>
            </div>

            {/* 3. Projects */}
            <section className="rounded-xl bg-white dark:bg-[#121A2B] border border-slate-200 dark:border-[#24324D] p-6">
              <div className="flex items-center justify-between mb-4">
                <div>
                  <h2 className="font-display text-base font-semibold text-slate-900 dark:text-[#F4F6FC]">
                    Portfolio Projects & Evidence
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-[#9AA8BD] mt-0.5">
                    Projects with verifiable live or GitHub links build collaborator trust and earn profile verification.
                  </p>
                </div>
                <span className="font-mono tabular-nums text-xs text-slate-500 dark:text-[#9AA8BD]">
                  {user.projects.length} projects
                </span>
              </div>

              <form onSubmit={handleAddProject} className="space-y-3 mb-6">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <input
                    type="text"
                    value={projTitle}
                    onChange={(e) => setProjTitle(e.target.value)}
                    placeholder="Project title"
                    className="px-3 py-2 text-sm rounded-lg bg-slate-50 dark:bg-[#0B1020] border border-slate-300 dark:border-[#24324D] text-slate-900 dark:text-[#F4F6FC]"
                  />
                  <input
                    type="text"
                    value={projTech}
                    onChange={(e) => setProjTech(e.target.value)}
                    placeholder="Technologies used (comma-separated)"
                    className="px-3 py-2 text-sm rounded-lg bg-slate-50 dark:bg-[#0B1020] border border-slate-300 dark:border-[#24324D] text-slate-900 dark:text-[#F4F6FC]"
                  />
                </div>
                <textarea
                  rows={2}
                  value={projDesc}
                  onChange={(e) => setProjDesc(e.target.value)}
                  placeholder="Describe the project outcome, problem solved, and your role"
                  className="w-full px-3 py-2 text-sm rounded-lg bg-slate-50 dark:bg-[#0B1020] border border-slate-300 dark:border-[#24324D] text-slate-900 dark:text-[#F4F6FC]"
                />
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <input
                    type="url"
                    value={projUrl}
                    onChange={(e) => setProjUrl(e.target.value)}
                    placeholder="Project live URL (https://...)"
                    className="px-3 py-2 text-sm rounded-lg bg-slate-50 dark:bg-[#0B1020] border border-slate-300 dark:border-[#24324D] text-slate-900 dark:text-[#F4F6FC]"
                  />
                  <input
                    type="url"
                    value={projGithub}
                    onChange={(e) => setProjGithub(e.target.value)}
                    placeholder="GitHub repository URL (https://github.com/...)"
                    className="px-3 py-2 text-sm rounded-lg bg-slate-50 dark:bg-[#0B1020] border border-slate-300 dark:border-[#24324D] text-slate-900 dark:text-[#F4F6FC]"
                  />
                </div>
                <button
                  type="submit"
                  disabled={busy}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#796BFF] hover:bg-[#6A5AEF] text-white text-xs font-medium"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add Portfolio Project</span>
                </button>
              </form>

              <div className="divide-y divide-slate-200 dark:divide-[#1E2B44] border-t border-slate-200 dark:border-[#1E2B44]">
                {user.projects.length === 0 ? (
                  <p className="text-xs text-slate-500 dark:text-[#9AA8BD] py-4">
                    No projects added yet. Showcase real work to verify your portfolio.
                  </p>
                ) : (
                  user.projects.map((p) => (
                    <div key={p.id} className="py-4 flex items-start justify-between gap-4">
                      <div className="min-w-0">
                        <h3 className="font-display text-sm font-semibold text-slate-900 dark:text-[#F4F6FC]">
                          {p.title}
                        </h3>
                        {p.description && (
                          <p className="text-xs text-slate-600 dark:text-[#9AA8BD] mt-1 leading-relaxed">
                            {p.description}
                          </p>
                        )}
                        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 mt-2 text-xs text-slate-500 dark:text-[#9AA8BD]">
                          {p.technologies.length > 0 && <span>{p.technologies.join(' · ')}</span>}
                          {p.project_url && (
                            <a
                              href={p.project_url}
                              target="_blank"
                              rel="noreferrer"
                              className="inline-flex items-center gap-1 text-[#5B4CEB] dark:text-[#A78BFA] hover:underline"
                            >
                              <span>Live Project</span>
                              <ExternalLink className="w-3 h-3" />
                            </a>
                          )}
                          {p.github_url && (
                            <a
                              href={p.github_url}
                              target="_blank"
                              rel="noreferrer"
                              className="inline-flex items-center gap-1 text-[#0F766E] dark:text-[#35C9B5] hover:underline"
                            >
                              <span>GitHub</span>
                              <ExternalLink className="w-3 h-3" />
                            </a>
                          )}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleDeleteProject(p.id)}
                        className="text-slate-400 hover:text-rose-500 p-1 shrink-0"
                        aria-label={`Remove ${p.title}`}
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  ))
                )}
              </div>
            </section>
          </div>

          {/* Right 4 cols: Verification Criteria & Editorial Illustration */}
          <aside className="xl:col-span-4 space-y-6">
            <div className="rounded-xl bg-white dark:bg-[#121A2B] border border-slate-200 dark:border-[#24324D] overflow-hidden">
              <div className="aspect-[4/3] w-full bg-[#0B1020]">
                <img
                  src="/src/assets/images/nexora_portfolio_craft_1797044178275.jpg"
                  alt="Developers, designers, and creators building modular portfolios"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
              </div>
              <div className="p-6">
                <div className="flex items-center justify-between gap-2 mb-2.5">
                  <span className="font-display text-sm font-semibold text-slate-900 dark:text-[#F4F6FC]">
                    Profile Verification
                  </span>
                  <span
                    className={`inline-flex items-center gap-1 text-xs font-medium ${
                      user.is_verified ? 'text-[#0F766E] dark:text-[#35C9B5]' : 'text-amber-600 dark:text-amber-400'
                    }`}
                  >
                    <ShieldCheck className="w-3.5 h-3.5" />
                    <span>{user.is_verified ? 'Verified' : 'In Progress'}</span>
                  </span>
                </div>
                <p className="text-xs text-slate-500 dark:text-[#9AA8BD] leading-relaxed mb-4">
                  Complete these 4 steps to earn a Verified check on your profile.
                </p>
                <div className="space-y-3">
                  {(user.verification_criteria ?? []).map((c) => (
                    <div key={c.label} className="flex items-start gap-2.5 text-xs">
                      {c.met ? (
                        <CheckCircle2 className="w-4 h-4 text-[#0D9488] dark:text-[#35C9B5] shrink-0 mt-0.5" />
                      ) : (
                        <Circle className="w-4 h-4 text-slate-300 dark:text-slate-600 shrink-0 mt-0.5" />
                      )}
                      <span className={c.met ? 'text-slate-800 dark:text-[#F4F6FC]' : 'text-slate-500 dark:text-[#9AA8BD]'}>
                        {c.label}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <div className="rounded-xl bg-white dark:bg-[#121A2B] border border-slate-200 dark:border-[#24324D] p-6">
              <div className="flex items-center justify-between text-xs mb-2.5">
                <span className="font-medium text-slate-700 dark:text-[#9AA8BD]">Profile progress</span>
                <span className="font-mono tabular-nums font-semibold text-slate-900 dark:text-[#F4F6FC]">
                  {user.profile_completion}%
                </span>
              </div>
              <div className="h-1.5 rounded-full bg-slate-200 dark:bg-[#182338] overflow-hidden">
                <div
                  className="h-full bg-[#0D9488] dark:bg-[#35C9B5] transition-all"
                  style={{ width: `${user.profile_completion}%` }}
                />
              </div>
              <p className="text-xs text-slate-500 dark:text-[#9AA8BD] mt-3.5 leading-relaxed">
                A complete portfolio helps people see what you do best and opens up more 3-person skill swaps.
              </p>
            </div>
          </aside>
        </div>
      ) : (
        /* Professional Public Profile Preview */
        <div className="rounded-xl bg-white dark:bg-[#121A2B] border border-slate-200 dark:border-[#24324D] p-6 sm:p-10 max-w-4xl">
          <div className="flex flex-col sm:flex-row sm:items-center gap-5 pb-6 border-b border-slate-200 dark:border-[#1E2B44]">
            <UserAvatar name={user.full_name} avatarUrl={user.profile.avatar_url} size="xl" />
            <div className="flex-1 min-w-0">
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                <h2 className="font-display text-2xl font-bold text-slate-900 dark:text-[#F4F6FC]">
                  {user.full_name}
                </h2>
                {user.is_verified && (
                  <span className="inline-flex items-center gap-1 text-xs font-medium text-[#0F766E] dark:text-[#35C9B5]">
                    <ShieldCheck className="w-3.5 h-3.5" />
                    <span>Verified Portfolio</span>
                  </span>
                )}
                {user.is_demo && (
                  <span className="text-xs text-amber-600 dark:text-amber-400">Sample Demo Account</span>
                )}
              </div>
              <p className="text-sm text-slate-700 dark:text-[#F4F6FC]/90 mt-1">
                {user.profile.headline || user.category}
              </p>
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500 dark:text-[#9AA8BD] mt-2">
                {user.profile.location && (
                  <>
                    <span className="inline-flex items-center gap-1">
                      <MapPin className="w-3.5 h-3.5" />
                      {user.profile.location}
                    </span>
                    <span>·</span>
                  </>
                )}
                <span>{user.profile.experience_level}</span>
                <span>·</span>
                <span>{user.profile.preferred_collaboration_type}</span>
                {user.average_rating !== null && (
                  <>
                    <span>·</span>
                    <span className="inline-flex items-center gap-1 font-mono tabular-nums text-amber-500">
                      <Star className="w-3.5 h-3.5 fill-amber-500" />
                      {user.average_rating} ({user.reviews.length})
                    </span>
                  </>
                )}
              </div>
            </div>
          </div>

          {user.profile.bio && (
            <div className="py-6 border-b border-slate-200 dark:border-[#1E2B44]">
              <h3 className="text-xs font-semibold text-slate-500 dark:text-[#9AA8BD] mb-2">About</h3>
              <p className="text-sm leading-relaxed text-slate-700 dark:text-[#F4F6FC]/90 max-w-3xl">
                {user.profile.bio}
              </p>
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-8 py-6 border-b border-slate-200 dark:border-[#1E2B44]">
            <div>
              <h3 className="text-xs font-semibold text-slate-500 dark:text-[#9AA8BD] mb-3">Skills & Services Offered</h3>
              {user.skills.length === 0 && user.services.length === 0 ? (
                <p className="text-xs text-slate-500 dark:text-[#9AA8BD]">No skills or services listed yet.</p>
              ) : (
                <div className="space-y-4">
                  {user.skills.length > 0 && (
                    <ul className="space-y-2 text-sm text-slate-800 dark:text-[#F4F6FC]">
                      {user.skills.map((s) => (
                        <li key={s.id} className="flex items-center justify-between gap-2">
                          <span>{s.skill_name}</span>
                          <span className="text-xs font-mono tabular-nums text-slate-500 dark:text-[#9AA8BD]">
                            {s.proficiency} · {s.years_experience}y
                          </span>
                        </li>
                      ))}
                    </ul>
                  )}
                  {user.services.length > 0 && (
                    <div className="pt-3 border-t border-slate-200 dark:border-[#1E2B44] space-y-2">
                      {user.services.map((srv) => (
                        <div key={srv.id} className="text-xs">
                          <p className="font-medium text-slate-900 dark:text-[#F4F6FC]">{srv.title}</p>
                          {srv.description && (
                            <p className="text-slate-500 dark:text-[#9AA8BD] mt-0.5">{srv.description}</p>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
            <div>
              <h3 className="text-xs font-semibold text-slate-500 dark:text-[#9AA8BD] mb-3">Currently Seeking</h3>
              <ul className="space-y-2 text-sm text-slate-800 dark:text-[#F4F6FC]">
                {user.profile.looking_for.length === 0 ? (
                  <li className="text-xs text-slate-500 dark:text-[#9AA8BD]">No specific needs listed.</li>
                ) : (
                  user.profile.looking_for.map((n) => <li key={n}>{n}</li>)
                )}
              </ul>
            </div>
          </div>

          <div className="pt-6">
            <h3 className="text-xs font-semibold text-slate-500 dark:text-[#9AA8BD] mb-3">Featured Work</h3>
            {user.projects.length === 0 ? (
              <p className="text-xs text-slate-500 dark:text-[#9AA8BD]">No featured projects added yet.</p>
            ) : (
              <div className="divide-y divide-slate-200 dark:divide-[#1E2B44]">
                {user.projects.map((p) => (
                  <div key={p.id} className="py-3.5">
                    <div className="flex items-center justify-between gap-3">
                      <h4 className="font-display text-sm font-semibold text-slate-900 dark:text-[#F4F6FC]">{p.title}</h4>
                      <div className="flex items-center gap-3 text-xs">
                        {p.project_url && (
                          <a href={p.project_url} target="_blank" rel="noreferrer" className="text-[#5B4CEB] dark:text-[#A78BFA] hover:underline">
                            Live URL
                          </a>
                        )}
                        {p.github_url && (
                          <a href={p.github_url} target="_blank" rel="noreferrer" className="text-[#0F766E] dark:text-[#35C9B5] hover:underline">
                            GitHub
                          </a>
                        )}
                      </div>
                    </div>
                    <p className="text-xs text-slate-600 dark:text-[#9AA8BD] mt-1">{p.description}</p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
