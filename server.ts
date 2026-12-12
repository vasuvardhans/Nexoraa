import 'dotenv/config';
import express from 'express';
import path from 'path';
import { createServer as createViteServer } from 'vite';
import {
  db,
  initializeDatabase,
  ensureSkill,
  normalizeSkillLabel,
  safeJsonParse,
  isValidSafeUrl,
  createNotification,
} from './server/db.ts';
import {
  hashPassword,
  verifyPassword,
  createSession,
  revokeSession,
  setSessionCookie,
  clearSessionCookie,
  extractBearerToken,
  requireAuth,
  validateEmail,
  validatePasswordStrength,
  evaluateUserVerification,
  type AuthedRequest,
} from './server/auth.ts';
import { seedDemoDataIfNeeded } from './server/seed.ts';
import { getUserProfileBundle } from './server/profileService.ts';
import {
  computeMatchesForUser,
  getBlockedUserIds,
  evaluateProjectSkillGapAndFindBestRated,
} from './server/matching.ts';
import { discoverCircularExchanges, buildExchangeDirectedGraph } from './server/exchangeGraph.ts';
import {
  extractOpportunityIntent,
  generateAiMatchExplanation,
  analyzeProjectRequiredSkills,
} from './server/ai.ts';
import type { StoredExchangeNetwork } from './src/types.ts';

initializeDatabase();
seedDemoDataIfNeeded();

const app = express();
app.set('trust proxy', 1);
app.use(express.json({ limit: '2mb' }));

// Health check
app.get('/api/health', (_req, res) => {
  res.json({ ok: true, app: 'NEXORA' });
});

// ==========================================
// 1. DEMO MODE PREVIEW & AUTHENTICATION
// ==========================================

app.get('/api/demo/accounts', (_req, res) => {
  const rows = db
    .prepare(
      `SELECT u.id, u.email, u.full_name, u.category, p.headline, p.looking_for_json
       FROM users u
       LEFT JOIN profiles p ON p.user_id = u.id
       WHERE u.is_demo = 1
       ORDER BY u.id ASC`
    )
    .all() as {
    id: number;
    email: string;
    full_name: string;
    category: string;
    headline: string;
    looking_for_json: string;
  }[];

  const cycle3Emails = new Set(['maya@demo.nexora.ai', 'devon@demo.nexora.ai', 'sofia@demo.nexora.ai']);

  const accounts = rows.map((r) => {
    const services = (
      db.prepare('SELECT title FROM services WHERE user_id = ? LIMIT 3').all(r.id) as { title: string }[]
    ).map((s) => s.title);
    const needs = safeJsonParse<string[]>(r.looking_for_json, []).slice(0, 3);
    return {
      id: r.id,
      email: r.email,
      full_name: r.full_name,
      category: r.category,
      headline: r.headline || r.category,
      offers: services,
      needs,
      cycle_group: cycle3Emails.has(r.email) ? '3-Person Exchange Loop' : '4-Person Exchange Loop',
    };
  });

  res.json({ accounts });
});

app.post('/api/auth/signup', (req, res) => {
  const { fullName, email, password, confirmPassword, category, agreedTerms } = req.body ?? {};
  const cleanName = String(fullName ?? '').trim();
  const cleanEmail = String(email ?? '').trim().toLowerCase();
  const cleanPassword = String(password ?? '');
  const cleanConfirm = String(confirmPassword ?? '');
  const cleanCategory = String(category ?? 'Developer').trim() || 'Developer';

  if (cleanName.length < 2) {
    res.status(400).json({ error: 'Please enter your full name (at least 2 characters).' });
    return;
  }
  if (!validateEmail(cleanEmail)) {
    res.status(400).json({ error: 'Please enter a valid email address.' });
    return;
  }
  const passErr = validatePasswordStrength(cleanPassword);
  if (passErr) {
    res.status(400).json({ error: passErr });
    return;
  }
  if (cleanPassword !== cleanConfirm) {
    res.status(400).json({ error: 'Password and confirmation password do not match.' });
    return;
  }
  if (!agreedTerms) {
    res.status(400).json({ error: 'You must agree to the terms and conditions to create an account.' });
    return;
  }

  const existing = db.prepare('SELECT id FROM users WHERE email = ?').get(cleanEmail) as { id: number } | undefined;
  if (existing) {
    res.status(409).json({ error: 'An account with this email already exists. Try signing in instead.' });
    return;
  }

  const passwordHash = hashPassword(cleanPassword);
  const insert = db
    .prepare(
      `INSERT INTO users (email, password_hash, full_name, category, is_demo, is_verified, onboarding_completed)
       VALUES (?, ?, ?, ?, 0, 0, 0)`
    )
    .run(cleanEmail, passwordHash, cleanName, cleanCategory);
  const userId = Number(insert.lastInsertRowid);

  db.prepare(
    `INSERT INTO profiles (user_id, headline, profession, experience_level, preferred_collaboration_type)
     VALUES (?, ?, ?, 'Intermediate', 'Skill Exchange')`
  ).run(userId, `${cleanCategory} on NEXORA`, cleanCategory);

  db.prepare(`INSERT INTO portfolios (user_id, summary) VALUES (?, '')`).run(userId);

  createNotification(
    userId,
    'welcome',
    'Welcome to NEXORA',
    'Complete your profile and portfolio to unlock better matches and group skill swaps.',
    'portfolio'
  );

  const token = createSession(userId, true);
  setSessionCookie(req, res, token, true);
  const userBundle = getUserProfileBundle(userId, true);
  res.status(201).json({ token, user: userBundle });
});

app.post('/api/auth/login', (req, res) => {
  const { email, password, rememberMe } = req.body ?? {};
  const cleanEmail = String(email ?? '').trim().toLowerCase();
  const cleanPassword = String(password ?? '');

  if (!validateEmail(cleanEmail) || !cleanPassword) {
    res.status(400).json({ error: 'Please provide both a valid email address and password.' });
    return;
  }

  const userRow = db
    .prepare('SELECT id, password_hash FROM users WHERE email = ?')
    .get(cleanEmail) as { id: number; password_hash: string } | undefined;

  if (!userRow || !verifyPassword(cleanPassword, userRow.password_hash)) {
    res.status(401).json({ error: 'Invalid email or password. Please check your credentials and try again.' });
    return;
  }

  const token = createSession(userRow.id, Boolean(rememberMe));
  setSessionCookie(req, res, token, Boolean(rememberMe));
  const userBundle = getUserProfileBundle(userRow.id, true);
  res.json({ token, user: userBundle });
});

app.post('/api/auth/demo-login', (req, res) => {
  const { email } = req.body ?? {};
  const cleanEmail = String(email ?? 'maya@demo.nexora.ai').trim().toLowerCase();

  const demoUser = db
    .prepare('SELECT id FROM users WHERE email = ? AND is_demo = 1')
    .get(cleanEmail) as { id: number } | undefined;

  if (!demoUser) {
    res.status(404).json({ error: 'Demo account not found.' });
    return;
  }

  const token = createSession(demoUser.id, false);
  setSessionCookie(req, res, token, false);
  const userBundle = getUserProfileBundle(demoUser.id, true);
  res.json({ token, user: userBundle });
});

app.post('/api/auth/forgot-password', (req, res) => {
  const cleanEmail = String(req.body?.email ?? '').trim().toLowerCase();
  if (!validateEmail(cleanEmail)) {
    res.status(400).json({ error: 'Please enter a valid email address.' });
    return;
  }
  // Always return a non-enumerating confirmation response
  res.json({
    message:
      'If an account exists for that email address, recovery instructions have been prepared. For local accounts, you can update your password anytime from Settings once signed in.',
  });
});

app.post('/api/auth/logout', (req, res) => {
  const token = extractBearerToken(req);
  if (token) {
    revokeSession(token);
  }
  clearSessionCookie(req, res);
  res.json({ ok: true });
});

app.get('/api/auth/me', requireAuth, (req: AuthedRequest, res) => {
  const bundle = getUserProfileBundle(req.user!.id, true);
  if (!bundle) {
    res.status(404).json({ error: 'User not found.' });
    return;
  }
  res.json({ user: bundle });
});

// ==========================================
// 2. PROFILE, ONBOARDING & PORTFOLIO
// ==========================================

app.put('/api/profile', requireAuth, (req: AuthedRequest, res) => {
  const userId = req.user!.id;
  const {
    full_name,
    category,
    avatar_url,
    headline,
    location,
    profession,
    bio,
    interests,
    experience_level,
    languages,
    preferred_collaboration_type,
    looking_for,
    onboarding_completed,
  } = req.body ?? {};

  if (avatar_url !== undefined && !isValidSafeUrl(String(avatar_url))) {
    res.status(400).json({ error: 'Avatar URL must be a valid http(s) link.' });
    return;
  }

  if (typeof full_name === 'string' && full_name.trim().length >= 2) {
    db.prepare('UPDATE users SET full_name = ? WHERE id = ?').run(full_name.trim(), userId);
  }
  if (typeof category === 'string' && category.trim().length > 0) {
    db.prepare('UPDATE users SET category = ? WHERE id = ?').run(category.trim(), userId);
  }
  if (onboarding_completed !== undefined) {
    db.prepare('UPDATE users SET onboarding_completed = ? WHERE id = ?').run(onboarding_completed ? 1 : 0, userId);
  }

  const current = db.prepare('SELECT * FROM profiles WHERE user_id = ?').get(userId) as Record<string, string> | undefined;

  db.prepare(
    `INSERT INTO profiles
      (user_id, avatar_url, headline, location, profession, bio, interests_json, experience_level, languages_json, preferred_collaboration_type, looking_for_json, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, datetime('now'))
     ON CONFLICT(user_id) DO UPDATE SET
      avatar_url = excluded.avatar_url,
      headline = excluded.headline,
      location = excluded.location,
      profession = excluded.profession,
      bio = excluded.bio,
      interests_json = excluded.interests_json,
      experience_level = excluded.experience_level,
      languages_json = excluded.languages_json,
      preferred_collaboration_type = excluded.preferred_collaboration_type,
      looking_for_json = excluded.looking_for_json,
      updated_at = datetime('now')`
  ).run(
    userId,
    avatar_url !== undefined ? String(avatar_url).trim() : current?.avatar_url ?? '',
    headline !== undefined ? String(headline).trim() : current?.headline ?? '',
    location !== undefined ? String(location).trim() : current?.location ?? '',
    profession !== undefined ? String(profession).trim() : current?.profession ?? '',
    bio !== undefined ? String(bio).trim() : current?.bio ?? '',
    Array.isArray(interests)
      ? JSON.stringify(interests.map((x) => String(x).trim()).filter(Boolean))
      : current?.interests_json ?? '[]',
    experience_level !== undefined ? String(experience_level).trim() : current?.experience_level ?? 'Intermediate',
    Array.isArray(languages)
      ? JSON.stringify(languages.map((x) => String(x).trim()).filter(Boolean))
      : current?.languages_json ?? '["English"]',
    preferred_collaboration_type !== undefined
      ? String(preferred_collaboration_type).trim()
      : current?.preferred_collaboration_type ?? 'Skill Exchange',
    Array.isArray(looking_for)
      ? JSON.stringify(looking_for.map((x) => String(x).trim()).filter(Boolean))
      : current?.looking_for_json ?? '[]'
  );

  evaluateUserVerification(userId);
  const updated = getUserProfileBundle(userId, true);
  res.json({ user: updated });
});

app.get('/api/users/:id', requireAuth, (req: AuthedRequest, res) => {
  const targetId = Number(req.params.id);
  if (!Number.isInteger(targetId) || targetId <= 0) {
    res.status(400).json({ error: 'Invalid user ID.' });
    return;
  }
  const blocked = getBlockedUserIds(req.user!.id);
  if (blocked.has(targetId) && targetId !== req.user!.id) {
    res.status(403).json({ error: 'This profile is unavailable due to block settings.' });
    return;
  }
  const bundle = getUserProfileBundle(targetId, targetId === req.user!.id);
  if (!bundle) {
    res.status(404).json({ error: 'User profile not found.' });
    return;
  }
  res.json({ user: bundle });
});

app.post('/api/portfolio/skills', requireAuth, (req: AuthedRequest, res) => {
  const userId = req.user!.id;
  const skillName = String(req.body?.skill_name ?? '').trim();
  const proficiency = String(req.body?.proficiency ?? 'Intermediate').trim();
  const years = Number(req.body?.years_experience ?? 1);

  if (!skillName) {
    res.status(400).json({ error: 'Skill name is required.' });
    return;
  }
  const existingSkill = db
    .prepare('SELECT id FROM user_skills WHERE user_id = ? AND LOWER(skill_name) = LOWER(?)')
    .get(userId, skillName) as { id: number } | undefined;
  if (existingSkill) {
    res.status(409).json({ error: `You already have "${skillName}" in your portfolio.` });
    return;
  }
  const skillId = ensureSkill(skillName);
  db.prepare(
    `INSERT INTO user_skills (user_id, skill_id, skill_name, proficiency, years_experience) VALUES (?, ?, ?, ?, ?)`
  ).run(userId, skillId, skillName, proficiency, Number.isFinite(years) ? Math.max(0, Math.min(50, years)) : 1);

  evaluateUserVerification(userId);
  res.status(201).json({ user: getUserProfileBundle(userId, true) });
});

app.delete('/api/portfolio/skills/:id', requireAuth, (req: AuthedRequest, res) => {
  const userId = req.user!.id;
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) {
    res.status(400).json({ error: 'Invalid skill ID.' });
    return;
  }
  db.prepare('DELETE FROM user_skills WHERE id = ? AND user_id = ?').run(id, userId);
  evaluateUserVerification(userId);
  res.json({ user: getUserProfileBundle(userId, true) });
});

app.post('/api/portfolio/projects', requireAuth, (req: AuthedRequest, res) => {
  const userId = req.user!.id;
  const title = String(req.body?.title ?? '').trim();
  const description = String(req.body?.description ?? '').trim();
  const technologies = Array.isArray(req.body?.technologies)
    ? req.body.technologies.map((t: unknown) => String(t).trim()).filter(Boolean)
    : [];
  const projectUrl = String(req.body?.project_url ?? '').trim();
  const githubUrl = String(req.body?.github_url ?? '').trim();

  if (!title) {
    res.status(400).json({ error: 'Project title is required.' });
    return;
  }
  if (!isValidSafeUrl(projectUrl) || !isValidSafeUrl(githubUrl)) {
    res.status(400).json({ error: 'Project and GitHub URLs must start with http:// or https://.' });
    return;
  }

  let portfolio = db.prepare('SELECT id FROM portfolios WHERE user_id = ?').get(userId) as { id: number } | undefined;
  if (!portfolio) {
    const ins = db.prepare('INSERT INTO portfolios (user_id, summary) VALUES (?, ?)').run(userId, '');
    portfolio = { id: Number(ins.lastInsertRowid) };
  }

  db.prepare(
    `INSERT INTO portfolio_projects (portfolio_id, user_id, title, description, technologies_json, project_url, github_url)
     VALUES (?, ?, ?, ?, ?, ?, ?)`
  ).run(portfolio.id, userId, title, description, JSON.stringify(technologies), projectUrl, githubUrl);

  evaluateUserVerification(userId);
  res.status(201).json({ user: getUserProfileBundle(userId, true) });
});

app.delete('/api/portfolio/projects/:id', requireAuth, (req: AuthedRequest, res) => {
  const userId = req.user!.id;
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) {
    res.status(400).json({ error: 'Invalid project ID.' });
    return;
  }
  db.prepare('DELETE FROM portfolio_projects WHERE id = ? AND user_id = ?').run(id, userId);
  evaluateUserVerification(userId);
  res.json({ user: getUserProfileBundle(userId, true) });
});

app.post('/api/portfolio/services', requireAuth, (req: AuthedRequest, res) => {
  const userId = req.user!.id;
  const title = String(req.body?.title ?? '').trim();
  const description = String(req.body?.description ?? '').trim();
  const category = String(req.body?.category ?? 'General').trim() || 'General';
  const deliveryFormat = String(req.body?.delivery_format ?? 'Remote').trim() || 'Remote';

  if (!title) {
    res.status(400).json({ error: 'Service title is required.' });
    return;
  }

  db.prepare(
    `INSERT INTO services (user_id, title, description, category, delivery_format) VALUES (?, ?, ?, ?, ?)`
  ).run(userId, title, description, category, deliveryFormat);

  evaluateUserVerification(userId);
  res.status(201).json({ user: getUserProfileBundle(userId, true) });
});

app.delete('/api/portfolio/services/:id', requireAuth, (req: AuthedRequest, res) => {
  const userId = req.user!.id;
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) {
    res.status(400).json({ error: 'Invalid service ID.' });
    return;
  }
  db.prepare('DELETE FROM services WHERE id = ? AND user_id = ?').run(id, userId);
  evaluateUserVerification(userId);
  res.json({ user: getUserProfileBundle(userId, true) });
});

// ==========================================
// 3. DASHBOARD OVERVIEW
// ==========================================

app.get('/api/dashboard', requireAuth, (req: AuthedRequest, res) => {
  const userId = req.user!.id;
  const userBundle = getUserProfileBundle(userId, true);
  const matches = computeMatchesForUser(userId);
  const { cycles } = discoverCircularExchanges(userId, { minLength: 3, maxLength: 5 });
  const { nodes, allEdges } = buildExchangeDirectedGraph(userId);

  const activeCollabs = (
    db
      .prepare(
        `SELECT COUNT(*) as c FROM collaboration_requests
         WHERE (sender_id = ? OR receiver_id = ?) AND status = 'accepted'`
      )
      .get(userId, userId) as { c: number }
  ).c;

  const activeExchanges = (
    db
      .prepare(
        `SELECT COUNT(*) as c FROM exchange_participants ep
         JOIN exchange_networks en ON en.id = ep.exchange_id
         WHERE ep.user_id = ? AND en.status IN ('accepted', 'active')`
      )
      .get(userId) as { c: number }
  ).c;

  const pendingRequests = (
    db
      .prepare(
        `SELECT COUNT(*) as c FROM collaboration_requests
         WHERE (sender_id = ? OR receiver_id = ?) AND status IN ('pending', 'changes_proposed')`
      )
      .get(userId, userId) as { c: number }
  ).c;

  const unreadNotifications = (
    db.prepare('SELECT COUNT(*) as c FROM notifications WHERE user_id = ? AND is_read = 0').get(userId) as { c: number }
  ).c;

  const unreadMessages = (
    db.prepare('SELECT COUNT(*) as c FROM messages WHERE receiver_id = ? AND is_read = 0').get(userId) as { c: number }
  ).c;

  const previewNodes = Array.from(nodes.values()).map((n) => ({
    user_id: n.userId,
    full_name: n.fullName,
    category: n.category,
    headline: n.headline,
    is_current: n.userId === userId,
    is_demo: n.isDemo,
  }));

  res.json({
    user: userBundle,
    stats: {
      total_matches: matches.length,
      potential_collaborations: matches.filter((m) => m.match_score >= 55).length + cycles.length,
      active_collaborations: activeCollabs + activeExchanges,
      pending_requests: pendingRequests,
      discovered_cycles: cycles.length,
      unread_notifications: unreadNotifications,
      unread_messages: unreadMessages,
    },
    recommended_connections: matches.slice(0, 4),
    featured_cycle: cycles[0] ?? null,
    network_preview: {
      nodes: previewNodes,
      edges: allEdges,
    },
  });
});

// ==========================================
// 4. AI INTENT EXTRACTION & OPPORTUNITIES
// ==========================================

app.post('/api/ai/extract-intent', requireAuth, async (req: AuthedRequest, res) => {
  try {
    const prompt = String(req.body?.prompt ?? '').trim();
    if (prompt.length < 10) {
      res.status(400).json({ error: 'Please describe your goal in at least 10 characters so we can draft the skills and details.' });
      return;
    }
    const extracted = await extractOpportunityIntent(prompt);
    res.json({ extracted });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Failed to extract intent with AI.';
    res.status(502).json({ error: message });
  }
});

app.post('/api/ai/project-gap-match', requireAuth, async (req: AuthedRequest, res) => {
  try {
    const projectInfo = String(req.body?.project_info ?? '').trim();
    if (projectInfo.length < 10) {
      res.status(400).json({ error: 'Please describe your project (at least 10 characters) to analyze required skills.' });
      return;
    }
    const extracted = await analyzeProjectRequiredSkills(projectInfo);
    const analysis = evaluateProjectSkillGapAndFindBestRated(req.user!.id, extracted);
    res.json({ analysis });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Failed to analyze project skill gaps.';
    res.status(502).json({ error: message });
  }
});

app.post('/api/ai/explain-match', requireAuth, async (req: AuthedRequest, res) => {
  try {
    const targetUserId = Number(req.body?.target_user_id);
    if (!Number.isInteger(targetUserId)) {
      res.status(400).json({ error: 'Valid target_user_id is required.' });
      return;
    }
    const matches = computeMatchesForUser(req.user!.id);
    const match = matches.find((m) => m.user_id === targetUserId);
    const me = getUserProfileBundle(req.user!.id, true);
    if (!match || !me) {
      res.status(404).json({ error: 'Match record not found.' });
      return;
    }

    const result = await generateAiMatchExplanation({
      sourceName: me.full_name,
      sourceOffers: [...me.services.map((s) => s.title), ...me.skills.map((s) => s.skill_name)],
      sourceNeeds: [...me.profile.looking_for, ...me.opportunities.flatMap((o) => o.skills_required)],
      targetName: match.full_name,
      targetHeadline: match.headline,
      targetOffers: match.skills_offered,
      targetNeeds: match.requirements,
      score: match.match_score,
      theyContribute: match.what_they_contribute,
      theyReceive: match.what_they_receive,
    });
    res.json(result);
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Failed to generate AI explanation.';
    res.status(502).json({ error: message });
  }
});

app.get('/api/opportunities', requireAuth, (req: AuthedRequest, res) => {
  const userId = req.user!.id;
  const mineOnly = req.query.mine === 'true';
  const blocked = getBlockedUserIds(userId);

  const rows = db
    .prepare(
      `SELECT o.*, u.full_name as creator_name, u.is_demo as creator_is_demo, u.is_verified as creator_is_verified,
              COALESCE(p.headline, u.category) as creator_headline
       FROM opportunities o
       JOIN users u ON u.id = o.user_id
       LEFT JOIN profiles p ON p.user_id = o.user_id
       WHERE o.status = 'active' ${mineOnly ? 'AND o.user_id = ?' : ''}
       ORDER BY o.created_at DESC, o.id DESC`
    )
    .all(...(mineOnly ? [userId] : [])) as Record<string, unknown>[];

  const opportunities = rows
    .filter((r) => !blocked.has(Number(r.user_id)))
    .map((o) => ({
      id: Number(o.id),
      user_id: Number(o.user_id),
      creator_name: String(o.creator_name),
      creator_headline: String(o.creator_headline),
      creator_is_demo: Number(o.creator_is_demo) === 1,
      creator_is_verified: Number(o.creator_is_verified) === 1,
      title: String(o.title),
      description: String(o.description),
      natural_prompt: String(o.natural_prompt ?? ''),
      skills_offered: safeJsonParse<string[]>(String(o.skills_offered_json), []),
      skills_required: safeJsonParse<string[]>(String(o.skills_required_json), []),
      resources_offered: safeJsonParse<string[]>(String(o.resources_offered_json), []),
      resources_required: safeJsonParse<string[]>(String(o.resources_required_json), []),
      collaboration_objectives: String(o.collaboration_objectives ?? ''),
      category: String(o.category ?? 'General'),
      experience_requirement: String(o.experience_requirement ?? 'Any'),
      preferred_collaboration_type: String(o.preferred_collaboration_type ?? 'Skill Exchange'),
      expected_outcome: String(o.expected_outcome ?? ''),
      status: String(o.status),
      created_at: String(o.created_at),
    }));

  res.json({ opportunities });
});

app.post('/api/opportunities', requireAuth, (req: AuthedRequest, res) => {
  const userId = req.user!.id;
  const {
    title,
    description,
    natural_prompt,
    skills_offered,
    skills_required,
    resources_offered,
    resources_required,
    collaboration_objectives,
    category,
    experience_requirement,
    preferred_collaboration_type,
    expected_outcome,
  } = req.body ?? {};

  const cleanTitle = String(title ?? '').trim();
  const cleanDesc = String(description ?? '').trim();
  if (cleanTitle.length < 4 || cleanDesc.length < 10) {
    res.status(400).json({ error: 'Please provide an opportunity title (min 4 chars) and description (min 10 chars).' });
    return;
  }

  const offeredList = Array.isArray(skills_offered)
    ? skills_offered.map((s: unknown) => String(s).trim()).filter(Boolean)
    : [];
  const requiredList = Array.isArray(skills_required)
    ? skills_required.map((s: unknown) => String(s).trim()).filter(Boolean)
    : [];
  const resOffered = Array.isArray(resources_offered)
    ? resources_offered.map((s: unknown) => String(s).trim()).filter(Boolean)
    : [];
  const resRequired = Array.isArray(resources_required)
    ? resources_required.map((s: unknown) => String(s).trim()).filter(Boolean)
    : [];

  if (offeredList.length === 0 && requiredList.length === 0) {
    res.status(400).json({ error: 'Add at least one offered skill or required skill so matching can run.' });
    return;
  }

  const insert = db
    .prepare(
      `INSERT INTO opportunities
        (user_id, title, description, natural_prompt, skills_offered_json, skills_required_json,
         resources_offered_json, resources_required_json, collaboration_objectives, category,
         experience_requirement, preferred_collaboration_type, expected_outcome, status)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'active')`
    )
    .run(
      userId,
      cleanTitle,
      cleanDesc,
      String(natural_prompt ?? '').trim(),
      JSON.stringify(offeredList),
      JSON.stringify(requiredList),
      JSON.stringify(resOffered),
      JSON.stringify(resRequired),
      String(collaboration_objectives ?? '').trim(),
      String(category ?? 'General').trim() || 'General',
      String(experience_requirement ?? 'Any').trim() || 'Any',
      String(preferred_collaboration_type ?? 'Skill Exchange').trim() || 'Skill Exchange',
      String(expected_outcome ?? '').trim()
    );

  const oppId = Number(insert.lastInsertRowid);

  for (const label of offeredList) {
    db.prepare(
      `INSERT INTO opportunity_requirements (opportunity_id, requirement_type, label, normalized_label) VALUES (?, 'offer', ?, ?)`
    ).run(oppId, label, normalizeSkillLabel(label));
  }
  for (const label of requiredList) {
    db.prepare(
      `INSERT INTO opportunity_requirements (opportunity_id, requirement_type, label, normalized_label) VALUES (?, 'need', ?, ?)`
    ).run(oppId, label, normalizeSkillLabel(label));
  }

  // Trigger fresh matching & notify top complementary match
  const matches = computeMatchesForUser(userId);
  const topMatch = matches[0];
  if (topMatch && topMatch.match_score >= 60) {
    createNotification(
      userId,
      'new_match',
      `New ${topMatch.match_score}% Match for "${cleanTitle.slice(0, 42)}"`,
      `${topMatch.full_name} aligns with your newly published opportunity.`,
      'matches',
      oppId
    );
  }

  const { cycles } = discoverCircularExchanges(userId, { onlyMine: true });
  if (cycles.length > 0) {
    createNotification(
      userId,
      'exchange_discovered',
      `${cycles[0].cycle_length}-Person Skill Swap Ready`,
      `Your new post unlocked a ${cycles[0].cycle_length}-person group skill swap.`,
      'exchanges',
      oppId
    );
  }

  res.status(201).json({
    opportunity_id: oppId,
    matches_found: matches.length,
    cycles_unlocked: cycles.length,
  });
});

app.delete('/api/opportunities/:id', requireAuth, (req: AuthedRequest, res) => {
  const oppId = Number(req.params.id);
  if (!Number.isInteger(oppId) || oppId <= 0) {
    res.status(400).json({ error: 'Invalid opportunity ID.' });
    return;
  }
  const result = db.prepare('DELETE FROM opportunities WHERE id = ? AND user_id = ?').run(oppId, req.user!.id);
  if (result.changes === 0) {
    res.status(404).json({ error: 'Opportunity not found or not owned by you.' });
    return;
  }
  res.json({ ok: true });
});

// ==========================================
// 5. INTELLIGENT MATCHING & CIRCULAR EXCHANGES
// ==========================================

app.get('/api/matches', requireAuth, (req: AuthedRequest, res) => {
  const matches = computeMatchesForUser(req.user!.id, {
    skill: typeof req.query.skill === 'string' ? req.query.skill : undefined,
    category: typeof req.query.category === 'string' ? req.query.category : undefined,
    experience: typeof req.query.experience === 'string' ? req.query.experience : undefined,
    location: typeof req.query.location === 'string' ? req.query.location : undefined,
  });
  res.json({ matches });
});

function loadStoredExchangesForUser(userId: number): StoredExchangeNetwork[] {
  const rows = db
    .prepare(
      `SELECT DISTINCT en.*
       FROM exchange_networks en
       JOIN exchange_participants ep ON ep.exchange_id = en.id
       WHERE ep.user_id = ? OR en.created_by = ?
       ORDER BY en.updated_at DESC`
    )
    .all(userId, userId) as {
    id: number;
    cycle_signature: string;
    title: string;
    cycle_length: number;
    status: string;
    agreement_summary: string;
    created_by: number;
    created_at: string;
  }[];

  return rows.map((en) => {
    const parts = db
      .prepare(
        `SELECT ep.*, u.full_name, u.is_demo, u.is_verified, COALESCE(p.headline, u.category) as headline,
                ug.full_name as gives_to_name, ur.full_name as receives_from_name
         FROM exchange_participants ep
         JOIN users u ON u.id = ep.user_id
         LEFT JOIN profiles p ON p.user_id = ep.user_id
         JOIN users ug ON ug.id = ep.gives_to_user_id
         JOIN users ur ON ur.id = ep.receives_from_user_id
         WHERE ep.exchange_id = ?
         ORDER BY ep.position ASC`
      )
      .all(en.id) as Record<string, unknown>[];

    return {
      id: en.id,
      cycle_signature: en.cycle_signature,
      title: en.title,
      cycle_length: en.cycle_length,
      status: en.status,
      agreement_summary: en.agreement_summary,
      created_by: en.created_by,
      created_at: en.created_at,
      participants: parts.map((p) => ({
        user_id: Number(p.user_id),
        full_name: String(p.full_name),
        headline: String(p.headline),
        is_demo: Number(p.is_demo) === 1,
        is_verified: Number(p.is_verified) === 1,
        position: Number(p.position),
        gives_skill: String(p.gives_skill),
        receives_skill: String(p.receives_skill),
        gives_to_user_id: Number(p.gives_to_user_id),
        gives_to_name: String(p.gives_to_name),
        receives_from_user_id: Number(p.receives_from_user_id),
        receives_from_name: String(p.receives_from_name),
        confirmed: Number(p.confirmed) === 1,
        confirmed_at: p.confirmed_at ? String(p.confirmed_at) : null,
      })),
    };
  });
}

app.get('/api/exchanges/discover', requireAuth, (req: AuthedRequest, res) => {
  const minLength = Number(req.query.minLength ?? 3);
  const maxLength = Number(req.query.maxLength ?? 5);
  const onlyMine = req.query.onlyMine === 'true';

  const discovery = discoverCircularExchanges(req.user!.id, {
    minLength: Number.isFinite(minLength) ? minLength : 3,
    maxLength: Number.isFinite(maxLength) ? maxLength : 5,
    onlyMine,
  });

  const stored = loadStoredExchangesForUser(req.user!.id);
  res.json({
    cycles: discovery.cycles,
    graph_summary: discovery.graphSummary,
    stored_exchanges: stored,
  });
});

app.post('/api/exchanges/propose', requireAuth, (req: AuthedRequest, res) => {
  const userId = req.user!.id;
  const cycleSignature = String(req.body?.cycle_signature ?? '').trim();
  if (!cycleSignature) {
    res.status(400).json({ error: 'cycle_signature is required.' });
    return;
  }

  // Re-verify live graph cycle on server so forged payloads cannot invent fake exchanges
  const { cycles } = discoverCircularExchanges(userId, { minLength: 3, maxLength: 6 });
  const targetCycle = cycles.find((c) => c.cycle_signature === cycleSignature);
  if (!targetCycle || !targetCycle.is_mutually_beneficial) {
    res.status(404).json({ error: 'This skill swap loop is no longer available.' });
    return;
  }
  if (!targetCycle.includes_current_user) {
    res.status(403).json({ error: 'Only members who are part of this skill swap can start it.' });
    return;
  }

  const existing = db
    .prepare('SELECT id, status FROM exchange_networks WHERE cycle_signature = ?')
    .get(cycleSignature) as { id: number; status: string } | undefined;

  if (existing && existing.status !== 'cancelled') {
    res.json({ exchange_id: existing.id, already_exists: true, stored_exchanges: loadStoredExchangesForUser(userId) });
    return;
  }

  // If a prior attempt for this exact loop was cancelled, clear it so it can be cleanly started again
  if (existing && existing.status === 'cancelled') {
    db.prepare('DELETE FROM exchange_networks WHERE id = ?').run(existing.id);
  }

  const title = `${targetCycle.cycle_length}-Person Exchange: ${targetCycle.participants.map((p) => p.full_name.split(' ')[0]).join(' → ')}`;
  const agreementLines = targetCycle.participants.map(
    (p) => `• ${p.full_name} delivers ${p.gives_skill} to ${p.gives_to_name} and receives ${p.receives_skill} from ${p.receives_from_name}.`
  );
  const agreementSummary = `Mutually Beneficial ${targetCycle.cycle_length}-Way Exchange Agreement:\n${agreementLines.join('\n')}\nAll ${targetCycle.cycle_length} participants must confirm before the exchange becomes Active.`;

  const tx = db.transaction(() => {
    const ins = db
      .prepare(
        `INSERT INTO exchange_networks (cycle_signature, title, cycle_length, status, agreement_summary, created_by)
         VALUES (?, ?, ?, 'awaiting_confirmation', ?, ?)`
      )
      .run(cycleSignature, title, targetCycle.cycle_length, agreementSummary, userId);

    const exchangeId = Number(ins.lastInsertRowid);

    const partStmt = db.prepare(
      `INSERT INTO exchange_participants
        (exchange_id, user_id, position, gives_skill, receives_skill, gives_to_user_id, receives_from_user_id, confirmed, confirmed_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
    );

    targetCycle.participants.forEach((p, idx) => {
      const isProposer = p.user_id === userId;
      partStmt.run(
        exchangeId,
        p.user_id,
        idx,
        p.gives_skill,
        p.receives_skill,
        p.gives_to_user_id,
        p.receives_from_user_id,
        isProposer ? 1 : 0,
        isProposer ? new Date().toISOString() : null
      );

      if (!isProposer) {
        createNotification(
          p.user_id,
          'exchange_proposed',
          'Multi-Person Exchange Proposed',
          `${req.user!.full_name} proposed "${title}". Confirm your contribution (${p.gives_skill}) to activate.`,
          'collaborations',
          exchangeId
        );
      }
    });

    return exchangeId;
  });

  const exchangeId = tx();
  res.status(201).json({
    exchange_id: exchangeId,
    stored_exchanges: loadStoredExchangesForUser(userId),
  });
});

app.post('/api/exchanges/:id/confirm', requireAuth, (req: AuthedRequest, res) => {
  const userId = req.user!.id;
  const exchangeId = Number(req.params.id);
  if (!Number.isInteger(exchangeId) || exchangeId <= 0) {
    res.status(400).json({ error: 'Invalid exchange ID.' });
    return;
  }
  const simulateDemoPartners = Boolean(req.body?.confirm_demo_partners);

  const exchange = db.prepare('SELECT * FROM exchange_networks WHERE id = ?').get(exchangeId) as
    | { id: number; title: string; status: string; created_by: number }
    | undefined;
  if (!exchange) {
    res.status(404).json({ error: 'Exchange network not found.' });
    return;
  }
  if (exchange.status === 'completed' || exchange.status === 'cancelled') {
    res.status(400).json({ error: `This skill swap is already ${exchange.status}.` });
    return;
  }

  const participants = db
    .prepare(
      `SELECT ep.*, u.is_demo FROM exchange_participants ep
       JOIN users u ON u.id = ep.user_id
       WHERE ep.exchange_id = ?`
    )
    .all(exchangeId) as { id: number; user_id: number; confirmed: number; is_demo: number }[];

  const isParticipant = participants.some((p) => p.user_id === userId) || exchange.created_by === userId;
  if (!isParticipant) {
    res.status(403).json({ error: 'Only participants in this exchange can confirm it.' });
    return;
  }

  db.prepare(
    `UPDATE exchange_participants SET confirmed = 1, confirmed_at = datetime('now') WHERE exchange_id = ? AND user_id = ?`
  ).run(exchangeId, userId);

  // For Hackathon Demo Mode: allow confirming simulated demo participants so judges can inspect full activation lifecycle
  if (simulateDemoPartners) {
    for (const p of participants) {
      if (p.is_demo === 1 && p.confirmed === 0) {
        db.prepare(
          `UPDATE exchange_participants SET confirmed = 1, confirmed_at = datetime('now') WHERE id = ?`
        ).run(p.id);
      }
    }
  }

  const refreshed = db
    .prepare('SELECT user_id, confirmed FROM exchange_participants WHERE exchange_id = ?')
    .all(exchangeId) as { user_id: number; confirmed: number }[];

  const allConfirmed = refreshed.every((p) => p.confirmed === 1);
  const nextStatus = allConfirmed ? 'active' : 'awaiting_confirmation';

  db.prepare(`UPDATE exchange_networks SET status = ?, updated_at = datetime('now') WHERE id = ?`).run(
    nextStatus,
    exchangeId
  );

  if (allConfirmed) {
    for (const p of refreshed) {
      createNotification(
        p.user_id,
        'exchange_confirmed',
        'Circular Exchange Active',
        `Every participant has confirmed "${exchange.title}". The exchange agreement is now active.`,
        'collaborations',
        exchangeId
      );
    }
  }

  res.json({
    status: nextStatus,
    all_confirmed: allConfirmed,
    stored_exchanges: loadStoredExchangesForUser(userId),
  });
});

app.post('/api/exchanges/:id/status', requireAuth, (req: AuthedRequest, res) => {
  const userId = req.user!.id;
  const exchangeId = Number(req.params.id);
  if (!Number.isInteger(exchangeId) || exchangeId <= 0) {
    res.status(400).json({ error: 'Invalid exchange ID.' });
    return;
  }
  const nextStatus = String(req.body?.status ?? '').trim();
  const allowed = new Set(['completed', 'cancelled']);
  if (!allowed.has(nextStatus)) {
    res.status(400).json({ error: 'Status must be completed or cancelled.' });
    return;
  }

  const participants = db
    .prepare('SELECT user_id FROM exchange_participants WHERE exchange_id = ?')
    .all(exchangeId) as { user_id: number }[];
  const exchange = db.prepare('SELECT title, status, created_by FROM exchange_networks WHERE id = ?').get(exchangeId) as
    | { title: string; status: string; created_by: number }
    | undefined;

  if (!exchange || (!participants.some((p) => p.user_id === userId) && exchange.created_by !== userId)) {
    res.status(403).json({ error: 'Not authorized to update this exchange.' });
    return;
  }
  if (exchange.status === 'completed' || exchange.status === 'cancelled') {
    res.status(400).json({ error: `This skill swap is already ${exchange.status}.` });
    return;
  }
  if (nextStatus === 'completed' && exchange.status !== 'active') {
    res.status(400).json({ error: 'All participants must confirm the swap before marking it completed.' });
    return;
  }

  db.prepare(`UPDATE exchange_networks SET status = ?, updated_at = datetime('now') WHERE id = ?`).run(
    nextStatus,
    exchangeId
  );

  for (const p of participants) {
    if (p.user_id !== userId) {
      createNotification(
        p.user_id,
        nextStatus === 'completed' ? 'collaboration_completed' : 'exchange_cancelled',
        nextStatus === 'completed' ? 'Exchange Completed' : 'Exchange Cancelled',
        `${req.user!.full_name} marked "${exchange.title}" as ${nextStatus}.`,
        'collaborations',
        exchangeId
      );
    }
  }

  res.json({ stored_exchanges: loadStoredExchangesForUser(userId) });
});

// ==========================================
// 6. COLLABORATION REQUESTS & REVIEWS
// ==========================================

app.get('/api/collaborations', requireAuth, (req: AuthedRequest, res) => {
  const userId = req.user!.id;
  const rows = db
    .prepare(
      `SELECT cr.*,
              us.full_name as sender_name, us.is_demo as sender_is_demo, COALESCE(ps.headline, us.category) as sender_headline,
              ur.full_name as receiver_name, ur.is_demo as receiver_is_demo, COALESCE(pr.headline, ur.category) as receiver_headline
       FROM collaboration_requests cr
       JOIN users us ON us.id = cr.sender_id
       LEFT JOIN profiles ps ON ps.user_id = cr.sender_id
       JOIN users ur ON ur.id = cr.receiver_id
       LEFT JOIN profiles pr ON pr.user_id = cr.receiver_id
       WHERE cr.sender_id = ? OR cr.receiver_id = ?
       ORDER BY cr.updated_at DESC, cr.id DESC`
    )
    .all(userId, userId) as Record<string, unknown>[];

  const requests = rows.map((r) => ({
    id: Number(r.id),
    sender_id: Number(r.sender_id),
    sender_name: String(r.sender_name),
    sender_headline: String(r.sender_headline),
    sender_is_demo: Number(r.sender_is_demo) === 1,
    receiver_id: Number(r.receiver_id),
    receiver_name: String(r.receiver_name),
    receiver_headline: String(r.receiver_headline),
    receiver_is_demo: Number(r.receiver_is_demo) === 1,
    opportunity_id: r.opportunity_id ? Number(r.opportunity_id) : null,
    title: String(r.title),
    message: String(r.message),
    proposed_offer: String(r.proposed_offer),
    proposed_need: String(r.proposed_need),
    status: String(r.status),
    proposed_changes: String(r.proposed_changes ?? ''),
    created_at: String(r.created_at),
    updated_at: String(r.updated_at),
  }));

  res.json({
    requests,
    exchanges: loadStoredExchangesForUser(userId),
  });
});

app.post('/api/collaborations', requireAuth, (req: AuthedRequest, res) => {
  const senderId = req.user!.id;
  const receiverId = Number(req.body?.receiver_id);
  const opportunityId = req.body?.opportunity_id ? Number(req.body.opportunity_id) : null;
  const title = String(req.body?.title ?? '').trim() || 'Direct Skill Exchange Proposal';
  const message = String(req.body?.message ?? '').trim();
  const proposedOffer = String(req.body?.proposed_offer ?? '').trim();
  const proposedNeed = String(req.body?.proposed_need ?? '').trim();

  if (!Number.isInteger(receiverId) || receiverId === senderId) {
    res.status(400).json({ error: 'Please select a valid collaborator.' });
    return;
  }

  const blocked = getBlockedUserIds(senderId);
  if (blocked.has(receiverId)) {
    res.status(403).json({ error: 'Cannot send a request to a blocked account.' });
    return;
  }

  const receiver = db.prepare('SELECT id, full_name FROM users WHERE id = ?').get(receiverId) as
    | { id: number; full_name: string }
    | undefined;
  if (!receiver) {
    res.status(404).json({ error: 'Recipient user not found.' });
    return;
  }

  let validOpportunityId: number | null = null;
  if (opportunityId !== null && Number.isInteger(opportunityId) && opportunityId > 0) {
    const oppExists = db.prepare('SELECT id FROM opportunities WHERE id = ?').get(opportunityId) as
      | { id: number }
      | undefined;
    if (oppExists) validOpportunityId = oppExists.id;
  }

  const ins = db
    .prepare(
      `INSERT INTO collaboration_requests
        (sender_id, receiver_id, opportunity_id, title, message, proposed_offer, proposed_need, status)
       VALUES (?, ?, ?, ?, ?, ?, ?, 'pending')`
    )
    .run(senderId, receiverId, validOpportunityId, title, message, proposedOffer, proposedNeed);

  const reqId = Number(ins.lastInsertRowid);

  createNotification(
    receiverId,
    'collaboration_request',
    'New Collaboration Request',
    `${req.user!.full_name} sent a request: "${title}".`,
    'collaborations',
    reqId
  );

  // Seed opening message so the pair can immediately chat
  if (message) {
    db.prepare(
      `INSERT INTO messages (sender_id, receiver_id, collaboration_id, content, is_read) VALUES (?, ?, ?, ?, 0)`
    ).run(senderId, receiverId, reqId, `[Collaboration Proposal: ${title}] ${message}`);
  }

  res.status(201).json({ id: reqId });
});

app.patch('/api/collaborations/:id', requireAuth, (req: AuthedRequest, res) => {
  const userId = req.user!.id;
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) {
    res.status(400).json({ error: 'Invalid collaboration request ID.' });
    return;
  }
  const action = String(req.body?.action ?? '').trim();
  const proposedChanges = String(req.body?.proposed_changes ?? '').trim();

  const existing = db.prepare('SELECT * FROM collaboration_requests WHERE id = ?').get(id) as
    | { id: number; sender_id: number; receiver_id: number; title: string; status: string }
    | undefined;

  if (!existing) {
    res.status(404).json({ error: 'Collaboration request not found.' });
    return;
  }
  if (existing.sender_id !== userId && existing.receiver_id !== userId) {
    res.status(403).json({ error: 'Not authorized to modify this collaboration.' });
    return;
  }

  let nextStatus = existing.status;
  let notifyUserId = existing.sender_id === userId ? existing.receiver_id : existing.sender_id;
  let notifType = 'collaboration_update';
  let notifTitle = 'Collaboration Updated';
  let notifBody = `${req.user!.full_name} updated "${existing.title}".`;

  if (action === 'accept') {
    if (existing.status !== 'pending' && existing.status !== 'changes_proposed') {
      res.status(400).json({ error: 'Only open requests can be accepted.' });
      return;
    }
    if (existing.receiver_id !== userId && existing.status !== 'changes_proposed') {
      res.status(403).json({ error: 'Only the recipient can accept a pending request.' });
      return;
    }
    nextStatus = 'accepted';
    notifType = 'request_accepted';
    notifTitle = 'Collaboration Request Accepted';
    notifBody = `${req.user!.full_name} accepted "${existing.title}".`;
  } else if (action === 'reject') {
    if (existing.status !== 'pending' && existing.status !== 'changes_proposed') {
      res.status(400).json({ error: 'Only open requests can be declined.' });
      return;
    }
    if (existing.receiver_id !== userId) {
      res.status(403).json({ error: 'Only the recipient can decline a request.' });
      return;
    }
    nextStatus = 'rejected';
    notifTitle = 'Collaboration Request Declined';
    notifBody = `${req.user!.full_name} declined "${existing.title}".`;
  } else if (action === 'withdraw') {
    if (existing.status !== 'pending' && existing.status !== 'changes_proposed') {
      res.status(400).json({ error: 'Only open requests can be withdrawn.' });
      return;
    }
    if (existing.sender_id !== userId) {
      res.status(403).json({ error: 'Only the sender can withdraw a request.' });
      return;
    }
    nextStatus = 'withdrawn';
    notifTitle = 'Collaboration Request Withdrawn';
    notifBody = `${req.user!.full_name} withdrew "${existing.title}".`;
  } else if (action === 'propose_changes') {
    if (existing.status !== 'pending' && existing.status !== 'changes_proposed') {
      res.status(400).json({ error: 'Changes can only be proposed on open requests.' });
      return;
    }
    if (!proposedChanges) {
      res.status(400).json({ error: 'Please describe your proposed changes.' });
      return;
    }
    nextStatus = 'changes_proposed';
    notifTitle = 'Changes Proposed to Collaboration';
    notifBody = `${req.user!.full_name} proposed adjustments on "${existing.title}": ${proposedChanges.slice(0, 100)}`;
  } else if (action === 'complete') {
    if (existing.status !== 'accepted') {
      res.status(400).json({ error: 'Only accepted collaborations can be marked completed.' });
      return;
    }
    nextStatus = 'completed';
    notifType = 'collaboration_completed';
    notifTitle = 'Collaboration Marked Completed';
    notifBody = `${req.user!.full_name} marked "${existing.title}" as completed. You can now leave a review.`;
  } else {
    res.status(400).json({ error: 'Unsupported action.' });
    return;
  }

  db.prepare(
    `UPDATE collaboration_requests SET status = ?, proposed_changes = COALESCE(NULLIF(?, ''), proposed_changes), updated_at = datetime('now') WHERE id = ?`
  ).run(nextStatus, proposedChanges, id);

  createNotification(notifyUserId, notifType, notifTitle, notifBody, 'collaborations', id);
  res.json({ ok: true, status: nextStatus });
});

app.post('/api/reviews', requireAuth, (req: AuthedRequest, res) => {
  const reviewerId = req.user!.id;
  const revieweeId = Number(req.body?.reviewee_id);
  const rating = Number(req.body?.rating);
  const comment = String(req.body?.comment ?? '').trim();
  const collaborationId = req.body?.collaboration_id ? Number(req.body.collaboration_id) : null;

  if (!Number.isInteger(revieweeId) || revieweeId <= 0 || revieweeId === reviewerId) {
    res.status(400).json({ error: 'Please select a valid collaborator to review.' });
    return;
  }
  if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
    res.status(400).json({ error: 'Rating must be an integer between 1 and 5.' });
    return;
  }
  const reviewee = db.prepare('SELECT id FROM users WHERE id = ?').get(revieweeId) as { id: number } | undefined;
  if (!reviewee) {
    res.status(404).json({ error: 'User not found.' });
    return;
  }

  let validCollabId: number | null = null;
  if (collaborationId !== null && Number.isInteger(collaborationId) && collaborationId > 0) {
    const collab = db
      .prepare('SELECT id FROM collaboration_requests WHERE id = ? AND (sender_id = ? OR receiver_id = ?)')
      .get(collaborationId, reviewerId, reviewerId) as { id: number } | undefined;
    if (collab) {
      validCollabId = collab.id;
      const dup = db
        .prepare('SELECT id FROM reviews WHERE reviewer_id = ? AND reviewee_id = ? AND collaboration_id = ?')
        .get(reviewerId, revieweeId, validCollabId) as { id: number } | undefined;
      if (dup) {
        res.status(409).json({ error: 'You have already submitted a review for this collaboration.' });
        return;
      }
    }
  }

  db.prepare(
    `INSERT INTO reviews (reviewer_id, reviewee_id, collaboration_id, rating, comment) VALUES (?, ?, ?, ?, ?)`
  ).run(reviewerId, revieweeId, validCollabId, rating, comment);

  createNotification(
    revieweeId,
    'review_received',
    `New ${rating}-Star Collaboration Review`,
    `${req.user!.full_name} left feedback on your profile.`,
    'portfolio'
  );

  res.status(201).json({ ok: true });
});

// ==========================================
// 7. MESSAGES & NOTIFICATIONS
// ==========================================

app.get('/api/messages/conversations', requireAuth, (req: AuthedRequest, res) => {
  const userId = req.user!.id;
  const blocked = getBlockedUserIds(userId);

  const rawMessages = db
    .prepare(
      `SELECT id, sender_id, receiver_id, content, is_read, created_at
       FROM messages
       WHERE sender_id = ? OR receiver_id = ?
       ORDER BY created_at DESC, id DESC`
    )
    .all(userId, userId) as {
    id: number;
    sender_id: number;
    receiver_id: number;
    content: string;
    is_read: number;
    created_at: string;
  }[];

  const byPartner = new Map<
    number,
    { last_message: string; last_message_at: string; unread_count: number }
  >();

  for (const m of rawMessages) {
    const partnerId = m.sender_id === userId ? m.receiver_id : m.sender_id;
    if (blocked.has(partnerId)) continue;
    const entry = byPartner.get(partnerId);
    if (!entry) {
      byPartner.set(partnerId, {
        last_message: m.content,
        last_message_at: m.created_at,
        unread_count: m.receiver_id === userId && m.is_read === 0 ? 1 : 0,
      });
    } else if (m.receiver_id === userId && m.is_read === 0) {
      entry.unread_count += 1;
    }
  }

  const conversations = [];
  for (const [partnerId, summary] of byPartner.entries()) {
    const u = db
      .prepare(
        `SELECT u.full_name, u.is_demo, u.is_verified, COALESCE(p.headline, u.category) as headline
         FROM users u LEFT JOIN profiles p ON p.user_id = u.id WHERE u.id = ?`
      )
      .get(partnerId) as
      | { full_name: string; is_demo: number; is_verified: number; headline: string }
      | undefined;
    if (!u) continue;
    conversations.push({
      partner_id: partnerId,
      partner_name: u.full_name,
      partner_headline: u.headline,
      partner_is_demo: u.is_demo === 1,
      partner_is_verified: u.is_verified === 1,
      ...summary,
    });
  }

  res.json({ conversations });
});

app.get('/api/messages/:partnerId', requireAuth, (req: AuthedRequest, res) => {
  const userId = req.user!.id;
  const partnerId = Number(req.params.partnerId);
  if (!Number.isInteger(partnerId) || partnerId <= 0) {
    res.status(400).json({ error: 'Invalid conversation partner.' });
    return;
  }

  const partnerExists = db.prepare('SELECT id FROM users WHERE id = ?').get(partnerId) as { id: number } | undefined;
  if (!partnerExists) {
    res.status(404).json({ error: 'Conversation partner not found.' });
    return;
  }

  const blocked = getBlockedUserIds(userId);
  if (blocked.has(partnerId)) {
    res.status(403).json({ error: 'Conversation is unavailable because this user is blocked.' });
    return;
  }

  db.prepare(`UPDATE messages SET is_read = 1 WHERE sender_id = ? AND receiver_id = ? AND is_read = 0`).run(
    partnerId,
    userId
  );

  const rows = db
    .prepare(
      `SELECT id, sender_id, receiver_id, collaboration_id, content, is_read, created_at
       FROM messages
       WHERE (sender_id = ? AND receiver_id = ?) OR (sender_id = ? AND receiver_id = ?)
       ORDER BY created_at ASC, id ASC`
    )
    .all(userId, partnerId, partnerId, userId) as Record<string, unknown>[];

  const messages = rows.map((m) => ({
    id: Number(m.id),
    sender_id: Number(m.sender_id),
    receiver_id: Number(m.receiver_id),
    collaboration_id: m.collaboration_id ? Number(m.collaboration_id) : null,
    content: String(m.content),
    is_read: Number(m.is_read) === 1,
    created_at: String(m.created_at),
  }));

  res.json({ messages });
});

app.post('/api/messages', requireAuth, (req: AuthedRequest, res) => {
  const senderId = req.user!.id;
  const receiverId = Number(req.body?.receiver_id);
  const content = String(req.body?.content ?? '').trim();
  const collaborationId = req.body?.collaboration_id ? Number(req.body.collaboration_id) : null;

  if (!Number.isInteger(receiverId) || receiverId <= 0 || receiverId === senderId) {
    res.status(400).json({ error: 'Invalid recipient.' });
    return;
  }
  if (!content || content.length > 2000) {
    res.status(400).json({ error: 'Message must be between 1 and 2,000 characters.' });
    return;
  }
  const recipientExists = db.prepare('SELECT id FROM users WHERE id = ?').get(receiverId) as { id: number } | undefined;
  if (!recipientExists) {
    res.status(404).json({ error: 'Recipient account not found.' });
    return;
  }
  const blocked = getBlockedUserIds(senderId);
  if (blocked.has(receiverId)) {
    res.status(403).json({ error: 'Cannot message a blocked user.' });
    return;
  }

  let validCollabId: number | null = null;
  if (collaborationId !== null && Number.isInteger(collaborationId) && collaborationId > 0) {
    const collab = db.prepare('SELECT id FROM collaboration_requests WHERE id = ?').get(collaborationId) as
      | { id: number }
      | undefined;
    if (collab) validCollabId = collab.id;
  }

  const ins = db
    .prepare(
      `INSERT INTO messages (sender_id, receiver_id, collaboration_id, content, is_read) VALUES (?, ?, ?, ?, 0)`
    )
    .run(senderId, receiverId, validCollabId, content);

  const inserted = db.prepare('SELECT * FROM messages WHERE id = ?').get(Number(ins.lastInsertRowid)) as Record<
    string,
    unknown
  >;

  res.status(201).json({
    message: {
      id: Number(inserted.id),
      sender_id: Number(inserted.sender_id),
      receiver_id: Number(inserted.receiver_id),
      collaboration_id: inserted.collaboration_id ? Number(inserted.collaboration_id) : null,
      content: String(inserted.content),
      is_read: false,
      created_at: String(inserted.created_at),
    },
  });
});

app.get('/api/notifications', requireAuth, (req: AuthedRequest, res) => {
  const rows = db
    .prepare(
      `SELECT id, type, title, body, link_tab, related_id, is_read, created_at
       FROM notifications WHERE user_id = ? ORDER BY created_at DESC, id DESC LIMIT 50`
    )
    .all(req.user!.id) as Record<string, unknown>[];

  const notifications = rows.map((n) => ({
    id: Number(n.id),
    type: String(n.type),
    title: String(n.title),
    body: String(n.body),
    link_tab: String(n.link_tab ?? 'overview'),
    related_id: n.related_id ? Number(n.related_id) : null,
    is_read: Number(n.is_read) === 1,
    created_at: String(n.created_at),
  }));

  res.json({
    notifications,
    unread_count: notifications.filter((n) => !n.is_read).length,
  });
});

app.post('/api/notifications/mark-read', requireAuth, (req: AuthedRequest, res) => {
  const notificationId = req.body?.id ? Number(req.body.id) : null;
  if (notificationId) {
    db.prepare('UPDATE notifications SET is_read = 1 WHERE id = ? AND user_id = ?').run(notificationId, req.user!.id);
  } else {
    db.prepare('UPDATE notifications SET is_read = 1 WHERE user_id = ?').run(req.user!.id);
  }
  res.json({ ok: true });
});

// ==========================================
// 8. TRUST, SAFETY & ACCOUNT SETTINGS
// ==========================================

app.post('/api/safety/report', requireAuth, (req: AuthedRequest, res) => {
  const reporterId = req.user!.id;
  const reportedUserId = Number(req.body?.reported_user_id);
  const reason = String(req.body?.reason ?? '').trim();
  const details = String(req.body?.details ?? '').trim();

  if (!Number.isInteger(reportedUserId) || reportedUserId <= 0 || reportedUserId === reporterId || !reason) {
    res.status(400).json({ error: 'Valid user and report reason are required.' });
    return;
  }
  const targetExists = db.prepare('SELECT id FROM users WHERE id = ?').get(reportedUserId) as { id: number } | undefined;
  if (!targetExists) {
    res.status(404).json({ error: 'Reported user not found.' });
    return;
  }

  db.prepare(
    `INSERT INTO reports (reporter_id, reported_user_id, reason, details, status) VALUES (?, ?, ?, ?, 'submitted')`
  ).run(reporterId, reportedUserId, reason, details);

  res.status(201).json({ ok: true, message: 'Report recorded for review.' });
});

app.get('/api/safety/blocks', requireAuth, (req: AuthedRequest, res) => {
  const blocked = db
    .prepare(
      `SELECT b.blocked_id as user_id, u.full_name, COALESCE(p.headline, u.category) as headline, b.created_at
       FROM user_blocks b
       JOIN users u ON u.id = b.blocked_id
       LEFT JOIN profiles p ON p.user_id = b.blocked_id
       WHERE b.blocker_id = ?
       ORDER BY b.created_at DESC`
    )
    .all(req.user!.id);

  const reports = db
    .prepare(
      `SELECT r.id, r.reported_user_id, u.full_name as reported_name, r.reason, r.status, r.created_at
       FROM reports r
       JOIN users u ON u.id = r.reported_user_id
       WHERE r.reporter_id = ?
       ORDER BY r.created_at DESC`
    )
    .all(req.user!.id);

  res.json({ blocked, reports });
});

app.post('/api/safety/block', requireAuth, (req: AuthedRequest, res) => {
  const blockerId = req.user!.id;
  const blockedId = Number(req.body?.blocked_user_id);
  if (!Number.isInteger(blockedId) || blockedId <= 0 || blockedId === blockerId) {
    res.status(400).json({ error: 'Invalid user to block.' });
    return;
  }
  const targetExists = db.prepare('SELECT id FROM users WHERE id = ?').get(blockedId) as { id: number } | undefined;
  if (!targetExists) {
    res.status(404).json({ error: 'User not found.' });
    return;
  }
  db.prepare(`INSERT OR IGNORE INTO user_blocks (blocker_id, blocked_id) VALUES (?, ?)`).run(blockerId, blockedId);
  res.json({ ok: true });
});

app.delete('/api/safety/block/:userId', requireAuth, (req: AuthedRequest, res) => {
  const blockedId = Number(req.params.userId);
  if (!Number.isInteger(blockedId) || blockedId <= 0) {
    res.status(400).json({ error: 'Invalid user ID.' });
    return;
  }
  db.prepare(`DELETE FROM user_blocks WHERE blocker_id = ? AND blocked_id = ?`).run(req.user!.id, blockedId);
  res.json({ ok: true });
});

app.put('/api/settings/password', requireAuth, (req: AuthedRequest, res) => {
  if (req.user!.is_demo === 1) {
    res.status(400).json({ error: 'Demo account passwords cannot be modified. Create a personal account to customize credentials.' });
    return;
  }
  const currentPassword = String(req.body?.current_password ?? '');
  const newPassword = String(req.body?.new_password ?? '');
  const passErr = validatePasswordStrength(newPassword);
  if (passErr) {
    res.status(400).json({ error: passErr });
    return;
  }
  const row = db.prepare('SELECT password_hash FROM users WHERE id = ?').get(req.user!.id) as
    | { password_hash: string }
    | undefined;
  if (!row || !verifyPassword(currentPassword, row.password_hash)) {
    res.status(401).json({ error: 'Current password is incorrect.' });
    return;
  }
  db.prepare('UPDATE users SET password_hash = ? WHERE id = ?').run(hashPassword(newPassword), req.user!.id);
  res.json({ ok: true, message: 'Password updated successfully.' });
});

// Return clean JSON 404 for unknown API paths instead of falling through to SPA HTML
app.all('/api/*', (_req, res) => {
  res.status(404).json({ error: 'API route not found.' });
});

// Global Express error handler so malformed JSON or unexpected errors always return JSON
app.use((err: unknown, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
  if (err && typeof err === 'object' && 'type' in err && (err as { type?: string }).type === 'entity.parse.failed') {
    res.status(400).json({ error: 'Invalid JSON request body.' });
    return;
  }
  const message = err instanceof Error ? err.message : 'An unexpected server error occurred.';
  res.status(500).json({ error: message });
});

// ==========================================
// VITE / PRODUCTION STATIC SERVING
// ==========================================

async function startServer() {
  const PORT = 3000;
  const isProd = process.env.NODE_ENV === 'production';

  if (!isProd) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`NEXORA server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
