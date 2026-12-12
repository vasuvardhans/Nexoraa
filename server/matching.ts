import { db, normalizeSkillLabel, safeJsonParse } from './db.ts';
import type { MatchResult } from '../src/types.ts';

/**
 * Semantic skill & service taxonomy clusters for deterministic semantic similarity scoring
 * alongside exact token matching.
 */
const SEMANTIC_CLUSTERS: Record<string, string[]> = {
  python: ['python', 'python tutoring', 'fastapi', 'django', 'flask', 'machine learning', 'ai', 'data analysis', 'automation scripts', 'scripting'],
  sql_data: ['sql', 'postgresql', 'sqlite', 'mysql', 'database', 'database design', 'database architecture', 'data pipelines', 'data analysis', 'analytics', 'backend'],
  ui_design: ['ui ux', 'ui/ux', 'ui ux design', 'figma', 'interface design', 'product design', 'prototyping', 'design systems', 'wireframing'],
  graphic_brand: ['graphic design', 'brand identity', 'branding', 'logo design', 'illustration', 'visual identity', 'thumbnail system', 'editorial design'],
  video_motion: ['video editing', 'motion graphics', 'premiere', 'davinci resolve', 'storyboarding', 'product launch trailer', 'youtube editing', 'animation'],
  web_frontend: ['web development', 'react', 'react frontend', 'typescript', 'javascript', 'frontend', 'tailwind', 'nextjs', 'html', 'css', 'full stack'],
  backend_node: ['node js', 'nodejs', 'express', 'api', 'backend', 'system architecture', 'typescript', 'distributed systems'],
  marketing_growth: ['growth marketing', 'marketing', 'seo', 'go to market', 'go to market strategy', 'copywriting', 'pitch deck strategy', 'content strategy', 'launch campaign'],
  photo_3d: ['product photography', 'photography', '3d visuals', '3d rendering', 'blender', 'studio art direction', 'creative direction', 'lighting design'],
};

function getClustersForTerm(term: string): Set<string> {
  const norm = normalizeSkillLabel(term);
  const words = new Set(norm.split(' ').filter(Boolean));
  const matched = new Set<string>();
  for (const [cluster, keywords] of Object.entries(SEMANTIC_CLUSTERS)) {
    for (const kw of keywords) {
      if (norm === kw) {
        matched.add(cluster);
        break;
      }
      if (kw.includes(' ')) {
        if (norm.includes(kw)) {
          matched.add(cluster);
          break;
        }
      } else if (kw.length >= 3 && words.has(kw)) {
        matched.add(cluster);
        break;
      }
    }
  }
  return matched;
}

export function computeSkillPairSimilarity(needTerm: string, offerTerm: string): {
  score: number;
  matchType: 'exact' | 'semantic' | 'none';
} {
  const a = normalizeSkillLabel(needTerm);
  const b = normalizeSkillLabel(offerTerm);
  if (!a || !b) return { score: 0, matchType: 'none' };

  if (a === b) return { score: 1.0, matchType: 'exact' };
  if (a.includes(b) || b.includes(a)) {
    const shorter = Math.min(a.length, b.length);
    if (shorter >= 3) return { score: 0.92, matchType: 'exact' };
  }

  // Token overlap (Jaccard)
  const tokensA = new Set(a.split(' ').filter((t) => t.length > 1));
  const tokensB = new Set(b.split(' ').filter((t) => t.length > 1));
  let intersection = 0;
  for (const t of tokensA) {
    if (tokensB.has(t)) intersection++;
  }
  const union = new Set([...tokensA, ...tokensB]).size;
  const jaccard = union > 0 ? intersection / union : 0;
  if (jaccard >= 0.5) {
    return { score: Math.min(0.88, 0.72 + jaccard * 0.2), matchType: 'exact' };
  }

  // Cluster semantic equivalence
  const clustersA = getClustersForTerm(a);
  const clustersB = getClustersForTerm(b);
  for (const c of clustersA) {
    if (clustersB.has(c)) {
      return { score: 0.74, matchType: 'semantic' };
    }
  }

  if (jaccard >= 0.25) {
    return { score: 0.55, matchType: 'semantic' };
  }

  return { score: 0, matchType: 'none' };
}

export interface UserCapabilitySnapshot {
  userId: number;
  fullName: string;
  headline: string;
  category: string;
  location: string;
  experienceLevel: string;
  preferredCollaborationType: string;
  isDemo: boolean;
  isVerified: boolean;
  offers: string[];
  services: string[];
  needs: string[];
  activeOpportunityId: number | null;
  activeOpportunityTitle: string | null;
  activeOpportunityCategory: string | null;
}

export function getBlockedUserIds(userId: number): Set<number> {
  const rows = db
    .prepare('SELECT blocker_id, blocked_id FROM user_blocks WHERE blocker_id = ? OR blocked_id = ?')
    .all(userId, userId) as { blocker_id: number; blocked_id: number }[];
  const set = new Set<number>();
  for (const r of rows) {
    if (r.blocker_id === userId) set.add(r.blocked_id);
    if (r.blocked_id === userId) set.add(r.blocker_id);
  }
  return set;
}

function dedupeTerms(terms: string[]): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const t of terms) {
    const clean = t.trim();
    const norm = normalizeSkillLabel(clean);
    if (clean && norm && !seen.has(norm)) {
      seen.add(norm);
      out.push(clean);
    }
  }
  return out;
}

export function loadAllUserCapabilitySnapshots(): UserCapabilitySnapshot[] {
  const users = db
    .prepare(
      `SELECT u.id, u.full_name, u.category, u.is_demo, u.is_verified,
              p.headline, p.location, p.experience_level, p.preferred_collaboration_type, p.looking_for_json
       FROM users u
       LEFT JOIN profiles p ON p.user_id = u.id`
    )
    .all() as {
    id: number;
    full_name: string;
    category: string;
    is_demo: number;
    is_verified: number;
    headline: string | null;
    location: string | null;
    experience_level: string | null;
    preferred_collaboration_type: string | null;
    looking_for_json: string | null;
  }[];

  const allSkills = db.prepare('SELECT user_id, skill_name FROM user_skills').all() as {
    user_id: number;
    skill_name: string;
  }[];
  const allServices = db.prepare('SELECT user_id, title FROM services').all() as {
    user_id: number;
    title: string;
  }[];
  const allProjects = db
    .prepare('SELECT user_id, technologies_json FROM portfolio_projects')
    .all() as { user_id: number; technologies_json: string }[];
  const allOpps = db
    .prepare(
      `SELECT id, user_id, title, category, skills_offered_json, skills_required_json
       FROM opportunities
       WHERE status = 'active'
       ORDER BY created_at DESC, id DESC`
    )
    .all() as {
    id: number;
    user_id: number;
    title: string;
    category: string;
    skills_offered_json: string;
    skills_required_json: string;
  }[];

  const skillsByUser = new Map<number, string[]>();
  for (const s of allSkills) {
    const arr = skillsByUser.get(s.user_id) ?? [];
    arr.push(s.skill_name);
    skillsByUser.set(s.user_id, arr);
  }

  const servicesByUser = new Map<number, string[]>();
  for (const s of allServices) {
    const arr = servicesByUser.get(s.user_id) ?? [];
    arr.push(s.title);
    servicesByUser.set(s.user_id, arr);
  }

  const oppsByUser = new Map<
    number,
    { id: number; title: string; category: string; offered: string[]; required: string[] }[]
  >();
  for (const o of allOpps) {
    const arr = oppsByUser.get(o.user_id) ?? [];
    arr.push({
      id: o.id,
      title: o.title,
      category: o.category,
      offered: safeJsonParse<string[]>(o.skills_offered_json, []),
      required: safeJsonParse<string[]>(o.skills_required_json, []),
    });
    oppsByUser.set(o.user_id, arr);
  }

  const projectTechByUser = new Map<number, string[]>();
  for (const p of allProjects) {
    const techs = safeJsonParse<string[]>(p.technologies_json, []);
    if (techs.length > 0) {
      const arr = projectTechByUser.get(p.user_id) ?? [];
      arr.push(...techs);
      projectTechByUser.set(p.user_id, arr);
    }
  }

  return users.map((u) => {
    const uSkills = skillsByUser.get(u.id) ?? [];
    const uServices = servicesByUser.get(u.id) ?? [];
    const uProjectTech = projectTechByUser.get(u.id) ?? [];
    const uOpps = oppsByUser.get(u.id) ?? [];
    const profileNeeds = safeJsonParse<string[]>(u.looking_for_json, []);

    const oppOffers = uOpps.flatMap((o) => o.offered);
    const oppNeeds = uOpps.flatMap((o) => o.required);

    return {
      userId: u.id,
      fullName: u.full_name,
      headline: u.headline || u.category,
      category: u.category,
      location: u.location || 'Remote',
      experienceLevel: u.experience_level || 'Intermediate',
      preferredCollaborationType: u.preferred_collaboration_type || 'Skill Exchange',
      isDemo: u.is_demo === 1,
      isVerified: u.is_verified === 1,
      offers: dedupeTerms([...uServices, ...uSkills, ...uProjectTech, ...oppOffers]),
      services: dedupeTerms(uServices),
      needs: dedupeTerms([...oppNeeds, ...profileNeeds]),
      activeOpportunityId: uOpps[0]?.id ?? null,
      activeOpportunityTitle: uOpps[0]?.title ?? null,
      activeOpportunityCategory: uOpps[0]?.category ?? null,
    };
  });
}

function experienceCompatibility(a: string, b: string): number {
  const rank: Record<string, number> = { Beginner: 1, Intermediate: 2, Advanced: 3, Expert: 4 };
  const ra = rank[a] ?? 2;
  const rb = rank[b] ?? 2;
  const diff = Math.abs(ra - rb);
  if (diff === 0) return 1.0;
  if (diff === 1) return 0.85;
  return 0.65;
}

export function computeMatchesForUser(
  currentUserId: number,
  filters?: { skill?: string; category?: string; experience?: string; location?: string }
): MatchResult[] {
  const snapshots = loadAllUserCapabilitySnapshots();
  const blockedIds = getBlockedUserIds(currentUserId);
  const me = snapshots.find((s) => s.userId === currentUserId);
  if (!me) return [];

  const results: MatchResult[] = [];

  for (const candidate of snapshots) {
    if (candidate.userId === currentUserId) continue;
    if (blockedIds.has(candidate.userId)) continue;

    // Optional filters
    if (filters?.category && filters.category !== 'All' && candidate.category.toLowerCase() !== filters.category.toLowerCase()) {
      continue;
    }
    if (filters?.experience && filters.experience !== 'All' && candidate.experienceLevel.toLowerCase() !== filters.experience.toLowerCase()) {
      continue;
    }
    if (filters?.location && filters.location.trim()) {
      if (!candidate.location.toLowerCase().includes(filters.location.trim().toLowerCase())) {
        continue;
      }
    }
    if (filters?.skill && filters.skill.trim()) {
      const q = filters.skill.trim().toLowerCase();
      const hasSkill = [...candidate.offers, ...candidate.needs].some((t) => t.toLowerCase().includes(q));
      if (!hasSkill) continue;
    }

    // 1. Need Fulfillment: How well candidate's offers satisfy my needs
    const theyContribute: string[] = [];
    let needBestSum = 0;
    let semanticBonusCount = 0;

    if (me.needs.length > 0 && candidate.offers.length > 0) {
      for (const myNeed of me.needs) {
        let best = 0;
        let bestOffer = '';
        let bestType: 'exact' | 'semantic' | 'none' = 'none';
        for (const candOffer of candidate.offers) {
          const sim = computeSkillPairSimilarity(myNeed, candOffer);
          if (sim.score > best) {
            best = sim.score;
            bestOffer = candOffer;
            bestType = sim.matchType;
          }
        }
        if (best >= 0.55) {
          needBestSum += best;
          if (!theyContribute.includes(bestOffer)) theyContribute.push(bestOffer);
          if (bestType === 'semantic') semanticBonusCount++;
        }
      }
    }

    // 2. Mutual Reciprocity: How well my offers satisfy candidate's needs
    const theyReceive: string[] = [];
    let recipBestSum = 0;

    if (candidate.needs.length > 0 && me.offers.length > 0) {
      for (const candNeed of candidate.needs) {
        let best = 0;
        let bestOffer = '';
        for (const myOffer of me.offers) {
          const sim = computeSkillPairSimilarity(candNeed, myOffer);
          if (sim.score > best) {
            best = sim.score;
            bestOffer = myOffer;
          }
        }
        if (best >= 0.55) {
          recipBestSum += best;
          if (!theyReceive.includes(bestOffer)) theyReceive.push(bestOffer);
        }
      }
    }

    const needScore =
      me.needs.length > 0 ? Math.min(1, needBestSum / Math.min(me.needs.length, 2)) : 0;
    const recipScore =
      candidate.needs.length > 0 ? Math.min(1, recipBestSum / Math.min(candidate.needs.length, 2)) : 0;

    // 3. Semantic domain alignment (shared domain clusters between overall profiles)
    const myClusters = new Set<string>([...me.offers, ...me.needs].flatMap((t) => [...getClustersForTerm(t)]));
    const candClusters = new Set<string>([...candidate.offers, ...candidate.needs].flatMap((t) => [...getClustersForTerm(t)]));
    let sharedClusters = 0;
    for (const c of myClusters) {
      if (candClusters.has(c)) sharedClusters++;
    }
    const semanticScore =
      myClusters.size + candClusters.size > 0
        ? Math.min(1, (sharedClusters * 2 + semanticBonusCount * 0.5) / Math.max(2, myClusters.size))
        : 0.25;

    // 4. Profile & collaboration preference alignment
    const expCompat = experienceCompatibility(me.experienceLevel, candidate.experienceLevel);
    const collabCompat =
      me.preferredCollaborationType.toLowerCase() === candidate.preferredCollaborationType.toLowerCase()
        ? 1.0
        : 0.72;
    const profileCompat = expCompat * 0.55 + collabCompat * 0.45;

    // Transparent weighted total (0–100)
    // Need fulfillment 42%, Mutual reciprocity 33%, Semantic alignment 13%, Profile compatibility 12%
    const rawTotal =
      needScore * 42 + recipScore * 33 + semanticScore * 13 + profileCompat * 12;
    const matchScore = Math.max(18, Math.min(99, Math.round(rawTotal)));

    // Build clear, natural match note
    let rationale = '';
    if (theyContribute.length > 0 && theyReceive.length > 0) {
      rationale = `Good two-way fit: ${candidate.fullName} can help with ${theyContribute.slice(0, 2).join(' and ')}, while you can help them with ${theyReceive.slice(0, 2).join(' and ')}.`;
    } else if (theyContribute.length > 0) {
      rationale = `${candidate.fullName} offers ${theyContribute.slice(0, 2).join(' and ')}, which matches what you are looking for. They are also a great fit for a 3-person skill swap.`;
    } else if (theyReceive.length > 0) {
      rationale = `${candidate.fullName} is looking for ${theyReceive.slice(0, 2).join(' and ')}, which you already offer—making them easy to include in a group skill exchange.`;
    } else {
      rationale = `Works in ${candidate.category.toLowerCase()} with similar ${candidate.preferredCollaborationType.toLowerCase()} goals and related project experience.`;
    }

    results.push({
      user_id: candidate.userId,
      full_name: candidate.fullName,
      headline: candidate.headline,
      category: candidate.category,
      location: candidate.location,
      experience_level: candidate.experienceLevel,
      preferred_collaboration_type: candidate.preferredCollaborationType,
      is_demo: candidate.isDemo,
      is_verified: candidate.isVerified,
      skills_offered: candidate.offers.slice(0, 6),
      services_offered: candidate.services.slice(0, 4),
      requirements: candidate.needs.slice(0, 5),
      match_score: matchScore,
      breakdown: {
        need_fulfillment: Math.round(needScore * 100),
        mutual_reciprocity: Math.round(recipScore * 100),
        semantic_alignment: Math.round(semanticScore * 100),
        profile_compatibility: Math.round(profileCompat * 100),
      },
      what_they_contribute: theyContribute,
      what_they_receive: theyReceive,
      rationale,
      active_opportunity_id: candidate.activeOpportunityId,
      active_opportunity_title: candidate.activeOpportunityTitle,
    });
  }

  results.sort((a, b) => b.match_score - a.match_score);

  // Persist fresh match records in opportunity_matches for analytics & auditability
  const persistTx = db.transaction((topMatches: MatchResult[]) => {
    db.prepare('DELETE FROM opportunity_matches WHERE source_user_id = ?').run(currentUserId);
    const stmt = db.prepare(
      `INSERT INTO opportunity_matches (source_user_id, target_user_id, opportunity_id, match_score, breakdown_json, rationale)
       VALUES (?, ?, ?, ?, ?, ?)`
    );
    for (const m of topMatches.slice(0, 12)) {
      stmt.run(
        currentUserId,
        m.user_id,
        m.active_opportunity_id,
        m.match_score,
        JSON.stringify(m.breakdown),
        m.rationale
      );
    }
  });
  persistTx(results);

  return results;
}

/**
 * Compares AI-extracted project requirements against the logged-in user's real SQLite portfolio,
 * filters out skills the user already has, and finds the highest-rated people for each missing skill.
 */
export function evaluateProjectSkillGapAndFindBestRated(
  currentUserId: number,
  extracted: {
    project_title: string;
    project_summary: string;
    suggested_category: string;
    provider: string;
    required_skills: {
      skill: string;
      category: string;
      priority: 'Essential' | 'Recommended';
      reason: string;
    }[];
  }
) {
  const snapshots = loadAllUserCapabilitySnapshots();
  const blockedIds = getBlockedUserIds(currentUserId);
  const me = snapshots.find((s) => s.userId === currentUserId);
  const myPortfolioSkills = me ? me.offers : [];

  // Load real rating stats, latest review snippets, completed counts, and per-user skill proficiencies
  const ratingRows = db
    .prepare(
      `SELECT reviewee_id, ROUND(AVG(rating), 2) as avg_rating, COUNT(*) as review_count
       FROM reviews
       GROUP BY reviewee_id`
    )
    .all() as { reviewee_id: number; avg_rating: number; review_count: number }[];
  const ratingsMap = new Map(ratingRows.map((r) => [r.reviewee_id, r]));

  const latestReviews = db
    .prepare(
      `SELECT reviewee_id, comment FROM reviews ORDER BY created_at DESC, id DESC`
    )
    .all() as { reviewee_id: number; comment: string }[];
  const latestReviewMap = new Map<number, string>();
  for (const r of latestReviews) {
    if (!latestReviewMap.has(r.reviewee_id) && r.comment.trim()) {
      latestReviewMap.set(r.reviewee_id, r.comment.trim());
    }
  }

  const skillMetaRows = db
    .prepare(`SELECT user_id, skill_name, proficiency, years_experience FROM user_skills`)
    .all() as { user_id: number; skill_name: string; proficiency: string; years_experience: number }[];
  const skillMetaByUser = new Map<
    number,
    { skill_name: string; proficiency: string; years_experience: number }[]
  >();
  for (const row of skillMetaRows) {
    const arr = skillMetaByUser.get(row.user_id) ?? [];
    arr.push(row);
    skillMetaByUser.set(row.user_id, arr);
  }

  const completedCollabRows = db
    .prepare(
      `SELECT user_id, COUNT(*) as c FROM (
         SELECT sender_id as user_id FROM collaboration_requests WHERE status = 'completed'
         UNION ALL
         SELECT receiver_id as user_id FROM collaboration_requests WHERE status = 'completed'
         UNION ALL
         SELECT ep.user_id FROM exchange_participants ep
         JOIN exchange_networks en ON en.id = ep.exchange_id WHERE en.status = 'completed'
       ) GROUP BY user_id`
    )
    .all() as { user_id: number; c: number }[];
  const completedMap = new Map(completedCollabRows.map((r) => [r.user_id, r.c]));

  const assessedSkills: {
    skill: string;
    category: string;
    priority: 'Essential' | 'Recommended';
    reason: string;
    status: 'covered' | 'missing';
    covered_by_portfolio_skill?: string;
  }[] = [];

  const coveredSkills: typeof assessedSkills = [];
  const missingGroups: {
    missing_skill: string;
    category: string;
    priority: string;
    reason: string;
    candidates: {
      user_id: number;
      full_name: string;
      headline: string;
      category: string;
      location: string;
      is_demo: boolean;
      is_verified: boolean;
      average_rating: number | null;
      review_count: number;
      completed_collaborations: number;
      matched_skill: string;
      match_type: 'exact' | 'semantic';
      skill_strength: number;
      proficiency: string;
      years_experience: number;
      offers: string[];
      needs: string[];
      latest_review_snippet: string | null;
    }[];
  }[] = [];

  for (const reqSkill of extracted.required_skills) {
    // 1. Check if current user's portfolio already covers this skill
    let bestMine = 0;
    let bestMineLabel = '';
    for (const mySkill of myPortfolioSkills) {
      const sim = computeSkillPairSimilarity(reqSkill.skill, mySkill);
      if (sim.score > bestMine) {
        bestMine = sim.score;
        bestMineLabel = mySkill;
      }
    }

    if (bestMine >= 0.72) {
      const item = {
        ...reqSkill,
        status: 'covered' as const,
        covered_by_portfolio_skill: bestMineLabel,
      };
      assessedSkills.push(item);
      coveredSkills.push(item);
      continue;
    }

    // 2. Skill is missing from user's portfolio -> find best-rated people who offer it
    const missingItem = {
      ...reqSkill,
      status: 'missing' as const,
    };
    assessedSkills.push(missingItem);

    const candidates: (typeof missingGroups)[number]['candidates'] = [];

    for (const candidate of snapshots) {
      if (candidate.userId === currentUserId) continue;
      if (blockedIds.has(candidate.userId)) continue;

      let bestSim = 0;
      let matchedLabel = '';
      let matchType: 'exact' | 'semantic' = 'semantic';

      for (const offer of candidate.offers) {
        const sim = computeSkillPairSimilarity(reqSkill.skill, offer);
        if (sim.score > bestSim) {
          bestSim = sim.score;
          matchedLabel = offer;
          matchType = sim.matchType === 'exact' ? 'exact' : 'semantic';
        }
      }

      if (bestSim < 0.70) continue;

      const userMeta = skillMetaByUser.get(candidate.userId) ?? [];
      const matchingMeta = userMeta.find(
        (m) => computeSkillPairSimilarity(matchedLabel, m.skill_name).score >= 0.72
      );
      const ratingInfo = ratingsMap.get(candidate.userId);

      candidates.push({
        user_id: candidate.userId,
        full_name: candidate.fullName,
        headline: candidate.headline,
        category: candidate.category,
        location: candidate.location,
        is_demo: candidate.isDemo,
        is_verified: candidate.isVerified,
        average_rating: ratingInfo ? Number(ratingInfo.avg_rating) : null,
        review_count: ratingInfo ? Number(ratingInfo.review_count) : 0,
        completed_collaborations: completedMap.get(candidate.userId) ?? 0,
        matched_skill: matchedLabel,
        match_type: matchType,
        skill_strength: Math.round(bestSim * 100),
        proficiency: matchingMeta?.proficiency ?? candidate.experienceLevel,
        years_experience: matchingMeta?.years_experience ?? 2,
        offers: candidate.offers.slice(0, 5),
        needs: candidate.needs.slice(0, 4),
        latest_review_snippet: latestReviewMap.get(candidate.userId) ?? null,
      });
    }

    // Rank strictly by Best Rated first, then review count, then skill fit & verification
    candidates.sort((a, b) => {
      const rateA = a.average_rating ?? -1;
      const rateB = b.average_rating ?? -1;
      if (rateB !== rateA) return rateB - rateA;
      if (b.review_count !== a.review_count) return b.review_count - a.review_count;
      if (b.skill_strength !== a.skill_strength) return b.skill_strength - a.skill_strength;
      if (a.is_verified !== b.is_verified) return a.is_verified ? -1 : 1;
      return b.years_experience - a.years_experience;
    });

    missingGroups.push({
      missing_skill: reqSkill.skill,
      category: reqSkill.category,
      priority: reqSkill.priority,
      reason: reqSkill.reason,
      candidates: candidates.slice(0, 5),
    });
  }

  return {
    project_title: extracted.project_title,
    project_summary: extracted.project_summary,
    suggested_category: extracted.suggested_category,
    provider: extracted.provider,
    user_portfolio_skills: myPortfolioSkills,
    required_skills: assessedSkills,
    covered_skills: coveredSkills,
    missing_skills: missingGroups,
  };
}

