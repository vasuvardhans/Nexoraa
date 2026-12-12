import React, { useState } from 'react';
import { ArrowRight, ArrowLeft, Check } from 'lucide-react';
import { apiRequest } from '../api';
import { NexoraLogo, UserAvatar } from './NexoraBrand';
import type { UserProfileBundle } from '../types';

interface OnboardingFlowProps {
  user: UserProfileBundle;
  onComplete: (updated: UserProfileBundle) => void;
  onToast: (type: 'success' | 'error' | 'info', text: string) => void;
}

const EXPERIENCE_LEVELS = ['Beginner', 'Intermediate', 'Advanced', 'Expert'];
const COLLAB_TYPES = [
  'Skill Exchange',
  'Project Collaboration',
  'Mentorship',
  'Co-Creation',
  'Advisory',
];

export function OnboardingFlow({ user, onComplete, onToast }: OnboardingFlowProps) {
  const [step, setStep] = useState(1);
  const [saving, setSaving] = useState(false);

  const [fullName, setFullName] = useState(user.full_name);
  const [avatarUrl, setAvatarUrl] = useState(user.profile.avatar_url || '');
  const [headline, setHeadline] = useState(user.profile.headline || '');
  const [location, setLocation] = useState(user.profile.location || '');
  const [profession, setProfession] = useState(user.profile.profession || '');
  const [bio, setBio] = useState(user.profile.bio || '');
  const [interestsText, setInterestsText] = useState(user.profile.interests.join(', '));
  const [experienceLevel, setExperienceLevel] = useState(user.profile.experience_level || 'Intermediate');
  const [languagesText, setLanguagesText] = useState(user.profile.languages.join(', ') || 'English');
  const [preferredCollab, setPreferredCollab] = useState(
    user.profile.preferred_collaboration_type || 'Skill Exchange'
  );
  const [lookingForText, setLookingForText] = useState(user.profile.looking_for.join(', '));

  const saveProfile = async (markComplete: boolean) => {
    setSaving(true);
    try {
      const interests = interestsText
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);
      const languages = languagesText
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);
      const looking_for = lookingForText
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);

      const res = await apiRequest<{ user: UserProfileBundle }>('/api/profile', {
        method: 'PUT',
        body: {
          full_name: fullName,
          avatar_url: avatarUrl,
          headline,
          location,
          profession,
          bio,
          interests,
          experience_level: experienceLevel,
          languages: languages.length > 0 ? languages : ['English'],
          preferred_collaboration_type: preferredCollab,
          looking_for,
          onboarding_completed: markComplete,
        },
      });
      onToast('success', 'Profile saved. Welcome to your NEXORA workspace!');
      onComplete(res.user);
    } catch (err) {
      onToast('error', err instanceof Error ? err.message : 'Failed to save onboarding profile.');
    } finally {
      setSaving(false);
    }
  };

  const progressPct = Math.round((step / 3) * 100);

  return (
    <div className="min-h-screen bg-[#F7F8FC] dark:bg-[#0B1020] text-slate-900 dark:text-[#F4F6FC] flex flex-col">
      <header className="flex items-center justify-between px-6 sm:px-10 py-5 border-b border-slate-200 dark:border-[#1E2B44] bg-white dark:bg-[#121A2B]">
        <NexoraLogo />
        <div className="flex items-center gap-4 text-xs text-slate-500 dark:text-[#9AA8BD]">
          <span className="font-mono tabular-nums">Step {step} of 3</span>
          <button
            type="button"
            disabled={saving}
            onClick={() => saveProfile(true)}
            className="text-[#5B4CEB] dark:text-[#A78BFA] hover:underline font-medium whitespace-nowrap"
          >
            Skip optional details
          </button>
        </div>
      </header>

      <main className="flex-1 flex items-center justify-center p-6 sm:p-12">
        <div className="w-full max-w-2xl">
          <div className="mb-9">
            <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-[#F4F6FC]">
              Welcome to NEXORA! Let’s set up your profile.
            </h1>
            <p className="text-sm text-slate-600 dark:text-[#9AA8BD] mt-2 leading-relaxed">
              Share a few details about what you do and what you are looking to build so others can easily work with you.
            </p>
            <div className="mt-5 h-1.5 w-full rounded-full bg-slate-200 dark:bg-[#182338] overflow-hidden">
              <div
                className="h-full bg-[#5B4CEB] dark:bg-[#796BFF] transition-all duration-300"
                style={{ width: `${progressPct}%` }}
              />
            </div>
          </div>

          <div className="rounded-xl bg-white dark:bg-[#121A2B] border border-slate-200 dark:border-[#24324D] p-7 sm:p-9">
            {step === 1 && (
              <div className="space-y-5">
                <div className="flex items-center gap-4 pb-5 border-b border-slate-200 dark:border-[#24324D]">
                  <UserAvatar name={fullName || user.full_name} avatarUrl={avatarUrl} size="xl" />
                  <div className="flex-1">
                    <label htmlFor="ob-avatar" className="block text-xs font-medium text-slate-700 dark:text-[#9AA8BD] mb-1">
                      Profile picture URL (optional)
                    </label>
                    <input
                      id="ob-avatar"
                      type="url"
                      value={avatarUrl}
                      onChange={(e) => setAvatarUrl(e.target.value)}
                      placeholder="https://example.com/photo.jpg (leave blank for monogram)"
                      className="w-full px-3.5 py-2 text-sm rounded-lg bg-slate-50 dark:bg-[#0B1020] border border-slate-300 dark:border-[#24324D] text-slate-900 dark:text-[#F4F6FC] focus:outline-none focus:border-[#796BFF]"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label htmlFor="ob-name" className="block text-xs font-medium text-slate-700 dark:text-[#9AA8BD] mb-1.5">
                      Full name
                    </label>
                    <input
                      id="ob-name"
                      type="text"
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      className="w-full px-3.5 py-2.5 text-sm rounded-lg bg-slate-50 dark:bg-[#0B1020] border border-slate-300 dark:border-[#24324D] text-slate-900 dark:text-[#F4F6FC] focus:outline-none focus:border-[#796BFF]"
                    />
                  </div>
                  <div>
                    <label htmlFor="ob-location" className="block text-xs font-medium text-slate-700 dark:text-[#9AA8BD] mb-1.5">
                      Location
                    </label>
                    <input
                      id="ob-location"
                      type="text"
                      value={location}
                      onChange={(e) => setLocation(e.target.value)}
                      placeholder="San Francisco, CA / Remote"
                      className="w-full px-3.5 py-2.5 text-sm rounded-lg bg-slate-50 dark:bg-[#0B1020] border border-slate-300 dark:border-[#24324D] text-slate-900 dark:text-[#F4F6FC] focus:outline-none focus:border-[#796BFF]"
                    />
                  </div>
                </div>

                <div>
                  <label htmlFor="ob-headline" className="block text-xs font-medium text-slate-700 dark:text-[#9AA8BD] mb-1.5">
                    Professional headline
                  </label>
                  <input
                    id="ob-headline"
                    type="text"
                    value={headline}
                    onChange={(e) => setHeadline(e.target.value)}
                    placeholder="e.g., Full-Stack Python Developer & AI Builder"
                    className="w-full px-3.5 py-2.5 text-sm rounded-lg bg-slate-50 dark:bg-[#0B1020] border border-slate-300 dark:border-[#24324D] text-slate-900 dark:text-[#F4F6FC] focus:outline-none focus:border-[#796BFF]"
                  />
                </div>

                <div>
                  <label htmlFor="ob-prof" className="block text-xs font-medium text-slate-700 dark:text-[#9AA8BD] mb-1.5">
                    Education or profession
                  </label>
                  <input
                    id="ob-prof"
                    type="text"
                    value={profession}
                    onChange={(e) => setProfession(e.target.value)}
                    placeholder="e.g., Computer Science Student / Product Designer"
                    className="w-full px-3.5 py-2.5 text-sm rounded-lg bg-slate-50 dark:bg-[#0B1020] border border-slate-300 dark:border-[#24324D] text-slate-900 dark:text-[#F4F6FC] focus:outline-none focus:border-[#796BFF]"
                  />
                </div>
              </div>
            )}

            {step === 2 && (
              <div className="space-y-5">
                <div>
                  <label htmlFor="ob-bio" className="block text-xs font-medium text-slate-700 dark:text-[#9AA8BD] mb-1.5">
                    Short biography
                  </label>
                  <textarea
                    id="ob-bio"
                    rows={4}
                    value={bio}
                    onChange={(e) => setBio(e.target.value)}
                    placeholder="Describe what you build, what you enjoy teaching or offering, and the kinds of collaborations that excite you."
                    className="w-full px-3.5 py-2.5 text-sm rounded-lg bg-slate-50 dark:bg-[#0B1020] border border-slate-300 dark:border-[#24324D] text-slate-900 dark:text-[#F4F6FC] focus:outline-none focus:border-[#796BFF]"
                  />
                </div>

                <div>
                  <label htmlFor="ob-interests" className="block text-xs font-medium text-slate-700 dark:text-[#9AA8BD] mb-1.5">
                    Areas of interest (comma-separated)
                  </label>
                  <input
                    id="ob-interests"
                    type="text"
                    value={interestsText}
                    onChange={(e) => setInterestsText(e.target.value)}
                    placeholder="AI Products, UI Design, Open Source, Filmmaking"
                    className="w-full px-3.5 py-2.5 text-sm rounded-lg bg-slate-50 dark:bg-[#0B1020] border border-slate-300 dark:border-[#24324D] text-slate-900 dark:text-[#F4F6FC] focus:outline-none focus:border-[#796BFF]"
                  />
                </div>

                <div>
                  <label htmlFor="ob-langs" className="block text-xs font-medium text-slate-700 dark:text-[#9AA8BD] mb-1.5">
                    Languages (comma-separated)
                  </label>
                  <input
                    id="ob-langs"
                    type="text"
                    value={languagesText}
                    onChange={(e) => setLanguagesText(e.target.value)}
                    placeholder="English, Spanish"
                    className="w-full px-3.5 py-2.5 text-sm rounded-lg bg-slate-50 dark:bg-[#0B1020] border border-slate-300 dark:border-[#24324D] text-slate-900 dark:text-[#F4F6FC] focus:outline-none focus:border-[#796BFF]"
                  />
                </div>
              </div>
            )}

            {step === 3 && (
              <div className="space-y-5">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label htmlFor="ob-exp" className="block text-xs font-medium text-slate-700 dark:text-[#9AA8BD] mb-1.5">
                      Experience level
                    </label>
                    <select
                      id="ob-exp"
                      value={experienceLevel}
                      onChange={(e) => setExperienceLevel(e.target.value)}
                      className="w-full px-3.5 py-2.5 text-sm rounded-lg bg-slate-50 dark:bg-[#0B1020] border border-slate-300 dark:border-[#24324D] text-slate-900 dark:text-[#F4F6FC] focus:outline-none focus:border-[#796BFF]"
                    >
                      {EXPERIENCE_LEVELS.map((lvl) => (
                        <option key={lvl} value={lvl}>
                          {lvl}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label htmlFor="ob-collab" className="block text-xs font-medium text-slate-700 dark:text-[#9AA8BD] mb-1.5">
                      Preferred collaboration type
                    </label>
                    <select
                      id="ob-collab"
                      value={preferredCollab}
                      onChange={(e) => setPreferredCollab(e.target.value)}
                      className="w-full px-3.5 py-2.5 text-sm rounded-lg bg-slate-50 dark:bg-[#0B1020] border border-slate-300 dark:border-[#24324D] text-slate-900 dark:text-[#F4F6FC] focus:outline-none focus:border-[#796BFF]"
                    >
                      {COLLAB_TYPES.map((ct) => (
                        <option key={ct} value={ct}>
                          {ct}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div>
                  <label htmlFor="ob-needs" className="block text-xs font-medium text-slate-700 dark:text-[#9AA8BD] mb-1.5">
                    What are you looking for right now? (comma-separated)
                  </label>
                  <input
                    id="ob-needs"
                    type="text"
                    value={lookingForText}
                    onChange={(e) => setLookingForText(e.target.value)}
                    placeholder="e.g., UI/UX Design, SQL Tutoring, Video Editing, Growth Marketing"
                    className="w-full px-3.5 py-2.5 text-sm rounded-lg bg-slate-50 dark:bg-[#0B1020] border border-slate-300 dark:border-[#24324D] text-slate-900 dark:text-[#F4F6FC] focus:outline-none focus:border-[#796BFF]"
                  />
                  <p className="text-[11px] text-slate-500 dark:text-[#9AA8BD] mt-1.5">
                    Adding what you need lets NEXORA match you with complementary builders and circular exchanges right away.
                  </p>
                </div>
              </div>
            )}

            <div className="flex items-center justify-between gap-3 mt-8 pt-6 border-t border-slate-200 dark:border-[#24324D]">
              {step > 1 ? (
                <button
                  type="button"
                  onClick={() => setStep((s) => s - 1)}
                  className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium rounded-lg border border-slate-200 dark:border-[#24324D] text-slate-700 dark:text-[#9AA8BD] hover:text-slate-900 dark:hover:text-[#F4F6FC] whitespace-nowrap"
                >
                  <ArrowLeft className="w-4 h-4" />
                  <span>Back</span>
                </button>
              ) : (
                <span className="text-xs text-slate-500 dark:text-[#9AA8BD]">
                  You can update all details later in Portfolio & Settings.
                </span>
              )}

              {step < 3 ? (
                <button
                  type="button"
                  onClick={() => setStep((s) => s + 1)}
                  className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium rounded-lg bg-[#796BFF] hover:bg-[#6A5AEF] text-white transition-colors whitespace-nowrap"
                >
                  <span>Continue</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              ) : (
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => saveProfile(true)}
                  className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium rounded-lg bg-[#35C9B5] hover:bg-[#2BB5A2] text-[#0B1020] transition-colors disabled:opacity-60 whitespace-nowrap"
                >
                  <Check className="w-4 h-4" />
                  <span>{saving ? 'Saving Profile...' : 'Complete Setup & Open Dashboard'}</span>
                </button>
              )}
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
