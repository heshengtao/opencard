import { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowLeft, BookOpen, Check, Cpu, Heart, Settings } from 'lucide-react';
import { getActDef, TOTAL_ACTS } from '../engine/data/acts';
import { getSelectableNodeIds, TOTAL_FLOORS } from '../engine/map';
import type { MapNode, MapNodeType, RunState } from '../engine/types';
import { useI18n } from '../i18n';
import { ArkFrame, PORTRAIT_CROP } from './ArkShapes';
import { MapNodeIcon } from './EditorialDecor';
import { BlessingBadge, OrnatePlaqueButton, RelicBadge } from './GameArtUI';
import { RelicsModal } from './RelicsModal';
import { useViewportSize } from '../ui/useViewportSize';

const LEGEND_TYPES: { type: MapNodeType; color: string }[] = [
  { type: 'checkpoint', color: '#D97706' },
  { type: 'battle', color: '#181A1F' },
  { type: 'elite', color: '#E04832' },
  { type: 'event', color: '#5B606B' },
  { type: 'shop', color: '#181A1F' },
  { type: 'camp', color: '#D97706' },
  { type: 'treasure', color: '#0D9488' },
  { type: 'boss', color: '#E04832' },
];

function EventHexIcon({ size = 18 }: { size?: number }) {
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} fill="none">
      <polygon points="12,2 21,7 21,17 12,22 3,17 3,7" fill="#5D6470" />
      <text
        x="12"
        y="16"
        textAnchor="middle"
        fill="#FFFFFF"
        fontSize="13"
        fontWeight="800"
        fontFamily="sans-serif"
      >
        ?
      </text>
    </svg>
  );
}

function EliteTriIcon({ size = 19 }: { size?: number }) {
  return (
    <svg viewBox="0 0 28 24" width={size} height={size * (17 / 19)} fill="#FFFFFF">
      <polygon points="14,2 19,11 9,11" />
      <polygon points="8,13 13,22 3,22" />
      <polygon points="20,13 25,22 15,22" />
    </svg>
  );
}

function YellowDeckStackIcon() {
  return (
    <svg viewBox="0 0 28 28" width={24} height={24} fill="none">
      <rect
        x="4"
        y="6"
        width="13"
        height="17"
        rx="1.5"
        transform="rotate(-8 4 6)"
        stroke="#F0BE00"
        strokeWidth="2"
        fill="none"
      />
      <rect
        x="10"
        y="5"
        width="13"
        height="17"
        rx="1.5"
        transform="rotate(6 16 14)"
        fill="#1D2026"
        stroke="#F0BE00"
        strokeWidth="2"
      />
    </svg>
  );
}

function DarkCrystalIcon() {
  return (
    <svg viewBox="0 0 20 20" width={16} height={16} fill="none">
      <polygon points="10,2 17,8 14,18 6,18 3,8" fill="#181A1F" />
      <path d="M10 2v16M3 8l7 2 7-2" stroke="#FFFDF8" strokeWidth="1.2" strokeOpacity="0.8" />
    </svg>
  );
}

export function MapScreen({
  run,
  onEnterNode,
  onOpenDeck,
  onGoHome,
  onOpenSettings,
  previewMode = false,
  onClosePreview,
}: {
  run: RunState;
  onEnterNode: (nodeId: string) => void;
  onOpenDeck: () => void;
  onGoHome: () => void;
  onOpenSettings?: () => void;
  previewMode?: boolean;
  onClosePreview?: () => void;
}) {
  const { ui, tCharacter, tMapNodeLabel } = useI18n();
  const [showRelics, setShowRelics] = useState(false);
  const scrollContainerRef = useRef<HTMLDivElement | null>(null);
  const { isCompact } = useViewportSize();
  const char = tCharacter(run.characterId);
  const crop = PORTRAIT_CROP[char.id];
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
    (run.relics.includes('overclock_bus') ? 1 : 0) +
    (run.relics.includes('truncated_sampler') ? 1 : 0);
  const hpPct = Math.max(0, Math.min(100, (run.hp / Math.max(1, run.maxHp)) * 100));
  const totalFloors = useMemo(
    () => Math.max(TOTAL_FLOORS, ...run.map.map((n) => n.floor)),
    [run.map]
  );

  // Smoothly auto-scroll vertical 00..15 floor canvas to center on the player's current / next floor!
  const hasOriginFloor = useMemo(() => run.map.some((n) => n.floor === 0), [run.map]);
  const canvasHeight = (totalFloors + (hasOriginFloor ? 1 : 0)) * 102;
  const mobileCanvasHeight = (totalFloors + (hasOriginFloor ? 1 : 0)) * 88;
  useEffect(() => {
    const el = scrollContainerRef.current;
    if (!el) return;
    const focusFloor =
      run.currentNodeId === null && hasOriginFloor
        ? 0
        : Math.min(totalFloors, Math.max(1, run.floor + 1));
    if (isCompact) {
      const floorNodes = run.map.filter((n) => n.floor === focusFloor);
      const focusNode = floorNodes.find((n) => selectable.has(n.id)) ?? floorNodes[0];
      if (!focusNode) return;
      const nodeEl = el.querySelector<HTMLElement>(
        `[data-map-node="${CSS.escape(focusNode.id)}"]`
      );
      if (!nodeEl) return;
      const scrollerRect = el.getBoundingClientRect();
      const nodeRect = nodeEl.getBoundingClientRect();
      const nodeCenterInContent =
        el.scrollTop + (nodeRect.top - scrollerRect.top) + nodeRect.height / 2;
      const targetPx = nodeCenterInContent - el.clientHeight * 0.65;
      el.scrollTo({ top: Math.max(0, targetPx), behavior: 'auto' });
      return;
    }
    const focusNodes = run.map.filter((n) => n.floor === focusFloor);
    const avgY =
      focusNodes.length > 0
        ? focusNodes.reduce((sum, n) => sum + n.y, 0) / focusNodes.length
        : 95;
    const targetPx = (avgY / 100) * canvasHeight - el.clientHeight * 0.62;
    el.scrollTo({ top: Math.max(0, targetPx), behavior: 'smooth' });
  }, [run.currentNodeId, run.floor, run.map, totalFloors, canvasHeight, hasOriginFloor, isCompact, selectable]);

  // Clean non-crossing transit edges + diamond junction markers
  const { edges, junctions } = useMemo(() => {
    const edgeList: { key: string; d: string; isHighlighted: boolean; isReachable: boolean }[] = [];
    const juncMap = new Map<string, { x: number; y: number; active: boolean }>();

    for (const node of run.map) {
      for (const nid of node.nextIds) {
        const target = nodeMap.get(nid);
        if (!target) continue;
        const isNext = !previewMode && run.currentNodeId === node.id && selectable.has(nid);
        const isPast = node.cleared && target.cleared;
        const isHighlighted = isNext || isPast;

        const x1 = node.x * 10;
        const y1 = node.y * 10;
        const x2 = target.x * 10;
        const y2 = target.y * 10;

        let d = `M ${x1} ${y1} L ${x2} ${y2}`;
        if (Math.abs(x1 - x2) > 35) {
          const midY = (y1 + y2) / 2;
          const jx = (x1 + x2) / 2;
          d = `M ${x1} ${y1} L ${jx} ${midY} L ${x2} ${y2}`;
          const key = `${Math.round(jx)}_${Math.round(midY)}`;
          const prev = juncMap.get(key);
          juncMap.set(key, { x: jx, y: midY, active: Boolean(prev?.active || isHighlighted) });
        }
        edgeList.push({
          key: `${node.id}-${nid}`,
          d,
          isHighlighted,
          isReachable: isNext,
        });
      }
    }
    return { edges: edgeList, junctions: Array.from(juncMap.values()) };
  }, [run.map, run.currentNodeId, nodeMap, previewMode, selectable]);

  return (
    <div data-screen="map" className="ark-surface relative flex h-full min-h-0 w-full flex-1 flex-col overflow-hidden">
      {/* Touch-friendly compact header for phones and tablets below the desktop breakpoint */}
      <header
        data-map-header="true"
        style={{
          paddingTop: 'env(safe-area-inset-top, 0px)',
          paddingLeft: 'max(0.5rem, env(safe-area-inset-left, 0px))',
          paddingRight: 'max(0.5rem, env(safe-area-inset-right, 0px))',
        }}
        className="relative z-30 flex h-[calc(48px+env(safe-area-inset-top,0px))] shrink-0 items-center justify-between gap-2 border-b border-[#181A1F]/16 bg-[#FAF6EC]/95 backdrop-blur-xs lg:hidden"
      >
        <button
          onClick={previewMode && onClosePreview ? onClosePreview : onGoHome}
          className="shrink-0 cursor-pointer"
        >
          <ArkFrame
            chamfer={{ tl: 8, tr: 8, br: 8, bl: 8 }}
            fill="#DFDDD4"
            stroke="rgba(24,26,31,0.28)"
            strokeWidth={1.2}
            className="h-9"
          >
            <span className="flex items-center gap-1.5 whitespace-nowrap px-2.5 text-[11px] font-black tracking-[0.06em] text-[#181A1F]">
              <ArrowLeft size={13} strokeWidth={2.5} />
              <span>{previewMode ? ui.common.returnToBattle : ui.common.back}</span>
            </span>
          </ArkFrame>
        </button>

        <div className="flex min-w-0 flex-1 items-center gap-1.5">
          <span
            className="shrink-0 whitespace-nowrap px-1.5 py-0.5 font-mono-ui text-[8.5px] font-black tracking-[0.08em] text-[#FFFFFF]"
            style={{ backgroundColor: getActDef(run.act ?? 1).accentColor }}
          >
            {getActDef(run.act ?? 1).shortLabel}/{TOTAL_ACTS}
          </span>
          <h1 className="truncate text-[15px] font-black tracking-[0.04em] text-[#181A1F]">
            {getActDef(run.act ?? 1).name}
          </h1>
        </div>

        {onOpenSettings && (
          <button
            onClick={onOpenSettings}
            title={ui.common.settings}
            aria-label={ui.common.settings}
            className="flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center text-[#181A1F]"
          >
            <Settings size={19} strokeWidth={2.4} />
          </button>
        )}
      </header>

      {/* Top light Arknights header bar */}
      <header data-map-header="true" className="relative z-30 hidden h-[58px] shrink-0 items-center justify-between border-b-[1.5px] border-[#181A1F]/18 bg-[#FAF6EC]/94 px-5 backdrop-blur-xs lg:flex lg:px-8">
        <div className="flex items-center gap-4">
          <button
            onClick={previewMode && onClosePreview ? onClosePreview : onGoHome}
            className="cursor-pointer transition-transform hover:-translate-x-0.5"
          >
            <ArkFrame
              chamfer={{ tl: 8, tr: 8, br: 8, bl: 8 }}
              fill="#DFDDD4"
              stroke="rgba(24,26,31,0.28)"
              strokeWidth={1.2}
              className="h-[36px] xl:h-[34px]"
            >
              <span className="flex items-center gap-1.5 whitespace-nowrap px-4 text-xs font-black tracking-[0.08em] text-[#181A1F]">
                <ArrowLeft size={14} strokeWidth={2.5} />
                <span>{previewMode ? ui.common.returnToBattle : ui.common.back}</span>
              </span>
            </ArkFrame>
          </button>

          <span className="h-5 w-[1px] bg-[#181A1F]/22" />

          <div className="flex shrink-0 items-center gap-2.5">
            <span
              className="shrink-0 whitespace-nowrap px-2 py-0.5 font-mono-ui text-[10px] font-black tracking-[0.14em] text-[#FFFFFF]"
              style={{ backgroundColor: getActDef(run.act ?? 1).accentColor }}
            >
              {getActDef(run.act ?? 1).shortLabel}/{TOTAL_ACTS}
            </span>
            <h1 className="whitespace-nowrap text-[17px] font-black tracking-[0.06em] text-[#181A1F] md:text-[20px]">
              {getActDef(run.act ?? 1).name}
            </h1>
            <span className="hidden whitespace-nowrap font-mono-ui text-[11px] font-semibold tracking-[0.12em] text-[#5B606B] xl:inline">
              {ui.map.seedPrefix}{(run.seed >>> 0).toString(16).slice(0, 6).toUpperCase()}
            </span>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-3">
          <div className="hidden items-center gap-2 sm:flex">
            <span className="flex items-center gap-1.5 whitespace-nowrap font-mono-ui text-[11.5px] font-bold tracking-[0.08em] text-[#181A1F]">
              <span className="inline-block h-3.5 w-[2.5px] bg-[#F0BE00]" />
              ROUND <span className="font-black">{String(run.floor).padStart(2, '0')}</span> /{' '}
              {String(totalFloors).padStart(2, '0')}
            </span>
            <div className="flex items-center gap-0.5">
              {Array.from({ length: totalFloors }).map((_, i) => (
                <span
                  key={i}
                  className="h-[11px] w-[11px]"
                  style={{
                    transform: 'skewX(-18deg)',
                    backgroundColor: i < Math.max(1, run.floor) ? '#F0BE00' : '#D4D0C5',
                  }}
                />
              ))}
            </div>
          </div>

          <span className="hidden h-5 w-[1px] bg-[#181A1F]/22 sm:inline-block" />

          {onOpenSettings && (
            <button
              onClick={onOpenSettings}
              title={ui.common.settings}
              className="flex h-9 w-9 cursor-pointer items-center justify-center text-[#181A1F] transition-transform hover:rotate-45"
            >
              <Settings size={21} strokeWidth={2.4} />
            </button>
          )}
        </div>
      </header>

      {/* Main split: Left Scrollable 15-Floor Topology | Right Operator Dossier */}
      <div className="relative flex min-h-0 flex-1 flex-col overflow-hidden lg:flex-row">
        {/* Left Scrollable Topology Viewport */}
        <div
          ref={scrollContainerRef}
          data-scroll-region="map"
          className={[
            'relative min-h-0 flex-1',
            isCompact
              ? 'overflow-y-auto overflow-x-hidden overscroll-contain touch-pan-y px-2 py-3'
              : 'lg:overflow-auto px-8 py-6',
          ].join(' ')}
        >
          <img
            src="/assets/decor/tower_blueprint_v3.webp"
            alt=""
            draggable={false}
            className="pointer-events-none fixed bottom-0 right-[370px] z-0 hidden h-[84vh] w-auto select-none object-contain opacity-20 mix-blend-multiply lg:block"
          />

          {/* Shared scroll guide bar (compact round counter on phones, full guide on desktop) */}
          <div
            className={[
              'mx-auto flex w-full items-center justify-between border-b border-[#181A1F]/14',
              isCompact ? 'mb-2.5 gap-2 pb-2' : 'mb-3 max-w-[960px] pb-2',
            ].join(' ')}
          >
            {isCompact ? (
              <>
                <span className="flex items-center gap-2 font-mono-ui text-[10px] font-black tracking-[0.1em] text-[#181A1F]">
                  <span className="inline-block h-3.5 w-[4px] bg-[#F0BE00]" style={{ transform: 'skewX(-22deg)' }} />
                  {ui.common.round} {String(run.floor).padStart(2, '0')} / {String(totalFloors).padStart(2, '0')}
                </span>
                <span className="flex items-center gap-0.5">
                  {Array.from({ length: totalFloors }).map((_, i) => (
                    <span
                      key={i}
                      className="h-2 w-1.5"
                      style={{
                        transform: 'skewX(-18deg)',
                        backgroundColor: i < Math.max(1, run.floor) ? '#F0BE00' : '#D4D0C5',
                      }}
                    />
                  ))}
                </span>
              </>
            ) : (
              <div className="inline-flex items-center gap-2">
                <span className="inline-block h-3.5 w-[4px] bg-[#F0BE00]" style={{ transform: 'skewX(-22deg)' }} />
                <span className="font-mono-ui text-[10.5px] font-bold tracking-[0.12em] text-[#181A1F]">
                  {ui.map.scrollGuide(totalFloors)}
                </span>
              </div>
            )}
          </div>

          {/* Unified Metro-Topology Canvas: identical JSX & topology structure on mobile and desktop */}
          <div
            data-map-topology="true"
            className={
              isCompact
                ? 'relative z-20 w-full'
                : 'relative z-20 mx-auto w-full max-w-[960px]'
            }
            style={{ height: `${isCompact ? mobileCanvasHeight : canvasHeight}px` }}
          >
            {/* Inner node-graph area uses full topology width (left ROUND label column removed) */}
            <div className="relative h-full w-full">
              <svg
                viewBox="0 0 1000 1000"
                preserveAspectRatio="none"
                className="pointer-events-none absolute inset-0 h-full w-full"
              >
                {edges.map((e) => (
                  <path
                    key={e.key}
                    d={e.d}
                    fill="none"
                    stroke={e.isHighlighted ? '#F0BE00' : '#7E8490'}
                    strokeWidth={e.isHighlighted ? 5 : 2.3}
                    strokeOpacity={e.isHighlighted ? 1 : 0.72}
                    vectorEffect="non-scaling-stroke"
                    strokeLinejoin="miter"
                  />
                ))}
              </svg>

              {/* Crisp diamond junctions */}
              {junctions.map((j, idx) => (
                <span
                  key={idx}
                  className="pointer-events-none absolute z-10 h-2.5 w-2.5 border-[1.8px]"
                  style={{
                    left: `${j.x / 10}%`,
                    top: `${j.y / 10}%`,
                    transform: 'translate(-50%, -50%) rotate(45deg)',
                    borderColor: j.active ? '#181A1F' : '#6B7280',
                    backgroundColor: j.active ? '#F0BE00' : '#FFFDF8',
                  }}
                />
              ))}

              {/* True Pointed Hexagon Map Nodes */}
              {run.map.map((node) => {
                const isSelectable = selectable.has(node.id);
                const isCurrent = run.currentNodeId === node.id;
                const isCheckpoint = node.type === 'checkpoint';
                const isBoss = node.type === 'boss';
                const isElite = node.type === 'elite';
                const isCamp = node.type === 'camp';
                const isShop = node.type === 'shop';
                const isEvent = node.type === 'event';
                const isTreasure = node.type === 'treasure';

                let hexFill = '#FFFFFF';
                let hexStroke = '#181A1F';
                let textColor = '#181A1F';
                let leftSplitFill: string | undefined;
                let shadow = 'drop-shadow(0 3px 8px rgba(24,26,31,0.1))';

                if (node.cleared) {
                  hexFill = '#1D2026';
                  hexStroke = isCheckpoint ? '#F0BE00' : '#1D2026';
                  textColor = '#FFFFFF';
                } else if (isCheckpoint) {
                  hexFill = '#1D2026';
                  hexStroke = '#F0BE00';
                  textColor = '#FFFDF8';
                  shadow = 'drop-shadow(0 8px 20px rgba(234,179,8,0.42))';
                } else if (isBoss) {
                  hexFill = '#1D2026';
                  hexStroke = '#E04832';
                  textColor = '#FFFFFF';
                  shadow = 'drop-shadow(0 8px 18px rgba(24,26,31,0.26))';
                } else if (isElite) {
                  hexFill = '#FFFFFF';
                  hexStroke = '#E04832';
                  textColor = '#181A1F';
                  leftSplitFill = '#E04832';
                  shadow = 'drop-shadow(0 4px 12px rgba(224,72,50,0.22))';
                } else if (isShop) {
                  hexFill = '#FFF099';
                  hexStroke = '#D49B00';
                  textColor = '#181A1F';
                  shadow = 'drop-shadow(0 4px 12px rgba(240,190,0,0.3))';
                } else if (isTreasure) {
                  hexFill = '#E8FBF5';
                  hexStroke = '#0D9488';
                  textColor = '#0F766E';
                  shadow = 'drop-shadow(0 4px 12px rgba(13,148,136,0.28))';
                } else if (isCamp) {
                  hexFill = '#F6D258';
                  hexStroke = '#B8860B';
                  textColor = '#181A1F';
                } else if (isEvent) {
                  hexFill = '#F8F6F0';
                  hexStroke = '#6E7480';
                  textColor = '#181A1F';
                }

                const floorStr = String(node.floor).padStart(2, '0');
                const nodeDisplayLabel = tMapNodeLabel(node.type, node.bossId);

                return (
                  <button
                    key={node.id}
                    type="button"
                    data-map-node={node.id}
                    onClick={() => isSelectable && onEnterNode(node.id)}
                    disabled={!isSelectable}
                    aria-current={isCurrent ? 'step' : undefined}
                    style={{
                      left: `${node.x}%`,
                      top: `${node.y}%`,
                      transform: 'translate(-50%, -50%)',
                    }}
                    className={[
                      'group touch-safe-button absolute flex items-center justify-center transition-transform duration-150',
                      isSelectable ? 'z-30 cursor-pointer hover:scale-106' : 'z-20 cursor-default',
                    ].join(' ')}
                  >
                    {isSelectable && (
                      <span className={`pointer-events-none absolute ${isCompact ? '-inset-1' : '-inset-2'}`}>
                        <span
                          className={`absolute left-0 top-0 border-l-[#E04832] border-t-[#E04832] ${
                            isCompact ? 'h-2 w-2 border-l-2 border-t-2' : 'h-3 w-3 border-l-[3px] border-t-[3px]'
                          }`}
                        />
                        <span
                          className={`absolute right-0 top-0 border-r-[#E04832] border-t-[#E04832] ${
                            isCompact ? 'h-2 w-2 border-r-2 border-t-2' : 'h-3 w-3 border-r-[3px] border-t-[3px]'
                          }`}
                        />
                        <span
                          className={`absolute bottom-0 left-0 border-b-[#E04832] border-l-[#E04832] ${
                            isCompact ? 'h-2 w-2 border-b-2 border-l-2' : 'h-3 w-3 border-b-[3px] border-l-[3px]'
                          }`}
                        />
                        <span
                          className={`absolute bottom-0 right-0 border-b-[#E04832] border-r-[#E04832] ${
                            isCompact ? 'h-2 w-2 border-b-2 border-r-2' : 'h-3 w-3 border-b-[3px] border-r-[3px]'
                          }`}
                        />
                      </span>
                    )}

                    {isCurrent && !isSelectable && (
                      <span
                        className={`pointer-events-none absolute border-2 border-[#F0BE00] ${
                          isCompact ? '-inset-1' : '-inset-1.5'
                        }`}
                      />
                    )}

                    {isCheckpoint ? (
                      <ArkFrame
                        shape="hex"
                        hexTip={18}
                        fill={hexFill}
                        stroke={hexStroke}
                        strokeWidth={2.5}
                        shadow={shadow}
                        className={isCompact ? 'h-[40px] min-w-[168px]' : 'h-[46px] min-w-[238px]'}
                      >
                        <div
                          className={
                            isCompact
                              ? 'flex items-center justify-center gap-1.5 px-3'
                              : 'flex items-center justify-center gap-2.5 px-6'
                          }
                        >
                          {node.cleared ? (
                            <Check size={isCompact ? 13 : 16} strokeWidth={3.2} color="#F0BE00" />
                          ) : (
                            <MapNodeIcon type="checkpoint" size={isCompact ? 14 : 18} color="#F0BE00" />
                          )}
                          <span className={`${isCompact ? 'h-3' : 'h-4'} w-[1px] bg-[#F0BE00]/45`} />
                          <span
                            className={`whitespace-nowrap font-black text-[#FFFDF8] ${
                              isCompact
                                ? 'text-[11px] tracking-[0.04em]'
                                : 'text-[14px] tracking-[0.08em]'
                            }`}
                          >
                            00 · {nodeDisplayLabel}
                          </span>
                          {!node.cleared && (
                            <span
                              className={`bg-[#F0BE00] py-[1px] font-mono-ui font-black text-[#181A1F] ${
                                isCompact ? 'px-1 text-[7.5px]' : 'px-1.5 text-[9px]'
                              }`}
                            >
                              ORIGIN
                            </span>
                          )}
                        </div>
                      </ArkFrame>
                    ) : isBoss ? (
                      <ArkFrame
                        shape="hex"
                        hexTip={22}
                        fill={hexFill}
                        stroke={hexStroke}
                        strokeWidth={2.6}
                        cornerAccent="hazard-boss"
                        shadow={shadow}
                        className={isCompact ? 'h-[46px] min-w-[196px]' : 'h-[56px] min-w-[310px]'}
                      >
                        <div
                          className={
                            isCompact ? 'flex items-center gap-2 px-4' : 'flex items-center gap-3 px-7'
                          }
                        >
                          <MapNodeIcon type="boss" size={isCompact ? 17 : 22} color="#E04832" />
                          <span className={`${isCompact ? 'h-4' : 'h-5'} w-[1px] bg-[#FFFDF8]/35`} />
                          <span
                            className={`whitespace-nowrap font-black text-[#FFFFFF] ${
                              isCompact
                                ? 'text-[12px] tracking-[0.04em]'
                                : 'text-[15px] tracking-[0.08em]'
                            }`}
                          >
                            {ui.map.bossPrefix(floorStr, nodeDisplayLabel)}
                          </span>
                        </div>
                      </ArkFrame>
                    ) : isElite && !node.cleared ? (
                      <ArkFrame
                        shape="hex"
                        hexTip={12}
                        fill={hexFill}
                        stroke={hexStroke}
                        strokeWidth={2}
                        leftSplitFill={leftSplitFill}
                        leftSplitRatio={0.4}
                        shadow={shadow}
                        className={isCompact ? 'h-[34px] min-w-[62px]' : 'h-[36px] min-w-[104px]'}
                      >
                        <div className="flex w-full items-center">
                          <span
                            className={`flex w-[38%] items-center justify-center ${
                              isCompact ? 'pl-0.5' : 'pl-1'
                            }`}
                          >
                            <EliteTriIcon size={isCompact ? 11 : 19} />
                          </span>
                          <span
                            className={`flex flex-1 items-center justify-center whitespace-nowrap font-black tracking-[0.04em] text-[#181A1F] ${
                              isCompact ? 'pr-1 text-[10px]' : 'pr-2.5 text-[11.5px]'
                            }`}
                          >
                            {nodeDisplayLabel}
                          </span>
                        </div>
                      </ArkFrame>
                    ) : (
                      <ArkFrame
                        shape="hex"
                        hexTip={12}
                        fill={hexFill}
                        stroke={hexStroke}
                        strokeWidth={1.8}
                        shadow={shadow}
                        className={isCompact ? 'h-[34px] min-w-[60px]' : 'h-[36px] min-w-[94px]'}
                      >
                        <div
                          className={`flex items-center justify-center ${
                            isCompact ? 'gap-1 px-1.5' : 'gap-1.5 px-3.5'
                          }`}
                          style={{ color: textColor }}
                        >
                          {node.cleared ? (
                            <Check size={isCompact ? 11 : 14} strokeWidth={3.2} color="#FFFFFF" />
                          ) : isEvent ? (
                            <EventHexIcon size={isCompact ? 12 : 18} />
                          ) : (
                            <MapNodeIcon
                              type={node.type}
                              size={isCompact ? 12 : 14}
                              color={isTreasure ? '#0F766E' : '#181A1F'}
                            />
                          )}
                          <span
                            className={`whitespace-nowrap font-black tracking-[0.04em] ${
                              isCompact ? 'text-[10px]' : 'text-[12px]'
                            }`}
                          >
                            {nodeDisplayLabel}
                          </span>
                        </div>
                      </ArkFrame>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Right Architectural Operator Dossier Panel */}
        <aside className="relative z-20 hidden w-full shrink-0 flex-col justify-between border-t-[1.5px] border-[#181A1F]/18 bg-[#FFFDF8]/96 p-4 shadow-[-8px_0_24px_rgba(24,26,31,0.05)] lg:flex lg:min-h-0 lg:w-[356px] lg:overflow-hidden lg:border-l-[1.5px] lg:border-t-0 lg:p-6">
          <div className="flex min-h-0 flex-1 flex-col gap-5 pr-1 lg:overflow-y-auto">
            <div className="relative pt-2">
              <span
                className="pointer-events-none absolute left-0 top-0 z-20 h-3.5 w-3.5 bg-[#F0BE00]"
                style={{ clipPath: 'polygon(0 0, 100% 0, 0 100%)' }}
              />
              <ArkFrame
                chamfer={{ tl: 14, tr: 14, br: 14, bl: 14 }}
                fill="#F7F4EC"
                stroke="rgba(24,26,31,0.42)"
                strokeWidth={1.3}
                className="h-[172px] w-full"
              >
                <div className="relative flex h-full w-full overflow-hidden">
                  <div className="pointer-events-none absolute -left-4 top-2 h-44 w-44 rounded-full bg-[#ECE6D6]/70" />
                  <span
                    className="pointer-events-none absolute bottom-0 right-0 h-16 w-20 bg-[#F0BE00]"
                    style={{ clipPath: 'polygon(100% 0, 100% 100%, 0 100%)' }}
                  />
                  <div className="relative z-10 h-full w-[62%] overflow-hidden">
                    <img
                      src={char.sprite}
                      alt={char.name}
                      draggable={false}
                      className="h-full w-full object-cover"
                      style={{
                        objectPosition: crop.bustOrigin,
                        transform: `scale(${crop.bustScale})`,
                        transformOrigin: crop.bustOrigin,
                      }}
                    />
                  </div>
                  <div className="relative z-10 flex flex-1 flex-col items-end justify-start pr-4 pt-5 text-right">
                    <div className="font-mono-ui text-[9.5px] font-bold tracking-[0.14em] text-[#D8A300]">
                      // OPERATOR //
                    </div>
                    <div className="font-display mt-0.5 text-[24px] font-bold leading-none text-[#181A1F]">
                      {char.watermark}
                    </div>
                    <div className="mt-1.5 text-[11px] font-semibold text-[#5B606B]">
                      {char.name}
                    </div>
                  </div>
                </div>
              </ArkFrame>
            </div>

            <div className="divide-y divide-[#181A1F]/12 border-y border-[#181A1F]/14">
              <div className="py-2.5">
                <div className="flex items-center justify-between text-xs font-bold text-[#181A1F]">
                  <span className="flex items-center gap-2.5">
                    <Heart size={15} className="fill-[#181A1F] text-[#181A1F]" />
                    <span className="font-display text-[13px] tracking-[0.06em]">HP</span>
                  </span>
                  <span className="font-display text-[14px] font-bold">
                    {run.hp} / {run.maxHp}
                  </span>
                </div>
                <div className="mt-1.5 h-[6px] w-full overflow-hidden bg-[#181A1F]/12">
                  <div
                    className="h-full bg-[#F0BE00] transition-all duration-300"
                    style={{ width: `${hpPct}%` }}
                  />
                </div>
              </div>

              <div className="flex items-center justify-between py-2.5 text-xs font-bold text-[#181A1F]">
                <span className="flex items-center gap-2.5">
                  <DarkCrystalIcon />
                  <span>{ui.common.gold}</span>
                </span>
                <span className="font-display text-[15px] font-bold">{run.gold}</span>
              </div>

              <div className="flex items-center justify-between py-2.5 text-xs font-bold text-[#181A1F]">
                <span className="flex items-center gap-2.5">
                  <Cpu size={15} strokeWidth={2.2} className="text-[#181A1F]" />
                  <span>{ui.common.compute}</span>
                </span>
                <div className="flex items-center gap-2">
                  <span className="font-display text-[14px] font-bold">
                    {maxEnergy} / {maxEnergy}
                  </span>
                  <span className="flex gap-1">
                    {Array.from({ length: maxEnergy }).map((_, i) => (
                      <span
                        key={i}
                        className="inline-block h-3.5 w-2 bg-[#F0BE00]"
                        style={{ transform: 'skewX(-18deg)' }}
                      />
                    ))}
                  </span>
                </div>
              </div>
            </div>

            <div>
              <div className="mb-3 flex items-center justify-between">
                <span className="flex items-center gap-1.5 font-mono-ui text-[12px] font-bold tracking-[0.12em] text-[#181A1F]">
                  <span className="inline-block h-3 w-[4px] bg-[#F0BE00]" style={{ transform: 'skewX(-20deg)' }} />
                  <span className="inline-block h-3 w-[4px] bg-[#F0BE00]" style={{ transform: 'skewX(-20deg)' }} />
                  <span>{ui.map.pluginsLabel}</span>
                  <span className="text-[#7D828C]">// PLUGINS</span>
                </span>
                <button
                  onClick={() => setShowRelics(true)}
                  className="flex min-h-[36px] cursor-pointer items-center px-2 font-mono-ui text-[10px] font-bold tracking-[0.1em] text-[#5B606B] hover:text-[#181A1F]"
                >
                  {ui.map.allPlugins(run.relics.length)}
                </button>
              </div>
              <div className="flex flex-wrap gap-3">
                {run.relics.map((rid) => (
                  <RelicBadge
                    key={rid}
                    relicId={rid}
                    size={62}
                    onClick={() => setShowRelics(true)}
                  />
                ))}
              </div>
              {(run.blessings ?? []).length > 0 && (
                <div className="mt-3 flex flex-wrap gap-2 border-t border-[#181A1F]/10 pt-2.5">
                  {run.blessings.map((b) => (
                    <BlessingBadge key={b.id} blessing={b} />
                  ))}
                </div>
              )}
            </div>

            <div className="border-t border-[#181A1F]/12 pt-3.5">
              <div className="mb-2.5 flex items-center gap-1.5 font-mono-ui text-[12px] font-bold tracking-[0.12em] text-[#181A1F]">
                <span className="inline-block h-3 w-[4px] bg-[#F0BE00]" style={{ transform: 'skewX(-20deg)' }} />
                <span className="inline-block h-3 w-[4px] bg-[#F0BE00]" style={{ transform: 'skewX(-20deg)' }} />
                <span>{ui.map.legendLabel}</span>
                <span className="text-[#7D828C]">// LEGEND</span>
              </div>
              <div className="grid grid-cols-3 gap-x-2 gap-y-2.5 text-[12px] font-bold text-[#2B2F38]">
                {LEGEND_TYPES.map((item) => (
                  <span key={item.type} className="flex items-center gap-1.5">
                    {item.type === 'event' ? (
                      <EventHexIcon />
                    ) : (
                      <MapNodeIcon type={item.type} size={16} color={item.color} />
                    )}
                    <span className="whitespace-nowrap">{ui.mapLegend[item.type]}</span>
                  </span>
                ))}
              </div>
            </div>
          </div>

          <div className="mt-4 shrink-0 space-y-2.5 pt-2">
            <button
              onClick={onOpenDeck}
              data-map-open-deck="true"
              className="w-full cursor-pointer transition-transform duration-150 hover:-translate-y-0.5"
            >
              <ArkFrame
                chamfer={{ tl: 14, tr: 6, br: 20, bl: 8 }}
                fill="#1D2026"
                stroke="#1D2026"
                strokeWidth={1.5}
                cornerAccent="yellow-br"
                shadow="drop-shadow(0 8px 18px rgba(24,26,31,0.24))"
                className="h-[58px] w-full"
              >
                <div className="flex items-center justify-center gap-4 px-5">
                  <YellowDeckStackIcon />
                  <span className="h-6 w-[1.5px] bg-[#FFFDF8]/35" />
                  <span className="text-[17px] font-black tracking-[0.1em] text-[#FFFFFF]">
                    {ui.map.inspectDeck(run.deck.length)}
                  </span>
                </div>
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
      </div>

      {/* Fixed mobile command dock: status, plugins and deck reachable without scrolling the route list. */}
      <div
        data-map-mobile-dock="true"
        style={{
          paddingBottom: 'env(safe-area-inset-bottom, 0px)',
          paddingLeft: 'max(0.625rem, env(safe-area-inset-left, 0px))',
          paddingRight: 'max(0.625rem, env(safe-area-inset-right, 0px))',
        }}
        className="relative z-30 flex h-[calc(54px+env(safe-area-inset-bottom,0px))] shrink-0 items-center justify-between gap-2 border-t border-[#181A1F]/16 bg-[#FAF6EC]/95 lg:hidden"
      >
        <div className="flex min-w-0 items-center gap-2.5 font-display text-[12px] font-bold text-[#181A1F]">
          <span className="flex items-center gap-1">
            <span className="h-2 w-2 rounded-full bg-[#E04832]" />
            {run.hp}
            <span className="text-[10px] font-medium text-[#5B606B]">/{run.maxHp}</span>
          </span>
          <span className="flex items-center gap-1">
            <span className="h-2.5 w-1.5 bg-[#F0BE00]" />
            {run.gold}
          </span>
        </div>
        <div className="flex shrink-0 items-center gap-1.5">
          <button
            type="button"
            onClick={() => setShowRelics(true)}
            aria-label={ui.common.plugins}
            className="touch-safe-button flex h-10 cursor-pointer items-center"
          >
            <ArkFrame
              chamfer={{ tl: 8, tr: 4, br: 8, bl: 4 }}
              fill="#FFFDF8"
              stroke="#181A1F"
              strokeWidth={1.4}
              className="h-full"
            >
              <span className="flex items-center gap-1.5 whitespace-nowrap px-2.5 text-[11px] font-black text-[#181A1F]">
                <Cpu size={13} strokeWidth={2.4} className="text-[#D49B00]" />
                <span>{ui.common.plugins}</span>
                <span className="font-display text-[11px] font-bold text-[#5B606B]">{run.relics.length}</span>
              </span>
            </ArkFrame>
          </button>
          <button
            type="button"
            onClick={onOpenDeck}
            data-map-open-deck="true"
            className="touch-safe-button flex h-10 cursor-pointer items-center"
          >
            <ArkFrame
              chamfer={{ tl: 8, tr: 4, br: 8, bl: 4 }}
              fill="#1D2026"
              stroke="#1D2026"
              strokeWidth={1.4}
              cornerAccent="yellow-br"
              className="h-full"
            >
              <span className="flex items-center gap-1.5 px-3 text-[11.5px] font-black text-[#FFFFFF]">
                <BookOpen size={14} className="text-[#F0BE00]" />
                <span>{ui.map.inspectDeck(run.deck.length)}</span>
              </span>
            </ArkFrame>
          </button>
        </div>
      </div>

      {showRelics && (
        <RelicsModal relicIds={run.relics} onClose={() => setShowRelics(false)} />
      )}
    </div>
  );
}
