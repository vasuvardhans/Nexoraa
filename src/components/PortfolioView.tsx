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
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6 pb-7 border-b border-[#D8D0C4] dark:border-[#352F29]">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#171512] dark:text-[#F4EFE6]">
            My Portfolio
          </h1>
          <p className="text-sm text-[#5F594F] dark:text-[#A69D90] mt-1.5 leading-relaxed">
            Keep your skills, past projects, services, and current needs up to date.
          </p>
        </div>

        <div className="inline-flex items-center gap-1 p-1 rounded-lg bg-[#E2DBD0]/70 dark:bg-[#1C1916] border border-[#D8D0C4] dark:border-[#3D362F] self-start">
          <button
            type="button"
            onClick={() => setActiveSubTab('manage')}
            className={`px-4 py-2 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
              activeSubTab === 'manage'
                ? 'bg-[#FFFDF9] dark:bg-[#231F1B] text-[#171512] dark:text-[#F4EFE6] shadow-sm'
                : 'text-[#5F594F] dark:text-[#A69D90] hover:text-[#171512] dark:hover:text-[#F4EFE6]'
            }`}
          >
            Edit Portfolio
          </button>
          <button
            type="button"
            onClick={() => setActiveSubTab('preview')}
            className={`px-4 py-2 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
              activeSubTab === 'preview'
                ? 'bg-[#FFFDF9] dark:bg-[#231F1B] text-[#171512] dark:text-[#F4EFE6] shadow-sm'
                : 'text-[#5F594F] dark:text-[#A69D90] hover:text-[#171512] dark:hover:text-[#F4EFE6]'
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
            <section className="rounded-sm bg-[#FFFDF9] dark:bg-[#1C1916] border border-[#D8D0C4] dark:border-[#3D362F] p-7">
              <div className="flex items-center justify-between mb-5">
                <div>
                  <h2 className="font-display text-base font-semibold text-[#171512] dark:text-[#F4EFE6]">
                    Skills & Experience
                  </h2>
                  <p className="text-xs text-[#787066] dark:text-[#A69D90] mt-1">
                    Used to check what you already cover on new projects and match you with teammates.
                  </p>
                </div>
                <span className="font-mono tabular-nums text-xs text-[#787066] dark:text-[#A69D90]">
                  {user.skills.length} skills
                </span>
              </div>

              <form onSubmit={handleAddSkill} className="grid grid-cols-1 sm:grid-cols-12 gap-3 mb-5">
                <input
                  type="text"
                  value={skillName}
                  onChange={(e) => setSkillName(e.target.value)}
                  placeholder="e.g., Python, SQL, UI/UX Design"
                  className="sm:col-span-5 px-3 py-2 text-sm rounded-lg bg-[#F5F2EC] dark:bg-[#13110F] border border-[#C9BFB0] dark:border-[#3D362F] text-[#171512] dark:text-[#F4EFE6] focus:outline-none focus:border-[#C84B31]"
                />
                <select
                  value={proficiency}
                  onChange={(e) => setProficiency(e.target.value)}
                  className="sm:col-span-3 px-3 py-2 text-sm rounded-lg bg-[#F5F2EC] dark:bg-[#13110F] border border-[#C9BFB0] dark:border-[#3D362F] text-[#171512] dark:text-[#F4EFE6] focus:outline-none focus:border-[#C84B31]"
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
                  className="sm:col-span-2 px-3 py-2 text-sm rounded-lg bg-[#F5F2EC] dark:bg-[#13110F] border border-[#C9BFB0] dark:border-[#3D362F] text-[#171512] dark:text-[#F4EFE6] font-mono tabular-nums focus:outline-none focus:border-[#C84B31]"
                />
                <button
                  type="submit"
                  disabled={busy}
                  className="sm:col-span-2 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg bg-[#C84B31] hover:bg-[#AE3D26] text-white text-xs font-medium transition-colors whitespace-nowrap"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add</span>
                </button>
              </form>

              {user.skills.length === 0 ? (
                <p className="text-sm text-[#787066] dark:text-[#A69D90] py-4 border-t border-[#D8D0C4] dark:border-[#352F29]">
                  No skills added yet. Add at least two skills above to unlock stronger matches.
                </p>
              ) : (
                <div className="divide-y divide-[#E4DDD2] dark:divide-[#352F29] border-t border-[#D8D0C4] dark:border-[#352F29]">
                  {user.skills.map((s) => (
                    <div key={s.id} className="flex items-center justify-between py-3 gap-4">
                      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm">
                        <span className="font-medium text-[#171512] dark:text-[#F4EFE6]">{s.skill_name}</span>
                        <span className="text-[#8E8579] dark:text-[#5F594F]" aria-hidden="true">·</span>
                        <span className="text-xs text-[#C84B31] dark:text-[#E06348]">{s.proficiency}</span>
                        <span className="text-[#8E8579] dark:text-[#5F594F]" aria-hidden="true">·</span>
                        <span className="text-xs font-mono tabular-nums text-[#787066] dark:text-[#A69D90]">
                          {s.years_experience} {s.years_experience === 1 ? 'yr' : 'yrs'}
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleDeleteSkill(s.id)}
                        className="text-[#8E8579] hover:text-rose-500 transition-colors p-1"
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
              <section className="rounded-sm bg-[#FFFDF9] dark:bg-[#1C1916] border border-[#D8D0C4] dark:border-[#3D362F] p-6">
                <h2 className="font-display text-base font-semibold text-[#171512] dark:text-[#F4EFE6] mb-1">
                  Services I Can Offer
                </h2>
                <p className="text-xs text-[#787066] dark:text-[#A69D90] mb-4">
                  Concrete deliverables you can contribute in exchanges.
                </p>

                <form onSubmit={handleAddService} className="space-y-3 mb-5">
                  <input
                    type="text"
                    value={srvTitle}
                    onChange={(e) => setSrvTitle(e.target.value)}
                    placeholder="e.g., Python tutoring, Web development"
                    className="w-full px-3 py-2 text-sm rounded-lg bg-[#F5F2EC] dark:bg-[#13110F] border border-[#C9BFB0] dark:border-[#3D362F] text-[#171512] dark:text-[#F4EFE6] focus:outline-none focus:border-[#C84B31]"
                  />
                  <input
                    type="text"
                    value={srvDesc}
                    onChange={(e) => setSrvDesc(e.target.value)}
                    placeholder="Brief description of scope or format"
                    className="w-full px-3 py-2 text-sm rounded-lg bg-[#F5F2EC] dark:bg-[#13110F] border border-[#C9BFB0] dark:border-[#3D362F] text-[#171512] dark:text-[#F4EFE6] focus:outline-none focus:border-[#C84B31]"
                  />
                  <div className="flex gap-2">
                    <select
                      value={srvCat}
                      onChange={(e) => setSrvCat(e.target.value)}
                      className="flex-1 px-3 py-2 text-xs rounded-lg bg-[#F5F2EC] dark:bg-[#13110F] border border-[#C9BFB0] dark:border-[#3D362F] text-[#171512] dark:text-[#F4EFE6]"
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
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#C84B31] hover:bg-[#AE3D26] text-white text-xs font-medium whitespace-nowrap"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Add Service</span>
                    </button>
                  </div>
                </form>

                <div className="divide-y divide-[#E4DDD2] dark:divide-[#352F29] border-t border-[#D8D0C4] dark:border-[#352F29]">
                  {user.services.length === 0 ? (
                    <p className="text-xs text-[#787066] dark:text-[#A69D90] py-4">
                      No services listed yet.
                    </p>
                  ) : (
                    user.services.map((srv) => (
                      <div key={srv.id} className="py-3 flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <p className="text-sm font-medium text-[#171512] dark:text-[#F4EFE6]">{srv.title}</p>
                          {srv.description && (
                            <p className="text-xs text-[#787066] dark:text-[#A69D90] mt-0.5 leading-relaxed">
                              {srv.description}
                            </p>
                          )}
                          <p className="text-[11px] text-[#2A6F5E] dark:text-[#5BA892] mt-1">
                            {srv.category} · {srv.delivery_format}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleDeleteService(srv.id)}
                          className="text-[#8E8579] hover:text-rose-500 p-1 shrink-0"
                          aria-label={`Remove ${srv.title}`}
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ))
                  )}
                </div>
              </section>

              <section className="rounded-sm bg-[#FFFDF9] dark:bg-[#1C1916] border border-[#D8D0C4] dark:border-[#3D362F] p-6">
                <h2 className="font-display text-base font-semibold text-[#171512] dark:text-[#F4EFE6] mb-1">
                  Things I Am Looking For
                </h2>
                <p className="text-xs text-[#787066] dark:text-[#A69D90] mb-4">
                  Tell NEXORA what help or skills would accelerate your goals.
                </p>

                <form onSubmit={handleAddNeed} className="flex gap-2 mb-5">
                  <input
                    type="text"
                    value={needInput}
                    onChange={(e) => setNeedInput(e.target.value)}
                    placeholder="e.g., UI designer for my app, SQL mentor"
                    className="flex-1 px-3 py-2 text-sm rounded-lg bg-[#F5F2EC] dark:bg-[#13110F] border border-[#C9BFB0] dark:border-[#3D362F] text-[#171512] dark:text-[#F4EFE6] focus:outline-none focus:border-[#5BA892]"
                  />
                  <button
                    type="submit"
                    disabled={busy}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#5BA892] hover:bg-[#2BB5A2] text-[#13110F] text-xs font-semibold whitespace-nowrap"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Add</span>
                  </button>
                </form>

                <div className="divide-y divide-[#E4DDD2] dark:divide-[#352F29] border-t border-[#D8D0C4] dark:border-[#352F29]">
                  {user.profile.looking_for.length === 0 ? (
                    <p className="text-xs text-[#787066] dark:text-[#A69D90] py-4">
                      Add at least one requirement so circular exchange discovery can connect you.
                    </p>
                  ) : (
                    user.profile.looking_for.map((need) => (
                      <div key={need} className="py-3 flex items-center justify-between gap-3">
                        <span className="text-sm text-[#26221E] dark:text-[#F4EFE6]">{need}</span>
                        <button
                          type="button"
                          onClick={() => handleRemoveNeed(need)}
                          className="text-[#8E8579] hover:text-rose-500 p-1"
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
            <section className="rounded-sm bg-[#FFFDF9] dark:bg-[#1C1916] border border-[#D8D0C4] dark:border-[#3D362F] p-6">
              <div className="flex items-center justify-between mb-4">
                <div>
                  <h2 className="font-display text-base font-semibold text-[#171512] dark:text-[#F4EFE6]">
                    Portfolio Projects & Evidence
                  </h2>
                  <p className="text-xs text-[#787066] dark:text-[#A69D90] mt-0.5">
                    Projects with verifiable live or GitHub links build collaborator trust and earn profile verification.
                  </p>
                </div>
                <span className="font-mono tabular-nums text-xs text-[#787066] dark:text-[#A69D90]">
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
                    className="px-3 py-2 text-sm rounded-lg bg-[#F5F2EC] dark:bg-[#13110F] border border-[#C9BFB0] dark:border-[#3D362F] text-[#171512] dark:text-[#F4EFE6]"
                  />
                  <input
                    type="text"
                    value={projTech}
                    onChange={(e) => setProjTech(e.target.value)}
                    placeholder="Technologies used (comma-separated)"
                    className="px-3 py-2 text-sm rounded-lg bg-[#F5F2EC] dark:bg-[#13110F] border border-[#C9BFB0] dark:border-[#3D362F] text-[#171512] dark:text-[#F4EFE6]"
                  />
                </div>
                <textarea
                  rows={2}
                  value={projDesc}
                  onChange={(e) => setProjDesc(e.target.value)}
                  placeholder="Describe the project outcome, problem solved, and your role"
                  className="w-full px-3 py-2 text-sm rounded-lg bg-[#F5F2EC] dark:bg-[#13110F] border border-[#C9BFB0] dark:border-[#3D362F] text-[#171512] dark:text-[#F4EFE6]"
                />
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <input
                    type="url"
                    value={projUrl}
                    onChange={(e) => setProjUrl(e.target.value)}
                    placeholder="Project live URL (https://...)"
                    className="px-3 py-2 text-sm rounded-lg bg-[#F5F2EC] dark:bg-[#13110F] border border-[#C9BFB0] dark:border-[#3D362F] text-[#171512] dark:text-[#F4EFE6]"
                  />
                  <input
                    type="url"
                    value={projGithub}
                    onChange={(e) => setProjGithub(e.target.value)}
                    placeholder="GitHub repository URL (https://github.com/...)"
                    className="px-3 py-2 text-sm rounded-lg bg-[#F5F2EC] dark:bg-[#13110F] border border-[#C9BFB0] dark:border-[#3D362F] text-[#171512] dark:text-[#F4EFE6]"
                  />
                </div>
                <button
                  type="submit"
                  disabled={busy}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#C84B31] hover:bg-[#AE3D26] text-white text-xs font-medium"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add Portfolio Project</span>
                </button>
              </form>

              <div className="divide-y divide-[#E4DDD2] dark:divide-[#352F29] border-t border-[#D8D0C4] dark:border-[#352F29]">
                {user.projects.length === 0 ? (
                  <p className="text-xs text-[#787066] dark:text-[#A69D90] py-4">
                    No projects added yet. Showcase real work to verify your portfolio.
                  </p>
                ) : (
                  user.projects.map((p) => (
                    <div key={p.id} className="py-4 flex items-start justify-between gap-4">
                      <div className="min-w-0">
                        <h3 className="font-display text-sm font-semibold text-[#171512] dark:text-[#F4EFE6]">
                          {p.title}
                        </h3>
                        {p.description && (
                          <p className="text-xs text-[#5F594F] dark:text-[#A69D90] mt-1 leading-relaxed">
                            {p.description}
                          </p>
                        )}
                        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 mt-2 text-xs text-[#787066] dark:text-[#A69D90]">
                          {p.technologies.length > 0 && <span>{p.technologies.join(' · ')}</span>}
                          {p.project_url && (
                            <a
                              href={p.project_url}
                              target="_blank"
                              rel="noreferrer"
                              className="inline-flex items-center gap-1 text-[#C84B31] dark:text-[#E06348] hover:underline"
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
                              className="inline-flex items-center gap-1 text-[#2A6F5E] dark:text-[#5BA892] hover:underline"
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
                        className="text-[#8E8579] hover:text-rose-500 p-1 shrink-0"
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
            <div className="rounded-sm bg-[#FFFDF9] dark:bg-[#1C1916] border border-[#D8D0C4] dark:border-[#3D362F] overflow-hidden">
              <div className="aspect-[4/3] w-full bg-[#13110F]">
                <img
                  src="/src/assets/images/nexora_portfolio_craft_1797044178275.jpg"
                  alt="Developers, designers, and creators building modular portfolios"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
              </div>
              <div className="p-6">
                <div className="flex items-center justify-between gap-2 mb-2.5">
                  <span className="font-display text-sm font-semibold text-[#171512] dark:text-[#F4EFE6]">
                    Profile Verification
                  </span>
                  <span
                    className={`inline-flex items-center gap-1 text-xs font-medium ${
                      user.is_verified ? 'text-[#2A6F5E] dark:text-[#5BA892]' : 'text-amber-600 dark:text-amber-400'
                    }`}
                  >
                    <ShieldCheck className="w-3.5 h-3.5" />
                    <span>{user.is_verified ? 'Verified' : 'In Progress'}</span>
                  </span>
                </div>
                <p className="text-xs text-[#787066] dark:text-[#A69D90] leading-relaxed mb-4">
                  Complete these 4 steps to earn a Verified check on your profile.
                </p>
                <div className="space-y-3">
                  {(user.verification_criteria ?? []).map((c) => (
                    <div key={c.label} className="flex items-start gap-2.5 text-xs">
                      {c.met ? (
                        <CheckCircle2 className="w-4 h-4 text-[#2A6F5E] dark:text-[#5BA892] shrink-0 mt-0.5" />
                      ) : (
                        <Circle className="w-4 h-4 text-slate-300 dark:text-[#5F594F] shrink-0 mt-0.5" />
                      )}
                      <span className={c.met ? 'text-[#26221E] dark:text-[#F4EFE6]' : 'text-[#787066] dark:text-[#A69D90]'}>
                        {c.label}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <div className="rounded-sm bg-[#FFFDF9] dark:bg-[#1C1916] border border-[#D8D0C4] dark:border-[#3D362F] p-6">
              <div className="flex items-center justify-between text-xs mb-2.5">
                <span className="font-medium text-[#3F3A33] dark:text-[#A69D90]">Profile progress</span>
                <span className="font-mono tabular-nums font-semibold text-[#171512] dark:text-[#F4EFE6]">
                  {user.profile_completion}%
                </span>
              </div>
              <div className="h-1.5 rounded-full bg-[#E2DBD0] dark:bg-[#231F1B] overflow-hidden">
                <div
                  className="h-full bg-[#2A6F5E] dark:bg-[#5BA892] transition-all"
                  style={{ width: `${user.profile_completion}%` }}
                />
              </div>
              <p className="text-xs text-[#787066] dark:text-[#A69D90] mt-3.5 leading-relaxed">
                A complete portfolio helps people see what you do best and opens up more 3-person skill swaps.
              </p>
            </div>
          </aside>
        </div>
      ) : (
        /* Professional Public Profile Preview */
        <div className="rounded-sm bg-[#FFFDF9] dark:bg-[#1C1916] border border-[#D8D0C4] dark:border-[#3D362F] p-6 sm:p-10 max-w-4xl">
          <div className="flex flex-col sm:flex-row sm:items-center gap-5 pb-6 border-b border-[#D8D0C4] dark:border-[#352F29]">
            <UserAvatar name={user.full_name} avatarUrl={user.profile.avatar_url} size="xl" />
            <div className="flex-1 min-w-0">
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                <h2 className="font-display text-2xl font-bold text-[#171512] dark:text-[#F4EFE6]">
                  {user.full_name}
                </h2>
                {user.is_verified && (
                  <span className="inline-flex items-center gap-1 text-xs font-medium text-[#2A6F5E] dark:text-[#5BA892]">
                    <ShieldCheck className="w-3.5 h-3.5" />
                    <span>Verified Portfolio</span>
                  </span>
                )}
                {user.is_demo && (
                  <span className="text-xs text-amber-600 dark:text-amber-400">Sample Demo Account</span>
                )}
              </div>
              <p className="text-sm text-[#3F3A33] dark:text-[#F4EFE6]/90 mt-1">
                {user.profile.headline || user.category}
              </p>
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[#787066] dark:text-[#A69D90] mt-2">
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
            <div className="py-6 border-b border-[#D8D0C4] dark:border-[#352F29]">
              <h3 className="text-xs font-semibold text-[#787066] dark:text-[#A69D90] mb-2">About</h3>
              <p className="text-sm leading-relaxed text-[#3F3A33] dark:text-[#F4EFE6]/90 max-w-3xl">
                {user.profile.bio}
              </p>
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-8 py-6 border-b border-[#D8D0C4] dark:border-[#352F29]">
            <div>
              <h3 className="text-xs font-semibold text-[#787066] dark:text-[#A69D90] mb-3">Skills & Services Offered</h3>
              {user.skills.length === 0 && user.services.length === 0 ? (
                <p className="text-xs text-[#787066] dark:text-[#A69D90]">No skills or services listed yet.</p>
              ) : (
                <div className="space-y-4">
                  {user.skills.length > 0 && (
                    <ul className="space-y-2 text-sm text-[#26221E] dark:text-[#F4EFE6]">
                      {user.skills.map((s) => (
                        <li key={s.id} className="flex items-center justify-between gap-2">
                          <span>{s.skill_name}</span>
                          <span className="text-xs font-mono tabular-nums text-[#787066] dark:text-[#A69D90]">
                            {s.proficiency} · {s.years_experience}y
                          </span>
                        </li>
                      ))}
                    </ul>
                  )}
                  {user.services.length > 0 && (
                    <div className="pt-3 border-t border-[#D8D0C4] dark:border-[#352F29] space-y-2">
                      {user.services.map((srv) => (
                        <div key={srv.id} className="text-xs">
                          <p className="font-medium text-[#171512] dark:text-[#F4EFE6]">{srv.title}</p>
                          {srv.description && (
                            <p className="text-[#787066] dark:text-[#A69D90] mt-0.5">{srv.description}</p>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
            <div>
              <h3 className="text-xs font-semibold text-[#787066] dark:text-[#A69D90] mb-3">Currently Seeking</h3>
              <ul className="space-y-2 text-sm text-[#26221E] dark:text-[#F4EFE6]">
                {user.profile.looking_for.length === 0 ? (
                  <li className="text-xs text-[#787066] dark:text-[#A69D90]">No specific needs listed.</li>
                ) : (
                  user.profile.looking_for.map((n) => <li key={n}>{n}</li>)
                )}
              </ul>
            </div>
          </div>

          <div className="pt-6">
            <h3 className="text-xs font-semibold text-[#787066] dark:text-[#A69D90] mb-3">Featured Work</h3>
            {user.projects.length === 0 ? (
              <p className="text-xs text-[#787066] dark:text-[#A69D90]">No featured projects added yet.</p>
            ) : (
              <div className="divide-y divide-[#E4DDD2] dark:divide-[#352F29]">
                {user.projects.map((p) => (
                  <div key={p.id} className="py-3.5">
                    <div className="flex items-center justify-between gap-3">
                      <h4 className="font-display text-sm font-semibold text-[#171512] dark:text-[#F4EFE6]">{p.title}</h4>
                      <div className="flex items-center gap-3 text-xs">
                        {p.project_url && (
                          <a href={p.project_url} target="_blank" rel="noreferrer" className="text-[#C84B31] dark:text-[#E06348] hover:underline">
                            Live URL
                          </a>
                        )}
                        {p.github_url && (
                          <a href={p.github_url} target="_blank" rel="noreferrer" className="text-[#2A6F5E] dark:text-[#5BA892] hover:underline">
                            GitHub
                          </a>
                        )}
                      </div>
                    </div>
                    <p className="text-xs text-[#5F594F] dark:text-[#A69D90] mt-1">{p.description}</p>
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
