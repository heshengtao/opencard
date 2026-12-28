import { useEffect, useRef, useState } from 'react';
import type { CSSProperties } from 'react';
import { Archive, BookOpen, ChevronsRight, Layers, Map as MapIcon, RotateCcw, Settings } from 'lucide-react';
import { computeArrowGeometry, computeArrowHeadPoints, computeHandFanLayout } from '../ui/mobileLayout';
import { assetUrl } from '../ui/assetUrl';
import { isFinePointer } from '../ui/pointerEnv';
import { useBattleCardInteraction } from './useBattleCardInteraction';
import {
  canPlayCard,
  getCardEffectiveCost,
  getEffectiveThinkPlayCount,
  getIntentPreviewDamage,
  isCardThinkReady,
  previewCardDamage,
} from '../engine/battle';
import { getActDef, getEndlessLoopScaling, getGlobalActNumber, TOTAL_ACTS } from '../engine/data/acts';
import { resolveCard } from '../engine/data/cards';
import type { BattleState, CardInstance, EnemyState, RunState } from '../engine/types';
import { useI18n } from '../i18n';
import { ArkFrame, PORTRAIT_CROP } from './ArkShapes';
import { CARD_BASE_H, CARD_BASE_W, CardView } from './CardView';
import { ScaledBox } from './ScaledBox';
import { DeckModal } from './DeckModal';
import { ShardIcon } from './EditorialDecor';
import {
  ActivePowerBadge,
  AllyStatusChip,
  EnemyIntentBadge,
  EnemyTraitBadges,
  EnergyDisplay,
  getActivePlayerPowers,
  OrnateHpBar,
  RelicBadge,
} from './GameArtUI';
import { MapScreen } from './MapScreen';
import { RelicsModal } from './RelicsModal';
import { SettingsModal } from './SettingsModal';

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
  onReturnHome,
  onRestartRun,
}: {
  run: RunState;
  battle: BattleState;
  fullDeck: CardInstance[];
  floor: number;
  gold: number;
  onPlayCard: (cardUid: string, targetEnemyUid?: string) => void;
  onResolveHandChoice?: (selectedUids: string[]) => void;
  onEndTurn: () => void;
  onBeginEndTurn?: () => void;
  onStepEnemyTurn?: (enemyUid: string) => void;
  onFinishEnemyPhase?: () => void;
  onFinalizeBattle?: () => void;
  onReturnHome: () => void;
  onRestartRun: () => void;
}) {
  const { locale, ui, tCard, tCharacter, tEnemy, tCombatPopup, tKeywords } = useI18n();
  const player = battle.players[0];
  const char = tCharacter(player.characterId);
  const livingEnemies = battle.enemies.filter((e) => e.alive);
  const kwDeepThought = tKeywords().find((k) => k.id === 'deep_thought')?.term ?? 'Deep Thought';
  const kwOpenSource = tKeywords().find((k) => k.id === 'open_source')?.term ?? 'Open-Source';

  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);
  const [selectedEnemyUid, setSelectedEnemyUid] = useState<string | null>(livingEnemies[0]?.uid ?? null);

  const [pileView, setPileView] = useState<'draw' | 'discard' | 'exhaust' | 'deck' | null>(null);
  const [showMapPreview, setShowMapPreview] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [showRelics, setShowRelics] = useState(false);
  const [focusedRelicId, setFocusedRelicId] = useState<string | null>(null);
  const [endingTurn, setEndingTurn] = useState(false);
  const [archivePickedUids, setArchivePickedUids] = useState<string[]>([]);
  const [viewportW, setViewportW] = useState(() => (typeof window === 'undefined' ? 1440 : window.innerWidth));
  const [viewportH, setViewportH] = useState(() => (typeof window === 'undefined' ? 900 : window.innerHeight));
  const isCompact = viewportW < 1024 && viewportH >= viewportW;
  const compactLandscape = false;
  const isShortDesktop = !isCompact && (viewportW < 1200 || viewportH < 680);
  const desktopUiScale = !isCompact ? Math.min(1, viewportW / 1280, viewportH / 720) : 1;
  const dockScale = !isCompact && desktopUiScale < 0.99 ? Math.max(0.56, desktopUiScale) : 1;
  const desktopHandBottomPx = Math.round(20 * desktopUiScale);

  useEffect(() => {
    setArchivePickedUids([]);
  }, [battle.pendingHandChoice]);

  // Animation states
  const [drawAnims, setDrawAnims] = useState<Map<string, { gen: number; delay: number }>>(() => new Map());
  const prevHandUidsRef = useRef<Set<string> | null>(null);
  const drawGenCounterRef = useRef<number>(1);
  const [flyingCards, setFlyingCards] = useState<FlyingCard[]>([]);
  const [transferCards, setTransferCards] = useState<TransferCardFx[]>([]);
  const seenTransferIdsRef = useRef<Set<number>>(new Set());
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

  useEffect(() => {
    const onResize = () => {
      setViewportW(window.innerWidth);
      setViewportH(window.innerHeight);
    };
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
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
      if (prev && e.hp < prev.hp) {
        hitUids.push(e.uid);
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
    handleArenaClick,
    confirmAim,
  } = useBattleCardInteraction({
    battle,
    endingTurn,
    enabled:
      battle.status === 'ongoing' &&
      !battle.pendingHandChoice &&
      pileView === null &&
      !showSettings &&
      !showRelics &&
      !showMapPreview,
    selectedEnemyUid,
    onSelectEnemy: (uid) => setSelectedEnemyUid(uid),
    onBeforePlay: (inst, ox, oy) => spawnFlyingCard(inst, ox, oy),
    onPlayCard: (uid, target) => onPlayCard(uid, target),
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

  // Build active turn/defense status chips (all hoverable with crisp localized tooltips!)
  const mechanicBadges: {
    key: string;
    label: string;
    title: string;
    category?: string;
    description: string;
    bg: string;
    color: string;
  }[] = [];
  const carriedThink = player.carriedThinkPlaysFromPrevTurn ?? 0;
  const effectiveThinkPlays = getEffectiveThinkPlayCount(player);
  mechanicBadges.push({
    key: 'played',
    label:
      carriedThink > 0
        ? ui.battle.playedCarriedLabel(player.cardsPlayedThisTurn, carriedThink)
        : ui.battle.playedLabel(player.cardsPlayedThisTurn),
    title: ui.battle.playedTitle,
    category: kwDeepThought,
    description:
      carriedThink > 0
        ? ui.battle.playedCarriedDesc(player.cardsPlayedThisTurn, carriedThink)
        : ui.battle.playedDesc(player.cardsPlayedThisTurn),
    bg: effectiveThinkPlays >= 2 ? '#1D4ED8' : '#334155',
    color: '#FFFFFF',
  });
  if (player.zeroCostPlayedThisTurn > 0) {
    mechanicBadges.push({
      key: 'zturn',
      label: ui.battle.zeroTurnLabel(player.zeroCostPlayedThisTurn),
      title: ui.battle.zeroTurnTitle,
      category: ui.battle.zeroTurnCat,
      description: ui.battle.zeroTurnDesc(player.zeroCostPlayedThisTurn),
      bg: '#F0BE00',
      color: '#181A1F',
    });
  }
  if (player.openSourceCount > 0) {
    mechanicBadges.push({
      key: 'os',
      label: ui.battle.openCountLabel(player.openSourceCount),
      title: ui.battle.openCountTitle,
      category: kwOpenSource,
      description: ui.battle.openCountDesc(player.openSourceCount),
      bg: '#0369A1',
      color: '#FFFFFF',
    });
  }
  if (player.openSourceAllHandDiscountTurn || player.openSourceNoConsumeTurn) {
    mechanicBadges.push({
      key: 'prom',
      label: ui.battle.singularityChipLabel,
      title: ui.battle.prometheusTitle,
      category: ui.battle.catThisTurn,
      description: ui.battle.singularityPureDesc,
      bg: '#EA580C',
      color: '#FFFFFF',
    });
  } else if (player.openSourceTurnDmg > 0) {
    mechanicBadges.push({
      key: 'prom',
      label: ui.battle.prometheusLabel(player.openSourceTurnDmg),
      title: ui.battle.prometheusTitle,
      category: ui.battle.catThisTurn,
      description: ui.battle.prometheusDesc(player.openSourceTurnDmg),
      bg: '#EA580C',
      color: '#FFFFFF',
    });
  }
  if (player.negateHits > 0) {
    mechanicBadges.push({
      key: 'neg',
      label: ui.battle.guardrailLabel(player.negateHits),
      title: ui.battle.guardrailTitle,
      category: ui.battle.catDefense,
      description: ui.battle.guardrailDesc(player.negateHits),
      bg: '#047857',
      color: '#FFFFFF',
    });
  }
  if (player.damageCapThisTurn !== null) {
    mechanicBadges.push({
      key: 'cap',
      label: ui.battle.capLabel(player.damageCapThisTurn),
      title: ui.battle.capTitle,
      category: ui.battle.catDefense,
      description: ui.battle.capDesc(player.damageCapThisTurn),
      bg: '#0F766E',
      color: '#FFFFFF',
    });
  }
  if (player.halveDamageTurns > 0) {
    mechanicBadges.push({
      key: 'half',
      label: ui.battle.halveLabel(player.halveDamageTurns),
      title: ui.battle.halveTitle,
      category: ui.battle.catDefense,
      description: ui.battle.halveDesc(player.halveDamageTurns),
      bg: '#6D28D9',
      color: '#FFFFFF',
    });
  }
  if (player.thornsThisTurn > 0) {
    mechanicBadges.push({
      key: 'th',
      label: ui.battle.counterLabel(player.thornsThisTurn),
      title: ui.battle.counterTitle,
      category: ui.battle.catDefense,
      description: ui.battle.counterDesc(player.thornsThisTurn),
      bg: '#B45309',
      color: '#FFFFFF',
    });
  }
  if (player.zeroCostOnesThisTurn) {
    mechanicBadges.push({
      key: 'z1',
      label: ui.battle.onesZeroLabel,
      title: ui.battle.onesZeroTitle,
      category: ui.battle.catThisTurn,
      description: ui.battle.onesZeroDesc,
      bg: '#F0BE00',
      color: '#181A1F',
    });
  }
  if (player.allCardsZeroThisTurn) {
    mechanicBadges.push({
      key: 'zall',
      label: ui.battle.allZeroLabel,
      title: ui.battle.allZeroTitle,
      category: ui.battle.catThisTurn,
      description: ui.battle.allZeroDesc,
      bg: '#BE123C',
      color: '#FDE047',
    });
  }
  if (player.drawCostReduceThisTurn > 0) {
    mechanicBadges.push({
      key: 'dc',
      label: ui.battle.drawDiscountLabel(player.drawCostReduceThisTurn),
      title: ui.battle.drawDiscountTitle,
      category: ui.battle.catThisTurn,
      description: ui.battle.drawDiscountDesc(player.drawCostReduceThisTurn),
      bg: '#F0BE00',
      color: '#181A1F',
    });
  }
  if (player.hotReloadDrawThisTurn > 0) {
    mechanicBadges.push({
      key: 'hr',
      label: ui.battle.hotReloadLabel(player.cardsPlayedThisTurn),
      title: ui.battle.hotReloadTitle,
      category: ui.battle.catThisTurn,
      description: ui.battle.hotReloadDesc(player.hotReloadDrawThisTurn),
      bg: '#EA580C',
      color: '#FFFFFF',
    });
  }
  if (player.nextCardDouble > 0) {
    mechanicBadges.push({
      key: 'dbl',
      label: player.nextCardFree
        ? ui.battle.doubleFreeLabel(player.nextCardDouble)
        : ui.battle.doubleLabel(player.nextCardDouble),
      title: ui.battle.doubleTitle,
      category: ui.battle.catThisTurn,
      description: player.nextCardFree
        ? ui.battle.doubleFreeDesc(player.nextCardDouble)
        : ui.battle.doubleDesc(player.nextCardDouble),
      bg: '#E04832',
      color: '#FFFFFF',
    });
  }

  // Collect ALL active Power cards currently running on the ally for iconic hoverable badges
  const activePowers = getActivePlayerPowers(player, locale);

  const layoutMode: 'desktop' | 'compact-portrait' | 'compact-landscape' = !isCompact
    ? 'desktop'
    : compactLandscape
      ? 'compact-landscape'
      : 'compact-portrait';
  const handCount = player.hand.length;
  const leftReserve = !isCompact && dockScale < 1
    ? Math.round(120 * dockScale + 20)
    : viewportW >= 1280 ? 220 : viewportW >= 1024 ? 180 : 136;
  const rightReserve = !isCompact && dockScale < 1
    ? Math.round(328 * dockScale + 20)
    : viewportW >= 1280 ? 345 : viewportW >= 1024 ? 320 : 280;
  const handBoxCssHeight = isCompact
    ? Math.round(Math.max(150, Math.min(236, viewportH * (viewportH < 700 ? 0.29 : 0.28))))
    : Math.round(Math.max(108, Math.min(306, viewportH * 0.34)));
  const handLeftPx = isCompact ? 10 : leftReserve;
  const handRightPx = isCompact ? 10 : rightReserve;
  const fanAvailableW = Math.max(120, viewportW - handLeftPx - handRightPx);
  const desktopPreferredScale =
    !isCompact && desktopUiScale < 0.99
      ? Math.min(0.62, Math.max(0.32, desktopUiScale * 0.65))
      : viewportW >= 1360
        ? handCount >= 7
          ? 0.6
          : 0.67
        : viewportW >= 1080
          ? 0.58
          : 0.48;
  const fanLayout = computeHandFanLayout({
    count: handCount,
    availableWidth: fanAvailableW,
    availableHeight: handBoxCssHeight,
    mode: layoutMode,
    preferredScale: !isCompact ? desktopPreferredScale : undefined,
  });
  fanVisualTopRef.current = fanLayout.visualTopFromBottom;

  const activeCard = activeGesture
    ? player.hand.find((c) => c.uid === activeGesture.cardUid) ?? null
    : null;
  const activeCardRaw = activeCard ? resolveCard(activeCard) : null;
  const activeResolved = activeCardRaw ? tCard(activeCardRaw) : null;
  const hoveredEnemyUid = activeGesture?.targetEnemyUid ?? null;
  const isTargetedAim = Boolean(
    activeCardRaw?.target === 'enemy' &&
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
  const hudStripHeightPx = compactLandscape ? 64 : 78;
  const hudStripWidthPx = compactLandscape ? 236 : Math.max(220, viewportW - 16);
  const hudStripLeftPx = 8;
  const fanBottomOffsetPx = compactLandscape ? 6 : 58;
  // Lock portrait HUD & enemy bottom to a stable ceiling derived from typical 3/5-card hands
  // so emptying the hand on End Turn NEVER shifts the avatar or enemies downward.
  const stablePortraitTop3 = computeHandFanLayout({
    count: 3,
    availableWidth: fanAvailableW,
    availableHeight: handBoxCssHeight,
    mode: 'compact-portrait',
  }).visualTopFromBottom;
  const stablePortraitTop5 = computeHandFanLayout({
    count: 5,
    availableWidth: fanAvailableW,
    availableHeight: handBoxCssHeight,
    mode: 'compact-portrait',
  }).visualTopFromBottom;
  const portraitFanAnchorPx = Math.max(
    Math.round(stablePortraitTop3),
    Math.round(stablePortraitTop5),
    Math.round(fanLayout.visualTopFromBottom)
  );
  const hudBottomOffsetPx = compactLandscape
    ? 60
    : fanBottomOffsetPx + portraitFanAnchorPx + 8;
  const portraitEnemyClearancePx = viewportH < 700 ? 16 : 28;
  const visibleEnemies = battle.enemies.filter((e) => e.alive || dyingUntil[e.uid] !== undefined);

  // Exact desktop OrnateHpBar (native 25px height, unshrunk text) on row 1; EnergyDisplay row-scaled on row 2.
  const energyCellCount = Math.max(Math.max(0, player.energy), player.maxEnergy);
  const energyCanonicalW = energyCellCount > 0 ? 20 * energyCellCount + 102 : 102;
  const energyRowMaxW = compactLandscape
    ? hudStripWidthPx - 16 - 40 - 12
    : hudStripWidthPx - 16 - 50 - 12;
  const energyRowScale = Math.min(0.9, energyRowMaxW / energyCanonicalW);
  const avatarCrop =
    PORTRAIT_CROP[(run.characterId || 'deepseek') as keyof typeof PORTRAIT_CROP] ??
    PORTRAIT_CROP.deepseek;
  const hudStatusBadges = mechanicBadges.length > 0
    ? mechanicBadges.slice(0, 3).map((b) => ({ kind: 'm' as const, b }))
    : activePowers.slice(0, 2).map((pw) => ({ kind: 'p' as const, pw }));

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
                const anchorX = handRectForArrow.left + handRectForArrow.width / 2 + activeHandPos.x;
                const anchorBottomY = handRectForArrow.bottom - activeHandPos.bottom;
                const targetedWithArrow = activeCardRaw?.target === 'enemy';
                if (gesturePhase === 'dragging') {
                  const m = isCompact
                    ? compactCardMotion(activeGesture, targetedWithArrow)
                    : desktopCardMotion(activeGesture, targetedWithArrow);
                  const pressScale = isCompact ? COMPACT_PRESS_SCALE : DESKTOP_PRESS_SCALE;
                  const visualH = fanLayout.cardHeight * pressScale;
                  const cx = anchorX + m.dx;
                  const topY = anchorBottomY + m.ty - visualH;
                  return { x: cx, y: topY, width: 0, height: 0 };
                }
                const visualH = fanLayout.cardHeight * AIM_SCALE;
                const cx = anchorX;
                const topY = handRectForArrow.bottom - (activeHandPos.bottom + AIM_LIFT) - visualH;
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
      <button type="button" data-dock-control="true" onClick={(e) => { e.stopPropagation(); handleEndTurnClick(); }} disabled={endingTurn || Boolean(battle.pendingHandChoice) || battle.status !== 'ongoing'} className="group relative flex cursor-pointer items-center transition-transform duration-150 hover:-translate-y-1 active:translate-y-0 disabled:cursor-wait disabled:opacity-65">
        <ArkFrame chamfer={{ tl: 8, tr: 12, br: 12, bl: 6 }} fill="#181A1F" stroke="#181A1F" strokeWidth={1.8} className="h-[76px] w-[154px]">
          <div className="flex h-full w-full flex-col items-center justify-center px-3">
            <ChevronsRight size={18} strokeWidth={2.6} className="text-[#F0BE00]" />
            <span className="text-[16px] font-black leading-tight text-[#F0BE00]">{endingTurn ? ui.battle.resolvingTurn : ui.battle.endTurn}</span>
            <span className="mt-0.5 font-mono-ui text-[8.5px] font-bold tracking-[0.18em] text-[#FFFFFF]/80">END TURN</span>
          </div>
        </ArkFrame>
        <span className="pointer-events-none -ml-2.5 h-[76px] w-[18px] bg-[#F0BE00]" style={{ clipPath: 'polygon(0 0, calc(100% - 10px) 0, 100% 14px, 100% 100%, 0 100%)' }} />
      </button>
    </>
  );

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
                <span className="text-[#181A1F]/35">·</span>
                <span className="text-[#E04832]">{ui.common.turn} {battle.turn}</span>
              </span>
            </div>

            <div data-relics-btn="true" className="flex min-w-0 items-center gap-1 overflow-x-auto no-scrollbar">
              {player.relics.map((rid) => (
                <RelicBadge
                  key={rid}
                  relicId={rid}
                  size={isShortDesktop ? 26 : 36}
                  exhausted={(player.exhaustedRelics ?? []).includes(rid)}
                  charges={player.relicCharges?.[rid]}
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

      {/* Compact slim relic/status rail under top HUD (desktop keeps badges in top bar + hero). */}
      {isCompact && (
        <div
          data-battle-status-strip="true"
          data-relics-btn="true"
          data-battle-hud="true"
          style={{ top: statusStripTopCss }}
          className="pointer-events-none absolute left-2 right-2 z-[35] flex h-[34px] items-center"
        >
          <div className="pointer-events-auto flex max-w-full items-center gap-1.5 overflow-x-auto py-0.5 no-scrollbar">
            {player.relics.slice(0, 10).map((rid) => (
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
            {mechanicBadges.slice(0, 4).map((b) => (
              <AllyStatusChip
                key={b.key}
                label={b.label}
                title={b.title}
                category={b.category}
                description={b.description}
                bg={b.bg}
                color={b.color}
              />
            ))}
            {activePowers.slice(0, 4).map((power) => (
              <ActivePowerBadge key={power.id} power={power} />
            ))}
          </div>
        </div>
      )}

      {/* ===== DESKTOP HERO COLUMN (compact uses avatar inside player HUD strip instead of full-body sprite) ===== */}
      {!isCompact && (
        <div
          ref={heroStageRef}
          style={
            desktopUiScale < 0.99
              ? {
                  bottom: `${Math.round(Math.max(40, handBoxCssHeight * 0.42 + desktopHandBottomPx))}px`,
                  left: '2%',
                  width: `${Math.round(Math.min(390, Math.max(185, 360 * desktopUiScale)))}px`,
                }
              : undefined
          }
          className={`ark-enter-left pointer-events-none absolute z-20 flex flex-col items-center ${
            desktopUiScale < 0.99 ? '' : 'bottom-[5.5%] left-[2.5%] w-[32vw] max-w-[390px]'
          }`}
        >
          <div
            data-battle-hud="true"
            className="pointer-events-auto relative z-30 mb-2 flex flex-col items-center gap-1.5"
            style={
              desktopUiScale < 0.99
                ? { transform: `scale(${Math.max(0.62, desktopUiScale).toFixed(3)})`, transformOrigin: '50% 100%', marginBottom: 4 }
                : undefined
            }
          >
            <div className="flex max-w-[375px] flex-wrap items-center justify-center gap-1.5">
              <span className="border-l-[4px] border-[#F0BE00] bg-[#FFFDF8]/92 px-2.5 py-0.5 text-[12px] font-black tracking-[0.06em] text-[#181A1F] shadow-xs">
                {char.name}
              </span>
              {mechanicBadges.map((b) => (
                <AllyStatusChip
                  key={b.key}
                  label={b.label}
                  title={b.title}
                  category={b.category}
                  description={b.description}
                  bg={b.bg}
                  color={b.color}
                />
              ))}
            </div>
            <OrnateHpBar hp={player.hp} maxHp={player.maxHp} block={player.block} width={208} tone="player" />
            <EnergyDisplay energy={player.energy} maxEnergy={player.maxEnergy} />
            {activePowers.length > 0 && (
              <div className="mt-0.5 flex max-w-[380px] flex-wrap items-center justify-center gap-1.5">
                {activePowers.map((pw) => (
                  <ActivePowerBadge key={pw.id} power={pw} />
                ))}
              </div>
            )}
          </div>

          <div
            style={desktopUiScale < 0.99 ? { height: `${Math.round(Math.min(455, viewportH * 0.44))}px` } : undefined}
            className={`relative flex w-full items-end justify-center ${
              desktopUiScale < 0.99 ? '' : 'h-[53vh] max-h-[455px]'
            } ${playerHit ? 'animate-player-hit' : playerLunge ? 'animate-player-lunge' : ''}`}
          >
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
              className="animate-float relative z-10 w-auto max-w-full object-contain object-bottom drop-shadow-[0_18px_24px_rgba(24,26,31,0.22)]"
              style={{ height: '100%' }}
            />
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
      )}

      {/* ===== UNIFIED ENEMIES (same VFX, target reticles, preview and data-enemy-uid on all sizes) ===== */}
      <div
      style={
        isCompact
          ? {
              left: '4%',
              right: '4%',
              top: `calc(74px + env(safe-area-inset-top, 0px))`,
              bottom: `calc(${Math.round(hudBottomOffsetPx + hudStripHeightPx + portraitEnemyClearancePx)}px + env(safe-area-inset-bottom, 0px))`,
              gap: '4px',
            }
          : desktopUiScale < 0.99
            ? {
                right: '4%',
                top: isShortDesktop ? '48px' : '12%',
                width: '54vw',
                gap: `${Math.round(28 * desktopUiScale)}px`,
              }
            : undefined
      }
        className={
          isCompact
            ? 'ark-enter-right absolute z-20 flex flex-wrap items-end justify-center content-end'
            : desktopUiScale < 0.99
              ? 'ark-enter-right absolute z-20 flex flex-wrap items-end justify-around'
              : 'ark-enter-right absolute right-[4%] top-[12%] z-20 flex w-[54vw] max-w-[740px] flex-wrap items-end justify-center gap-8 md:right-[6%] md:top-[13%] md:justify-around'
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
          const compactSpriteH = compactLandscape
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
                  : undefined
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

              {enemy.alive && <EnemyIntentBadge enemy={enemy} player={player} intentDmg={intentDmg} compact={isCompact} />}

              {!isCompact && (
                <div
                  style={
                    desktopUiScale < 0.99
                      ? { transform: `scale(${Math.max(0.64, desktopUiScale).toFixed(3)})`, transformOrigin: '50% 100%', marginBottom: 2 }
                      : undefined
                  }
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
                    {enemy.alive && enemy.overclock > 0 && <span className="bg-[#F0BE00] px-1.5 py-0.5 font-mono-ui text-[10px] font-bold text-[#181A1F]">{ui.battle.overclockBadge(enemy.overclock)}</span>}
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
                    {enemy.alive && enemy.overclock > 0 && (
                      <span className="bg-[#F0BE00] px-1 font-mono-ui text-[8px] font-bold text-[#181A1F]">{enemy.overclock}</span>
                    )}
                    {previewHitDmg !== null && (
                      <span className="border border-[#181A1F] bg-[#E04832] px-1.5 py-[1px] font-display text-[11px] font-bold leading-tight text-[#FFFDF8] shadow-md">
                        -{previewHitDmg}
                      </span>
                    )}
                  </div>
                  {enemy.alive && (
                    <div className="mt-0.5 flex max-h-[20px] max-w-full items-center justify-center overflow-hidden">
                      <EnemyTraitBadges enemy={enemy} player={player} />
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
                  draggable={false}
                  decoding="async"
                  className={`relative z-10 w-auto max-w-full object-contain drop-shadow-[0_18px_28px_rgba(24,26,31,0.22)] ${!isHit && !isDying && !isActing ? 'animate-float' : ''} ${
                    isCompact || isShortDesktop ? '' : isBoss ? 'max-h-[250px] xl:max-h-[290px]' : 'max-h-[180px] xl:max-h-[225px]'
                  }`}
                  style={
                    isCompact
                      ? { maxHeight: `${compactSpriteH}px` }
                      : isShortDesktop
                        ? { maxHeight: `${Math.round((isBoss ? 220 : 170) * Math.max(0.56, desktopUiScale))}px` }
                        : undefined
                  }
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
                  .map((ev) => (
                    <div
                      key={ev.id}
                      className="animate-pop-float pointer-events-none absolute left-1/2 top-1/3 z-30 whitespace-nowrap font-display text-xl font-bold lg:text-2xl"
                      style={{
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

      {/* Player elemental / DoT / temp-max-HP / muted-plugin alert strip */}
      {((player.dotStacks ?? 0) > 0 ||
        (player.tempMaxHpLoss ?? 0) > 0 ||
        (player.mutedRelics?.length ?? 0) > 0 ||
        (['thermal', 'cryo', 'volt', 'entropy'] as const).some((el) => (player.elements?.[el] ?? 0) > 0)) && (
        <div
          data-player-status-effects
          className="pointer-events-none absolute left-4 z-30 flex flex-wrap items-center gap-1"
          style={{ bottom: compactLandscape ? handBoxCssHeight + 10 : handBoxCssHeight + 68 }}
        >
          {(player.dotStacks ?? 0) > 0 && (
            <span className="border border-[#181A1F] bg-[#7C2D12] px-2 py-0.5 text-[10px] font-black text-[#FDE047]">
              {`泄漏 ${player.dotStacks}`}
            </span>
          )}
          {(player.tempMaxHpLoss ?? 0) > 0 && (
            <span className="border border-[#181A1F] bg-[#334155] px-2 py-0.5 text-[10px] font-black text-[#FCA5A5]">
              {`血上限 -${player.tempMaxHpLoss}`}
            </span>
          )}
          {(player.mutedRelics?.length ?? 0) > 0 && (
            <span className="border border-[#181A1F] bg-[#475569] px-2 py-0.5 text-[10px] font-black text-[#FDE047]">
              {`静音插件 ×${player.mutedRelics?.length}`}
            </span>
          )}
          {(['thermal', 'cryo', 'volt', 'entropy'] as const).map((el) => {
            const t = player.elements?.[el] ?? 0;
            if (t <= 0) return null;
            const meta =
              el === 'thermal'
                ? { ic: '🔥', lbl: '过热', bg: '#DC2626', fg: '#FFFFFF' }
                : el === 'cryo'
                  ? { ic: '❄️', lbl: '冰冻', bg: '#0284C7', fg: '#FFFFFF' }
                  : el === 'volt'
                    ? { ic: '⚡', lbl: '触电', bg: '#FACC15', fg: '#181A1F' }
                    : { ic: '☣️', lbl: '病毒', bg: '#15803D', fg: '#FFFFFF' };
            return (
              <span
                key={el}
                className="border border-[#181A1F] px-2 py-0.5 text-[10px] font-black"
                style={{ backgroundColor: meta.bg, color: meta.fg }}
              >
                {`${meta.ic}${meta.lbl}(${t})`}
              </span>
            );
          })}
        </div>
      )}

      {/* Invisible cast-zone geometry marker (geometry checks also read handZoneRef directly). */}
      <div
        data-cast-zone="arena"
        aria-hidden="true"
        className="pointer-events-none absolute left-0 right-0"
        style={{
          top: statusStripTopCss,
          bottom: compactLandscape ? handBoxCssHeight + 6 : handBoxCssHeight + 60,
        }}
      />

      {/* ===== FLOATING DOCKS (exact desktop ArkFrame + yellow-wing components on all sizes) ===== */}
      {!isCompact ? (
        <>
          <div
            data-battle-hud="true"
            style={{ bottom: desktopHandBottomPx, left: Math.round(24 * desktopUiScale) }}
            className="ark-enter-up absolute z-40 flex items-end"
          >
            {dockScale < 1 ? (
              <ScaledBox width={120} height={76} scale={dockScale}>
                {drawDockButtonJsx}
              </ScaledBox>
            ) : (
              drawDockButtonJsx
            )}
          </div>
          <div
            data-battle-hud="true"
            style={{ bottom: desktopHandBottomPx, right: Math.round(24 * desktopUiScale) }}
            className="ark-enter-up absolute z-40 flex items-end gap-2"
          >
            {dockScale < 1 ? (
              <ScaledBox width={328} height={76} scale={dockScale}>
                <div className="flex h-[76px] w-[328px] items-end gap-2">{rightDockButtonsJsx}</div>
              </ScaledBox>
            ) : (
              rightDockButtonsJsx
            )}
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
          <div className="pointer-events-auto shrink-0">
            <ScaledBox width={120} height={76} scale={compactLandscape ? 0.62 : 0.66}>
              {drawDockButtonJsx}
            </ScaledBox>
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
          <div className={`flex h-full w-full items-start ${compactLandscape ? 'gap-2.5' : 'gap-3'}`}>
            {/* Left column: angled ArkFrame avatar on top, status counters directly underneath */}
            <div className={`flex shrink-0 flex-col items-start ${compactLandscape ? 'w-[40px]' : 'w-[50px]'}`}>
              <div
                data-player-avatar="true"
                className={compactLandscape ? 'h-[40px] w-[40px]' : 'h-[50px] w-[50px]'}
              >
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
                      clipPath: compactLandscape
                        ? 'polygon(8px 0, 100% 0, 100% calc(100% - 8px), calc(100% - 8px) 100%, 0 100%, 0 8px)'
                        : 'polygon(9px 0, 100% 0, 100% calc(100% - 9px), calc(100% - 9px) 100%, 0 100%, 0 9px)',
                    }}
                  >
                    <img
                      src={assetUrl(char.sprites?.portrait ?? char.sprite)}
                      alt={char.name}
                      draggable={false}
                      decoding="async"
                      className={
                        char.sprites?.portrait
                          ? 'pointer-events-none h-full w-full object-cover object-top'
                          : 'pointer-events-none h-full w-full object-cover'
                      }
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
                style={{ width: compactLandscape ? 178 : Math.min(250, viewportW - 30) }}
                className="mt-1.5 flex flex-nowrap items-center gap-1"
              >
                {hudStatusBadges.length > 0 ? (
                  hudStatusBadges.map((item) =>
                    item.kind === 'm' ? (
                      <span key={item.b.key} className="shrink-0 whitespace-nowrap">
                        <AllyStatusChip
                          label={item.b.label}
                          title={item.b.title}
                          category={item.b.category}
                          description={item.b.description}
                          bg={item.b.bg}
                          color={item.b.color}
                        />
                      </span>
                    ) : (
                      <ActivePowerBadge key={item.pw.id} power={item.pw} />
                    )
                  )
                ) : (
                  <span className="border border-[#181A1F]/35 bg-[#FFFDF8]/90 px-1.5 py-[1px] text-[9px] font-black leading-tight text-[#3A3F4B] shadow-xs">
                    {char.name}
                  </span>
                )}
              </div>
            </div>

            {/* Right column (aligned with avatar top): HP bar row + EnergyDisplay row, no enclosing white plate */}
            <div className="flex min-w-0 flex-1 flex-col gap-1 pt-[1px]">
              <div data-hud-hp-wrap="true" className="flex w-fit items-center">
                <OrnateHpBar
                  hp={player.hp}
                  maxHp={player.maxHp}
                  block={player.block}
                  width={compactLandscape ? 112 : 156}
                  tone="player"
                  className="drop-shadow-[0_2px_6px_rgba(24,26,31,0.18)]"
                />
              </div>
              <div data-hud-energy-wrap="true" className="flex w-full items-center">
                <ScaledBox width={energyCanonicalW} height={24} scale={energyRowScale}>
                  <EnergyDisplay energy={player.energy} maxEnergy={player.maxEnergy} />
                </ScaledBox>
              </div>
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
        data-fan-step={fanLayout.stepX.toFixed(2)}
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
          const playable = !endingTurn && canPlayCard(battle, inst.uid);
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
            const targetVisualScale = isCompact
              ? Math.min(0.96, (viewportW - 28) / CARD_BASE_W, (viewportH * 0.52) / CARD_BASE_H)
              : Math.min(0.92, (viewportW - 28) / CARD_BASE_W, (viewportH - 64) / CARD_BASE_H);
            const inspectRelScale = fanLayout.scale > 0
              ? Math.max(1.45, targetVisualScale / fanLayout.scale)
              : 1.75;
            const visW = fanLayout.cardWidth * inspectRelScale;
            const visH = fanLayout.cardHeight * inspectRelScale;
            const restCenterX = (isCompact ? handLeftPx : leftReserve) + fanAvailableW / 2 + pos.x;
            const clampedCenterX = Math.max(12 + visW / 2, Math.min(viewportW - 12 - visW / 2, restCenterX));
            const inspectDx = clampedCenterX - restCenterX;
            const handBottomY = viewportH - (isCompact ? fanBottomOffsetPx : desktopHandBottomPx);
            const restBottomY = handBottomY - pos.bottom;
            const topMargin = isShortDesktop ? 44 : 52;
            const inspectTy = Math.max(topMargin + visH - restBottomY, isCompact ? -48 : -20);
            cardTransform = `translateX(-50%) translate3d(${inspectDx.toFixed(1)}px, ${inspectTy.toFixed(1)}px, 0) rotate(0deg) scale(${inspectRelScale.toFixed(3)})`;
            cardTransition = 'transform 180ms cubic-bezier(0.22, 1, 0.36, 1)';
            cardZ = 100;
            cardOpacity = 1;
          } else if (isCompact) {
            if (isActiveTouchCard && gesture) {
              const m = compactCardMotion(gesture, resolved.target === 'enemy');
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
            const m = desktopCardMotion(gesture, resolved.target === 'enemy');
            cardBottomCss = pos.bottom;
            cardTransform = `translateX(-50%) translate3d(${m.dx.toFixed(1)}px, ${m.ty.toFixed(1)}px, 0) rotate(0deg) scale(${DESKTOP_PRESS_SCALE})`;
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
            const hoverScale = isHovered ? 1.15 : 1;
            const rot = isHovered ? 0 : pos.rotation;
            const lift = isHovered ? 24 : 0;
            cardBottomCss = pos.bottom + lift;
            cardTransform = `translateX(-50%) rotate(${rot}deg) scale(${hoverScale})`;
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
                className={`flex w-full items-center justify-center ${animInfo ? 'animate-draw-in' : ''}`}
                style={animInfo ? { animationDelay: `${animInfo.delay}ms` } : undefined}
              >
                <CardView
                  instance={inst}
                  effectiveCost={effCost}
                  scale={fanLayout.scale}
                  playable={playable}
                  thinkReady={playable && isCardThinkReady(player, resolved)}
                  disabled={!playable}
                  selected={selected || (isDraggingSource && activeCardRaw?.target === 'enemy')}
                  showKeywords={false}
                  nativeTitle={false}
                  onPointerDown={(e) => handleCardPointerDown(e, inst.uid)}
                />
              </div>
            </div>
          );
        })}
      </div>

      {/* Contextual cast / target hint pill (floating, compact; no permanent instruction bar). */}
      {activeGesture && activeResolved && (
        <div
          data-aim-hint="true"
          className="pointer-events-none fixed left-1/2 z-[58] flex w-full max-w-[430px] -translate-x-1/2 items-center justify-center px-2"
          style={{
            top: compactLandscape
              ? 'calc(64px + env(safe-area-inset-top, 0px))'
              : `calc(${isCompact ? 74 : 72}px + env(safe-area-inset-top, 0px))`,
          }}
        >
          <div className="pointer-events-auto flex max-w-full items-center gap-2 border border-[#181A1F]/60 bg-[#FFFDF8]/95 px-2.5 py-1.5 shadow-md backdrop-blur-xs" onClick={(e) => e.stopPropagation()}>
            <span className="h-3 w-1 shrink-0 bg-[#F0BE00]" />
            <span className="truncate text-[10.5px] font-bold text-[#181A1F]">
              {activeCardRaw?.target === 'enemy'
                ? gesturePhase === 'aiming'
                  ? isCompact
                    ? `轻点怪物释放「${activeResolved.name}」`
                    : ui.battle.clickEnemyHint(activeResolved.name)
                  : activeGesture.targetEnemyUid
                    ? ui.battle.dropRelease(activeResolved.name)
                    : isCompact
                      ? '拖到怪物身上释放'
                      : ui.battle.dragUpHint(activeResolved.name)
                : gesturePhase === 'aiming'
                  ? isCompact
                    ? '轻点战场空白或确认释放'
                    : ui.battle.clickArenaHint(activeResolved.name)
                  : activeGesture.inCastZone
                    ? ui.battle.dropRelease(activeResolved.name)
                    : ui.battle.dragUpHint(activeResolved.name)}
            </span>
            {gesturePhase === 'aiming' && activeCardRaw?.target !== 'enemy' && (
              <button
                type="button"
                data-aim-confirm="true"
                onClick={(e) => { e.stopPropagation(); confirmAim(); }}
                className="touch-safe-button shrink-0 bg-[#181A1F] px-2.5 py-1 text-[10.5px] font-black text-[#F0BE00]"
              >
                {isCompact ? '释放' : '确认施放'}
              </button>
            )}
          </div>
        </div>
      )}

      {/* ===== SHARED FLYING / TRANSFER / TURN BANNER VFX (rendered once for desktop AND mobile) ===== */}
      {flyingCards.map((fc) => (
        <div
          key={fc.id}
          className={`pointer-events-none fixed z-50 ${fc.exhaust ? 'animate-exhaust-vanish' : 'animate-fly-discard'}`}
          style={{ left: fc.startX, top: fc.startY, animationDelay: `${fc.delayMs}ms`, '--dx': `${fc.dx}px`, '--dy': `${fc.dy}px` } as CSSProperties}
        >
          <CardView instance={fc.instance} scale={isCompact ? 0.44 : 0.56} playable showKeywords={false} nativeTitle={false} />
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
              <CardView instance={{ uid: `tf_${tc.id}`, defId: tc.cardDefId, upgraded: Boolean(tc.upgraded) }} scale={isCompact ? 0.42 : 0.52} playable={false} showKeywords={false} nativeTitle={false} />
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

      {/* ===== SHARED DRAG / TARGET ARROW & FOLLOW GHOST ===== */}
      {activeGesture && draggedCardForRender && activeCardRaw?.target === 'enemy' && arrowGeo ? (
        <svg className="pointer-events-none fixed inset-0 z-50 h-full w-full" aria-hidden="true">
          <path d={arrowPath} stroke="#FFFDF8" strokeOpacity="0.82" strokeWidth="10" fill="none" strokeLinecap="round" />
          <path
            data-target-arrow="true"
            d={arrowPath}
            stroke={hoveredEnemyUid ? '#E04832' : '#181A1F'}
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
            fill={hoveredEnemyUid ? '#E04832' : '#181A1F'}
            stroke="#FFFDF8"
            strokeWidth="2"
          />
          <polygon
            points={arrowHeadPoints}
            fill={hoveredEnemyUid ? '#E04832' : '#181A1F'}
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
        <div
          data-modal="hand-choice"
          onClick={(e) => e.stopPropagation()}
          className="fixed inset-0 z-[72] flex items-center justify-center overflow-hidden bg-[#181A1F]/70 p-2.5 backdrop-blur-xs sm:p-4"
        >
          <div className="flex h-[88dvh] max-h-[720px] w-full max-w-[1060px] flex-col overflow-hidden border-[2px] border-[#181A1F] bg-[#FAF6EC] shadow-[0_24px_60px_rgba(24,26,31,0.45)]">
            <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-b-[1.5px] border-[#181A1F]/18 bg-[#181A1F] px-3 py-2.5 text-[#FFFDF8] sm:px-6 sm:py-4">
              <div className="flex min-w-0 items-center gap-2.5">
                <span className="h-6 w-[5px] shrink-0 bg-[#F0BE00]" />
                <div className="min-w-0">
                  <h2 className="truncate text-sm font-black tracking-[0.04em] sm:text-lg">
                    {battle.pendingHandChoice.sourceCardName} · {ui.battle.archiveChoiceTitle}
                  </h2>
                  <p className="mt-0.5 line-clamp-2 font-mono-ui text-[10px] text-[#FFFDF8]/72 sm:text-[11px]">
                    {battle.pendingHandChoice.reward === 'block_per_archived'
                      ? ui.battle.archiveChoiceSubBlock(battle.pendingHandChoice.max, battle.pendingHandChoice.rewardValue ?? 4)
                      : battle.pendingHandChoice.reward === 'rice_and_open_per_archived'
                        ? ui.battle.archiveChoiceSubRice(Boolean(battle.pendingHandChoice.upgradedRice))
                        : ui.battle.archiveChoiceSub(player.hand.length)}
                  </p>
                </div>
              </div>
              <span className="shrink-0 bg-[#F0BE00] px-2.5 py-1 font-mono-ui text-[10px] font-black text-[#181A1F] sm:text-xs">
                {battle.pendingHandChoice.max < player.hand.length
                  ? ui.battle.archiveChoiceSelectedMax(archivePickedUids.length, battle.pendingHandChoice.max)
                  : ui.battle.archiveChoiceSelected(archivePickedUids.length)}
              </span>
            </div>

            <div className="game-scroll min-h-0 flex-1 px-3 py-3 sm:px-6 sm:py-5">
              <div className="flex flex-wrap items-start justify-center gap-2.5 sm:gap-5">
                {player.hand.map((inst) => {
                  const isPicked = archivePickedUids.includes(inst.uid);
                  const maxAllowed = battle.pendingHandChoice?.max ?? player.hand.length;
                  const canToggleOn = isPicked || archivePickedUids.length < maxAllowed;
                  const resolved = resolveCard(inst);
                  const effCost = getCardEffectiveCost(player, resolved);
                  const s = isCompact ? (player.hand.length > 6 ? 0.46 : 0.56) : 0.68;
                  return (
                    <div
                      key={inst.uid}
                      onClick={() => {
                        if (!canToggleOn) return;
                        setArchivePickedUids((prev) => prev.includes(inst.uid) ? prev.filter((id) => id !== inst.uid) : [...prev, inst.uid]);
                      }}
                      className={`relative ${isPicked ? 'cursor-pointer -translate-y-1' : canToggleOn ? 'cursor-pointer' : 'cursor-not-allowed opacity-50'}`}
                    >
                      <CardView instance={inst} effectiveCost={effCost} scale={s} playable selected={isPicked} showKeywords={false} nativeTitle={false} />
                      {isPicked && (
                        <div className="pointer-events-none absolute -top-2 left-1/2 z-40 -translate-x-1/2 border border-[#181A1F] bg-[#E04832] px-2 py-0.5 font-mono-ui text-[9px] font-black text-white shadow-md">
                          {ui.battle.archiveChoiceTag}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-t border-[#181A1F]/18 bg-[#FFFDF8] px-3 py-2.5 sm:px-6 sm:py-3.5">
              <button
                type="button"
                onClick={() => setArchivePickedUids([])}
                disabled={archivePickedUids.length === 0}
                className="touch-safe-button cursor-pointer border border-[#181A1F]/30 bg-[#FAF6EC] px-3 py-2 text-[11px] font-black text-[#181A1F] disabled:opacity-40"
              >
                {ui.battle.archiveChoiceClear}
              </button>
              <div className="flex items-center gap-2">
                <button type="button" onClick={() => onResolveHandChoice([])} className="touch-safe-button cursor-pointer border border-[#181A1F] bg-[#FFFDF8] px-3 py-2 text-[11px] font-black text-[#181A1F]">
                  {ui.battle.archiveChoiceSkip}
                </button>
                <button type="button" onClick={() => onResolveHandChoice(archivePickedUids)} className="touch-safe-button cursor-pointer border border-[#181A1F] bg-[#E04832] px-3.5 py-2 text-[11px] font-black text-white">
                  {ui.battle.archiveChoiceConfirm(archivePickedUids.length)}
                </button>
              </div>
            </div>
          </div>
        </div>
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

      {showSettings && (
        <SettingsModal
          run={run}
          onClose={() => setShowSettings(false)}
          onReturnHome={onReturnHome}
          onRestartRun={onRestartRun}
        />
      )}
    </div>
  );
}
