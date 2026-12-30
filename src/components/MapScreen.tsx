import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  Check,
  Cpu,
  MessageSquare,
  Package,
  Play,
  Settings,
  ShoppingCart,
  SlidersHorizontal,
  Swords,
} from 'lucide-react';
import { getActDef, getGlobalActNumber, TOTAL_ACTS } from '../engine/data/acts';
import { STRESS_NODE_AFFIXES } from '../engine/data/stress';
import { getSelectableNodeIds, TOTAL_FLOORS } from '../engine/map';
import type { MapNode, MapNodeType, RunState } from '../engine/types';
import { useI18n } from '../i18n';
import { assetUrl, preloadAsset } from '../ui/assetUrl';
import { computeMapScrollTarget } from '../ui/mobileLayout';
import { useViewportSize } from '../ui/useViewportSize';
import { ArkFrame, PORTRAIT_CROP } from './ArkShapes';
import { OrnatePlaqueButton, RelicBadge } from './GameArtUI';
import { ActiveQuestsBadge } from './RunTopBar';
import { RelicsModal } from './RelicsModal';
import { useSettingsModal } from './SettingsContext';

const LEGEND_ITEMS: { type: MapNodeType; side: 'left' | 'right' }[] = [
  { type: 'checkpoint', side: 'left' },
  { type: 'treasure', side: 'right' },
  { type: 'battle', side: 'left' },
  { type: 'camp', side: 'right' },
  { type: 'elite', side: 'left' },
  { type: 'shop', side: 'right' },
  { type: 'boss', side: 'left' },
  { type: 'event', side: 'right' },
];

function MiniLegendShape({ type, scale = 1 }: { type: MapNodeType; scale?: number }) {
  const s = (n: number) => Math.round(n * scale);
  if (type === 'checkpoint') {
    return (
      <svg viewBox="0 0 22 22" width={s(18)} height={s(18)} className="shrink-0">
        <polygon points="3,3 17,3 20,6 20,19 6,19 3,16" fill="#181A1F" stroke="#F0BE00" strokeWidth="1.4" />
        <polygon points="9,7.5 16,11 9,14.5" fill="#F0BE00" />
      </svg>
    );
  }
  if (type === 'battle') {
    return (
      <svg viewBox="0 0 22 22" width={s(18)} height={s(18)} className="shrink-0">
        <polygon points="11,2 20,11 11,20 2,11" fill="#FFFDF8" stroke="#181A1F" strokeWidth="1.6" />
        <path d="M8 8l6 6M14 8l-6 6" stroke="#181A1F" strokeWidth="1.6" strokeLinecap="round" />
      </svg>
    );
  }
  if (type === 'elite') {
    return (
      <svg viewBox="0 0 22 22" width={s(18)} height={s(18)} className="shrink-0">
        <polygon points="11,2 20.5,19 1.5,19" fill="#E04832" stroke="#181A1F" strokeWidth="1.5" strokeLinejoin="miter" />
        <path d="M11 8v5M11 15.5v.5" stroke="#FFFFFF" strokeWidth="2" strokeLinecap="round" />
      </svg>
    );
  }
  if (type === 'boss') {
    return (
      <svg viewBox="0 0 26 14" width={s(20)} height={s(12)} className="shrink-0">
        <rect x="0.75" y="0.75" width="24.5" height="12.5" fill="#181A1F" stroke="#181A1F" strokeWidth="1.2" />
        <polygon points="4,13 10,1 14,1 8,13" fill="#F0BE00" />
        <polygon points="13,13 19,1 23,1 17,13" fill="#F0BE00" />
      </svg>
    );
  }
  if (type === 'treasure') {
    return (
      <svg viewBox="0 0 22 18" width={s(18)} height={s(15)} className="shrink-0">
        <polygon points="3,1 19,1 21,3 21,15 19,17 3,17 1,15 1,3" fill="#0D9488" stroke="#181A1F" strokeWidth="1.5" />
        <rect x="6" y="6" width="10" height="7" fill="none" stroke="#FFFFFF" strokeWidth="1.4" />
        <path d="M6 9h10" stroke="#FFFFFF" strokeWidth="1.2" />
      </svg>
    );
  }
  if (type === 'camp') {
    return (
      <svg viewBox="0 0 22 22" width={s(18)} height={s(18)} className="shrink-0">
        <polygon points="11,2 20,11 11,20 2,11" fill="#F0BE00" stroke="#181A1F" strokeWidth="1.6" />
        <path d="M7.5 9h7M7.5 13h7" stroke="#181A1F" strokeWidth="1.5" strokeLinecap="round" />
        <circle cx="9.5" cy="9" r="1.4" fill="#181A1F" />
        <circle cx="12.5" cy="13" r="1.4" fill="#181A1F" />
      </svg>
    );
  }
  if (type === 'shop') {
    return (
      <svg viewBox="0 0 22 18" width={s(18)} height={s(15)} className="shrink-0">
        <polygon points="3,1 19,1 21,3 21,15 19,17 3,17 1,15 1,3" fill="#5C6D82" stroke="#181A1F" strokeWidth="1.5" />
        <path d="M6 6h2l1.4 5.5h6L16.5 7.5H8.3" fill="none" stroke="#FFFFFF" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 22 18" width={s(18)} height={s(15)} className="shrink-0">
      <polygon points="3,1 19,1 21,3 21,15 19,17 3,17 1,15 1,3" fill="#7C3AED" stroke="#181A1F" strokeWidth="1.5" />
      <text x="11" y="13" textAnchor="middle" fill="#FFFFFF" fontSize="11" fontWeight="900" fontFamily="monospace">
        ?
      </text>
    </svg>
  );
}

function TowerWireframeDesktop() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 360 720"
      className="pointer-events-none absolute bottom-0 right-4 z-0 h-[86%] w-auto select-none"
      fill="none"
    >
      <g stroke="#181A1F" strokeOpacity="0.16" strokeWidth="1">
        <path d="M120 720 L120 560 L155 530 L155 370 L185 340 L185 210 L215 180 L215 90 L230 50 L245 90 L245 180 L275 210 L275 340 L305 370 L305 530 L340 560 L340 720" />
        <path d="M170 720 L170 430 L215 390 L215 210" />
        <path d="M290 720 L290 430 L245 390 L245 210" />
        <path d="M230 50 L230 720" />
        <path d="M120 560 L340 560" />
        <path d="M155 370 L305 370" />
        <path d="M185 210 L275 210" />
        <path d="M155 530 L230 470 L305 530" />
        <path d="M185 340 L230 290 L275 340" />
        <line x1="60" y1="620" x2="120" y2="560" />
        <line x1="40" y1="720" x2="120" y2="620" />
        <path d="M20 720 L355 720" />
      </g>
    </svg>
  );
}

function TowerWireframeMobile() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 180 200"
      className="pointer-events-none absolute bottom-16 left-2 z-0 h-[180px] w-auto select-none"
      fill="none"
    >
      <g stroke="#181A1F" strokeOpacity="0.16" strokeWidth="1">
        <polygon points="72,18 128,175 16,175" />
        <line x1="72" y1="18" x2="72" y2="175" />
        <line x1="44" y1="96" x2="100" y2="96" />
        <line x1="44" y1="96" x2="72" y2="175" />
        <line x1="100" y1="96" x2="72" y2="175" />
        <polygon points="122,92 162,175 82,175" />
        <line x1="122" y1="92" x2="122" y2="175" />
      </g>
    </svg>
  );
}

export interface MapNodeVoteChip {
  slot: number;
  color: string;
  label: string;
  isMe: boolean;
}

export function MapScreen({
  run,
  onEnterNode,
  onRerollMap,
  onOpenDeck,
  onGoHome,
  onOpenSettings,
  previewMode = false,
  onClosePreview,
  coopNodeVotes,
  coopStatusText,
}: {
  run: RunState;
  onEnterNode: (nodeId: string) => void;
  onRerollMap?: () => void;
  onOpenDeck: () => void;
  onGoHome: () => void;
  onOpenSettings?: () => void;
  previewMode?: boolean;
  onClosePreview?: () => void;
  coopNodeVotes?: Record<string, MapNodeVoteChip[]>;
  coopStatusText?: string;
}) {
  const { locale, ui, tCharacter, tMapNodeLabel } = useI18n();
  const isEn = locale === 'en';
  const [showRelics, setShowRelics] = useState(false);
  const scrollContainerRef = useRef<HTMLDivElement | null>(null);
  const topologyRef = useRef<HTMLDivElement | null>(null);
  const [topoWidth, setTopoWidth] = useState(760);
  const { width, height } = useViewportSize();
  // Map uses its compact topology + bottom operator dock on all phones (<1024px), including landscape
  const isCompact = width < 1024;
  const { openSettings: openGlobalSettings } = useSettingsModal();
  const handleOpenSettings = onOpenSettings ?? openGlobalSettings;
  const isShortDesktop = !isCompact && (width < 1024 || height < 640);
  const isTightHeight = height < 780;
  const legendScale = Math.max(0.82, Math.min(1.22, (height - 460) / 340));
  const char = tCharacter(run.characterId);
  const crop = PORTRAIT_CROP[char.id];
  const actDef = getActDef(run.act ?? 1);

  useEffect(() => {
    preloadAsset(char.sprites?.battle ?? char.sprite);
    preloadAsset('/assets/bg/arena_sky_atrium.webp');
  }, [char.sprite, char.sprites?.battle]);

  const selectable = useMemo(
    () => new Set(previewMode ? [] : getSelectableNodeIds(run.map, run.currentNodeId)),
    [run.map, run.currentNodeId, previewMode]
  );
  const nodeMap = useMemo(
    () => new Map<string, MapNode>(run.map.map((n) => [n.id, n])),
    [run.map]
  );
  const maxEnergy =
    run.baseEnergy +
    (run.relics.includes('quant_core') ? 1 : 0) +
    (run.relics.includes('peak_hour_cluster') ? 1 : 0) +
    (run.relics.includes('async_context_box') ? 1 : 0) +
    (run.relics.includes('scaling_law_pact') ? 1 : 0) +
    (run.relics.includes('cp_overparam') ? 2 : 0) +
    (run.relics.includes('cp_supercluster_sprint') &&
    !(run.exhaustedRelics ?? []).includes('cp_supercluster_sprint')
      ? 2
      : 0) +
    (run.relics.includes('cp_titan_go') && (run.runCounters?.titanKills ?? 0) >= 8 ? 1 : 0);
  const hpPct = Math.max(0, Math.min(100, (run.hp / Math.max(1, run.maxHp)) * 100));
  const hpColor = hpPct < 35 ? '#E04832' : '#0D9488';
  const totalFloors = useMemo(
    () => Math.max(TOTAL_FLOORS, ...run.map.map((n) => n.floor)),
    [run.map]
  );
  const hasOriginFloor = useMemo(() => run.map.some((n) => n.floor === 0), [run.map]);
  const canvasHeight = (totalFloors + (hasOriginFloor ? 1 : 0)) * 102;
  const mobileCanvasHeight = (totalFloors + (hasOriginFloor ? 1 : 0)) * 88;
  const activeCanvasH = isCompact ? mobileCanvasHeight : canvasHeight;

  useLayoutEffect(() => {
    const el = topologyRef.current;
    if (!el) return;
    const measure = () => {
      const w = Math.round(el.getBoundingClientRect().width);
      if (w > 20) setTopoWidth((prev) => (prev === w ? prev : w));
    };
    measure();
    if (typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, [isCompact]);

  useLayoutEffect(() => {
    const el = scrollContainerRef.current;
    if (!el) return;
    const focusNode =
      (run.currentNodeId ? run.map.find((n) => n.id === run.currentNodeId) : undefined) ??
      (hasOriginFloor ? run.map.find((n) => n.floor === 0) : undefined) ??
      run.map.find((n) => n.floor === Math.min(totalFloors, Math.max(1, run.floor + 1))) ??
      run.map[0];
    if (!focusNode) return;

    const applyScroll = () => {
      const topo = topologyRef.current;
      const topoOffset = topo ? topo.offsetTop : 0;
      const nodeContentCenterY = topoOffset + (focusNode.y / 100) * activeCanvasH;
      el.dataset.mapFocusNode = focusNode.id;
      el.scrollTo({
        top: computeMapScrollTarget({
          nodeContentCenterY,
          clientHeight: el.clientHeight,
          scrollHeight: el.scrollHeight,
        }),
        behavior: 'auto',
      });
    };

    applyScroll();
    const raf = requestAnimationFrame(applyScroll);
    return () => cancelAnimationFrame(raf);
  }, [run.currentNodeId, run.floor, run.map, activeCanvasH, hasOriginFloor, isCompact, width, height, totalFloors]);

  // Pixel-exact route geometry so lines & triangular arrowheads NEVER stretch or distort!
  const edges = useMemo(() => {
    const W = Math.max(100, topoWidth);
    const H = activeCanvasH;
    const result: {
      key: string;
      d: string;
      arrowPoints: string;
      isHighlighted: boolean;
    }[] = [];

    const targetOffset = (t: MapNode): number => {
      if (t.type === 'boss') return isCompact ? 29 : 34;
      if (t.type === 'checkpoint') return isCompact ? 25 : 30;
      if (t.type === 'elite') return isCompact ? 26 : 30;
      if (isCompact && (t.type === 'battle' || t.type === 'camp')) return 28;
      return isCompact ? 24 : 30;
    };

    for (const node of run.map) {
      for (const nid of node.nextIds) {
        const target = nodeMap.get(nid);
        if (!target) continue;
        const isNext = !previewMode && run.currentNodeId === node.id && selectable.has(nid);
        const isPast = node.cleared && target.cleared;
        const isHighlighted = isNext || isPast;

        const x1 = (node.x / 100) * W;
        const y1 = (node.y / 100) * H;
        const x2 = (target.x / 100) * W;
        const y2 = (target.y / 100) * H;

        // Crisp 45°-kinked routing path matching proto_v2_map_desktop.png
        let sx = x1;
        let sy = y1;
        let d = `M ${x1.toFixed(1)} ${y1.toFixed(1)} L ${x2.toFixed(1)} ${y2.toFixed(1)}`;
        if (Math.abs(x1 - x2) > 16) {
          const midY = (y1 + y2) / 2;
          const diagShift = Math.min(Math.abs(x2 - x1) * 0.5, Math.abs(y1 - y2) * 0.45);
          const dir = x2 > x1 ? 1 : -1;
          const kx = x1 + dir * diagShift;
          const ky = midY;
          sx = kx;
          sy = ky;
          d = `M ${x1.toFixed(1)} ${y1.toFixed(1)} L ${kx.toFixed(1)} ${ky.toFixed(1)} L ${x2.toFixed(1)} ${y2.toFixed(1)}`;
        }

        const dx = x2 - sx;
        const dy = y2 - sy;
        const len = Math.hypot(dx, dy) || 1;
        const ux = dx / len;
        const uy = dy / len;
        const back = Math.min(targetOffset(target), Math.max(12, len - 8));
        const tipX = x2 - ux * back;
        const tipY = y2 - uy * back;
        const aLen = isHighlighted ? 9.5 : 7;
        const aHalf = isHighlighted ? 5.2 : 3.8;
        const baseX = tipX - ux * aLen;
        const baseY = tipY - uy * aLen;
        const px = -uy;
        const py = ux;
        const arrowPoints = [
          `${tipX.toFixed(1)},${tipY.toFixed(1)}`,
          `${(baseX + px * aHalf).toFixed(1)},${(baseY + py * aHalf).toFixed(1)}`,
          `${(baseX - px * aHalf).toFixed(1)},${(baseY - py * aHalf).toFixed(1)}`,
        ].join(' ');

        result.push({
          key: `${node.id}-${nid}`,
          d,
          arrowPoints,
          isHighlighted,
        });
      }
    }
    return result;
  }, [run.map, run.currentNodeId, nodeMap, previewMode, selectable, topoWidth, activeCanvasH, isCompact]);

  const floorStr = String(run.floor).padStart(2, '0');
  const totalFloorStr = String(totalFloors).padStart(2, '0');

  return (
    <div
      data-screen="map"
      className="relative flex h-full min-h-0 w-full flex-1 flex-col overflow-hidden bg-[#F5EFE0] text-[#181A1F]"
      style={{
        backgroundImage:
          'linear-gradient(to right, rgba(24,26,31,0.045) 1px, transparent 1px), linear-gradient(to bottom, rgba(24,26,31,0.045) 1px, transparent 1px)',
        backgroundSize: '36px 36px',
      }}
    >
      {/* Mobile Header (portrait only) */}
      {isCompact && (
      <header
        data-map-header="true"
        style={{
          paddingTop: 'env(safe-area-inset-top, 0px)',
          paddingLeft: 'max(0.5rem, env(safe-area-inset-left, 0px))',
          paddingRight: 'max(0.5rem, env(safe-area-inset-right, 0px))',
        }}
        className="relative z-30 flex h-[calc(50px+env(safe-area-inset-top,0px))] shrink-0 items-center justify-between gap-1.5 border-b-[1.5px] border-[#181A1F] bg-[#FAF6EC]"
      >
        <span
          aria-hidden="true"
          className="pointer-events-none absolute left-0 top-0 h-3.5 w-3.5 bg-[#F0BE00]"
          style={{ clipPath: 'polygon(0 0, 100% 0, 0 100%)' }}
        />

        <div className="flex min-w-0 items-center gap-1.5">
          <button
            type="button"
            onClick={previewMode && onClosePreview ? onClosePreview : onGoHome}
            aria-label={previewMode ? ui.common.returnToBattle : ui.common.back}
            className="touch-safe-button flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center border-[1.5px] border-[#181A1F] bg-[#FFFDF8] text-[#181A1F] active:bg-[#181A1F] active:text-[#F0BE00]"
          >
            <ArrowLeft size={15} strokeWidth={2.6} />
          </button>

          <div className="flex min-w-0 items-center gap-1.5">
            <span className="font-display text-[15px] font-black leading-none tracking-[0.04em] text-[#181A1F] whitespace-nowrap">
              EVAL ∞
            </span>
            <span className="h-4 w-[1.5px] bg-[#181A1F]/40" />
            <span className="font-mono-ui text-[12px] font-black text-[#181A1F] whitespace-nowrap">
              {run.mode === 'endless'
                ? `L${run.loop ?? 1}·A${getGlobalActNumber(run.act, run.loop ?? 1)}`
                : `${actDef.shortLabel}/${TOTAL_ACTS}`}
            </span>
            {coopStatusText && (
              <span
                data-coop-map-status="true"
                className="truncate bg-[#1D2026] px-1.5 py-0.5 font-mono-ui text-[8.5px] font-black text-[#F0BE00]"
              >
                {coopStatusText}
              </span>
            )}
          </div>
        </div>

        {/* Stat chips with tiny colored triangles (scales cleanly from 390px to 844px) */}
        <div className="flex shrink-0 items-center gap-1">
          <ActiveQuestsBadge quests={run.quests ?? []} compact />
          <span data-hp-hud="true" className="inline-flex h-7 items-center gap-1 border border-[#181A1F]/25 bg-[#FFFDF8] px-1.5 font-mono-ui text-[10px] font-bold text-[#181A1F]">
            <span
              className="inline-block h-2 w-2 shrink-0 bg-[#E04832]"
              style={{ clipPath: 'polygon(0 0, 100% 50%, 0 100%)' }}
            />
            <span className="font-display font-bold">{run.hp}/{run.maxHp}</span>
          </span>
          <span data-gold-hud="true" className="inline-flex h-7 items-center gap-1 border border-[#181A1F]/25 bg-[#FFFDF8] px-1.5 font-mono-ui text-[10px] font-bold text-[#181A1F]">
            <span
              className="inline-block h-2 w-2 shrink-0 bg-[#F0BE00]"
              style={{ clipPath: 'polygon(0 0, 100% 50%, 0 100%)' }}
            />
            <span className="font-display font-bold">{run.gold}</span>
          </span>
          <span className="hidden h-7 items-center gap-1 border border-[#181A1F]/25 bg-[#FFFDF8] px-1.5 font-mono-ui text-[10px] font-bold text-[#181A1F] sm:inline-flex">
            <span
              className="inline-block h-2 w-2 shrink-0 bg-[#0D9488]"
              style={{ clipPath: 'polygon(0 0, 100% 50%, 0 100%)' }}
            />
            <span>{run.relics.length}</span>
          </span>
          <span className="hidden h-7 items-center gap-1 border border-[#181A1F]/25 bg-[#FFFDF8] px-1.5 font-mono-ui text-[10px] font-bold text-[#181A1F] sm:inline-flex">
            <span
              className="inline-block h-2 w-2 shrink-0 bg-[#64748B]"
              style={{ clipPath: 'polygon(0 0, 100% 50%, 0 100%)' }}
            />
            <span>{run.deck.length}</span>
          </span>
          {handleOpenSettings && (
            <button
              type="button"
              onClick={handleOpenSettings}
              title={ui.common.settings}
              aria-label={ui.common.settings}
              className="touch-safe-button flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center border-[1.5px] border-[#181A1F] bg-[#FFFDF8] text-[#181A1F]"
            >
              <Settings size={15} strokeWidth={2.4} />
            </button>
          )}
        </div>
      </header>
      )}

      {/* Desktop Header (desktop + phone/tablet landscape) */}
      {!isCompact && (
      <header
        data-map-header="true"
        className={`relative z-30 flex shrink-0 items-center justify-between border-b-[1.5px] border-[#181A1F] bg-[#FAF6EC] ${
          isShortDesktop ? 'h-[42px] pr-3' : 'h-[56px] pr-6'
        }`}
      >
        <div className={`flex h-full items-center ${isShortDesktop ? 'gap-3' : 'gap-5'}`}>
          {/* Matte-obsidian angled brand plate + parallel yellow slash */}
          <div className="relative flex h-full items-center">
            <button
              type="button"
              onClick={previewMode && onClosePreview ? onClosePreview : onGoHome}
              className={`flex h-full cursor-pointer items-center gap-2 bg-[#181A1F] text-left transition-colors hover:bg-[#262930] ${
                isShortDesktop ? 'pl-3 pr-5' : 'pl-5 pr-8'
              }`}
              style={{ clipPath: 'polygon(0 0, 100% 0, calc(100% - 20px) 100%, 0 100%)' }}
              title={previewMode ? ui.common.returnToBattle : ui.common.back}
            >
              <ArrowLeft size={isShortDesktop ? 13 : 15} strokeWidth={2.6} className="text-[#F0BE00]" />
              <div className="flex flex-col leading-none">
                <span className={`font-display font-black tracking-[0.06em] text-[#FFFDF8] ${isShortDesktop ? 'text-[15px]' : 'text-[20px]'}`}>
                  EVAL ∞
                </span>
                {!isShortDesktop && (
                  <span className="mt-0.5 font-mono-ui text-[8.5px] font-bold tracking-[0.2em] text-[#FFFDF8]/70">
                    [ OPENCARD ]
                  </span>
                )}
              </div>
            </button>
            <span
              aria-hidden="true"
              className={`-ml-3 h-full bg-[#F0BE00] ${isShortDesktop ? 'w-3' : 'w-4'}`}
              style={{ clipPath: 'polygon(14px 0, 100% 0, calc(100% - 14px) 100%, 0 100%)' }}
            />
          </div>

          <div className={`flex items-center ${isShortDesktop ? 'gap-2.5' : 'gap-4'}`}>
            <span className={`font-display font-black tracking-[0.08em] text-[#181A1F] whitespace-nowrap ${isShortDesktop ? 'text-[13px]' : 'text-[17px]'}`}>
              {run.mode === 'endless'
                ? `LOOP ${run.loop ?? 1} · ACT ${getGlobalActNumber(run.act, run.loop ?? 1)}`
                : run.mode === 'daily'
                  ? `DAILY ${run.dailySeedLabel ?? ''} · ${actDef.shortLabel}`
                  : `${actDef.shortLabel}/${TOTAL_ACTS}`}
            </span>
            <span className="h-4 w-[1.5px] bg-[#181A1F]/40" />
            <span className={`font-mono-ui font-bold tracking-[0.08em] text-[#181A1F] whitespace-nowrap ${isShortDesktop ? 'text-[11px]' : 'text-[13.5px]'}`}>
              ROUND <span className="font-black">{floorStr}</span> / {totalFloorStr}
            </span>
            {/* Row of crisp upward equilateral progress triangles */}
            {width >= 820 && (
              <div className="flex items-center gap-1" aria-hidden="true">
                {Array.from({ length: totalFloors }).map((_, i) => (
                  <svg key={i} viewBox="0 0 10 10" width={isShortDesktop ? 7 : 9} height={isShortDesktop ? 7 : 9}>
                    <polygon
                      points="5,1 9.5,9 0.5,9"
                      fill={i < Math.max(1, run.floor) ? '#F0BE00' : '#B8B4A8'}
                    />
                  </svg>
                ))}
              </div>
            )}
            {coopStatusText && (
              <span
                data-coop-map-status="true"
                className="border border-[#181A1F] bg-[#1D2026] px-2 py-0.5 font-mono-ui text-[10px] font-black text-[#F0BE00] whitespace-nowrap"
              >
                {coopStatusText}
              </span>
            )}
          </div>
        </div>

        <div className="flex items-center gap-2">
          <span className="hidden font-mono-ui text-[10px] font-bold tracking-[0.14em] text-[#5B606B] xl:inline">
            {ui.map.seedPrefix}{(run.seed >>> 0).toString(16).slice(0, 6).toUpperCase()}
          </span>
          <button
            type="button"
            onClick={previewMode && onClosePreview ? onClosePreview : onGoHome}
            title={previewMode ? ui.common.returnToBattle : ui.common.back}
            aria-label={previewMode ? ui.common.returnToBattle : ui.common.back}
            className="flex h-8 w-8 cursor-pointer items-center justify-center border-[1.5px] border-[#181A1F] bg-[#FFFDF8] text-[#181A1F] transition-colors hover:bg-[#181A1F] hover:text-[#F0BE00]"
          >
            <ArrowLeft size={16} strokeWidth={2.4} />
          </button>
          {handleOpenSettings && (
            <button
              type="button"
              onClick={handleOpenSettings}
              title={ui.common.settings}
              aria-label={ui.common.settings}
              className="flex h-8 w-8 cursor-pointer items-center justify-center border-[1.5px] border-[#181A1F] bg-[#FFFDF8] text-[#181A1F] transition-colors hover:bg-[#181A1F] hover:text-[#F0BE00]"
            >
              <Settings size={16} strokeWidth={2.4} />
            </button>
          )}
        </div>
      </header>
      )}

      {/* Main Split: Left Map Viewport | Right Operator Dossier Sidebar */}
      <div className={`relative flex min-h-0 flex-1 overflow-hidden ${isCompact ? 'flex-col' : 'flex-row'}`}>
        {/* Left Viewport Corner Geometric Accents + Wireframe (exactly 2 clean corner triangles) */}
        <div
          aria-hidden="true"
          style={{ right: isCompact ? 0 : isShortDesktop ? 250 : 344 }}
          className="pointer-events-none absolute inset-y-0 left-0 z-0 overflow-hidden"
        >
          {/* Top-left single clean slate triangle */}
          <div
            data-map-corner-tri="tl"
            className={`absolute left-0 top-0 bg-[#64748B] ${
              isCompact ? 'h-[76px] w-[76px]' : 'h-[112px] w-[112px]'
            }`}
            style={{ clipPath: 'polygon(0 0, 100% 0, 0 100%)' }}
          />
          {/* Bottom-right single clean yellow triangle */}
          <div
            data-map-corner-tri="br"
            className={`absolute bottom-0 right-0 bg-[#F0BE00] ${
              isCompact ? 'h-[80px] w-[80px]' : 'h-[124px] w-[124px]'
            }`}
            style={{ clipPath: 'polygon(100% 0, 100% 100%, 0 100%)' }}
          />

          {/* Subtle crosshair registration ticks */}
          {[
            'left-6 top-6',
            'right-6 top-6',
            'left-6 bottom-6',
            'right-6 bottom-6',
          ].map((pos, idx) => (
            <svg
              key={idx}
              viewBox="0 0 14 14"
              width={12}
              height={12}
              className={`absolute ${pos}`}
              stroke="#181A1F"
              strokeOpacity="0.34"
              strokeWidth="1.2"
            >
              <path d="M7 0v14M0 7h14" />
            </svg>
          ))}

          {/* Sparse monochrome stepped-tower contour wireframe */}
          {isCompact ? <TowerWireframeMobile /> : <TowerWireframeDesktop />}
        </div>

        {/* Scrollable Route Map Area */}
        <div
          ref={scrollContainerRef}
          data-scroll-region="map"
          className={[
            'game-scroll relative z-10 min-h-0 flex-1 overflow-y-auto overflow-x-hidden overscroll-contain touch-pan-y',
            isCompact
              ? 'px-2 py-3'
              : 'px-8 py-6',
          ].join(' ')}
          style={{ overflowY: 'auto', touchAction: 'pan-y', WebkitOverflowScrolling: 'touch' }}
        >
          {/* Compact round indicator strip */}
          <div
            className={[
              'mx-auto flex w-full items-center justify-between border-b border-[#181A1F]/18',
              isCompact ? 'mb-2.5 gap-2 pb-1.5' : 'mb-3 max-w-[900px] pb-2',
            ].join(' ')}
          >
            {isCompact ? (
              <>
                <span className="flex items-center gap-1.5 font-mono-ui text-[10px] font-black tracking-[0.1em] text-[#181A1F]">
                  <span
                    className="inline-block h-2.5 w-2.5 bg-[#F0BE00]"
                    style={{ clipPath: 'polygon(0 0, 100% 50%, 0 100%)' }}
                  />
                  {ui.common.round} {floorStr} / {totalFloorStr}
                </span>
                <span className="flex items-center gap-0.5">
                  {Array.from({ length: totalFloors }).map((_, i) => (
                    <svg key={i} viewBox="0 0 8 8" width={6} height={6}>
                      <polygon
                        points="4,0.8 7.5,7.2 0.5,7.2"
                        fill={i < Math.max(1, run.floor) ? '#F0BE00' : '#B8B4A8'}
                      />
                    </svg>
                  ))}
                </span>
              </>
            ) : (
              <div className="inline-flex items-center gap-2 font-mono-ui text-[10.5px] font-bold tracking-[0.14em] text-[#181A1F]">
                <span
                  className="inline-block h-2.5 w-2.5 bg-[#F0BE00]"
                  style={{ clipPath: 'polygon(0 0, 100% 50%, 0 100%)' }}
                />
                <span>{ui.map.scrollGuide(totalFloors)}</span>
              </div>
            )}
          </div>

          {/* Pixel-exact SVG + Node Graph Canvas */}
          <div
            ref={topologyRef}
            data-map-topology="true"
            className={isCompact ? 'relative z-20 w-full' : 'relative z-20 mx-auto w-full max-w-[900px]'}
            style={{ height: `${activeCanvasH}px` }}
          >
            <svg
              viewBox={`0 0 ${Math.max(100, topoWidth)} ${activeCanvasH}`}
              width={Math.max(100, topoWidth)}
              height={activeCanvasH}
              className="pointer-events-none absolute inset-0 h-full w-full"
            >
              {edges.map((e) => (
                <g key={e.key}>
                  <path
                    d={e.d}
                    fill="none"
                    stroke={e.isHighlighted ? '#F0BE00' : '#475569'}
                    strokeWidth={e.isHighlighted ? 3.5 : 1.75}
                    strokeDasharray={e.isHighlighted ? undefined : '6 5'}
                    strokeOpacity={e.isHighlighted ? 1 : 0.78}
                    strokeLinejoin="miter"
                  />
                  <polygon
                    points={e.arrowPoints}
                    fill={e.isHighlighted ? '#F0BE00' : '#475569'}
                    fillOpacity={e.isHighlighted ? 1 : 0.85}
                  />
                </g>
              ))}
            </svg>

            {/* Flat Geometric Triangular / Chamfered Map Nodes */}
            {run.map.map((node) => {
              const isSelectable = selectable.has(node.id);
              const isCurrent = run.currentNodeId === node.id;
              const isCheckpoint = node.type === 'checkpoint';
              const isBoss = node.type === 'boss';
              const isElite = node.type === 'elite';
              const isCamp = node.type === 'camp';
              const isShop = node.type === 'shop';
              const isTreasure = node.type === 'treasure';
              const isEvent = node.type === 'event';

              const nodeDisplayLabel = tMapNodeLabel(node.type, node.bossId);
              const floorLabel = String(node.floor).padStart(2, '0');
              const nodeAffix = node.stressAffixId ? STRESS_NODE_AFFIXES[node.stressAffixId] : null;

              return (
                <button
                  key={node.id}
                  type="button"
                  data-map-node={node.id}
                  onClick={() => isSelectable && onEnterNode(node.id)}
                  disabled={!isSelectable}
                  aria-current={isCurrent ? 'step' : undefined}
                  aria-label={`${floorLabel} ${nodeDisplayLabel}${nodeAffix ? ` ${nodeAffix.nameZh}` : ''}`}
                  title={`${floorLabel} · ${nodeDisplayLabel}${nodeAffix ? ` · [${nodeAffix.nameZh}] ${nodeAffix.descZh}` : ''}`}
                  style={{
                    left: `${node.x}%`,
                    top: `${node.y}%`,
                    transform: 'translate(-50%, -50%)',
                  }}
                  className={[
                    'group touch-safe-button absolute flex flex-col items-center justify-center transition-transform duration-150',
                    isSelectable ? 'z-30 cursor-pointer hover:scale-106' : 'z-20 cursor-default',
                  ].join(' ')}
                >
                  {/* Crisp selectable corner brackets */}
                  {isSelectable && (
                    <span
                      className={`pointer-events-none absolute ${
                        isCompact ? '-inset-1.5' : '-inset-2'
                      }`}
                    >
                      <span className="absolute left-0 top-0 h-2.5 w-2.5 border-l-2 border-t-2 border-[#E04832]" />
                      <span className="absolute right-0 top-0 h-2.5 w-2.5 border-r-2 border-t-2 border-[#E04832]" />
                      <span className="absolute bottom-0 left-0 h-2.5 w-2.5 border-b-2 border-l-2 border-[#E04832]" />
                      <span className="absolute bottom-0 right-0 h-2.5 w-2.5 border-b-2 border-r-2 border-[#E04832]" />
                    </span>
                  )}

                  {/* Co-op node-anchored P1/P2/P3/P4 vote tags */}
                  {coopNodeVotes?.[node.id] && coopNodeVotes[node.id].length > 0 && (
                    <span className="pointer-events-none absolute -top-5 left-1/2 z-40 flex -translate-x-1/2 items-center gap-0.5 whitespace-nowrap">
                      {coopNodeVotes[node.id].map((v) => {
                        const textFg = v.color === '#F0BE00' ? '#181A1F' : '#FFFDF8';
                        return (
                          <span
                            key={`vote_p${v.slot}`}
                            data-node-vote-tag={v.label}
                            className={`font-mono-ui px-1.5 py-[1px] font-black leading-tight shadow ${
                              isCompact ? 'text-[8.5px]' : 'text-[9.5px]'
                            }`}
                            style={{
                              backgroundColor: v.color,
                              color: textFg,
                              border: v.isMe ? '1.5px solid #181A1F' : '1px solid #181A1F',
                              clipPath: 'polygon(4px 0, 100% 0, 100% calc(100% - 4px), calc(100% - 4px) 100%, 0 100%, 0 4px)',
                            }}
                          >
                            {v.label}
                          </span>
                        );
                      })}
                    </span>
                  )}

                  {isCurrent && !isSelectable && (
                    <span className="pointer-events-none absolute -inset-1.5 border-2 border-[#F0BE00]" />
                  )}

                  {isBoss ? (
                    /* Flat Hazard-Striped BOSS Banner with closed SVG chamfer stroke */
                    <ArkFrame
                      chamfer={{ tl: 10, tr: 10, br: 10, bl: 10 }}
                      fill="#181A1F"
                      stroke="#181A1F"
                      strokeWidth={2}
                      className={isCompact ? 'h-[44px] min-w-[232px]' : isShortDesktop ? 'h-[44px] min-w-[252px]' : 'h-[50px] min-w-[334px]'}
                    >
                      <div className="flex h-full w-full items-stretch overflow-hidden" style={{ clipPath: 'polygon(9px 0, calc(100% - 9px) 0, 100% 9px, 100% calc(100% - 9px), calc(100% - 9px) 100%, 9px 100%, 0 calc(100% - 9px), 0 9px)' }}>
                        <div className="flex h-full w-[44px] shrink-0 items-center justify-center bg-[#181A1F]">
                          <svg viewBox="0 0 24 22" width={isCompact ? 20 : 22} height={isCompact ? 18 : 20}>
                            <polygon
                              points="12,1 23,21 1,21"
                              fill={isCompact ? '#E04832' : '#F0BE00'}
                            />
                            <path
                              d="M12 8v6M12 17v1"
                              stroke={isCompact ? '#FFFFFF' : '#181A1F'}
                              strokeWidth="2.4"
                              strokeLinecap="round"
                            />
                          </svg>
                        </div>
                        <div
                          className={`flex h-full flex-1 items-center justify-center px-3 font-black tracking-[0.06em] whitespace-nowrap ${
                            isCompact
                              ? 'bg-[#181A1F] text-[12px] text-[#FFFDF8]'
                              : 'bg-[#F0BE00] text-[14px] text-[#181A1F]'
                          }`}
                        >
                          {isCompact
                            ? nodeDisplayLabel
                            : `BOSS // ${floorLabel} · ${nodeDisplayLabel}`}
                        </div>
                        <div
                          className={`ark-hazard-yellow h-full shrink-0 border-l-[2px] border-[#181A1F] ${
                            isCompact ? 'w-[54px]' : 'w-[72px]'
                          }`}
                        />
                      </div>
                    </ArkFrame>
                  ) : isCheckpoint ? (
                    /* Origin Checkpoint Tile with closed SVG chamfer stroke */
                    <ArkFrame
                      chamfer={{ tl: 8, tr: 8, br: 8, bl: 8 }}
                      fill={isCompact ? '#F0BE00' : '#181A1F'}
                      stroke={isCompact ? '#181A1F' : '#F0BE00'}
                      strokeWidth={2}
                      className={isCompact ? 'h-[38px] min-w-[168px]' : 'h-[42px] min-w-[198px]'}
                    >
                      <div
                        className={`flex h-full w-full items-center justify-center gap-2 px-4 ${
                          isCompact ? 'text-[#181A1F]' : 'text-[#FFFDF8]'
                        }`}
                      >
                        {node.cleared ? (
                          <Check size={15} strokeWidth={3.2} color={isCompact ? '#181A1F' : '#F0BE00'} />
                        ) : (
                          <Play
                            size={14}
                            className={
                              isCompact
                                ? 'fill-[#181A1F] text-[#181A1F]'
                                : 'fill-[#F0BE00] text-[#F0BE00]'
                            }
                          />
                        )}
                        <span className="whitespace-nowrap text-[12px] font-black tracking-[0.06em]">
                          00 · {nodeDisplayLabel}
                        </span>
                      </div>
                    </ArkFrame>
                  ) : isElite ? (
                    /* Vermilion Equilateral Triangle ELITE Node */
                    <div className="relative flex flex-col items-center">
                      <svg
                        viewBox="0 0 64 56"
                        width={isCompact ? 64 : 62}
                        height={isCompact ? 54 : 52}
                        className="block"
                      >
                        <polygon
                          points="32,2 62,53 2,53"
                          fill={node.cleared ? '#181A1F' : '#E04832'}
                          stroke="#181A1F"
                          strokeWidth="2.8"
                          strokeLinejoin="miter"
                        />
                        {node.cleared ? (
                          <path
                            d="M23 36l6 6 12-14"
                            fill="none"
                            stroke="#F0BE00"
                            strokeWidth="3.2"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                          />
                        ) : isCompact ? (
                          <>
                            <path
                              d="M32 18v11M32 34v1.5"
                              stroke="#FFFFFF"
                              strokeWidth="3"
                              strokeLinecap="round"
                            />
                            <text
                              x="32"
                              y="47"
                              textAnchor="middle"
                              fill="#FFFFFF"
                              fontSize="10"
                              fontWeight="900"
                            >
                              {nodeDisplayLabel}
                            </text>
                          </>
                        ) : (
                          <path
                            d="M32 18v15M32 40v2"
                            stroke="#FFFFFF"
                            strokeWidth="3.8"
                            strokeLinecap="round"
                          />
                        )}
                      </svg>
                      {!isCompact && (
                        <span className="mt-0.5 whitespace-nowrap bg-[#FAF6EC]/90 px-1 font-mono-ui text-[9px] font-black tracking-[0.06em] text-[#B91C1C]">
                          {nodeDisplayLabel}
                        </span>
                      )}
                    </div>
                  ) : isCompact && (node.type === 'battle' || isCamp) ? (
                    /* Compact Mobile 45° Diamond Node (strictly aligned with desktop & proto_v2_map_mobile.png) */
                    <div className="relative flex items-center justify-center">
                      <svg
                        viewBox="0 0 64 64"
                        width={isCamp ? 60 : 56}
                        height={isCamp ? 60 : 56}
                        className="block"
                      >
                        <polygon
                          points="32,2 62,32 32,62 2,32"
                          fill={node.cleared ? '#181A1F' : isCamp ? '#F0BE00' : '#FFFDF8'}
                          stroke="#181A1F"
                          strokeWidth="2.6"
                          strokeLinejoin="miter"
                        />
                      </svg>
                      <div
                        className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center gap-0.5"
                        style={{ color: node.cleared ? '#F0BE00' : '#181A1F' }}
                      >
                        {node.cleared ? (
                          <Check size={15} strokeWidth={3.2} />
                        ) : isCamp ? (
                          <SlidersHorizontal size={13} strokeWidth={2.5} />
                        ) : (
                          <Swords size={13} strokeWidth={2.4} />
                        )}
                        <span className="max-w-[44px] truncate text-[8.5px] font-black leading-none tracking-[0.02em]">
                          {nodeDisplayLabel}
                        </span>
                      </div>
                    </div>
                  ) : isCompact ? (
                    /* Compact Mobile Chamfered Rect Tile (Supply / Market / Event, <= 72px wide for 390px 4-col safety) */
                    <ArkFrame
                      chamfer={{ tl: 7, tr: 0, br: 7, bl: 0 }}
                      fill={
                        node.cleared
                          ? '#181A1F'
                          : isTreasure
                            ? '#0D9488'
                            : isShop
                              ? '#5C6D82'
                              : '#7C3AED'
                      }
                      stroke="#181A1F"
                      strokeWidth={1.8}
                      className="h-[42px] w-[72px]"
                    >
                      <div
                        className="flex h-full w-full flex-col items-center justify-center gap-0.5"
                        style={{
                          color: node.cleared ? '#F0BE00' : '#FFFFFF',
                        }}
                      >
                        {node.cleared ? (
                          <Check size={14} strokeWidth={3} />
                        ) : isCamp ? (
                          <SlidersHorizontal size={13} strokeWidth={2.5} />
                        ) : isTreasure ? (
                          <Package size={13} strokeWidth={2.4} />
                        ) : isShop ? (
                          <ShoppingCart size={13} strokeWidth={2.4} />
                        ) : isEvent ? (
                          <MessageSquare size={13} strokeWidth={2.4} />
                        ) : (
                          <Swords size={13} strokeWidth={2.4} />
                        )}
                        <span className="max-w-full truncate px-1 text-[9px] font-black leading-none tracking-[0.02em]">
                          {nodeDisplayLabel}
                        </span>
                      </div>
                    </ArkFrame>
                  ) : isCamp ? (
                    /* Desktop Tactical Yellow Diamond FINE-TUNE Node */
                    <div className="relative flex flex-col items-center">
                      <div
                        className="flex h-[44px] w-[44px] items-center justify-center border-[2px] border-[#181A1F]"
                        style={{
                          transform: 'rotate(45deg)',
                          backgroundColor: node.cleared ? '#181A1F' : '#F0BE00',
                          color: node.cleared ? '#F0BE00' : '#181A1F',
                        }}
                      >
                        <span style={{ transform: 'rotate(-45deg)' }}>
                          {node.cleared ? (
                            <Check size={17} strokeWidth={3} />
                          ) : (
                            <SlidersHorizontal size={17} strokeWidth={2.4} />
                          )}
                        </span>
                      </div>
                      <span className="mt-2.5 whitespace-nowrap bg-[#FAF6EC]/90 px-1 font-mono-ui text-[9px] font-black tracking-[0.06em] text-[#181A1F]">
                        {nodeDisplayLabel}
                      </span>
                    </div>
                  ) : isTreasure || isShop || isEvent ? (
                    /* Desktop Chamfered Rect Tile with closed SVG stroke (Supply / Market / Event) */
                    <div className="relative flex flex-col items-center">
                      <ArkFrame
                        chamfer={{ tl: 7, tr: 0, br: 7, bl: 0 }}
                        fill={
                          node.cleared
                            ? '#181A1F'
                            : isTreasure
                              ? '#0D9488'
                              : isShop
                                ? '#5C6D82'
                                : '#7C3AED'
                        }
                        stroke="#181A1F"
                        strokeWidth={2}
                        className="h-[40px] w-[54px]"
                      >
                        <div
                          className="flex h-full w-full items-center justify-center"
                          style={{
                            color: node.cleared ? '#F0BE00' : '#FFFFFF',
                          }}
                        >
                          {node.cleared ? (
                            <Check size={17} strokeWidth={3} />
                          ) : isTreasure ? (
                            <Package size={18} strokeWidth={2.2} />
                          ) : isShop ? (
                            <ShoppingCart size={18} strokeWidth={2.2} />
                          ) : (
                            <span className="font-mono-ui text-[18px] font-black leading-none">?</span>
                          )}
                        </div>
                      </ArkFrame>
                      <span
                        className="mt-1 whitespace-nowrap bg-[#FAF6EC]/90 px-1 font-mono-ui text-[9px] font-black tracking-[0.06em]"
                        style={{ color: isEvent && !node.cleared ? '#6D28D9' : '#181A1F' }}
                      >
                        {nodeDisplayLabel}
                      </span>
                    </div>
                  ) : (
                    /* Desktop 45° Rotated Diamond COMBAT Node */
                    <div className="relative flex flex-col items-center">
                      <div
                        className="flex h-[42px] w-[42px] items-center justify-center border-[2px] border-[#181A1F]"
                        style={{
                          transform: 'rotate(45deg)',
                          backgroundColor: node.cleared ? '#181A1F' : '#FFFDF8',
                          color: node.cleared ? '#F0BE00' : '#181A1F',
                        }}
                      >
                        <span style={{ transform: 'rotate(-45deg)' }}>
                          {node.cleared ? (
                            <Check size={17} strokeWidth={3} />
                          ) : (
                            <Swords size={17} strokeWidth={2.2} />
                          )}
                        </span>
                      </div>
                      <span className="mt-2.5 whitespace-nowrap bg-[#FAF6EC]/90 px-1 font-mono-ui text-[9px] font-black tracking-[0.06em] text-[#181A1F]">
                        {nodeDisplayLabel}
                      </span>
                    </div>
                  )}
                  {nodeAffix && !node.cleared && (
                    <span
                      data-node-stress-affix={nodeAffix.id}
                      className="pointer-events-none mt-0.5 whitespace-nowrap border border-[#181A1F] px-1 py-[1px] font-mono-ui text-[8px] font-black leading-none text-[#FFFFFF]"
                      style={{ backgroundColor: nodeAffix.accent }}
                    >
                      {nodeAffix.nameZh}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {/* Desktop Right Operator Dossier Sidebar (desktop + phone/tablet landscape) */}
        {!isCompact && (
        <aside
          className={`relative z-20 flex shrink-0 flex-col justify-between overflow-hidden border-l-[1.5px] border-[#181A1F] bg-[#FAF6EC] ${
            isShortDesktop ? 'w-[250px]' : 'w-[344px]'
          } p-[clamp(10px,1.8vh,20px)]`}
        >
          <div className="flex min-h-0 flex-1 flex-col gap-[clamp(6px,1.2vh,14px)] overflow-hidden">
            {/* Title */}
            <div className={`flex shrink-0 items-center justify-between border-b-[1.5px] border-[#181A1F] ${isShortDesktop ? 'pb-1' : 'pb-2'}`}>
              <span className={`font-mono-ui font-black tracking-[0.16em] text-[#181A1F] ${isShortDesktop ? 'text-[10.5px]' : 'text-[13px]'}`}>
                OPERATOR DOSSIER
              </span>
              <span
                aria-hidden="true"
                className="h-3 w-3 bg-[#181A1F]"
                style={{ clipPath: 'polygon(100% 0, 100% 100%, 0 100%)' }}
              />
            </div>

            {/* Diagonal Triangle-Masked Character Portrait Frame */}
            <div className="relative h-[clamp(76px,15.5vh,148px)] w-full shrink-0 overflow-hidden border-[1.5px] border-[#181A1F] bg-[#FFFDF8]">
              {/* Teal diagonal triangle backing */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 bg-[#0D9488]"
                style={{ clipPath: 'polygon(0 0, 74% 0, 0 100%)' }}
              />
              {/* Character portrait masked diagonally (uses dedicated portrait sprite when available) */}
              <div
                className="relative z-10 h-full w-[66%] overflow-hidden"
                style={{ clipPath: 'polygon(0 0, 100% 0, 72% 100%, 0 100%)' }}
              >
                <img
                  src={assetUrl(char.sprites?.portrait ?? char.sprite)}
                  alt={char.name}
                  draggable={false}
                  decoding="async"
                  className={
                    char.sprites?.portrait
                      ? 'h-full w-full object-contain object-bottom pt-1 pr-6'
                      : 'h-full w-full object-cover'
                  }
                  style={
                    char.sprites?.portrait
                      ? undefined
                      : {
                          objectPosition: crop.bustOrigin,
                          transform: `scale(${crop.bustScale})`,
                          transformOrigin: crop.bustOrigin,
                        }
                  }
                />
              </div>
              {/* Crisp 1.8px diagonal rule */}
              <svg
                aria-hidden="true"
                viewBox="0 0 100 100"
                preserveAspectRatio="none"
                className="pointer-events-none absolute inset-0 z-20 h-full w-full"
              >
                <line x1="66" y1="0" x2="47.5" y2="100" stroke="#181A1F" strokeWidth="1.2" vectorEffect="non-scaling-stroke" />
              </svg>
              {/* Right operator text */}
              <div className={`absolute right-0 top-0 z-20 flex h-full w-[48%] flex-col items-end justify-center text-right ${isShortDesktop ? 'pr-2.5' : 'pr-3.5 pt-5 justify-start'}`}>
                <span className={`font-mono-ui font-bold tracking-[0.12em] text-[#5B606B] whitespace-nowrap ${isShortDesktop ? 'text-[8px]' : 'text-[9px]'}`}>
                  OPERATOR //
                </span>
                <span className={`font-display font-black leading-none tracking-[0.04em] text-[#181A1F] whitespace-nowrap ${isShortDesktop ? 'mt-0.5 text-[16px]' : 'mt-1 text-[21px]'}`}>
                  {char.watermark}
                </span>
                <span className={`font-mono-ui font-bold text-[#4A4F5A] whitespace-nowrap ${isShortDesktop ? 'mt-1 text-[8.5px]' : 'mt-2 text-[10px]'}`}>
                  [ {char.name} ]
                </span>
              </div>
              <span
                aria-hidden="true"
                className="pointer-events-none absolute bottom-1.5 right-1.5 z-20 h-4 w-4 bg-[#F0BE00]"
                style={{ clipPath: 'polygon(100% 0, 100% 100%, 0 100%)' }}
              />
            </div>

            {/* Flat Chamfered HP Bar with closed SVG stroke */}
            <div>
              <div data-hp-hud="true" className="flex items-center gap-2.5">
                <span className="font-mono-ui text-[12px] font-black tracking-[0.08em] text-[#181A1F]">
                  HP
                </span>
                <ArkFrame
                  chamfer={{ tl: 8, tr: 0, br: 0, bl: 0 }}
                  fill="#E5DFD0"
                  stroke="#181A1F"
                  strokeWidth={1.6}
                  className="h-[22px] flex-1"
                >
                  <div
                    className="relative flex h-full w-full items-center justify-end overflow-hidden pr-2.5"
                    style={{ clipPath: 'polygon(7px 0, 100% 0, 100% 100%, 0 100%, 0 7px)' }}
                  >
                    <div
                      className="absolute inset-y-0 left-0 transition-all duration-300"
                      style={{ width: `${hpPct}%`, backgroundColor: hpColor }}
                    />
                    <span
                      className="relative z-10 font-display text-[12px] font-bold text-[#FFFDF8]"
                      style={{ textShadow: '0 1px 2px rgba(24,26,31,0.55)' }}
                    >
                      {run.hp} / {run.maxHp}
                    </span>
                  </div>
                </ArkFrame>
              </div>

              {/* Hairline Gold / Compute Row */}
              <div className="mt-3 flex items-center justify-between border-y border-[#181A1F]/28 py-2 font-mono-ui text-[11px] font-bold text-[#181A1F]">
                <span data-gold-hud="true" className="flex items-center gap-1.5">
                  <span
                    className="inline-block h-2.5 w-2.5 bg-[#F0BE00]"
                    style={{ clipPath: 'polygon(50% 0, 100% 50%, 50% 100%, 0 50%)' }}
                  />
                  <span>{ui.common.gold.toUpperCase()} :</span>
                  <span className="font-display text-[13px] font-black">{run.gold}</span>
                </span>
                <span className="h-3.5 w-[1px] bg-[#181A1F]/35" />
                <span className="flex items-center gap-1.5">
                  <Cpu size={13} strokeWidth={2.4} />
                  <span>{isEn ? 'CPU' : ui.common.compute} :</span>
                  <span className="font-display text-[13px] font-black">
                    {maxEnergy}/{maxEnergy}
                  </span>
                </span>
              </div>
            </div>

            {/* Plugins Section */}
            <div>
              <div className="mb-2 flex items-center justify-between gap-2">
                <span className="font-mono-ui text-[11px] font-black tracking-[0.12em] text-[#181A1F]">
                  {ui.map.pluginsLabel} [ {run.relics.length} ]
                </span>
                <div className="flex items-center gap-1.5">
                  <ActiveQuestsBadge quests={run.quests ?? []} compact />
                  <button
                    type="button"
                    onClick={() => setShowRelics(true)}
                    className="cursor-pointer font-mono-ui text-[10px] font-bold tracking-[0.08em] text-[#5B606B] hover:text-[#181A1F]"
                  >
                    {ui.map.allPlugins(run.relics.length)}
                  </button>
                </div>
              </div>
              <div data-relics-btn="true" className="flex flex-wrap gap-1.5">
                {run.relics.slice(0, 8).map((rid) => {
                  const badgeSize = isShortDesktop || isTightHeight || run.relics.length > 5 ? 36 : 46;
                  return (
                    <RelicBadge
                      key={rid}
                      relicId={rid}
                      size={badgeSize}
                      exhausted={(run.exhaustedRelics ?? []).includes(rid)}
                      charges={run.relicCharges?.[rid]}
                      onClick={() => setShowRelics(true)}
                    />
                  );
                })}
                {run.relics.length > 8 && (
                  <button
                    type="button"
                    onClick={() => setShowRelics(true)}
                    className={`flex cursor-pointer items-center justify-center border-[1.5px] border-[#181A1F] bg-[#5C6D82] font-display font-black text-[#FFFDF8] ${
                      isShortDesktop || isTightHeight || run.relics.length > 5 ? 'h-[36px] w-[36px] text-[11px]' : 'h-[46px] w-[46px] text-[13px]'
                    }`}
                  >
                    +{run.relics.length - 8}
                  </button>
                )}
              </div>
            </div>

            {/* Adaptive Centered 2-Column Geometric Route Legend (fluid height, zero scrollbar) */}
            <div className="flex min-h-0 flex-1 flex-col justify-center border-t-[1.5px] border-[#181A1F]/22 pt-2">
              <div className="mb-1.5 flex shrink-0 items-center justify-center gap-2">
                <span className="h-[1px] flex-1 bg-[#181A1F]/22" />
                <span className="font-mono-ui text-[clamp(9.5px,1.2vh,11px)] font-black tracking-[0.16em] text-[#181A1F]">
                  ROUTE LEGEND
                </span>
                <span className="h-[1px] flex-1 bg-[#181A1F]/22" />
              </div>
              <div className="grid min-h-0 max-h-[208px] flex-1 grid-cols-2 grid-rows-4 gap-[clamp(4px,0.85vh,10px)] text-[clamp(10px,1.35vh,12.5px)] font-bold text-[#181A1F]">
                {LEGEND_ITEMS.map((item) => (
                  <span
                    key={item.type}
                    className="flex min-h-0 items-center justify-center gap-2 border border-[#181A1F]/16 bg-[#FFFDF8]/85 px-2"
                  >
                    <MiniLegendShape type={item.type} scale={legendScale} />
                    <span className="truncate">{ui.mapLegend[item.type]}</span>
                  </span>
                ))}
              </div>
            </div>
          </div>

          {/* Bottom Matte-Obsidian Chamfered Deck CTA */}
          <div className="mt-3 shrink-0 space-y-2 pt-1">
            {onRerollMap &&
              !previewMode &&
              run.relics.includes('cp_map_mcts') &&
              !run.exhaustedRelics.includes('cp_map_mcts') &&
              (run.relicCharges?.cp_map_mcts ?? 0) > 0 && (
                <button
                  type="button"
                  onClick={onRerollMap}
                  data-map-reroll="true"
                  className="touch-safe-button w-full cursor-pointer border-[1.6px] border-[#181A1F] bg-[#F0BE00] py-2 font-display text-[12px] font-black tracking-[0.08em] text-[#181A1F] transition-transform duration-150 hover:-translate-y-0.5"
                >
                  {isEn
                    ? `Reroll Map (${run.relicCharges?.cp_map_mcts ?? 0})`
                    : `重算星图 (${run.relicCharges?.cp_map_mcts ?? 0})`}
                </button>
              )}
            <button
              type="button"
              onClick={onOpenDeck}
              data-map-open-deck="true"
              data-deck-btn="true"
              className="w-full cursor-pointer transition-transform duration-150 hover:-translate-y-0.5"
            >
              <ArkFrame
                chamfer={{ tl: 10, tr: 4, br: 16, bl: 4 }}
                fill="#181A1F"
                stroke="#181A1F"
                strokeWidth={1.6}
                cornerAccent="yellow-br"
                className={`w-full ${isShortDesktop ? 'h-[40px]' : 'h-[52px]'}`}
              >
                <span className={`font-display font-black tracking-[0.12em] text-[#FFFDF8] ${isShortDesktop ? 'text-[14px]' : 'text-[17px]'}`}>
                  {ui.map.inspectDeck(run.deck.length)}
                </span>
              </ArkFrame>
            </button>

            {previewMode && onClosePreview && (
              <OrnatePlaqueButton
                variant="secondary"
                onClick={onClosePreview}
                className="w-full"
              >
                {ui.common.returnToBattle}
              </OrnatePlaqueButton>
            )}
          </div>
        </aside>
        )}
      </div>

      {/* Fixed Mobile Bottom Operator Dock (portrait only) */}
      {isCompact && (
      <div
        data-map-mobile-dock="true"
        style={{
          paddingBottom: 'env(safe-area-inset-bottom, 0px)',
          paddingLeft: 'max(0.5rem, env(safe-area-inset-left, 0px))',
          paddingRight: 'max(0.5rem, env(safe-area-inset-right, 0px))',
        }}
        className="relative z-30 flex h-[calc(58px+env(safe-area-inset-bottom,0px))] shrink-0 items-center justify-between gap-2 border-t-[1.5px] border-[#181A1F] bg-[#FAF6EC]"
      >
        <div className="flex min-w-0 flex-1 items-center gap-2">
          <div className="relative h-10 w-10 shrink-0 overflow-hidden border-[1.5px] border-[#181A1F] bg-[#0D9488]">
            <img
              src={assetUrl(char.sprites?.portrait ?? char.sprite)}
              alt={char.name}
              draggable={false}
              decoding="async"
              className={
                char.sprites?.portrait
                  ? 'h-full w-full object-cover object-top'
                  : 'h-full w-full object-cover'
              }
              style={
                char.sprites?.portrait
                  ? undefined
                  : {
                      objectPosition: crop.chipOrigin,
                      transform: `scale(${crop.chipScale})`,
                      transformOrigin: crop.chipOrigin,
                    }
              }
            />
          </div>
          <div className="min-w-0 flex-1">
            <div className="truncate font-mono-ui text-[9px] font-bold tracking-[0.08em] text-[#4A4F5A]">
              OP // {char.watermark}
            </div>
            <div className="mt-1 flex h-[14px] w-full max-w-[132px] items-center justify-end overflow-hidden border-[1.2px] border-[#181A1F] bg-[#E5DFD0] pr-1.5 relative">
              <div
                className="absolute inset-y-0 left-0"
                style={{ width: `${hpPct}%`, backgroundColor: '#E04832' }}
              />
              <span
                className="relative z-10 font-display text-[9.5px] font-bold leading-none text-[#FFFDF8]"
                style={{ textShadow: '0 1px 1px rgba(24,26,31,0.55)' }}
              >
                {run.hp}/{run.maxHp}
              </span>
            </div>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-1.5">
          {onRerollMap &&
            !previewMode &&
            run.relics.includes('cp_map_mcts') &&
            !run.exhaustedRelics.includes('cp_map_mcts') &&
            (run.relicCharges?.cp_map_mcts ?? 0) > 0 && (
              <button
                type="button"
                onClick={onRerollMap}
                data-map-reroll="true"
                className="touch-safe-button flex h-9 cursor-pointer items-center border-[1.5px] border-[#181A1F] bg-[#F0BE00] px-2 text-[10px] font-black text-[#181A1F]"
              >
                {isEn
                  ? `Reroll (${run.relicCharges?.cp_map_mcts ?? 0})`
                  : `重算(${run.relicCharges?.cp_map_mcts ?? 0})`}
              </button>
            )}
          <button
            type="button"
            data-relics-btn="true"
            onClick={() => setShowRelics(true)}
            aria-label={ui.common.plugins}
            className="touch-safe-button flex h-9 cursor-pointer items-center gap-1.5 border-[1.5px] border-[#181A1F] bg-[#181A1F] px-2.5 text-[10.5px] font-black tracking-[0.04em] text-[#FFFDF8]"
            style={{
              clipPath: 'polygon(6px 0, 100% 0, 100% calc(100% - 6px), calc(100% - 6px) 100%, 0 100%, 0 6px)',
            }}
          >
            <span
              className="inline-block h-2 w-2 bg-[#F0BE00]"
              style={{ clipPath: 'polygon(0 0, 100% 50%, 0 100%)' }}
            />
            <span>{ui.common.plugins}</span>
            <span className="font-display text-[#F0BE00]">{run.relics.length}</span>
          </button>

          <button
            type="button"
            onClick={onOpenDeck}
            data-map-open-deck="true"
            data-deck-btn="true"
            className="touch-safe-button flex h-9 cursor-pointer items-center gap-1.5 border-[1.5px] border-[#181A1F] bg-[#181A1F] px-2.5 text-[10.5px] font-black tracking-[0.04em] text-[#FFFDF8]"
            style={{
              clipPath: 'polygon(6px 0, 100% 0, 100% calc(100% - 6px), calc(100% - 6px) 100%, 0 100%, 0 6px)',
            }}
          >
            <span
              className="inline-block h-2 w-2 bg-[#F0BE00]"
              style={{ clipPath: 'polygon(0 0, 100% 50%, 0 100%)' }}
            />
            <span className="whitespace-nowrap">
              {ui.common.deck} ({run.deck.length})
            </span>
          </button>
        </div>
      </div>
      )}

      {showRelics && (
        <RelicsModal
          relicIds={run.relics}
          exhaustedRelics={run.exhaustedRelics}
          relicCharges={run.relicCharges}
          onClose={() => setShowRelics(false)}
        />
      )}
    </div>
  );
}
