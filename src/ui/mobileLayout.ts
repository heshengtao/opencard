import { CARD_BASE_H, CARD_BASE_W } from '../components/CardView';

export type LayoutMode = 'desktop' | 'compact-portrait' | 'compact-landscape';
export type CardTargetKind = 'enemy' | 'all_enemies' | 'self';

export interface HandFanInput {
  count: number;
  availableWidth: number;
  availableHeight: number;
  mode: LayoutMode;
  preferredScale?: number;
}

export interface HandFanLayout {
  scale: number;
  cardWidth: number;
  cardHeight: number;
  stepX: number;
  boxHeight: number;
  /** Highest visual top edge of resting rotated cards above the fan box's bottom edge */
  visualTopFromBottom: number;
  cards: Array<{
    x: number;
    bottom: number;
    rotation: number;
    zIndex: number;
  }>;
}

interface EnemyRectLike {
  uid: string;
  left: number;
  top: number;
  right: number;
  bottom: number;
  alive: boolean;
}

function rotatedOffsets(cardW: number, cardH: number, deg: number) {
  const rad = (deg * Math.PI) / 180;
  const cos = Math.cos(rad);
  const sin = Math.sin(rad);
  const localCorners = [
    [-cardW / 2, -cardH],
    [cardW / 2, -cardH],
    [-cardW / 2, 0],
    [cardW / 2, 0],
  ];
  let minX = Infinity;
  let maxX = -Infinity;
  let topRel = Infinity;
  let bottomRel = -Infinity;
  for (const [lx, ly] of localCorners) {
    const dx = lx * cos - ly * sin;
    const dy = lx * sin + ly * cos;
    minX = Math.min(minX, dx);
    maxX = Math.max(maxX, dx);
    topRel = Math.min(topRel, dy);
    bottomRel = Math.max(bottomRel, dy);
  }
  return { minX, maxX, topRel, bottomRel };
}

/**
 * Pure fan geometry matching:
 * position:absolute; left: calc(50% + x); bottom; width: cardWidth; height: cardHeight;
 * transform: translateX(-50%) rotate(deg); transform-origin: 50% 100%.
 *
 * Every rotated corner stays inside [0, availableWidth] x [0, availableHeight], so the
 * fan never spills into the bottom dock or off the screen edges.
 */
export function computeHandFanLayout(input: HandFanInput): HandFanLayout {
  const count = Math.max(0, Math.floor(input.count));
  const W = Math.max(1, input.availableWidth);
  const H = Math.max(1, input.availableHeight);

  if (count === 0) {
    return {
      scale: 0,
      cardWidth: 0,
      cardHeight: 0,
      stepX: 0,
      boxHeight: H,
      visualTopFromBottom: 0,
      cards: [],
    };
  }

  const maxScale =
    input.preferredScale !== undefined
      ? Math.min(1.2, Math.max(0.24, input.preferredScale))
      : input.mode === 'desktop'
        ? 0.68
        : input.mode === 'compact-portrait'
          ? W < 340
            ? 0.5
            : W < 370
              ? 0.53
              : 0.56
          : 0.52;
  const minScale = 0.22;
  const mid = (count - 1) / 2;
  const angleStep = count <= 4 ? 4.8 : count <= 7 ? 3.2 : 2.2;
  const rotations = Array.from({ length: count }, (_, i) =>
    Math.max(-11, Math.min(11, (i - mid) * angleStep))
  );
  const arcFactor = count > 6 ? 0.75 : 1.35;
  const arcDrops = Array.from({ length: count }, (_, i) => (i - mid) ** 2 * arcFactor);

  const evaluate = (scale: number) => {
    const cardW = CARD_BASE_W * scale;
    const cardH = CARD_BASE_H * scale;
    const offsets = rotations.map((rot) => rotatedOffsets(cardW, cardH, rot));
    const sideMargin = count === 1 ? 2 : 4;
    const halfAvail = Math.max(1, W / 2 - sideMargin);

    let stepLimit = Infinity;
    for (let i = 0; i < count; i++) {
      const offset = i - mid;
      if (Math.abs(offset) < 1e-6) continue;
      const o = offsets[i];
      if (offset > 0) {
        stepLimit = Math.min(stepLimit, (halfAvail - o.maxX) / offset);
      } else {
        stepLimit = Math.min(stepLimit, (halfAvail + o.minX) / -offset);
      }
    }

    const idealFactor = count <= 3 ? 0.98 : count === 4 ? 0.86 : 0.72;
    const idealStep = cardW * idealFactor;
    const stepX = Math.max(0, Math.min(idealStep, stepLimit));
    const minStepRatio =
      count <= 3
        ? 0.72
        : count === 4
          ? 0.62
          : count === 5
            ? 0.56
            : count <= 7
              ? 0.5
              : count <= 9
                ? 0.4
                : 0.34;
    const minStep = Math.max(
      count >= 10 ? 26 : 20,
      Math.min(count >= 10 ? 48 : 64, cardW * minStepRatio)
    );
    if (count > 1 && (stepLimit < minStep || stepX < minStep)) {
      return null;
    }

    const topPad = 2;
    const bottomPad = 2;
    let minBaseAnchor = -Infinity;
    let maxBaseAnchor = Infinity;
    for (let i = 0; i < count; i++) {
      const o = offsets[i];
      const arc = arcDrops[i];
      minBaseAnchor = Math.max(minBaseAnchor, topPad - o.topRel - arc);
      maxBaseAnchor = Math.min(maxBaseAnchor, H - bottomPad - o.bottomRel - arc);
    }
    if (minBaseAnchor > maxBaseAnchor + 1e-6) return null;

    const baseAnchor = maxBaseAnchor;
    const cards = offsets.map((o, i) => {
        const offset = i - mid;
        const anchorY = Math.min(
          H - bottomPad - o.bottomRel,
          Math.max(o.topRel ? topPad - o.topRel : topPad, baseAnchor + arcDrops[i])
        );
        return {
          x: offset * stepX,
          bottom: H - anchorY,
          rotation: rotations[i],
          zIndex: 10 + i,
        };
      });
    const visualTop = Math.max(...cards.map((c, i) => c.bottom - offsets[i].topRel));
    return {
      cardW,
      cardH,
      stepX,
      cards,
      visualTop,
    };
  };

  for (let scale = maxScale; scale >= minScale - 1e-9; scale -= 0.002) {
    const candidate = evaluate(Math.max(minScale, scale));
    if (candidate) {
      return {
        scale: Math.max(minScale, scale),
        cardWidth: candidate.cardW,
        cardHeight: candidate.cardH,
        stepX: candidate.stepX,
        boxHeight: H,
        visualTopFromBottom: candidate.visualTop,
        cards: candidate.cards,
      };
    }
  }

  // Extreme tiny viewports: minimum overlap geometry guaranteed to stay inside the box.
  const cardW = CARD_BASE_W * minScale;
  const cardH = CARD_BASE_H * minScale;
  const maxStep = count > 1 ? (W - cardW - 4) / (count - 1) : 0;
  const fallbackStep = Math.max(1, maxStep);
  return {
    scale: minScale,
    cardWidth: cardW,
    cardHeight: cardH,
    stepX: fallbackStep,
    boxHeight: H,
    visualTopFromBottom: Math.min(H, cardH + 2),
    cards: Array.from({ length: count }, (_, i) => ({
      x: (i - mid) * fallbackStep,
      bottom: Math.min(2, Math.max(0, (H - cardH) / 2)),
      rotation: 0,
      zIndex: 10 + i,
    })),
  };
}

export function computeArrowHeadPoints(
  geo: { endX: number; endY: number; ctrlX: number; ctrlY: number },
  length = 15,
  halfWidth = 6.5
): Array<{ x: number; y: number }> {
  const dx = geo.endX - geo.ctrlX;
  const dy = geo.endY - geo.ctrlY;
  const len = Math.hypot(dx, dy) || 1;
  const ux = dx / len;
  const uy = dy / len;
  const baseX = geo.endX - ux * length;
  const baseY = geo.endY - uy * length;
  const px = -uy;
  const py = ux;
  return [
    { x: geo.endX, y: geo.endY },
    { x: baseX + px * halfWidth, y: baseY + py * halfWidth },
    { x: baseX - px * halfWidth, y: baseY - py * halfWidth },
  ];
}

export function computeFitScale(
  availWidth: number,
  availHeight: number,
  designWidth: number,
  designHeight: number
): number {
  if (availWidth <= 0 || availHeight <= 0 || designWidth <= 0 || designHeight <= 0) {
    return 1;
  }
  return Math.min(1, availWidth / designWidth, availHeight / designHeight);
}

export function getTouchAimPoint(x: number, y: number, pointerType: string) {
  return { x, y: pointerType === 'touch' ? y - 52 : y };
}

export function pickMagneticEnemy(
  point: { x: number; y: number },
  rects: EnemyRectLike[],
  radius = 44
): string | null {
  const alive = rects.filter(
    (r) => r.alive && Number.isFinite(r.left) && Number.isFinite(r.top) && r.right > r.left && r.bottom > r.top
  );

  const direct = alive.filter(
    (r) => point.x >= r.left && point.x <= r.right && point.y >= r.top && point.y <= r.bottom
  );
  if (direct.length > 0) {
    direct.sort((a, b) => {
      const areaA = (a.right - a.left) * (a.bottom - a.top);
      const areaB = (b.right - b.left) * (b.bottom - b.top);
      return areaA - areaB;
    });
    return direct[0].uid;
  }

  let bestUid: string | null = null;
  let bestEdgeDist = Infinity;
  let bestCenterDist = Infinity;
  for (const r of alive) {
    const dx = Math.max(r.left - point.x, 0, point.x - r.right);
    const dy = Math.max(r.top - point.y, 0, point.y - r.bottom);
    const edgeDist = Math.hypot(dx, dy);
    if (edgeDist > radius || edgeDist < 0) continue;
    const cx = (r.left + r.right) / 2;
    const cy = (r.top + r.bottom) / 2;
    const centerDist = Math.hypot(point.x - cx, point.y - cy);
    if (
      edgeDist < bestEdgeDist - 0.01 ||
      (Math.abs(edgeDist - bestEdgeDist) <= 0.01 && centerDist < bestCenterDist)
    ) {
      bestUid = r.uid;
      bestEdgeDist = edgeDist;
      bestCenterDist = centerDist;
    }
  }
  return bestUid;
}

export function resolveCardRelease(input: {
  target: CardTargetKind;
  playable: boolean;
  inCastZone: boolean;
  targetEnemyUid: string | null;
}): { play: boolean; targetEnemyUid?: string } {
  if (!input.playable) return { play: false };
  if (input.target === 'enemy') {
    return input.targetEnemyUid ? { play: true, targetEnemyUid: input.targetEnemyUid } : { play: false };
  }
  return input.inCastZone ? { play: true } : { play: false };
}

export function computeArrowGeometry(
  origin: { x: number; y: number; width: number; height: number },
  aim: { x: number; y: number }
) {
  const startX = origin.x + origin.width / 2;
  const startY = origin.y;
  const endX = aim.x;
  const endY = aim.y;
  const distance = Math.hypot(endX - startX, endY - startY);
  const lift = Math.min(96, Math.max(18, distance * 0.24));
  return {
    startX,
    startY,
    endX,
    endY,
    ctrlX: (startX + endX) / 2,
    ctrlY: Math.min(startY, endY) - lift,
  };
}
