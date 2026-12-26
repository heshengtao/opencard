import { useEffect, useRef, useState } from 'react';
import type { CSSProperties, PointerEvent as ReactPointerEvent } from 'react';
import { Archive, BookOpen, ChevronsRight, Layers, Map as MapIcon, RotateCcw, Settings } from 'lucide-react';
import {
  canPlayCard,
  getCardEffectiveCost,
  getIntentPreviewDamage,
  isCardThinkReady,
  previewCardDamage,
} from '../engine/battle';
import { resolveCard } from '../engine/data/cards';
import type { BattleState, CardInstance, EnemyState, RunState } from '../engine/types';
import { useI18n } from '../i18n';
import { ArkFrame } from './ArkShapes';
import { CardView } from './CardView';
import { DeckModal } from './DeckModal';
import { ShardIcon } from './EditorialDecor';
import {
  ActivePowerBadge,
  AllyStatusChip,
  EnemyIntentBadge,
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

interface SlashFx {
  id: number;
  targetUid: string;
}

interface DyingEnemy {
  enemy: EnemyState;
  expiresAt: number;
}

export function BattleScreen({
  run,
  battle,
  fullDeck,
  floor,
  gold,
  onPlayCard,
  onEndTurn,
  onReturnHome,
  onRestartRun,
}: {
  run: RunState;
  battle: BattleState;
  fullDeck: CardInstance[];
  floor: number;
  gold: number;
  onPlayCard: (cardUid: string, targetEnemyUid?: string) => void;
  onEndTurn: () => void;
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
  const [selectedCardUid, setSelectedCardUid] = useState<string | null>(null);
  const [selectedAnchor, setSelectedAnchor] = useState<{ x: number; y: number } | null>(null);
  const [pointerPos, setPointerPos] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [selectedEnemyUid, setSelectedEnemyUid] = useState<string | null>(livingEnemies[0]?.uid ?? null);
  const [hoveredEnemyUid, setHoveredEnemyUid] = useState<string | null>(null);

  const [dragState, setDragState] = useState<{
    cardUid: string;
    startX: number;
    startY: number;
    x: number;
    y: number;
    vx: number;
    isOutsideHand: boolean;
    isTargeting: boolean;
  } | null>(null);

  const [pileView, setPileView] = useState<'draw' | 'discard' | 'exhaust' | 'deck' | null>(null);
  const [showMapPreview, setShowMapPreview] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [showRelics, setShowRelics] = useState(false);
  const [endingTurn, setEndingTurn] = useState(false);
  const [viewportW, setViewportW] = useState(() => (typeof window === 'undefined' ? 1440 : window.innerWidth));

  // Animation states
  const [drawAnimUids, setDrawAnimUids] = useState<Map<string, number>>(() => new Map());
  const seenUidsRef = useRef<Set<string>>(new Set());
  const [flyingCards, setFlyingCards] = useState<FlyingCard[]>([]);
  const flyIdRef = useRef(1);
  const [hitEnemyUids, setHitEnemyUids] = useState<Set<string>>(new Set());
  const [slashList, setSlashList] = useState<SlashFx[]>([]);
  const [lungeEnemyUids, setLungeEnemyUids] = useState<Set<string>>(new Set());
  const [playerHit, setPlayerHit] = useState(false);
  const [playerLunge, setPlayerLunge] = useState(false);
  const [chipHp, setChipHp] = useState<Record<string, number>>({});
  const [dyingEnemies, setDyingEnemies] = useState<DyingEnemy[]>([]);
  const prevEnemiesRef = useRef<Map<string, EnemyState>>(new Map());
  const prevPlayerHpRef = useRef<number>(player.hp);
  const prevTurnRef = useRef<number>(battle.turn);

  const drawPileRef = useRef<HTMLButtonElement | null>(null);
  const discardPileRef = useRef<HTMLButtonElement | null>(null);
  const handZoneRef = useRef<HTMLDivElement | null>(null);

  const getPlayThresholdY = () => {
    const handTop = handZoneRef.current?.getBoundingClientRect().top;
    const fallback = typeof window === 'undefined' ? 600 : window.innerHeight - 255;
    return handTop !== undefined ? Math.min(handTop - 10, fallback) : fallback;
  };

  useEffect(() => {
    const onResize = () => setViewportW(window.innerWidth);
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  useEffect(() => {
    const newEntries: [string, number][] = [];
    let delayIdx = 0;
    const isNewTurn = battle.turn !== prevTurnRef.current;
    if (isNewTurn) {
      prevTurnRef.current = battle.turn;
      seenUidsRef.current.clear();
    }
    for (const c of player.hand) {
      if (!seenUidsRef.current.has(c.uid)) {
        seenUidsRef.current.add(c.uid);
        newEntries.push([c.uid, delayIdx++ * 58]);
      }
    }
    if (newEntries.length > 0) {
      setDrawAnimUids((prev) => {
        const next = new Map(prev);
        for (const [uid, d] of newEntries) next.set(uid, d);
        return next;
      });
      const clearTimer = window.setTimeout(() => {
        setDrawAnimUids((prev) => {
          const next = new Map(prev);
          for (const [uid] of newEntries) next.delete(uid);
          return next;
        });
      }, 650 + newEntries.length * 60);
      return () => window.clearTimeout(clearTimer);
    }
  }, [player.hand, battle.turn]);

  useEffect(() => {
    if (!selectedEnemyUid || !livingEnemies.some((e) => e.uid === selectedEnemyUid)) {
      setSelectedEnemyUid(livingEnemies[0]?.uid ?? null);
    }
  }, [battle, livingEnemies, selectedEnemyUid]);

  useEffect(() => {
    const hitUids: string[] = [];
    const newlyDead: EnemyState[] = [];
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
        newlyDead.push(prev);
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

    if (newlyDead.length > 0) {
      const exp = Date.now() + 390;
      setDyingEnemies((prev) => [...prev, ...newlyDead.map((enemy) => ({ enemy, expiresAt: exp }))]);
      window.setTimeout(() => {
        setDyingEnemies((prev) => prev.filter((d) => d.expiresAt > Date.now()));
      }, 420);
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
      exhaust: resolved.kind === 'power' || resolved.exhaust,
      delayMs,
    };
    setFlyingCards((prev) => [...prev, fc]);
    window.setTimeout(() => {
      setFlyingCards((prev) => prev.filter((c) => c.id !== id));
    }, 460 + delayMs);
  };

  const executePlayCard = (cardUid: string, targetEnemyUid?: string, originX?: number, originY?: number) => {
    if (endingTurn) return;
    const inst = player.hand.find((c) => c.uid === cardUid);
    if (!inst || !canPlayCard(battle, cardUid)) return;
    spawnFlyingCard(inst, originX ?? window.innerWidth * 0.54, originY ?? window.innerHeight * 0.52);
    onPlayCard(cardUid, targetEnemyUid);
    setSelectedCardUid(null);
    setSelectedAnchor(null);
    setHoveredIdx(null);
  };

  // Track pointer + Escape cancel when a card is click-selected (aiming mode)
  useEffect(() => {
    if (!selectedCardUid) return;
    const onMove = (e: PointerEvent) => {
      setPointerPos({ x: e.clientX, y: e.clientY });
      const hitEl = document.elementFromPoint(e.clientX, e.clientY)?.closest('[data-enemy-uid]');
      setHoveredEnemyUid(hitEl?.getAttribute('data-enemy-uid') ?? null);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setSelectedCardUid(null);
        setSelectedAnchor(null);
        setHoveredEnemyUid(null);
      }
    };
    window.addEventListener('pointermove', onMove);
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('keydown', onKey);
    };
  }, [selectedCardUid]);

  useEffect(() => {
    if (!dragState) return;
    const inst = player.hand.find((c) => c.uid === dragState.cardUid);
    const resolved = inst ? resolveCard(inst) : null;

    const onMove = (e: PointerEvent) => {
      const playThresholdY = getPlayThresholdY();
      const isOutsideHand = e.clientY < playThresholdY && dragState.startY - e.clientY > 48;
      const hitEl = document.elementFromPoint(e.clientX, e.clientY)?.closest('[data-enemy-uid]');
      setHoveredEnemyUid(hitEl?.getAttribute('data-enemy-uid') ?? null);
      setDragState((prev) =>
        prev
          ? {
              ...prev,
              vx: e.clientX - prev.x,
              x: e.clientX,
              y: e.clientY,
              isOutsideHand,
              isTargeting: Boolean(resolved && resolved.target === 'enemy' && isOutsideHand),
            }
          : null
      );
    };

    const onUp = (e: PointerEvent) => {
      const dist = Math.hypot(e.clientX - dragState.startX, e.clientY - dragState.startY);
      const playThresholdY = getPlayThresholdY();
      const isOutsideHand = e.clientY < playThresholdY && dragState.startY - e.clientY > 75;

      if (inst && resolved && dist >= 10) {
        // Drag release: STRICTLY require dragging outside hand zone (and ONTO an enemy for single-target!)
        if (isOutsideHand) {
          if (resolved.target === 'enemy') {
            const hitEl = document.elementFromPoint(e.clientX, e.clientY)?.closest('[data-enemy-uid]');
            const hitUid = hitEl?.getAttribute('data-enemy-uid') ?? null;
            if (hitUid) {
              executePlayCard(inst.uid, hitUid, e.clientX, e.clientY);
            }
          } else {
            executePlayCard(inst.uid, undefined, e.clientX, e.clientY);
          }
        }
      } else if (dist < 10 && inst && resolved && canPlayCard(battle, inst.uid)) {
        // Simple click inside hand NEVER auto-casts! Only toggles selection / target-aiming mode.
        setSelectedCardUid((prev) => {
          if (prev === inst.uid) {
            setSelectedAnchor(null);
            return null;
          }
          setSelectedAnchor({ x: dragState.startX, y: Math.min(dragState.startY - 60, window.innerHeight - 235) });
          setPointerPos({ x: e.clientX, y: e.clientY });
          return inst.uid;
        });
      }
      setHoveredEnemyUid(null);
      setDragState(null);
    };

    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setHoveredEnemyUid(null);
        setDragState(null);
      }
    };

    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('keydown', onKey);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dragState, battle, player.hand, livingEnemies, selectedEnemyUid, endingTurn]);

  const handleCardPointerDown = (e: ReactPointerEvent<HTMLDivElement>, cardUid: string) => {
    if (e.button !== 0 || endingTurn || !canPlayCard(battle, cardUid)) return;
    e.preventDefault();
    e.stopPropagation();
    setDragState({
      cardUid,
      startX: e.clientX,
      startY: e.clientY,
      x: e.clientX,
      y: e.clientY,
      vx: 0,
      isOutsideHand: false,
      isTargeting: false,
    });
  };

  const handleEnemyClick = (enemy: EnemyState) => {
    if (!enemy.alive || endingTurn) return;
    setSelectedEnemyUid(enemy.uid);
    if (selectedCardUid && canPlayCard(battle, selectedCardUid)) {
      const selInst = player.hand.find((c) => c.uid === selectedCardUid);
      const selRes = selInst ? resolveCard(selInst) : null;
      if (selRes && selRes.target === 'enemy') {
        executePlayCard(selectedCardUid, enemy.uid);
      } else if (selRes) {
        executePlayCard(selectedCardUid, undefined);
      }
    }
  };

  const handleArenaClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!selectedCardUid || dragState || endingTurn) return;
    const selInst = player.hand.find((c) => c.uid === selectedCardUid);
    const selRes = selInst ? resolveCard(selInst) : null;
    if (!selRes) {
      setSelectedCardUid(null);
      setSelectedAnchor(null);
      return;
    }
    // If clicking empty arena above hand with a non-targeted card selected -> confirm cast!
    if (selRes.target !== 'enemy' && e.clientY < getPlayThresholdY() && e.clientY > 56) {
      executePlayCard(selectedCardUid, undefined, e.clientX, e.clientY);
    } else {
      // Clicking empty space while aiming a single-target card cancels selection safely
      setSelectedCardUid(null);
      setSelectedAnchor(null);
      setHoveredEnemyUid(null);
    }
  };

  const handleEndTurnClick = () => {
    if (endingTurn || battle.status !== 'ongoing') return;
    setEndingTurn(true);
    setSelectedCardUid(null);
    setHoveredIdx(null);

    player.hand.forEach((c, idx) => {
      const r = resolveCard(c);
      if (r.retain) return;
      const sx = window.innerWidth * 0.54 + (idx - (player.hand.length - 1) / 2) * 86;
      const sy = window.innerHeight - 135;
      spawnFlyingCard(c, sx, sy, idx * 36);
    });

    const lungeDelay = player.hand.length > 0 ? 270 : 40;
    window.setTimeout(() => {
      setLungeEnemyUids(new Set(livingEnemies.map((e) => e.uid)));
    }, lungeDelay);

    window.setTimeout(() => {
      setLungeEnemyUids(new Set());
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

  const draggedCard = dragState ? player.hand.find((c) => c.uid === dragState.cardUid) : null;
  const draggedResolved = draggedCard ? tCard(resolveCard(draggedCard)) : null;
  const selectedCard = selectedCardUid ? player.hand.find((c) => c.uid === selectedCardUid) : null;
  const selectedResolved = selectedCard ? tCard(resolveCard(selectedCard)) : null;
  const handCount = player.hand.length;

  const leftReserve = viewportW >= 1280 ? 220 : viewportW >= 1024 ? 180 : 136;
  const rightReserve = viewportW >= 1280 ? 345 : viewportW >= 1024 ? 320 : 280;
  const availHandW = Math.max(260, viewportW - leftReserve - rightReserve);
  const rawScale = viewportW >= 1360 ? (handCount >= 7 ? 0.6 : 0.67) : viewportW >= 1080 ? 0.58 : 0.48;
  const naturalTotalW = handCount > 0 ? Math.round(240 * rawScale) * handCount - Math.max(0, handCount - 1) * 16 : 0;
  const baseScale =
    naturalTotalW > availHandW && handCount >= 5
      ? Math.max(0.44, rawScale * Math.min(1, (availHandW + (handCount - 1) * 32) / (handCount * 240 * rawScale)))
      : rawScale;
  const singleCardW = Math.round(240 * baseScale);
  const maxOverlap =
    handCount > 1 ? Math.floor((availHandW - singleCardW) / (handCount - 1) - singleCardW) : 0;
  const naturalOverlap = handCount >= 7 ? -34 : handCount === 6 ? -18 : -6;
  const cardOverlap = handCount > 1 ? Math.min(naturalOverlap, Math.max(-singleCardW + 48, maxOverlap)) : 0;

  const isClickTargeting = Boolean(
    !dragState && selectedCardUid && selectedResolved && selectedResolved.target === 'enemy' && selectedAnchor
  );
  const arrowStartX = dragState ? dragState.startX : selectedAnchor?.x ?? 0;
  const arrowStartY = dragState
    ? Math.min(dragState.startY - 60, window.innerHeight - 240)
    : selectedAnchor?.y ?? 0;
  const arrowEndX = dragState ? dragState.x : pointerPos.x;
  const arrowEndY = dragState ? dragState.y : pointerPos.y;
  const arrowCtrlX = (arrowStartX + arrowEndX) / 2;
  const arrowCtrlY = Math.min(arrowStartY, arrowEndY) - 120;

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
  mechanicBadges.push({
    key: 'played',
    label: ui.battle.playedLabel(player.cardsPlayedThisTurn),
    title: ui.battle.playedTitle,
    category: kwDeepThought,
    description: ui.battle.playedDesc(player.cardsPlayedThisTurn),
    bg: player.cardsPlayedThisTurn >= 2 ? '#1D4ED8' : '#334155',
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
  if (player.openSourceTurnDmg > 0) {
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

  return (
    <div
      onClick={handleArenaClick}
      onContextMenu={(e) => {
        if (selectedCardUid || dragState) {
          e.preventDefault();
          setSelectedCardUid(null);
          setSelectedAnchor(null);
          setDragState(null);
          setHoveredEnemyUid(null);
        }
      }}
      className="ark-surface relative h-screen min-h-[680px] w-full overflow-hidden select-none"
    >
      {/* Bespoke sunlit normal / elite / per-Boss architectural stage background */}
      <img
        src={battle.stageBg || '/assets/bg/arena_sky_atrium.webp'}
        alt=""
        draggable={false}
        className="pointer-events-none absolute inset-0 h-full w-full object-cover"
      />
      <div
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'linear-gradient(to bottom, rgba(245,239,224,0.34) 0%, transparent 16%, transparent 74%, rgba(245,239,224,0.52) 100%)',
        }}
      />

      {/* ===== TOP FROSTED CREAM BAR ===== */}
      <header className="relative z-30 flex h-[56px] items-center justify-between border-b-[1.5px] border-[#181A1F]/18 bg-[#FAF6EC]/92 pl-0 pr-5 backdrop-blur-sm md:pr-7">
        <div className="flex items-center gap-3.5">
          <div className="relative flex h-[56px] items-center pl-7 pr-2">
            <span
              className="pointer-events-none absolute left-0 top-0 h-[34px] w-[34px] bg-[#F0BE00]"
              style={{ clipPath: 'polygon(0 0, 100% 0, 0 100%)' }}
            />
            <span className="flex items-center gap-2 whitespace-nowrap font-display text-[17px] font-bold tracking-[0.04em] text-[#181A1F] lg:text-[19px]">
              <span>
                {String(floor).padStart(2, '0')} <span className="text-[#5B606B]">//</span>{' '}
                {battle.nodeType === 'boss'
                  ? ui.battle.bossTitle
                  : battle.nodeType === 'elite'
                    ? ui.battle.eliteTitle
                    : ui.battle.normalTitle}
              </span>
              {battle.nodeType === 'boss' && (
                <span className="bg-[#E04832] px-2 py-0.5 font-mono-ui text-[10px] font-black tracking-[0.14em] text-[#FFFFFF]">
                  BOSS
                </span>
              )}
              {battle.nodeType === 'elite' && (
                <span className="bg-[#D97706] px-2 py-0.5 font-mono-ui text-[10px] font-black tracking-[0.14em] text-[#FFFFFF]">
                  ELITE
                </span>
              )}
              <span className="text-[#181A1F]/35">·</span>
              <span className="text-[#E04832]">
                {ui.common.turn} {battle.turn}
              </span>
            </span>
          </div>

          <span className="hidden h-6 w-[1.5px] bg-[#181A1F]/18 md:inline-block" />

          <div className="hidden items-center gap-1.5 md:flex">
            {player.relics.map((rid) => (
              <RelicBadge
                key={rid}
                relicId={rid}
                size={38}
                onClick={() => setShowRelics(true)}
              />
            ))}
          </div>
        </div>

        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2" title={ui.common.gold}>
            <ShardIcon size={22} />
            <span className="font-display text-[22px] font-bold text-[#181A1F]">
              {gold + battle.bonusGoldEarned}
            </span>
          </div>

          <span className="h-6 w-[1.5px] bg-[#181A1F]/18" />

          <button
            onClick={() => setShowMapPreview(true)}
            className="cursor-pointer transition-transform hover:-translate-y-0.5"
          >
            <ArkFrame
              chamfer={{ tl: 7, tr: 7, br: 7, bl: 7 }}
              fill="#FFFDF8"
              stroke="rgba(24,26,31,0.42)"
              strokeWidth={1.3}
              className="h-[38px]"
            >
              <span className="flex items-center gap-2 whitespace-nowrap px-4 text-[13px] font-black tracking-[0.06em] text-[#181A1F]">
                <MapIcon size={16} strokeWidth={2.2} />
                <span>{ui.common.route}</span>
              </span>
            </ArkFrame>
          </button>

          <button
            onClick={() => setPileView('deck')}
            className="cursor-pointer transition-transform hover:-translate-y-0.5"
          >
            <ArkFrame
              chamfer={{ tl: 7, tr: 7, br: 7, bl: 7 }}
              fill="#FFFDF8"
              stroke="rgba(24,26,31,0.42)"
              strokeWidth={1.3}
              className="h-[38px]"
            >
              <span className="flex items-center gap-2 whitespace-nowrap px-4 text-[13px] font-black tracking-[0.06em] text-[#181A1F]">
                <BookOpen size={16} strokeWidth={2.2} />
                <span>{ui.common.deck}</span>
                <span className="font-display text-[15px] font-bold text-[#E04832]">
                  {fullDeck.length}
                </span>
              </span>
            </ArkFrame>
          </button>

          <span className="h-6 w-[1.5px] bg-[#181A1F]/18" />

          <button
            onClick={() => setShowSettings(true)}
            title={ui.common.settings}
            className="flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center text-[#181A1F] transition-transform duration-200 hover:rotate-45"
          >
            <Settings size={22} strokeWidth={2.4} />
          </button>
        </div>
      </header>

      {/* ===== POKÉMON-PERSPECTIVE HERO COLUMN (Ally HP + Shield + Energy Centered DIRECTLY ABOVE Hero Sprite!) ===== */}
      <div className="pointer-events-none absolute bottom-[5.5%] left-[1.5%] z-20 flex w-[32vw] max-w-[390px] flex-col items-center md:left-[2.5%]">
        {/* Ally HUD directly centered over character's head (pointer-events-auto so status & power tooltips work!) */}
        <div className="pointer-events-auto relative z-30 mb-2 flex flex-col items-center gap-1.5">
          {/* Operator Name + Hoverable Turn/Defense Status Chips */}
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

          {/* Slanted HP Bar + Slanted Shield Badge directly over character */}
          <OrnateHpBar
            hp={player.hp}
            maxHp={player.maxHp}
            block={player.block}
            width={208}
            tone="player"
          />

          {/* Slanted Mustard-Yellow Energy Cells + 算力 X/X directly beneath HP bar */}
          <EnergyDisplay energy={player.energy} maxEnergy={player.maxEnergy} />

          {/* Active Power Card Badges (appear whenever Power cards are played; hover for exact live effect!) */}
          {activePowers.length > 0 && (
            <div className="mt-0.5 flex max-w-[380px] flex-wrap items-center justify-center gap-1.5">
              {activePowers.map((pw) => (
                <ActivePowerBadge key={pw.id} power={pw} />
              ))}
            </div>
          )}
        </div>

        {/* Character Sprite + Bold Floor Reticle */}
        <div
          className={`relative flex h-[50vh] max-h-[455px] w-full items-end justify-center md:h-[53vh] ${
            playerHit ? 'animate-player-hit' : playerLunge ? 'animate-player-lunge' : ''
          }`}
        >
          <svg
            viewBox="0 0 380 124"
            className="pointer-events-none absolute -bottom-5 w-[100%] opacity-95"
            fill="none"
          >
            <ellipse cx="190" cy="64" rx="174" ry="48" stroke="#2B303A" strokeWidth="4" strokeOpacity="0.58" />
            <ellipse cx="190" cy="64" rx="142" ry="37" fill="#323844" fillOpacity="0.18" />
            <ellipse cx="190" cy="64" rx="148" ry="39" stroke="#F0BE00" strokeWidth="7" strokeDasharray="62 24 38 22" />
            <ellipse cx="190" cy="64" rx="106" ry="26" stroke="#181A1F" strokeWidth="2" strokeOpacity="0.45" strokeDasharray="8 6" />
            <path d="M10 64H48M332 64H370M190 12V28M190 100V116" stroke="#F0BE00" strokeWidth="5.5" />
            <path d="M190 12V28M190 100V116" stroke="#181A1F" strokeWidth="1.5" strokeOpacity="0.5" />
          </svg>

          <img
            src={char.sprite}
            alt={char.name}
            draggable={false}
            className="animate-float relative z-10 h-full w-auto object-contain object-bottom drop-shadow-[0_18px_24px_rgba(24,26,31,0.22)]"
          />

          {/* Floating player combat events (vertically staggered so multiple triggers never collide) */}
          {battle.events
            .filter((ev) => ev.target === 'player')
            .map((ev, idx) => (
              <div
                key={ev.id}
                className="animate-pop-float pointer-events-none absolute left-[92%] z-40 whitespace-nowrap font-display text-lg font-bold tracking-wider"
                style={{
                  top: `${12 + idx * 10}%`,
                  color:
                    ev.kind === 'damage'
                      ? '#E04832'
                      : ev.kind === 'block'
                        ? '#2563EB'
                        : ev.kind === 'spark'
                          ? '#7C3AED'
                          : '#B45309',
                  textShadow:
                    '0 2px 0 #FFFDF8, 0 -1px 0 #FFFDF8, 1px 0 0 #FFFDF8, -1px 0 0 #FFFDF8, 0 4px 10px rgba(24,26,31,0.28)',
                }}
              >
                {tCombatPopup(ev.text)}
              </div>
            ))}
        </div>
      </div>

      {/* ===== POKÉMON-PERSPECTIVE MID-BACKGROUND ENEMIES ===== */}
      <div className="absolute right-[4%] top-[12%] z-20 flex w-[54vw] max-w-[740px] flex-wrap items-end justify-center gap-8 md:right-[6%] md:top-[13%] md:justify-around">
        {[...livingEnemies, ...dyingEnemies.map((d) => d.enemy)].map((enemy) => {
          const locEnemy = tEnemy(enemy.defId);
          const enemyDisplayName = locEnemy?.name ?? enemy.name;
          const isDying = !enemy.alive;
          const isSelected = enemy.uid === selectedEnemyUid;
          const isAimingEnemy = Boolean(dragState?.isTargeting || isClickTargeting);
          const isHoveredTarget = isAimingEnemy && hoveredEnemyUid === enemy.uid;
          const isHit = hitEnemyUids.has(enemy.uid);
          const isLunging = lungeEnemyUids.has(enemy.uid);
          const intentDmg = getIntentPreviewDamage(enemy, player);
          const isBoss = enemy.tier === 'boss';
          const delayedHp = Math.max(enemy.hp, chipHp[enemy.uid] ?? enemy.hp);

          const activeAttackCard = draggedResolved ?? selectedResolved;
          const previewHitDmg =
            isHoveredTarget && activeAttackCard
              ? previewCardDamage(player, activeAttackCard, enemy)
              : null;

          return (
            <div
              key={enemy.uid}
              data-enemy-uid={enemy.alive ? enemy.uid : undefined}
              onClick={(ev) => {
                ev.stopPropagation();
                handleEnemyClick(enemy);
              }}
              className={[
                'relative flex flex-col items-center transition-transform duration-150',
                enemy.alive ? 'cursor-pointer' : 'pointer-events-none',
                isHoveredTarget ? 'scale-105' : selectedCardUid && enemy.alive ? 'hover:scale-105' : '',
              ].join(' ')}
            >
              {/* Enemy Intent Banner — Distinct Icons + Instant Hover Detail Tooltip */}
              {enemy.alive && (
                <EnemyIntentBadge enemy={enemy} player={player} intentDmg={intentDmg} />
              )}

              {/* Enemy HP Bar + Tier Plaque (BOSS / ELITE) + Overclock Status */}
              {enemy.alive && (
                <div className="mb-2 flex flex-col items-center">
                  <OrnateHpBar
                    hp={enemy.hp}
                    maxHp={enemy.maxHp}
                    delayedHp={delayedHp}
                    block={enemy.block}
                    width={isBoss ? 252 : enemy.tier === 'elite' ? 222 : 196}
                    tone={isBoss ? 'boss' : 'enemy'}
                    showHeart={false}
                  />
                  <div className="mt-1 flex flex-wrap items-center justify-center gap-1.5">
                    {isBoss && (
                      <span className="border border-[#181A1F] bg-[#E04832] px-1.5 py-0.5 font-mono-ui text-[9.5px] font-black tracking-[0.12em] text-[#FFFDF8]">
                        BOSS
                      </span>
                    )}
                    {enemy.tier === 'elite' && (
                      <span className="border border-[#181A1F] bg-[#D97706] px-1.5 py-0.5 font-mono-ui text-[9.5px] font-black tracking-[0.12em] text-[#FFFDF8]">
                        ELITE
                      </span>
                    )}
                    <span className="border-l-[3px] border-[#181A1F] bg-[#FFFDF8]/95 px-2.5 py-0.5 text-[11.5px] font-black tracking-[0.05em] text-[#181A1F] shadow-xs">
                      {enemyDisplayName}
                    </span>
                    {enemy.overclock > 0 && (
                      <span className="bg-[#F0BE00] px-1.5 py-0.5 font-mono-ui text-[10px] font-bold text-[#181A1F]">
                        {ui.battle.overclockBadge(enemy.overclock)}
                      </span>
                    )}
                  </div>
                </div>
              )}

              {/* Enemy Construct Sprite + Floor Reticle */}
              <div
                className={[
                  'relative flex items-center justify-center',
                  isDying
                    ? 'animate-enemy-die'
                    : isHit
                      ? 'animate-enemy-hit'
                      : isLunging
                        ? 'animate-enemy-lunge'
                        : '',
                ].join(' ')}
              >
                {enemy.alive && (
                  <svg
                    viewBox="0 0 260 64"
                    className="pointer-events-none absolute -bottom-2 w-[88%]"
                    fill="none"
                  >
                    <ellipse cx="130" cy="34" rx="116" ry="20" stroke="#E04832" strokeWidth="2.2" strokeOpacity="0.48" />
                    <ellipse cx="130" cy="34" rx="82" ry="12" stroke="#181A1F" strokeWidth="1.2" strokeOpacity="0.3" strokeDasharray="5 5" />
                  </svg>
                )}

                {(isHoveredTarget || (isSelected && livingEnemies.length > 1 && !dragState)) && enemy.alive && (
                  <span className="pointer-events-none absolute -inset-3">
                    <span className="absolute left-0 top-0 h-5 w-5 border-l-[3.5px] border-t-[3.5px] border-[#E04832]" />
                    <span className="absolute right-0 top-0 h-5 w-5 border-r-[3.5px] border-t-[3.5px] border-[#E04832]" />
                    <span className="absolute bottom-0 left-0 h-5 w-5 border-b-[3.5px] border-l-[3.5px] border-[#E04832]" />
                    <span className="absolute bottom-0 right-0 h-5 w-5 border-b-[3.5px] border-r-[3.5px] border-[#E04832]" />
                  </span>
                )}

                <img
                  src={enemy.sprite ?? '/assets/enemies/origami_sentinel_v3.png'}
                  alt={enemyDisplayName}
                  draggable={false}
                  className={`relative z-10 w-auto object-contain drop-shadow-[0_18px_28px_rgba(24,26,31,0.22)] ${
                    isHit || isDying || isLunging ? '' : 'animate-float'
                  } ${isBoss ? 'max-h-[250px] md:max-h-[290px]' : 'max-h-[180px] md:max-h-[225px]'}`}
                  style={{ animationDelay: '0.6s' }}
                />

                {slashList
                  .filter((s) => s.targetUid === enemy.uid)
                  .map((s) => (
                    <svg
                      key={s.id}
                      viewBox="0 0 180 180"
                      className="pointer-events-none absolute inset-0 z-20 m-auto h-[170px] w-[170px]"
                    >
                      <path
                        d="M24 148 Q92 84 156 26"
                        stroke="#181A1F"
                        strokeWidth="8"
                        strokeLinecap="round"
                        fill="none"
                        className="animate-slash"
                      />
                      <path
                        d="M24 148 Q92 84 156 26"
                        stroke="#F0BE00"
                        strokeWidth="4"
                        strokeLinecap="round"
                        fill="none"
                        className="animate-slash"
                      />
                    </svg>
                  ))}

                {battle.events
                  .filter((ev) => ev.target === enemy.uid)
                  .map((ev) => (
                    <div
                      key={ev.id}
                      className="animate-pop-float pointer-events-none absolute left-1/2 top-1/3 z-30 whitespace-nowrap font-display text-2xl font-bold"
                      style={{
                        color:
                          ev.kind === 'damage'
                            ? '#E04832'
                            : ev.kind === 'spark'
                              ? '#7C3AED'
                              : ev.kind === 'block'
                                ? '#2563EB'
                                : '#B45309',
                        textShadow:
                          '0 2px 0 #FFFDF8, 0 -2px 0 #FFFDF8, 2px 0 0 #FFFDF8, -2px 0 0 #FFFDF8, 0 5px 12px rgba(24,26,31,0.3)',
                      }}
                    >
                      {tCombatPopup(ev.text)}
                    </div>
                  ))}
              </div>

              {previewHitDmg !== null && (
                <div className="pointer-events-none mt-2 border border-[#181A1F] bg-[#E04832] px-3 py-0.5 font-display text-xs font-bold text-[#FFFDF8] shadow-md">
                  {ui.battle.previewDmg(previewHitDmg)}
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Drop-zone / Cast-confirm hint banner positioned cleanly in open floor space above hand (never overlaps enemy intent!) */}
      {((dragState && draggedResolved && draggedResolved.target !== 'enemy') ||
        (selectedCardUid && selectedResolved && !dragState)) && (
        <div
          className="pointer-events-none fixed bottom-[284px] z-40 flex justify-center"
          style={{ left: `${leftReserve}px`, right: `${rightReserve}px` }}
        >
          {dragState && draggedResolved ? (
            <ArkFrame
              chamfer={{ tl: 10, tr: 10, br: 10, bl: 10 }}
              fill={dragState.isOutsideHand ? '#F0BE00' : 'rgba(255,253,248,0.92)'}
              stroke="#181A1F"
              strokeWidth={1.8}
              shadow="drop-shadow(0 8px 18px rgba(24,26,31,0.18))"
            >
              <span className="px-7 py-2 text-xs font-black tracking-[0.1em] text-[#181A1F]">
                {dragState.isOutsideHand
                  ? ui.battle.dropRelease(draggedResolved.name)
                  : ui.battle.dragUpHint(draggedResolved.name)}
              </span>
            </ArkFrame>
          ) : selectedResolved ? (
            <ArkFrame
              chamfer={{ tl: 10, tr: 10, br: 10, bl: 10 }}
              fill={selectedResolved.target === 'enemy' ? '#E04832' : '#F0BE00'}
              stroke="#181A1F"
              strokeWidth={1.8}
              shadow="drop-shadow(0 8px 18px rgba(24,26,31,0.2))"
            >
              <span
                className="px-7 py-2 text-xs font-black tracking-[0.08em]"
                style={{ color: selectedResolved.target === 'enemy' ? '#FFFFFF' : '#181A1F' }}
              >
                {selectedResolved.target === 'enemy'
                  ? ui.battle.clickEnemyHint(selectedResolved.name)
                  : ui.battle.clickArenaHint(selectedResolved.name)}
              </span>
            </ArkFrame>
          ) : null}
        </div>
      )}

      {/* ===== SYMMETRICAL BOTTOM-LEFT DOCK: DRAW PILE (Matches Right Wing Height & Geometry 1:1!) ===== */}
      <div className="absolute bottom-4 left-4 z-40 flex items-end md:bottom-5 md:left-6">
        <button
          ref={drawPileRef}
          onClick={() => setPileView('draw')}
          title={ui.battle.drawPileTooltip}
          className="group relative flex cursor-pointer items-center transition-transform duration-150 hover:-translate-y-0.5"
        >
          {/* Outer mirrored tactical yellow diagonal wing */}
          <span
            className="pointer-events-none -mr-2.5 h-[76px] w-[18px] bg-[#F0BE00] transition-colors group-hover:bg-[#E04832]"
            style={{ clipPath: 'polygon(10px 0, 100% 0, 100% 100%, 0 100%, 0 14px)' }}
          />
          <ArkFrame
            chamfer={{ tl: 12, tr: 6, br: 6, bl: 12 }}
            fill="#FFFDF8"
            stroke="#181A1F"
            strokeWidth={1.7}
            shadow="drop-shadow(0 8px 18px rgba(24,26,31,0.16))"
            className="h-[76px] w-[112px]"
          >
            <div className="flex h-full w-full flex-col items-center justify-center gap-0.5 px-2 text-[#181A1F]">
              <Layers size={18} strokeWidth={2.3} className="text-[#181A1F]" />
              <div className="flex items-baseline gap-1.5">
                <span className="text-[12px] font-black tracking-[0.06em]">{ui.battle.drawPile}</span>
                <span className="font-display text-[20px] font-bold leading-none text-[#E04832]">
                  {player.drawPile.length}
                </span>
              </div>
              <span className="font-mono-ui text-[8.5px] font-bold tracking-[0.16em] text-[#5B606B]">
                DRAW PILE
              </span>
            </div>
          </ArkFrame>
        </button>
      </div>

      {/* ===== BOTTOM-CENTER: SPACIOUS FANNED HAND ===== */}
      <div
        ref={handZoneRef}
        onClick={(e) => e.stopPropagation()}
        className="pointer-events-none absolute bottom-4 z-30 flex items-end justify-center md:bottom-5"
        style={{ left: `${leftReserve}px`, right: `${rightReserve}px` }}
      >
        <div className="pointer-events-auto flex items-end justify-center">
          {player.hand.map((inst, idx) => {
            const resolved = resolveCard(inst);
            const effCost = getCardEffectiveCost(player, resolved);
            const playable = !endingTurn && canPlayCard(battle, inst.uid);
            const selected = selectedCardUid === inst.uid;
            const isHovered = hoveredIdx === idx && !dragState && !endingTurn;
            const isDragging = dragState?.cardUid === inst.uid;
            const mid = (handCount - 1) / 2;
            const offset = idx - mid;

            let spreadX = 0;
            if (hoveredIdx !== null && hoveredIdx !== idx && !dragState) {
              spreadX = idx < hoveredIdx ? -20 : 20;
            }

            const rot = isHovered || selected ? 0 : offset * (handCount > 5 ? 2.1 : 2.8);
            const liftY = isHovered ? -36 : selected ? -26 : Math.abs(offset) * 4;
            const zIdx = isHovered ? 60 : selected ? 50 : 10 + idx;
            const hoverScale = isHovered ? 1.15 : 1;

            const drawDelay = drawAnimUids.get(inst.uid);
            const isDrawing = drawDelay !== undefined;

            const cardStyle: CSSProperties = {
              marginLeft: idx === 0 ? 0 : `${cardOverlap}px`,
              transform: `translate(${spreadX}px, ${liftY}px) rotate(${rot}deg) scale(${hoverScale})`,
              zIndex: zIdx,
              opacity: isDragging ? 0.22 : 1,
            };

            return (
              <div
                key={inst.uid}
                style={cardStyle}
                onMouseEnter={() => setHoveredIdx(idx)}
                onMouseLeave={() => setHoveredIdx((prev) => (prev === idx ? null : prev))}
                className="shrink-0 transition-all duration-200 ease-out"
              >
                <div
                  className={isDrawing ? 'animate-draw-in' : ''}
                  style={isDrawing ? { animationDelay: `${drawDelay}ms` } : undefined}
                >
                  <CardView
                    instance={inst}
                    effectiveCost={effCost}
                    scale={baseScale}
                    playable={playable}
                    thinkReady={playable && isCardThinkReady(player, resolved)}
                    disabled={!playable}
                    selected={selected}
                    onPointerDown={(e) => handleCardPointerDown(e, inst.uid)}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* ===== SYMMETRICAL BOTTOM-RIGHT DOCK: DISCARD + ARCHIVE + END TURN (Unified 76px Baseline!) ===== */}
      <div className="absolute bottom-4 right-4 z-40 flex items-end gap-2 md:bottom-5 md:right-6">
        <button
          ref={discardPileRef}
          onClick={() => setPileView('discard')}
          title={ui.battle.discardPileTooltip}
          className="cursor-pointer transition-transform duration-150 hover:-translate-y-0.5"
        >
          <ArkFrame
            chamfer={{ tl: 8, tr: 6, br: 6, bl: 8 }}
            fill="#FFFDF8"
            stroke="#181A1F"
            strokeWidth={1.6}
            shadow="drop-shadow(0 8px 16px rgba(24,26,31,0.14))"
            className="h-[76px] w-[78px]"
          >
            <div className="flex h-full w-full flex-col items-center justify-center gap-0.5 text-[#181A1F]">
              <RotateCcw size={16} strokeWidth={2.3} />
              <span className="text-[11px] font-black tracking-[0.04em]">{ui.battle.discardPile}</span>
              <span className="font-display text-[18px] font-bold leading-none text-[#E04832]">
                {player.discardPile.length}
              </span>
            </div>
          </ArkFrame>
        </button>

        <button
          onClick={() => setPileView('exhaust')}
          title={ui.battle.archivePileTooltip}
          className="cursor-pointer transition-transform duration-150 hover:-translate-y-0.5"
        >
          <ArkFrame
            chamfer={{ tl: 6, tr: 6, br: 6, bl: 6 }}
            fill={player.exhaustPile.length > 0 ? '#FFF7F5' : '#FAF6EC'}
            stroke={player.exhaustPile.length > 0 ? '#E04832' : 'rgba(24,26,31,0.42)'}
            strokeWidth={1.6}
            shadow="drop-shadow(0 8px 16px rgba(24,26,31,0.12))"
            className="h-[76px] w-[72px]"
          >
            <div className="flex h-full w-full flex-col items-center justify-center gap-0.5 text-[#181A1F]">
              <Archive
                size={16}
                strokeWidth={2.2}
                className={player.exhaustPile.length > 0 ? 'text-[#E04832]' : 'text-[#5B606B]'}
              />
              <span className="text-[11px] font-black tracking-[0.04em]">{ui.battle.archivePile}</span>
              <span
                className="font-display text-[18px] font-bold leading-none"
                style={{ color: player.exhaustPile.length > 0 ? '#E04832' : '#5B606B' }}
              >
                {player.exhaustPile.length}
              </span>
            </div>
          </ArkFrame>
        </button>

        <button
          onClick={handleEndTurnClick}
          disabled={endingTurn}
          className="group relative flex cursor-pointer items-center transition-transform duration-150 hover:-translate-y-1 active:translate-y-0 disabled:cursor-wait disabled:opacity-65"
        >
          <ArkFrame
            chamfer={{ tl: 8, tr: 12, br: 12, bl: 6 }}
            fill="#181A1F"
            stroke="#181A1F"
            strokeWidth={1.8}
            shadow="drop-shadow(0 10px 22px rgba(24,26,31,0.28))"
            className="h-[76px] w-[144px] md:w-[154px]"
          >
            <div className="flex h-full w-full flex-col items-center justify-center px-3">
              <ChevronsRight
                size={18}
                strokeWidth={2.6}
                className="text-[#F0BE00] transition-transform group-hover:translate-x-0.5"
              />
              <span className="text-[16px] font-black leading-tight tracking-[0.06em] text-[#F0BE00]">
                {endingTurn ? ui.battle.resolvingTurn : ui.battle.endTurn}
              </span>
              <span className="font-mono-ui mt-0.5 text-[8.5px] font-bold tracking-[0.18em] text-[#FFFFFF]/80">
                END TURN
              </span>
            </div>
          </ArkFrame>
          {/* Mirrored outer tactical yellow diagonal wing matching left Draw Pile! */}
          <span
            className="pointer-events-none -ml-2.5 h-[76px] w-[18px] bg-[#F0BE00] transition-colors group-hover:bg-[#E04832]"
            style={{ clipPath: 'polygon(0 0, calc(100% - 10px) 0, 100% 14px, 100% 100%, 0 100%)' }}
          />
        </button>
      </div>

      {/* ④ Flying Cards Overlay */}
      {flyingCards.map((fc) => (
        <div
          key={fc.id}
          className={`pointer-events-none fixed z-50 ${
            fc.exhaust ? 'animate-exhaust-vanish' : 'animate-fly-discard'
          }`}
          style={
            {
              left: fc.startX,
              top: fc.startY,
              animationDelay: `${fc.delayMs}ms`,
              '--dx': `${fc.dx}px`,
              '--dy': `${fc.dy}px`,
            } as CSSProperties
          }
        >
          <CardView instance={fc.instance} scale={0.56} playable />
        </div>
      ))}

      {/* ③ Dragged Card / Bezier Targeting Arrow (Drag OR Click-to-Aim!) */}
      {(dragState && draggedCard && draggedResolved) || isClickTargeting ? (
        <>
          {dragState?.isTargeting || isClickTargeting ? (
            <>
              {dragState && draggedCard && (
                <div
                  className="pointer-events-none fixed z-40"
                  style={{
                    left: arrowStartX,
                    top: arrowStartY + 46,
                    transform: 'translate(-50%, -50%)',
                  }}
                >
                  <CardView instance={draggedCard} scale={0.68} playable selected />
                </div>
              )}
              <svg className="pointer-events-none fixed inset-0 z-50 h-full w-full">
                <defs>
                  <marker
                    id="targetArrowHead"
                    markerWidth="12"
                    markerHeight="12"
                    refX="8"
                    refY="6"
                    orient="auto"
                  >
                    <path d="M0,1 L10,6 L0,11 Z" fill={hoveredEnemyUid ? '#E04832' : '#181A1F'} />
                  </marker>
                </defs>
                <path
                  d={`M ${arrowStartX} ${arrowStartY} Q ${arrowCtrlX} ${arrowCtrlY} ${arrowEndX} ${arrowEndY}`}
                  stroke={hoveredEnemyUid ? '#E04832' : '#181A1F'}
                  strokeWidth="4.5"
                  strokeDasharray="10 6"
                  fill="none"
                  strokeLinecap="round"
                  markerEnd="url(#targetArrowHead)"
                  className="animate-dash-march"
                />
              </svg>
            </>
          ) : dragState && draggedCard ? (
            <div
              className="pointer-events-none fixed z-50"
              style={{
                left: dragState.x,
                top: dragState.y,
                transform: `translate(-50%, -62%) rotate(${Math.max(-14, Math.min(14, dragState.vx * 0.45))}deg)`,
              }}
            >
              <CardView instance={draggedCard} scale={0.7} playable selected />
            </div>
          ) : null}
        </>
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
        <div className="fixed inset-0 z-[65]">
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

      {showRelics && (
        <RelicsModal relicIds={player.relics} onClose={() => setShowRelics(false)} />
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
