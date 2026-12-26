import { useEffect, useState } from 'react';

const TRANSITION_LABELS: Record<string, { code: string; title: string; accent: string }> = {
  home: { code: 'SYS // LOBBY', title: 'EVAL ∞', accent: '#F0BE00' },
  select: { code: 'UNIT // ROSTER', title: 'MODEL SELECT', accent: '#2563EB' },
  knowledge: { code: 'DB // COMPENDIUM', title: 'KNOWLEDGE BASE', accent: '#F0BE00' },
  map: { code: 'NAV // ROUTE', title: 'BENCHMARK SUITE', accent: '#F0BE00' },
  checkpoint: { code: 'ORIGIN // 00', title: 'MODEL CHECKPOINT', accent: '#EAB308' },
  battle: { code: 'ENGAGE // COMBAT', title: 'EVAL CHAMBER', accent: '#E04832' },
  reward: { code: 'SYNC // REWARD', title: 'PROMPT DRAFT', accent: '#F0BE00' },
  shop: { code: 'ACCESS // MARKET', title: 'PLUGIN MARKET', accent: '#D97706' },
  event: { code: 'SIGNAL // EVENT', title: 'ANOMALY NODE', accent: '#7C3AED' },
  camp: { code: 'DOCK // CHECKPOINT', title: 'FINE-TUNE BAY', accent: '#D97706' },
  treasure: { code: 'AIRDROP // SUPPLY', title: 'SUPPLY CACHE', accent: '#0D9488' },
  victory: { code: 'STATUS // SOTA #1', title: 'BENCHMARK CLEARED', accent: '#F0BE00' },
  defeat: { code: 'STATUS // OFFLINE', title: 'MARKED DEPRECATED', accent: '#E04832' },
};

/**
 * Arknights-inspired tactical terminal boot sequence shown once on initial load.
 * Crisp, sunlit-cream & obsidian geometric reveal (~1.05s total, immediately skippable on click/Esc).
 */
export function ArkBootIntro({ onDone }: { onDone: () => void }) {
  const [exiting, setExiting] = useState(false);

  useEffect(() => {
    const exitTimer = window.setTimeout(() => setExiting(true), 760);
    const doneTimer = window.setTimeout(() => onDone(), 1120);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' || e.key === 'Enter' || e.key === ' ') {
        setExiting(true);
        window.setTimeout(onDone, 180);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => {
      window.clearTimeout(exitTimer);
      window.clearTimeout(doneTimer);
      window.removeEventListener('keydown', onKey);
    };
  }, [onDone]);

  return (
    <div
      onClick={() => {
        if (!exiting) {
          setExiting(true);
          window.setTimeout(onDone, 180);
        }
      }}
      className={`fixed inset-0 z-[200] flex cursor-pointer flex-col items-center justify-center overflow-hidden bg-[#181A1F] text-[#FFFDF8] select-none ${
        exiting ? 'ark-boot-exit pointer-events-none' : ''
      }`}
    >
      {/* Architectural blueprint grid */}
      <div
        className="pointer-events-none absolute inset-0 opacity-18"
        style={{
          backgroundImage:
            'linear-gradient(to right, rgba(245,239,224,0.22) 1px, transparent 1px), linear-gradient(to bottom, rgba(245,239,224,0.22) 1px, transparent 1px)',
          backgroundSize: '44px 44px',
        }}
      />

      {/* Diagonal mustard-yellow tactical stripes */}
      <div
        className="pointer-events-none absolute -left-24 top-0 h-full w-44 bg-[#F0BE00]/92"
        style={{ transform: 'skewX(-18deg)' }}
      />
      <div
        className="pointer-events-none absolute -right-28 top-0 h-full w-24 bg-[#F0BE00]/22"
        style={{ transform: 'skewX(-18deg)' }}
      />

      {/* Center Lock-In Stencil */}
      <div className="relative z-10 flex w-full max-w-[460px] flex-col items-center px-6">
        <div className="flex items-center gap-2.5 font-mono-ui text-[10.5px] font-bold tracking-[0.3em] text-[#F0BE00]">
          <span className="inline-block h-2 w-2 bg-[#F0BE00]" />
          <span>OPENCARD // INITIALIZING BENCHMARK</span>
        </div>

        <div className="mt-3 flex items-baseline gap-3">
          <span className="font-display text-[48px] font-black leading-none tracking-[0.12em] text-[#FFFDF8] sm:text-[58px]">
            EVAL ∞
          </span>
        </div>

        <div className="mt-1 font-mono-ui text-[10px] tracking-[0.26em] text-[#FFFDF8]/60">
          INFINITE BLIND BENCHMARK PROTOCOL
        </div>

        {/* High-contrast tactical loading bar */}
        <div className="mt-6 h-[5px] w-full overflow-hidden bg-[#FFFDF8]/15">
          <div className="ark-boot-bar-fill h-full bg-[#F0BE00]" />
        </div>

        <div className="mt-2.5 flex w-full items-center justify-between font-mono-ui text-[9.5px] font-semibold tracking-[0.18em] text-[#FFFDF8]/55">
          <span>MOUNTING WEIGHTS &amp; PLUGINS</span>
          <span className="text-[#F0BE00]">READY // 100%</span>
        </div>
      </div>

      {/* Corner crosshairs */}
      <span className="pointer-events-none absolute left-6 top-5 font-mono-ui text-xs text-[#181A1F] font-bold">
        + 01 // BOOT
      </span>
      <span className="pointer-events-none absolute bottom-5 right-6 font-mono-ui text-[10px] tracking-[0.2em] text-[#FFFDF8]/45">
        CLICK TO SKIP
      </span>
    </div>
  );
}

/**
 * Razor-sharp Arknights diagonal parallelogram shutter wipe triggered automatically
 * whenever switching between major views (Home / Select / Knowledge / Map / Battle / Shop / Event / Camp / Treasure / Reward).
 */
export function ArkTransitionCurtain({
  transitionId,
  viewKey,
}: {
  transitionId: number;
  viewKey: string;
}) {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    if (transitionId <= 0) return;
    setVisible(true);
    const timer = window.setTimeout(() => setVisible(false), 450);
    return () => window.clearTimeout(timer);
  }, [transitionId]);

  if (!visible) return null;
  const meta = TRANSITION_LABELS[viewKey] ?? TRANSITION_LABELS.home;

  return (
    <div
      key={transitionId}
      className="pointer-events-none fixed inset-0 z-[180] overflow-hidden select-none"
    >
      {/* Diagonal matte-obsidian curtain with leading yellow & accent tactical stripes */}
      <div className="ark-shutter-sweep absolute -inset-y-8 -left-[22%] w-[144%] bg-[#181A1F] shadow-[0_0_40px_rgba(24,26,31,0.45)]">
        <div
          className="absolute inset-y-0 left-0 w-[26px]"
          style={{ backgroundColor: meta.accent }}
        />
        <div className="absolute inset-y-0 left-[34px] w-[6px] bg-[#FFFDF8]/85" />
        <div
          className="absolute inset-y-0 right-0 w-[18px]"
          style={{ backgroundColor: meta.accent }}
        />
      </div>

      {/* Crisp center telemetry stamp during mid-wipe */}
      <div className="ark-shutter-stamp absolute inset-0 flex flex-col items-center justify-center">
        <span
          className="px-3 py-0.5 font-mono-ui text-[10.5px] font-black tracking-[0.28em] text-[#181A1F]"
          style={{ backgroundColor: meta.accent }}
        >
          {meta.code}
        </span>
        <span className="mt-2 font-display text-[32px] font-black tracking-[0.16em] text-[#FFFDF8] sm:text-[40px]">
          {meta.title}
        </span>
      </div>
    </div>
  );
}
