# NEXORA

**Beyond Networking. Into Opportunity.**

NEXORA is a skill-sharing and project collaboration platform built for students, developers, designers, freelancers, creators, and small teams. It helps you see what skills a project needs, spot what is missing from your own portfolio, connect with top-rated collaborators, and form 3+ person skill swaps.

## Core Features

- **Accounts & Onboarding**: Email sign-up and sign-in with password hashing, guided profile setup, and one-click sample demo accounts for quick testing.
- **My Portfolio**: Add your skills with experience levels, list services you can offer, showcase past projects with links, and collect reviews from collaborators.
- **Project Skill Finder**: Describe any project you want to build. NEXORA lists the required skills, checks which ones your portfolio already covers, filters down to your missing skills, and suggests top-rated members who can help with each gap.
- **Two-Way Matches**: Browse recommended collaborators ranked by Skill Match, Two-Way Fit, Shared Field, and Work Style, with plain-language summaries of why you fit well together.
- **Group Skill Exchanges**: Discover multi-person skill swap loops (3 to 6 members) where everyone contributes a strength and gets back the help they need.
- **Collaborations, Messaging & Notifications**: Send collaboration invites, approve group swaps, chat directly with teammates, and stay updated with live unread counters.
- **Light & Dark Theme + In-App Read Me**: Clean light theme by default with a built-in dark theme toggle and an in-app Read Me guide accessible from both the Sign In screen and the main sidebar.

## Tech Stack

| Layer | Technologies Used |
| :--- | :--- |
| **Frontend** | React 19, TypeScript, Vite 8, Tailwind CSS v4, Lucide React, Motion |
| **Backend** | Node.js, Express, TypeScript (`tsx`) |
| **Database** | SQLite via `better-sqlite3` (persistent local database for users, sessions, portfolios, posts, messages, reviews, and exchanges) |
| **AI Integration** | Server-side Google Gemini API (`@google/genai` with `gemini-4-hydrogen` and `gemini-3.5-flash-lite` fallback), plus optional Groq API backup |
| **Matching & Exchange Logic** | Custom TypeScript scoring for skill overlap, portfolio gap filtering, top-rated member ranking, and 3–6 person skill-swap loop discovery |
| **Authentication & Security** | Scrypt password hashing with random salts, session tokens, input validation, and block/report safety controls |

## Getting Started

1. Install dependencies:
   ```bash
   npm install
   ```
2. Configure environment variables in `.env` (see `.env.example` for `GEMINI_API_KEY` and `APP_URL`).
3. Start the development server on port `3000`:
   ```bash
   npm run dev
   ```
4. Build for production:
   ```bash
   npm run build
   ```

## Sample Demo Accounts

You can test every workflow right away from the Sign In screen using any of the pre-loaded demo profiles:

- **Maya Chen** (`maya@demo.nexora.ai`) — Python & FastAPI developer looking for UI/UX Design
- **Elena Rostova** (`elena@demo.nexora.ai`) — Product Designer looking for Video Editing
- **Lucas Vance** (`lucas@demo.nexora.ai`) — Video & Motion Creator looking for Python automation
- **Arjun Patel** (`arjun@demo.nexora.ai`) — React & SQL developer looking for SEO & Growth Marketing
