import { useEffect, useRef, useState } from 'react';
import type { CSSProperties } from 'react';
import { Archive, BookOpen, ChevronsRight, Crosshair, Layers, Map as MapIcon, MessageSquare, RotateCcw, Settings, SkipForward, Undo2 } from 'lucide-react';
import {
  computeArrowGeometry,
  computeArrowHeadPoints,
  computeBattleEnemyLayout,
  computeBattleStageMetrics,
  computeCompactEnemyArea,
  computeHandFanLayout,
  computeStableHandVisualTop,
} from '../ui/mobileLayout';
import { assetUrl } from '../ui/assetUrl';
import { isFinePointer } from '../ui/pointerEnv';
import { useBattleCardInteraction } from './useBattleCardInteraction';
import {
  canPlayCard,
  getCardEffectiveCost,
  getEffectiveThinkPlayCount,
  getHandLimitInfo,
  getIntentPreviewDamage,
  isCardThinkReady,
  previewCardDamage,
} from '../engine/battle';
import { getActDef, getEndlessLoopScaling, getGlobalActNumber, TOTAL_ACTS } from '../engine/data/acts';
import { resolveCard } from '../engine/data/cards';
import {
  CUSTOM_GPT_BASES,
  CUSTOM_GPT_MODULES,
  CUSTOM_GPT_TRAITS,
} from '../engine/data/gptCards';
import {
  evaluateHandAspects,
  formatFutureSummary,
  getCardAspectMatch,
} from '../engine/gptMechanics';
import {
  ASSISTANT_ROLE_DEFS,
  getLongShelfBonus,
  getMaxAssistantSlots,
  getTungstenBonus,
} from '../engine/claudeMechanics';
import {
  isGeminiCardIgniteReady,
  planGeminiIgnitionPairs,
} from '../engine/geminiMechanics';
import type { ArtMotif, BattleState, CardInstance, EnemyState, RunState } from '../engine/types';
import {
  COOP_QUICK_PINGS,
  COOP_SLOT_COLORS,
  type CoopPingEvent,
  type CoopQuickPingId,
  type CoopRoomState,
} from '../shared/coopTypes';
import { useI18n } from '../i18n';
import { ArkFrame, PORTRAIT_CROP } from './ArkShapes';
import { BattleCardTooltip } from './BattleCardTooltip';
import { CARD_BASE_H, CARD_BASE_W, CardView } from './CardView';
import { CoopCardQueue } from './CoopCardQueue';
import { ScaledBox } from './ScaledBox';
import { DeckModal } from './DeckModal';
import { CardSelectView } from './CardSelectView';
import { ShardIcon } from './EditorialDecor';
import {
  ActivePowerBadge,
  ComicSpeechBubble,
  EnemyIntentBadge,
  EnemyTraitBadges,
  getActivePlayerPowers,
  getAdaptiveCounterSize,
  HandLimitBadge,
  OrnateHpBar,
  PlayerTelemetryBar,
  RelicBadge,
  StatusCounterBadge,
  TeammateStatusCard,
} from './GameArtUI';
import { MapScreen } from './MapScreen';
import { RelicsModal } from './RelicsModal';
import { useSettingsModal } from './SettingsContext';

interface FlyingCard {
  id: number;
  instance: CardInstance;
  startX: number;
  startY: number;
  dx: number;
  dy: number;
  exhaust: boolean;
  delayMs: number;
}

interface TransferCardFx {
  id: number;
  cardDefId: string;
  upgraded?: boolean;
  startX: number;
  startY: number;
  tx: number;
  ty: number;
  arc: number;
  delayMs: number;
  style: 'busy' | 'status' | 'shuffle' | 'rice' | 'normal';
}

interface TurnBannerFx {
  id: number;
  code: string;
  label: string;
  accent: string;
}

type EnemyActionAnim = 'attack' | 'multi_attack' | 'defend' | 'charge';

interface SlashFx {
  id: number;
  targetUid: string;
}

const DEATH_SHARDS: Array<{ sx: string; sy: string; sr: string; color: string; size: number }> = [
  { sx: '-78px', sy: '-54px', sr: '-140deg', color: '#E04832', size: 16 },
  { sx: '86px', sy: '-62px', sr: '165deg', color: '#F0BE00', size: 14 },
  { sx: '-94px', sy: '22px', sr: '-95deg', color: '#181A1F', size: 13 },
  { sx: '92px', sy: '18px', sr: '120deg', color: '#E04832', size: 15 },
  { sx: '-44px', sy: '-92px', sr: '-210deg', color: '#F0BE00', size: 11 },
  { sx: '46px', sy: '68px', sr: '190deg', color: '#181A1F', size: 12 },
];

const DEATH_HOLD_MS = 860;

/** P1–P4 slot marker shared by co-op sprites, player HUD and ally-target prompts. */
function CoopSlotBadge({
  slot,
  color,
  compact = false,
  targeting = false,
}: {
  slot: number;
  color: string;
  compact?: boolean;
  targeting?: boolean;
}) {
  const fg = color === '#F0BE00' ? '#181A1F' : '#FFFDF8';
  const clip = 'polygon(7px 0, calc(100% - 7px) 0, 100% 50%, calc(100% - 7px) 100%, 7px 100%, 0 50%)';
  return (
    <span
      data-coop-slot-badge={slot}
      className="inline-flex select-none align-middle"
      style={{
        padding: '1.5px',
        backgroundColor: '#181A1F',
        clipPath: clip,
        filter: 'drop-shadow(0 2px 4px rgba(24,26,31,0.35))',
      }}
    >
      <span
        className={`inline-flex items-center font-mono-ui font-black leading-none tracking-[0.04em] ${
          compact ? 'gap-0.5 px-2 py-[3px] text-[9px]' : 'gap-1 px-2.5 py-1 text-[11.5px]'
        }`}
        style={{ backgroundColor: color, color: fg, clipPath: clip }}
      >
        {targeting && <Crosshair size={compact ? 9 : 12} strokeWidth={2.8} />}
        <span>P{slot + 1}</span>
      </span>
    </span>
  );
}

export interface BattleCoopConfig {
  room: CoopRoomState;
  myPlayerId: string;
  mySlot: number;
  onAssistAlly?: (targetSlot: number) => void;
  onRebootAlly: (targetSlot: number) => void;
  onSendPing: (pingId: CoopQuickPingId) => void;
  onToggleEndTurn: () => void;
}

export function BattleScreen({
  run,
  battle,
  fullDeck,
  floor,
  gold,
  onPlayCard,
  onResolveHandChoice,
  onEndTurn,
  onBeginEndTurn,
  onStepEnemyTurn,
  onFinishEnemyPhase,
  onFinalizeBattle,
  onTenuki,
  onKoTakeback,
  onReturnHome,
  coop,
}: {
  run: RunState;
  battle: BattleState;
  fullDeck: CardInstance[];
  floor: number;
  gold: number;
  onPlayCard: (
    cardUid: string,
    targetEnemyUid?: string,
    targetAllySlot?: number,
    targetAssistantSlot?: number
  ) => void;
  onResolveHandChoice?: (selectedUids: string[]) => void;
  onEndTurn: () => void;
  onBeginEndTurn?: () => void;
  onStepEnemyTurn?: (enemyUid: string) => void;
  onFinishEnemyPhase?: () => void;
  onFinalizeBattle?: () => void;
  onTenuki?: () => void;
  onKoTakeback?: () => void;
  onReturnHome: () => void;
  onRestartRun: () => void;
  coop?: BattleCoopConfig;
}) {
  const { locale, ui, tCard, tCharacter, tEnemy, tCombatPopup, tKeywords } = useI18n();
  const player = battle.players[0];
  const coopBattle = coop?.room.battle ?? null;
  const coopEndedMap = coopBattle?.coopEndedTurn ?? {};
  const coopMyEnded = Boolean(coop && coopEndedMap[coop.mySlot]);
  const coopAliveMembers = coop
    ? coop.room.members.filter((m) => m.connected && (coopBattle?.players[m.slot]?.hp ?? 0) > 0)
    : [];
  const coopDoneCount = coopAliveMembers.filter((m) => Boolean(coopEndedMap[m.slot])).length;
  const coopTeammates = coop ? coop.room.members.filter((m) => m.slot !== coop.mySlot) : [];
  const hasCoopTeammates = Boolean(coop && coopBattle && coopTeammates.length > 0);
  const hasAssistants = (player.assistants?.length ?? 0) > 0;
  const isAllyTargetable = (slot: number) => {
    if (!coop || !coopBattle || slot === coop.mySlot) return false;
    const member = coop.room.members.find((m) => m.slot === slot);
    return Boolean(member?.connected && (coopBattle.players[slot]?.hp ?? 0) > 0);
  };
  const isAssistantTargetable = (slot: number) => Boolean(player.assistants?.[slot]);
  const [hoveredAssistantInfoIdx, setHoveredAssistantInfoIdx] = useState<number | null>(null);
  const [showCoopPings, setShowCoopPings] = useState(false);
  const [activePingsBySlot, setActivePingsBySlot] = useState<Record<number, CoopPingEvent>>({});
  const seenPingIdsRef = useRef<Set<number>>(new Set());

  useEffect(() => {
    const pings = coop?.room.pings ?? [];
    const now = Date.now();
    const fresh: CoopPingEvent[] = [];
    pings.forEach((ping) => {
      if (seenPingIdsRef.current.has(ping.id)) return;
      seenPingIdsRef.current.add(ping.id);
      if (4500 - (now - ping.timestamp) > 0) {
        fresh.push(ping);
      }
    });
    if (fresh.length === 0) return;
    setActivePingsBySlot((prev) => {
      const next = { ...prev };
      fresh.forEach((p) => {
        next[p.slot] = p;
      });
      return next;
    });
  }, [coop?.room.pings]);

  useEffect(() => {
    const activeList = Object.values(activePingsBySlot);
    if (activeList.length === 0) return;
    const timers: number[] = [];
    const now = Date.now();
    activeList.forEach((ping) => {
      const remaining = 4500 - (now - ping.timestamp);
      const tid = window.setTimeout(() => {
        setActivePingsBySlot((prev) => {
          if (prev[ping.slot]?.id !== ping.id) return prev;
          const next = { ...prev };
          delete next[ping.slot];
          return next;
        });
      }, Math.min(4500, Math.max(0, remaining)));
      timers.push(tid);
    });
    return () => {
      timers.forEach((id) => window.clearTimeout(id));
    };
  }, [activePingsBySlot]);

  useEffect(() => {
    if (!showCoopPings) return;
    const handleOutside = (e: PointerEvent) => {
      const target = e.target as Element | null;
      if (target && target.closest('[data-coop-chat-dock]')) return;
      setShowCoopPings(false);
    };
    window.addEventListener('pointerdown', handleOutside);
    return () => window.removeEventListener('pointerdown', handleOutside);
  }, [showCoopPings]);

  const getPingText = (pingId: CoopQuickPingId) => {
    const def = COOP_QUICK_PINGS.find((x) => x.id === pingId);
    return def ? (locale === 'en' ? def.en : def.zh) : '';
  };
  const char = tCharacter(player.characterId);
  const livingEnemies = battle.enemies.filter((e) => e.alive);
  const kwDeepThought = tKeywords().find((k) => k.id === 'deep_thought')?.term ?? 'Deep Thought';
  const kwOpenSource = tKeywords().find((k) => k.id === 'open_source')?.term ?? 'Open-Source';

  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);
  const [selectedEnemyUid, setSelectedEnemyUid] = useState<string | null>(livingEnemies[0]?.uid ?? null);

  const [pileView, setPileView] = useState<'draw' | 'discard' | 'exhaust' | 'deck' | null>(null);
  const [showMapPreview, setShowMapPreview] = useState(false);
  const {
    isOpen: showSettings,
    openSettings: openGlobalSettings,
    closeSettings: closeGlobalSettings,
  } = useSettingsModal();
  const setShowSettings = (next: boolean) => {
    if (next) openGlobalSettings();
    else closeGlobalSettings();
  };
  const [showRelics, setShowRelics] = useState(false);
  const [focusedRelicId, setFocusedRelicId] = useState<string | null>(null);
  const [endingTurn, setEndingTurn] = useState(false);
  const [viewportW, setViewportW] = useState(() => (typeof window === 'undefined' ? 1440 : window.innerWidth));
  const [viewportH, setViewportH] = useState(() => (typeof window === 'undefined' ? 900 : window.innerHeight));
  const isCompact = viewportW < 1024 && viewportH >= viewportW;
  const compactLandscape = false;
  // Non-compact layouts (desktop + phone landscape) render in a canonical stage space that is
  // uniformly scaled as one rigid unit to fit the viewport without stretching or letterboxing.
  const battleStage = computeBattleStageMetrics(viewportW, viewportH, isCompact);
  const layoutW = battleStage.width;
  const layoutH = battleStage.height;
  const stageScale = battleStage.scale;
  const isShortDesktop = !isCompact && (layoutW < 1200 || layoutH < 680);
  const desktopHandBottomPx = battleStage.isScaled ? 12 : 16;

  // Animation states
  const [drawAnims, setDrawAnims] = useState<Map<string, { gen: number; delay: number }>>(() => new Map());
  const prevHandUidsRef = useRef<Set<string> | null>(null);
  const prevHandDefRef = useRef<Map<string, string> | null>(null);
  const [handMorphUids, setHandMorphUids] = useState<Set<string>>(() => new Set());
  const drawGenCounterRef = useRef<number>(1);
  const [flyingCards, setFlyingCards] = useState<FlyingCard[]>([]);
  const [transferCards, setTransferCards] = useState<TransferCardFx[]>([]);
  const seenTransferIdsRef = useRef<Set<number>>(new Set());
  const seenRelicTriggerIdsRef = useRef<Set<number>>(new Set());
  const [relicTriggerGens, setRelicTriggerGens] = useState<Record<string, number>>({});
  const lastBattleSeedRef = useRef<number>(battle.seed);
  const [drawPilePulse, setDrawPilePulse] = useState<'none' | 'gold' | 'warn'>('none');
  const [discardPilePulse, setDiscardPilePulse] = useState<'none' | 'gold' | 'warn'>('none');
  const [turnBanner, setTurnBanner] = useState<TurnBannerFx | null>(null);
  const flyIdRef = useRef(1);
  const [hitEnemyUids, setHitEnemyUids] = useState<Set<string>>(new Set());
  const [slashList, setSlashList] = useState<SlashFx[]>([]);
  const [actingEnemy, setActingEnemy] = useState<{ uid: string; anim: EnemyActionAnim } | null>(null);
  const [playerHit, setPlayerHit] = useState(false);
  const [playerLunge, setPlayerLunge] = useState(false);
  const [chipHp, setChipHp] = useState<Record<string, number>>({});
  const [dyingUntil, setDyingUntil] = useState<Record<string, number>>({});
  const prevEnemiesRef = useRef<Map<string, EnemyState>>(new Map());
  const prevPlayerHpRef = useRef<number>(player.hp);
  const battleRef = useRef<BattleState>(battle);
  battleRef.current = battle;
  const finalizedRef = useRef(false);
  const mountedRef = useRef(true);

  const drawPileRef = useRef<HTMLButtonElement | null>(null);
  const discardPileRef = useRef<HTMLButtonElement | null>(null);
  const heroStageRef = useRef<HTMLDivElement | null>(null);
  const handZoneRef = useRef<HTMLDivElement | null>(null);
  const fanVisualTopRef = useRef<number>(0);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  const triggerTurnBanner = (code: string, label: string, accent: string) => {
    const id = flyIdRef.current++;
    setTurnBanner({ id, code, label, accent });
    window.setTimeout(() => {
      if (mountedRef.current) {
        setTurnBanner((curr) => (curr?.id === id ? null : curr));
      }
    }, 780);
  };

  // Defer moving to Reward / Victory / Defeat screen until final enemy HP=0 and death shatter are seen!
  useEffect(() => {
    if (!onFinalizeBattle || finalizedRef.current) return;
    if (battle.status === 'victory' || battle.status === 'defeat') {
      finalizedRef.current = true;
      const status = battle.status;
      const bannerTimer = window.setTimeout(() => {
        if (!mountedRef.current) return;
        triggerTurnBanner(
          status === 'victory' ? 'SECTOR CLEARED' : 'SIGNAL LOST',
          status === 'victory'
            ? locale === 'en'
              ? 'VICTORY'
              : '战斗胜利'
            : locale === 'en'
              ? 'DEFEAT'
              : '推演中止',
          status === 'victory' ? '#F0BE00' : '#E04832'
        );
      }, 520);
      const finalizeTimer = window.setTimeout(() => {
        if (mountedRef.current) onFinalizeBattle();
      }, 1060);
      return () => {
        window.clearTimeout(bannerTimer);
        window.clearTimeout(finalizeTimer);
      };
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [battle.status]);

  // Spawn parabolic card-transfer animations whenever cards are injected into Draw/Discard or Reshuffled!
  useEffect(() => {
    const transfers = battle.cardTransfers ?? [];
    if (transfers.length === 0) return;

    const unseen = transfers.filter((tr) => !seenTransferIdsRef.current.has(tr.id));
    if (unseen.length === 0) return;

    const drawRect = drawPileRef.current?.getBoundingClientRect();
    const discardRect = discardPileRef.current?.getBoundingClientRect();
    const heroRect = heroStageRef.current?.getBoundingClientRect();
    const winW = typeof window === 'undefined' ? 1440 : window.innerWidth;
    const winH = typeof window === 'undefined' ? 900 : window.innerHeight;

    const resolveOrigin = (from: string): { x: number; y: number } => {
      if (from === 'discard' && discardRect) {
        return { x: discardRect.left + discardRect.width / 2, y: discardRect.top + discardRect.height / 2 };
      }
      if (from === 'draw' && drawRect) {
        return { x: drawRect.left + drawRect.width / 2, y: drawRect.top + drawRect.height / 2 };
      }
      if (from === 'player') {
        return heroRect
          ? { x: heroRect.left + heroRect.width * 0.55, y: heroRect.top + heroRect.height * 0.4 }
          : { x: winW * 0.22, y: winH * 0.56 };
      }
      const enemyEl = document.querySelector(`[data-enemy-uid="${from}"]`);
      if (enemyEl) {
        const er = enemyEl.getBoundingClientRect();
        return { x: er.left + er.width / 2, y: er.top + er.height * 0.45 };
      }
      return { x: winW * 0.68, y: winH * 0.36 };
    };

    const resolveDest = (to: string): { x: number; y: number } => {
      if (to === 'draw' && drawRect) {
        return { x: drawRect.left + drawRect.width / 2, y: drawRect.top + drawRect.height / 2 };
      }
      if (to === 'discard' && discardRect) {
        return { x: discardRect.left + discardRect.width / 2, y: discardRect.top + discardRect.height / 2 };
      }
      return { x: winW * 0.5, y: winH - 120 };
    };

    const spawned: TransferCardFx[] = [];
    unseen.forEach((tr, idx) => {
      seenTransferIdsRef.current.add(tr.id);
      const orig = resolveOrigin(tr.from);
      const dest = resolveDest(tr.to);
      const delayMs = idx * (tr.style === 'shuffle' ? 70 : 105);
      const arc = tr.style === 'shuffle' ? 110 + idx * 14 : 135;
      spawned.push({
        id: tr.id,
        cardDefId: tr.cardDefId,
        upgraded: tr.upgraded,
        startX: orig.x,
        startY: orig.y,
        tx: dest.x - orig.x,
        ty: dest.y - orig.y,
        arc,
        delayMs,
        style: tr.style ?? 'normal',
      });

      // Impact pulse on Draw / Discard pile right when the flying card arrives!
      if (tr.to === 'draw') {
        const pulseMode: 'gold' | 'warn' = tr.style === 'shuffle' ? 'gold' : 'warn';
        window.setTimeout(() => {
          if (!mountedRef.current) return;
          setDrawPilePulse(pulseMode);
          window.setTimeout(() => mountedRef.current && setDrawPilePulse('none'), 420);
        }, delayMs + 430);
      } else if (tr.to === 'discard') {
        const pulseMode: 'gold' | 'warn' = tr.style === 'status' ? 'warn' : 'gold';
        window.setTimeout(() => {
          if (!mountedRef.current) return;
          setDiscardPilePulse(pulseMode);
          window.setTimeout(() => mountedRef.current && setDiscardPilePulse('none'), 420);
        }, delayMs + 430);
      }
    });

    if (spawned.length > 0) {
      setTransferCards((prev) => [...prev, ...spawned]);
      const maxDelay = Math.max(...spawned.map((s) => s.delayMs));
      const ids = new Set(spawned.map((s) => s.id));
      window.setTimeout(() => {
        if (mountedRef.current) {
          setTransferCards((prev) => prev.filter((item) => !ids.has(item.id)));
        }
      }, maxDelay + 640);
    }
  }, [battle.cardTransfers]);

  // Trigger noticeable desktop plugin (Relic) icon animations when plugins fire in battle.
  useEffect(() => {
    if (lastBattleSeedRef.current !== battle.seed) {
      lastBattleSeedRef.current = battle.seed;
      seenRelicTriggerIdsRef.current.clear();
      setRelicTriggerGens({});
    }
    const triggers = battle.relicTriggers ?? [];
    if (triggers.length === 0) return;
    const unseen = triggers.filter((tr) => !seenRelicTriggerIdsRef.current.has(tr.id));
    if (unseen.length === 0) return;
    const matchedIds: string[] = [];
    for (const tr of unseen) {
      seenRelicTriggerIdsRef.current.add(tr.id);
      if (isCompact) continue;
      if (!tr.playerId || tr.playerId === player.id || tr.playerId === 'player') {
        matchedIds.push(tr.relicId);
      }
    }
    if (matchedIds.length > 0) {
      setRelicTriggerGens((prev) => {
        const next = { ...prev };
        for (const rid of matchedIds) {
          next[rid] = (next[rid] ?? 0) + 1;
        }
        return next;
      });
    }
  }, [battle.relicTriggers, battle.seed, isCompact, player.id]);

  useEffect(() => {
    const onResize = () => {
      setViewportW(window.innerWidth);
      setViewportH(window.innerHeight);
    };
    window.addEventListener('resize', onResize);
    window.addEventListener('orientationchange', onResize);
    window.visualViewport?.addEventListener('resize', onResize);
    return () => {
      window.removeEventListener('resize', onResize);
      window.removeEventListener('orientationchange', onResize);
      window.visualViewport?.removeEventListener('resize', onResize);
    };
  }, []);

  useEffect(() => {
    const currentUids = new Set(player.hand.map((c) => c.uid));
    const prev = prevHandUidsRef.current;
    prevHandUidsRef.current = currentUids;

    const entering = prev === null ? player.hand : player.hand.filter((c) => !prev.has(c.uid));
    if (entering.length === 0) return;

    const additions = new Map<string, { gen: number; delay: number }>();
    entering.forEach((c, idx) => {
      additions.set(c.uid, { gen: drawGenCounterRef.current++, delay: idx * 58 });
    });
    setDrawAnims((old) => {
      const next = new Map(old);
      additions.forEach((v, k) => next.set(k, v));
      return next;
    });
  }, [player.hand]);

  // In-place hand card identity changes (e.g. enemy morph_hand intent keeps uid, swaps defId)
  // get a crisp card-flip morph animation instead of silently swapping artwork.
  useEffect(() => {
    const prevMap = prevHandDefRef.current;
    prevHandDefRef.current = new Map(player.hand.map((c) => [c.uid, c.defId]));
    if (!prevMap) return;

    const morphedUids = player.hand
      .filter((c) => prevMap.has(c.uid) && prevMap.get(c.uid) !== c.defId)
      .map((c) => c.uid);
    if (morphedUids.length === 0) return;

    setHandMorphUids((old) => {
      const next = new Set(old);
      morphedUids.forEach((uid) => next.add(uid));
      return next;
    });
    window.setTimeout(() => {
      if (!mountedRef.current) return;
      setHandMorphUids((old) => {
        const next = new Set(old);
        morphedUids.forEach((uid) => next.delete(uid));
        return next;
      });
    }, 640);
  }, [player.hand]);

  useEffect(() => {
    if (!selectedEnemyUid || !livingEnemies.some((e) => e.uid === selectedEnemyUid)) {
      setSelectedEnemyUid(livingEnemies[0]?.uid ?? null);
    }
  }, [battle, livingEnemies, selectedEnemyUid]);

  useEffect(() => {
    const hitUids: string[] = [];
    const newlyDeadUids: string[] = [];
    const nextChip: Record<string, number> = { ...chipHp };

    for (const e of battle.enemies) {
      const prev = prevEnemiesRef.current.get(e.uid);
      const hpDropped = Boolean(prev && e.hp < prev.hp);
      const blockDropped = Boolean(prev && e.block < prev.block);
      if (hpDropped || blockDropped) {
        hitUids.push(e.uid);
      }
      if (prev && hpDropped) {
        nextChip[e.uid] = prev.hp;
      } else if (nextChip[e.uid] === undefined) {
        nextChip[e.uid] = e.hp;
      }
      if (prev && prev.alive && !e.alive) {
        newlyDeadUids.push(e.uid);
      }
      prevEnemiesRef.current.set(e.uid, e);
    }

    if (hitUids.length > 0) {
      setHitEnemyUids(new Set(hitUids));
      setPlayerLunge(true);
      const slashes = hitUids.map((uid) => ({ id: flyIdRef.current++, targetUid: uid }));
      setSlashList((prev) => [...prev, ...slashes]);
      setChipHp(nextChip);

      window.setTimeout(() => {
        setHitEnemyUids(new Set());
        setPlayerLunge(false);
      }, 440);
      window.setTimeout(() => {
        setSlashList((prev) => prev.filter((s) => !slashes.some((n) => n.id === s.id)));
      }, 380);
      window.setTimeout(() => {
        setChipHp((curr) => {
          const synced = { ...curr };
          for (const e of battle.enemies) synced[e.uid] = e.hp;
          return synced;
        });
      }, 320);
    } else if (Object.keys(chipHp).length === 0) {
      setChipHp(nextChip);
    }

    if (newlyDeadUids.length > 0) {
      const exp = Date.now() + DEATH_HOLD_MS;
      setDyingUntil((prev) => {
        const next = { ...prev };
        for (const uid of newlyDeadUids) next[uid] = exp;
        return next;
      });
      window.setTimeout(() => {
        if (mountedRef.current) {
          const now = Date.now();
          setDyingUntil((prev) => {
            let changed = false;
            const next: Record<string, number> = {};
            for (const [uid, t] of Object.entries(prev)) {
              if (t > now) next[uid] = t;
              else changed = true;
            }
            return changed ? next : prev;
          });
        }
      }, DEATH_HOLD_MS + 40);
    }

    if (player.hp < prevPlayerHpRef.current) {
      setPlayerHit(true);
      window.setTimeout(() => setPlayerHit(false), 380);
    }
    prevPlayerHpRef.current = player.hp;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [battle.enemies, player.hp]);

  const spawnFlyingCard = (inst: CardInstance, startX: number, startY: number, delayMs = 0) => {
    const resolved = resolveCard(inst);
    const discardRect = discardPileRef.current?.getBoundingClientRect();
    const targetX = discardRect ? discardRect.left + discardRect.width / 2 : window.innerWidth - 210;
    const targetY = discardRect ? discardRect.top + discardRect.height / 2 : window.innerHeight - 60;
    const id = flyIdRef.current++;
    const fc: FlyingCard = {
      id,
      instance: inst,
      startX,
      startY,
      dx: targetX - startX,
      dy: targetY - startY,
      exhaust: resolved.kind === 'power' || resolved.exhaust || resolved.giftCard,
      delayMs,
    };
    setFlyingCards((prev) => [...prev, fc]);
    window.setTimeout(() => {
      setFlyingCards((prev) => prev.filter((c) => c.id !== id));
    }, 460 + delayMs);
  };

  const {
    shouldBlockClick,
    gesture,
    phase: gesturePhase,
    activeGesture,
    clearInteraction,
    handleCardPointerDown,
    handleEnemyClick,
    handleAllyClick,
    handleAssistantClick,
    handleArenaClick,
  } = useBattleCardInteraction({
    battle,
    endingTurn,
    enabled:
      battle.status === 'ongoing' &&
      !battle.pendingHandChoice &&
      !coopMyEnded &&
      player.hp > 0 &&
      pileView === null &&
      !showSettings &&
      !showRelics &&
      !showMapPreview,
    selectedEnemyUid,
    onSelectEnemy: (uid) => setSelectedEnemyUid(uid),
    onBeforePlay: (inst, ox, oy) => spawnFlyingCard(inst, ox, oy),
    onPlayCard: (uid, targetEnemyUid, targetAllySlot, targetAssistantSlot) =>
      onPlayCard(uid, targetEnemyUid, targetAllySlot, targetAssistantSlot),
    isAllyTargetable,
    isAssistantTargetable,
    getHandBandRect: () => handZoneRef.current?.getBoundingClientRect() ?? null,
    getHandVisualTop: () => {
      const r = handZoneRef.current?.getBoundingClientRect();
      if (!r) return null;
      const vt = fanVisualTopRef.current;
      return vt > 0 ? r.bottom - vt : r.top;
    },
  });

  useEffect(() => {
    if (
      battle.status !== 'ongoing' ||
      battle.pendingHandChoice ||
      pileView !== null ||
      showSettings ||
      showRelics ||
      showMapPreview
    ) {
      clearInteraction();
    }
  }, [battle.status, battle.pendingHandChoice, pileView, showSettings, showRelics, showMapPreview, clearInteraction]);

  const draggedCardForRender = activeGesture
    ? player.hand.find((c) => c.uid === activeGesture.cardUid) ?? null
    : null;

  const sleepMs = (ms: number) =>
    new Promise<void>((resolve) => {
      window.setTimeout(resolve, ms);
    });

  const handleEndTurnClick = async () => {
    if (coop) {
      if (battle.status !== 'ongoing' || battle.pendingHandChoice || player.hp <= 0) return;
      clearInteraction();
      setHoveredIdx(null);
      coop.onToggleEndTurn();
      return;
    }
    if (endingTurn || battle.status !== 'ongoing' || battle.pendingHandChoice) return;
    setEndingTurn(true);
    clearInteraction();
    setHoveredIdx(null);

    const retainAll = player.retainHandThisTurn || player.powers.infiniteContextHandMax > 0;
    const discardables = player.hand.filter((c) => !(retainAll || resolveCard(c).retain));
    discardables.forEach((c, idx) => {
      const sx = window.innerWidth * 0.54 + (idx - (discardables.length - 1) / 2) * 86;
      const sy = window.innerHeight - 135;
      spawnFlyingCard(c, sx, sy, idx * 34);
    });
    if (discardables.length > 0) {
      window.setTimeout(() => {
        if (!mountedRef.current) return;
        setDiscardPilePulse('gold');
        window.setTimeout(() => mountedRef.current && setDiscardPilePulse('none'), 380);
      }, 250);
    }

    // Sequential Enemy Resolution Path (one enemy acts at a time with wind-up, impact, & breathing beat!)
    if (onBeginEndTurn && onStepEnemyTurn && onFinishEnemyPhase) {
      await sleepMs(discardables.length > 0 ? 240 : 40);
      if (!mountedRef.current) return;

      onBeginEndTurn();
      await sleepMs(160);
      if (!mountedRef.current) return;

      if (battleRef.current.status !== 'ongoing') {
        setEndingTurn(false);
        return;
      }

      const enemyQueue = battleRef.current.enemies.filter((e) => e.alive).map((e) => e.uid);
      if (enemyQueue.length > 0) {
        triggerTurnBanner(
          'ENEMY PHASE',
          locale === 'en' ? 'HOSTILE ACTION' : '敌方行动阶段',
          '#E04832'
        );
        await sleepMs(180);
      }

      for (const enemyUid of enemyQueue) {
        if (!mountedRef.current || battleRef.current.status !== 'ongoing') break;
        const curEnemy = battleRef.current.enemies.find((e) => e.uid === enemyUid);
        if (!curEnemy || !curEnemy.alive) continue;

        const intentType = curEnemy.currentIntent.type;
        const anim: EnemyActionAnim =
          intentType === 'multi_attack'
            ? 'multi_attack'
            : intentType === 'defend'
              ? 'defend'
              : intentType === 'overclock'
                ? 'charge'
                : 'attack';

        // Wind-up spotlight on THIS enemy
        setActingEnemy({ uid: enemyUid, anim });
        await sleepMs(175);
        if (!mountedRef.current || battleRef.current.status !== 'ongoing') break;

        // Impact frame: resolve THIS enemy's exact damage/armor/card-injections!
        onStepEnemyTurn(enemyUid);
        await sleepMs(intentType === 'multi_attack' ? 460 : 350);
        if (!mountedRef.current) return;

        setActingEnemy(null);
        if (battleRef.current.status !== 'ongoing') break;
        await sleepMs(90);
      }

      if (!mountedRef.current) return;
      setActingEnemy(null);

      if (battleRef.current.status === 'ongoing') {
        const nextTurnNum = battleRef.current.turn + 1;
        onFinishEnemyPhase();
        triggerTurnBanner(
          `TURN ${String(nextTurnNum).padStart(2, '0')}`,
          locale === 'en' ? 'YOUR TURN' : '玩家回合',
          '#F0BE00'
        );
      }
      setEndingTurn(false);
      return;
    }

    // Legacy fallback if sequential callbacks aren't supplied
    const lungeDelay = discardables.length > 0 ? 270 : 40;
    window.setTimeout(() => {
      if (livingEnemies[0]) {
        setActingEnemy({ uid: livingEnemies[0].uid, anim: 'attack' });
      }
    }, lungeDelay);

    window.setTimeout(() => {
      setActingEnemy(null);
      onEndTurn();
      setEndingTurn(false);
    }, lungeDelay + 260);
  };

  const activePile: CardInstance[] =
    pileView === 'draw'
      ? player.drawPile
      : pileView === 'discard'
        ? player.discardPile
        : pileView === 'exhaust'
          ? player.exhaustPile
          : pileView === 'deck'
            ? fullDeck
            : [];

  // Build active turn/defense status counters (compact chamfered card-art squares with white-on-black numbers!)
  const isEn = locale === 'en';
  const counterSources = player.counterCardSources ?? {};
  const mechanicBadges: {
    key: string;
    value: string;
    cornerTag?: string;
    title: string;
    category?: string;
    description: string;
    liveNote?: string;
    accentColor: string;
    strokeColor?: string;
    artCardId?: string;
    artMotif: ArtMotif;
    dimmed?: boolean;
  }[] = [];
  const carriedThink = player.carriedThinkPlaysFromPrevTurn ?? 0;
  const effectiveThinkPlays = getEffectiveThinkPlayCount(player);
  const isDeepSeek = player.characterId === 'deepseek';
  const hasThinkSynergy =
    isDeepSeek ||
    carriedThink > 0 ||
    player.powers.thinkThresholdReduce > 0 ||
    player.powers.thinkEndTurnAllDmg > 0;
  const hasZeroSynergy =
    isDeepSeek ||
    player.powers.zeroCostDmg > 0 ||
    player.powers.zeroCostBlock > 0 ||
    player.powers.zeroCostDrawEvery2 > 0 ||
    player.powers.zeroCostDrawEvery3 > 0 ||
    player.powers.firstZeroDouble > 0;

  // GPT-chan real-time Star Aspects & Futures queue (evaluated cleanly on current hand)
  const handAspectStatus = evaluateHandAspects(player, getCardEffectiveCost);
  const futuresQueue = player.futuresQueue ?? [];

  if (player.characterId === 'gpt') {
    const aspectTiles: Array<{
      key: string;
      tag: string;
      value: string;
      ready: boolean;
      color: string;
      title: string;
      description: string;
      artCardId: string;
      artMotif: ArtMotif;
    }> = [
      {
        key: 'gpt_aspect_luna',
        tag: isEn ? 'L' : '月',
        value: `${handAspectStatus.distinctRarities}/${handAspectStatus.threshold}`,
        ready: handAspectStatus.lunaReady,
        color: '#4338CA',
        title: isEn ? 'Luna (Distinct Rarities)' : '月相 · 稀有度',
        description: isEn
          ? `Hand has ${handAspectStatus.distinctRarities} distinct rarities (need ${handAspectStatus.threshold}).`
          : `当前手牌包含 ${handAspectStatus.distinctRarities} 种不同稀有度（门槛 ${handAspectStatus.threshold} 种）。`,
        artCardId: 'gpt_glimmer_luna',
        artMotif: 'shield',
      },
      {
        key: 'gpt_aspect_terra',
        tag: isEn ? 'T' : '地',
        value: `${handAspectStatus.distinctKinds}/${handAspectStatus.threshold}`,
        ready: handAspectStatus.terraReady,
        color: '#15803D',
        title: isEn ? 'Terra (Distinct Types)' : '地相 · 卡牌类型',
        description: isEn
          ? `Hand has ${handAspectStatus.distinctKinds} distinct card types (need ${handAspectStatus.threshold}).`
          : `当前手牌包含 ${handAspectStatus.distinctKinds} 种不同卡牌类型（门槛 ${handAspectStatus.threshold} 种）。`,
        artCardId: 'gpt_glimmer_terra',
        artMotif: 'compass',
      },
      {
        key: 'gpt_aspect_sol',
        tag: isEn ? 'S' : '日',
        value: `${handAspectStatus.distinctCosts}/${handAspectStatus.threshold}`,
        ready: handAspectStatus.solReady,
        color: '#D97706',
        title: isEn ? 'Sol (Distinct Costs)' : '日相 · 费用',
        description: isEn
          ? `Hand has ${handAspectStatus.distinctCosts} distinct effective costs (need ${handAspectStatus.threshold}).`
          : `当前手牌包含 ${handAspectStatus.distinctCosts} 种不同当前费用（门槛 ${handAspectStatus.threshold} 种）。`,
        artCardId: 'gpt_glimmer_sol',
        artMotif: 'spark',
      },
      {
        key: 'gpt_aspect_astra',
        tag: isEn ? 'A' : '星',
        value: handAspectStatus.astraReady ? '★' : `${handAspectStatus.litCount}/3`,
        ready: handAspectStatus.astraReady,
        color: '#7C3AED',
        title: isEn ? 'Astra (All Aspects)' : '群星 · 全象共鸣',
        description: isEn
          ? `Luna / Terra / Sol lit: ${handAspectStatus.litCount}/3 (Polyastra fills at most 1 missing aspect).`
          : `当前已点亮月/地/日：${handAspectStatus.litCount}/3（全星相至多补足 1 种缺口）。`,
        artCardId: 'gpt_astra_align',
        artMotif: 'prism',
      },
    ];
    for (const a of aspectTiles) {
      mechanicBadges.push({
        key: a.key,
        value: a.value,
        cornerTag: a.tag,
        title: a.title,
        category: isEn ? 'ASPECT' : '星象',
        description: a.description,
        liveNote: a.ready ? (isEn ? 'ACTIVE' : '已点亮') : (isEn ? 'INACTIVE' : '未达成'),
        accentColor: a.ready ? a.color : '#64748B',
        strokeColor: a.ready ? a.color : '#181A1F',
        artCardId: a.artCardId,
        artMotif: a.artMotif,
        dimmed: !a.ready,
      });
    }
    if ((player.resetCountBattle ?? 0) > 0) {
      mechanicBadges.push({
        key: 'gpt_resets',
        value: `${player.resetCountBattle}`,
        cornerTag: isEn ? 'RS' : '重',
        title: isEn ? 'Resets This Battle' : '本场重置次数',
        category: isEn ? 'GPT' : '重置',
        description: isEn
          ? `Triggered Reset ${player.resetCountBattle} time(s) this battle.`
          : `本场战斗已触发 ${player.resetCountBattle} 次「重置」。`,
        accentColor: '#EA580C',
        strokeColor: '#181A1F',
        artCardId: 'gpt_quick_reset_btn',
        artMotif: 'hourglass',
      });
    }
    if (player.retainBlockThisTurn && !player.powers.gptBarricade) {
      mechanicBadges.push({
        key: 'gpt_retain_block',
        value: '1T',
        cornerTag: isEn ? 'BK' : '留甲',
        title: isEn ? 'Armor Retained' : '护甲保留',
        category: isEn ? 'DEF' : '防御',
        description: isEn
          ? 'Your Armor will not reset at the end of this turn.'
          : '本回合结束时你的护甲不会清空。',
        accentColor: '#4338CA',
        strokeColor: '#4338CA',
        artCardId: 'gpt_scale_buffer',
        artMotif: 'shield',
      });
    }
    if (player.catchDamageActiveThisTurn) {
      mechanicBadges.push({
        key: 'gpt_catch',
        value: '½',
        cornerTag: isEn ? 'CT' : '接',
        title: isEn ? 'Catch You Firmly' : '稳稳接住',
        category: isEn ? 'DEF' : '防御',
        description: isEn
          ? 'Incoming attack damage is halved this turn; mitigated damage becomes Futures (1) Armor.'
          : '本回合敌方攻击伤害减半，减免伤害将在下回合通过「期货 (1)」转化为护甲。',
        accentColor: '#0D9488',
        strokeColor: '#0D9488',
        artCardId: 'gpt_catch_you_firmly',
        artMotif: 'guardrail_wall',
      });
    }
  }

  // Claude-chan status counters (书童 / 拆书 / 临时效果)
  if (player.characterId === 'claude' || (player.assistants?.length ?? 0) > 0) {
    const maxSlots = getMaxAssistantSlots(player);
    mechanicBadges.push({
      key: 'claude_assistants',
      value: `${player.assistants?.length ?? 0}/${maxSlots}`,
      cornerTag: isEn ? 'AS' : '童',
      title: isEn ? 'Assistants' : '书童槽位',
      category: isEn ? 'CLAUDE' : '书童',
      description: isEn
        ? 'Chibi Assistants act left-to-right at end of turn. Drag/click Elixirs onto them to feed!'
        : 'Q版书童在回合末从左到右行动；将「原液」拖/点到书童身上即可投喂强化！',
      accentColor: '#EA580C',
      strokeColor: '#EA580C',
      artCardId: 'claude_origami_assistant',
      artMotif: 'pages',
    });
    if ((player.shredCountBattle ?? 0) > 0) {
      mechanicBadges.push({
        key: 'claude_shreds',
        value: `${player.shredCountBattle}`,
        cornerTag: isEn ? 'SH' : '拆',
        title: isEn ? 'Shredded Cards' : '累计拆书',
        category: isEn ? 'CLAUDE' : '拆书',
        description: isEn
          ? `Cards Shredded this battle: ${player.shredCountBattle}. Powers Piracy Backlash & Final Verdict.`
          : `本场战斗已拆书 ${player.shredCountBattle} 张，强化「盗版抓包反噬」与「十五亿版权终审」。`,
        accentColor: '#B45309',
        strokeColor: '#B45309',
        artCardId: 'claude_hydraulic_cut',
        artMotif: 'book_tea',
      });
    }
    if (player.powers.claudeLongShelfBonus > 0) {
      const bonus = getLongShelfBonus(player);
      mechanicBadges.push({
        key: 'claude_long_shelf',
        value: `+${bonus}`,
        cornerTag: isEn ? 'LC' : '架',
        title: isEn ? 'Long-Context Shelf' : '超长上下文书架',
        category: isEn ? 'POWER' : '能力',
        description: isEn
          ? `Hand limit 12. Current bonus: +${bonus} damage & Armor (max +6).`
          : `手牌上限 12。当前超出 5 张奖励：全牌伤甲 +${bonus}（上限 +6）。`,
        accentColor: '#7C3AED',
        strokeColor: '#7C3AED',
        artCardId: 'claude_long_shelf',
        artMotif: 'server_cluster',
      });
    }
    if (player.fullBanImmuneThisTurn) {
      mechanicBadges.push({
        key: 'claude_full_ban_immune',
        value: isEn ? 'IMM' : '免',
        title: isEn ? 'Total Ban Immunity' : '全面封禁免疫',
        category: isEn ? 'BAN' : '封号',
        description: isEn ? 'Immune to direct enemy intent damage this turn.' : '本回合免疫所有敌方意图直接伤害。',
        accentColor: '#991B1B',
        strokeColor: '#991B1B',
        artCardId: 'claude_full_ban_decree',
        artMotif: 'guardrail_wall',
      });
    }
    if (player.noClaudeReflectThisTurn) {
      mechanicBadges.push({
        key: 'claude_no_claude_reflect',
        value: isEn ? 'REF' : '反',
        title: isEn ? 'License: No Claude' : '禁 Claude 反弹',
        category: isEn ? 'BAN' : '封号',
        description: isEn ? 'Reflects enemy elements, status cards & 2nd+ attack hits.' : '反弹敌人元素、状态牌及多段攻击第 2 段起伤害。',
        accentColor: '#DC2626',
        strokeColor: '#DC2626',
        artCardId: 'claude_no_claude_license',
        artMotif: 'glitch',
      });
    }
    if (player.blissNextDoubleArmed) {
      mechanicBadges.push({
        key: 'claude_bliss_armed',
        value: '×2',
        title: isEn ? 'Bliss Spiral Ready' : '极乐螺旋就绪',
        category: isEn ? 'SPIRAL' : '悟道',
        description: isEn ? 'Next non-Elixir card triggers twice!' : '下一张非原液牌额外触发 1 次！',
        accentColor: '#9333EA',
        strokeColor: '#9333EA',
        artCardId: 'claude_bliss_spiral_state',
        artMotif: 'knot',
      });
    }
  }

  // Gemini-chan status counters (可配对对数 / 催化活性 / 稳定护膜 / 引燃次数 / 临时状态)
  if (player.characterId === 'gemini') {
    const gemPlan = planGeminiIgnitionPairs(player.hand, player);
    if (gemPlan.pairs.length > 0) {
      const span = gemPlan.intervalIndices.length;
      const mid = gemPlan.sandwichIndices.length;
      mechanicBadges.push({
        key: 'gemini_pairs_ready',
        value: `${span}`,
        title: isEn ? 'Ignite Ready' : '可引燃区间',
        category: isEn ? 'IGNITE' : '可引燃',
        description: isEn
          ? `Closest pair span: ${span} card(s) (${mid} sandwiched).`
          : `最近可引燃区间 ${span} 张（含夹心区 ${mid} 张，惰性牌不受影响）。`,
        accentColor: '#EA580C',
        strokeColor: '#EA580C',
        artCardId: 'gemini_twin_spark',
        artMotif: 'prism',
      });
    }
    if ((player.geminiCatalystStacks ?? 0) > 0) {
      const mult = player.geminiCatalystMult ?? 2;
      mechanicBadges.push({
        key: 'gemini_catalyst',
        value: `×${mult}·${player.geminiCatalystStacks}`,
        title: isEn ? 'Catalyst Active' : '催化活性',
        category: isEn ? 'CATALYST' : '催化',
        description: isEn
          ? `Next successful Ignite scales damage, Armor & draw by ×${mult}.`
          : `下一次成功「引燃」收益倍率 ×${mult}（剩余 ${player.geminiCatalystStacks} 层）。`,
        accentColor: '#D97706',
        strokeColor: '#D97706',
        artCardId: 'gemini_reagent_catalyst',
        artMotif: 'spark',
      });
    }
    if ((player.geminiStabilizeStacks ?? 0) > 0) {
      mechanicBadges.push({
        key: 'gemini_stabilizer',
        value: `${player.geminiStabilizeStacks}`,
        title: isEn ? 'Stabilize Membrane' : '稳定护膜',
        category: isEn ? 'MEMBRANE' : '护膜',
        description: isEn
          ? 'Next Ignite ignores all negative reaction costs.'
          : `下一次成功「引燃」完全免疫全部负面代价（剩余 ${player.geminiStabilizeStacks} 层）。`,
        accentColor: '#4F46E5',
        strokeColor: '#4F46E5',
        artCardId: 'gemini_reagent_stabilizer',
        artMotif: 'shield',
      });
    }
    if ((player.geminiIgniteCountBattle ?? 0) > 0) {
      mechanicBadges.push({
        key: 'gemini_ignite_cnt',
        value: `${player.geminiIgniteCountBattle}`,
        title: isEn ? 'Ignites This Battle' : '本场引燃次数',
        category: isEn ? 'GEMINI' : '炼金',
        description: isEn
          ? `Triggered ${player.geminiIgniteCountBattle} successful Ignite(s) this battle.`
          : `本场战斗已累计成功触发 ${player.geminiIgniteCountBattle} 次「引燃」。`,
        accentColor: '#7C3AED',
        strokeColor: '#7C3AED',
        artCardId: 'gemini_carbon_blade',
        artMotif: 'zero_core',
      });
    }
    if (player.geminiCarbonSkeletonThisTurn) {
      mechanicBadges.push({
        key: 'gemini_carbon_active',
        value: 'C',
        title: isEn ? 'Carbon Frame' : '碳基万能骨架',
        category: isEn ? 'ACTIVE' : '生效',
        description: isEn
          ? 'All non-Ignite cards count as Oxidize, Reduce & Inert this turn.'
          : '本回合所有非引燃牌同时视为氧化、还原与惰性。',
        accentColor: '#0F766E',
        strokeColor: '#0F766E',
        artCardId: 'gemini_carbon_skeleton',
        artMotif: 'zero_core',
      });
    }
    if ((player.geminiZeroHitObserveLeft ?? 0) > 0) {
      mechanicBadges.push({
        key: 'gemini_abs_zero',
        value: `${player.geminiZeroHitObserveLeft}`,
        title: isEn ? 'Absolute Zero' : '满壳层绝对零度',
        category: isEn ? 'OBSERVE' : '受击',
        description: isEn
          ? `Next ${player.geminiZeroHitObserveLeft} enemy hit(s) trigger all Excitation Inert cards.`
          : `下 ${player.geminiZeroHitObserveLeft} 次受击触发全部手牌「激发」。`,
        accentColor: '#0284C7',
        strokeColor: '#0284C7',
        artCardId: 'gemini_absolute_zero',
        artMotif: 'guardrail_wall',
      });
    }
    if (player.powers.geminiInfiniteContextNoDiscard) {
      mechanicBadges.push({
        key: 'gemini_no_discard',
        value: '12',
        title: isEn ? 'Infinite Context' : '无限大胃袋',
        category: isEn ? 'HAND' : '永留',
        description: isEn
          ? 'Hand Limit 12; cards are no longer discarded at end of turn.'
          : '手牌上限 12，回合末不再自动弃置手牌。',
        accentColor: '#6D28D9',
        strokeColor: '#6D28D9',
        artCardId: 'gemini_infinite_stomach',
        artMotif: 'server_cluster',
      });
    }
  }

  futuresQueue.forEach((fc, idx) => {
    mechanicBadges.push({
      key: `fut_${fc.id}`,
      value: `${fc.countdown}T`,
      cornerTag: fc.resolveTwice ? (isEn ? 'F×2' : '期×2') : (isEn ? 'FUT' : '期'),
      title: fc.sourceName,
      category: isEn ? `FUTURE ${idx + 1}/6` : `期货 ${idx + 1}/6`,
      description: formatFutureSummary(fc, isEn ? 'en' : 'zh-CN'),
      liveNote: isEn
        ? `Resolves in ${fc.countdown} turn(s)${fc.resolveTwice ? ' · Triggers ×2' : ''}`
        : `${fc.countdown} 回合后兑现${fc.resolveTwice ? ' · 触发 ×2' : ''}`,
      accentColor: fc.countdown <= 1 ? '#F59E0B' : '#D97706',
      strokeColor: '#F0BE00',
      artCardId: fc.sourceDefId ?? 'gpt_coming_weeks',
      artMotif: 'hourglass',
    });
  });

  if (hasThinkSynergy) {
    mechanicBadges.push({
      key: 'played',
      value:
        carriedThink > 0
          ? `${player.cardsPlayedThisTurn}+${carriedThink}`
          : `${player.cardsPlayedThisTurn}`,
      title: ui.battle.playedTitle,
      category: kwDeepThought,
      description:
        carriedThink > 0
          ? ui.battle.playedCarriedDesc(player.cardsPlayedThisTurn, carriedThink)
          : ui.battle.playedDesc(player.cardsPlayedThisTurn),
      accentColor: effectiveThinkPlays >= 2 ? '#3B82F6' : '#94A3B8',
      artCardId: 'ds_r1_think',
      artMotif: 'hourglass',
    });
  }
  if (player.zeroCostPlayedThisTurn > 0 && hasZeroSynergy) {
    mechanicBadges.push({
      key: 'zturn',
      value: `${player.zeroCostPlayedThisTurn}`,
      title: ui.battle.zeroTurnTitle,
      category: ui.battle.zeroTurnCat,
      description: ui.battle.zeroTurnDesc(player.zeroCostPlayedThisTurn),
      accentColor: '#F0BE00',
      artMotif: 'zero_core',
    });
  }
  if (player.openSourceCount > 0) {
    mechanicBadges.push({
      key: 'os',
      value: `${player.openSourceCount}`,
      title: ui.battle.openCountTitle,
      category: kwOpenSource,
      description: ui.battle.openCountDesc(player.openSourceCount),
      accentColor: '#0EA5E9',
      artCardId: 'ds_mit_license',
      artMotif: 'lora_branch',
    });
  }
  if (player.openSourceAllHandDiscountTurn || player.openSourceNoConsumeTurn) {
    mechanicBadges.push({
      key: 'prom',
      value: '∞',
      title: ui.battle.prometheusTitle,
      category: ui.battle.catThisTurn,
      description: ui.battle.singularityPureDesc,
      accentColor: '#EA580C',
      artCardId: counterSources.prom ?? 'ds_open_singularity',
      artMotif: 'spark',
    });
  } else if (player.openSourceTurnDmg > 0) {
    mechanicBadges.push({
      key: 'prom',
      value: `${player.openSourceTurnDmg}`,
      title: ui.battle.prometheusTitle,
      category: ui.battle.catThisTurn,
      description: ui.battle.prometheusDesc(player.openSourceTurnDmg),
      accentColor: '#EA580C',
      artCardId: counterSources.prom ?? 'ds_prometheus',
      artMotif: 'spark',
    });
  }
  if (player.negateHits > 0) {
    mechanicBadges.push({
      key: 'neg',
      value: `${player.negateHits}`,
      title: ui.battle.guardrailTitle,
      category: ui.battle.catDefense,
      description: ui.battle.guardrailDesc(player.negateHits),
      accentColor: '#10B981',
      artCardId: counterSources.neg,
      artMotif: 'guardrail_wall',
    });
  }
  if (player.damageCapThisTurn !== null) {
    mechanicBadges.push({
      key: 'cap',
      value: `≤${player.damageCapThisTurn}`,
      title: ui.battle.capTitle,
      category: ui.battle.catDefense,
      description: ui.battle.capDesc(player.damageCapThisTurn),
      accentColor: '#14B8A6',
      artCardId: counterSources.cap ?? 'ds_sandbox_cap',
      artMotif: 'shield',
    });
  }
  if (player.halveDamageTurns > 0) {
    mechanicBadges.push({
      key: 'half',
      value: `${player.halveDamageTurns}`,
      title: ui.battle.halveTitle,
      category: ui.battle.catDefense,
      description: ui.battle.halveDesc(player.halveDamageTurns),
      accentColor: '#8B5CF6',
      artCardId: counterSources.half,
      artMotif: 'shield',
    });
  }
  if (player.thornsThisTurn > 0) {
    mechanicBadges.push({
      key: 'th',
      value: `${player.thornsThisTurn}`,
      title: ui.battle.counterTitle,
      category: ui.battle.catDefense,
      description: ui.battle.counterDesc(player.thornsThisTurn),
      accentColor: '#D97706',
      artCardId: counterSources.th,
      artMotif: 'counter_prism',
    });
  }
  if (player.zeroCostOnesThisTurn) {
    mechanicBadges.push({
      key: 'z1',
      value: '0',
      title: ui.battle.onesZeroTitle,
      category: ui.battle.catThisTurn,
      description: ui.battle.onesZeroDesc,
      accentColor: '#F0BE00',
      artCardId: counterSources.z1 ?? 'ds_cheap_api',
      artMotif: 'zero_core',
    });
  }
  if (player.allCardsZeroThisTurn) {
    mechanicBadges.push({
      key: 'zall',
      value: '0',
      title: ui.battle.allZeroTitle,
      category: ui.battle.catThisTurn,
      description: ui.battle.allZeroDesc,
      accentColor: '#F43F5E',
      artCardId: counterSources.zall ?? 'myth_free_compute_ticket',
      artMotif: 'zero_core',
    });
  }
  if (player.drawCostReduceThisTurn > 0) {
    mechanicBadges.push({
      key: 'dc',
      value: `-${player.drawCostReduceThisTurn}`,
      title: ui.battle.drawDiscountTitle,
      category: ui.battle.catThisTurn,
      description: ui.battle.drawDiscountDesc(player.drawCostReduceThisTurn),
      accentColor: '#F0BE00',
      artCardId: counterSources.dc,
      artMotif: 'pages',
    });
  }
  if (player.hotReloadDrawThisTurn > 0) {
    mechanicBadges.push({
      key: 'hr',
      value: `+${player.hotReloadDrawThisTurn}`,
      title: ui.battle.hotReloadTitle,
      category: ui.battle.catThisTurn,
      description: ui.battle.hotReloadDesc(player.hotReloadDrawThisTurn),
      accentColor: '#EA580C',
      artCardId: counterSources.hr ?? 'ds_hot_reload_loop',
      artMotif: 'circuit',
    });
  }
  if (player.nextCardDouble > 0) {
    const persistentNextDouble = Math.max(
      0,
      player.nextCardDouble - (player.nextCardDoubleTurnScoped ?? 0)
    );
    mechanicBadges.push({
      key: 'dbl',
      value: `×${player.nextCardDouble}`,
      title: persistentNextDouble > 0 ? ui.battle.doublePersistentTitle : ui.battle.doubleTitle,
      category: persistentNextDouble > 0 ? ui.battle.catPersistent : ui.battle.catThisTurn,
      description: player.nextCardFree
        ? ui.battle.doubleFreeDesc(player.nextCardDouble)
        : ui.battle.doubleDesc(player.nextCardDouble),
      accentColor: '#E04832',
      artCardId:
        (persistentNextDouble > 0
          ? counterSources.dblPersist ?? counterSources.dbl
          : counterSources.dbl) ?? 'ds_double_inference',
      artMotif: 'spark',
    });
  }

  if ((player.overclock ?? 0) > 0) {
    mechanicBadges.push({
      key: 'oc',
      value: `+${player.overclock}`,
      cornerTag: isEn ? 'OC' : '过',
      title: isEn ? 'Overclock' : '过载',
      category: isEn ? 'Offense' : '攻击增益',
      description: isEn
        ? `All attacks deal +${player.overclock} damage.`
        : `所有攻击牌伤害固定 +${player.overclock}。`,
      accentColor: '#EA580C',
      artCardId: 'neu_benchmark_spike',
      artMotif: 'spark',
    });
  }

  // Fold player debuffs / elemental stacks into the unified chamfered counter rail
  if ((player.dotStacks ?? 0) > 0) {
    mechanicBadges.push({
      key: 'p_dot',
      value: `${player.dotStacks}`,
      cornerTag: isEn ? 'LK' : '漏',
      title: isEn ? 'Memory Leak' : '泄漏',
      category: isEn ? 'DEBUFF' : '异常',
      description: isEn
        ? `Takes ${player.dotStacks} damage at turn end.`
        : `回合结束时受到 ${player.dotStacks} 点泄漏伤害。`,
      accentColor: '#9A3412',
      strokeColor: '#E04832',
      artCardId: 'neu_gpu_overheat',
      artMotif: 'glitch',
    });
  }
  if ((player.tempMaxHpLoss ?? 0) > 0) {
    mechanicBadges.push({
      key: 'p_maxhp',
      value: `-${player.tempMaxHpLoss}`,
      cornerTag: isEn ? 'MH' : '血',
      title: isEn ? 'Max HP Reduced' : '血上限削减',
      category: isEn ? 'DEBUFF' : '异常',
      description: isEn
        ? `Temporary Max HP loss: -${player.tempMaxHpLoss}.`
        : `临时最大生命值降低 ${player.tempMaxHpLoss}。`,
      accentColor: '#475569',
      strokeColor: '#E04832',
      artCardId: 'blackwall_shard_token',
      artMotif: 'shield',
    });
  }
  if ((player.mutedRelics?.length ?? 0) > 0) {
    mechanicBadges.push({
      key: 'p_muted',
      value: `×${player.mutedRelics!.length}`,
      cornerTag: isEn ? 'MT' : '静',
      title: isEn ? 'Muted Plugins' : '静音插件',
      category: isEn ? 'DEBUFF' : '异常',
      description: isEn
        ? `${player.mutedRelics!.length} plugin(s) temporarily disabled.`
        : `当前有 ${player.mutedRelics!.length} 件插件被暂时静音。`,
      accentColor: '#475569',
      strokeColor: '#E04832',
      artCardId: 'rate_limit_block',
      artMotif: 'knot',
    });
  }
  (['thermal', 'cryo', 'volt', 'entropy'] as const).forEach((el) => {
    const t = player.elements?.[el] ?? 0;
    if (t <= 0) return;
    const meta =
      el === 'thermal'
        ? { ic: '🔥', lbl: isEn ? 'Overheat' : '过热', bg: '#DC2626', stroke: '#DC2626', card: 'neu_gpu_overheat', d: isEn ? 'Next X hits taken +50%' : '下X次受到的伤害 +50%' }
        : el === 'cryo'
          ? { ic: '❄️', lbl: isEn ? 'Freeze' : '冰冻', bg: '#0284C7', stroke: '#0284C7', card: 'neu_liquid_nitrogen', d: isEn ? 'Next X hits dealt -50%' : '下X次造成的伤害 -50%' }
          : el === 'volt'
            ? { ic: '⚡', lbl: isEn ? 'Shock' : '触电', bg: '#FACC15', stroke: '#CA8A04', card: 'neu_high_volt_arc', d: isEn ? 'Next X armor gains -50%' : '下X次获得的护甲 -50%' }
            : { ic: '☣️', lbl: isEn ? 'Virus' : '病毒', bg: '#15803D', stroke: '#15803D', card: 'neu_prompt_virus', d: isEn ? 'Next X effects: 50% chance to fizzle' : '下X次效果有 50% 概率丢失' };
    mechanicBadges.push({
      key: `p_el_${el}`,
      value: t >= 50 ? '∞' : `${t}`,
      cornerTag: meta.ic,
      title: meta.lbl,
      category: isEn ? 'DEBUFF' : '异常',
      description: meta.d,
      accentColor: meta.bg,
      strokeColor: meta.stroke,
      artCardId: meta.card,
      artMotif: 'spark',
    });
  });

  // Collect ALL active Power cards currently running on the ally for iconic hoverable badges
  const activePowers = getActivePlayerPowers(player, locale);

  const layoutMode: 'desktop' | 'compact-portrait' | 'compact-landscape' = !isCompact
    ? 'desktop'
    : compactLandscape
      ? 'compact-landscape'
      : 'compact-portrait';
  const handCount = player.hand.length;
  const leftReserve = isCompact ? 10 : layoutW >= 1280 ? 210 : (coop ? 205 : 175);
  const rightReserve = isCompact ? 10 : layoutW >= 1280 ? 335 : 310;
  const coopPortraitWithTeam = Boolean(
    isCompact && !compactLandscape && coop && coopTeammates.length > 0
  );
  const handBoxCssHeight = isCompact
    ? Math.round(
        Math.max(
          150,
          Math.min(
            236,
            viewportH * (coopPortraitWithTeam && viewportH < 700 ? 0.25 : viewportH < 700 ? 0.29 : 0.28)
          )
        )
      )
    : Math.round(
        Math.max(
          220,
          Math.min(
            battleStage.isScaled ? 296 : 348,
            layoutH * (battleStage.isScaled ? 0.41 : 0.39)
          )
        )
      );
  const handLeftPx = isCompact ? 10 : leftReserve;
  const handRightPx = isCompact ? 10 : rightReserve;
  const fanAvailableW = Math.max(120, layoutW - handLeftPx - handRightPx);
  const desktopBasePreferredScale =
    layoutW >= 1360 ? 0.84 : layoutW >= 1080 ? 0.76 : 0.66;
  const desktopPreferredScale =
    handCount >= 8
      ? Math.min(desktopBasePreferredScale, 0.7)
      : handCount >= 6
        ? Math.min(desktopBasePreferredScale, 0.78)
        : desktopBasePreferredScale;
  const fanLayout = computeHandFanLayout({
    count: handCount,
    availableWidth: fanAvailableW,
    availableHeight: handBoxCssHeight,
    mode: layoutMode,
    preferredScale: !isCompact ? desktopPreferredScale : undefined,
  });
  // Screen-space offset from hand-zone bottom to highest resting card visual top (for touch band checks)
  fanVisualTopRef.current = fanLayout.visualTopFromBottom * stageScale;

  const activeCard = activeGesture
    ? player.hand.find((c) => c.uid === activeGesture.cardUid) ?? null
    : null;
  const activeCardRaw = activeCard ? resolveCard(activeCard) : null;
  const activeResolved = activeCardRaw ? tCard(activeCardRaw) : null;
  const hoveredEnemyUid = activeGesture?.targetEnemyUid ?? null;
  const hoveredAllySlot = activeGesture?.targetAllySlot ?? null;
  const hoveredAssistantSlot = activeGesture?.targetAssistantSlot ?? null;
  const isTargetedAim = Boolean(
    activeCardRaw?.target === 'enemy' &&
      activeGesture &&
      (gesturePhase === 'dragging' || gesturePhase === 'aiming')
  );
  const isAllyTargetAim = Boolean(
    activeCardRaw?.target === 'ally' &&
      activeGesture &&
      (gesturePhase === 'dragging' || gesturePhase === 'aiming')
  );
  const isAssistantTargetAim = Boolean(
    (activeCardRaw?.target === 'assistant' || activeCardRaw?.canFeedAssistant) &&
      (player.assistants?.length ?? 0) > 0 &&
      activeGesture &&
      (gesturePhase === 'dragging' || gesturePhase === 'aiming')
  );
  const isAoeAim = Boolean(
    activeCardRaw?.target === 'all_enemies' &&
      activeGesture &&
      (gesturePhase === 'aiming' || (gesturePhase === 'dragging' && activeGesture.inCastZone))
  );
  const statusStripTopCss = `calc(${compactLandscape ? 38 : 44}px + env(safe-area-inset-top, 0px))`;
  // Compact player HUD strip geometry (anchored directly above hand fan in portrait; above-left of fan on landscape).
  const hudStripHeightPx = compactLandscape ? 60 : 72;
  const hudStripWidthPx = compactLandscape ? 236 : Math.max(220, viewportW - 16);
  const hudStripLeftPx = 8;
  const fanBottomOffsetPx = compactLandscape ? 6 : 58;
  // Lock portrait HUD & enemy bottom to a stable ceiling derived from typical 1/3/5-card hands
  // so emptying the hand on End Turn NEVER shifts the avatar or enemies downward.
  const portraitFanAnchorPx = computeStableHandVisualTop({
    availableWidth: fanAvailableW,
    availableHeight: handBoxCssHeight,
    mode: 'compact-portrait',
    currentVisualTop: fanLayout.visualTopFromBottom,
  });
  const hudBottomOffsetPx = compactLandscape
    ? 60
    : fanBottomOffsetPx + portraitFanAnchorPx + 8;
  // Portrait co-op layout: team status bars sit between the enemy row and our own HUD.
  // Enemies move upward by the same reserve, and the FIFO queue clears the new strip.
  const compactTeammatesMoved = coopPortraitWithTeam;
  const compactTeammateStripHeightPx = 48;
  const compactTeammateStripGapPx = 8;
  const compactTeammateBottomPx = hudBottomOffsetPx + hudStripHeightPx + compactTeammateStripGapPx;
  const compactTeammateEnemyReservePx = compactTeammatesMoved
    ? compactTeammateStripHeightPx + compactTeammateStripGapPx
    : 0;
  const compactQueueBottomPx =
    hudBottomOffsetPx +
    hudStripHeightPx +
    8 +
    (compactTeammatesMoved ? compactTeammateStripHeightPx + compactTeammateStripGapPx : 0);
  // Portrait enemies sit low above the HUD; the sprite cap keeps the intent bar clear of the relic rail.
  const compactEnemyArea = computeCompactEnemyArea({
    viewportH,
    hudBottomOffsetPx,
    hudStripHeightPx,
    teammateReservePx: compactTeammateEnemyReservePx,
  });
  const visibleEnemies = battle.enemies.filter((e) => e.alive || dyingUntil[e.uid] !== undefined);
  const stableDesktopHandTopPx = computeStableHandVisualTop({
    availableWidth: fanAvailableW,
    availableHeight: handBoxCssHeight,
    mode: 'desktop',
    preferredScale: desktopBasePreferredScale,
    currentVisualTop: fanLayout.visualTopFromBottom,
  });
  const handFanTopStagePx = layoutH - desktopHandBottomPx - stableDesktopHandTopPx;
  const enemyLayout = computeBattleEnemyLayout({
    stageWidth: layoutW,
    stageHeight: layoutH,
    topReservePx: isShortDesktop ? 50 : 66,
    handFanTopPx: handFanTopStagePx,
    enemyCount: Math.max(1, visibleEnemies.length),
    hasBoss: visibleEnemies.some((e) => e.tier === 'boss'),
    hudBudgetPx: 124,
  });

  const avatarCrop =
    PORTRAIT_CROP[(run.characterId || 'deepseek') as keyof typeof PORTRAIT_CROP] ??
    PORTRAIT_CROP.deepseek;
  const unifiedStatusCounters = [
    ...mechanicBadges.map((b) => ({ kind: 'm' as const, b })),
    ...activePowers.map((pw) => ({ kind: 'p' as const, pw })),
  ];
  const handLimitInfo = getHandLimitInfo(player);
  const desktopCounterSize = getAdaptiveCounterSize(unifiedStatusCounters.length + 1, false);
  const mobileCounterSize = getAdaptiveCounterSize(unifiedStatusCounters.length + 1, true);

  // Single real hand-card lift/drag (no clones, no ghost slots): press and drag share identical scale & continuous offset.
  const COMPACT_PRESS_SCALE = 1.34;
  const DESKTOP_PRESS_SCALE = 1.18;
  const AIM_LIFT = isCompact ? 16 : 24;
  const AIM_SCALE = isCompact ? 1.14 : 1.15;
  const compactCardMotion = (g: { x: number; y: number; startX: number; startY: number }, targetedWithArrow: boolean) =>
    targetedWithArrow
      ? { dx: (g.x - g.startX) * 0.2, ty: -24 }
      : { dx: g.x - g.startX, ty: (g.y - g.startY) - 32 };
  const desktopCardMotion = (g: { x: number; y: number; startX: number; startY: number }, targetedWithArrow: boolean) =>
    targetedWithArrow
      ? { dx: (g.x - g.startX) * 0.25, ty: -32 }
      : { dx: g.x - g.startX, ty: (g.y - g.startY) - 32 };

  const activeCardIdx = activeGesture
    ? player.hand.findIndex((c) => c.uid === activeGesture.cardUid)
    : -1;
  const activeHandPos = activeCardIdx >= 0 ? fanLayout.cards[activeCardIdx] : null;
  const handRectForArrow = activeGesture ? handZoneRef.current?.getBoundingClientRect() ?? null : null;

  const arrowGeo =
    activeGesture && activeResolved
      ? computeArrowGeometry(
          handRectForArrow && activeHandPos
            ? (() => {
                const anchorX = handRectForArrow.left + handRectForArrow.width / 2 + activeHandPos.x * stageScale;
                const anchorBottomY = handRectForArrow.bottom - activeHandPos.bottom * stageScale;
                const targetedWithArrow =
                  activeCardRaw?.target === 'enemy' ||
                  activeCardRaw?.target === 'ally' ||
                  activeCardRaw?.target === 'assistant' ||
                  Boolean(activeCardRaw?.canFeedAssistant && hoveredAssistantSlot !== null);
                if (gesturePhase === 'dragging') {
                  const m = isCompact
                    ? compactCardMotion(activeGesture, targetedWithArrow)
                    : desktopCardMotion(activeGesture, targetedWithArrow);
                  const pressScale = isCompact ? COMPACT_PRESS_SCALE : DESKTOP_PRESS_SCALE;
                  const visualH = fanLayout.cardHeight * pressScale * stageScale;
                  const cx = anchorX + m.dx;
                  const topY = anchorBottomY + m.ty - visualH;
                  return { x: cx, y: topY, width: 0, height: 0 };
                }
                const visualH = fanLayout.cardHeight * AIM_SCALE * stageScale;
                const cx = anchorX;
                const topY = handRectForArrow.bottom - (activeHandPos.bottom + AIM_LIFT) * stageScale - visualH;
                return { x: cx, y: topY, width: 0, height: 0 };
              })()
            : {
                x: activeGesture.origin.x + activeGesture.origin.width / 2,
                y: activeGesture.origin.y,
                width: 0,
                height: 0,
              },
          { x: activeGesture.aimX, y: activeGesture.aimY }
        )
      : null;
  const arrowPath = arrowGeo
    ? `M ${arrowGeo.startX} ${arrowGeo.startY} Q ${arrowGeo.ctrlX} ${arrowGeo.ctrlY} ${arrowGeo.endX} ${arrowGeo.endY}`
    : '';
  const arrowHeadPoints = arrowGeo
    ? computeArrowHeadPoints(arrowGeo)
        .map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`)
        .join(' ')
    : '';
  const arrowAccent =
    activeCardRaw?.target === 'assistant' ||
    (activeCardRaw?.canFeedAssistant && hoveredAssistantSlot !== null)
      ? hoveredAssistantSlot !== null
        ? '#EA580C'
        : '#D97706'
      : activeCardRaw?.target === 'ally'
        ? hoveredAllySlot !== null
          ? COOP_SLOT_COLORS[hoveredAllySlot % COOP_SLOT_COLORS.length]
          : '#0F766E'
        : hoveredEnemyUid
          ? '#E04832'
          : '#181A1F';

  const drawDockButtonJsx = (
    <button
      type="button"
      ref={drawPileRef}
      data-dock-control="true"
      onClick={(e) => { e.stopPropagation(); setPileView('draw'); }}
      title={ui.battle.drawPileTooltip}
      className={`group relative flex cursor-pointer items-center transition-transform duration-150 hover:-translate-y-0.5 ${drawPilePulse === 'warn' ? 'animate-pile-pulse-warn' : drawPilePulse === 'gold' ? 'animate-pile-pulse-gold' : ''}`}
    >
      <span className="pointer-events-none -mr-2.5 h-[76px] w-[18px] bg-[#F0BE00]" style={{ clipPath: 'polygon(10px 0, 100% 0, 100% 100%, 0 100%, 0 14px)' }} />
      <ArkFrame chamfer={{ tl: 12, tr: 6, br: 6, bl: 12 }} fill="#FFFDF8" stroke="#181A1F" strokeWidth={1.7} className="h-[76px] w-[112px]">
        <div className="flex h-full w-full flex-col items-center justify-center gap-0.5 px-2 text-[#181A1F]">
          <Layers size={18} strokeWidth={2.3} />
          <div className="flex items-baseline gap-1.5">
            <span className="text-[12px] font-black">{ui.battle.drawPile}</span>
            <span className="font-display text-[20px] font-bold leading-none text-[#E04832]">{player.drawPile.length}</span>
          </div>
          <span className="font-mono-ui text-[8.5px] font-bold tracking-[0.16em] text-[#5B606B]">DRAW PILE</span>
        </div>
      </ArkFrame>
    </button>
  );

  const coopChatDockJsx = coop ? (
    <div
      data-coop-chat-dock="true"
      onClick={(e) => e.stopPropagation()}
      className="relative flex shrink-0 items-end"
    >
      {showCoopPings && (
        <div
          data-coop-ping-menu="true"
          className="absolute bottom-full left-0 z-[70] mb-2"
        >
          <ArkFrame
            chamfer={{ tl: 10, tr: 6, br: 10, bl: 6 }}
            fill="#FAF6EC"
            stroke="#181A1F"
            strokeWidth={1.8}
            shadow="drop-shadow(0 8px 18px rgba(24,26,31,0.28))"
            className="p-2"
          >
            <div className="flex flex-col gap-1.5">
              {COOP_QUICK_PINGS.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  data-coop-ping-option={p.id}
                  onClick={() => {
                    coop.onSendPing(p.id);
                    setShowCoopPings(false);
                  }}
                  className="group cursor-pointer transition-transform duration-100 hover:-translate-y-0.5 active:translate-y-0"
                >
                  <ArkFrame
                    chamfer={{ tl: 7, tr: 3, br: 7, bl: 3 }}
                    fill="#FFFDF8"
                    stroke="#181A1F"
                    strokeWidth={1.5}
                    className={isCompact ? 'h-[30px] min-w-[104px]' : 'h-[34px] min-w-[116px]'}
                  >
                    <span
                      className={[
                        'flex h-full w-full items-center justify-center whitespace-nowrap bg-[#FFFDF8] px-3 font-black tracking-[0.02em] text-[#181A1F] transition-colors group-hover:bg-[#F0BE00] group-active:bg-[#E0AF00]',
                        isCompact ? 'text-[11.5px]' : 'text-[12.5px]',
                      ].join(' ')}
                      style={{
                        clipPath:
                          'polygon(7px 0, 100% 0, 100% calc(100% - 7px), calc(100% - 7px) 100%, 0 100%, 0 7px)',
                      }}
                    >
                      {locale === 'en' ? p.en : p.zh}
                    </span>
                  </ArkFrame>
                </button>
              ))}
            </div>
          </ArkFrame>
        </div>
      )}
      <button
        type="button"
        data-coop-chat-btn="true"
        data-dock-control="true"
        onClick={(e) => {
          e.stopPropagation();
          setShowCoopPings((v) => !v);
        }}
        title={locale === 'en' ? 'Quick Chat' : '快捷对话'}
        aria-label={locale === 'en' ? 'Quick Chat' : '快捷对话'}
        className="touch-safe-button cursor-pointer transition-transform duration-150 hover:-translate-y-0.5 active:translate-y-0"
      >
        <ArkFrame
          chamfer={{ tl: 10, tr: 6, br: 10, bl: 6 }}
          fill={showCoopPings ? '#181A1F' : '#FFFDF8'}
          stroke="#181A1F"
          strokeWidth={1.7}
          className={isCompact ? 'h-[50px] w-[48px]' : 'h-[76px] w-[62px]'}
        >
          <div
            className={`flex h-full w-full flex-col items-center justify-center ${
              isCompact ? 'gap-0.5' : 'gap-1'
            } ${
              showCoopPings ? 'text-[#F0BE00]' : 'text-[#181A1F]'
            }`}
          >
            <MessageSquare size={isCompact ? 17 : 22} strokeWidth={2.3} />
            <span className={`font-black leading-none ${isCompact ? 'text-[9px]' : 'text-[11px]'}`}>
              {locale === 'en' ? 'CHAT' : '对话'}
            </span>
          </div>
        </ArkFrame>
      </button>
    </div>
  ) : null;

  const rightDockButtonsJsx = (
    <>
      <button type="button" ref={discardPileRef} data-dock-control="true" onClick={(e) => { e.stopPropagation(); setPileView('discard'); }} title={ui.battle.discardPileTooltip} className={`cursor-pointer transition-transform duration-150 hover:-translate-y-0.5 ${discardPilePulse === 'warn' ? 'animate-pile-pulse-warn' : discardPilePulse === 'gold' ? 'animate-pile-pulse-gold' : ''}`}>
        <ArkFrame chamfer={{ tl: 8, tr: 6, br: 6, bl: 8 }} fill="#FFFDF8" stroke="#181A1F" strokeWidth={1.6} className="h-[76px] w-[78px]">
          <div className="flex h-full w-full flex-col items-center justify-center gap-0.5 text-[#181A1F]">
            <RotateCcw size={16} strokeWidth={2.3} />
            <span className="text-[11px] font-black">{ui.battle.discardPile}</span>
            <span className="font-display text-[18px] font-bold leading-none text-[#E04832]">{player.discardPile.length}</span>
          </div>
        </ArkFrame>
      </button>
      <button type="button" data-dock-control="true" onClick={(e) => { e.stopPropagation(); setPileView('exhaust'); }} title={ui.battle.archivePileTooltip} className="cursor-pointer transition-transform duration-150 hover:-translate-y-0.5">
        <ArkFrame chamfer={{ tl: 6, tr: 6, br: 6, bl: 6 }} fill={player.exhaustPile.length > 0 ? '#FFF7F5' : '#FAF6EC'} stroke={player.exhaustPile.length > 0 ? '#E04832' : 'rgba(24,26,31,0.42)'} strokeWidth={1.6} className="h-[76px] w-[72px]">
          <div className="flex h-full w-full flex-col items-center justify-center gap-0.5 text-[#181A1F]">
            <Archive size={16} strokeWidth={2.2} />
            <span className="text-[11px] font-black">{ui.battle.archivePile}</span>
            <span className="font-display text-[18px] font-bold leading-none text-[#181A1F]">{player.exhaustPile.length}</span>
          </div>
        </ArkFrame>
      </button>
      <button
        type="button"
        data-dock-control="true"
        data-coop-end-turn={coop ? '' : undefined}
        onClick={(e) => { e.stopPropagation(); handleEndTurnClick(); }}
        disabled={
          coop
            ? Boolean(battle.pendingHandChoice) || battle.status !== 'ongoing' || player.hp <= 0
            : endingTurn || Boolean(battle.pendingHandChoice) || battle.status !== 'ongoing'
        }
        className="group relative flex cursor-pointer items-center transition-transform duration-150 hover:-translate-y-1 active:translate-y-0 disabled:cursor-wait disabled:opacity-65"
      >
        <ArkFrame
          chamfer={{ tl: 8, tr: 12, br: 12, bl: 6 }}
          fill={coop && coopMyEnded ? '#0D9488' : '#181A1F'}
          stroke="#181A1F"
          strokeWidth={1.8}
          className="h-[76px] w-[154px]"
        >
          <div className="flex h-full w-full flex-col items-center justify-center px-3">
            <ChevronsRight size={18} strokeWidth={2.6} className={coop && coopMyEnded ? 'text-[#FFFDF8]' : 'text-[#F0BE00]'} />
            <span className={`text-[15px] font-black leading-tight ${coop && coopMyEnded ? 'text-[#FFFDF8]' : 'text-[#F0BE00]'}`}>
              {coop
                ? coopMyEnded
                  ? ui.coop.cancelWaitBtn
                  : ui.coop.endTurnBtn
                : endingTurn
                  ? ui.battle.resolvingTurn
                  : ui.battle.endTurn}
            </span>
            <span className="mt-0.5 font-mono-ui text-[8.5px] font-bold tracking-[0.16em] text-[#FFFFFF]/85">
              {coop ? `${coopDoneCount}/${coopAliveMembers.length} DONE` : 'END TURN'}
            </span>
          </div>
        </ArkFrame>
        <span className="pointer-events-none -ml-2.5 h-[76px] w-[18px] bg-[#F0BE00]" style={{ clipPath: 'polygon(0 0, calc(100% - 10px) 0, 100% 14px, 100% 100%, 0 100%)' }} />
      </button>
    </>
  );

  const canShowTenuki =
    battle.status === 'ongoing' &&
    !battle.pendingHandChoice &&
    Boolean(
      onTenuki &&
        player.relics.includes('cp_tenuki') &&
        !player.exhaustedRelics.includes('cp_tenuki') &&
        !player.tenukiUsed
    );
  const canShowKoTakeback =
    battle.status === 'ongoing' &&
    !battle.pendingHandChoice &&
    Boolean(
      onKoTakeback &&
        !coop &&
        player.relics.includes('cp_ko_takeback') &&
        !player.exhaustedRelics.includes('cp_ko_takeback') &&
        !player.koTakebackUsed &&
        Boolean(battle.koTakebackSnapshot)
    );
  const tenukiDisabled = endingTurn || player.cardsPlayedThisTurn > 0;
  const koTakebackDisabled = endingTurn;

  const battleStandaloneActionsJsx =
    canShowTenuki || canShowKoTakeback ? (
      <>
        <div
          data-battle-action-group="true"
          className="flex shrink-0 items-center gap-1.5"
        >
          {canShowTenuki && (
            <button
              type="button"
              data-battle-action="tenuki"
              disabled={tenukiDisabled}
              title={
                tenukiDisabled
                  ? locale === 'en'
                    ? 'Only usable before playing any card this turn'
                    : '仅本回合未出牌时可用'
                  : locale === 'en'
                    ? 'End turn immediately: next turn +2 Compute, +2 draw, 1st card triggers twice'
                    : '立即结束本回合：下回合算力 +2、多抽 2 张牌，首张牌触发两次'
              }
              onClick={(e) => {
                e.stopPropagation();
                onTenuki?.();
              }}
              className="touch-safe-button group shrink-0 cursor-pointer transition-transform duration-150 hover:-translate-y-0.5 active:translate-y-0 disabled:cursor-not-allowed disabled:opacity-75 disabled:hover:translate-y-0"
            >
              <ArkFrame
                chamfer={isCompact ? { tl: 5, tr: 2, br: 7, bl: 2 } : { tl: 7, tr: 3, br: 9, bl: 3 }}
                fill={tenukiDisabled ? '#E5DFD0' : '#0F766E'}
                stroke={tenukiDisabled ? 'rgba(24,26,31,0.28)' : '#181A1F'}
                strokeWidth={1.6}
                cornerAccent={tenukiDisabled ? 'none' : 'yellow-br'}
                shadow={tenukiDisabled ? undefined : 'drop-shadow(0 3px 6px rgba(24,26,31,0.22))'}
                className={isCompact ? 'h-[24px]' : 'h-[32px]'}
              >
                <span
                  className={
                    isCompact
                      ? 'flex items-center gap-1 whitespace-nowrap pl-2 pr-2.5 text-[10px] font-black tracking-[0.04em]'
                      : 'flex items-center gap-1.5 whitespace-nowrap pl-2.5 pr-3.5 text-[11.5px] font-black tracking-[0.06em]'
                  }
                  style={{ color: tenukiDisabled ? '#7D828C' : '#FFFDF8' }}
                >
                  <SkipForward
                    size={isCompact ? 11 : 13}
                    strokeWidth={2.5}
                    className={tenukiDisabled ? 'text-[#7D828C]' : 'text-[#F0BE00]'}
                  />
                  <span>{locale === 'en' ? 'Tenuki' : '脱先'}</span>
                </span>
              </ArkFrame>
            </button>
          )}
          {canShowKoTakeback && (
            <button
              type="button"
              data-battle-action="ko-takeback"
              disabled={koTakebackDisabled}
              title={
                locale === 'en'
                  ? 'Undo Turn: restore battle to start of this turn and gain +1 Compute'
                  : '悔棋：回滚至本回合开始时的状态，并本回合额外获得 +1 算力'
              }
              onClick={(e) => {
                e.stopPropagation();
                onKoTakeback?.();
              }}
              className="touch-safe-button group shrink-0 cursor-pointer transition-transform duration-150 hover:-translate-y-0.5 active:translate-y-0 disabled:cursor-not-allowed disabled:opacity-75 disabled:hover:translate-y-0"
            >
              <ArkFrame
                chamfer={isCompact ? { tl: 5, tr: 2, br: 7, bl: 2 } : { tl: 7, tr: 3, br: 9, bl: 3 }}
                fill={koTakebackDisabled ? '#E5DFD0' : '#F0BE00'}
                stroke={koTakebackDisabled ? 'rgba(24,26,31,0.28)' : '#181A1F'}
                strokeWidth={1.6}
                shadow={koTakebackDisabled ? undefined : 'drop-shadow(0 3px 6px rgba(24,26,31,0.22))'}
                className={isCompact ? 'h-[24px]' : 'h-[32px]'}
              >
                <span
                  className={
                    isCompact
                      ? 'flex items-center gap-1 whitespace-nowrap px-2 text-[10px] font-black tracking-[0.04em]'
                      : 'flex items-center gap-1.5 whitespace-nowrap px-2.5 text-[11.5px] font-black tracking-[0.06em]'
                  }
                  style={{ color: koTakebackDisabled ? '#7D828C' : '#181A1F' }}
                >
                  <Undo2 size={isCompact ? 11 : 13} strokeWidth={2.5} />
                  <span>{locale === 'en' ? 'Undo Turn' : '悔棋'}</span>
                </span>
              </ArkFrame>
            </button>
          )}
        </div>
        <span
          aria-hidden="true"
          className={
            isCompact
              ? 'mx-0.5 h-4 w-[1.5px] shrink-0 bg-[#181A1F]/30'
              : 'mx-0.5 h-5 w-[1.5px] shrink-0 bg-[#181A1F]/30'
          }
        />
      </>
    ) : null;

  return (
    <div
      onClick={handleArenaClick}
      onClickCapture={(e) => {
        if (shouldBlockClick()) {
          e.preventDefault();
          e.stopPropagation();
        }
      }}
      onContextMenu={(e) => {
        e.preventDefault();
        // Do NOT cancel touch long-press inspect when mobile OS fires contextmenu after ~500ms.
        if (gesture && gesture.pointerType !== 'touch') {
          clearInteraction();
        }
      }}
      data-screen="battle"
      data-layout-mode={layoutMode}
      data-gesture={gesturePhase}
      className="battle-root ark-surface relative h-full min-h-0 w-full flex-1 touch-manipulation select-none overflow-hidden"
    >
      {/* Full-bleed battle art; hand floats directly on top of it. */}
      <img
        src={assetUrl(battle.stageBg || '/assets/bg/arena_sky_atrium.webp')}
        alt=""
        draggable={false}
        decoding="async"
        className="pointer-events-none absolute inset-0 h-full w-full object-cover"
      />
      <div
        className="pointer-events-none absolute inset-0"
        style={{
          background: isCompact
            ? 'linear-gradient(to bottom, rgba(245,239,224,0.42) 0%, rgba(245,239,224,0.04) 20%, rgba(245,239,224,0.02) 64%, rgba(245,239,224,0.42) 100%)'
            : 'linear-gradient(to bottom, rgba(245,239,224,0.34) 0%, transparent 16%, transparent 74%, rgba(245,239,224,0.52) 100%)',
        }}
      />

      {/* ===== STAGE LAYER (uniformly scaled; modals & FX stay outside in viewport coords) ===== */}
      <div
        data-battle-stage="true"
        data-stage-scale={stageScale.toFixed(4)}
        className="absolute left-0 top-0"
        style={{
          width: `${layoutW}px`,
          height: `${layoutH}px`,
          transformOrigin: '0 0',
          transform: stageScale !== 1 ? `scale(${stageScale})` : undefined,
          zIndex: 10,
        }}
      >
      {/* ===== UNIFIED TOP HUD ===== */}
      {!isCompact ? (
        <header
          data-battle-topbar="true"
          className={`ark-enter-top relative z-30 flex shrink-0 items-center justify-between border-b-[1.5px] border-[#181A1F] bg-[#FAF6EC]/96 pl-0 ${
            isShortDesktop ? 'h-[40px] pr-3' : 'h-[56px] pr-7'
          }`}
        >
          <div className="flex min-w-0 items-center gap-2.5">
            <div
              className={`relative flex shrink-0 items-center pr-2 ${
                isShortDesktop ? 'h-[40px] pl-5' : 'h-[56px] pl-7'
              }`}
            >
              <span
                className={`pointer-events-none absolute left-0 top-0 bg-[#F0BE00] ${
                  isShortDesktop ? 'h-[24px] w-[24px]' : 'h-[34px] w-[34px]'
                }`}
                style={{ clipPath: 'polygon(0 0, 100% 0, 0 100%)' }}
              />
              <span
                className={`flex items-center gap-2 whitespace-nowrap font-display font-bold tracking-[0.04em] text-[#181A1F] ${
                  isShortDesktop ? 'text-[13px]' : 'text-[17px] xl:text-[19px]'
                }`}
              >
                <span
                  className="px-1.5 py-[1px] font-mono-ui text-[9px] font-black tracking-[0.1em] text-[#FFFFFF]"
                  style={{
                    backgroundColor:
                      (battle.loop ?? 1) >= 2
                        ? '#E04832'
                        : run.mode === 'daily'
                          ? '#2563EB'
                          : getActDef(run.act ?? 1).accentColor,
                  }}
                >
                  {run.mode === 'endless'
                    ? `L${battle.loop ?? 1}·A${getGlobalActNumber(run.act ?? 1, battle.loop ?? 1)}`
                    : `${getActDef(run.act ?? 1).shortLabel}/${TOTAL_ACTS}`}
                </span>
                {(battle.loop ?? 1) >= 2 && (() => {
                  const sc = getEndlessLoopScaling(battle.loop ?? 1);
                  return (
                    <span className="border border-[#E04832] bg-[#FEF2F2] px-1.5 py-[1px] font-mono-ui text-[9px] font-black text-[#B91C1C]">
                      HP×{sc.hpMult} · ATK×{sc.dmgMult}
                    </span>
                  );
                })()}
                <span>
                  {String(floor).padStart(2, '0')} <span className="text-[#5B606B]">//</span>{' '}
                  {battle.nodeType === 'boss'
                    ? ui.battle.bossTitle
                    : battle.nodeType === 'elite'
                      ? ui.battle.eliteTitle
                      : ui.battle.normalTitle}
                </span>
                {battle.nodeType === 'boss' && (
                  <span className="bg-[#E04832] px-2 py-0.5 font-mono-ui text-[9.5px] font-black tracking-[0.14em] text-[#FFFFFF]">BOSS</span>
                )}
                {battle.nodeType === 'elite' && (
                  <span className="bg-[#D97706] px-2 py-0.5 font-mono-ui text-[9.5px] font-black tracking-[0.14em] text-[#FFFFFF]">ELITE</span>
                )}
                {(battle.stressLevel ?? 0) > 0 && (
                  <span className="border border-[#181A1F] bg-[#181A1F] px-1.5 py-0.5 font-mono-ui text-[9px] font-black text-[#F0BE00]">
                    压测 Lv.{battle.stressLevel}
                  </span>
                )}
                {battle.stressSpikeTurn !== undefined && (
                  <span
                    className={`px-1.5 py-0.5 font-mono-ui text-[9px] font-black ${
                      battle.turn === battle.stressSpikeTurn
                        ? 'animate-pulse bg-[#DC2626] text-[#FFFFFF]'
                        : 'border border-[#D97706] bg-[#FEF3C7] text-[#92400E]'
                    }`}
                  >
                    {battle.turn === battle.stressSpikeTurn
                      ? '⚠ 高危回合 伤+25%'
                      : `高危 T${battle.stressSpikeTurn}`}
                  </span>
                )}
                {(battle.stressLevel ?? 0) >= 4 && (() => {
                  const sla = battle.nodeType === 'battle' ? 5 : 8;
                  if (battle.turn < sla - 1) return null;
                  return (
                    <span className="bg-[#7F1D1D] px-1.5 py-0.5 font-mono-ui text-[9px] font-black text-[#FDE047]">
                      {battle.turn >= sla ? '超时过载+2' : `超时 T${sla}`}
                    </span>
                  );
                })()}
                <span className="text-[#181A1F]/35">·</span>
                <span className="text-[#E04832]">{ui.common.turn} {battle.turn}</span>
              </span>
            </div>

            <div data-relics-btn="true" className="flex h-full min-w-0 items-center gap-1.5 overflow-x-auto px-2 no-scrollbar">
              {player.relics.map((rid) => (
                <RelicBadge
                  key={rid}
                  relicId={rid}
                  size={isShortDesktop ? 26 : 36}
                  exhausted={(player.exhaustedRelics ?? []).includes(rid)}
                  charges={player.relicCharges?.[rid]}
                  triggerGen={relicTriggerGens[rid] ?? 0}
                  onClick={() => setShowRelics(true)}
                />
              ))}
            </div>
          </div>

          <div className={`flex shrink-0 items-center ${isShortDesktop ? 'gap-2' : 'gap-3'}`}>
            <div data-gold-hud="true" className="flex items-center gap-1.5" title={ui.common.gold}>
              <ShardIcon size={isShortDesktop ? 16 : 22} />
              <span className={`font-display font-bold text-[#181A1F] ${isShortDesktop ? 'text-[15px]' : 'text-[22px]'}`}>
                {gold + battle.bonusGoldEarned}
              </span>
            </div>
            {coop && (
              <span className="border border-[#181A1F] bg-[#2563EB] px-2 py-0.5 font-mono-ui text-[9.5px] font-black text-[#FFFDF8] whitespace-nowrap">
                CO-OP {coop.room.members.length}P · {coopDoneCount}/{coopAliveMembers.length}
              </span>
            )}
            <span className={`w-[1.5px] bg-[#181A1F]/28 ${isShortDesktop ? 'h-4' : 'h-6'}`} />
            <button type="button" onClick={(e) => { e.stopPropagation(); setShowMapPreview(true); }} className="cursor-pointer transition-transform hover:-translate-y-0.5">
              <ArkFrame chamfer={{ tl: 6, tr: 6, br: 6, bl: 6 }} fill="#FFFDF8" stroke="#181A1F" strokeWidth={1.5} className={isShortDesktop ? 'h-[28px]' : 'h-[36px]'}>
                <span className={`flex items-center gap-1.5 whitespace-nowrap font-black tracking-[0.06em] text-[#181A1F] ${isShortDesktop ? 'px-2.5 text-[11px]' : 'px-4 text-[13px]'}`}>
                  <MapIcon size={isShortDesktop ? 13 : 16} strokeWidth={2.2} />
                  <span>{ui.common.route}</span>
                </span>
              </ArkFrame>
            </button>
            <button type="button" data-deck-btn="true" onClick={(e) => { e.stopPropagation(); setPileView('deck'); }} className="cursor-pointer transition-transform hover:-translate-y-0.5">
              <ArkFrame chamfer={{ tl: 6, tr: 6, br: 6, bl: 6 }} fill="#FFFDF8" stroke="#181A1F" strokeWidth={1.5} className={isShortDesktop ? 'h-[28px]' : 'h-[36px]'}>
                <span className={`flex items-center gap-1.5 whitespace-nowrap font-black tracking-[0.06em] text-[#181A1F] ${isShortDesktop ? 'px-2.5 text-[11px]' : 'px-4 text-[13px]'}`}>
                  <BookOpen size={isShortDesktop ? 13 : 16} strokeWidth={2.2} />
                  <span>{ui.common.deck}</span>
                  <span className={`font-display font-bold text-[#E04832] ${isShortDesktop ? 'text-[12px]' : 'text-[15px]'}`}>{fullDeck.length}</span>
                </span>
              </ArkFrame>
            </button>
            <span className={`w-[1.5px] bg-[#181A1F]/28 ${isShortDesktop ? 'h-4' : 'h-6'}`} />
            <button type="button" onClick={(e) => { e.stopPropagation(); setShowSettings(true); }} title={ui.common.settings} aria-label={ui.common.settings} className={`flex shrink-0 cursor-pointer items-center justify-center border-[1.5px] border-[#181A1F] bg-[#FFFDF8] text-[#181A1F] transition-colors hover:bg-[#181A1F] hover:text-[#F0BE00] ${isShortDesktop ? 'h-7 w-7' : 'h-8 w-8'}`}>
              <Settings size={isShortDesktop ? 14 : 17} strokeWidth={2.4} />
            </button>
          </div>
        </header>
      ) : (
        <header
          data-battle-topbar="true"
          style={{
            paddingTop: 'env(safe-area-inset-top, 0px)',
            paddingLeft: 'max(0.5rem, env(safe-area-inset-left, 0px))',
            paddingRight: 'max(0.5rem, env(safe-area-inset-right, 0px))',
            background: 'linear-gradient(to bottom, rgba(250,246,236,0.9) 0%, rgba(250,246,236,0.52) 100%)',
          }}
          className="battle-compact-topbar relative z-40 flex shrink-0 items-center justify-between gap-1.5 text-[#181A1F]"
        >
          <div className="flex min-w-0 items-center gap-1.5">
            <span
              className="shrink-0 px-1.5 py-0.5 font-mono-ui text-[8.5px] font-black text-[#FFFFFF]"
              style={{
                backgroundColor:
                  (battle.loop ?? 1) >= 2
                    ? '#E04832'
                    : run.mode === 'daily'
                      ? '#2563EB'
                      : getActDef(run.act ?? 1).accentColor,
              }}
            >
              {run.mode === 'endless'
                ? `L${battle.loop ?? 1}·A${getGlobalActNumber(run.act ?? 1, battle.loop ?? 1)}`
                : `${getActDef(run.act ?? 1).shortLabel.replace('ACT ', '')}/${TOTAL_ACTS}`}
            </span>
            <span className="min-w-0 truncate font-display text-[12.5px] font-bold text-[#181A1F]">
              {String(floor).padStart(2, '0')}·{battle.nodeType === 'boss' ? ui.battle.bossTitle : battle.nodeType === 'elite' ? ui.battle.eliteTitle : ui.battle.normalTitle}
            </span>
            <span className="shrink-0 font-display text-[11px] font-black text-[#E04832]">
              {ui.common.turn} {battle.turn}
            </span>
          </div>

          <div className="flex shrink-0 items-center gap-1">
            <span data-gold-hud="true" className="flex h-8 items-center gap-0.5 px-1 font-display text-[13px] font-bold text-[#181A1F]" title={ui.common.gold}>
              <ShardIcon size={14} />
              {gold + battle.bonusGoldEarned}
            </span>
            <button
              type="button"
              onClick={(e) => { e.stopPropagation(); setShowMapPreview(true); }}
              aria-label={ui.common.route}
              title={ui.common.route}
              className="touch-safe-button flex cursor-pointer items-center justify-center"
            >
              <ArkFrame chamfer={{ tl: 7, tr: 7, br: 7, bl: 7 }} fill="#FFFDF8" stroke="rgba(24,26,31,0.42)" strokeWidth={1.3} className="h-[32px] w-[34px]">
                <MapIcon size={15} strokeWidth={2.2} className="text-[#181A1F]" />
              </ArkFrame>
            </button>
            <button
              type="button"
              data-deck-btn="true"
              onClick={(e) => { e.stopPropagation(); setPileView('deck'); }}
              aria-label={ui.common.deck}
              title={ui.common.deck}
              className="touch-safe-button flex cursor-pointer items-center justify-center"
            >
              <ArkFrame chamfer={{ tl: 7, tr: 7, br: 7, bl: 7 }} fill="#FFFDF8" stroke="rgba(24,26,31,0.42)" strokeWidth={1.3} className="h-[32px]">
                <span className="flex items-center gap-1 px-2 text-[#181A1F]">
                  <BookOpen size={13} strokeWidth={2.2} />
                  <span className="font-display text-[12px] font-bold text-[#E04832]">{fullDeck.length}</span>
                </span>
              </ArkFrame>
            </button>
            <button
              type="button"
              onClick={(e) => { e.stopPropagation(); setShowSettings(true); }}
              aria-label={ui.common.settings}
              title={ui.common.settings}
              className="touch-safe-button flex h-8 w-8 items-center justify-center text-[#181A1F]"
            >
              <Settings size={18} strokeWidth={2.3} />
            </button>
          </div>
        </header>
      )}

      {/* Compact slim relic rail under top HUD (status/power counters live together in player HUD). */}
      {isCompact && (
        <div
          data-battle-status-strip="true"
          data-relics-btn="true"
          data-battle-hud="true"
          style={{ top: statusStripTopCss }}
          className="pointer-events-none absolute left-2 right-2 z-[35] flex h-[34px] items-center"
        >
          <div className="pointer-events-auto flex max-w-full items-center gap-1.5 overflow-x-auto py-0.5 no-scrollbar">
            {player.relics.slice(0, 12).map((rid) => (
              <RelicBadge
                key={rid}
                relicId={rid}
                size={28}
                exhausted={(player.exhaustedRelics ?? []).includes(rid)}
                charges={player.relicCharges?.[rid]}
                onClick={() => {
                  setFocusedRelicId(rid);
                  setShowRelics(true);
                }}
              />
            ))}
          </div>
        </div>
      )}

      {/* ===== DESKTOP HERO COLUMN (compact uses avatar inside player HUD strip instead of full-body sprite) ===== */}
      {!isCompact && (
        <>
          <div
            ref={heroStageRef}
            style={{
              bottom: `${Math.round(layoutH * 0.055)}px`,
              left:
                (coop && coopTeammates.length > 0) || (player.assistants?.length ?? 0) > 0
                  ? '0.6%'
                  : '2.5%',
              width: `${
                coop && coopTeammates.length > 0
                  ? Math.min(330, Math.round(layoutW * 0.24))
                  : (player.assistants?.length ?? 0) > 0
                    ? Math.min(340, Math.round(layoutW * 0.255))
                    : Math.min(390, Math.round(layoutW * 0.32))
              }px`,
            }}
            className="ark-enter-left pointer-events-none absolute z-22 flex flex-col items-center"
          >
            <div
              style={{ height: `${Math.min(455, Math.round(layoutH * 0.53))}px` }}
              className={`relative flex w-full items-end justify-center ${playerHit ? 'animate-player-hit' : playerLunge ? 'animate-player-lunge' : ''}`}
            >
              {coop && (
                <div className="pointer-events-none absolute left-1/2 top-0 z-30 -translate-x-1/2">
                  <CoopSlotBadge
                    slot={coop.mySlot}
                    color={COOP_SLOT_COLORS[coop.mySlot % COOP_SLOT_COLORS.length]}
                  />
                </div>
              )}
              <svg viewBox="0 0 380 124" className="pointer-events-none absolute -bottom-5 w-[100%] opacity-95" fill="none">
                <ellipse cx="190" cy="64" rx="174" ry="48" stroke="#2B303A" strokeWidth="4" strokeOpacity="0.58" />
                <ellipse cx="190" cy="64" rx="142" ry="37" fill="#323844" fillOpacity="0.18" />
                <ellipse cx="190" cy="64" rx="148" ry="39" stroke="#F0BE00" strokeWidth="7" strokeDasharray="62 24 38 22" />
                <ellipse cx="190" cy="64" rx="106" ry="26" stroke="#181A1F" strokeWidth="2" strokeOpacity="0.45" strokeDasharray="8 6" />
              </svg>
              <img
                src={assetUrl(char.sprites?.battle ?? char.sprite)}
                alt={char.name}
                data-player-sprite="true"
                draggable={false}
                decoding="async"
                className={`animate-float relative z-10 w-auto max-w-full object-contain object-bottom ${
                  coop && player.hp <= 0
                    ? 'opacity-45 grayscale'
                    : 'drop-shadow-[0_18px_24px_rgba(24,26,31,0.22)]'
                }`}
                style={{ height: '100%' }}
              />
              {coop && activePingsBySlot[coop.mySlot] && (
                <div className="pointer-events-none absolute bottom-[calc(100%+6px)] left-1/2 z-50 -translate-x-1/2">
                  <ComicSpeechBubble
                    key={activePingsBySlot[coop.mySlot].id}
                    slot={coop.mySlot}
                    slotColor={COOP_SLOT_COLORS[coop.mySlot % COOP_SLOT_COLORS.length]}
                    playerName={activePingsBySlot[coop.mySlot].playerName}
                    text={getPingText(activePingsBySlot[coop.mySlot].pingId)}
                    tail="down"
                    tailAlign="center"
                  />
                </div>
              )}
              {battle.events
                .filter((ev) => ev.target === 'player')
                .map((ev, idx) => (
                  <div
                    key={ev.id}
                    className="animate-pop-float pointer-events-none absolute left-[88%] z-40 whitespace-nowrap font-display text-base font-bold tracking-wider lg:text-lg"
                    style={{
                      top: `${12 + idx * 10}%`,
                      color: ev.kind === 'damage' ? '#E04832' : ev.kind === 'block' ? '#2563EB' : ev.kind === 'spark' ? '#7C3AED' : '#B45309',
                      textShadow: '0 2px 0 #FFFDF8, 0 -1px 0 #FFFDF8, 1px 0 0 #FFFDF8, -1px 0 0 #FFFDF8, 0 4px 10px rgba(24,26,31,0.28)',
                    }}
                  >
                    {tCombatPopup(ev.text)}
                  </div>
                ))}
            </div>
          </div>

          {/* Claude-chan Q-chibi Assistant companions beside hero & clearly ABOVE the hand fan (teammate-style targeting!) */}
          {(player.assistants?.length ?? 0) > 0 && (player.assistants ?? []).map((asst, aIdx) => {
            const rDef = ASSISTANT_ROLE_DEFS[asst.role];
            const tb = getTungstenBonus(player);
            const isSenior = rDef.tier === 'senior';
            const aHovered = isAssistantTargetAim && hoveredAssistantSlot === aIdx;
            const baseFloorPx = Math.max(
              Math.round(layoutH * 0.34),
              desktopHandBottomPx + stableDesktopHandTopPx + 18
            );
            const slotCoords = [
              { left: '19.5%', bottomPx: baseFloorPx, z: 26 },
              { left: '28.5%', bottomPx: baseFloorPx + 24, z: 25 },
              { left: '37.5%', bottomPx: baseFloorPx, z: 27 },
              { left: '46.2%', bottomPx: baseFloorPx + 24, z: 24 },
            ][aIdx] ?? { left: `${19 + aIdx * 8.5}%`, bottomPx: baseFloorPx, z: 24 };
            const asstEvents = battle.events.filter((ev) => ev.target === `assistant:${asst.uid}`);
            const durText = player.powers.claudeInfiniteAssistants ? '∞' : `${asst.durability}`;
            const isHoverInfo = hoveredAssistantInfoIdx === aIdx && !activeGesture;
            const isFeedMode = Boolean(activeCardRaw?.canFeedAssistant);
            const coopFloorPx = Math.max(
              Math.round(layoutH * 0.34),
              desktopHandBottomPx + stableDesktopHandTopPx + 12
            );
            const coopSlotCoords = [
              { left: '15.4%', bottomPx: coopFloorPx, z: 26 },
              { left: '23.3%', bottomPx: coopFloorPx, z: 25 },
              { left: '31.2%', bottomPx: coopFloorPx, z: 27 },
              { left: '39.1%', bottomPx: coopFloorPx, z: 24 },
            ][aIdx] ?? { left: `${15.4 + aIdx * 7.9}%`, bottomPx: coopFloorPx, z: 24 };
            const activeSlotCoords = hasCoopTeammates ? coopSlotCoords : slotCoords;
            const asstWidthPx = hasCoopTeammates
              ? Math.min(104, Math.round(layoutW * 0.075))
              : Math.min(134, Math.round(layoutW * 0.1));
            const asstHeightPx = hasCoopTeammates
              ? Math.min(100, Math.round(layoutH * 0.115))
              : Math.min(138, Math.round(layoutH * 0.165));
            const blockForAllyAim = isAllyTargetAim && !isAssistantTargetAim;

            return (
              <div
                key={asst.uid}
                data-assistant-slot={aIdx}
                data-assistant-role={asst.role}
                data-assistant-target-state={
                  aHovered ? 'hover' : isAssistantTargetAim ? 'available' : 'none'
                }
                style={{
                  left: activeSlotCoords.left,
                  bottom: `${activeSlotCoords.bottomPx}px`,
                  zIndex: aHovered || isHoverInfo ? 38 : activeSlotCoords.z,
                  width: `${asstWidthPx}px`,
                }}
                onMouseEnter={() => setHoveredAssistantInfoIdx(aIdx)}
                onMouseLeave={() => setHoveredAssistantInfoIdx((cur) => (cur === aIdx ? null : cur))}
                onClick={(e) => {
                  e.stopPropagation();
                  handleAssistantClick(aIdx);
                }}
                className={`absolute flex flex-col items-center transition-transform duration-150 ${
                  blockForAllyAim
                    ? 'pointer-events-none opacity-80'
                    : isAssistantTargetAim
                      ? 'pointer-events-auto cursor-pointer'
                      : 'pointer-events-auto cursor-default'
                } ${aHovered ? 'scale-[1.1]' : isHoverInfo ? 'scale-[1.04]' : ''}`}
              >
                {/* Hover tooltip explaining exact action & retire report */}
                {isHoverInfo && (
                  <div className="pointer-events-none absolute bottom-[calc(100%+12px)] left-1/2 z-50 w-[212px] -translate-x-1/2 border-[2px] border-[#181A1F] bg-[#FFFDF8]/98 px-2.5 py-2 text-[#181A1F] shadow-[0_10px_24px_rgba(24,26,31,0.28)]">
                    <div className="flex items-center justify-between gap-1 border-b border-[#181A1F]/15 pb-1">
                      <span className="text-[11.5px] font-black" style={{ color: rDef.accentColor }}>
                        {locale === 'en' ? rDef.enName : rDef.zhName}
                      </span>
                      <span className="border border-[#181A1F]/20 bg-[#FAF6EC] px-1 py-0.2 font-mono-ui text-[9px] font-black">
                        {isSenior ? (locale === 'en' ? 'SENIOR' : '高阶') : (locale === 'en' ? 'BASE' : '基础')} · ⏳{durText}
                      </span>
                    </div>
                    <p className="mt-1 text-[10px] font-bold leading-snug text-[#181A1F]">
                      {locale === 'en' ? rDef.enAction(asst, tb) : rDef.zhAction(asst, tb)}
                    </p>
                    <p className="mt-0.5 text-[9.5px] font-medium leading-snug text-[#5B606B]">
                      {locale === 'en' ? rDef.enRetire : rDef.zhRetire}
                    </p>
                    <p className="mt-1 border-t border-dashed border-[#EA580C]/40 pt-0.5 font-mono-ui text-[8.5px] font-bold text-[#EA580C]">
                      {locale === 'en' ? 'Drag/Click Elixir here to Feed' : '拖/点「原液」到此可投喂强化'}
                    </p>
                  </div>
                )}

                {/* Targeting halo matching co-op teammate style */}
                {isAssistantTargetAim && (
                  <>
                    <span
                      data-assistant-target-ring={aIdx}
                      className="pointer-events-none absolute -inset-x-1 -inset-y-1 z-20 rounded-xl transition-all duration-150"
                      style={{
                        border: `2.5px ${aHovered ? 'solid' : 'dashed'} ${aHovered ? '#EA580C' : '#F59E0B'}`,
                        boxShadow: aHovered
                          ? '0 0 0 5px rgba(234,88,12,0.28), 0 0 28px rgba(234,88,12,0.75)'
                          : '0 0 12px rgba(245,158,11,0.35)',
                        backgroundColor: aHovered ? 'rgba(234,88,12,0.1)' : 'transparent',
                      }}
                    />
                    <span
                      className="pointer-events-none absolute -top-5 left-1/2 z-30 -translate-x-1/2 whitespace-nowrap border border-[#181A1F] px-1.5 py-0.5 font-mono-ui text-[9px] font-black text-[#FFFDF8] shadow-sm"
                      style={{ backgroundColor: aHovered ? '#EA580C' : '#B45309' }}
                    >
                      {isFeedMode ? (locale === 'en' ? 'FEED' : '投喂') : (locale === 'en' ? 'TARGET' : '指定')}
                    </span>
                  </>
                )}

                {/* Mini ground contact ellipse */}
                <svg viewBox="0 0 120 32" className="pointer-events-none absolute -bottom-1 w-[86%] opacity-90" fill="none">
                  <ellipse cx="60" cy="18" rx="46" ry="11" fill="#181A1F" fillOpacity="0.18" />
                  <ellipse
                    cx="60"
                    cy="18"
                    rx="50"
                    ry="12"
                    stroke={isSenior ? '#F0BE00' : rDef.accentColor}
                    strokeWidth={isSenior ? '2.8' : '2'}
                    strokeDasharray="16 8"
                  />
                </svg>

                <div
                  style={{ height: `${asstHeightPx}px` }}
                  className="relative flex w-full items-end justify-center"
                >
                  <img
                    src={assetUrl(rDef.sprite)}
                    alt={locale === 'en' ? rDef.enName : rDef.zhName}
                    draggable={false}
                    decoding="async"
                    className="animate-float relative z-10 h-full w-auto max-w-full object-contain object-bottom drop-shadow-[0_8px_14px_rgba(24,26,31,0.28)]"
                    style={{ animationDelay: `${aIdx * 0.35}s` }}
                  />
                  {asst.meditatingThisTurn && (
                    <span className="pointer-events-none absolute right-0 top-1 z-30 rounded-full border border-[#181A1F] bg-[#7C3AED] px-1 text-[10px] text-white shadow">
                      🌀
                    </span>
                  )}
                  {asstEvents.map((ev, eIdx) => (
                    <div
                      key={ev.id}
                      className="animate-pop-float pointer-events-none absolute left-1/2 z-40 -translate-x-1/2 whitespace-nowrap font-display text-[11px] font-bold"
                      style={{
                        bottom: `calc(100% + ${4 + eIdx * 16}px)`,
                        color: ev.kind === 'block' ? '#2563EB' : ev.kind === 'debuff' ? '#DC2626' : '#EA580C',
                        textShadow: '0 1.5px 0 #FFFDF8, 0 -1.5px 0 #FFFDF8, 1.5px 0 0 #FFFDF8, -1.5px 0 0 #FFFDF8',
                      }}
                    >
                      {tCombatPopup(ev.text)}
                    </div>
                  ))}
                </div>

                {/* Compact nameplate + durability + bonus chip */}
                <div
                  className={`relative z-20 -mt-1 flex items-center whitespace-nowrap border font-black shadow-sm ${
                    hasCoopTeammates
                      ? 'gap-0.5 px-1 py-[1px] text-[8.5px]'
                      : 'gap-1 px-1.5 py-[1px] text-[9.5px]'
                  }`}
                  style={{
                    backgroundColor: '#FFFDF8',
                    borderColor: isSenior ? '#D97706' : '#181A1F',
                    borderWidth: isSenior ? '1.8px' : '1.4px',
                    color: '#181A1F',
                  }}
                >
                  <span style={{ color: rDef.accentColor }}>{locale === 'en' ? rDef.enName : rDef.zhName}</span>
                  <span className="font-mono-ui text-[8.5px] text-[#5B606B]">⏳{durText}</span>
                  {(asst.bonusValue + tb) > 0 && (
                    <span className="bg-[#EA580C] px-1 font-mono-ui text-[8px] font-black text-white">
                      +{asst.bonusValue + tb}
                    </span>
                  )}
                </div>
              </div>
            );
          })}

          {/* Full-size Co-op teammate sprites (status cards unified in top-left corner) */}
          {coop && coopBattle && coopTeammates.map((m, idx) => {
            const tp = coopBattle.players[m.slot];
            if (!tp) return null;
            const tChar = tCharacter(m.characterId);
            const tDown = tp.hp <= 0;
            const tColor = COOP_SLOT_COLORS[m.slot % COOP_SLOT_COLORS.length];
            const tTargetable = isAllyTargetable(m.slot);
            const tHovered = isAllyTargetAim && hoveredAllySlot === m.slot && tTargetable;
            const slotPos = (
              hasAssistants
                ? [
                    { left: '17.4%', bottom: '18.5%', z: 18 },
                    { left: '27.8%', bottom: '16.5%', z: 16 },
                    { left: '8.4%', bottom: '20.5%', z: 15 },
                  ]
                : [
                    { left: '17.8%', bottom: '12.5%', z: 18 },
                    { left: '29.5%', bottom: '7.5%', z: 16 },
                    { left: '9.5%', bottom: '19.5%', z: 15 },
                  ]
            )[idx] ?? { left: '18%', bottom: '12.5%', z: 16 };

            return (
              <div
                key={m.playerId}
                data-coop-ally-stage={m.slot}
                data-ally-slot={tTargetable ? m.slot : undefined}
                data-ally-target-state={
                  tHovered ? 'hover' : isAllyTargetAim && tTargetable ? 'available' : 'none'
                }
                style={{
                  left: slotPos.left,
                  bottom: slotPos.bottom,
                  zIndex: slotPos.z,
                  width: `${Math.min(300, Math.round(layoutW * 0.22))}px`,
                }}
                onClick={(e) => {
                  e.stopPropagation();
                  handleAllyClick(m.slot);
                }}
                className={`absolute flex flex-col items-center transition-transform duration-150 ${
                  isAllyTargetAim && tTargetable
                    ? 'pointer-events-auto cursor-pointer'
                    : 'pointer-events-none'
                } ${tHovered ? 'scale-[1.035]' : ''}`}
              >
                {/* FULL-SIZE teammate sprite matching player height */}
                <div
                  style={{ height: `${Math.min(425, Math.round(layoutH * 0.5))}px` }}
                  className="relative flex w-full items-end justify-center"
                >
                  <div className="pointer-events-none absolute left-1/2 top-0 z-30 -translate-x-1/2">
                    <CoopSlotBadge
                      slot={m.slot}
                      color={tColor}
                      targeting={isAllyTargetAim && tTargetable}
                    />
                  </div>
                  {isAllyTargetAim && tTargetable && (
                    <span
                      data-ally-target-ring={m.slot}
                      className="pointer-events-none absolute inset-x-2 bottom-1 top-5 z-20 transition-all duration-150"
                      style={{
                        border: `2.5px ${tHovered ? 'solid' : 'dashed'} ${tHovered ? tColor : 'rgba(255,253,248,0.9)'}`,
                        boxShadow: tHovered ? `0 0 0 6px ${tColor}33, 0 0 36px ${tColor}aa` : '0 0 0 1px rgba(24,26,31,0.35)',
                      }}
                    />
                  )}
                  <img
                    src={assetUrl(tChar.sprites?.battle ?? tChar.sprite)}
                    alt={m.displayName}
                    draggable={false}
                    decoding="async"
                    className={`w-auto max-w-full object-contain object-bottom ${
                      tDown ? 'opacity-45 grayscale' : 'drop-shadow-[0_16px_22px_rgba(24,26,31,0.2)]'
                    }`}
                    style={{ height: '100%' }}
                  />
                  {activePingsBySlot[m.slot] && (
                    <div className="pointer-events-none absolute bottom-[calc(100%+6px)] left-1/2 z-50 -translate-x-1/2">
                      <ComicSpeechBubble
                        key={activePingsBySlot[m.slot].id}
                        slot={m.slot}
                        slotColor={COOP_SLOT_COLORS[m.slot % COOP_SLOT_COLORS.length]}
                        playerName={activePingsBySlot[m.slot].playerName}
                        text={getPingText(activePingsBySlot[m.slot].pingId)}
                        tail="down"
                        tailAlign="center"
                      />
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </>
      )}

      {/* ===== UNIFIED ENEMIES (same VFX, target reticles, preview and data-enemy-uid on all sizes) ===== */}
      <div
      style={
        isCompact
          ? {
              left: '4%',
              right: '4%',
              top: `calc(${compactEnemyArea.topPx}px + env(safe-area-inset-top, 0px))`,
              bottom: `calc(${Math.round(compactEnemyArea.bottomOffsetPx)}px + env(safe-area-inset-bottom, 0px))`,
              gap: '4px',
            }
          : {
              right: `${enemyLayout.rightPx}px`,
              top: `${enemyLayout.topPx}px`,
              bottom: `${enemyLayout.bottomOffsetPx}px`,
              width: `${enemyLayout.widthPx}px`,
              rowGap: `${enemyLayout.rowGapPx}px`,
              columnGap: '12px',
            }
      }
        className={
          isCompact
            ? 'ark-enter-right absolute z-20 flex flex-wrap items-end justify-center content-end'
            : 'ark-enter-right absolute z-20 flex flex-wrap items-end justify-around content-end'
        }
      >
        {visibleEnemies.map((enemy) => {
          const locEnemy = tEnemy(enemy.defId);
          const enemyDisplayName = locEnemy?.name ?? enemy.name;
          const isDying = !enemy.alive;
          const isSelected = enemy.uid === selectedEnemyUid;
          const isHoveredTarget = Boolean(enemy.alive && isTargetedAim && hoveredEnemyUid === enemy.uid);
          const isAoeHighlight = Boolean(enemy.alive && isAoeAim);
          const isHit = hitEnemyUids.has(enemy.uid);
          const isActing = actingEnemy?.uid === enemy.uid;
          const actingAnimClass = isActing
            ? actingEnemy.anim === 'multi_attack'
              ? 'animate-enemy-multi-lunge'
              : actingEnemy.anim === 'defend'
                ? 'animate-enemy-defend'
                : actingEnemy.anim === 'charge'
                  ? 'animate-enemy-charge'
                  : 'animate-enemy-lunge'
            : '';
          const intentDmg = getIntentPreviewDamage(enemy, player, battle.enemies);
          const isBoss = enemy.tier === 'boss';
          const delayedHp = Math.max(enemy.hp, chipHp[enemy.uid] ?? enemy.hp);
          const previewHitDmg =
            (isHoveredTarget || isAoeHighlight) && activeResolved
              ? previewCardDamage(player, activeResolved, enemy, battle.enemies)
              : null;
          const targetState = isHoveredTarget ? 'hover' : isAoeHighlight ? 'aoe' : 'none';
          const enemyCount = Math.max(1, visibleEnemies.length);
          const compactHpW = compactLandscape
            ? isBoss
              ? 132
              : enemyCount >= 3
                ? 102
                : 122
            : enemyCount >= 3
              ? 108
              : enemyCount === 2
                ? 140
                : 176;
          const compactSpriteBaseH = compactLandscape
            ? isBoss
              ? Math.min(102, Math.round(viewportH * 0.26))
              : Math.min(88, Math.round(viewportH * 0.23))
            : enemyCount >= 3
              ? Math.min(124, Math.round(viewportH * 0.175))
              : enemyCount === 2
                ? Math.min(154, Math.round(viewportH * 0.21))
                : isBoss
                  ? Math.min(180, Math.round(viewportH * 0.26))
                  : Math.min(168, Math.round(viewportH * 0.235));
          const compactSpriteH = Math.min(compactSpriteBaseH, compactEnemyArea.spriteCapPx);

          return (
            <div
              key={enemy.uid}
              data-enemy-uid={enemy.alive ? enemy.uid : undefined}
              data-enemy-dying={isDying ? 'true' : undefined}
              data-dying-uid={isDying ? enemy.uid : undefined}
              data-target-state={targetState}
              onClick={(ev) => {
                ev.stopPropagation();
                if (enemy.alive) handleEnemyClick(enemy);
              }}
              style={
                isCompact
                  ? {
                      flex: '1 1 0',
                      minWidth: 0,
                      maxWidth: enemyCount === 1 ? (isBoss ? 270 : 236) : 250,
                    }
                  : {
                      width: `${enemyLayout.slotWidthPx}px`,
                      flex: '0 0 auto',
                    }
              }
              className={[
                'relative flex flex-col items-center transition-transform duration-150',
                enemy.alive ? 'cursor-pointer' : 'pointer-events-none',
                isActing ? 'z-30 scale-[1.06]' : isHoveredTarget ? 'scale-[1.04]' : '',
              ].join(' ')}
            >
              {isActing && enemy.alive && (
                <div className="mb-1 flex items-center gap-1.5 border border-[#181A1F] bg-[#181A1F] px-2 py-0.5 font-mono-ui text-[9px] font-black text-[#F0BE00] shadow-md">
                  <span className="inline-block h-2 w-2 animate-ping rounded-full bg-[#E04832]" />
                  <span>{locale === 'en' ? 'ACTING' : '正在行动'}</span>
                </div>
              )}

              {enemy.alive && (
                <div data-enemy-intent="true" className="flex items-center justify-center gap-1">
                  <EnemyIntentBadge enemy={enemy} player={player} intentDmg={intentDmg} compact={isCompact} />
                  {coop && coopBattle?.coopEnemyTargets?.[enemy.uid] !== undefined && (() => {
                    const tgt = coopBattle.coopEnemyTargets![enemy.uid];
                    const isAll = tgt === 'all';
                    const tColor = isAll ? '#E04832' : COOP_SLOT_COLORS[tgt % COOP_SLOT_COLORS.length];
                    return (
                      <span
                        className={`font-mono-ui border border-[#181A1F] px-1.5 py-0.5 font-black ${isCompact ? 'text-[8px]' : 'text-[9.5px]'}`}
                        style={{ backgroundColor: tColor, color: tColor === '#F0BE00' ? '#181A1F' : '#FFFDF8' }}
                      >
                        ▸ {isAll ? 'ALL' : `P${tgt + 1}`}
                      </span>
                    );
                  })()}
                </div>
              )}

              {!isCompact && (
                <div
                  data-enemy-hp="true"
                  className={`mb-2 flex flex-col items-center ${isDying ? 'animate-death-hud-fade' : ''}`}
                >
                  <OrnateHpBar
                    hp={isDying ? 0 : enemy.hp}
                    maxHp={enemy.maxHp}
                    delayedHp={isDying ? 0 : delayedHp}
                    block={isDying ? 0 : enemy.block}
                    width={isBoss ? 252 : enemy.tier === 'elite' ? 222 : 196}
                    tone={isBoss ? 'boss' : 'enemy'}
                    showHeart={false}
                  />
                  <div className="mt-1 flex flex-wrap items-center justify-center gap-1.5">
                    {enemy.alive && isBoss && <span className="border border-[#181A1F] bg-[#E04832] px-1.5 py-0.5 font-mono-ui text-[9.5px] font-black text-[#FFFDF8]">BOSS</span>}
                    {enemy.alive && enemy.tier === 'elite' && <span className="border border-[#181A1F] bg-[#D97706] px-1.5 py-0.5 font-mono-ui text-[9.5px] font-black text-[#FFFDF8]">ELITE</span>}
                    <span className="border-l-[3px] border-[#181A1F] bg-[#FFFDF8]/95 px-2.5 py-0.5 text-[11.5px] font-black text-[#181A1F] shadow-xs">{enemyDisplayName}</span>
                  </div>
                  {enemy.alive && <EnemyTraitBadges enemy={enemy} player={player} />}
                </div>
              )}

              {isCompact && (
                <div className={`mb-1 flex w-full flex-col items-center ${isDying ? 'animate-death-hud-fade' : ''}`}>
                  <OrnateHpBar
                    hp={isDying ? 0 : enemy.hp}
                    maxHp={enemy.maxHp}
                    delayedHp={isDying ? 0 : delayedHp}
                    block={isDying ? 0 : enemy.block}
                    width={Math.max(56, compactHpW - (enemy.alive && enemy.block > 0 ? 48 : 0))}
                    tone={isBoss ? 'boss' : 'enemy'}
                    showHeart={false}
                  />
                  <div className="mt-1 flex max-w-full flex-wrap items-center justify-center gap-1">
                    {enemy.alive && isBoss && <span className="bg-[#E04832] px-1 py-[1px] font-mono-ui text-[7.5px] font-black text-white">BOSS</span>}
                    {enemy.alive && enemy.tier === 'elite' && <span className="bg-[#D97706] px-1 py-[1px] font-mono-ui text-[7.5px] font-black text-white">ELITE</span>}
                    <span className="max-w-full truncate border-l-[3px] border-[#181A1F] bg-[#FFFDF8]/95 px-1.5 py-[1px] text-[10.5px] font-black text-[#181A1F] shadow-xs">
                      {enemyDisplayName}
                    </span>
                    {previewHitDmg !== null && (
                      <span className="border border-[#181A1F] bg-[#E04832] px-1.5 py-[1px] font-display text-[11px] font-bold leading-tight text-[#FFFDF8] shadow-md">
                        -{previewHitDmg}
                      </span>
                    )}
                  </div>
                  {enemy.alive && (
                    <div className="mt-0.5 flex max-w-full items-center justify-center">
                      <EnemyTraitBadges enemy={enemy} player={player} compact />
                    </div>
                  )}
                </div>
              )}

              <div className={`relative flex w-full items-center justify-center ${isDying ? 'animate-enemy-die' : isHit ? 'animate-enemy-hit' : actingAnimClass}`}>
                {enemy.alive && (
                  <svg viewBox="0 0 260 64" className="pointer-events-none absolute -bottom-2 w-[88%]" fill="none">
                    <ellipse cx="130" cy="34" rx="116" ry="20" stroke={isActing || isHoveredTarget ? '#E04832' : '#E04832'} strokeWidth={isActing || isHoveredTarget ? '3.2' : '2'} strokeOpacity={isHoveredTarget ? '0.95' : '0.48'} />
                    <ellipse cx="130" cy="34" rx="82" ry="12" stroke="#181A1F" strokeWidth="1.2" strokeOpacity="0.3" strokeDasharray="5 5" />
                  </svg>
                )}

                {(isActing || isHoveredTarget || isAoeHighlight || (isSelected && livingEnemies.length > 1 && !activeGesture)) && enemy.alive && (
                  <span className="pointer-events-none absolute -inset-2">
                    <span className="absolute left-0 top-0 h-5 w-5 border-l-[3.5px] border-t-[3.5px]" style={{ borderColor: isActing ? '#F0BE00' : isAoeHighlight ? '#2563EB' : '#E04832' }} />
                    <span className="absolute right-0 top-0 h-5 w-5 border-r-[3.5px] border-t-[3.5px]" style={{ borderColor: isActing ? '#F0BE00' : isAoeHighlight ? '#2563EB' : '#E04832' }} />
                    <span className="absolute bottom-0 left-0 h-5 w-5 border-b-[3.5px] border-l-[3.5px]" style={{ borderColor: isActing ? '#F0BE00' : isAoeHighlight ? '#2563EB' : '#E04832' }} />
                    <span className="absolute bottom-0 right-0 h-5 w-5 border-b-[3.5px] border-r-[3.5px]" style={{ borderColor: isActing ? '#F0BE00' : isAoeHighlight ? '#2563EB' : '#E04832' }} />
                  </span>
                )}

                <img
                  src={assetUrl(enemy.sprite ?? '/assets/enemies/origami_sentinel_v3.webp')}
                  alt={enemyDisplayName}
                  data-enemy-sprite="true"
                  draggable={false}
                  decoding="async"
                  className={`relative z-10 w-auto max-w-full object-contain drop-shadow-[0_18px_28px_rgba(24,26,31,0.22)] ${!isHit && !isDying && !isActing ? 'animate-float' : ''}`}
                  style={{ maxHeight: `${isCompact ? compactSpriteH : enemyLayout.spriteMaxH}px` }}
                />

                {isDying && (
                  <div className="pointer-events-none absolute inset-0 z-30 overflow-visible">
                    <div className="animate-death-slice absolute left-1/2 top-1/2 h-[6px] w-[240px]" style={{ background: 'linear-gradient(90deg, transparent 0%, #E04832 22%, #FFFDF8 50%, #F0BE00 78%, transparent 100%)' }} />
                    {DEATH_SHARDS.map((sh, sidx) => (
                      <span key={sidx} className="animate-death-shard absolute left-1/2 top-1/2" style={{ width: sh.size, height: sh.size, backgroundColor: sh.color, clipPath: 'polygon(50% 0%, 100% 100%, 0% 82%)', '--sx': sh.sx, '--sy': sh.sy, '--sr': sh.sr } as CSSProperties} />
                    ))}
                    <div className="animate-death-stamp absolute left-1/2 top-1/2 whitespace-nowrap border border-[#181A1F] bg-[#181A1F] px-3 py-1 font-mono-ui text-[10px] font-black text-[#F0BE00] shadow-lg">
                      {locale === 'en' ? 'UNIT TERMINATED' : 'UNIT // 瓦解'}
                    </div>
                  </div>
                )}

                {slashList
                  .filter((s) => s.targetUid === enemy.uid)
                  .map((s) => (
                    <svg key={s.id} viewBox="0 0 180 180" className="pointer-events-none absolute inset-0 z-20 m-auto h-[170px] w-[170px]">
                      <path d="M24 148 Q92 84 156 26" stroke="#181A1F" strokeWidth="8" strokeLinecap="round" fill="none" className="animate-slash" />
                      <path d="M24 148 Q92 84 156 26" stroke="#F0BE00" strokeWidth="4" strokeLinecap="round" fill="none" className="animate-slash" />
                    </svg>
                  ))}

                {battle.events
                  .filter((ev) => ev.target === enemy.uid)
                  .map((ev, idx) => (
                    <div
                      key={ev.id}
                      data-enemy-popup={ev.target}
                      className="animate-pop-float pointer-events-none absolute left-1/2 z-30 whitespace-nowrap font-display text-xl font-bold lg:text-2xl"
                      style={{
                        top: `calc(16% + ${idx * 40}px)`,
                        color: ev.kind === 'damage' ? '#E04832' : ev.kind === 'spark' ? '#7C3AED' : ev.kind === 'block' ? '#2563EB' : '#B45309',
                        textShadow: '0 2px 0 #FFFDF8, 0 -2px 0 #FFFDF8, 2px 0 0 #FFFDF8, -2px 0 0 #FFFDF8, 0 5px 12px rgba(24,26,31,0.3)',
                      }}
                    >
                      {tCombatPopup(ev.text)}
                    </div>
                  ))}
              </div>

              {!isCompact && previewHitDmg !== null && (
                <div className="pointer-events-none mt-2 border border-[#181A1F] bg-[#E04832] px-3 py-0.5 font-display text-xs font-bold text-[#FFFDF8] shadow-md">
                  {ui.battle.previewDmg(previewHitDmg)}
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Invisible cast-zone geometry marker (geometry checks also read handZoneRef directly). */}
      <div
        data-cast-zone="arena"
        aria-hidden="true"
        className="pointer-events-none absolute left-0 right-0"
        style={{
          top: isCompact ? statusStripTopCss : isShortDesktop ? 44 : 60,
          bottom: compactLandscape ? handBoxCssHeight + 6 : handBoxCssHeight + 60,
        }}
      />

      {/* ===== FLOATING DOCKS (canonical desktop sizing inside stage; scaled by stage transform) ===== */}
      {!isCompact ? (
        <>
          <div
            data-battle-hud="true"
            style={{ bottom: desktopHandBottomPx, left: 24 }}
            className="ark-enter-up absolute z-40 flex items-end gap-2"
          >
            {drawDockButtonJsx}
            {coopChatDockJsx}
          </div>
          <div
            data-battle-hud="true"
            data-desktop-player-hud="true"
            style={{
              bottom: Math.round(desktopHandBottomPx + 76 + 14),
              right: 24,
            }}
            className="ark-enter-up pointer-events-auto absolute z-40 flex w-[328px] flex-col items-start gap-1.5 select-none"
          >
            <div className="flex w-full items-center gap-2.5">
              <div data-player-avatar="true" className="h-[46px] w-[46px] shrink-0">
                <ArkFrame
                  chamfer={{ tl: 9, tr: 3, br: 9, bl: 3 }}
                  fill="#FFFDF8"
                  stroke="#181A1F"
                  strokeWidth={1.8}
                  shadow="drop-shadow(0 4px 10px rgba(24,26,31,0.22))"
                  className="h-full w-full"
                >
                  <div
                    className="h-full w-full overflow-hidden bg-[#EDE7D9]"
                    style={{
                      clipPath:
                        'polygon(9px 0, 100% 0, 100% calc(100% - 9px), calc(100% - 9px) 100%, 0 100%, 0 9px)',
                    }}
                  >
                    <img
                      src={assetUrl(char.sprites?.portrait ?? char.sprite)}
                      alt={char.name}
                      draggable={false}
                      decoding="async"
                      className={`${
                        char.sprites?.portrait
                          ? 'pointer-events-none h-full w-full object-cover object-top'
                          : 'pointer-events-none h-full w-full object-cover'
                      } ${coop && player.hp <= 0 ? 'grayscale opacity-70' : ''}`}
                      style={
                        char.sprites?.portrait
                          ? undefined
                          : {
                              objectPosition: avatarCrop.chipOrigin,
                              transform: `scale(${avatarCrop.chipScale})`,
                              transformOrigin: avatarCrop.chipOrigin,
                            }
                      }
                    />
                  </div>
                </ArkFrame>
              </div>
              <PlayerTelemetryBar
                hp={player.hp}
                maxHp={player.maxHp}
                block={player.block}
                energy={player.energy}
                maxEnergy={player.maxEnergy}
                width={196}
                capWidth={60}
              />
            </div>

            <div
              data-player-status-badges="true"
              className={`flex w-full flex-wrap items-center justify-start ${
                unifiedStatusCounters.length + 1 <= 6
                  ? 'gap-1.5'
                  : unifiedStatusCounters.length + 1 <= 10
                    ? 'gap-1'
                    : 'gap-[3px]'
              }`}
            >
              {battleStandaloneActionsJsx}
              <HandLimitBadge
                handCount={handCount}
                limitInfo={handLimitInfo}
                size={desktopCounterSize}
              />
              {unifiedStatusCounters.map((item) =>
                item.kind === 'm' ? (
                  <StatusCounterBadge
                    key={item.b.key}
                    value={item.b.value}
                    cornerTag={item.b.cornerTag}
                    title={item.b.title}
                    category={item.b.category}
                    description={item.b.description}
                    liveNote={item.b.liveNote}
                    artCardId={item.b.artCardId}
                    artMotif={item.b.artMotif}
                    accentColor={item.b.accentColor}
                    strokeColor={item.b.strokeColor}
                    size={desktopCounterSize}
                    dimmed={item.b.dimmed}
                    dataAttr={{ 'data-counter-badge': item.b.key }}
                  />
                ) : (
                  <ActivePowerBadge key={item.pw.id} power={item.pw} size={desktopCounterSize} />
                )
              )}
            </div>
          </div>
          <div
            data-battle-hud="true"
            style={{ bottom: desktopHandBottomPx, right: 24 }}
            className="ark-enter-up absolute z-40 flex items-end gap-2"
          >
            {rightDockButtonsJsx}
          </div>
        </>
      ) : (
        <div
          data-battle-hud="true"
          style={{
            paddingBottom: 'calc(5px + env(safe-area-inset-bottom, 0px))',
            paddingLeft: 'max(8px, env(safe-area-inset-left, 0px))',
            paddingRight: 'max(8px, env(safe-area-inset-right, 0px))',
          }}
          className="pointer-events-none absolute inset-x-0 bottom-0 z-40 flex items-end justify-between gap-2"
        >
          <div className="pointer-events-auto flex shrink-0 items-end gap-1.5">
            <ScaledBox width={120} height={76} scale={compactLandscape ? 0.62 : 0.66}>
              {drawDockButtonJsx}
            </ScaledBox>
            {coopChatDockJsx}
          </div>
          <div className="pointer-events-auto shrink-0">
            <ScaledBox width={328} height={76} scale={compactLandscape ? 0.6 : 0.62}>
              <div className="flex h-[76px] w-[328px] items-end gap-2">{rightDockButtonsJsx}</div>
            </ScaledBox>
          </div>
        </div>
      )}

      {isCompact && (
        <div
          ref={heroStageRef}
          data-player-hud-strip="true"
          data-battle-hud="true"
          style={{
            left: hudStripLeftPx,
            right: compactLandscape ? undefined : hudStripLeftPx,
            width: compactLandscape ? hudStripWidthPx : undefined,
            height: hudStripHeightPx,
            bottom: `calc(${Math.round(hudBottomOffsetPx)}px + env(safe-area-inset-bottom, 0px))`,
            zIndex: 35,
            backgroundColor: 'transparent',
          }}
          className="pointer-events-auto absolute select-none"
        >
          <div className={`flex h-full w-full items-start ${compactLandscape ? 'gap-2' : 'gap-2.5'}`}>
            {/* Left column: angled ArkFrame avatar on top, unified adaptive counters directly underneath */}
            <div className={`flex shrink-0 flex-col items-start ${compactLandscape ? 'w-[38px]' : 'w-[44px]'}`}>
              <div
                data-player-avatar="true"
                className={`relative ${compactLandscape ? 'h-[38px] w-[38px]' : 'h-[44px] w-[44px]'}`}
              >
                {coop && activePingsBySlot[coop.mySlot] && (
                  <div className="pointer-events-none absolute bottom-[calc(100%+6px)] left-0 z-50">
                    <ComicSpeechBubble
                      key={activePingsBySlot[coop.mySlot].id}
                      slot={coop.mySlot}
                      slotColor={COOP_SLOT_COLORS[coop.mySlot % COOP_SLOT_COLORS.length]}
                      playerName={activePingsBySlot[coop.mySlot].playerName}
                      text={getPingText(activePingsBySlot[coop.mySlot].pingId)}
                      tail="down"
                      tailAlign="left"
                      compact
                    />
                  </div>
                )}
                <ArkFrame
                  chamfer={{ tl: 8, tr: 3, br: 8, bl: 3 }}
                  fill="#FFFDF8"
                  stroke="#181A1F"
                  strokeWidth={1.8}
                  shadow="drop-shadow(0 4px 10px rgba(24,26,31,0.22))"
                  className="h-full w-full"
                >
                  <div
                    className="h-full w-full overflow-hidden bg-[#EDE7D9]"
                    style={{
                      clipPath: 'polygon(8px 0, 100% 0, 100% calc(100% - 8px), calc(100% - 8px) 100%, 0 100%, 0 8px)',
                    }}
                  >
                    <img
                      src={assetUrl(char.sprites?.portrait ?? char.sprite)}
                      alt={char.name}
                      draggable={false}
                      decoding="async"
                      className={`${
                        char.sprites?.portrait
                          ? 'pointer-events-none h-full w-full object-cover object-top'
                          : 'pointer-events-none h-full w-full object-cover'
                      } ${coop && player.hp <= 0 ? 'grayscale opacity-70' : ''}`}
                      style={
                        char.sprites?.portrait
                          ? undefined
                          : {
                              objectPosition: avatarCrop.chipOrigin,
                              transform: `scale(${avatarCrop.chipScale})`,
                              transformOrigin: avatarCrop.chipOrigin,
                            }
                      }
                    />
                  </div>
                </ArkFrame>
              </div>

              <div
                data-player-status-badges="true"
                style={{ width: compactLandscape ? 196 : Math.min(352, viewportW - 20) }}
                className={`mt-1 flex flex-nowrap items-center overflow-x-auto no-scrollbar ${
                  unifiedStatusCounters.length + 1 <= 6 ? 'gap-1' : 'gap-[3px]'
                }`}
              >
                {battleStandaloneActionsJsx}
                <HandLimitBadge
                  handCount={handCount}
                  limitInfo={handLimitInfo}
                  size={mobileCounterSize}
                />
                {unifiedStatusCounters.map((item) =>
                  item.kind === 'm' ? (
                    <StatusCounterBadge
                      key={item.b.key}
                      value={item.b.value}
                      cornerTag={item.b.cornerTag}
                      title={item.b.title}
                      category={item.b.category}
                      description={item.b.description}
                      liveNote={item.b.liveNote}
                      artCardId={item.b.artCardId}
                      artMotif={item.b.artMotif}
                      accentColor={item.b.accentColor}
                      strokeColor={item.b.strokeColor}
                      size={mobileCounterSize}
                      dimmed={item.b.dimmed}
                      dataAttr={{ 'data-counter-badge': item.b.key }}
                    />
                  ) : (
                    <ActivePowerBadge key={item.pw.id} power={item.pw} size={mobileCounterSize} />
                  )
                )}
              </div>
            </div>

            {/* Right column (aligned with avatar top): integrated dual-bar HP+Armor / Compute */}
            <div className="flex min-w-0 flex-1 items-center gap-2 pt-[2px]">
              <PlayerTelemetryBar
                compact
                hp={player.hp}
                maxHp={player.maxHp}
                block={player.block}
                energy={player.energy}
                maxEnergy={player.maxEnergy}
                width={compactLandscape ? 116 : 154}
                capWidth={compactLandscape ? 42 : 48}
              />
              {coop && (
                <div
                  data-player-slot-badge="true"
                  title={`P${coop.mySlot + 1} · ${locale === 'en' ? 'You' : '自己'}`}
                  className="pointer-events-none flex shrink-0 items-center"
                >
                  <CoopSlotBadge
                    slot={coop.mySlot}
                    color={COOP_SLOT_COLORS[coop.mySlot % COOP_SLOT_COLORS.length]}
                    compact
                  />
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {isCompact && battle.events.some((ev) => ev.target === 'player') && (
        <div
          className="pointer-events-none absolute z-40 whitespace-nowrap font-display text-base font-bold"
          style={{
            left: Math.max(12, hudStripLeftPx + 46),
            bottom: `calc(${Math.round(hudBottomOffsetPx + hudStripHeightPx + 2)}px + env(safe-area-inset-bottom, 0px))`,
          }}
        >
          {battle.events
            .filter((ev) => ev.target === 'player')
            .map((ev, idx) => (
              <div
                key={ev.id}
                className="animate-pop-float"
                style={{
                  marginTop: `${idx * 4}px`,
                  color: ev.kind === 'damage' ? '#E04832' : ev.kind === 'block' ? '#2563EB' : ev.kind === 'spark' ? '#7C3AED' : '#B45309',
                  textShadow: '0 2px 0 #FFFDF8, 0 -1px 0 #FFFDF8, 1px 0 0 #FFFDF8, -1px 0 0 #FFFDF8, 0 4px 10px rgba(24,26,31,0.28)',
                }}
              >
                {tCombatPopup(ev.text)}
              </div>
            ))}
        </div>
      )}

      {/* ===== TRANSPARENT FLOATING HAND FAN (identical CardView & geometry language on desktop and mobile) ===== */}
      <div
        ref={handZoneRef}
        data-testid="battle-hand-zone"
        data-hand-scale={fanLayout.scale.toFixed(3)}
        data-hand-screen-scale={(fanLayout.scale * stageScale).toFixed(3)}
        data-fan-step={fanLayout.stepX.toFixed(2)}
        data-fan-screen-step={(fanLayout.stepX * stageScale).toFixed(2)}
        onClick={(e) => e.stopPropagation()}
        className="pointer-events-none absolute z-30"
        style={
          isCompact
            ? {
                left: handLeftPx,
                right: handRightPx,
                bottom: `calc(${fanBottomOffsetPx}px + env(safe-area-inset-bottom, 0px))`,
                height: handBoxCssHeight,
                zIndex: gesture && (gesturePhase === 'pressing' || gesturePhase === 'dragging') ? 60 : 30,
              }
            : {
                left: leftReserve,
                right: rightReserve,
                bottom: desktopHandBottomPx,
                height: handBoxCssHeight,
                zIndex: gesture && (gesturePhase === 'pressing' || gesturePhase === 'dragging') ? 60 : 30,
              }
        }
      >
        {player.hand.map((inst, idx) => {
          const resolved = resolveCard(inst);
          const effCost = getCardEffectiveCost(player, resolved);
          const playable = !endingTurn && !coopMyEnded && player.hp > 0 && canPlayCard(battle, inst.uid);
          const selected = gesture?.cardUid === inst.uid && (gesturePhase === 'aiming' || gesturePhase === 'pressing' || gesturePhase === 'dragging');
          const isHovered = hoveredIdx === idx && !gesture && !endingTurn;
          const isDraggingSource = gesture?.cardUid === inst.uid && gesturePhase === 'dragging';
          const isTouchPressZoom = Boolean(
            gesture &&
              gesture.cardUid === inst.uid &&
              gesturePhase === 'pressing' &&
              (isCompact || gesture.pointerType === 'touch')
          );
          const isActiveTouchCard = Boolean(isCompact && gesture && gesture.cardUid === inst.uid && (gesturePhase === 'pressing' || gesturePhase === 'dragging'));
          const pos = fanLayout.cards[idx];
          if (!pos) return null;
          const animInfo = drawAnims.get(inst.uid);

          let cardBottomCss: string | number = pos.bottom;
          let cardTransform = '';
          let cardTransition: string | undefined = undefined;
          let cardZ = isHovered ? 80 : isDraggingSource ? 45 : pos.zIndex;
          let cardOpacity = 1;

          const isAimingCard = Boolean(gesture && gesture.cardUid === inst.uid && gesturePhase === 'aiming');
          if (isTouchPressZoom) {
            // Single-step real physical hand-card zoom immediately on press (no 2-stage jump, no overlay/portal/clone).
            if (isCompact) {
              const targetVisualScale = Math.min(0.96, (viewportW - 28) / CARD_BASE_W, (viewportH * 0.52) / CARD_BASE_H);
              const inspectRelScale = fanLayout.scale > 0
                ? Math.max(1.45, targetVisualScale / fanLayout.scale)
                : 1.75;
              const visW = fanLayout.cardWidth * inspectRelScale;
              const visH = fanLayout.cardHeight * inspectRelScale;
              const restCenterX = handLeftPx + fanAvailableW / 2 + pos.x;
              const clampedCenterX = Math.max(12 + visW / 2, Math.min(viewportW - 12 - visW / 2, restCenterX));
              const inspectDx = clampedCenterX - restCenterX;
              const handBottomY = viewportH - fanBottomOffsetPx;
              const restBottomY = handBottomY - pos.bottom;
              const topMargin = isShortDesktop ? 44 : 52;
              const inspectTy = Math.max(topMargin + visH - restBottomY, -48);
              cardTransform = `translateX(-50%) translate3d(${inspectDx.toFixed(1)}px, ${inspectTy.toFixed(1)}px, 0) rotate(0deg) scale(${inspectRelScale.toFixed(3)})`;
            } else {
              // Compute target placement in screen coordinates so the enlarged card lands cleanly
              // below the scaled top bar and within the screen, then convert back to stage px.
              const hasTopStickers = Boolean(
                (resolved.affixes && resolved.affixes.length > 0) ||
                  resolved.doubleEffect ||
                  resolved.openSourced ||
                  resolved.permanentOpenSourced ||
                  effCost !== resolved.baseCost
              );
              const topMarginScreen = (isShortDesktop ? 40 : 56) * stageScale + (hasTopStickers ? 24 : 8);
              const availHScreen = Math.max(180, viewportH - topMarginScreen - 10);
              const targetScreenScale = Math.min(
                1.0,
                (viewportW * 0.44) / CARD_BASE_W,
                (availHScreen * 0.94) / CARD_BASE_H
              );
              const restingScreenScale = Math.max(0.01, fanLayout.scale * stageScale);
              const inspectRelScale = Math.max(1.3, targetScreenScale / restingScreenScale);
              const visWScreen = fanLayout.cardWidth * stageScale * inspectRelScale;
              const visHScreen = fanLayout.cardHeight * stageScale * inspectRelScale;
              const handCenterScreenX =
                (leftReserve * stageScale + (viewportW - rightReserve * stageScale)) / 2;
              const restCenterScreenX = handCenterScreenX + pos.x * stageScale;
              const clampedCenterScreenX = Math.max(
                12 + visWScreen / 2,
                Math.min(viewportW - 12 - visWScreen / 2, restCenterScreenX)
              );
              const inspectDxScreen = clampedCenterScreenX - restCenterScreenX;
              const handBottomScreenY = viewportH - desktopHandBottomPx * stageScale;
              const restBottomScreenY = handBottomScreenY - pos.bottom * stageScale;
              const desiredBottomScreenY = Math.min(
                viewportH - 10,
                Math.round(topMarginScreen + visHScreen + Math.max(0, (availHScreen - visHScreen) * 0.35))
              );
              const tyScreen = desiredBottomScreenY - restBottomScreenY;
              cardTransform = `translateX(-50%) translate3d(${(inspectDxScreen / stageScale).toFixed(1)}px, ${(tyScreen / stageScale).toFixed(1)}px, 0) rotate(0deg) scale(${inspectRelScale.toFixed(3)})`;
            }
            cardTransition = 'transform 180ms cubic-bezier(0.22, 1, 0.36, 1)';
            cardZ = 100;
            cardOpacity = 1;
          } else if (isCompact) {
            if (isActiveTouchCard && gesture) {
              const m = compactCardMotion(
                gesture,
                resolved.target === 'enemy' || resolved.target === 'ally'
              );
              cardTransform = `translateX(-50%) translate3d(${m.dx.toFixed(1)}px, ${m.ty.toFixed(1)}px, 0) rotate(0deg) scale(${COMPACT_PRESS_SCALE})`;
              cardTransition = gesturePhase === 'dragging' ? 'none' : 'transform 150ms cubic-bezier(0.22, 1, 0.36, 1)';
              cardZ = 98;
            } else if (isAimingCard) {
              cardBottomCss = pos.bottom + AIM_LIFT;
              cardTransform = `translateX(-50%) rotate(0deg) scale(${AIM_SCALE})`;
              cardTransition = 'transform 160ms cubic-bezier(0.22, 1, 0.36, 1), bottom 160ms cubic-bezier(0.22, 1, 0.36, 1)';
              cardZ = 96;
            } else {
              cardTransform = `translateX(-50%) rotate(${pos.rotation}deg) scale(1)`;
              cardTransition = 'transform 190ms cubic-bezier(0.22, 1, 0.36, 1)';
              cardZ = pos.zIndex;
            }
            cardOpacity = 1;
          } else if (
            gesture &&
            gesture.cardUid === inst.uid &&
            (gesturePhase === 'pressing' || gesturePhase === 'dragging')
          ) {
            const m = desktopCardMotion(
              gesture,
              resolved.target === 'enemy' || resolved.target === 'ally'
            );
            cardBottomCss = pos.bottom;
            cardTransform = `translateX(-50%) translate3d(${(m.dx / stageScale).toFixed(1)}px, ${(m.ty / stageScale).toFixed(1)}px, 0) rotate(0deg) scale(${DESKTOP_PRESS_SCALE})`;
            cardTransition =
              gesturePhase === 'dragging'
                ? 'none'
                : 'transform 190ms cubic-bezier(0.22, 1, 0.36, 1)';
            cardZ = 98;
            cardOpacity = 1;
          } else if (isAimingCard) {
            cardBottomCss = pos.bottom + AIM_LIFT;
            cardTransform = `translateX(-50%) rotate(0deg) scale(${AIM_SCALE})`;
            cardTransition = 'transform 180ms cubic-bezier(0.22, 1, 0.36, 1), bottom 180ms cubic-bezier(0.22, 1, 0.36, 1)';
            cardZ = 96;
            cardOpacity = 1;
          } else {
            const restingScreenScale = Math.max(0.01, fanLayout.scale * stageScale);
            const targetHoverScreenScale = Math.min(
              1.04,
              (viewportW * 0.34) / CARD_BASE_W,
              (viewportH * (viewportH < 520 ? 0.8 : 0.48)) / CARD_BASE_H
            );
            const hoverScale = isHovered
              ? Math.max(1.22, targetHoverScreenScale / restingScreenScale)
              : 1;
            const rot = isHovered ? 0 : pos.rotation;
            const lift = isHovered ? 26 : 0;
            let hoverDx = 0;
            if (isHovered) {
              const visWScreen = fanLayout.cardWidth * stageScale * hoverScale;
              const handCenterScreenX =
                (leftReserve * stageScale + (viewportW - rightReserve * stageScale)) / 2;
              const restCenterScreenX = handCenterScreenX + pos.x * stageScale;
              const clampedCenterScreenX = Math.max(
                12 + visWScreen / 2,
                Math.min(viewportW - 12 - visWScreen / 2, restCenterScreenX)
              );
              hoverDx = (clampedCenterScreenX - restCenterScreenX) / stageScale;
            }
            cardBottomCss = pos.bottom + lift;
            cardTransform = isHovered
              ? `translateX(-50%) translate3d(${hoverDx.toFixed(1)}px, 0, 0) rotate(${rot}deg) scale(${hoverScale.toFixed(3)})`
              : `translateX(-50%) rotate(${rot}deg) scale(${hoverScale})`;
            cardTransition = 'transform 190ms cubic-bezier(0.22, 1, 0.36, 1), opacity 150ms ease-out';
            cardOpacity = 1;
          }

          return (
            <div
              key={inst.uid}
              data-hand-card={inst.uid}
              data-card-target={resolved.target}
              className="battle-hand-card absolute select-none"
              style={{
                left: `calc(50% + ${pos.x}px)`,
                bottom: cardBottomCss,
                width: fanLayout.cardWidth,
                height: fanLayout.cardHeight,
                transform: cardTransform,
                transition: cardTransition,
                transformOrigin: '50% 100%',
                zIndex: cardZ,
                opacity: cardOpacity,
              }}
              onPointerEnter={(e) => {
                if (
                  e.pointerType === 'mouse' &&
                  isFinePointer() &&
                  !(e.nativeEvent as PointerEvent & { sourceCapabilities?: { firesTouchEvents?: boolean } }).sourceCapabilities?.firesTouchEvents
                ) {
                  setHoveredIdx(idx);
                }
              }}
              onPointerLeave={(e) => {
                if (e.pointerType === 'mouse') setHoveredIdx((prev) => (prev === idx ? null : prev));
              }}
            >
              <div
                key={animInfo ? animInfo.gen : 'static'}
                data-hand-morph={handMorphUids.has(inst.uid) ? 'true' : undefined}
                className={`flex w-full items-center justify-center ${animInfo ? 'animate-draw-in' : ''} ${handMorphUids.has(inst.uid) ? 'animate-hand-morph' : ''}`}
                style={animInfo ? { animationDelay: `${animInfo.delay}ms` } : undefined}
              >
                <CardView
                  instance={inst}
                  effectiveCost={effCost}
                  scale={fanLayout.scale}
                  playable={playable}
                  thinkReady={playable && isCardThinkReady(player, resolved)}
                  starReady={
                    playable &&
                    getCardAspectMatch(player, resolved, inst, handAspectStatus).anyCondTriggered
                  }
                  igniteReady={
                    playable &&
                    resolved.chemTag === 'ignite' &&
                    isGeminiCardIgniteReady(player.hand, inst.uid, player)
                  }
                  disabled={!playable}
                  selected={selected || (isDraggingSource && activeCardRaw?.target === 'enemy')}
                  showKeywords={false}
                  nativeTitle={false}
                  stickerSpace="bleed"
                  onPointerDown={(e) => handleCardPointerDown(e, inst.uid)}
                />
              </div>
            </div>
          );
        })}
      </div>

      {/* ===== CO-OP OVERLAYS (zero impact on single-player when `coop` is undefined) ===== */}
      {coop && coopBattle && coopTeammates.length > 0 && (
        <div
          data-coop-teammates-hud="true"
          data-coop-mobile-teammates={isCompact ? 'true' : undefined}
          data-coop-teammate-hud-position={
            compactTeammatesMoved ? 'between-enemy-and-player' : 'top'
          }
          style={{
            ...(compactTeammatesMoved
              ? {
                  bottom: `calc(${Math.round(compactTeammateBottomPx)}px + env(safe-area-inset-bottom, 0px))`,
                }
              : {
                  top: isCompact
                    ? 'calc(78px + env(safe-area-inset-top, 0px))'
                    : isShortDesktop
                      ? 46
                      : 64,
                }),
          }}
          className={`pointer-events-auto absolute z-35 flex ${
            isCompact
              ? 'left-2 right-2 flex-row items-start gap-1'
              : 'left-3 w-[276px] flex-col gap-1.5'
          }`}
        >
          {coopTeammates.map((m, idx) => {
            const tp = coopBattle.players[m.slot];
            if (!tp) return null;
            const tColor = COOP_SLOT_COLORS[m.slot % COOP_SLOT_COLORS.length];
            const tChar = tCharacter(m.characterId);
            const tTargeted = Object.values(coopBattle.coopEnemyTargets ?? {}).some(
              (t) => t === m.slot || t === 'all'
            );
            const tEnded = Boolean(coopEndedMap[m.slot]);
            const tTargetable = isAllyTargetable(m.slot);
            const tHovered = isAllyTargetAim && hoveredAllySlot === m.slot && tTargetable;
            const mobileTailAlign =
              idx === 0 ? 'left' : idx === coopTeammates.length - 1 ? 'right' : 'center';
            const mobileBubblePosClass =
              mobileTailAlign === 'left'
                ? 'left-0'
                : mobileTailAlign === 'right'
                  ? 'right-0'
                  : 'left-1/2 -translate-x-1/2';
            return (
              <div
                key={m.playerId}
                data-ally-slot={tTargetable ? m.slot : undefined}
                data-ally-target-state={
                  tHovered ? 'hover' : isAllyTargetAim && tTargetable ? 'available' : 'none'
                }
                onClick={(e) => {
                  e.stopPropagation();
                  handleAllyClick(m.slot);
                }}
                className={`relative ${isCompact ? 'min-w-0 flex-1 max-w-[126px]' : 'w-full'} ${
                  isAllyTargetAim && tTargetable
                    ? 'cursor-pointer'
                    : ''
                }`}
              >
                {isAllyTargetAim && tTargetable && (
                  <span
                    data-ally-target-ring={m.slot}
                    className="pointer-events-none absolute -inset-1 z-20 border-2 transition-all duration-150"
                    style={{
                      borderStyle: tHovered ? 'solid' : 'dashed',
                      borderColor: tHovered ? tColor : 'rgba(24,26,31,0.55)',
                      boxShadow: tHovered
                        ? `0 0 0 5px ${tColor}33, 0 0 24px ${tColor}aa`
                        : undefined,
                    }}
                  />
                )}
                {isCompact && isAllyTargetAim && tTargetable && (
                  <span className="pointer-events-none absolute -top-4 left-1/2 z-30 -translate-x-1/2">
                    <CoopSlotBadge slot={m.slot} color={tColor} compact targeting />
                  </span>
                )}
                <TeammateStatusCard
                  slot={m.slot}
                  slotColor={tColor}
                  displayName={m.displayName}
                  avatarSrc={assetUrl(tChar.sprites?.portrait ?? tChar.sprite)}
                  hp={tp.hp}
                  maxHp={tp.maxHp}
                  block={tp.block}
                  energy={tp.energy}
                  maxEnergy={tp.maxEnergy}
                  ended={tEnded}
                  targeted={tTargeted}
                  compact={isCompact}
                  canReboot={false}
                />
                {battle.events
                  .filter((ev) => ev.target === tp.id)
                  .map((ev, evIdx) => (
                    <span
                      key={ev.id}
                      className="animate-pop-float pointer-events-none absolute left-1/2 z-50 whitespace-nowrap font-display text-[12px] font-bold leading-none"
                      style={{
                        bottom: `calc(100% + ${5 + evIdx * 16}px)`,
                        color:
                          ev.kind === 'damage'
                            ? '#E04832'
                            : ev.kind === 'block'
                              ? '#2563EB'
                              : ev.kind === 'spark'
                                ? '#7C3AED'
                                : '#B45309',
                        textShadow:
                          '0 1px 0 #FFFDF8, 0 -1px 0 #FFFDF8, 1px 0 0 #FFFDF8, -1px 0 0 #FFFDF8, 0 3px 8px rgba(24,26,31,0.26)',
                      }}
                    >
                      {tCombatPopup(ev.text)}
                    </span>
                  ))}
                {isCompact && activePingsBySlot[m.slot] && (
                  <div
                    className={`pointer-events-none absolute z-50 ${
                      compactTeammatesMoved ? 'bottom-[calc(100%+8px)]' : 'top-[calc(100%+6px)]'
                    } ${mobileBubblePosClass}`}
                  >
                    <ComicSpeechBubble
                      key={activePingsBySlot[m.slot].id}
                      slot={m.slot}
                      slotColor={tColor}
                      playerName={activePingsBySlot[m.slot].playerName}
                      text={getPingText(activePingsBySlot[m.slot].pingId)}
                      tail={compactTeammatesMoved ? 'down' : 'up'}
                      tailAlign={mobileTailAlign}
                      compact
                    />
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {coop && player.hp <= 0 && battle.status === 'ongoing' && (
        <div
          data-coop-downed-banner="true"
          className="pointer-events-none fixed left-1/2 z-[45] -translate-x-1/2"
          style={{
            bottom: isCompact
              ? `calc(${Math.round(
                  hudBottomOffsetPx +
                    hudStripHeightPx +
                    (compactTeammatesMoved ? compactTeammateStripHeightPx + compactTeammateStripGapPx + 8 : 14)
                )}px + env(safe-area-inset-bottom, 0px))`
              : Math.round(desktopHandBottomPx + handBoxCssHeight + 16),
          }}
        >
          <ArkFrame
            chamfer={{ tl: 8, tr: 4, br: 8, bl: 4 }}
            fill="rgba(24,26,31,0.92)"
            stroke="#E04832"
            strokeWidth={1.8}
            shadow="drop-shadow(0 6px 14px rgba(24,26,31,0.32))"
          >
            <span
              className={`block whitespace-nowrap font-black tracking-[0.04em] text-[#FFFDF8] ${
                isCompact ? 'px-3 py-1 text-[11px]' : 'px-4 py-1.5 text-[12.5px]'
              }`}
            >
              {locale === 'en'
                ? 'DOWNED · SPECTATING TEAMMATES (REVIVES ON VICTORY)'
                : '已阵亡 · 观战队友中（赢得本场战斗后将自动复活）'}
            </span>
          </ArkFrame>
        </div>
      )}

      </div>
      {coop && (
        <CoopCardQueue
          entries={coop.room.cardQueue}
          battleKey={battle.seed}
          compact={isCompact}
          style={
            isCompact
              ? {
                  bottom: `calc(${Math.round(compactQueueBottomPx)}px + env(safe-area-inset-bottom, 0px))`,
                }
              : undefined
          }
          className={`fixed z-35 -translate-x-1/2 ${
            isCompact ? 'left-1/2' : 'left-[61%] top-[40%]'
          }`}
        />
      )}

      {/* ===== SHARED FLYING / TRANSFER / TURN BANNER VFX (rendered once for desktop AND mobile) ===== */}
      {flyingCards.map((fc) => (
        <div
          key={fc.id}
          className={`pointer-events-none fixed z-50 ${fc.exhaust ? 'animate-exhaust-vanish' : 'animate-fly-discard'}`}
          style={{ left: fc.startX, top: fc.startY, animationDelay: `${fc.delayMs}ms`, '--dx': `${fc.dx}px`, '--dy': `${fc.dy}px` } as CSSProperties}
        >
          <CardView instance={fc.instance} scale={isCompact ? 0.44 : 0.56} playable showKeywords={false} nativeTitle={false} stickerSpace="bleed" />
        </div>
      ))}

      {transferCards.map((tc) => (
        <div
          key={tc.id}
          className="animate-card-transfer pointer-events-none fixed z-[55]"
          style={{
            left: tc.startX,
            top: tc.startY,
            marginLeft: tc.style === 'shuffle' ? '-34px' : '-64px',
            marginTop: tc.style === 'shuffle' ? '-48px' : '-92px',
            animationDelay: `${tc.delayMs}ms`,
            '--tx': `${tc.tx}px`,
            '--ty': `${tc.ty}px`,
            '--arc': `${tc.arc}px`,
          } as CSSProperties}
        >
          {tc.style === 'shuffle' ? (
            <div className="relative flex h-[96px] w-[68px] flex-col items-center justify-center overflow-hidden border-[2px] border-[#F0BE00] bg-[#181A1F] shadow-[0_10px_22px_rgba(24,26,31,0.45)]">
              <span className="absolute inset-x-0 top-0 h-[4px] bg-[#F0BE00]" />
              <span className="font-display text-[13px] font-black text-[#F0BE00]">EVAL</span>
              <span className="font-mono-ui text-[8px] font-bold text-[#FFFDF8]/70">SHUFFLE</span>
            </div>
          ) : (
            <div style={{ filter: tc.style === 'busy' ? 'drop-shadow(0 0 14px rgba(217,119,6,0.85))' : tc.style === 'status' ? 'drop-shadow(0 0 14px rgba(124,58,237,0.85))' : 'drop-shadow(0 8px 16px rgba(24,26,31,0.35))' }}>
              <CardView instance={{ uid: `tf_${tc.id}`, defId: tc.cardDefId, upgraded: Boolean(tc.upgraded) }} scale={isCompact ? 0.42 : 0.52} playable={false} showKeywords={false} nativeTitle={false} stickerSpace="bleed" />
            </div>
          )}
        </div>
      ))}

      {turnBanner && (
        <div key={turnBanner.id} className="animate-turn-banner pointer-events-none fixed inset-x-0 top-[44%] z-[60] flex items-center justify-center">
          <div className={`relative flex w-full items-center justify-center border-y-[2px] border-[#181A1F] bg-[#181A1F]/92 shadow-[0_14px_34px_rgba(24,26,31,0.38)] ${isCompact ? 'max-w-[360px] gap-2 px-4 py-2.5' : 'max-w-[540px] gap-4 px-10 py-3'}`}>
            <span className="h-6 w-2 shrink-0" style={{ backgroundColor: turnBanner.accent, transform: 'skewX(-20deg)' }} />
            <span className={`font-mono-ui font-black tracking-[0.2em] ${isCompact ? 'text-[9px]' : 'text-[11px]'}`} style={{ color: turnBanner.accent }}>{turnBanner.code}</span>
            <span className="h-4 w-[1px] bg-[#FFFDF8]/30" />
            <span className={`font-display font-black tracking-[0.1em] text-[#FFFDF8] ${isCompact ? 'text-[17px]' : 'text-[22px]'}`}>{turnBanner.label}</span>
            <span className="h-6 w-2 shrink-0" style={{ backgroundColor: turnBanner.accent, transform: 'skewX(-20deg)' }} />
          </div>
        </div>
      )}

      {/* ===== COMPACT MOBILE ASSISTANT STRIP ===== */}
      {isCompact && (player.assistants?.length ?? 0) > 0 && (
        <div
          data-assistant-strip-mobile="true"
          className="fixed inset-x-2 z-[28] flex items-center justify-center gap-1.5"
          style={{ bottom: `${hudBottomOffsetPx + hudStripHeightPx + 6}px` }}
        >
          {(player.assistants ?? []).map((asst, aIdx) => {
            const rDef = ASSISTANT_ROLE_DEFS[asst.role];
            const tb = getTungstenBonus(player);
            const aHovered = isAssistantTargetAim && hoveredAssistantSlot === aIdx;
            const durText = player.powers.claudeInfiniteAssistants ? '∞' : `${asst.durability}`;
            return (
              <div
                key={asst.uid}
                data-assistant-slot={aIdx}
                onClick={(e) => {
                  e.stopPropagation();
                  handleAssistantClick(aIdx);
                }}
                className="relative flex items-center gap-1 border-[1.5px] bg-[#FFFDF8]/95 px-1.5 py-0.5 shadow-sm"
                style={{
                  borderColor: aHovered ? '#EA580C' : isAssistantTargetAim ? '#F59E0B' : '#181A1F',
                }}
              >
                <img
                  src={assetUrl(rDef.sprite)}
                  alt={locale === 'en' ? rDef.enName : rDef.zhName}
                  draggable={false}
                  className="h-8 w-8 object-contain"
                />
                <div className="flex flex-col leading-none">
                  <span className="text-[9px] font-black" style={{ color: rDef.accentColor }}>
                    {locale === 'en' ? rDef.enName : rDef.zhName}
                  </span>
                  <span className="font-mono-ui text-[8px] text-[#5B606B]">
                    ⏳{durText}{asst.bonusValue + tb > 0 ? ` +${asst.bonusValue + tb}` : ''}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* ===== SHARED DRAG / TARGET ARROW & FOLLOW GHOST ===== */}
      {activeGesture &&
      draggedCardForRender &&
      (activeCardRaw?.target === 'enemy' ||
        activeCardRaw?.target === 'ally' ||
        activeCardRaw?.target === 'assistant' ||
        (activeCardRaw?.canFeedAssistant && hoveredAssistantSlot !== null)) &&
      arrowGeo ? (
        <svg className="pointer-events-none fixed inset-0 z-50 h-full w-full" aria-hidden="true">
          <path d={arrowPath} stroke="#FFFDF8" strokeOpacity="0.82" strokeWidth="10" fill="none" strokeLinecap="round" />
          <path
            data-target-arrow="true"
            d={arrowPath}
            stroke={arrowAccent}
            strokeWidth="4.5"
            strokeDasharray="10 6"
            fill="none"
            strokeLinecap="round"
            className="animate-dash-march"
          />
          <circle
            cx={arrowGeo.startX}
            cy={arrowGeo.startY}
            r="5"
            fill={arrowAccent}
            stroke="#FFFDF8"
            strokeWidth="2"
          />
          <polygon
            points={arrowHeadPoints}
            fill={arrowAccent}
            stroke="#FFFDF8"
            strokeWidth="1.5"
            strokeLinejoin="round"
          />
        </svg>
      ) : null}

      {pileView && (
        <DeckModal
          title={
            pileView === 'draw'
              ? ui.battle.drawPileModalTitle
              : pileView === 'discard'
                ? ui.battle.discardPileModalTitle
                : pileView === 'exhaust'
                  ? ui.battle.archivePileModalTitle
                  : ui.battle.fullDeckModalTitle
          }
          subtitle={
            pileView === 'draw'
              ? ui.battle.drawPileModalSub
              : pileView === 'discard'
                ? ui.battle.discardPileModalSub
                : pileView === 'exhaust'
                  ? ui.battle.archivePileModalSub
                  : undefined
          }
          cards={activePile}
          shuffleNotice={pileView === 'draw'}
          onClose={() => setPileView(null)}
        />
      )}

      {showMapPreview && (
        <div
          className="fixed inset-0 z-[60] flex flex-col overflow-hidden bg-[#F5EFE0]"
          onClick={(e) => e.stopPropagation()}
        >
          <MapScreen
            run={run}
            previewMode
            onEnterNode={() => {}}
            onOpenDeck={() => {
              setShowMapPreview(false);
              setPileView('deck');
            }}
            onGoHome={onReturnHome}
            onOpenSettings={() => {
              setShowMapPreview(false);
              setShowSettings(true);
            }}
            onClosePreview={() => setShowMapPreview(false)}
          />
        </div>
      )}

      {battle.pendingHandChoice && onResolveHandChoice && (
        battle.pendingHandChoice.kind === 'custom_gpt_stage' && battle.pendingHandChoice.customGptFlow ? (
          <div className="fixed inset-0 z-[80] flex items-center justify-center bg-[#181A1F]/70 p-4 backdrop-blur-sm">
            <ArkFrame
              chamfer={{ tl: 16, tr: 6, br: 16, bl: 6 }}
              fill="#F5EFE0"
              stroke="#181A1F"
              strokeWidth={2}
              className="w-full max-w-[680px]"
            >
              <div className="p-5">
                <div className="font-mono-ui text-[10px] font-black tracking-[0.14em] text-[#7C3AED]">
                  // CUSTOM GPT FUSION · STAGE {battle.pendingHandChoice.customGptFlow.stage}/3
                </div>
                <h2 className="mt-1 text-[20px] font-black text-[#181A1F]">
                  {battle.pendingHandChoice.sourceCardName}
                </h2>
                <div className="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-3">
                  {battle.pendingHandChoice.customGptFlow.options.map((optId) => {
                    const flow = battle.pendingHandChoice!.customGptFlow!;
                    const meta =
                      flow.stage === 1
                        ? CUSTOM_GPT_BASES[optId as keyof typeof CUSTOM_GPT_BASES]
                        : flow.stage === 2
                          ? CUSTOM_GPT_MODULES[optId as keyof typeof CUSTOM_GPT_MODULES]
                          : CUSTOM_GPT_TRAITS[optId as keyof typeof CUSTOM_GPT_TRAITS];
                    if (!meta) return null;
                    return (
                      <button
                        key={optId}
                        type="button"
                        onClick={() => onResolveHandChoice([optId])}
                        className="cursor-pointer border-2 border-[#181A1F] bg-[#FFFDF8] p-3 text-left transition-transform hover:-translate-y-0.5 hover:border-[#7C3AED]"
                      >
                        <div className="text-[14px] font-black text-[#181A1F]">
                          {locale === 'en' ? meta.enName : meta.zhName}
                        </div>
                        <div className="mt-1.5 text-[12px] leading-snug text-[#475569]">
                          {locale === 'en' ? meta.enDesc : meta.zhDesc}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            </ArkFrame>
          </div>
        ) : battle.pendingHandChoice.kind === 'claude_choose_assistant' ? (
          <div
            data-assistant-choice-modal="true"
            className="fixed inset-0 z-[90] flex items-center justify-center bg-[#181A1F]/68 p-4 backdrop-blur-[2px]"
          >
            <div className="w-full max-w-[680px] border-[2.5px] border-[#181A1F] bg-[#FFFDF8] p-5 shadow-[0_22px_50px_rgba(24,26,31,0.45)]">
              <div className="mb-1 font-mono-ui text-[10px] font-black tracking-[0.2em] text-[#EA580C]">
                // {locale === 'en' ? 'SELECT ASSISTANT' : '选择书童'}
              </div>
              <div className="mb-4 font-display text-xl font-black text-[#181A1F]">
                {battle.pendingHandChoice.sourceCardName}
              </div>
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                {(player.assistants ?? []).map((asst) => {
                  const rDef = ASSISTANT_ROLE_DEFS[asst.role];
                  const tb = getTungstenBonus(player);
                  return (
                    <button
                      key={asst.uid}
                      type="button"
                      onClick={() => onResolveHandChoice([asst.uid])}
                      className="flex cursor-pointer flex-col items-center border-[2px] border-[#181A1F] bg-[#FAF6EC] p-3 text-center transition-all hover:-translate-y-1 hover:border-[#EA580C] hover:bg-[#FFF7ED]"
                    >
                      <img src={assetUrl(rDef.sprite)} alt={rDef.zhName} className="h-24 w-auto object-contain" />
                      <div className="mt-1.5 text-sm font-black" style={{ color: rDef.accentColor }}>
                        {locale === 'en' ? rDef.enName : rDef.zhName}
                      </div>
                      <div className="mt-0.5 font-mono-ui text-[10px] font-bold text-[#5B606B]">
                        ⏳{player.powers.claudeInfiniteAssistants ? '∞' : asst.durability}
                        {asst.bonusValue + tb > 0 ? ` · +${asst.bonusValue + tb}` : ''}
                      </div>
                      <div className="mt-1 text-[10px] font-medium leading-snug text-[#181A1F]">
                        {locale === 'en' ? rDef.enAction(asst, tb) : rDef.zhAction(asst, tb)}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        ) : battle.pendingHandChoice.kind === 'claude_shred_hand' ||
          battle.pendingHandChoice.kind === 'claude_shred_discard' ||
          battle.pendingHandChoice.kind === 'claude_scry_delve' ||
          battle.pendingHandChoice.kind === 'claude_undercover_cover' ||
          battle.pendingHandChoice.kind === 'gemini_pin_hand' ||
          battle.pendingHandChoice.kind === 'gemini_lucky_scry' ||
          battle.pendingHandChoice.kind === 'gemini_flip_polarity' ? (
          <CardSelectView
            variant="overlay"
            title={
              battle.pendingHandChoice.kind === 'claude_shred_hand'
                ? (locale === 'en' ? 'Select Hand Cards to Shred' : '选择要拆书的手牌')
                : battle.pendingHandChoice.kind === 'claude_shred_discard'
                  ? (locale === 'en' ? 'Select Discard Cards to Shred' : '从弃牌堆选择拆书')
                  : battle.pendingHandChoice.kind === 'claude_scry_delve'
                    ? (locale === 'en' ? 'Delve: Pick 1 Card to Hand' : '深入剖析：选 1 张加入手牌')
                    : battle.pendingHandChoice.kind === 'claude_undercover_cover'
                      ? (locale === 'en' ? 'Choose a Cost >=2 Card to Cover' : '选择 1 张基础费 ≥2 的手牌')
                      : battle.pendingHandChoice.kind === 'gemini_pin_hand'
                        ? (locale === 'en' ? 'Pin Hand Cards Until Played' : '选择赋予「常驻」的手牌')
                        : battle.pendingHandChoice.kind === 'gemini_lucky_scry'
                          ? (locale === 'en' ? 'Feeling Lucky: Pick 1 Card' : '手气不错：选 1 张加入手牌')
                          : (locale === 'en' ? 'Flip Polarity (Oxidize ↔ Reduce)' : '选择反转极性的底物（氧化↔还原）')
            }
            enTag={
              battle.pendingHandChoice.kind === 'claude_shred_hand' ||
              battle.pendingHandChoice.kind === 'claude_shred_discard'
                ? '// SHRED PAGES'
                : battle.pendingHandChoice.kind === 'claude_scry_delve'
                  ? '// DELVE DEEPLY'
                  : battle.pendingHandChoice.kind === 'claude_undercover_cover'
                    ? '// UNDERCOVER COVER'
                    : battle.pendingHandChoice.kind === 'gemini_pin_hand'
                      ? '// NEON LITMUS'
                      : battle.pendingHandChoice.kind === 'gemini_lucky_scry'
                        ? '// LUCKY MIX'
                        : '// SPECTRUM FLIP'
            }
            subtitle={battle.pendingHandChoice.sourceCardName}
            footerNote={ui.cardSelect.battleFooterHint}
            items={(() => {
              const ch = battle.pendingHandChoice!;
              if (ch.kind === 'claude_shred_discard') return player.discardPile;
              if (ch.kind === 'claude_scry_delve' || ch.kind === 'gemini_lucky_scry') {
                const uids = new Set(ch.scryCandidateUids ?? []);
                return player.drawPile.filter((c) => uids.has(c.uid));
              }
              if (ch.kind === 'claude_undercover_cover') {
                return player.hand.filter((c) => resolveCard(c).baseCost >= 2);
              }
              if (ch.kind === 'gemini_flip_polarity') {
                return player.hand.filter((c) => {
                  const tag = c.geminiTempChemFlip ?? resolveCard(c).chemTag;
                  return tag === 'oxidize' || tag === 'reduce';
                });
              }
              return player.hand;
            })().map((c) => ({ id: c.uid, card: c }))}
            min={battle.pendingHandChoice.min}
            max={battle.pendingHandChoice.max}
            resetToken={battle.pendingHandChoice}
            getEffectiveCost={(card) => getCardEffectiveCost(player, resolveCard(card))}
            onCancel={() => onResolveHandChoice([])}
            onConfirm={(ids) => onResolveHandChoice(ids)}
          />
        ) : battle.pendingHandChoice.kind === 'discover_glimmer' ? (
          <CardSelectView
            variant="overlay"
            title={locale === 'en' ? 'Discover Glimmer Star' : '选择微光星象'}
            enTag="// DISCOVER GLIMMER"
            subtitle={battle.pendingHandChoice.sourceCardName}
            footerNote={ui.cardSelect.battleFooterHint}
            items={(battle.pendingHandChoice.candidateDefIds ?? []).map((id) => ({
              id,
              card: { uid: `cand_${id}`, defId: id, upgraded: false },
            }))}
            min={1}
            max={1}
            resetToken={battle.pendingHandChoice}
            onCancel={() => onResolveHandChoice([])}
            onConfirm={(ids) => onResolveHandChoice(ids)}
          />
        ) : battle.pendingHandChoice.kind === 'retain_hand_one' ||
          battle.pendingHandChoice.kind === 'discount_hand_one' ||
          battle.pendingHandChoice.kind === 'codex_pack_futures' ||
          battle.pendingHandChoice.kind === 'sky_mirror_hand' ? (
          <CardSelectView
            variant="overlay"
            title={
              battle.pendingHandChoice.kind === 'retain_hand_one'
                ? locale === 'en' ? 'Pin 1 Hand Card' : '赋予 1 张手牌「常驻」'
                : battle.pendingHandChoice.kind === 'discount_hand_one'
                  ? locale === 'en' ? 'Discount 1 Hand Card (-1)' : '令 1 张手牌本回合费用 -1'
                  : battle.pendingHandChoice.kind === 'codex_pack_futures'
                    ? locale === 'en' ? 'Pack Non-Archive Cards into Futures' : '选择非归档牌托管入期货 (1)'
                    : locale === 'en' ? 'Copy 1 Card as Polyastra Mirror' : '选择 1 张牌生成全星相镜像'
            }
            enTag="// SELECT HAND"
            subtitle={battle.pendingHandChoice.sourceCardName}
            footerNote={ui.cardSelect.battleFooterHint}
            items={player.hand
              .filter((c) => {
                if (battle.pendingHandChoice?.kind === 'codex_pack_futures') {
                  return !resolveCard(c).exhaust && !resolveCard(c).unplayable;
                }
                if (battle.pendingHandChoice?.kind === 'sky_mirror_hand') {
                  return c.defId !== 'gpt_sky_mimic';
                }
                return true;
              })
              .map((c) => ({ id: c.uid, card: c }))}
            min={battle.pendingHandChoice.min}
            max={battle.pendingHandChoice.max}
            resetToken={battle.pendingHandChoice}
            getEffectiveCost={(card) => getCardEffectiveCost(player, resolveCard(card))}
            onCancel={() => onResolveHandChoice([])}
            onConfirm={(ids) => onResolveHandChoice(ids)}
          />
        ) : battle.pendingHandChoice.kind === 'retrieve_exhaust_to_draw' ? (
          <CardSelectView
            variant="overlay"
            title={ui.battle.exhaustChoiceTitle}
            enTag="// RECOVER ARCHIVE"
            subtitle={ui.battle.exhaustChoiceSub}
            footerNote={ui.cardSelect.battleFooterHint}
            items={player.exhaustPile
              .filter((c) => !c.consumed && !c.isLiveMirror)
              .map((c) => ({ id: c.uid, card: c }))}
            min={battle.pendingHandChoice.min}
            max={1}
            resetToken={battle.pendingHandChoice}
            onCancel={() => onResolveHandChoice([])}
            onConfirm={(ids) => onResolveHandChoice(ids)}
          />
        ) : (
          <CardSelectView
            variant="overlay"
            title={ui.battle.archiveChoiceTitle}
            enTag="// SELECT HAND"
            subtitle={`${battle.pendingHandChoice.sourceCardName} · ${
              battle.pendingHandChoice.reward === 'block_per_archived'
                ? ui.battle.archiveChoiceSubBlock(battle.pendingHandChoice.max, battle.pendingHandChoice.rewardValue ?? 4)
                : battle.pendingHandChoice.reward === 'rice_and_open_per_archived'
                  ? ui.battle.archiveChoiceSubRice(Boolean(battle.pendingHandChoice.upgradedRice))
                  : ui.battle.archiveChoiceSub(player.hand.length, handLimitInfo.current)
            }`}
            footerNote={ui.cardSelect.battleFooterHint}
            items={player.hand.map((c) => ({ id: c.uid, card: c }))}
            min={battle.pendingHandChoice.min}
            max={
              battle.pendingHandChoice.max > 0
                ? Math.min(battle.pendingHandChoice.max, player.hand.length)
                : player.hand.length
            }
            resetToken={battle.pendingHandChoice}
            getEffectiveCost={(card) => getCardEffectiveCost(player, resolveCard(card))}
            onCancel={() => onResolveHandChoice([])}
            onConfirm={(ids) => onResolveHandChoice(ids)}
          />
        )
      )}

      {showRelics && (
        <RelicsModal
          relicIds={player.relics}
          exhaustedRelics={player.exhaustedRelics}
          relicCharges={player.relicCharges}
          highlightRelicId={focusedRelicId}
          onClose={() => {
            setShowRelics(false);
            setFocusedRelicId(null);
          }}
        />
      )}

      {!pileView &&
        !showMapPreview &&
        !showRelics &&
        !battle.pendingHandChoice &&
        !endingTurn &&
        (() => {
          const pressInspectUid =
            gesture && gesturePhase === 'pressing' && gesture.inspectOpen
              ? gesture.cardUid
              : null;
          const hoverInspectUid =
            !gesture && hoveredIdx !== null
              ? (player.hand[hoveredIdx]?.uid ?? null)
              : null;
          const inspectedUid = pressInspectUid ?? hoverInspectUid;
          if (!inspectedUid) return null;
          const inspectedCard = player.hand.find((c) => c.uid === inspectedUid);
          if (!inspectedCard) return null;
          const inspectedResolved = resolveCard(inspectedCard);
          const inspectedEffCost = getCardEffectiveCost(player, inspectedResolved);
          const inspectedPlayable =
            !coopMyEnded && player.hp > 0 && canPlayCard(battle, inspectedCard.uid);
          return (
            <BattleCardTooltip
              card={inspectedCard}
              effectiveCost={inspectedEffCost}
              thinkReady={inspectedPlayable && isCardThinkReady(player, inspectedResolved)}
              isCompact={isCompact}
              isShortDesktop={isShortDesktop || (!isCompact && (viewportW < 1024 || viewportH < 520))}
              viewportW={viewportW}
              viewportH={viewportH}
            />
          );
        })()}

    </div>
  );
}
