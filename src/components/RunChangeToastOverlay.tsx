import { useEffect, useRef, useState } from 'react';
import type { CSSProperties } from 'react';
import { createPortal } from 'react-dom';
import { RELIC_RARITY_COLOR } from '../engine/data/relics';
import { useI18n } from '../i18n';
import type {
  ResourceFxEvent,
  RunChangeBatch,
  RunChangeEvent,
} from '../ui/runChanges';
import { useViewportSize } from '../ui/useViewportSize';
import { CARD_BASE_H, CARD_BASE_W, CardView } from './CardView';
import { RelicBadge } from './GameArtUI';

export type { ResourceFxEvent, RunChangeBatch, RunChangeEvent };

type FxPhase = 'enter' | 'hold' | 'exit';

const GLASS_SHARDS: Array<{
  sx: string;
  sy: string;
  sr: string;
  w: number;
  h: number;
  clip: string;
  fill: string;
  border: string;
  delay: number;
}> = [
  { sx: '-118px', sy: '-84px', sr: '-165deg', w: 26, h: 18, clip: 'polygon(0 20%, 100% 0, 68% 100%)', fill: 'rgba(255,255,255,0.88)', border: 'rgba(224,72,50,0.65)', delay: 70 },
  { sx: '124px', sy: '-92px', sr: '142deg', w: 24, h: 20, clip: 'polygon(18% 0, 100% 28%, 54% 100%, 0 65%)', fill: 'rgba(255,245,245,0.86)', border: 'rgba(224,72,50,0.6)', delay: 80 },
  { sx: '-144px', sy: '12px', sr: '-210deg', w: 28, h: 16, clip: 'polygon(0 50%, 88% 0, 100% 82%, 14% 100%)', fill: 'rgba(226,242,255,0.84)', border: 'rgba(24,26,31,0.35)', delay: 95 },
  { sx: '146px', sy: '18px', sr: '192deg', w: 22, h: 24, clip: 'polygon(50% 0, 100% 62%, 22% 100%, 0 28%)', fill: 'rgba(255,255,255,0.9)', border: 'rgba(224,72,50,0.65)', delay: 65 },
  { sx: '-86px', sy: '-118px', sr: '128deg', w: 18, h: 26, clip: 'polygon(25% 0, 100% 18%, 62% 100%, 0 70%)', fill: 'rgba(254,226,226,0.9)', border: 'rgba(224,72,50,0.72)', delay: 105 },
  { sx: '76px', sy: '-122px', sr: '-112deg', w: 20, h: 22, clip: 'polygon(0 0, 100% 34%, 38% 100%)', fill: 'rgba(255,255,255,0.86)', border: 'rgba(24,26,31,0.28)', delay: 90 },
  { sx: '-104px', sy: '96px', sr: '-176deg', w: 24, h: 19, clip: 'polygon(10% 0, 100% 24%, 78% 100%, 0 78%)', fill: 'rgba(254,202,202,0.88)', border: 'rgba(224,72,50,0.7)', delay: 75 },
  { sx: '108px', sy: '92px', sr: '220deg', w: 28, h: 16, clip: 'polygon(0 18%, 92% 0, 100% 88%, 20% 100%)', fill: 'rgba(255,255,255,0.88)', border: 'rgba(224,72,50,0.55)', delay: 85 },
  { sx: '-42px', sy: '-134px', sr: '-88deg', w: 16, h: 18, clip: 'polygon(50% 0, 100% 100%, 0 78%)', fill: 'rgba(255,255,255,0.92)', border: 'rgba(24,26,31,0.28)', delay: 110 },
  { sx: '44px', sy: '-130px', sr: '96deg', w: 15, h: 21, clip: 'polygon(15% 0, 100% 55%, 0 100%)', fill: 'rgba(224,242,254,0.85)', border: 'rgba(24,26,31,0.3)', delay: 60 },
  { sx: '-56px', sy: '112px', sr: '148deg', w: 20, h: 14, clip: 'polygon(0 30%, 100% 0, 82% 100%)', fill: 'rgba(255,255,255,0.84)', border: 'rgba(224,72,50,0.6)', delay: 100 },
  { sx: '58px', sy: '116px', sr: '-154deg', w: 19, h: 17, clip: 'polygon(20% 0, 100% 12%, 70% 100%, 0 85%)', fill: 'rgba(254,226,226,0.9)', border: 'rgba(224,72,50,0.75)', delay: 95 },
  { sx: '-162px', sy: '-36px', sr: '-140deg', w: 17, h: 13, clip: 'polygon(0 0, 100% 48%, 22% 100%)', fill: 'rgba(255,255,255,0.9)', border: 'rgba(24,26,31,0.24)', delay: 115 },
  { sx: '166px', sy: '-32px', sr: '168deg', w: 16, h: 15, clip: 'polygon(40% 0, 100% 70%, 0 100%)', fill: 'rgba(254,226,226,0.88)', border: 'rgba(224,72,50,0.65)', delay: 120 },
  { sx: '-18px', sy: '124px', sr: '-118deg', w: 15, h: 19, clip: 'polygon(50% 0, 100% 80%, 0 100%)', fill: 'rgba(255,255,255,0.86)', border: 'rgba(24,26,31,0.32)', delay: 80 },
  { sx: '18px', sy: '-116px', sr: '132deg', w: 14, h: 16, clip: 'polygon(0 25%, 100% 0, 74% 100%)', fill: 'rgba(224,242,254,0.84)', border: 'rgba(24,26,31,0.26)', delay: 105 },
];

const DUST_PARTICLES = Array.from({ length: 32 }, (_, i) => {
  const angle = (i / 32) * Math.PI * 2 + ((i % 3) - 1) * 0.14;
  const dist = 54 + (i % 5) * 28;
  const px = `${Math.round(Math.cos(angle) * dist)}px`;
  const py = `${Math.round(Math.sin(angle) * dist)}px`;
  const size = 3 + (i % 4) * 1.6;
  const color = i % 4 === 0 ? '#FFFFFF' : i % 3 === 0 ? '#F0BE00' : i % 2 === 0 ? '#E04832' : '#FCA5A5';
  const delay = (i % 7) * 20;
  return { px, py, size, color, delay, round: i % 3 !== 0 };
});

function GlassShatterBurst() {
  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0 z-30 overflow-visible">
      {/* Crisp spiderweb glass crack flash */}
      <svg
        viewBox="0 0 160 220"
        className="animate-fx-crack absolute inset-0 h-full w-full overflow-visible"
        fill="none"
      >
        <g stroke="#FFFFFF" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
          <path d="M80 110 L26 24 M80 110 L140 18 M80 110 L152 106 M80 110 L132 198 M80 110 L28 194 M80 110 L8 104" />
          <path d="M56 72 L106 68 L116 108 L104 150 L54 148 L42 106 Z" strokeWidth="1.7" />
          <path d="M38 44 L126 38 L142 108 L120 176 L38 172 L20 105 Z" strokeWidth="1.15" strokeOpacity="0.8" />
        </g>
        <g stroke="#E04832" strokeWidth="1" strokeOpacity="0.7" strokeLinecap="round">
          <path d="M80 110 L58 14 L98 10 M80 110 L156 154 M80 110 L16 152" />
        </g>
      </svg>

      {/* Polygonal crystal glass shards bursting outward */}
      {GLASS_SHARDS.map((sh, idx) => (
        <span
          key={idx}
          data-fx-shard="true"
          className="animate-fx-shard absolute left-1/2 top-1/2"
          style={
            {
              width: sh.w,
              height: sh.h,
              marginLeft: -sh.w / 2,
              marginTop: -sh.h / 2,
              clipPath: sh.clip,
              backgroundColor: sh.fill,
              boxShadow: `inset 0 0 0 1px ${sh.border}, 0 2px 6px rgba(24,26,31,0.18)`,
              animationDelay: `${sh.delay}ms`,
              '--sx': sh.sx,
              '--sy': sh.sy,
              '--sr': sh.sr,
            } as CSSProperties
          }
        />
      ))}

      {/* Glowing micro-particles dissolving away */}
      {DUST_PARTICLES.map((p, idx) => (
        <span
          key={idx}
          data-fx-particle="true"
          className="animate-fx-particle absolute left-1/2 top-1/2"
          style={
            {
              width: p.size,
              height: p.size,
              marginLeft: -p.size / 2,
              marginTop: -p.size / 2,
              borderRadius: p.round ? '9999px' : '1px',
              backgroundColor: p.color,
              boxShadow: `0 0 6px ${p.color}`,
              animationDelay: `${95 + p.delay}ms`,
              '--px': p.px,
              '--py': p.py,
            } as CSSProperties
          }
        />
      ))}
    </div>
  );
}

const REFINE_SPARKS = Array.from({ length: 18 }, (_, i) => {
  const angle = -Math.PI * 0.92 + (i / 17) * Math.PI * 1.84;
  const dist = 74 + (i % 4) * 28;
  const rx = `${Math.round(Math.cos(angle) * dist)}px`;
  const ry = `${Math.round(Math.sin(angle) * dist - 26)}px`;
  const size = 4 + (i % 3) * 2.2;
  const color = i % 3 === 0 ? '#FFFFFF' : i % 2 === 0 ? '#F0BE00' : '#34D399';
  const delay = (i % 6) * 26;
  return { rx, ry, size, color, delay, diamond: i % 2 === 0 };
});

function RefineSparkBurst() {
  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0 z-30 overflow-visible">
      {/* Expanding double rotated diamond shockwave ring (crisp on light cream screens) */}
      <span
        className="animate-fx-refine-ring absolute left-1/2 top-1/2 h-[176px] w-[176px] border-[4px]"
        style={{
          borderColor: '#F0BE00',
          boxShadow: '0 0 0 1.5px rgba(24,26,31,0.35), 0 0 24px rgba(240,190,0,0.75)',
        }}
      />
      <span
        className="animate-fx-refine-ring absolute left-1/2 top-1/2 h-[142px] w-[142px] border-[2.5px]"
        style={{
          borderColor: '#0D9488',
          animationDelay: '60ms',
          boxShadow: '0 0 16px rgba(13,148,136,0.55)',
        }}
      />

      {/* Diagonal golden specular sheen sweep across card face */}
      <div className="absolute inset-0 overflow-hidden rounded-[8px]">
        <span
          className="animate-fx-refine-sheen absolute -inset-y-6 left-0 w-[44%]"
          style={{
            background:
              'linear-gradient(90deg, rgba(255,255,255,0) 0%, rgba(254,240,138,0.88) 50%, rgba(255,255,255,0) 100%)',
          }}
        />
      </div>

      {/* 18 glowing gold/emerald forge sparks with subtle dark outline for cream-bg legibility */}
      {REFINE_SPARKS.map((sp, idx) => (
        <span
          key={idx}
          data-fx-refine-spark="true"
          className="animate-fx-refine-spark absolute left-1/2 top-1/2"
          style={
            {
              width: sp.size + 1.5,
              height: sp.size + 1.5,
              marginLeft: -(sp.size + 1.5) / 2,
              marginTop: -(sp.size + 1.5) / 2,
              transform: sp.diamond ? 'rotate(45deg)' : undefined,
              borderRadius: sp.diamond ? '1px' : '9999px',
              backgroundColor: sp.color,
              border: '1px solid rgba(24,26,31,0.45)',
              boxShadow: `0 0 10px ${sp.color}, 0 2px 6px rgba(24,26,31,0.25)`,
              animationDelay: `${sp.delay}ms`,
              '--rx': sp.rx,
              '--ry': sp.ry,
            } as CSSProperties
          }
        />
      ))}
    </div>
  );
}

const MORPH_SHARDS = Array.from({ length: 22 }, (_, i) => {
  const angle = (i / 22) * Math.PI * 2 + ((i % 2) - 0.5) * 0.22;
  const dist = 86 + (i % 5) * 24;
  const mx = `${Math.round(Math.cos(angle) * dist)}px`;
  const my = `${Math.round(Math.sin(angle) * dist * 1.15)}px`;
  const mr = `${(i % 2 === 0 ? 1 : -1) * (120 + (i % 4) * 45)}deg`;
  const size = 5 + (i % 3) * 2.5;
  const color = i % 4 === 0 ? '#22D3EE' : i % 4 === 1 ? '#A78BFA' : i % 4 === 2 ? '#7C3AED' : '#FFFFFF';
  const delay = (i % 6) * 22;
  return { mx, my, mr, size, color, delay, round: i % 2 !== 0 };
});

function MorphBurst() {
  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0 z-30 overflow-visible">
      {/* Expanding double arcane hex/ring shockwaves (violet + cyan) */}
      <span
        data-fx-morph-ring="true"
        className="animate-fx-morph-ring absolute left-1/2 top-1/2 h-[180px] w-[180px] border-[4px]"
        style={{
          borderColor: '#7C3AED',
          boxShadow: '0 0 0 1.5px rgba(24,26,31,0.3), 0 0 26px rgba(124,58,237,0.75)',
        }}
      />
      <span
        data-fx-morph-ring="true"
        className="animate-fx-morph-ring absolute left-1/2 top-1/2 h-[146px] w-[146px] border-[2.5px]"
        style={{
          borderColor: '#06B6D4',
          animationDelay: '70ms',
          boxShadow: '0 0 18px rgba(6,182,212,0.6)',
        }}
      />

      {/* Diagonal cyan-violet specular sheen sweep */}
      <div className="absolute inset-0 overflow-hidden rounded-[8px]">
        <span
          className="animate-fx-morph-sheen absolute -inset-y-6 left-0 w-[46%]"
          style={{
            background:
              'linear-gradient(90deg, rgba(255,255,255,0) 0%, rgba(165,243,252,0.85) 45%, rgba(216,180,254,0.9) 65%, rgba(255,255,255,0) 100%)',
          }}
        />
      </div>

      {/* 22 cyber-magic shards / sparks bursting outward */}
      {MORPH_SHARDS.map((sh, idx) => (
        <span
          key={idx}
          data-fx-morph-spark="true"
          className="animate-fx-morph-spark absolute left-1/2 top-1/2"
          style={
            {
              width: sh.size + 1,
              height: sh.size + 1,
              marginLeft: -(sh.size + 1) / 2,
              marginTop: -(sh.size + 1) / 2,
              borderRadius: sh.round ? '9999px' : '1px',
              backgroundColor: sh.color,
              border: '1px solid rgba(24,26,31,0.45)',
              boxShadow: `0 0 10px ${sh.color}, 0 2px 6px rgba(24,26,31,0.25)`,
              animationDelay: `${sh.delay}ms`,
              '--mx': sh.mx,
              '--my': sh.my,
              '--mr': sh.mr,
            } as CSSProperties
          }
        />
      ))}
    </div>
  );
}

function findTargetCenter(
  kind: 'card_gain' | 'card_upgrade' | 'card_transform' | 'relic_gain'
): { x: number; y: number; el: HTMLElement | null } {
  const selectors =
    kind === 'card_gain' || kind === 'card_upgrade' || kind === 'card_transform'
      ? ['[data-deck-btn="true"]', '[data-map-open-deck="true"]']
      : ['[data-relics-btn="true"]', '[data-deck-btn="true"]'];
  for (const sel of selectors) {
    const candidates = Array.from(document.querySelectorAll<HTMLElement>(sel));
    for (const el of candidates) {
      const r = el.getBoundingClientRect();
      if (r.width > 0 && r.height > 0 && r.right > 0 && r.bottom > 0) {
        return { x: r.left + r.width / 2, y: r.top + r.height / 2, el };
      }
    }
  }
  return {
    x: kind === 'relic_gain' ? window.innerWidth - 104 : window.innerWidth - 46,
    y: 26,
    el: null,
  };
}

export function RunChangeToastOverlay({
  batch,
  onDone,
}: {
  batch: RunChangeBatch;
  onDone: () => void;
}) {
  const { locale, ui, tRelic } = useI18n();
  const { isCompact, width } = useViewportSize();
  const isEn = locale === 'en';
  const [phase, setPhase] = useState<FxPhase>('enter');
  const [refinedRevealed, setRefinedRevealed] = useState(false);
  const [flyVectors, setFlyVectors] = useState<Record<number, { tx: number; ty: number }>>({});
  const itemRefs = useRef<Map<number, HTMLDivElement | null>>(new Map());
  const pulseTimersRef = useRef<number[]>([]);
  const phaseTimersRef = useRef<number[]>([]);
  const exitedRef = useRef(false);

  const hasRelic = batch.items.some(
    (it) => it.kind === 'relic_gain' || it.kind === 'relic_remove' || it.kind === 'relic_exhaust'
  );
  const shown = batch.items.slice(0, hasRelic ? 3 : 4);
  const hasCard = shown.some(
    (it) =>
      it.kind === 'card_gain' ||
      it.kind === 'card_remove' ||
      it.kind === 'card_upgrade' ||
      it.kind === 'card_transform'
  );
  const isMixedCardAndRelic = hasCard && hasRelic;
  const hasRemove = shown.some(
    (it) => it.kind === 'card_remove' || it.kind === 'relic_remove' || it.kind === 'relic_exhaust'
  );
  const hasUpgrade = shown.some((it) => it.kind === 'card_upgrade');
  const hasTransform = shown.some((it) => it.kind === 'card_transform');
  const isMultiShown = shown.length > 1;
  const holdMs = hasTransform
    ? isMultiShown
      ? 1280
      : 1120
    : hasRelic
      ? isMultiShown
        ? 1220
        : 1050
      : hasUpgrade
        ? isMultiShown
          ? 1100
          : 900
        : hasRemove
          ? isMultiShown
            ? 720
            : 540
          : isMultiShown
            ? 860
            : 680;
  const revealDelayMs = hasTransform ? 280 : 220;
  const exitMs = hasRemove ? 720 : 440;

  const startExit = () => {
    if (exitedRef.current) return;
    exitedRef.current = true;
    phaseTimersRef.current.forEach((t) => window.clearTimeout(t));
    phaseTimersRef.current = [];

    const nextVectors: Record<number, { tx: number; ty: number }> = {};
    const pulseTargets = new Set<HTMLElement>();

    for (const item of shown) {
      if (
        item.kind !== 'card_gain' &&
        item.kind !== 'card_upgrade' &&
        item.kind !== 'card_transform' &&
        item.kind !== 'relic_gain'
      ) {
        continue;
      }
      const el = itemRefs.current.get(item.id);
      if (!el) continue;
      const r = el.getBoundingClientRect();
      const target = findTargetCenter(item.kind);
      nextVectors[item.id] = {
        tx: Math.round(target.x - (r.left + r.width / 2)),
        ty: Math.round(target.y - (r.top + r.height / 2)),
      };
      if (target.el) pulseTargets.add(target.el);
    }

    setFlyVectors(nextVectors);
    setPhase('exit');

    pulseTargets.forEach((el) => {
      const pt = window.setTimeout(() => {
        el.classList.remove('animate-fx-target-pulse');
        void el.offsetWidth;
        el.classList.add('animate-fx-target-pulse');
        const rm = window.setTimeout(() => el.classList.remove('animate-fx-target-pulse'), 320);
        pulseTimersRef.current.push(rm);
      }, 370);
      pulseTimersRef.current.push(pt);
    });

    const doneTimer = window.setTimeout(() => {
      onDone();
    }, exitMs);
    phaseTimersRef.current.push(doneTimer);
  };

  useEffect(() => {
    exitedRef.current = false;
    setPhase('enter');
    setRefinedRevealed(false);
    setFlyVectors({});
    phaseTimersRef.current.forEach((t) => window.clearTimeout(t));
    phaseTimersRef.current = [];

    const tHold = window.setTimeout(() => {
      if (!exitedRef.current) setPhase('hold');
    }, revealDelayMs);
    const tRefine = window.setTimeout(() => {
      if (!exitedRef.current) setRefinedRevealed(true);
    }, revealDelayMs);
    const tExit = window.setTimeout(() => {
      startExit();
    }, revealDelayMs + holdMs);
    phaseTimersRef.current.push(tHold, tRefine, tExit);

    return () => {
      phaseTimersRef.current.forEach((t) => window.clearTimeout(t));
      pulseTimersRef.current.forEach((t) => window.clearTimeout(t));
      phaseTimersRef.current = [];
      pulseTimersRef.current = [];
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [batch.id]);

  if (typeof document === 'undefined' || shown.length === 0) return null;

  const gapPx = isCompact ? 12 : 20;
  const availW = Math.min(width - 28, 1120);
  const desiredCardScale = isCompact
    ? shown.length === 1
      ? 0.72
      : 0.56
    : shown.length === 1
      ? 0.84
      : 0.72;
  const maxCardScaleByW =
    (availW - Math.max(0, shown.length - 1) * gapPx) /
    Math.max(1, shown.length * CARD_BASE_W);
  const cardScale = Math.max(0.32, Math.min(desiredCardScale, maxCardScaleByW));

  const relicColW =
    shown.length === 1
      ? Math.min(320, Math.round(width * 0.86))
      : Math.max(
          118,
          Math.min(
            240,
            Math.floor((Math.min(width - 28, 960) - (shown.length - 1) * gapPx) / shown.length)
          )
        );
  const relicIconSize =
    shown.length === 1 ? (isCompact ? 64 : 80) : isCompact ? 48 : 64;

  const fxMode = hasTransform
    ? 'transform'
    : hasUpgrade
      ? 'refine'
      : hasRemove
        ? 'shatter'
        : 'fly';

  return createPortal(
    <div
      data-run-change-toast="true"
      data-fx-phase={phase}
      data-fx-mode={fxMode}
      data-refined-revealed={refinedRevealed ? 'true' : 'false'}
      data-toast-kinds={Array.from(new Set(shown.map((it) => it.kind))).join(',')}
      aria-live="polite"
      className="pointer-events-none fixed inset-0 z-[130] flex items-center justify-center overflow-hidden p-3"
    >
      <div
        data-toast-row="true"
        style={{ gap: `${gapPx}px` }}
        className={`flex max-w-[96vw] flex-nowrap justify-center ${
          isMixedCardAndRelic ? 'items-center' : 'items-start'
        }`}
      >
        {shown.map((item) => {
          const isTransform = item.kind === 'card_transform';
          const isGain =
            item.kind === 'card_gain' ||
            item.kind === 'card_upgrade' ||
            isTransform ||
            item.kind === 'relic_gain';
          const isUpgrade = item.kind === 'card_upgrade';
          const isRemove = !isGain;
          const isExiting = phase === 'exit';
          const fly = flyVectors[item.id];

          const bodyStyle: CSSProperties =
            isExiting && isGain && fly
              ? ({ '--fly-tx': `${fly.tx}px`, '--fly-ty': `${fly.ty}px` } as CSSProperties)
              : {};

          const bodyAnimClass = isTransform
            ? isExiting
              ? 'animate-fx-fly'
              : phase === 'enter'
                ? 'animate-fx-enter'
                : ''
            : phase === 'enter'
              ? 'animate-fx-enter'
              : isExiting
                ? isGain
                  ? 'animate-fx-fly'
                  : 'animate-fx-dissolve'
                : isUpgrade && refinedRevealed
                  ? 'animate-fx-refine-pop'
                  : '';

          if (
            item.kind === 'card_gain' ||
            item.kind === 'card_remove' ||
            item.kind === 'card_upgrade' ||
            item.kind === 'card_transform'
          ) {
            if (!item.card) return null;
            const displayedCard =
              isUpgrade && !refinedRevealed ? { ...item.card, upgraded: false } : item.card;
            return (
              <div
                key={item.id}
                data-toast-item={item.kind}
                onClick={startExit}
                className="pointer-events-auto relative flex cursor-pointer flex-col items-center gap-2.5 select-none"
              >
                {/* Frameless localized glow halo (no backdrop box) */}
                <span
                  aria-hidden="true"
                  className={`pointer-events-none absolute left-1/2 top-1/2 h-[260px] w-[200px] -translate-x-1/2 -translate-y-1/2 rounded-full blur-2xl ${
                    isExiting ? 'animate-fx-side-out' : ''
                  }`}
                  style={{
                    background: isRemove
                      ? 'radial-gradient(circle, rgba(224,72,50,0.34) 0%, rgba(224,72,50,0) 70%)'
                      : isTransform
                        ? 'radial-gradient(circle, rgba(124,58,237,0.44) 0%, rgba(6,182,212,0.24) 48%, rgba(124,58,237,0) 74%)'
                        : isUpgrade
                          ? 'radial-gradient(circle, rgba(240,190,0,0.44) 0%, rgba(52,211,153,0.24) 48%, rgba(240,190,0,0) 74%)'
                          : 'radial-gradient(circle, rgba(13,148,136,0.30) 0%, rgba(240,190,0,0.16) 45%, rgba(240,190,0,0) 72%)',
                  }}
                />

                {/* Minimal floating label above the card (high contrast over busy screens, no enclosing box) */}
                <div
                  className={`relative z-20 flex items-center gap-1.5 px-3 py-1 font-mono-ui text-[11.5px] font-black tracking-[0.12em] ${
                    isExiting ? 'animate-fx-side-out' : phase === 'enter' ? 'animate-fx-enter' : ''
                  }`}
                  style={{
                    backgroundColor: 'rgba(24,26,31,0.9)',
                    color: isRemove ? '#FCA5A5' : isTransform ? '#DDD6FE' : '#F0BE00',
                    clipPath: 'polygon(6px 0, 100% 0, calc(100% - 6px) 100%, 0 100%)',
                    boxShadow: '0 6px 14px rgba(24,26,31,0.22)',
                  }}
                >
                  <span
                    style={{
                      color: isRemove
                        ? '#E04832'
                        : isTransform
                          ? '#A78BFA'
                          : isUpgrade
                            ? '#34D399'
                            : '#0D9488',
                    }}
                  >
                    {isRemove ? '▼' : isUpgrade ? '★' : isTransform ? '◆' : '▲'}
                  </span>
                  <span>
                    {isRemove
                      ? isEn
                        ? 'CARD REMOVED'
                        : '移除卡牌'
                      : isUpgrade
                        ? isEn
                          ? 'CARD REFINED'
                          : '精炼升级'
                        : isTransform
                          ? isEn
                            ? 'CARD TRANSFORMED'
                            : '卡牌变形'
                          : isEn
                            ? 'CARD ADDED'
                            : '获得卡牌'}
                  </span>
                </div>

                {/* Floating card body + refine burst or shatter overlay */}
                <div
                  ref={(node) => {
                    itemRefs.current.set(item.id, node);
                  }}
                  className={`relative z-10 ${isExiting && isRemove ? 'animate-fx-shake' : ''}`}
                >
                  <div
                    style={{
                      ...bodyStyle,
                      ...(isTransform
                        ? {
                            width: Math.round(CARD_BASE_W * cardScale),
                            height: Math.round(CARD_BASE_H * cardScale),
                            perspective: '900px',
                          }
                        : {}),
                      filter: 'drop-shadow(0 18px 34px rgba(24,26,31,0.34))',
                    }}
                    className={bodyAnimClass}
                  >
                    {isTransform && item.card ? (
                      <div
                        data-morph-stage="true"
                        data-morph-revealed={refinedRevealed ? 'true' : 'false'}
                        className="relative h-full w-full"
                      >
                        {!refinedRevealed ? (
                          <div className="animate-fx-morph-charge h-full w-full">
                            <CardView
                              instance={item.fromCard ?? item.card}
                              scale={cardScale}
                              playable={false}
                              showKeywords={false}
                              nativeTitle={false}
                              stickerSpace="bleed"
                            />
                          </div>
                        ) : (
                          <>
                            {item.fromCard && (
                              <div
                                aria-hidden="true"
                                data-morph-from-card={item.fromCard.defId}
                                className="animate-fx-morph-out pointer-events-none absolute left-0 top-0 z-20"
                              >
                                <CardView
                                  instance={item.fromCard}
                                  scale={cardScale}
                                  playable={false}
                                  showKeywords={false}
                                  nativeTitle={false}
                                  stickerSpace="bleed"
                                />
                              </div>
                            )}
                            <div
                              data-morph-to-card={item.card.defId}
                              className="animate-fx-morph-in relative z-10"
                            >
                              <CardView
                                instance={item.card}
                                scale={cardScale}
                                playable={false}
                                showKeywords={false}
                                nativeTitle={false}
                                stickerSpace="bleed"
                              />
                            </div>
                          </>
                        )}
                      </div>
                    ) : (
                      <CardView
                        instance={displayedCard}
                        scale={cardScale}
                        playable={false}
                        showKeywords={false}
                        nativeTitle={false}
                        stickerSpace="bleed"
                      />
                    )}
                  </div>
                  {isUpgrade && refinedRevealed && !isExiting && <RefineSparkBurst />}
                  {isTransform && refinedRevealed && !isExiting && <MorphBurst />}
                  {isExiting && isRemove && <GlassShatterBurst />}
                </div>
              </div>
            );
          }

          if (!item.relicId) return null;
          const r = tRelic(item.relicId);
          const pal = RELIC_RARITY_COLOR[r.rarity];
          const isVirus = r.rarity === 'virus';
          const isExhaust = item.kind === 'relic_exhaust';
          const accent = isRemove || isExhaust ? '#E04832' : isVirus ? '#BE123C' : '#F0BE00';

          return (
            <div
              key={item.id}
              data-toast-item={item.kind}
              data-toast-relic={item.relicId}
              onClick={startExit}
              style={{
                width: `${relicColW}px`,
                marginTop: isMixedCardAndRelic ? (isCompact ? '20px' : '30px') : undefined,
              }}
              className="pointer-events-auto relative flex shrink-0 cursor-pointer flex-col items-center gap-2.5 text-center select-none"
            >
              {/* Floating Relic Icon (top) */}
              <div
                ref={(node) => {
                  itemRefs.current.set(item.id, node);
                }}
                data-toast-relic-icon="true"
                className={`relative z-10 shrink-0 ${isExiting && isRemove ? 'animate-fx-shake' : ''}`}
              >
                <span
                  aria-hidden="true"
                  className={`pointer-events-none absolute -inset-4 rounded-full blur-xl ${
                    isExiting ? 'animate-fx-side-out' : ''
                  }`}
                  style={{
                    background: `radial-gradient(circle, ${accent}66 0%, transparent 72%)`,
                  }}
                />
                <div
                  style={{
                    ...bodyStyle,
                    filter: 'drop-shadow(0 14px 26px rgba(24,26,31,0.3))',
                  }}
                  className={bodyAnimClass}
                >
                  <RelicBadge
                    relicId={item.relicId}
                    size={relicIconSize}
                    showTooltip={false}
                    exhausted={isRemove}
                  />
                </div>
                {isExiting && isRemove && <GlassShatterBurst />}
              </div>

              {/* Detailed effect readout directly BELOW relic icon (light rose for virus, NO outer modal window!) */}
              <div
                data-toast-relic-detail="true"
                className={`relative z-10 w-full border-t-[3px] px-3 py-2 text-center shadow-[0_12px_28px_rgba(24,26,31,0.2)] backdrop-blur-xs ${
                  isExiting ? 'animate-fx-side-out' : phase === 'enter' ? 'animate-fx-enter' : ''
                }`}
                style={{
                  borderTopColor: accent,
                  backgroundColor:
                    isVirus && !isRemove ? 'rgba(255,240,243,0.96)' : 'rgba(255,253,248,0.95)',
                }}
              >
                <div className="flex flex-wrap items-center justify-center gap-1.5">
                  <span
                    className="font-mono-ui text-[9.5px] font-black tracking-[0.1em]"
                    style={{ color: isRemove ? '#B91C1C' : isVirus ? '#9F1239' : '#B45309' }}
                  >
                    {isExhaust
                      ? isEn
                        ? '▼ PLUGIN DEPLETED'
                        : '▼ 插件耗尽'
                      : isRemove
                        ? isEn
                          ? '▼ REMOVED'
                          : '▼ 移除插件'
                        : isVirus
                          ? isEn
                            ? '▼ VIRUS INFECTED'
                            : '▼ 感染病毒插件'
                          : isEn
                            ? '▲ EQUIPPED'
                            : '▲ 获得插件'}
                  </span>
                  <span
                    className="border px-1.5 py-[0.5px] font-mono-ui text-[8.5px] font-black"
                    style={{ backgroundColor: pal.bg, color: pal.text, borderColor: pal.border }}
                  >
                    {ui.relicRarities[r.rarity]}
                  </span>
                </div>
                <div className="mt-1 text-[14.5px] font-black leading-tight text-[#181A1F] sm:text-[16.5px]">
                  {r.name}
                </div>
                <p
                  className="mt-1 text-[11px] font-medium leading-[1.45] sm:text-[12px]"
                  style={{ color: isVirus && !isRemove ? '#881337' : '#374151' }}
                >
                  {r.description}
                </p>
              </div>
            </div>
          );
        })}
      </div>
    </div>,
    document.body
  );
}

function findHudTargetRect(
  selector: string,
  fallbackX: number,
  fallbackY: number
): { x: number; y: number; el: HTMLElement | null } {
  const candidates = Array.from(document.querySelectorAll<HTMLElement>(selector));
  for (const el of candidates) {
    const r = el.getBoundingClientRect();
    if (r.width > 0 && r.height > 0 && r.right > 0 && r.bottom > 0) {
      return { x: r.left + r.width / 2, y: r.top + r.height / 2, el };
    }
  }
  return { x: fallbackX, y: fallbackY, el: null };
}

function SingleResourceFx({
  ev,
  isEn,
  onDone,
}: {
  ev: ResourceFxEvent;
  isEn: boolean;
  onDone: (id: number) => void;
}) {
  const [coords, setCoords] = useState<{
    sx: number;
    sy: number;
    tx: number;
    ty: number;
  } | null>(null);

  useEffect(() => {
    const isGold = ev.kind === 'gold_gain' || ev.kind === 'gold_spend';
    const sel = isGold ? '[data-gold-hud="true"]' : '[data-hp-hud="true"]';
    const target = findHudTargetRect(
      sel,
      isGold ? window.innerWidth - 110 : window.innerWidth - 200,
      30
    );
    const sx = Math.round(window.innerWidth * 0.5);
    const sy = Math.round(window.innerHeight * 0.48);
    setCoords({ sx, sy, tx: Math.round(target.x), ty: Math.round(target.y) });

    const pulseClass =
      ev.kind === 'gold_gain'
        ? 'animate-fx-gold-pulse'
        : ev.kind === 'hp_heal' || (ev.kind === 'max_hp_change' && ev.amount > 0)
          ? 'animate-fx-heal-pulse'
          : 'animate-fx-dmg-pulse';
    const pulseDelay = ev.kind === 'gold_gain' || ev.kind === 'hp_heal' ? 460 : 40;

    let pulseTimer: number | undefined;
    let rmTimer: number | undefined;
    if (target.el) {
      const el = target.el;
      pulseTimer = window.setTimeout(() => {
        el.classList.remove('animate-fx-gold-pulse', 'animate-fx-heal-pulse', 'animate-fx-dmg-pulse');
        void el.offsetWidth;
        el.classList.add(pulseClass);
        rmTimer = window.setTimeout(() => el.classList.remove(pulseClass), 360);
      }, pulseDelay);
    }

    const doneTimer = window.setTimeout(() => onDone(ev.id), 850);
    return () => {
      if (pulseTimer) window.clearTimeout(pulseTimer);
      if (rmTimer) window.clearTimeout(rmTimer);
      window.clearTimeout(doneTimer);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ev.id]);

  if (!coords) return null;

  const isGoldGain = ev.kind === 'gold_gain';
  const isGoldSpend = ev.kind === 'gold_spend';
  const isHeal = ev.kind === 'hp_heal';
  const isLoss = ev.kind === 'hp_loss';
  const isMaxUp = ev.kind === 'max_hp_change' && ev.amount > 0;
  const isMaxDown = ev.kind === 'max_hp_change' && ev.amount < 0;

  const shardCount = isGoldGain
    ? Math.max(6, Math.min(12, Math.round(ev.amount / 6) + 5))
    : isGoldSpend
      ? Math.max(5, Math.min(9, Math.round(ev.amount / 12) + 4))
      : isHeal
        ? 6
        : 0;

  const pillText = isGoldGain
    ? isEn
      ? `▲ +${ev.amount} GOLD`
      : `▲ +${ev.amount} 金币`
    : isGoldSpend
      ? isEn
        ? `▼ -${ev.amount} GOLD`
        : `▼ -${ev.amount} 金币`
      : isHeal
        ? isEn
          ? `▲ +${ev.amount} HP`
          : `▲ +${ev.amount} 生命`
        : isLoss
          ? isEn
            ? `▼ -${ev.amount} HP`
            : `▼ -${ev.amount} 生命`
          : isMaxUp
            ? isEn
              ? `▲ MAX HP +${ev.amount}`
              : `▲ 最大生命 +${ev.amount}`
            : isEn
              ? `▼ MAX HP ${ev.amount}`
              : `▼ 最大生命 ${ev.amount}`;

  const pillBg = isGoldGain
    ? '#181A1F'
    : isGoldSpend
      ? '#451A03'
      : isHeal || isMaxUp
        ? '#065F46'
        : '#7F1D1D';
  const pillColor = isGoldGain
    ? '#FDE047'
    : isGoldSpend
      ? '#FCD34D'
      : isHeal || isMaxUp
        ? '#A7F3D0'
        : '#FECACA';
  const pillBorder = isGoldGain || isGoldSpend ? '#F0BE00' : isHeal || isMaxUp ? '#10B981' : '#E04832';

  const anchorOnHud = isGoldSpend || isLoss || isMaxDown;
  const pillLeft = Math.max(76, Math.min(window.innerWidth - 76, anchorOnHud ? coords.tx : coords.sx));
  const pillTop = anchorOnHud ? Math.min(window.innerHeight - 60, coords.ty + 20) : coords.sy - 16;

  return (
    <div data-resource-fx={ev.kind} data-fx-amount={ev.amount} className="pointer-events-none">
      {/* Arcing gold shards / heal sparks -> HUD */}
      {(isGoldGain || isHeal) &&
        Array.from({ length: shardCount }, (_, i) => {
          const jitterX = Math.round(Math.sin(i * 2.1) * 44);
          const jitterY = Math.round(Math.cos(i * 1.7) * 28);
          const size = isGoldGain ? 11 + (i % 3) * 3 : 10 + (i % 2) * 3;
          return (
            <span
              key={i}
              data-fx-coin-shard="true"
              className="animate-fx-coin-arc fixed left-0 top-0"
              style={
                {
                  width: size,
                  height: size,
                  marginLeft: -size / 2,
                  marginTop: -size / 2,
                  backgroundColor: isGoldGain ? (i % 3 === 0 ? '#FEF08A' : '#F0BE00') : i % 2 === 0 ? '#34D399' : '#A7F3D0',
                  border: '1.5px solid #181A1F',
                  clipPath: isGoldGain
                    ? 'polygon(50% 0, 100% 50%, 50% 100%, 0 50%)'
                    : 'polygon(35% 0, 65% 0, 65% 35%, 100% 35%, 100% 65%, 65% 65%, 65% 100%, 35% 100%, 35% 65%, 0 65%, 0 35%, 35% 35%)',
                  boxShadow: isGoldGain ? '0 0 8px rgba(240,190,0,0.65)' : '0 0 8px rgba(16,185,129,0.65)',
                  animationDelay: `${i * 32}ms`,
                  '--sx': `${coords.sx + jitterX}px`,
                  '--sy': `${coords.sy + jitterY}px`,
                  '--tx': `${coords.tx}px`,
                  '--ty': `${coords.ty}px`,
                  '--rot': `${(i % 2 === 0 ? 1 : -1) * 360}deg`,
                } as CSSProperties
              }
            />
          );
        })}

      {/* Spending gold shards burst outward/downward from Gold HUD */}
      {isGoldSpend &&
        Array.from({ length: shardCount }, (_, i) => {
          const spread = (i - (shardCount - 1) / 2) * 18;
          const dx = Math.round(spread + Math.sin(i * 1.9) * 10);
          const dy = Math.round(38 + (i % 3) * 18);
          const size = 9 + (i % 2) * 2.5;
          return (
            <span
              key={i}
              data-fx-coin-shard="true"
              className="animate-fx-coin-spend fixed left-0 top-0"
              style={
                {
                  width: size,
                  height: size,
                  marginLeft: -size / 2,
                  marginTop: -size / 2,
                  backgroundColor: i % 2 === 0 ? '#F0BE00' : '#FDE047',
                  border: '1.2px solid #181A1F',
                  clipPath: 'polygon(50% 0, 100% 50%, 50% 100%, 0 50%)',
                  animationDelay: `${i * 22}ms`,
                  '--sx': `${coords.tx}px`,
                  '--sy': `${coords.ty}px`,
                  '--dx': `${dx}px`,
                  '--dy': `${dy}px`,
                  '--rot': `${(i % 2 === 0 ? 1 : -1) * 240}deg`,
                } as CSSProperties
              }
            />
          );
        })}

      {/* Crisp floating delta pill */}
      <div
        data-fx-pill="true"
        className="animate-fx-float-pill fixed whitespace-nowrap border-[1.5px] px-2.5 py-1 font-mono-ui text-[11.5px] font-black tracking-[0.06em]"
        style={
          {
            left: `${pillLeft}px`,
            top: `${pillTop}px`,
            backgroundColor: pillBg,
            color: pillColor,
            borderColor: pillBorder,
            boxShadow: '0 6px 16px rgba(24,26,31,0.28)',
            clipPath: 'polygon(5px 0, 100% 0, calc(100% - 5px) 100%, 0 100%)',
            '--py': anchorOnHud ? '24px' : '-34px',
          } as CSSProperties
        }
      >
        {pillText}
      </div>
    </div>
  );
}

export function ResourceFxOverlay({
  events,
  onDone,
}: {
  events: ResourceFxEvent[];
  onDone: (id: number) => void;
}) {
  const { locale } = useI18n();
  if (typeof document === 'undefined' || events.length === 0) return null;
  const isEn = locale === 'en';
  return createPortal(
    <div aria-hidden="true" className="pointer-events-none fixed inset-0 z-[135] overflow-hidden">
      {events.map((ev) => (
        <SingleResourceFx key={ev.id} ev={ev} isEn={isEn} onDone={onDone} />
      ))}
    </div>,
    document.body
  );
}
