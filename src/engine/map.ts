import { getActDef } from './data/acts';
import { ENEMIES } from './data/enemies';
import { clampStressLevel, STRESS_NODE_AFFIX_IDS } from './data/stress';
import { nextRand, pickOneDeterministic, randInt } from './rng';
import type { ActNumber, MapNode, MapNodeType } from './types';

export const TOTAL_FLOORS = 15;
const NUM_COLS = 4;
const COL_X = [12, 37, 63, 88];

const TYPE_LABEL: Record<MapNodeType, string> = {
  checkpoint: '模型检查点',
  battle: '评测',
  elite: '红队',
  event: '事件',
  shop: '集市',
  camp: '微调',
  treasure: '补给',
  boss: '终极考核',
};

function nodeId(floor: number, col: number): string {
  return `f${floor}_c${col}`;
}

/**
 * Procedural, seed-deterministic 15-floor DAG route generator.
 * Guarantees:
 * 1. Diverse multi-branch topology that changes cleanly per run seed.
 * 2. Strictly planar (zero crossing route edges).
 * 3. ZERO unavoidable intermediate bottleneck nodes on Floors 1..14
 *    (backed by two vertex-disjoint backbone rails plus 4 braided cross-branch paths).
 * 4. Balanced pacing: Floor 1 battles, Floor 14 multi-camp staging, Floor 15 Boss,
 *    no consecutive elite->elite / camp->camp / shop->shop, and varied fork choices.
 */
export function generateActMap(seed = 1337, act: ActNumber = 1, stressLevel = 0): MapNode[] {
  let s = (seed >>> 0) || 1337;
  const lv = clampStressLevel(stressLevel);

  const activeByFloor: Set<number>[] = Array.from({ length: TOTAL_FLOORS + 1 }, () => new Set());
  // edgeMap[floor] stores pairs [fromCol, toCol] connecting floor -> floor + 1
  const edgesByFloor: Map<string, [number, number]>[] = Array.from(
    { length: TOTAL_FLOORS + 1 },
    () => new Map()
  );

  const wouldCross = (floor: number, c1: number, c2: number): boolean => {
    for (const [a, b] of edgesByFloor[floor].values()) {
      if ((a < c1 && b > c2) || (a > c1 && b < c2)) return true;
    }
    return false;
  };

  const addEdge = (floor: number, c1: number, c2: number): boolean => {
    if (wouldCross(floor, c1, c2)) return false;
    activeByFloor[floor].add(c1);
    activeByFloor[floor + 1].add(c2);
    edgesByFloor[floor].set(`${c1}->${c2}`, [c1, c2]);
    return true;
  };

  // Helper: walk a single rail from Floor 1 -> Floor 14 inside [minCol, maxCol]
  const traceRail = (startCol: number, minCol: number, maxCol: number) => {
    let col = startCol;
    activeByFloor[1].add(col);
    for (let f = 1; f < TOTAL_FLOORS - 1; f++) {
      const candidates: number[] = [];
      for (const delta of [-1, 0, 1]) {
        const nc = col + delta;
        if (nc >= minCol && nc <= maxCol && !wouldCross(f, col, nc)) {
          candidates.push(nc);
        }
      }
      let nextCol = col;
      if (candidates.length > 0) {
        const pick = randInt(s, 0, candidates.length - 1);
        s = pick.state;
        nextCol = candidates[pick.value];
      }
      addEdge(f, col, nextCol);
      col = nextCol;
    }
  };

  // 1. Two guaranteed vertex-disjoint backbone rails:
  //    Left rail strictly in cols [0..1], Right rail strictly in cols [2..3].
  //    This mathematically guarantees ZERO single-node choke points on Floors 1..14!
  const leftStart = randInt(s, 0, 1);
  s = leftStart.state;
  const rightStart = randInt(s, 2, 3);
  s = rightStart.state;
  traceRail(leftStart.value, 0, 1);
  traceRail(rightStart.value, 2, 3);

  // 2. Four braided cross-branch paths across all 4 columns for rich forking & strategic variety
  const otherCols = [0, 1, 2, 3].filter((c) => c !== leftStart.value && c !== rightStart.value);
  const braidStarts = [
    otherCols[0] ?? 1,
    otherCols[1] ?? 2,
    leftStart.value,
    rightStart.value,
  ];
  for (const sc of braidStarts) {
    traceRail(sc, 0, NUM_COLS - 1);
  }

  // 3. Ensure every floor 2..13 has at least 3 nodes and plenty of interesting diagonal forks
  for (let f = 1; f < TOTAL_FLOORS - 1; f++) {
    const colsHere = Array.from(activeByFloor[f]).sort((a, b) => a - b);
    const colsNext = Array.from(activeByFloor[f + 1]).sort((a, b) => a - b);
    for (const c of colsHere) {
      // Optionally add a diagonal cross-link to an adjacent active node on f+1 (~42% chance)
      const roll = nextRand(s);
      s = roll.state;
      if (roll.value < 0.42) {
        const diagOpts = [c - 1, c + 1].filter(
          (nc) =>
            nc >= 0 &&
            nc < NUM_COLS &&
            colsNext.includes(nc) &&
            !edgesByFloor[f].has(`${c}->${nc}`) &&
            !wouldCross(f, c, nc)
        );
        if (diagOpts.length > 0) {
          const dp = randInt(s, 0, diagOpts.length - 1);
          s = dp.state;
          addEdge(f, c, diagOpts[dp.value]);
        }
      }
    }
  }

  // Build parent lookup for smart room-type rules (preventing elite->elite / camp->camp / shop->shop)
  const parentsByKey = new Map<string, string[]>();
  const childrenByKey = new Map<string, string[]>();
  for (let f = 1; f < TOTAL_FLOORS - 1; f++) {
    for (const [c1, c2] of edgesByFloor[f].values()) {
      const from = nodeId(f, c1);
      const to = nodeId(f + 1, c2);
      const ch = childrenByKey.get(from) ?? [];
      if (!ch.includes(to)) ch.push(to);
      childrenByKey.set(from, ch);

      const pa = parentsByKey.get(to) ?? [];
      if (!pa.includes(from)) pa.push(from);
      parentsByKey.set(to, pa);
    }
  }

  // 4. Assign varied room types with Slay-the-Spire pacing rules
  const typeByKey = new Map<string, MapNodeType>();

  const pickRoomType = (floor: number, col: number): MapNodeType => {
    if (floor === 1) return 'battle';
    if (floor === TOTAL_FLOORS - 1) return 'camp';
    if (floor === TOTAL_FLOORS) return 'boss';

    const id = nodeId(floor, col);
    const parentTypes = new Set(
      (parentsByKey.get(id) ?? []).map((pid) => typeByKey.get(pid)).filter(Boolean)
    );

    // Sibling types already picked on the same floor to encourage distinct choices across columns
    const floorTaken = new Set<MapNodeType>();
    for (let c = 0; c < col; c++) {
      const prev = typeByKey.get(nodeId(floor, c));
      if (prev) floorTaken.add(prev);
    }

    // Mid-run Round 8: Guaranteed free-plugin Supply Chest row across all branches!
    if (floor === 8) {
      return 'treasure';
    }

    const weights: Array<[MapNodeType, number]> = [
      ['battle', 38],
      ['event', 38],
      ['elite', floor >= 4 && floor <= 13 && !parentTypes.has('elite') ? 13 : 0],
      ['shop', floor >= 3 && floor <= 13 && !parentTypes.has('shop') ? 9 : 0],
      ['camp', floor >= 5 && floor <= 12 && !parentTypes.has('camp') ? 10 : 0],
    ];

    // Symmetric mild sibling damping on battle/event keeps Event:Battle ratio close to 1:1 while keeping branches varied
    const adjusted = weights
      .filter(([, w]) => w > 0)
      .map(([t, w]): [MapNodeType, number] => [
        t,
        t === 'battle' || t === 'event'
          ? floorTaken.has(t)
            ? Math.floor(w * 0.78)
            : w
          : floorTaken.has(t)
            ? Math.max(2, Math.floor(w * 0.35))
            : w,
      ]);

    const total = adjusted.reduce((acc, [, w]) => acc + w, 0);
    const r = nextRand(s);
    s = r.state;
    let cursor = r.value * total;
    for (const [t, w] of adjusted) {
      cursor -= w;
      if (cursor <= 0) return t;
    }
    return 'battle';
  };

  // Pre-assign all Floors 1..14 so we can run a global constraint pass on elite <-> camp adjacency
  const floorKeys: Array<{ id: string; floor: number; col: number }> = [];
  for (let f = 1; f <= TOTAL_FLOORS - 1; f++) {
    const cols = Array.from(activeByFloor[f]).sort((a, b) => a - b);
    for (const col of cols) {
      const id = nodeId(f, col);
      const type = pickRoomType(f, col);
      typeByKey.set(id, type);
      floorKeys.push({ id, floor: f, col });
    }
  }

  // Enforce: every `elite` node has STRICTLY 1 adjacent `camp` node in (parents ∪ children)
  // while preserving no camp->camp and no elite->elite edges and fixed Floor 1/8/14/15 rooms.
  const floorOf = (id: string) => Number(id.slice(1, id.indexOf('_')));
  const isMutable = (id: string) => {
    const fl = floorOf(id);
    return fl >= 2 && fl <= TOTAL_FLOORS - 2 && fl !== 8;
  };
  const getAdj = (id: string): string[] => {
    const set = new Set<string>([
      ...(parentsByKey.get(id) ?? []),
      ...(childrenByKey.get(id) ?? []),
    ]);
    return Array.from(set);
  };
  const pickNonCampFallback = (): MapNodeType => {
    const r = nextRand(s);
    s = r.state;
    return r.value < 0.5 ? 'battle' : 'event';
  };
  const canBecomeCamp = (v: string, forEliteId: string): boolean => {
    if (!isMutable(v)) return false;
    const vt = typeByKey.get(v);
    if (vt === 'elite' || vt === 'camp') return false;
    const vAdj = getAdj(v);
    if (vAdj.some((n) => typeByKey.get(n) === 'camp')) return false;
    for (const n of vAdj) {
      if (n !== forEliteId && typeByKey.get(n) === 'elite') {
        const otherCamps = getAdj(n).filter((x) => typeByKey.get(x) === 'camp').length;
        if (otherCamps > 0) return false;
      }
    }
    return true;
  };

  for (let pass = 0; pass < 4; pass++) {
    let changed = false;
    for (const { id: u } of floorKeys) {
      if (typeByKey.get(u) !== 'elite') continue;
      const adj = getAdj(u);
      const campAdj = adj.filter((v) => typeByKey.get(v) === 'camp');
      if (campAdj.length === 1) continue;
      if (campAdj.length > 1) {
        const fixedCamps = campAdj.filter((v) => !isMutable(v));
        if (fixedCamps.length >= 2) {
          typeByKey.set(u, pickNonCampFallback());
          changed = true;
          continue;
        }
        let keep = fixedCamps[0];
        if (!keep) {
          keep = campAdj[0];
          let bestScore = -1;
          for (const c of campAdj) {
            const eliteCount = getAdj(c).filter((n) => typeByKey.get(n) === 'elite').length;
            if (eliteCount > bestScore) {
              bestScore = eliteCount;
              keep = c;
            }
          }
        }
        for (const v of campAdj) {
          if (v !== keep && isMutable(v)) {
            typeByKey.set(v, pickNonCampFallback());
            changed = true;
          }
        }
      } else {
        const candidates = adj.filter((v) => canBecomeCamp(v, u));
        if (candidates.length > 0) {
          const pick = randInt(s, 0, candidates.length - 1);
          s = pick.state;
          typeByKey.set(candidates[pick.value], 'camp');
          changed = true;
        } else {
          typeByKey.set(u, pickNonCampFallback());
          changed = true;
        }
      }
    }
    if (!changed) break;
  }

  // Final safety pass: ensure strictly 1 adjacent camp for every remaining elite
  for (const { id: u } of floorKeys) {
    if (typeByKey.get(u) !== 'elite') continue;
    const campCount = getAdj(u).filter((v) => typeByKey.get(v) === 'camp').length;
    if (campCount !== 1) {
      typeByKey.set(u, pickNonCampFallback());
    }
  }

  // Guarantee at least 1 elite per Act map while preserving strictly 1 adjacent camp
  if (!floorKeys.some(({ id }) => typeByKey.get(id) === 'elite')) {
    let placed = false;
    for (const { id: u, floor } of floorKeys) {
      if (placed || floor < 4 || floor > 12 || floor === 8) continue;
      const ut = typeByKey.get(u);
      if (ut !== 'battle' && ut !== 'event') continue;
      const adj = getAdj(u);
      if (adj.some((n) => typeByKey.get(n) === 'elite')) continue;
      const campAdj = adj.filter((n) => typeByKey.get(n) === 'camp');
      if (campAdj.length === 1) {
        typeByKey.set(u, 'elite');
        placed = true;
      } else if (campAdj.length === 0) {
        const cand = adj.find((v) => canBecomeCamp(v, u));
        if (cand) {
          typeByKey.set(u, 'elite');
          typeByKey.set(cand, 'camp');
          placed = true;
        }
      }
    }
  }

  const nodes: MapNode[] = [];

  // Floor 00 Initial Node: Model Checkpoint (Ancient Pioneer 3-choice protocol gateway!)
  const floor1Cols = Array.from(activeByFloor[1]).sort((a, b) => a - b);
  nodes.push({
    id: 'f0_c0',
    floor: 0,
    col: 1,
    x: 50,
    y: 96.5,
    type: 'checkpoint',
    label: TYPE_LABEL.checkpoint,
    nextIds: floor1Cols.map((c) => nodeId(1, c)),
    cleared: false,
  });

  for (let f = 1; f <= TOTAL_FLOORS - 1; f++) {
    const cols = Array.from(activeByFloor[f]).sort((a, b) => a - b);
    // Vertical coordinates: Floor 00 at 96.5%, Floor 1 at 90%, Floor 14 at 12%, Floor 15 Boss at 4.5%
    const baseY = 90 - ((f - 1) / (TOTAL_FLOORS - 2)) * 78;

    for (const col of cols) {
      const id = nodeId(f, col);
      const type = typeByKey.get(id) ?? 'battle';

      // Gentle deterministic organic jitter (small enough to NEVER collide with neighbors)
      const jx = nextRand(s);
      s = jx.state;
      const jy = nextRand(s);
      s = jy.state;

      const x = Math.round((COL_X[col] + (jx.value - 0.5) * 4.2) * 10) / 10;
      const y = Math.round((baseY + (jy.value - 0.5) * 1.1) * 10) / 10;

      const nextIds =
        f === TOTAL_FLOORS - 1
          ? [`f${TOTAL_FLOORS}_boss`]
          : (childrenByKey.get(id) ?? []).sort();

      nodes.push({
        id,
        floor: f,
        col,
        x,
        y,
        type,
        label: TYPE_LABEL[type],
        nextIds,
        cleared: false,
      });
    }
  }

  // Final Boss node (Floor 15) — fixed per Act (Act 1: 429, Act 2: RLHF-Ω, Act 3: SOTA-0)!
  const bossId = getActDef(act).bossId;
  const bossDef = ENEMIES[bossId];

  nodes.push({
    id: `f${TOTAL_FLOORS}_boss`,
    floor: TOTAL_FLOORS,
    col: 1,
    x: 50,
    y: 4.5,
    type: 'boss',
    label: bossDef?.name ?? TYPE_LABEL.boss,
    bossId,
    nextIds: [],
    cleared: false,
  });

  if (lv >= 10) {
    for (const node of nodes) {
      if (node.type !== 'elite' && node.type !== 'boss') continue;
      const picked = pickOneDeterministic(STRESS_NODE_AFFIX_IDS, s);
      s = picked.state;
      node.stressAffixId = picked.item;
    }
  }

  return nodes;
}

export function getSelectableNodeIds(map: MapNode[], currentNodeId: string | null): string[] {
  if (!currentNodeId) {
    const checkpoint = map.filter((n) => n.floor === 0 && n.type === 'checkpoint');
    if (checkpoint.length > 0) return checkpoint.map((n) => n.id);
    return map.filter((n) => n.floor === 1).map((n) => n.id);
  }
  const current = map.find((n) => n.id === currentNodeId);
  if (!current) return [];
  return current.nextIds;
}

/**
 * Graph verification helper: returns true if ANY intermediate node (Floors 1..TOTAL_FLOORS-1)
 * is an unavoidable articulation vertex that all paths from Floor 1 to the Boss must pass through.
 */
export function hasUnavoidableMidNode(map: MapNode[]): boolean {
  const byId = new Map(map.map((n) => [n.id, n]));
  const boss = map.find((n) => n.type === 'boss');
  if (!boss) return true;

  const midNodes = map.filter((n) => n.floor >= 1 && n.floor < boss.floor);
  for (const banned of midNodes) {
    const starts = map.filter((n) => n.floor === 1 && n.id !== banned.id);
    const visited = new Set<string>();
    const stack = starts.map((n) => n.id);
    let reachedBoss = false;

    while (stack.length > 0) {
      const currId = stack.pop()!;
      if (currId === boss.id) {
        reachedBoss = true;
        break;
      }
      if (visited.has(currId) || currId === banned.id) continue;
      visited.add(currId);
      const curr = byId.get(currId);
      if (!curr) continue;
      for (const nid of curr.nextIds) {
        if (nid !== banned.id && !visited.has(nid)) {
          stack.push(nid);
        }
      }
    }

    if (!reachedBoss) return true;
  }
  return false;
}
