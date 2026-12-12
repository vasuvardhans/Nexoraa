import Database from 'better-sqlite3';
import fs from 'fs';
import path from 'path';

const dataDir = path.resolve(process.cwd(), 'data');
if (!fs.existsSync(dataDir)) {
  fs.mkdirSync(dataDir, { recursive: true });
}

const dbPath = path.join(dataDir, 'nexora.db');
export const db = new Database(dbPath);

db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');

export function initializeDatabase(): void {
  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      email TEXT NOT NULL UNIQUE,
      password_hash TEXT NOT NULL,
      full_name TEXT NOT NULL,
      category TEXT NOT NULL DEFAULT 'Developer',
      is_demo INTEGER NOT NULL DEFAULT 0,
      is_verified INTEGER NOT NULL DEFAULT 0,
      onboarding_completed INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS sessions (
      token TEXT PRIMARY KEY,
      user_id INTEGER NOT NULL,
      expires_at TEXT NOT NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS profiles (
      user_id INTEGER PRIMARY KEY,
      avatar_url TEXT DEFAULT '',
      headline TEXT DEFAULT '',
      location TEXT DEFAULT '',
      profession TEXT DEFAULT '',
      bio TEXT DEFAULT '',
      interests_json TEXT NOT NULL DEFAULT '[]',
      experience_level TEXT NOT NULL DEFAULT 'Intermediate',
      languages_json TEXT NOT NULL DEFAULT '["English"]',
      preferred_collaboration_type TEXT NOT NULL DEFAULT 'Skill Exchange',
      looking_for_json TEXT NOT NULL DEFAULT '[]',
      updated_at TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS skills (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL UNIQUE,
      normalized_name TEXT NOT NULL,
      domain TEXT NOT NULL DEFAULT 'General'
    );

    CREATE TABLE IF NOT EXISTS user_skills (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      skill_id INTEGER,
      skill_name TEXT NOT NULL,
      proficiency TEXT NOT NULL DEFAULT 'Intermediate',
      years_experience REAL NOT NULL DEFAULT 1,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
      FOREIGN KEY (skill_id) REFERENCES skills(id) ON DELETE SET NULL
    );

    CREATE TABLE IF NOT EXISTS portfolios (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL UNIQUE,
      summary TEXT DEFAULT '',
      website_url TEXT DEFAULT '',
      github_url TEXT DEFAULT '',
      verification_notes TEXT DEFAULT '',
      updated_at TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS portfolio_projects (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      portfolio_id INTEGER NOT NULL,
      user_id INTEGER NOT NULL,
      title TEXT NOT NULL,
      description TEXT NOT NULL DEFAULT '',
      technologies_json TEXT NOT NULL DEFAULT '[]',
      project_url TEXT DEFAULT '',
      github_url TEXT DEFAULT '',
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY (portfolio_id) REFERENCES portfolios(id) ON DELETE CASCADE,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS services (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      title TEXT NOT NULL,
      description TEXT DEFAULT '',
      category TEXT DEFAULT 'General',
      delivery_format TEXT DEFAULT 'Remote',
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS opportunities (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      title TEXT NOT NULL,
      description TEXT NOT NULL,
      natural_prompt TEXT DEFAULT '',
      skills_offered_json TEXT NOT NULL DEFAULT '[]',
      skills_required_json TEXT NOT NULL DEFAULT '[]',
      resources_offered_json TEXT NOT NULL DEFAULT '[]',
      resources_required_json TEXT NOT NULL DEFAULT '[]',
      collaboration_objectives TEXT DEFAULT '',
      category TEXT NOT NULL DEFAULT 'Technology',
      experience_requirement TEXT NOT NULL DEFAULT 'Any',
      preferred_collaboration_type TEXT NOT NULL DEFAULT 'Skill Exchange',
      expected_outcome TEXT DEFAULT '',
      status TEXT NOT NULL DEFAULT 'active',
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS opportunity_requirements (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      opportunity_id INTEGER NOT NULL,
      requirement_type TEXT NOT NULL CHECK(requirement_type IN ('offer', 'need')),
      label TEXT NOT NULL,
      normalized_label TEXT NOT NULL,
      FOREIGN KEY (opportunity_id) REFERENCES opportunities(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS opportunity_matches (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      source_user_id INTEGER NOT NULL,
      target_user_id INTEGER NOT NULL,
      opportunity_id INTEGER,
      match_score REAL NOT NULL,
      breakdown_json TEXT NOT NULL DEFAULT '{}',
      rationale TEXT DEFAULT '',
      computed_at TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY (source_user_id) REFERENCES users(id) ON DELETE CASCADE,
      FOREIGN KEY (target_user_id) REFERENCES users(id) ON DELETE CASCADE,
      FOREIGN KEY (opportunity_id) REFERENCES opportunities(id) ON DELETE SET NULL
    );

    CREATE TABLE IF NOT EXISTS exchange_networks (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      cycle_signature TEXT NOT NULL UNIQUE,
      title TEXT NOT NULL,
      cycle_length INTEGER NOT NULL,
      status TEXT NOT NULL DEFAULT 'proposed',
      agreement_summary TEXT NOT NULL DEFAULT '',
      created_by INTEGER NOT NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY (created_by) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS exchange_participants (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      exchange_id INTEGER NOT NULL,
      user_id INTEGER NOT NULL,
      position INTEGER NOT NULL,
      gives_skill TEXT NOT NULL,
      receives_skill TEXT NOT NULL,
      gives_to_user_id INTEGER NOT NULL,
      receives_from_user_id INTEGER NOT NULL,
      confirmed INTEGER NOT NULL DEFAULT 0,
      confirmed_at TEXT,
      FOREIGN KEY (exchange_id) REFERENCES exchange_networks(id) ON DELETE CASCADE,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
      FOREIGN KEY (gives_to_user_id) REFERENCES users(id) ON DELETE CASCADE,
      FOREIGN KEY (receives_from_user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS collaboration_requests (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      sender_id INTEGER NOT NULL,
      receiver_id INTEGER NOT NULL,
      opportunity_id INTEGER,
      title TEXT NOT NULL,
      message TEXT NOT NULL DEFAULT '',
      proposed_offer TEXT NOT NULL DEFAULT '',
      proposed_need TEXT NOT NULL DEFAULT '',
      status TEXT NOT NULL DEFAULT 'pending',
      proposed_changes TEXT DEFAULT '',
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY (sender_id) REFERENCES users(id) ON DELETE CASCADE,
      FOREIGN KEY (receiver_id) REFERENCES users(id) ON DELETE CASCADE,
      FOREIGN KEY (opportunity_id) REFERENCES opportunities(id) ON DELETE SET NULL
    );

    CREATE TABLE IF NOT EXISTS messages (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      sender_id INTEGER NOT NULL,
      receiver_id INTEGER NOT NULL,
      collaboration_id INTEGER,
      content TEXT NOT NULL,
      is_read INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY (sender_id) REFERENCES users(id) ON DELETE CASCADE,
      FOREIGN KEY (receiver_id) REFERENCES users(id) ON DELETE CASCADE,
      FOREIGN KEY (collaboration_id) REFERENCES collaboration_requests(id) ON DELETE SET NULL
    );

    CREATE TABLE IF NOT EXISTS notifications (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      type TEXT NOT NULL,
      title TEXT NOT NULL,
      body TEXT NOT NULL,
      link_tab TEXT DEFAULT 'overview',
      related_id INTEGER,
      is_read INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS reviews (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      reviewer_id INTEGER NOT NULL,
      reviewee_id INTEGER NOT NULL,
      collaboration_id INTEGER,
      rating INTEGER NOT NULL CHECK(rating >= 1 AND rating <= 5),
      comment TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY (reviewer_id) REFERENCES users(id) ON DELETE CASCADE,
      FOREIGN KEY (reviewee_id) REFERENCES users(id) ON DELETE CASCADE,
      FOREIGN KEY (collaboration_id) REFERENCES collaboration_requests(id) ON DELETE SET NULL
    );

    CREATE TABLE IF NOT EXISTS reports (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      reporter_id INTEGER NOT NULL,
      reported_user_id INTEGER NOT NULL,
      reason TEXT NOT NULL,
      details TEXT DEFAULT '',
      status TEXT NOT NULL DEFAULT 'submitted',
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY (reporter_id) REFERENCES users(id) ON DELETE CASCADE,
      FOREIGN KEY (reported_user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS user_blocks (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      blocker_id INTEGER NOT NULL,
      blocked_id INTEGER NOT NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      UNIQUE(blocker_id, blocked_id),
      FOREIGN KEY (blocker_id) REFERENCES users(id) ON DELETE CASCADE,
      FOREIGN KEY (blocked_id) REFERENCES users(id) ON DELETE CASCADE
    );
  `);
}

export function normalizeSkillLabel(label: string): string {
  return label.trim().toLowerCase().replace(/[^a-z0-9+#\s]/g, ' ').replace(/\s+/g, ' ').trim();
}

export function ensureSkill(name: string, domain = 'General'): number {
  const trimmed = name.trim();
  const normalized = normalizeSkillLabel(trimmed);
  const existing = db.prepare('SELECT id FROM skills WHERE LOWER(name) = LOWER(?)').get(trimmed) as { id: number } | undefined;
  if (existing) return existing.id;
  const result = db.prepare('INSERT INTO skills (name, normalized_name, domain) VALUES (?, ?, ?)').run(trimmed, normalized, domain);
  return Number(result.lastInsertRowid);
}

export function safeJsonParse<T>(raw: string | null | undefined, fallback: T): T {
  if (!raw) return fallback;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export function isValidSafeUrl(url: string | undefined | null): boolean {
  if (!url || !url.trim()) return true;
  const trimmed = url.trim();
  if (trimmed.startsWith('/src/assets/')) return true;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

export function createNotification(
  userId: number,
  type: string,
  title: string,
  body: string,
  linkTab = 'overview',
  relatedId: number | null = null
): void {
  db.prepare(
    `INSERT INTO notifications (user_id, type, title, body, link_tab, related_id) VALUES (?, ?, ?, ?, ?, ?)`
  ).run(userId, type, title, body, linkTab, relatedId);
}
