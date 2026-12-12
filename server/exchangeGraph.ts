import { db } from './db.ts';
import {
  computeSkillPairSimilarity,
  getBlockedUserIds,
  loadAllUserCapabilitySnapshots,
  type UserCapabilitySnapshot,
} from './matching.ts';
import type { DiscoveredCycle, ExchangeEdge } from '../src/types.ts';

interface GraphEdge {
  from: number;
  to: number;
  skill: string;
  matchType: 'exact' | 'semantic';
  strength: number;
}

/**
 * Builds a directed value-flow graph from live SQLite users:
 * Directed edge U -> V exists when U offers a skill/service that satisfies a listed need of V.
 */
export function buildExchangeDirectedGraph(currentUserId: number): {
  nodes: Map<number, UserCapabilitySnapshot>;
  adjacency: Map<number, GraphEdge[]>;
  allEdges: ExchangeEdge[];
} {
  const snapshots = loadAllUserCapabilitySnapshots();
  const blockedIds = getBlockedUserIds(currentUserId);

  const nodes = new Map<number, UserCapabilitySnapshot>();
  for (const s of snapshots) {
    if (blockedIds.has(s.userId)) continue;
    nodes.set(s.userId, s);
  }

  const adjacency = new Map<number, GraphEdge[]>();
  const allEdges: ExchangeEdge[] = [];

  for (const u of nodes.values()) {
    adjacency.set(u.userId, []);
  }

  for (const giver of nodes.values()) {
    if (giver.offers.length === 0) continue;
    for (const receiver of nodes.values()) {
      if (giver.userId === receiver.userId) continue;
      if (receiver.needs.length === 0) continue;

      let bestScore = 0;
      let bestSkill = '';
      let bestType: 'exact' | 'semantic' = 'semantic';

      for (const offer of giver.offers) {
        for (const need of receiver.needs) {
          const sim = computeSkillPairSimilarity(need, offer);
          if (sim.score > bestScore) {
            bestScore = sim.score;
            bestSkill = offer;
            bestType = sim.matchType === 'exact' ? 'exact' : 'semantic';
          }
        }
      }

      // Require strong complementary threshold so cycles are genuinely feasible
      if (bestScore >= 0.72) {
        const edge: GraphEdge = {
          from: giver.userId,
          to: receiver.userId,
          skill: bestSkill,
          matchType: bestType,
          strength: Math.round(bestScore * 100),
        };
        adjacency.get(giver.userId)?.push(edge);
        allEdges.push({
          from_user_id: giver.userId,
          from_name: giver.fullName,
          to_user_id: receiver.userId,
          to_name: receiver.fullName,
          skill_exchanged: bestSkill,
          match_type: bestType,
          strength: edge.strength,
        });
      }
    }
  }

  return { nodes, adjacency, allEdges };
}

/**
 * Canonicalizes a cycle by rotating it so the smallest userId is first,
 * preventing duplicate reporting of A->B->C->A, B->C->A->B, and C->A->B->C.
 */
function canonicalizeCycle(userIds: number[]): { signature: string; rotatedIndex: number } {
  let minIdx = 0;
  for (let i = 1; i < userIds.length; i++) {
    if (userIds[i] < userIds[minIdx]) minIdx = i;
  }
  const rotated = [...userIds.slice(minIdx), ...userIds.slice(0, minIdx)];
  return {
    signature: rotated.join('->'),
    rotatedIndex: minIdx,
  };
}

/**
 * Discovers simple directed circular exchanges of length [minLength..maxLength] (default 3..5).
 * Validates feasibility: every participant strictly gives a real offered skill AND receives a real needed skill.
 */
export function discoverCircularExchanges(
  currentUserId: number,
  options?: { minLength?: number; maxLength?: number; onlyMine?: boolean }
): {
  cycles: DiscoveredCycle[];
  graphSummary: { total_nodes: number; total_directed_edges: number; max_depth_searched: number };
} {
  const minLength = Math.max(3, options?.minLength ?? 3);
  const maxLength = Math.min(6, Math.max(minLength, options?.maxLength ?? 5));

  const { nodes, adjacency, allEdges } = buildExchangeDirectedGraph(currentUserId);
  const nodeIds = Array.from(nodes.keys()).sort((a, b) => a - b);

  const seenSignatures = new Set<string>();
  const rawCycles: { nodeSeq: number[]; edgeSeq: GraphEdge[] }[] = [];
  const MAX_CYCLES_LIMIT = 40;

  // Bounded DFS from each node in ascending ID order; only visit nodes >= startId to avoid duplicates
  for (const startId of nodeIds) {
    if (rawCycles.length >= MAX_CYCLES_LIMIT) break;

    const visited = new Set<number>([startId]);
    const pathNodes: number[] = [startId];
    const pathEdges: GraphEdge[] = [];

    const dfs = (currentId: number) => {
      if (rawCycles.length >= MAX_CYCLES_LIMIT) return;
      const outEdges = adjacency.get(currentId) ?? [];

      for (const edge of outEdges) {
        if (edge.to === startId) {
          if (pathNodes.length >= minLength && pathNodes.length <= maxLength) {
            const { signature } = canonicalizeCycle(pathNodes);
            if (!seenSignatures.has(signature)) {
              seenSignatures.add(signature);
              rawCycles.push({
                nodeSeq: [...pathNodes],
                edgeSeq: [...pathEdges, edge],
              });
            }
          }
          continue;
        }

        if (edge.to < startId) continue;
        if (visited.has(edge.to)) continue;
        if (pathNodes.length >= maxLength) continue;

        visited.add(edge.to);
        pathNodes.push(edge.to);
        pathEdges.push(edge);
        dfs(edge.to);
        pathEdges.pop();
        pathNodes.pop();
        visited.delete(edge.to);
      }
    };

    dfs(startId);
  }

  // Load existing persisted exchange networks so UI reflects live confirmation status
  const storedExchanges = db
    .prepare('SELECT id, cycle_signature, status FROM exchange_networks WHERE status != ?')
    .all('cancelled') as { id: number; cycle_signature: string; status: string }[];
  const storedBySig = new Map(storedExchanges.map((e) => [e.cycle_signature, e]));

  const discovered: DiscoveredCycle[] = [];

  for (const c of rawCycles) {
    const { signature, rotatedIndex } = canonicalizeCycle(c.nodeSeq);
    const orderedNodes = [...c.nodeSeq.slice(rotatedIndex), ...c.nodeSeq.slice(0, rotatedIndex)];
    const orderedEdges = [...c.edgeSeq.slice(rotatedIndex), ...c.edgeSeq.slice(0, rotatedIndex)];

    const includesCurrent = orderedNodes.includes(currentUserId);
    if (options?.onlyMine && !includesCurrent) continue;

    // Feasibility check: every node must both give an offered skill and receive a needed skill
    let allSatisfied = orderedNodes.length >= 3 && orderedNodes.length === orderedEdges.length;
    const participants: DiscoveredCycle['participants'] = [];
    const edges: ExchangeEdge[] = [];
    let strengthSum = 0;

    for (let i = 0; i < orderedNodes.length; i++) {
      const uid = orderedNodes[i];
      const snap = nodes.get(uid);
      const outEdge = orderedEdges[i];
      const inEdge = orderedEdges[(i - 1 + orderedEdges.length) % orderedEdges.length];

      if (!snap || !outEdge || !inEdge || outEdge.strength < 70 || inEdge.strength < 70) {
        allSatisfied = false;
        break;
      }

      const toSnap = nodes.get(outEdge.to)!;
      const fromSnap = nodes.get(inEdge.from)!;

      strengthSum += outEdge.strength;

      participants.push({
        user_id: uid,
        full_name: snap.fullName,
        headline: snap.headline,
        category: snap.category,
        is_demo: snap.isDemo,
        is_verified: snap.isVerified,
        gives_skill: outEdge.skill,
        gives_to_name: toSnap.fullName,
        gives_to_user_id: toSnap.userId,
        receives_skill: inEdge.skill,
        receives_from_name: fromSnap.fullName,
        receives_from_user_id: fromSnap.userId,
      });

      edges.push({
        from_user_id: outEdge.from,
        from_name: snap.fullName,
        to_user_id: outEdge.to,
        to_name: toSnap.fullName,
        skill_exchanged: outEdge.skill,
        match_type: outEdge.matchType,
        strength: outEdge.strength,
      });
    }

    if (!allSatisfied) continue;

    const existing = storedBySig.get(signature);
    discovered.push({
      cycle_signature: signature,
      cycle_length: orderedNodes.length,
      is_mutually_beneficial: allSatisfied,
      includes_current_user: includesCurrent,
      average_strength: Math.round(strengthSum / orderedEdges.length),
      participants,
      edges,
      existing_exchange_id: existing?.id ?? null,
      existing_status: existing?.status ?? null,
    });
  }

  // Sort: cycles involving current user first, then higher strength, then cleaner 3-4 loops
  discovered.sort((a, b) => {
    if (a.includes_current_user !== b.includes_current_user) {
      return a.includes_current_user ? -1 : 1;
    }
    if (b.average_strength !== a.average_strength) {
      return b.average_strength - a.average_strength;
    }
    return a.cycle_length - b.cycle_length;
  });

  return {
    cycles: discovered,
    graphSummary: {
      total_nodes: nodes.size,
      total_directed_edges: allEdges.length,
      max_depth_searched: maxLength,
    },
  };
}
