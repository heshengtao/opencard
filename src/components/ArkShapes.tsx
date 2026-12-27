import { useLayoutEffect, useRef, useState } from 'react';
import type { CSSProperties, ReactNode } from 'react';
import type { CharacterId } from '../engine/types';

export interface ChamferRadii {
  tl?: number;
  tr?: number;
  br?: number;
  bl?: number;
}

/**
 * Per-character face-zoom settings tuned for the ~535x960 transparent full-body cutouts,
 * ensuring crisp close-up anime headshots in filter chips & dramatic bust crops in MapScreen.
 */
export const PORTRAIT_CROP: Record<
  CharacterId,
  {
    chipOrigin: string;
    chipScale: number;
    bustOrigin: string;
    bustScale: number;
  }
> = {
  deepseek: { chipOrigin: '52% 8%', chipScale: 1.95, bustOrigin: '50% 8%', bustScale: 1.55 },
  gpt: { chipOrigin: '50% 7%', chipScale: 1.9, bustOrigin: '50% 8%', bustScale: 1.52 },
  claude: { chipOrigin: '50% 6%', chipScale: 1.85, bustOrigin: '50% 8%', bustScale: 1.52 },
  grok: { chipOrigin: '53% 11%', chipScale: 2.0, bustOrigin: '52% 11%', bustScale: 1.56 },
  gemini: { chipOrigin: '49% 7%', chipScale: 1.9, bustOrigin: '49% 8%', bustScale: 1.5 },
  kimi: { chipOrigin: '50% 8%', chipScale: 1.95, bustOrigin: '50% 9%', bustScale: 1.52 },
  glm: { chipOrigin: '50% 8%', chipScale: 1.95, bustOrigin: '50% 9%', bustScale: 1.52 },
  qwen: { chipOrigin: '54% 8%', chipScale: 1.95, bustOrigin: '52% 9%', bustScale: 1.52 },
  seed: { chipOrigin: '52% 7%', chipScale: 1.95, bustOrigin: '50% 8%', bustScale: 1.52 },
  minimax: { chipOrigin: '48% 8%', chipScale: 1.9, bustOrigin: '48% 9%', bustScale: 1.5 },
  llama: { chipOrigin: '52% 10%', chipScale: 1.9, bustOrigin: '50% 10%', bustScale: 1.48 },
  mistral: { chipOrigin: '48% 10%', chipScale: 1.9, bustOrigin: '48% 10%', bustScale: 1.5 },
  perplexity: { chipOrigin: '54% 11%', chipScale: 1.95, bustOrigin: '52% 12%', bustScale: 1.5 },
  jev: { chipOrigin: '48% 10%', chipScale: 1.95, bustOrigin: '48% 11%', bustScale: 1.5 },
};

function useElementSize<T extends HTMLElement>(
  ref: React.RefObject<T | null>,
  fallbackW = 240,
  fallbackH = 60
) {
  const [size, setSize] = useState({ w: fallbackW, h: fallbackH });

  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const update = () => {
      const rect = el.getBoundingClientRect();
      // Use unscaled layout dimensions when inside FitStage / CSS transform scale so borders never clip.
      const rawW = el.offsetWidth > 0 ? el.offsetWidth : rect.width;
      const rawH = el.offsetHeight > 0 ? el.offsetHeight : rect.height;
      const nw = Math.max(12, Math.round(rawW));
      const nh = Math.max(12, Math.round(rawH));
      setSize((prev) => (prev.w === nw && prev.h === nh ? prev : { w: nw, h: nh }));
    };
    update();
    if (typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, [ref]);

  return size;
}

function buildChamferPoints(w: number, h: number, c: ChamferRadii, pad: number): string {
  const tl = Math.min(c.tl ?? 0, w / 2 - 2, h / 2 - 2);
  const tr = Math.min(c.tr ?? 0, w / 2 - 2, h / 2 - 2);
  const br = Math.min(c.br ?? 0, w / 2 - 2, h / 2 - 2);
  const bl = Math.min(c.bl ?? 0, w / 2 - 2, h / 2 - 2);
  const x0 = pad;
  const y0 = pad;
  const x1 = w - pad;
  const y1 = h - pad;
  const pts: [number, number][] = [
    [x0 + tl, y0],
    [x1 - tr, y0],
    [x1, y0 + tr],
    [x1, y1 - br],
    [x1 - br, y1],
    [x0 + bl, y1],
    [x0, y1 - bl],
    [x0, y0 + tl],
  ];
  return pts.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(' ');
}

function buildHexPoints(w: number, h: number, tip: number, pad: number): string {
  const t = Math.min(tip, w * 0.25);
  const x0 = pad;
  const y0 = pad;
  const x1 = w - pad;
  const y1 = h - pad;
  const midY = h / 2;
  const pts: [number, number][] = [
    [x0 + t, y0],
    [x1 - t, y0],
    [x1, midY],
    [x1 - t, y1],
    [x0 + t, y1],
    [x0, midY],
  ];
  return pts.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(' ');
}

function buildBevelNavPoints(w: number, h: number, pad: number): string {
  // Exact v3_01 primary "01 进入高塔" polygon: slanted left edge + double-beveled right nose
  const slant = Math.min(24, h * 0.34);
  const nose = Math.min(18, h * 0.28);
  const x0 = pad;
  const y0 = pad;
  const x1 = w - pad;
  const y1 = h - pad;
  const pts: [number, number][] = [
    [x0 + slant, y0],
    [x1 - nose, y0],
    [x1, y0 + nose],
    [x1, y1 - nose],
    [x1 - nose, y1],
    [x0, y1],
  ];
  return pts.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(' ');
}

function buildBevelTabPoints(w: number, h: number, pad: number): string {
  // Exact v3_04 asymmetric Knowledge Base tab: top-left chamfer + bottom-right chamfer
  const cut = Math.min(14, h * 0.38);
  const x0 = pad;
  const y0 = pad;
  const x1 = w - pad;
  const y1 = h - pad;
  const pts: [number, number][] = [
    [x0 + cut, y0],
    [x1, y0],
    [x1, y1 - cut],
    [x1 - cut, y1],
    [x0, y1],
    [x0, y0 + cut],
  ];
  return pts.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(' ');
}

export type ArkCornerAccent =
  | 'none'
  | 'yellow-br'
  | 'yellow-tl-stripes'
  | 'yellow-bottom'
  | 'hazard-boss'
  | 'blue-ticks-br'
  | 'bevel-nav-yellow';

/**
 * Pixel-exact closed-stroke SVG polygon frame.
 * NEVER uses CSS `clip-path` + CSS `border` together, so EVERY angled edge renders
 * a 100% continuous, crisp, true-45° vector stroke matching prototypes v3_01–v3_04.
 */
export function ArkFrame({
  shape = 'chamfer',
  chamfer = { tl: 10, tr: 10, br: 10, bl: 10 },
  hexTip = 15,
  fill = '#FFFDF8',
  stroke = '#181A1F',
  strokeWidth = 1.5,
  cornerAccent = 'none',
  leftSplitFill,
  leftSplitRatio = 0.36,
  shadow,
  strokeOnTop = false,
  className = '',
  style,
  children,
}: {
  shape?: 'chamfer' | 'hex' | 'bevel-nav' | 'bevel-tab';
  chamfer?: ChamferRadii;
  hexTip?: number;
  fill?: string;
  stroke?: string;
  strokeWidth?: number;
  cornerAccent?: ArkCornerAccent;
  leftSplitFill?: string;
  leftSplitRatio?: number;
  shadow?: string;
  strokeOnTop?: boolean;
  className?: string;
  style?: CSSProperties;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDivElement | null>(null);
  const { w, h } = useElementSize(ref);
  const pad = stroke === 'none' ? 0 : Math.max(0.75, strokeWidth / 2);

  let points = '';
  if (shape === 'hex') {
    points = buildHexPoints(w, h, hexTip, pad);
  } else if (shape === 'bevel-nav') {
    points = buildBevelNavPoints(w, h, pad);
  } else if (shape === 'bevel-tab') {
    points = buildBevelTabPoints(w, h, pad);
  } else {
    points = buildChamferPoints(w, h, chamfer, pad);
  }

  const clipId = useRef(`arkc_${Math.random().toString(36).slice(2, 9)}`).current;
  const brSize = Math.min(chamfer.br ?? 18, h * 0.48);
  const slantNav = Math.min(24, h * 0.34);
  const cssClipPoly = strokeOnTop
    ? `polygon(${points
        .split(' ')
        .map((pair) => {
          const [px, py] = pair.split(',');
          return `${px}px ${py}px`;
        })
        .join(', ')})`
    : undefined;

  return (
    <div
      ref={ref}
      className={`relative ${className}`}
      style={{
        filter: shadow,
        ...style,
      }}
    >
      <svg
        viewBox={`0 0 ${w} ${h}`}
        width={w}
        height={h}
        className="pointer-events-none absolute inset-0 h-full w-full overflow-visible"
        fill="none"
      >
        <defs>
          <clipPath id={clipId}>
            <polygon points={points} />
          </clipPath>
        </defs>

        {/* Main polygon fill */}
        <polygon points={points} fill={fill} />

        {/* Split-tone left chamber inside hexagon (exact v3_03 04 精英 node!) */}
        {shape === 'hex' && leftSplitFill && (
          <g clipPath={`url(#${clipId})`}>
            <polygon
              points={`0,0 ${(w * leftSplitRatio).toFixed(1)},0 ${(w * leftSplitRatio - 6).toFixed(1)},${h} 0,${h}`}
              fill={leftSplitFill}
            />
          </g>
        )}

        {/* Exact v3_03 "08 首领 · 429 限流魔像" embedded yellow/black hazard chevrons */}
        {cornerAccent === 'hazard-boss' && (
          <g clipPath={`url(#${clipId})`}>
            {/* Top-left & top-right yellow-black hazard strips */}
            {[0, 1, 2, 3].map((i) => {
              const bx = 22 + i * 14;
              const rx = w - 74 + i * 14;
              return (
                <g key={i}>
                  <polygon
                    points={`${bx},0 ${bx + 7},0 ${bx + 2},8 ${bx - 5},8`}
                    fill="#F0BE00"
                  />
                  <polygon
                    points={`${rx},0 ${rx + 7},0 ${rx + 2},8 ${rx - 5},8`}
                    fill="#F0BE00"
                  />
                  <polygon
                    points={`${bx},${h - 8} ${bx + 7},${h - 8} ${bx + 2},${h} ${bx - 5},${h}`}
                    fill="#F0BE00"
                  />
                  <polygon
                    points={`${rx},${h - 8} ${rx + 7},${h - 8} ${rx + 2},${h} ${rx - 5},${h}`}
                    fill="#F0BE00"
                  />
                </g>
              );
            })}
          </g>
        )}

        {/* Exact v3_02 "结束回合" dual parallel yellow diagonal stripes in top-left corner */}
        {cornerAccent === 'yellow-tl-stripes' && (
          <g clipPath={`url(#${clipId})`}>
            <polygon points="0,0 18,0 0,24" fill="#F0BE00" />
            <polygon points="24,0 35,0 0,46 0,33" fill="#F0BE00" />
          </g>
        )}

        {/* Exact v3_04 active Knowledge Base tab yellow bottom bar */}
        {cornerAccent === 'yellow-bottom' && (
          <g clipPath={`url(#${clipId})`}>
            <rect x="0" y={h - 4.5} width={w} height="4.5" fill="#F0BE00" />
          </g>
        )}

        {/* Exact v3_01 quote card 3 cobalt slanted ticks inside bottom-right */}
        {cornerAccent === 'blue-ticks-br' && (
          <g>
            {[0, 1, 2].map((i) => {
              const tx = w - 42 + i * 9;
              return (
                <polygon
                  key={i}
                  points={`${tx},${h - 4} ${tx + 5},${h - 4} ${tx + 9},${h - 11} ${tx + 4},${h - 11}`}
                  fill="#2563EB"
                  fillOpacity={0.9 - i * 0.14}
                />
              );
            })}
          </g>
        )}

        {/* Closed continuous polygon stroke (deferred to z-20 overlay when strokeOnTop is true) */}
        {!strokeOnTop && stroke !== 'none' && strokeWidth > 0 && (
          <polygon
            points={points}
            fill="none"
            stroke={stroke}
            strokeWidth={strokeWidth}
            strokeLinejoin="miter"
          />
        )}

        {/* Exact v3_01 "01 进入高塔" protruding slanted yellow left accent tab */}
        {cornerAccent === 'bevel-nav-yellow' && (
          <polygon
            points={`${(slantNav - 2).toFixed(1)},-6 ${(slantNav + 12).toFixed(1)},-6 0,${h} -12,${h} 10,0`}
            fill="#F0BE00"
          />
        )}

        {/* Exact v3_03 "检视牌库 (10)" bottom-right yellow triangular fold wedge */}
        {cornerAccent === 'yellow-br' && (
          <polygon
            points={`${w},${h - brSize + 5} ${w},${h} ${w - brSize + 5},${h}`}
            fill="#F0BE00"
            stroke="#181A1F"
            strokeWidth="1.2"
          />
        )}
      </svg>

      {/* Content sits cleanly above SVG vector layer */}
      <div
        className="relative z-10 flex h-full w-full items-center justify-center"
        style={cssClipPoly ? { clipPath: cssClipPoly } : undefined}
      >
        {children}
      </div>

      {/* Unbroken foreground outline when opaque children touch the polygon edges */}
      {strokeOnTop && stroke !== 'none' && strokeWidth > 0 && (
        <svg
          viewBox={`0 0 ${w} ${h}`}
          width={w}
          height={h}
          className="pointer-events-none absolute inset-0 z-20 h-full w-full overflow-visible"
          fill="none"
        >
          <polygon
            points={points}
            fill="none"
            stroke={stroke}
            strokeWidth={strokeWidth}
            strokeLinejoin="miter"
          />
        </svg>
      )}
    </div>
  );
}
