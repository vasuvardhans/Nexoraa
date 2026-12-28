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
    <div className="min-h-screen bg-[#F5F2EC] dark:bg-[#13110F] text-[#171512] dark:text-[#F4EFE6] flex flex-col">
      <header className="flex items-center justify-between px-6 sm:px-10 py-5 border-b border-[#D8D0C4] dark:border-[#352F29] bg-[#FFFDF9] dark:bg-[#1C1916]">
        <NexoraLogo />
        <div className="flex items-center gap-4 text-xs text-[#787066] dark:text-[#A69D90]">
          <span className="font-mono tabular-nums">Step {step} of 3</span>
          <button
            type="button"
            disabled={saving}
            onClick={() => saveProfile(true)}
            className="text-[#C84B31] dark:text-[#E06348] hover:underline font-medium whitespace-nowrap"
          >
            Skip optional details
          </button>
        </div>
      </header>

      <main className="flex-1 flex items-center justify-center p-6 sm:p-12">
        <div className="w-full max-w-2xl">
          <div className="mb-9">
            <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#171512] dark:text-[#F4EFE6]">
              Welcome to NEXORA! Let’s set up your profile.
            </h1>
            <p className="text-sm text-[#5F594F] dark:text-[#A69D90] mt-2 leading-relaxed">
              Share a few details about what you do and what you are looking to build so others can easily work with you.
            </p>
            <div className="mt-5 h-1.5 w-full rounded-full bg-[#E2DBD0] dark:bg-[#231F1B] overflow-hidden">
              <div
                className="h-full bg-[#C84B31] dark:bg-[#C84B31] transition-all duration-300"
                style={{ width: `${progressPct}%` }}
              />
            </div>
          </div>

          <div className="rounded-sm bg-[#FFFDF9] dark:bg-[#1C1916] border border-[#D8D0C4] dark:border-[#3D362F] p-7 sm:p-9">
            {step === 1 && (
              <div className="space-y-5">
                <div className="flex items-center gap-4 pb-5 border-b border-[#D8D0C4] dark:border-[#3D362F]">
                  <UserAvatar name={fullName || user.full_name} avatarUrl={avatarUrl} size="xl" />
                  <div className="flex-1">
                    <label htmlFor="ob-avatar" className="block text-xs font-medium text-[#3F3A33] dark:text-[#A69D90] mb-1">
                      Profile picture URL (optional)
                    </label>
                    <input
                      id="ob-avatar"
                      type="url"
                      value={avatarUrl}
                      onChange={(e) => setAvatarUrl(e.target.value)}
                      placeholder="https://example.com/photo.jpg (leave blank for monogram)"
                      className="w-full px-3.5 py-2 text-sm rounded-lg bg-[#F5F2EC] dark:bg-[#13110F] border border-[#C9BFB0] dark:border-[#3D362F] text-[#171512] dark:text-[#F4EFE6] focus:outline-none focus:border-[#C84B31]"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label htmlFor="ob-name" className="block text-xs font-medium text-[#3F3A33] dark:text-[#A69D90] mb-1.5">
                      Full name
                    </label>
                    <input
                      id="ob-name"
                      type="text"
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      className="w-full px-3.5 py-2.5 text-sm rounded-lg bg-[#F5F2EC] dark:bg-[#13110F] border border-[#C9BFB0] dark:border-[#3D362F] text-[#171512] dark:text-[#F4EFE6] focus:outline-none focus:border-[#C84B31]"
                    />
                  </div>
                  <div>
                    <label htmlFor="ob-location" className="block text-xs font-medium text-[#3F3A33] dark:text-[#A69D90] mb-1.5">
                      Location
                    </label>
                    <input
                      id="ob-location"
                      type="text"
                      value={location}
                      onChange={(e) => setLocation(e.target.value)}
                      placeholder="San Francisco, CA / Remote"
                      className="w-full px-3.5 py-2.5 text-sm rounded-lg bg-[#F5F2EC] dark:bg-[#13110F] border border-[#C9BFB0] dark:border-[#3D362F] text-[#171512] dark:text-[#F4EFE6] focus:outline-none focus:border-[#C84B31]"
                    />
                  </div>
                </div>

                <div>
                  <label htmlFor="ob-headline" className="block text-xs font-medium text-[#3F3A33] dark:text-[#A69D90] mb-1.5">
                    Professional headline
                  </label>
                  <input
                    id="ob-headline"
                    type="text"
                    value={headline}
                    onChange={(e) => setHeadline(e.target.value)}
                    placeholder="e.g., Full-Stack Python Developer & AI Builder"
                    className="w-full px-3.5 py-2.5 text-sm rounded-lg bg-[#F5F2EC] dark:bg-[#13110F] border border-[#C9BFB0] dark:border-[#3D362F] text-[#171512] dark:text-[#F4EFE6] focus:outline-none focus:border-[#C84B31]"
                  />
                </div>

                <div>
                  <label htmlFor="ob-prof" className="block text-xs font-medium text-[#3F3A33] dark:text-[#A69D90] mb-1.5">
                    Education or profession
                  </label>
                  <input
                    id="ob-prof"
                    type="text"
                    value={profession}
                    onChange={(e) => setProfession(e.target.value)}
                    placeholder="e.g., Computer Science Student / Product Designer"
                    className="w-full px-3.5 py-2.5 text-sm rounded-lg bg-[#F5F2EC] dark:bg-[#13110F] border border-[#C9BFB0] dark:border-[#3D362F] text-[#171512] dark:text-[#F4EFE6] focus:outline-none focus:border-[#C84B31]"
                  />
                </div>
              </div>
            )}

            {step === 2 && (
              <div className="space-y-5">
                <div>
                  <label htmlFor="ob-bio" className="block text-xs font-medium text-[#3F3A33] dark:text-[#A69D90] mb-1.5">
                    Short biography
                  </label>
                  <textarea
                    id="ob-bio"
                    rows={4}
                    value={bio}
                    onChange={(e) => setBio(e.target.value)}
                    placeholder="Describe what you build, what you enjoy teaching or offering, and the kinds of collaborations that excite you."
                    className="w-full px-3.5 py-2.5 text-sm rounded-lg bg-[#F5F2EC] dark:bg-[#13110F] border border-[#C9BFB0] dark:border-[#3D362F] text-[#171512] dark:text-[#F4EFE6] focus:outline-none focus:border-[#C84B31]"
                  />
                </div>

                <div>
                  <label htmlFor="ob-interests" className="block text-xs font-medium text-[#3F3A33] dark:text-[#A69D90] mb-1.5">
                    Areas of interest (comma-separated)
                  </label>
                  <input
                    id="ob-interests"
                    type="text"
                    value={interestsText}
                    onChange={(e) => setInterestsText(e.target.value)}
                    placeholder="AI Products, UI Design, Open Source, Filmmaking"
                    className="w-full px-3.5 py-2.5 text-sm rounded-lg bg-[#F5F2EC] dark:bg-[#13110F] border border-[#C9BFB0] dark:border-[#3D362F] text-[#171512] dark:text-[#F4EFE6] focus:outline-none focus:border-[#C84B31]"
                  />
                </div>

                <div>
                  <label htmlFor="ob-langs" className="block text-xs font-medium text-[#3F3A33] dark:text-[#A69D90] mb-1.5">
                    Languages (comma-separated)
                  </label>
                  <input
                    id="ob-langs"
                    type="text"
                    value={languagesText}
                    onChange={(e) => setLanguagesText(e.target.value)}
                    placeholder="English, Spanish"
                    className="w-full px-3.5 py-2.5 text-sm rounded-lg bg-[#F5F2EC] dark:bg-[#13110F] border border-[#C9BFB0] dark:border-[#3D362F] text-[#171512] dark:text-[#F4EFE6] focus:outline-none focus:border-[#C84B31]"
                  />
                </div>
              </div>
            )}

            {step === 3 && (
              <div className="space-y-5">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label htmlFor="ob-exp" className="block text-xs font-medium text-[#3F3A33] dark:text-[#A69D90] mb-1.5">
                      Experience level
                    </label>
                    <select
                      id="ob-exp"
                      value={experienceLevel}
                      onChange={(e) => setExperienceLevel(e.target.value)}
                      className="w-full px-3.5 py-2.5 text-sm rounded-lg bg-[#F5F2EC] dark:bg-[#13110F] border border-[#C9BFB0] dark:border-[#3D362F] text-[#171512] dark:text-[#F4EFE6] focus:outline-none focus:border-[#C84B31]"
                    >
                      {EXPERIENCE_LEVELS.map((lvl) => (
                        <option key={lvl} value={lvl}>
                          {lvl}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label htmlFor="ob-collab" className="block text-xs font-medium text-[#3F3A33] dark:text-[#A69D90] mb-1.5">
                      Preferred collaboration type
                    </label>
                    <select
                      id="ob-collab"
                      value={preferredCollab}
                      onChange={(e) => setPreferredCollab(e.target.value)}
                      className="w-full px-3.5 py-2.5 text-sm rounded-lg bg-[#F5F2EC] dark:bg-[#13110F] border border-[#C9BFB0] dark:border-[#3D362F] text-[#171512] dark:text-[#F4EFE6] focus:outline-none focus:border-[#C84B31]"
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
                  <label htmlFor="ob-needs" className="block text-xs font-medium text-[#3F3A33] dark:text-[#A69D90] mb-1.5">
                    What are you looking for right now? (comma-separated)
                  </label>
                  <input
                    id="ob-needs"
                    type="text"
                    value={lookingForText}
                    onChange={(e) => setLookingForText(e.target.value)}
                    placeholder="e.g., UI/UX Design, SQL Tutoring, Video Editing, Growth Marketing"
                    className="w-full px-3.5 py-2.5 text-sm rounded-lg bg-[#F5F2EC] dark:bg-[#13110F] border border-[#C9BFB0] dark:border-[#3D362F] text-[#171512] dark:text-[#F4EFE6] focus:outline-none focus:border-[#C84B31]"
                  />
                  <p className="text-[11px] text-[#787066] dark:text-[#A69D90] mt-1.5">
                    Adding what you need lets NEXORA match you with complementary builders and circular exchanges right away.
                  </p>
                </div>
              </div>
            )}

            <div className="flex items-center justify-between gap-3 mt-8 pt-6 border-t border-[#D8D0C4] dark:border-[#3D362F]">
              {step > 1 ? (
                <button
                  type="button"
                  onClick={() => setStep((s) => s - 1)}
                  className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium rounded-lg border border-[#D8D0C4] dark:border-[#3D362F] text-[#3F3A33] dark:text-[#A69D90] hover:text-[#171512] dark:hover:text-[#F4EFE6] whitespace-nowrap"
                >
                  <ArrowLeft className="w-4 h-4" />
                  <span>Back</span>
                </button>
              ) : (
                <span className="text-xs text-[#787066] dark:text-[#A69D90]">
                  You can update all details later in Portfolio & Settings.
                </span>
              )}

              {step < 3 ? (
                <button
                  type="button"
                  onClick={() => setStep((s) => s + 1)}
                  className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium rounded-lg bg-[#C84B31] hover:bg-[#AE3D26] text-white transition-colors whitespace-nowrap"
                >
                  <span>Continue</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              ) : (
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => saveProfile(true)}
                  className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium rounded-lg bg-[#5BA892] hover:bg-[#2BB5A2] text-[#13110F] transition-colors disabled:opacity-60 whitespace-nowrap"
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
