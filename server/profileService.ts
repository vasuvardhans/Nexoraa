import { db, safeJsonParse } from './db.ts';
import { evaluateUserVerification } from './auth.ts';
import type {
  OpportunityItem,
  PortfolioProject,
  ServiceItem,
  UserProfileBundle,
  UserReview,
  UserSkill,
} from '../src/types.ts';

export function getUserProfileBundle(userId: number, includePrivate = false): UserProfileBundle | null {
  const user = db
    .prepare(
      `SELECT id, email, full_name, category, is_demo, is_verified, onboarding_completed, created_at
       FROM users WHERE id = ?`
    )
    .get(userId) as
    | {
        id: number;
        email: string;
        full_name: string;
        category: string;
        is_demo: number;
        is_verified: number;
        onboarding_completed: number;
        created_at: string;
      }
    | undefined;

  if (!user) return null;

  const profileRow = db
    .prepare(
      `SELECT avatar_url, headline, location, profession, bio, interests_json, experience_level, languages_json, preferred_collaboration_type, looking_for_json
       FROM profiles WHERE user_id = ?`
    )
    .get(userId) as
    | {
        avatar_url: string;
        headline: string;
        location: string;
        profession: string;
        bio: string;
        interests_json: string;
        experience_level: string;
        languages_json: string;
        preferred_collaboration_type: string;
        looking_for_json: string;
      }
    | undefined;

  const skills = db
    .prepare('SELECT id, skill_name, proficiency, years_experience FROM user_skills WHERE user_id = ? ORDER BY years_experience DESC')
    .all(userId) as UserSkill[];

  const projectRows = db
    .prepare(
      `SELECT id, title, description, technologies_json, project_url, github_url, created_at
       FROM portfolio_projects WHERE user_id = ? ORDER BY created_at DESC`
    )
    .all(userId) as {
    id: number;
    title: string;
    description: string;
    technologies_json: string;
    project_url: string;
    github_url: string;
    created_at: string;
  }[];

  const projects: PortfolioProject[] = projectRows.map((p) => ({
    id: p.id,
    title: p.title,
    description: p.description,
    technologies: safeJsonParse<string[]>(p.technologies_json, []),
    project_url: p.project_url || '',
    github_url: p.github_url || '',
    created_at: p.created_at,
  }));

  const services = db
    .prepare('SELECT id, title, description, category, delivery_format FROM services WHERE user_id = ? ORDER BY created_at DESC')
    .all(userId) as ServiceItem[];

  const oppRows = db
    .prepare(
      `SELECT id, user_id, title, description, natural_prompt, skills_offered_json, skills_required_json,
              resources_offered_json, resources_required_json, collaboration_objectives, category,
              experience_requirement, preferred_collaboration_type, expected_outcome, status, created_at
       FROM opportunities WHERE user_id = ? ORDER BY created_at DESC`
    )
    .all(userId) as {
    id: number;
    user_id: number;
    title: string;
    description: string;
    natural_prompt: string;
    skills_offered_json: string;
    skills_required_json: string;
    resources_offered_json: string;
    resources_required_json: string;
    collaboration_objectives: string;
    category: string;
    experience_requirement: string;
    preferred_collaboration_type: string;
    expected_outcome: string;
    status: string;
    created_at: string;
  }[];

  const opportunities: OpportunityItem[] = oppRows.map((o) => ({
    id: o.id,
    user_id: o.user_id,
    creator_name: user.full_name,
    creator_headline: profileRow?.headline || user.category,
    creator_is_demo: user.is_demo === 1,
    creator_is_verified: user.is_verified === 1,
    title: o.title,
    description: o.description,
    natural_prompt: o.natural_prompt,
    skills_offered: safeJsonParse<string[]>(o.skills_offered_json, []),
    skills_required: safeJsonParse<string[]>(o.skills_required_json, []),
    resources_offered: safeJsonParse<string[]>(o.resources_offered_json, []),
    resources_required: safeJsonParse<string[]>(o.resources_required_json, []),
    collaboration_objectives: o.collaboration_objectives,
    category: o.category,
    experience_requirement: o.experience_requirement,
    preferred_collaboration_type: o.preferred_collaboration_type,
    expected_outcome: o.expected_outcome,
    status: o.status,
    created_at: o.created_at,
  }));

  const reviews = db
    .prepare(
      `SELECT r.id, r.reviewer_id, u.full_name as reviewer_name, COALESCE(p.headline, u.category) as reviewer_headline,
              r.rating, r.comment, r.created_at
       FROM reviews r
       JOIN users u ON u.id = r.reviewer_id
       LEFT JOIN profiles p ON p.user_id = r.reviewer_id
       WHERE r.reviewee_id = ?
       ORDER BY r.created_at DESC`
    )
    .all(userId) as UserReview[];

  const completedCollabCount = (
    db
      .prepare(
        `SELECT COUNT(*) as c FROM collaboration_requests
         WHERE (sender_id = ? OR receiver_id = ?) AND status = 'completed'`
      )
      .get(userId, userId) as { c: number }
  ).c;

  const completedExchangesCount = (
    db
      .prepare(
        `SELECT COUNT(*) as c FROM exchange_participants ep
         JOIN exchange_networks en ON en.id = ep.exchange_id
         WHERE ep.user_id = ? AND en.status = 'completed'`
      )
      .get(userId) as { c: number }
  ).c;

  const avgRating =
    reviews.length > 0
      ? Number((reviews.reduce((acc, r) => acc + r.rating, 0) / reviews.length).toFixed(1))
      : null;

  const profile = {
    avatar_url: profileRow?.avatar_url || '',
    headline: profileRow?.headline || '',
    location: profileRow?.location || '',
    profession: profileRow?.profession || '',
    bio: profileRow?.bio || '',
    interests: safeJsonParse<string[]>(profileRow?.interests_json, []),
    experience_level: profileRow?.experience_level || 'Intermediate',
    languages: safeJsonParse<string[]>(profileRow?.languages_json, ['English']),
    preferred_collaboration_type: profileRow?.preferred_collaboration_type || 'Skill Exchange',
    looking_for: safeJsonParse<string[]>(profileRow?.looking_for_json, []),
  };

  // Profile completion percentage (transparent 8-point calculation)
  const checks = [
    Boolean(profile.headline.trim()),
    Boolean(profile.location.trim()),
    Boolean(profile.profession.trim()),
    Boolean(profile.bio.trim().length >= 15),
    skills.length > 0,
    projects.length > 0,
    services.length > 0,
    profile.looking_for.length > 0 || opportunities.length > 0,
  ];
  const completion = Math.round((checks.filter(Boolean).length / checks.length) * 100);

  const verification = evaluateUserVerification(userId);

  return {
    id: user.id,
    email: includePrivate ? user.email : '',
    full_name: user.full_name,
    category: user.category,
    is_demo: user.is_demo === 1,
    is_verified: verification.verified,
    onboarding_completed: user.onboarding_completed === 1,
    created_at: user.created_at,
    profile,
    skills,
    projects,
    services,
    opportunities,
    reviews,
    average_rating: avgRating,
    completed_collaborations: completedCollabCount + completedExchangesCount,
    profile_completion: completion,
    verification_criteria: verification.criteria,
  };
}
