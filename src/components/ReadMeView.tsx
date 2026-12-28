import React, { useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  ChevronDown,
  ChevronUp,
  Moon,
  Sun,
} from 'lucide-react';
import { NexoraLogo } from './NexoraBrand';
import type { NavTab } from '../types';

interface ReadMeViewProps {
  standalone?: boolean;
  theme?: 'dark' | 'light';
  onToggleTheme?: () => void;
  onBackToAuth?: () => void;
  onNavigate?: (tab: NavTab) => void;
}

const GETTING_STARTED_STEPS: {
  num: string;
  title: string;
  summary: string;
  actionLabel: string;
  tab: NavTab;
}[] = [
  {
    num: '01',
    title: 'Set up your portfolio',
    summary:
      'Add the skills you already have, list any services you can offer, and link one or two past projects. This tells the rest of the community what you bring to a team.',
    actionLabel: 'Open My Portfolio',
    tab: 'portfolio',
  },
  {
    num: '02',
    title: 'Check what your project is missing',
    summary:
      'Write a short description of something you want to build. NEXORA breaks down the needed skills, checks them against your portfolio, and highlights only the gaps you still need to fill.',
    actionLabel: 'Open Project Skill Finder',
    tab: 'create-opportunity',
  },
  {
    num: '03',
    title: 'Pick top-rated people for each gap',
    summary:
      'For every missing skill, you will see real community members sorted by their rating and portfolio match. Open anyone’s profile to read their reviews or send a message directly.',
    actionLabel: 'Browse Matches',
    tab: 'matches',
  },
  {
    num: '04',
    title: 'Try a 3+ person skill swap',
    summary:
      'When two people do not have an exact one-to-one trade, Skill Exchanges links three or more people in a closed circle so everyone gives a skill they know and gets back what they need.',
    actionLabel: 'Explore Skill Exchanges',
    tab: 'exchanges',
  },
  {
    num: '05',
    title: 'Agree on scope and stay in touch',
    summary:
      'Send a collaboration invite with clear deliverables, track active requests in Collaborations, chat in Messages, and leave a rating once the work is done.',
    actionLabel: 'Open Collaborations',
    tab: 'collaborations',
  },
];

const FEATURE_SECTIONS: {
  title: string;
  meta: string;
  body: string;
  details: string[];
}[] = [
  {
    title: 'Project Skill Finder',
    meta: 'Project & Post · Missing Skill Filter',
    body: 'Instead of guessing who to hire or ask for help, paste a short summary of your project idea. NEXORA lists the practical skills needed, marks which ones your portfolio already covers, and filters down to the missing skills along with the highest-rated people who can help.',
    details: [
      'Separates skills you already have from skills missing from your portfolio.',
      'Ranks suggested collaborators by member rating, review count, and skill relevance.',
      'Lets you turn your project gaps straight into a live community post in one click.',
    ],
  },
  {
    title: 'Two-Way Matches',
    meta: 'Matches · Transparent Fit Breakdown',
    body: 'Every match card shows four plain numbers so you always understand why someone is recommended: Skill Match, Two-Way Fit, Shared Field, and Work Style. You can also open a quick two-sentence summary in everyday language before reaching out.',
    details: [
      'Highlights exactly how they can help you and how you can help them.',
      'Filters by category, minimum match score, or search keyword.',
      'Lets you inspect full portfolios and past project links before sending an invite.',
    ],
  },
  {
    title: 'Group Skill Exchanges',
    meta: 'Skill Exchanges · 3 to 6 Member Loops',
    body: 'Sometimes Person A needs design help, Person B needs a promotional video, and Person C needs Python code. Group Skill Exchanges finds these multi-person circles automatically so everyone contributes their strength and gets their own need solved.',
    details: [
      'Visual diagram showing who gives what to whom around the circle.',
      'Propose a group agreement and track each member’s acceptance status.',
      'Works for 3-person, 4-person, and larger creative or technical teams.',
    ],
  },
  {
    title: 'Portfolios, Reviews & Direct Chat',
    meta: 'My Portfolio · Messages · Settings',
    body: 'Keep your skills, work samples, and services updated in one clean profile. Built-in messaging, notifications, and safety controls (including blocking and reporting) keep collaboration straightforward and organized.',
    details: [
      'Add GitHub repositories or live demos to strengthen your profile.',
      'Switch between light and dark appearance anytime from the top bar or Settings.',
      'All accounts, posts, messages, and ratings save automatically between sessions.',
    ],
  },
];

const DEMO_PROFILES: {
  name: string;
  role: string;
  offers: string;
  needs: string;
  highlight: string;
}[] = [
  {
    name: 'Maya Lin',
    role: 'Student · Python & Applied AI',
    offers: 'Python Tutoring, Python, Machine Learning, FastAPI',
    needs: 'Video Editing, Product Launch Trailer',
    highlight: 'Great for testing Project Skill Finder and the 3-person swap',
  },
  {
    name: 'Devon Brooks',
    role: 'Creator · Video & Motion Graphics',
    offers: 'Video Editing, Motion Graphics, Storyboarding',
    needs: 'Graphic Design, Brand Identity',
    highlight: 'Connects with Maya and Sofia in a 3-person skill loop',
  },
  {
    name: 'Sofia Alvarez',
    role: 'Designer · Brand & UI/UX',
    offers: 'Graphic Design, UI/UX Design, Brand Identity, Figma',
    needs: 'Python Tutoring, Data Analysis',
    highlight: 'Closes the 3-person loop by needing Python tutoring',
  },
  {
    name: 'Arjun Patel',
    role: 'Developer · SQL & Backend Systems',
    offers: 'SQL, PostgreSQL, Data Pipelines, Node.js',
    needs: 'Growth Marketing, SEO',
    highlight: 'Starts the 4-person group swap with Claire, Kenji, and Elena',
  },
  {
    name: 'Claire Moreau',
    role: 'Entrepreneur · Growth & GTM',
    offers: 'Growth Marketing, SEO, Pitch Deck Strategy',
    needs: 'Web Development, React Frontend',
    highlight: 'Connects marketing strategy with engineering in the 4-person swap',
  },
];

const TECH_STACK: {
  layer: string;
  tools: string;
  role: string;
}[] = [
  {
    layer: 'Frontend',
    tools: 'React 19, TypeScript, Vite 8',
    role: 'Runs the responsive workspace, navigation, forms, and interactive views.',
  },
  {
    layer: 'Styling & Motion',
    tools: 'Tailwind CSS v4, Lucide Icons, Motion',
    role: 'Handles the light and dark color themes, spacing, icons, and smooth transitions.',
  },
  {
    layer: 'Backend Server',
    tools: 'Node.js, Express, TypeScript',
    role: 'Serves all API routes for authentication, portfolios, matches, chat, and collaborations.',
  },
  {
    layer: 'Database',
    tools: 'SQLite (better-sqlite3)',
    role: 'Stores accounts, sessions, skills, projects, posts, reviews, messages, and skill swaps locally.',
  },
  {
    layer: 'AI Assistance',
    tools: 'Google Gemini API (@google/genai)',
    role: 'Breaks project descriptions into required skills, drafts post details, and writes short match summaries on the server.',
  },
  {
    layer: 'Matching & Swaps',
    tools: 'Custom TypeScript Engine',
    role: 'Compares project needs against your portfolio, ranks best-rated members, and finds 3 to 6 person skill-swap loops.',
  },
];

const FAQ_ITEMS: { q: string; a: string }[] = [
  {
    q: 'How does the Project Skill Finder know which skills I am missing?',
    a: 'It reads your project description to list the practical skills required, then checks that list against every skill, service, and project technology saved in your My Portfolio page. Anything already covered is marked as yours, and only the uncovered skills are filtered for collaborator suggestions.',
  },
  {
    q: 'How are people ranked for my missing skills?',
    a: 'Members who offer a matching skill are sorted first by their average community rating and number of completed reviews, then by how closely their skill matches what your project needs. You can click any person to view their full portfolio before sending a message or invite.',
  },
  {
    q: 'Can I test the full platform without filling everything out from scratch?',
    a: 'Yes. On the Sign In screen, pick any sample demo profile (Maya Lin, Devon Brooks, Sofia Alvarez, Arjun Patel, Claire Moreau, Kenji Sato, or Elena Rostova) to explore in one click. You can also switch between demo accounts from the top bar while signed in.',
  },
  {
    q: 'How do 3+ person skill swaps actually start?',
    a: 'Open Skill Exchanges to see active loops that include your account. Click any loop to view who gives what to whom, then select Start This Skill Swap. Every member in the circle receives an invite in Collaborations to accept and confirm.',
  },
  {
    q: 'Can I switch between Light and Dark colors?',
    a: 'Yes. NEXORA opens in a crisp light theme by default. Click the moon or sun icon in the top bar (or visit Settings) anytime to switch between light and dark mode.',
  },
];

export function ReadMeView({
  standalone = false,
  theme = 'light',
  onToggleTheme,
  onBackToAuth,
  onNavigate,
}: ReadMeViewProps) {
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const [activeSection, setActiveSection] = useState<'all' | 'steps' | 'features' | 'stack' | 'demos' | 'faq'>('all');

  const content = (
    <div className="space-y-9">
      {/* Page Header */}
      <section className="rounded-sm bg-[#FFFDF9] dark:bg-[#1C1916] border border-[#D8D0C4] dark:border-[#3D362F] p-7 sm:p-9">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
          <div className="max-w-2xl space-y-3">
            <div className="flex items-center gap-2 text-xs text-[#787066] dark:text-[#A69D90]">
              <BookOpen className="w-3.5 h-3.5 text-[#C84B31] dark:text-[#5BA892]" />
              <span>NEXORA Guide</span>
              <span aria-hidden="true">·</span>
              <span>How Everything Works</span>
            </div>
            <h1 className="font-display text-2xl sm:text-3xl font-semibold tracking-tight text-[#171512] dark:text-[#F4EFE6] text-balance">
              Welcome to NEXORA — Read Me &amp; Quick Guide
            </h1>
            <p className="text-sm sm:text-[15px] text-[#5F594F] dark:text-[#A69D90] leading-relaxed">
              NEXORA helps students, developers, designers, creators, and independent builders turn complementary skills into real projects. Instead of cold networking, you share what you can do, spot the skills your project is missing, and team up with rated collaborators or multi-person skill swaps.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            {onNavigate && (
              <>
                <button
                  type="button"
                  onClick={() => onNavigate('create-opportunity')}
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#C84B31] hover:bg-[#AE3D26] dark:bg-[#C84B31] dark:hover:bg-[#AE3D26] text-white text-xs font-medium transition-colors whitespace-nowrap"
                >
                  <span>Try Project Skill Finder</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate('portfolio')}
                  className="px-4 py-2.5 rounded-lg border border-[#D8D0C4] dark:border-[#3D362F] text-xs font-medium text-[#3F3A33] dark:text-[#F4EFE6] hover:border-[#C84B31] transition-colors whitespace-nowrap"
                >
                  Edit My Portfolio
                </button>
              </>
            )}
            {standalone && onBackToAuth && (
              <button
                type="button"
                onClick={onBackToAuth}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#C84B31] hover:bg-[#AE3D26] dark:bg-[#C84B31] dark:hover:bg-[#AE3D26] text-white text-xs font-medium transition-colors whitespace-nowrap"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Back to Sign In</span>
              </button>
            )}
          </div>
        </div>

        {/* Section Filter Bar */}
        <div className="mt-7 pt-6 border-t border-[#D8D0C4] dark:border-[#352F29] flex flex-wrap items-center justify-between gap-4">
          <div className="inline-flex flex-wrap items-center gap-1 p-1 rounded-lg bg-[#ECE7DE] dark:bg-[#231F1B]">
            {(
              [
                { id: 'all', label: 'Full Guide' },
                { id: 'steps', label: 'Quick Start' },
                { id: 'features', label: 'Features' },
                { id: 'stack', label: 'Tech Stack' },
                { id: 'demos', label: 'Demo Accounts' },
                { id: 'faq', label: 'Common Questions' },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveSection(tab.id)}
                className={`px-3.5 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap ${
                  activeSection === tab.id
                    ? 'bg-[#FFFDF9] dark:bg-[#1C1916] text-[#171512] dark:text-[#F4EFE6] shadow-sm'
                    : 'text-[#5F594F] dark:text-[#A69D90] hover:text-[#171512] dark:hover:text-[#F4EFE6]'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <p className="text-xs text-[#787066] dark:text-[#A69D90]">
            5-minute walkthrough · Updated for the latest NEXORA workspace
          </p>
        </div>
      </section>

      {/* Step-by-Step Quick Start */}
      {(activeSection === 'all' || activeSection === 'steps') && (
        <section className="rounded-sm bg-[#FFFDF9] dark:bg-[#1C1916] border border-[#D8D0C4] dark:border-[#3D362F] p-7 sm:p-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 pb-6 border-b border-[#D8D0C4] dark:border-[#352F29]">
            <div>
              <h2 className="font-display text-lg font-semibold text-[#171512] dark:text-[#F4EFE6]">
                How to Get Started in Five Steps
              </h2>
              <p className="text-xs sm:text-sm text-[#787066] dark:text-[#A69D90] mt-1">
                Follow this simple path to go from an idea to a working team.
              </p>
            </div>
            <span className="text-xs font-mono tabular-nums text-[#787066] dark:text-[#A69D90]">
              5 steps
            </span>
          </div>

          <ol className="divide-y divide-[#E4DDD2] dark:divide-[#352F29]">
            {GETTING_STARTED_STEPS.map((step) => (
              <li
                key={step.num}
                className="py-6 first:pt-6 last:pb-1 flex flex-col md:flex-row md:items-center justify-between gap-5"
              >
                <div className="flex items-start gap-5 max-w-3xl">
                  <span className="font-mono tabular-nums text-sm font-semibold text-[#C84B31] dark:text-[#5BA892] pt-0.5 shrink-0">
                    {step.num}.
                  </span>
                  <div className="space-y-1.5">
                    <h3 className="text-sm sm:text-[15px] font-semibold text-[#171512] dark:text-[#F4EFE6]">
                      {step.title}
                    </h3>
                    <p className="text-xs sm:text-sm text-[#5F594F] dark:text-[#A69D90] leading-relaxed">
                      {step.summary}
                    </p>
                  </div>
                </div>

                {onNavigate && (
                  <button
                    type="button"
                    onClick={() => onNavigate(step.tab)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-[#D8D0C4] dark:border-[#3D362F] text-xs font-medium text-[#3F3A33] dark:text-[#F4EFE6] hover:border-[#C84B31] hover:text-[#C84B31] dark:hover:text-[#5BA892] transition-colors whitespace-nowrap shrink-0 self-start md:self-center"
                  >
                    <span>{step.actionLabel}</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                )}
              </li>
            ))}
          </ol>
        </section>
      )}

      {/* Core Features Breakdown */}
      {(activeSection === 'all' || activeSection === 'features') && (
        <section className="space-y-5">
          <div>
            <h2 className="font-display text-lg font-semibold text-[#171512] dark:text-[#F4EFE6]">
              What Each Area of NEXORA Does
            </h2>
            <p className="text-xs sm:text-sm text-[#787066] dark:text-[#A69D90] mt-1">
              A clear overview of the tools inside your workspace and when to use each one.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {FEATURE_SECTIONS.map((feat) => (
              <article
                key={feat.title}
                className="rounded-sm bg-[#FFFDF9] dark:bg-[#1C1916] border border-[#D8D0C4] dark:border-[#3D362F] p-7 flex flex-col justify-between gap-5"
              >
                <div className="space-y-2.5">
                  <p className="text-xs text-[#787066] dark:text-[#A69D90]">{feat.meta}</p>
                  <h3 className="font-display text-base font-semibold text-[#171512] dark:text-[#F4EFE6]">
                    {feat.title}
                  </h3>
                  <p className="text-xs sm:text-sm text-[#5F594F] dark:text-[#A69D90] leading-relaxed">
                    {feat.body}
                  </p>
                </div>

                <ul className="pt-4 border-t border-[#D8D0C4] dark:border-[#352F29] space-y-2.5">
                  {feat.details.map((line) => (
                    <li
                      key={line}
                      className="text-xs text-[#5F594F] dark:text-[#A69D90] leading-relaxed flex items-start gap-2.5"
                    >
                      <span className="text-[#2A6F5E] dark:text-[#5BA892] font-semibold" aria-hidden="true">
                        —
                      </span>
                      <span>{line}</span>
                    </li>
                  ))}
                </ul>
              </article>
            ))}
          </div>
        </section>
      )}

      {/* Tech Stack */}
      {(activeSection === 'all' || activeSection === 'stack') && (
        <section className="rounded-sm bg-[#FFFDF9] dark:bg-[#1C1916] border border-[#D8D0C4] dark:border-[#3D362F] p-7 sm:p-8 space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 pb-5 border-b border-[#D8D0C4] dark:border-[#352F29]">
            <div>
              <h2 className="font-display text-lg font-semibold text-[#171512] dark:text-[#F4EFE6]">
                Project Tech Stack
              </h2>
              <p className="text-xs sm:text-sm text-[#787066] dark:text-[#A69D90] mt-1">
                The tools and libraries powering NEXORA from the browser interface to the database.
              </p>
            </div>
            <span className="text-xs font-mono tabular-nums text-[#787066] dark:text-[#A69D90]">
              6 layers
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse min-w-[640px]">
              <thead>
                <tr className="border-b border-[#D8D0C4] dark:border-[#352F29] text-xs font-medium text-[#787066] dark:text-[#A69D90]">
                  <th className="py-3 pr-4">Layer</th>
                  <th className="py-3 px-4">Technologies</th>
                  <th className="py-3 pl-4">What It Handles</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E4DDD2] dark:divide-[#352F29] text-xs sm:text-sm">
                {TECH_STACK.map((row) => (
                  <tr key={row.layer} className="align-top">
                    <td className="py-4 pr-4 font-semibold text-[#171512] dark:text-[#F4EFE6] whitespace-nowrap">
                      {row.layer}
                    </td>
                    <td className="py-4 px-4 font-medium text-[#C84B31] dark:text-[#E06348]">
                      {row.tools}
                    </td>
                    <td className="py-4 pl-4 text-xs sm:text-sm text-[#5F594F] dark:text-[#A69D90] leading-relaxed">
                      {row.role}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* Example 3-Person Swap & Sample Demo Accounts */}
      {(activeSection === 'all' || activeSection === 'demos') && (
        <section className="rounded-sm bg-[#FFFDF9] dark:bg-[#1C1916] border border-[#D8D0C4] dark:border-[#3D362F] p-7 sm:p-8 space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 pb-5 border-b border-[#D8D0C4] dark:border-[#352F29]">
            <div>
              <h2 className="font-display text-lg font-semibold text-[#171512] dark:text-[#F4EFE6]">
                Sample Accounts for Quick Testing
              </h2>
              <p className="text-xs sm:text-sm text-[#787066] dark:text-[#A69D90] mt-1">
                Every demo profile comes with realistic skills, work samples, reviews, and active skill swaps so you can explore right away.
              </p>
            </div>
            <span className="text-xs text-[#787066] dark:text-[#A69D90]">
              One-click access on Sign In
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse min-w-[640px]">
              <thead>
                <tr className="border-b border-[#D8D0C4] dark:border-[#352F29] text-xs font-medium text-[#787066] dark:text-[#A69D90]">
                  <th className="py-3 pr-4">Member</th>
                  <th className="py-3 px-4">Can Offer</th>
                  <th className="py-3 px-4">Looking For</th>
                  <th className="py-3 pl-4">Best For Trying</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E4DDD2] dark:divide-[#352F29] text-xs sm:text-sm">
                {DEMO_PROFILES.map((demo) => (
                  <tr key={demo.name} className="align-top">
                    <td className="py-4 pr-4">
                      <p className="font-semibold text-[#171512] dark:text-[#F4EFE6]">{demo.name}</p>
                      <p className="text-xs text-[#787066] dark:text-[#A69D90] mt-0.5">{demo.role}</p>
                    </td>
                    <td className="py-4 px-4 text-[#3F3A33] dark:text-[#D5DFEE]">{demo.offers}</td>
                    <td className="py-4 px-4 text-[#3F3A33] dark:text-[#D5DFEE]">{demo.needs}</td>
                    <td className="py-4 pl-4 text-xs text-[#787066] dark:text-[#A69D90] leading-relaxed">
                      {demo.highlight}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* Frequently Asked Questions */}
      {(activeSection === 'all' || activeSection === 'faq') && (
        <section className="rounded-sm bg-[#FFFDF9] dark:bg-[#1C1916] border border-[#D8D0C4] dark:border-[#3D362F] p-7 sm:p-8">
          <div className="pb-5 border-b border-[#D8D0C4] dark:border-[#352F29]">
            <h2 className="font-display text-lg font-semibold text-[#171512] dark:text-[#F4EFE6]">
              Common Questions
            </h2>
            <p className="text-xs sm:text-sm text-[#787066] dark:text-[#A69D90] mt-1">
              Quick answers about portfolios, project skill checks, ratings, and group swaps.
            </p>
          </div>

          <div className="divide-y divide-[#E4DDD2] dark:divide-[#352F29]">
            {FAQ_ITEMS.map((item, idx) => {
              const isOpen = openFaq === idx;
              return (
                <div key={item.q} className="py-4">
                  <button
                    type="button"
                    onClick={() => setOpenFaq(isOpen ? null : idx)}
                    className="w-full flex items-center justify-between gap-4 text-left py-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C84B31]/40 rounded-md"
                    aria-expanded={isOpen}
                  >
                    <span className="text-sm font-medium text-[#171512] dark:text-[#F4EFE6]">
                      {item.q}
                    </span>
                    {isOpen ? (
                      <ChevronUp className="w-4 h-4 text-[#8E8579] shrink-0" />
                    ) : (
                      <ChevronDown className="w-4 h-4 text-[#8E8579] shrink-0" />
                    )}
                  </button>
                  {isOpen && (
                    <p className="mt-3 text-xs sm:text-sm text-[#5F594F] dark:text-[#A69D90] leading-relaxed max-w-3xl">
                      {item.a}
                    </p>
                  )}
                </div>
              );
            })}
          </div>
        </section>
      )}
    </div>
  );

  if (!standalone) {
    return content;
  }

  return (
    <div className="min-h-screen bg-[#F5F2EC] dark:bg-[#13110F] text-[#171512] dark:text-[#F4EFE6]">
      <header className="h-16 px-5 sm:px-10 flex items-center justify-between gap-6 border-b border-[#D8D0C4] dark:border-[#352F29] bg-[#FFFDF9]/95 dark:bg-[#1C1916]/95 backdrop-blur sticky top-0 z-30">
        <button
          type="button"
          onClick={onBackToAuth}
          className="focus:outline-none whitespace-nowrap shrink-0"
        >
          <NexoraLogo />
        </button>

        <div className="flex items-center gap-3 shrink-0">
          {onToggleTheme && (
            <button
              type="button"
              onClick={onToggleTheme}
              className="p-2.5 rounded-lg border border-[#D8D0C4] dark:border-[#3D362F] text-[#5F594F] dark:text-[#A69D90] hover:text-[#171512] dark:hover:text-[#F4EFE6] hover:bg-[#F5F2EC] dark:hover:bg-[#231F1B] transition-colors"
              aria-label="Toggle color theme"
            >
              {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>
          )}
          {onBackToAuth && (
            <button
              type="button"
              onClick={onBackToAuth}
              className="px-4 py-2 rounded-lg bg-[#C84B31] hover:bg-[#AE3D26] dark:bg-[#C84B31] dark:hover:bg-[#AE3D26] text-white text-xs font-medium transition-colors whitespace-nowrap shrink-0"
            >
              Sign In
            </button>
          )}
        </div>
      </header>

      <main className="w-full max-w-[1160px] mx-auto px-5 sm:px-10 py-10">
        {content}
      </main>
    </div>
  );
}
