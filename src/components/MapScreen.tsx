import { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowLeft, Check, Cpu, Heart, Settings } from 'lucide-react';
import { getActDef, TOTAL_ACTS } from '../engine/data/acts';
import { getSelectableNodeIds, TOTAL_FLOORS } from '../engine/map';
import type { MapNode, MapNodeType, RunState } from '../engine/types';
import { useI18n } from '../i18n';
import { ArkFrame, PORTRAIT_CROP } from './ArkShapes';
import { MapNodeIcon } from './EditorialDecor';
import { BlessingBadge, OrnatePlaqueButton, RelicBadge } from './GameArtUI';
import { RelicsModal } from './RelicsModal';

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

function EventHexIcon() {
  return (
    <svg viewBox="0 0 24 24" width={18} height={18} fill="none">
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

function EliteTriIcon() {
  return (
    <svg viewBox="0 0 28 24" width={19} height={17} fill="#FFFFFF">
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
  const char = tCharacter(run.characterId);
  const crop = PORTRAIT_CROP[char.id];
  const selectable = new Set(
    previewMode ? [] : getSelectableNodeIds(run.map, run.currentNodeId)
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
  useEffect(() => {
    const el = scrollContainerRef.current;
    if (!el) return;
    const focusFloor =
      run.currentNodeId === null && hasOriginFloor
        ? 0
        : Math.min(totalFloors, Math.max(1, run.floor + 1));
    const focusNodes = run.map.filter((n) => n.floor === focusFloor);
    const avgY =
      focusNodes.length > 0
        ? focusNodes.reduce((sum, n) => sum + n.y, 0) / focusNodes.length
        : 95;
    const targetPx = (avgY / 100) * canvasHeight - el.clientHeight * 0.62;
    el.scrollTo({ top: Math.max(0, targetPx), behavior: 'smooth' });
  }, [run.currentNodeId, run.floor, run.map, totalFloors, canvasHeight, hasOriginFloor]);

  // Compute exact Y coordinate per floor for aligned ROUND 00..15 guides
  const floorRows = useMemo(() => {
    const mapY = new Map<number, number[]>();
    for (const n of run.map) {
      const arr = mapY.get(n.floor) ?? [];
      arr.push(n.y);
      mapY.set(n.floor, arr);
    }
    const minFloor = hasOriginFloor ? 0 : 1;
    const floors: number[] = [];
    for (let f = totalFloors; f >= minFloor; f--) floors.push(f);
    return floors.map((floor) => {
      const ys = mapY.get(floor) ?? [96 - ((floor - minFloor) / Math.max(1, totalFloors - minFloor)) * 91];
      const avgY = ys.reduce((a, b) => a + b, 0) / ys.length;
      return { floor, y: avgY };
    });
  }, [run.map, totalFloors, hasOriginFloor]);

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
    <div className="ark-surface relative flex h-screen min-h-[680px] w-full flex-col overflow-hidden">
      {/* Top light Arknights header bar */}
      <header className="relative z-30 flex h-[58px] shrink-0 items-center justify-between border-b-[1.5px] border-[#181A1F]/18 bg-[#FAF6EC]/94 px-5 backdrop-blur-xs md:px-8">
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
              className="h-[34px]"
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
      <div className="relative flex min-h-0 flex-1 flex-col md:flex-row">
        {/* Left Scrollable Topology Viewport */}
        <div
          ref={scrollContainerRef}
          className="relative min-h-0 flex-1 overflow-auto px-4 py-6 md:px-8"
        >
          <img
            src="/assets/decor/tower_blueprint_v3.png"
            alt=""
            draggable={false}
            className="pointer-events-none fixed bottom-0 right-[370px] z-0 h-[84vh] w-auto select-none object-contain mix-blend-multiply opacity-20"
          />

          <div className="mx-auto mb-3 flex w-full min-w-[620px] max-w-[880px] items-center justify-between border-b border-[#181A1F]/14 pb-2">
            <div className="inline-flex items-center gap-2">
              <span className="inline-block h-3.5 w-[4px] bg-[#F0BE00]" style={{ transform: 'skewX(-22deg)' }} />
              <span className="font-mono-ui text-[10.5px] font-bold tracking-[0.12em] text-[#181A1F]">
                {ui.map.scrollGuide(totalFloors)}
              </span>
            </div>
          </div>

          {/* Tall 15-Floor Interactive Metro-Topology Canvas (guaranteed min-w so 4 columns NEVER overlap!) */}
          <div
            className="relative z-20 mx-auto w-full min-w-[620px] max-w-[880px]"
            style={{ height: `${canvasHeight}px` }}
          >
            {/* Aligned SECTOR 01..15 row labels & dotted guides */}
            <div className="pointer-events-none absolute inset-0">
              {floorRows.map(({ floor, y }) => (
                <div
                  key={floor}
                  className="absolute inset-x-0 flex items-center gap-2"
                  style={{ top: `${y}%`, transform: 'translateY(-50%)' }}
                >
                  <span className="flex w-[84px] shrink-0 items-center gap-1.5 font-mono-ui text-[10px] font-bold tracking-[0.1em] text-[#4A4F5A]">
                    <span className="inline-block h-1.5 w-1.5 bg-[#F0BE00]" />
                    ROUND {String(floor).padStart(2, '0')}
                  </span>
                  <span className="h-px flex-1 border-b border-dashed border-[#181A1F]/14" />
                </div>
              ))}
            </div>

            {/* Inner node-graph area cleanly offset right of SECTOR labels */}
            <div className="relative ml-[94px] h-full w-[calc(100%-106px)]">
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
                    onClick={() => isSelectable && onEnterNode(node.id)}
                    disabled={!isSelectable}
                    style={{
                      left: `${node.x}%`,
                      top: `${node.y}%`,
                      transform: 'translate(-50%, -50%)',
                    }}
                    className={[
                      'group absolute flex items-center justify-center transition-transform duration-150',
                      isSelectable ? 'z-30 cursor-pointer hover:scale-106' : 'z-20 cursor-default',
                    ].join(' ')}
                  >
                    {isSelectable && (
                      <span className="pointer-events-none absolute -inset-2">
                        <span className="absolute left-0 top-0 h-3 w-3 border-l-[3px] border-t-[3px] border-[#E04832]" />
                        <span className="absolute right-0 top-0 h-3 w-3 border-r-[3px] border-t-[3px] border-[#E04832]" />
                        <span className="absolute bottom-0 left-0 h-3 w-3 border-b-[3px] border-l-[3px] border-[#E04832]" />
                        <span className="absolute bottom-0 right-0 h-3 w-3 border-b-[3px] border-r-[3px] border-[#E04832]" />
                      </span>
                    )}

                    {isCurrent && !isSelectable && (
                      <span className="pointer-events-none absolute -inset-1.5 border-2 border-[#F0BE00]" />
                    )}

                    {isCheckpoint ? (
                      <ArkFrame
                        shape="hex"
                        hexTip={18}
                        fill={hexFill}
                        stroke={hexStroke}
                        strokeWidth={2.5}
                        shadow={shadow}
                        className="h-[46px] min-w-[238px]"
                      >
                        <div className="flex items-center justify-center gap-2.5 px-6">
                          {node.cleared ? (
                            <Check size={16} strokeWidth={3.2} color="#F0BE00" />
                          ) : (
                            <MapNodeIcon type="checkpoint" size={18} color="#F0BE00" />
                          )}
                          <span className="h-4 w-[1px] bg-[#F0BE00]/45" />
                          <span className="whitespace-nowrap text-[14px] font-black tracking-[0.08em] text-[#FFFDF8]">
                            00 · {nodeDisplayLabel}
                          </span>
                          {!node.cleared && (
                            <span className="bg-[#F0BE00] px-1.5 py-[1px] font-mono-ui text-[9px] font-black text-[#181A1F]">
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
                        className="h-[56px] min-w-[310px]"
                      >
                        <div className="flex items-center gap-3 px-7">
                          <MapNodeIcon type="boss" size={22} color="#E04832" />
                          <span className="h-5 w-[1px] bg-[#FFFDF8]/35" />
                          <span className="whitespace-nowrap text-[15px] font-black tracking-[0.08em] text-[#FFFFFF]">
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
                        className="h-[36px] min-w-[104px]"
                      >
                        <div className="flex w-full items-center">
                          <span className="flex w-[38%] items-center justify-center pl-1">
                            <EliteTriIcon />
                          </span>
                          <span className="flex flex-1 items-center justify-center whitespace-nowrap pr-2.5 text-[11.5px] font-black tracking-[0.04em] text-[#181A1F]">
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
                        className="h-[36px] min-w-[94px]"
                      >
                        <div
                          className="flex items-center justify-center gap-1.5 px-3.5"
                          style={{ color: textColor }}
                        >
                          {node.cleared ? (
                            <Check size={14} strokeWidth={3.2} color="#FFFFFF" />
                          ) : isEvent ? (
                            <EventHexIcon />
                          ) : (
                            <MapNodeIcon type={node.type} size={14} color={isTreasure ? '#0F766E' : '#181A1F'} />
                          )}
                          <span className="whitespace-nowrap text-[12px] font-black tracking-[0.04em]">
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
        <aside className="relative z-20 flex w-full shrink-0 flex-col justify-between border-t-[1.5px] border-[#181A1F]/18 bg-[#FFFDF8]/96 p-5 shadow-[-8px_0_24px_rgba(24,26,31,0.05)] md:w-[356px] md:border-l-[1.5px] md:border-t-0 md:p-6">
          <div className="flex min-h-0 flex-1 flex-col gap-5 overflow-y-auto pr-1">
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
                  className="cursor-pointer font-mono-ui text-[10px] font-bold tracking-[0.1em] text-[#5B606B] hover:text-[#181A1F]"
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

          <div className="mt-4 space-y-2.5 pt-2">
            <button
              onClick={onOpenDeck}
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

      {showRelics && (
        <RelicsModal relicIds={run.relics} onClose={() => setShowRelics(false)} />
      )}
    </div>
  );
}
