import { db, ensureSkill, normalizeSkillLabel } from './db.ts';
import { hashPassword, evaluateUserVerification } from './auth.ts';

interface DemoSeedUser {
  email: string;
  fullName: string;
  category: string;
  headline: string;
  location: string;
  profession: string;
  bio: string;
  interests: string[];
  experienceLevel: string;
  languages: string[];
  preferredCollaborationType: string;
  lookingFor: string[];
  skills: { name: string; proficiency: string; years: number; domain: string }[];
  services: { title: string; description: string; category: string }[];
  projects: { title: string; description: string; technologies: string[]; projectUrl: string; githubUrl: string }[];
  opportunity: {
    title: string;
    description: string;
    skillsOffered: string[];
    skillsRequired: string[];
    resourcesOffered: string[];
    resourcesRequired: string[];
    objectives: string;
    category: string;
    experienceRequirement: string;
    collaborationType: string;
    expectedOutcome: string;
  };
}

const DEMO_USERS: DemoSeedUser[] = [
  // === 3-PERSON CIRCULAR EXCHANGE LOOP (Maya -> Sofia -> Devon -> Maya) ===
  {
    email: 'maya@demo.nexora.ai',
    fullName: 'Maya Lin',
    category: 'Student',
    headline: 'CS Graduate & Applied AI Engineer',
    location: 'San Francisco, CA',
    profession: 'Graduate Researcher in Machine Learning',
    bio: 'Building practical AI prototypes in Python and FastAPI. Love teaching Python fundamentals and data engineering to creative builders while collaborating on launch videos.',
    interests: ['AI Agents', 'Developer Tools', 'EdTech', 'Open Source'],
    experienceLevel: 'Intermediate',
    languages: ['English', 'Mandarin'],
    preferredCollaborationType: 'Skill Exchange',
    lookingFor: ['Video Editing', 'Product Launch Trailer', 'UI/UX Feedback'],
    skills: [
      { name: 'Python Tutoring', proficiency: 'Advanced', years: 4, domain: 'Engineering' },
      { name: 'Python', proficiency: 'Advanced', years: 4, domain: 'Engineering' },
      { name: 'Machine Learning', proficiency: 'Intermediate', years: 2.5, domain: 'AI & Data' },
      { name: 'FastAPI', proficiency: 'Intermediate', years: 2, domain: 'Engineering' },
    ],
    services: [
      {
        title: 'Python Tutoring',
        description: 'Structured 1-on-1 Python mentoring covering scripting, automation, APIs, and data analysis.',
        category: 'Education & Code',
      },
      {
        title: 'AI Prototype Engineering',
        description: 'Rapid Python backend prototyping and LLM workflow architecture.',
        category: 'Engineering',
      },
    ],
    projects: [
      {
        title: 'StudyPulse Semantic Summarizer',
        description: 'Open-source academic lecture indexing assistant built with Python, FastAPI, and vector search.',
        technologies: ['Python', 'FastAPI', 'SQLite', 'Embeddings'],
        projectUrl: 'https://studypulse.example.org',
        githubUrl: 'https://github.com/demo-nexora/studypulse',
      },
    ],
    opportunity: {
      title: 'Need Video Editing for AI Product Launch — Offering Python Tutoring',
      description: 'I am launching an open-source AI study assistant and need a sharp 90-second launch video edited. In exchange, I can provide personalized Python tutoring or build custom automation scripts.',
      skillsOffered: ['Python Tutoring', 'Python', 'Machine Learning'],
      skillsRequired: ['Video Editing', 'Motion Graphics'],
      resourcesOffered: ['Weekly 1-on-1 mentoring sessions', 'Curated Python curriculum'],
      resourcesRequired: ['Edited 90-second demo video', 'Clean motion titles'],
      objectives: 'Ship a compelling product demo video while helping another creator master Python.',
      category: 'AI & Media',
      experienceRequirement: 'Intermediate',
      collaborationType: 'Skill Exchange',
      expectedOutcome: 'Published launch video + 6 hours of hands-on Python tutoring',
    },
  },
  {
    email: 'devon@demo.nexora.ai',
    fullName: 'Devon Brooks',
    category: 'Creator',
    headline: 'Filmmaker, Video Editor & Motion Storyteller',
    location: 'Austin, TX',
    profession: 'Independent Video Producer',
    bio: 'I edit crisp product launch trailers, YouTube essays, and motion graphics for startups and indie creators. Looking for a designer to overhaul my studio brand identity.',
    interests: ['Storytelling', 'Motion Design', 'Creator Economy', 'SaaS Launches'],
    experienceLevel: 'Advanced',
    languages: ['English'],
    preferredCollaborationType: 'Skill Exchange',
    lookingFor: ['Graphic Design', 'Brand Identity', 'Thumbnail System'],
    skills: [
      { name: 'Video Editing', proficiency: 'Advanced', years: 6, domain: 'Media' },
      { name: 'Motion Graphics', proficiency: 'Advanced', years: 4.5, domain: 'Media' },
      { name: 'Storyboarding', proficiency: 'Intermediate', years: 3, domain: 'Media' },
    ],
    services: [
      {
        title: 'Video Editing',
        description: 'End-to-end pacing, color grading, sound design, and animated captions for product demos.',
        category: 'Media Production',
      },
      {
        title: 'Motion Graphics Package',
        description: 'Custom intro bumpers, lower thirds, and UI callout animations.',
        category: 'Media Production',
      },
    ],
    projects: [
      {
        title: 'LaunchReel SaaS Trailer Series',
        description: 'Series of 12 sub-2-minute launch trailers produced for early-stage developer tools.',
        technologies: ['DaVinci Resolve', 'After Effects', 'Sound Design'],
        projectUrl: 'https://launchreel.example.org',
        githubUrl: '',
      },
    ],
    opportunity: {
      title: 'Offering Pro Video Editing — Looking for Graphic Design & Brand Kit',
      description: 'Happy to edit a product trailer or YouTube feature in exchange for a cohesive brand identity, logo system, and graphic design templates for my production channel.',
      skillsOffered: ['Video Editing', 'Motion Graphics'],
      skillsRequired: ['Graphic Design', 'Brand Identity'],
      resourcesOffered: ['4K editing & color pipeline', 'Licensed audio stem library'],
      resourcesRequired: ['Brand guidelines', 'Editable Figma & vector graphics'],
      objectives: 'Refresh studio visual identity while elevating a partner project with broadcast-grade video.',
      category: 'Design & Media',
      experienceRequirement: 'Intermediate',
      collaborationType: 'Skill Exchange',
      expectedOutcome: 'Complete brand kit + finished 2-minute launch film',
    },
  },
  {
    email: 'sofia@demo.nexora.ai',
    fullName: 'Sofia Alvarez',
    category: 'Designer',
    headline: 'Brand & UI/UX Product Designer',
    location: 'Barcelona, Spain',
    profession: 'Senior Visual & Interface Designer',
    bio: 'Crafting minimalist brand systems, typography, and SaaS interfaces in Figma. Transitioning into creative coding and looking for structured Python tutoring.',
    interests: ['Design Systems', 'Typography', 'Creative Coding', 'Data Visualization'],
    experienceLevel: 'Advanced',
    languages: ['English', 'Spanish'],
    preferredCollaborationType: 'Skill Exchange',
    lookingFor: ['Python Tutoring', 'Data Analysis', 'Automation Scripts'],
    skills: [
      { name: 'Graphic Design', proficiency: 'Advanced', years: 5, domain: 'Design' },
      { name: 'UI/UX Design', proficiency: 'Advanced', years: 5, domain: 'Design' },
      { name: 'Brand Identity', proficiency: 'Advanced', years: 4, domain: 'Design' },
      { name: 'Figma', proficiency: 'Advanced', years: 5, domain: 'Design' },
    ],
    services: [
      {
        title: 'Graphic Design',
        description: 'Visual identity kits, social graphic systems, and editorial layouts.',
        category: 'Design',
      },
      {
        title: 'UI/UX Design',
        description: 'Interactive Figma prototypes, design tokens, and responsive SaaS layouts.',
        category: 'Design',
      },
    ],
    projects: [
      {
        title: 'Kinetix Design System',
        description: 'Multi-brand Figma token system and dark-mode UI kit used by 4 SaaS teams.',
        technologies: ['Figma', 'Design Tokens', 'Prototyping'],
        projectUrl: 'https://kinetix-ui.example.org',
        githubUrl: '',
      },
    ],
    opportunity: {
      title: 'Trading Graphic Design & Brand Identity for Python Tutoring',
      description: 'I design complete visual identities and Figma UI kits. I want to learn Python for data visualization and design automation with an experienced mentor.',
      skillsOffered: ['Graphic Design', 'UI/UX Design', 'Brand Identity'],
      skillsRequired: ['Python Tutoring', 'Python'],
      resourcesOffered: ['Figma component library', 'Vector brand assets'],
      resourcesRequired: ['Guided Python lessons', 'Code reviews on practice scripts'],
      objectives: 'Build fluency in Python scripting while delivering high-craft brand graphics.',
      category: 'Design & Education',
      experienceRequirement: 'Intermediate',
      collaborationType: 'Skill Exchange',
      expectedOutcome: 'Full brand visual system + practical Python proficiency',
    },
  },

  // === 4-PERSON CIRCULAR EXCHANGE LOOP (Arjun -> Elena -> Kenji -> Claire -> Arjun) ===
  {
    email: 'arjun@demo.nexora.ai',
    fullName: 'Arjun Patel',
    category: 'Developer',
    headline: 'Backend Systems & SQL Database Architect',
    location: 'Bengaluru, India',
    profession: 'Staff Backend Engineer',
    bio: 'Specialized in SQL performance tuning, PostgreSQL schemas, and Node.js APIs. Launching a developer analytics tool and seeking growth marketing expertise.',
    interests: ['Databases', 'Distributed Systems', 'SaaS Analytics', 'Developer Marketing'],
    experienceLevel: 'Advanced',
    languages: ['English', 'Hindi'],
    preferredCollaborationType: 'Project Collaboration',
    lookingFor: ['Growth Marketing', 'Go-to-Market Strategy', 'SEO'],
    skills: [
      { name: 'SQL', proficiency: 'Advanced', years: 7, domain: 'Engineering' },
      { name: 'PostgreSQL', proficiency: 'Advanced', years: 6, domain: 'Engineering' },
      { name: 'Data Pipelines', proficiency: 'Advanced', years: 5, domain: 'AI & Data' },
      { name: 'Node.js', proficiency: 'Advanced', years: 6, domain: 'Engineering' },
    ],
    services: [
      {
        title: 'SQL & Database Architecture',
        description: 'Schema design, query optimization, indexing audits, and reliable data pipelines.',
        category: 'Engineering',
      },
    ],
    projects: [
      {
        title: 'QueryLens Profiler',
        description: 'Zero-overhead SQL query plan analyzer for startup Postgres workloads.',
        technologies: ['PostgreSQL', 'SQL', 'TypeScript', 'Node.js'],
        projectUrl: 'https://querylens.example.org',
        githubUrl: 'https://github.com/demo-nexora/querylens',
      },
    ],
    opportunity: {
      title: 'SQL & Data Pipeline Architecture in Exchange for Growth Marketing',
      description: 'I can architect your SQL database or build automated reporting pipelines. Looking for someone experienced in growth marketing and launch positioning for my dev tool.',
      skillsOffered: ['SQL', 'PostgreSQL', 'Data Pipelines'],
      skillsRequired: ['Growth Marketing', 'SEO'],
      resourcesOffered: ['Database audit & migration scripts', 'Backend architecture review'],
      resourcesRequired: ['Launch campaign plan', 'Landing page conversion audit'],
      objectives: 'Grow developer adoption while giving a creator rock-solid data infrastructure.',
      category: 'Engineering & Growth',
      experienceRequirement: 'Intermediate',
      collaborationType: 'Project Collaboration',
      expectedOutcome: 'Optimized SQL pipeline + actionable 60-day growth playbook',
    },
  },
  {
    email: 'claire@demo.nexora.ai',
    fullName: 'Claire Moreau',
    category: 'Entrepreneur',
    headline: 'Growth Strategist & SaaS Go-To-Market Advisor',
    location: 'London, UK',
    profession: 'Founder & Growth Consultant',
    bio: 'Helped 15+ B2B startups sharpen positioning, SEO, and launch funnels. Currently building an interactive resource hub and need React web development help.',
    interests: ['B2B Growth', 'Product Positioning', 'Content Strategy', 'Community'],
    experienceLevel: 'Advanced',
    languages: ['English', 'French'],
    preferredCollaborationType: 'Project Collaboration',
    lookingFor: ['Web Development', 'React Frontend', 'TypeScript'],
    skills: [
      { name: 'Growth Marketing', proficiency: 'Advanced', years: 6, domain: 'Business' },
      { name: 'SEO', proficiency: 'Advanced', years: 5, domain: 'Business' },
      { name: 'Pitch Deck Strategy', proficiency: 'Advanced', years: 5, domain: 'Business' },
    ],
    services: [
      {
        title: 'Growth Marketing',
        description: 'Go-to-market strategy, conversion copywriting, SEO audits, and launch campaigns.',
        category: 'Marketing & Growth',
      },
    ],
    projects: [
      {
        title: 'SeedStage GTM Playbook',
        description: 'Interactive launch framework used by 40+ accelerator cohorts across Europe.',
        technologies: ['SEO', 'Analytics', 'Copywriting'],
        projectUrl: 'https://seedstage-gtm.example.org',
        githubUrl: '',
      },
    ],
    opportunity: {
      title: 'Growth Marketing Strategy Offered — Seeking React Web Development',
      description: 'Looking for a web developer to build a clean responsive React portal for my startup playbook. Offering a complete growth marketing and SEO roadmap in return.',
      skillsOffered: ['Growth Marketing', 'SEO', 'Pitch Deck Strategy'],
      skillsRequired: ['Web Development', 'React Frontend'],
      resourcesOffered: ['Full GTM & SEO audit', 'Conversion copy templates'],
      resourcesRequired: ['Responsive React web app', 'Clean deployment setup'],
      objectives: 'Launch interactive web portal while accelerating a technical founder’s user acquisition.',
      category: 'Marketing & Web',
      experienceRequirement: 'Intermediate',
      collaborationType: 'Project Collaboration',
      expectedOutcome: 'Live React web app + complete B2B growth roadmap',
    },
  },
  {
    email: 'kenji@demo.nexora.ai',
    fullName: 'Kenji Sato',
    category: 'Freelancer',
    headline: 'Full-Stack React & TypeScript Developer',
    location: 'Tokyo, Japan',
    profession: 'Independent Software Engineer',
    bio: 'Building fast, accessible React and TypeScript web applications. Designing a hardware desk-accessory side brand and looking for crisp product photography.',
    interests: ['Frontend Architecture', 'Industrial Design', 'Minimalist Hardware', 'Web Performance'],
    experienceLevel: 'Advanced',
    languages: ['English', 'Japanese'],
    preferredCollaborationType: 'Skill Exchange',
    lookingFor: ['Product Photography', '3D Visuals', 'Studio Art Direction'],
    skills: [
      { name: 'Web Development', proficiency: 'Advanced', years: 6, domain: 'Engineering' },
      { name: 'React Frontend', proficiency: 'Advanced', years: 5, domain: 'Engineering' },
      { name: 'TypeScript', proficiency: 'Advanced', years: 5, domain: 'Engineering' },
    ],
    services: [
      {
        title: 'Web Development',
        description: 'Production-grade React, TypeScript, and Tailwind web applications with clean UX.',
        category: 'Engineering',
      },
    ],
    projects: [
      {
        title: 'MonoDesk Studio Storefront',
        description: 'Minimalist web showcase and configurator for machined aluminum desk accessories.',
        technologies: ['React', 'TypeScript', 'Tailwind CSS'],
        projectUrl: 'https://monodesk.example.org',
        githubUrl: 'https://github.com/demo-nexora/monodesk',
      },
    ],
    opportunity: {
      title: 'Full-Stack React Web Development for Product Photography & 3D Visuals',
      description: 'I can build a responsive React frontend or SaaS web portal in exchange for studio-grade product photography or 3D renders for my minimalist hardware launch.',
      skillsOffered: ['Web Development', 'React Frontend', 'TypeScript'],
      skillsRequired: ['Product Photography', '3D Visuals'],
      resourcesOffered: ['Production React codebase', 'Performance & SEO markup'],
      resourcesRequired: ['10 studio product photos', 'Hero visual assets'],
      objectives: 'Elevate hardware launch imagery while engineering a standout web platform.',
      category: 'Web & Visuals',
      experienceRequirement: 'Intermediate',
      collaborationType: 'Skill Exchange',
      expectedOutcome: 'Deployed React web platform + full product visual asset suite',
    },
  },
  {
    email: 'elena@demo.nexora.ai',
    fullName: 'Elena Rostova',
    category: 'Creator',
    headline: 'Commercial Product Photographer & 3D Visual Artist',
    location: 'Berlin, Germany',
    profession: 'Visual Studio Director',
    bio: 'Shooting minimalist studio product photography and 3D lighting scenes for hardware and lifestyle brands. Building an asset licensing archive and need SQL database help.',
    interests: ['Lighting Design', '3D Rendering', 'Digital Asset Management', 'Creative Ops'],
    experienceLevel: 'Advanced',
    languages: ['English', 'German'],
    preferredCollaborationType: 'Skill Exchange',
    lookingFor: ['SQL', 'Data Pipelines', 'Database Architecture'],
    skills: [
      { name: 'Product Photography', proficiency: 'Advanced', years: 6, domain: 'Media' },
      { name: '3D Visuals', proficiency: 'Advanced', years: 4, domain: 'Design' },
      { name: 'Creative Direction', proficiency: 'Advanced', years: 5, domain: 'Design' },
    ],
    services: [
      {
        title: 'Product Photography',
        description: 'Studio-lit hero imagery, macro detail shots, and color-accurate retouching.',
        category: 'Photography & 3D',
      },
      {
        title: '3D Visuals',
        description: 'Photorealistic Blender product renders for websites and pitch decks.',
        category: 'Photography & 3D',
      },
    ],
    projects: [
      {
        title: 'Lumina Hardware Lookbook',
        description: 'Commercial product photography and 3D lighting direction for Berlin audio hardware studio.',
        technologies: ['Studio Lighting', 'Blender', 'Capture One'],
        projectUrl: 'https://lumina-studio.example.org',
        githubUrl: '',
      },
    ],
    opportunity: {
      title: 'Studio Product Photography & 3D Visuals — Need SQL Database Design',
      description: 'Offering studio product photography or 3D renders in exchange for SQL schema design and data pipelines to organize our multi-terabyte client asset catalog.',
      skillsOffered: ['Product Photography', '3D Visuals', 'Creative Direction'],
      skillsRequired: ['SQL', 'Data Pipelines'],
      resourcesOffered: ['Full studio shoot & lighting setup', 'High-res retouched deliverables'],
      resourcesRequired: ['SQL schema & search indexing', 'Automated metadata import pipeline'],
      objectives: 'Modernize studio asset searchability while delivering editorial visuals.',
      category: 'Visuals & Data',
      experienceRequirement: 'Intermediate',
      collaborationType: 'Skill Exchange',
      expectedOutcome: 'Structured SQL catalog + commercial product imagery set',
    },
  },
];

export function seedDemoDataIfNeeded(): void {
  const existing = db.prepare('SELECT COUNT(*) as c FROM users WHERE is_demo = 1').get() as { c: number };
  if (existing.c >= 6) {
    // Backfill ratings for any demo specialist missing a review so best-rated matching is rich
    const lookupId = (email: string) =>
      (db.prepare('SELECT id FROM users WHERE email = ?').get(email) as { id: number } | undefined)?.id;
    const arjun = lookupId('arjun@demo.nexora.ai');
    const claire = lookupId('claire@demo.nexora.ai');
    const kenji = lookupId('kenji@demo.nexora.ai');
    const elena = lookupId('elena@demo.nexora.ai');
    const backfill: [number | undefined, number | undefined, number, string][] = [
      [arjun, claire, 5, 'Claire built a concrete B2B launch and SEO roadmap that doubled our developer signups in three weeks.'],
      [claire, kenji, 5, 'Kenji shipped a fast, clean React & TypeScript frontend with responsive layouts and zero bugs.'],
      [kenji, elena, 5, 'Elena’s studio product lighting and 3D visuals made our hardware launch page look flagship-ready.'],
    ];
    for (const [reviewer, reviewee, rating, comment] of backfill) {
      if (!reviewer || !reviewee) continue;
      const hasRev = (
        db.prepare('SELECT COUNT(*) as c FROM reviews WHERE reviewee_id = ?').get(reviewee) as { c: number }
      ).c;
      if (hasRev === 0) {
        db.prepare('INSERT INTO reviews (reviewer_id, reviewee_id, rating, comment) VALUES (?, ?, ?, ?)').run(
          reviewer,
          reviewee,
          rating,
          comment
        );
      }
    }
    return;
  }

  const defaultDemoPassHash = hashPassword('DemoNexora2026!');
  const userIdsByEmail = new Map<string, number>();

  for (const demo of DEMO_USERS) {
    const found = db.prepare('SELECT id FROM users WHERE email = ?').get(demo.email) as { id: number } | undefined;
    let userId: number;
    if (found) {
      userId = found.id;
    } else {
      const insertUser = db
        .prepare(
          `INSERT INTO users (email, password_hash, full_name, category, is_demo, is_verified, onboarding_completed)
           VALUES (?, ?, ?, ?, 1, 0, 1)`
        )
        .run(demo.email, defaultDemoPassHash, demo.fullName, demo.category);
      userId = Number(insertUser.lastInsertRowid);
    }
    userIdsByEmail.set(demo.email, userId);

    db.prepare(
      `INSERT OR REPLACE INTO profiles
        (user_id, avatar_url, headline, location, profession, bio, interests_json, experience_level, languages_json, preferred_collaboration_type, looking_for_json)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    ).run(
      userId,
      '',
      demo.headline,
      demo.location,
      demo.profession,
      demo.bio,
      JSON.stringify(demo.interests),
      demo.experienceLevel,
      JSON.stringify(demo.languages),
      demo.preferredCollaborationType,
      JSON.stringify(demo.lookingFor)
    );

    // Skills
    const existingSkills = db.prepare('SELECT COUNT(*) as c FROM user_skills WHERE user_id = ?').get(userId) as { c: number };
    if (existingSkills.c === 0) {
      for (const s of demo.skills) {
        const skillId = ensureSkill(s.name, s.domain);
        db.prepare(
          `INSERT INTO user_skills (user_id, skill_id, skill_name, proficiency, years_experience)
           VALUES (?, ?, ?, ?, ?)`
        ).run(userId, skillId, s.name, s.proficiency, s.years);
      }
    }

    // Portfolio & Projects
    let portfolio = db.prepare('SELECT id FROM portfolios WHERE user_id = ?').get(userId) as { id: number } | undefined;
    if (!portfolio) {
      const res = db
        .prepare(`INSERT INTO portfolios (user_id, summary, website_url, github_url) VALUES (?, ?, ?, ?)`)
        .run(userId, demo.bio, demo.projects[0]?.projectUrl ?? '', demo.projects[0]?.githubUrl ?? '');
      portfolio = { id: Number(res.lastInsertRowid) };
    }

    const existingProjects = db
      .prepare('SELECT COUNT(*) as c FROM portfolio_projects WHERE user_id = ?')
      .get(userId) as { c: number };
    if (existingProjects.c === 0) {
      for (const p of demo.projects) {
        db.prepare(
          `INSERT INTO portfolio_projects (portfolio_id, user_id, title, description, technologies_json, project_url, github_url)
           VALUES (?, ?, ?, ?, ?, ?, ?)`
        ).run(portfolio.id, userId, p.title, p.description, JSON.stringify(p.technologies), p.projectUrl, p.githubUrl);
      }
    }

    // Services
    const existingServices = db.prepare('SELECT COUNT(*) as c FROM services WHERE user_id = ?').get(userId) as { c: number };
    if (existingServices.c === 0) {
      for (const srv of demo.services) {
        db.prepare(
          `INSERT INTO services (user_id, title, description, category, delivery_format) VALUES (?, ?, ?, ?, 'Remote')`
        ).run(userId, srv.title, srv.description, srv.category);
      }
    }

    // Opportunity + normalized requirements
    const existingOpps = db.prepare('SELECT COUNT(*) as c FROM opportunities WHERE user_id = ?').get(userId) as { c: number };
    if (existingOpps.c === 0) {
      const oppRes = db
        .prepare(
          `INSERT INTO opportunities
            (user_id, title, description, natural_prompt, skills_offered_json, skills_required_json, resources_offered_json, resources_required_json, collaboration_objectives, category, experience_requirement, preferred_collaboration_type, expected_outcome, status)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'active')`
        )
        .run(
          userId,
          demo.opportunity.title,
          demo.opportunity.description,
          demo.opportunity.description,
          JSON.stringify(demo.opportunity.skillsOffered),
          JSON.stringify(demo.opportunity.skillsRequired),
          JSON.stringify(demo.opportunity.resourcesOffered),
          JSON.stringify(demo.opportunity.resourcesRequired),
          demo.opportunity.objectives,
          demo.opportunity.category,
          demo.opportunity.experienceRequirement,
          demo.opportunity.collaborationType,
          demo.opportunity.expectedOutcome
        );
      const oppId = Number(oppRes.lastInsertRowid);

      for (const offer of demo.opportunity.skillsOffered) {
        db.prepare(
          `INSERT INTO opportunity_requirements (opportunity_id, requirement_type, label, normalized_label) VALUES (?, 'offer', ?, ?)`
        ).run(oppId, offer, normalizeSkillLabel(offer));
      }
      for (const need of demo.opportunity.skillsRequired) {
        db.prepare(
          `INSERT INTO opportunity_requirements (opportunity_id, requirement_type, label, normalized_label) VALUES (?, 'need', ?, ?)`
        ).run(oppId, need, normalizeSkillLabel(need));
      }
    }

    evaluateUserVerification(userId);
  }

  // Seed realistic initial reviews, messages, and notifications among demo users
  const mayaId = userIdsByEmail.get('maya@demo.nexora.ai');
  const devonId = userIdsByEmail.get('devon@demo.nexora.ai');
  const sofiaId = userIdsByEmail.get('sofia@demo.nexora.ai');
  const arjunId = userIdsByEmail.get('arjun@demo.nexora.ai');
  const claireId = userIdsByEmail.get('claire@demo.nexora.ai');
  const kenjiId = userIdsByEmail.get('kenji@demo.nexora.ai');
  const elenaId = userIdsByEmail.get('elena@demo.nexora.ai');

  const reviewCount = (db.prepare('SELECT COUNT(*) as c FROM reviews').get() as { c: number }).c;
  if (reviewCount === 0 && mayaId && devonId && sofiaId && arjunId && claireId && kenjiId && elenaId) {
    db.prepare(`INSERT INTO reviews (reviewer_id, reviewee_id, rating, comment) VALUES (?, ?, 5, ?)`).run(
      sofiaId,
      mayaId,
      'Maya explains Python concepts with clarity and structured examples. Best technical mentor I have traded skills with.'
    );
    db.prepare(`INSERT INTO reviews (reviewer_id, reviewee_id, rating, comment) VALUES (?, ?, 5, ?)`).run(
      mayaId,
      devonId,
      'Devon turned raw screen recordings into a tight, studio-quality product story ahead of deadline.'
    );
    db.prepare(`INSERT INTO reviews (reviewer_id, reviewee_id, rating, comment) VALUES (?, ?, 5, ?)`).run(
      devonId,
      sofiaId,
      'Sofia delivered a sharp visual identity kit with clean typography and zero back-and-forth friction.'
    );
    db.prepare(`INSERT INTO reviews (reviewer_id, reviewee_id, rating, comment) VALUES (?, ?, 5, ?)`).run(
      claireId,
      arjunId,
      'Arjun refactored our slow analytics queries in a single afternoon and documented every index.'
    );
    db.prepare(`INSERT INTO reviews (reviewer_id, reviewee_id, rating, comment) VALUES (?, ?, 5, ?)`).run(
      arjunId,
      claireId,
      'Claire built a concrete B2B launch and SEO roadmap that doubled our developer signups in three weeks.'
    );
    db.prepare(`INSERT INTO reviews (reviewer_id, reviewee_id, rating, comment) VALUES (?, ?, 5, ?)`).run(
      claireId,
      kenjiId,
      'Kenji shipped a fast, clean React & TypeScript frontend with responsive layouts and zero bugs.'
    );
    db.prepare(`INSERT INTO reviews (reviewer_id, reviewee_id, rating, comment) VALUES (?, ?, 5, ?)`).run(
      kenjiId,
      elenaId,
      'Elena’s studio product lighting and 3D visuals made our hardware launch page look flagship-ready.'
    );

    // Initial messages for Maya so Messages page feels alive immediately
    db.prepare(`INSERT INTO messages (sender_id, receiver_id, content, is_read) VALUES (?, ?, ?, 0)`).run(
      sofiaId,
      mayaId,
      'Hi Maya! I saw NEXORA flagged a 3-way exchange loop with Devon and us. Would love to trade brand/UI feedback or connect on the Python tutoring loop.'
    );
    db.prepare(`INSERT INTO messages (sender_id, receiver_id, content, is_read) VALUES (?, ?, ?, 1)`).run(
      devonId,
      mayaId,
      'Hey Maya — checked out StudyPulse! Happy to edit your 90-second launch trailer if we confirm the 3-person exchange with Sofia.'
    );

    // Notifications for Maya & Arjun
    db.prepare(
      `INSERT INTO notifications (user_id, type, title, body, link_tab, is_read) VALUES (?, 'exchange_discovered', ?, ?, 'exchanges', 0)`
    ).run(
      mayaId,
      '3-Person Circular Exchange Discovered',
      'NEXORA detected a balanced loop: Maya Lin → Sofia Alvarez → Devon Brooks → Maya Lin.'
    );
    db.prepare(
      `INSERT INTO notifications (user_id, type, title, body, link_tab, is_read) VALUES (?, 'new_match', ?, ?, 'matches', 0)`
    ).run(
      mayaId,
      'High-Compatibility Match Found',
      'Devon Brooks offers Video Editing and aligns with your active AI launch opportunity.'
    );
    db.prepare(
      `INSERT INTO notifications (user_id, type, title, body, link_tab, is_read) VALUES (?, 'exchange_discovered', ?, ?, 'exchanges', 0)`
    ).run(
      arjunId,
      '4-Person Circular Exchange Discovered',
      'NEXORA detected a 4-participant loop connecting SQL, Product Photography, React, and Growth Marketing.'
    );
  }
}
