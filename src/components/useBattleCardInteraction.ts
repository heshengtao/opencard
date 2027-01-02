import { useCallback, useEffect, useRef, useState } from 'react';
import type {
  MouseEvent as ReactMouseEvent,
  PointerEvent as ReactPointerEvent,
} from 'react';
import { canPlayCard } from '../engine/battle';
import { resolveCard } from '../engine/data/cards';
import type { BattleState, CardInstance, EnemyState } from '../engine/types';
import {
  getTouchAimPoint,
  pickMagneticEnemy,
  resolveCardRelease,
} from '../ui/mobileLayout';

export const DRAG_SLOP_PX = 8;
const HOLD_TO_INSPECT_MS = 250;

export interface OriginRect {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface ActiveBattleGesture {
  phase: 'pressing' | 'dragging' | 'aiming';
  cardUid: string;
  pointerId: number;
  pointerType: string;
  startX: number;
  startY: number;
  x: number;
  y: number;
  vx: number;
  origin: OriginRect;
  aimX: number;
  aimY: number;
  inCastZone: boolean;
  targetEnemyUid: string | null;
  targetAllySlot: number | null;
  targetAssistantSlot: number | null;
  playable: boolean;
  inspectOpen: boolean;
  wasAimingSame: boolean;
}

interface InteractionOptions {
  battle: BattleState;
  endingTurn: boolean;
  enabled: boolean;
  selectedEnemyUid: string | null;
  onSelectEnemy?: (enemyUid: string) => void;
  onBeforePlay?: (instance: CardInstance, originX: number, originY: number) => void;
  onPlayCard: (
    cardUid: string,
    targetEnemyUid?: string,
    targetAllySlot?: number,
    targetAssistantSlot?: number
  ) => void;
  /** Returns true only for a living, connected teammate (never the local player). */
  isAllyTargetable?: (slot: number) => boolean;
  /** Returns true only for an existing assistant companion slot. */
  isAssistantTargetable?: (slot: number) => boolean;
  getHandBandRect: () => DOMRect | null;
  getHandVisualTop?: () => number | null;
}

function escapeCss(value: string) {
  return typeof CSS !== 'undefined' && typeof CSS.escape === 'function' ? CSS.escape(value) : value;
}

export function useBattleCardInteraction(options: InteractionOptions) {
  const optsRef = useRef(options);
  optsRef.current = options;

  const [gesture, setGesture] = useState<ActiveBattleGesture | null>(null);
  const gestureRef = useRef<ActiveBattleGesture | null>(null);
  const pointerDownActiveRef = useRef(false);
  const holdTimerRef = useRef<number | null>(null);
  const rafRef = useRef<number | null>(null);
  const suppressClickRef = useRef(false);
  const suppressTimerRef = useRef<number | null>(null);
  const mountedRef = useRef(true);

  const clearTimers = useCallback(() => {
    if (holdTimerRef.current !== null) {
      window.clearTimeout(holdTimerRef.current);
      holdTimerRef.current = null;
    }
    if (rafRef.current !== null) {
      window.cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
  }, []);

  const commitImmediate = useCallback((next: ActiveBattleGesture | null) => {
    if (!mountedRef.current) return;
    gestureRef.current = next;
    if (rafRef.current !== null) {
      window.cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    setGesture(next ? { ...next } : null);
  }, []);

  const scheduleRender = useCallback(() => {
    if (rafRef.current !== null) return;
    rafRef.current = window.requestAnimationFrame(() => {
      rafRef.current = null;
      if (!mountedRef.current) return;
      const cur = gestureRef.current;
      setGesture(cur ? { ...cur } : null);
    });
  }, []);

  const suppressNextClick = useCallback(() => {
    suppressClickRef.current = true;
    if (suppressTimerRef.current !== null) window.clearTimeout(suppressTimerRef.current);
    suppressTimerRef.current = window.setTimeout(() => {
      suppressClickRef.current = false;
      suppressTimerRef.current = null;
    }, 0);
  }, []);

  const clearInteraction = useCallback(() => {
    pointerDownActiveRef.current = false;
    clearTimers();
    commitImmediate(null);
  }, [clearTimers, commitImmediate]);

  const computePreview = useCallback(
    (
      cardUid: string,
      x: number,
      y: number,
      pointerType: string
    ): {
      aimX: number;
      aimY: number;
      inCastZone: boolean;
      targetEnemyUid: string | null;
      targetAllySlot: number | null;
      targetAssistantSlot: number | null;
    } => {
      const opts = optsRef.current;
      const inst = opts.battle.players[0]?.hand.find((c) => c.uid === cardUid);
      const resolved = inst ? resolveCard(inst) : null;
      // P1-P4 status bars and assistant sprites are intentional tap targets. Keep the touch hit-test
      // under the finger instead of applying the arena's +52px fingertip lift.
      const aim =
        resolved?.target === 'ally' || resolved?.target === 'assistant'
          ? { x, y }
          : getTouchAimPoint(x, y, pointerType);
      const handRect = opts.getHandBandRect();
      const handTop = opts.getHandVisualTop?.() ?? handRect?.top ?? window.innerHeight * 0.62;
      const topbarBottom =
        document.querySelector('[data-battle-topbar]')?.getBoundingClientRect().bottom ?? 0;
      const statusBottom =
        document.querySelector('[data-battle-status-strip]')?.getBoundingClientRect().bottom ?? 0;
      const upperGuard = Math.max(topbarBottom, statusBottom) + 2;
      // Non-target cast zone uses the visual top of the hand fan (no invisible container dead zone)
      // and checks lifted card height so releasing just above the cards casts immediately.
      const castY = pointerType === 'touch' ? y - 28 : y - 16;
      const inCastZone =
        x >= 0 &&
        x <= window.innerWidth &&
        y > upperGuard &&
        castY < handTop;

      let targetEnemyUid: string | null = null;
      if (resolved?.target === 'enemy' && (aim.y < handTop + 24 || inCastZone)) {
        const living = opts.battle.enemies.filter((e) => e.alive);
        const magnetRadius = pointerType === 'touch' ? 84 : 64;
        const hitEl = document
          .elementFromPoint(aim.x, aim.y)
          ?.closest('[data-enemy-uid]');
        const directUid = hitEl?.getAttribute('data-enemy-uid');
        if (directUid && living.some((e) => e.uid === directUid)) {
          targetEnemyUid = directUid;
        } else {
          const rects: Array<{
            uid: string;
            left: number;
            top: number;
            right: number;
            bottom: number;
            alive: boolean;
          }> = [];
          for (const e of living) {
            const el = document.querySelector(`[data-enemy-uid="${escapeCss(e.uid)}"]`);
            if (!el) continue;
            const r = el.getBoundingClientRect();
            rects.push({ uid: e.uid, left: r.left, top: r.top, right: r.right, bottom: r.bottom, alive: true });
          }
          targetEnemyUid = pickMagneticEnemy(aim, rects, magnetRadius);
        }
        if (!targetEnemyUid && living.length === 1 && inCastZone) {
          targetEnemyUid = living[0].uid;
        }
      }

      let targetAllySlot: number | null = null;
      if (resolved?.target === 'ally') {
        const hitEl = document
          .elementFromPoint(aim.x, aim.y)
          ?.closest('[data-ally-slot]');
        const rawSlot = hitEl?.getAttribute('data-ally-slot');
        if (rawSlot !== null && rawSlot !== undefined) {
          const parsed = Number(rawSlot);
          if (Number.isInteger(parsed) && opts.isAllyTargetable?.(parsed)) {
            targetAllySlot = parsed;
          }
        }
      }

      let targetAssistantSlot: number | null = null;
      if (resolved?.target === 'assistant' || resolved?.canFeedAssistant) {
        const hitAsst = document
          .elementFromPoint(x, y)
          ?.closest('[data-assistant-slot]');
        const rawSlot = hitAsst?.getAttribute('data-assistant-slot');
        if (rawSlot !== null && rawSlot !== undefined) {
          const parsed = Number(rawSlot);
          if (Number.isInteger(parsed) && opts.isAssistantTargetable?.(parsed)) {
            targetAssistantSlot = parsed;
            // Feeding an assistant supersedes enemy targeting for dual-mode Elixirs.
            targetEnemyUid = null;
          }
        }
      }

      return {
        aimX: aim.x,
        aimY: aim.y,
        inCastZone,
        targetEnemyUid,
        targetAllySlot,
        targetAssistantSlot,
      };
    },
    []
  );

  const performPlay = useCallback(
    (
      cardUid: string,
      targetEnemyUid: string | undefined,
      targetAllySlot: number | undefined,
      origin?: { x: number; y: number },
      targetAssistantSlot?: number
    ): boolean => {
      const opts = optsRef.current;
      const player = opts.battle.players[0];
      const inst = player?.hand.find((c) => c.uid === cardUid);
      if (!player || !inst || opts.endingTurn || opts.battle.status !== 'ongoing') return false;
      if (!canPlayCard(opts.battle, cardUid)) return false;
      const resolved = resolveCard(inst);
      const feeding =
        Boolean(resolved.canFeedAssistant) &&
        targetAssistantSlot !== undefined &&
        Boolean(opts.isAssistantTargetable?.(targetAssistantSlot));
      let verifiedTarget: string | undefined = undefined;
      if (resolved.target === 'assistant') {
        if (targetAssistantSlot === undefined || !opts.isAssistantTargetable?.(targetAssistantSlot)) {
          return false;
        }
      } else if (!feeding && resolved.target === 'enemy') {
        const livingTarget = opts.battle.enemies.find(
          (e) => e.alive && e.uid === targetEnemyUid
        );
        // Hard guard against engine's fallback to livingEnemies[0].
        if (!livingTarget) return false;
        verifiedTarget = livingTarget.uid;
      } else if (resolved.target === 'ally') {
        // Hard guard against silently picking the first teammate when no P target was chosen.
        if (targetAllySlot === undefined || !opts.isAllyTargetable?.(targetAllySlot)) return false;
      }

      const originX = origin?.x ?? opts.getHandBandRect()?.left ?? window.innerWidth * 0.5;
      const originY = origin?.y ?? window.innerHeight * 0.6;
      opts.onBeforePlay?.(inst, originX, originY);
      opts.onPlayCard(
        cardUid,
        verifiedTarget,
        resolved.target === 'ally' ? targetAllySlot : undefined,
        resolved.target === 'assistant' || feeding ? targetAssistantSlot : undefined
      );
      return true;
    },
    []
  );

  const handleCardPointerDown = useCallback(
    (e: ReactPointerEvent<HTMLDivElement>, cardUid: string) => {
      const opts = optsRef.current;
      if (!opts.enabled || opts.endingTurn || opts.battle.status !== 'ongoing') return;
      if (e.pointerType !== 'touch' && e.button !== 0) return;

      // A physically held finger owns the gesture; other fingers cannot hijack it.
      if (pointerDownActiveRef.current) {
        e.stopPropagation();
        return;
      }

      const existing = gestureRef.current;
      const wasAimingSame =
        Boolean(existing && existing.phase === 'aiming' && existing.cardUid === cardUid) &&
        existing?.cardUid === cardUid;

      e.preventDefault();
      e.stopPropagation();
      clearTimers();

      const domEl = (e.currentTarget as HTMLElement).closest('[data-hand-card]') ?? e.currentTarget;
      const r = domEl.getBoundingClientRect();
      const playable = canPlayCard(opts.battle, cardUid) && !opts.endingTurn;
      const startX = e.clientX;
      const startY = e.clientY;
      const initialPreview = computePreview(cardUid, startX, startY, e.pointerType);

      pointerDownActiveRef.current = true;
      const next: ActiveBattleGesture = {
        phase: 'pressing',
        cardUid,
        pointerId: e.pointerId,
        pointerType: e.pointerType,
        startX,
        startY,
        x: startX,
        y: startY,
        vx: 0,
        origin: { x: r.left, y: r.top, width: r.width, height: r.height },
        aimX: initialPreview.aimX,
        aimY: initialPreview.aimY,
        inCastZone: false,
        targetEnemyUid: null,
        targetAllySlot: null,
        targetAssistantSlot: null,
        playable,
        inspectOpen: !playable,
        wasAimingSame,
      };
      commitImmediate(next);

      try {
        e.currentTarget.setPointerCapture(e.pointerId);
      } catch {
        // Synthetic test pointers and some WebViews do not support explicit capture.
      }

      if (playable) {
        holdTimerRef.current = window.setTimeout(() => {
          holdTimerRef.current = null;
          const g = gestureRef.current;
          if (!g || g.pointerId !== e.pointerId || g.phase !== 'pressing') return;
          const holdSlop = g.pointerType === 'touch' ? 14 : DRAG_SLOP_PX;
          if (Math.hypot(g.x - g.startX, g.y - g.startY) >= holdSlop) return;
          commitImmediate({ ...g, inspectOpen: true });
        }, HOLD_TO_INSPECT_MS);
      }
    },
    [clearTimers, commitImmediate, computePreview]
  );

  // One stable set of global listeners for the component lifetime; never rebind per frame.
  useEffect(() => {
    mountedRef.current = true;

    const onMove = (e: PointerEvent) => {
      const g = gestureRef.current;
      if (!g) return;
      if (g.phase === 'aiming') {
        if (e.pointerType === 'touch') return;
        const preview = computePreview(g.cardUid, e.clientX, e.clientY, e.pointerType);
        gestureRef.current = { ...g, x: e.clientX, y: e.clientY, ...preview };
        scheduleRender();
        return;
      }
      if (e.pointerId !== g.pointerId) return;
      if (e.cancelable) e.preventDefault();

      const dist = Math.hypot(e.clientX - g.startX, e.clientY - g.startY);
      const upwardPull = g.startY - e.clientY;
      const slop =
        g.pointerType === 'touch'
          ? g.inspectOpen
            ? 18
            : 12
          : DRAG_SLOP_PX;
      const crossedDrag = dist >= slop || (g.pointerType === 'touch' && upwardPull >= 14);
      const nextPhase: 'pressing' | 'dragging' =
        g.phase === 'dragging' || crossedDrag ? 'dragging' : 'pressing';
      if (nextPhase === 'dragging' && holdTimerRef.current !== null) {
        window.clearTimeout(holdTimerRef.current);
        holdTimerRef.current = null;
      }
      const preview = computePreview(g.cardUid, e.clientX, e.clientY, g.pointerType);
      gestureRef.current = {
        ...g,
        phase: nextPhase,
        x: e.clientX,
        y: e.clientY,
        vx: e.clientX - g.x,
        ...preview,
        inspectOpen: nextPhase === 'dragging' ? false : g.inspectOpen,
      };
      scheduleRender();
    };

    const onUp = (e: PointerEvent) => {
      const g = gestureRef.current;
      if (!g || (g.phase !== 'pressing' && g.phase !== 'dragging')) return;
      if (e.pointerId !== g.pointerId) return;
      if (e.cancelable) e.preventDefault();

      pointerDownActiveRef.current = false;
      clearTimers();
      const dist = Math.hypot(e.clientX - g.startX, e.clientY - g.startY);
      const originCenter = {
        x: g.origin.x + g.origin.width / 2,
        y: g.origin.y + g.origin.height * 0.4,
      };

      const upwardPull = g.startY - e.clientY;
      const slop =
        g.pointerType === 'touch'
          ? g.inspectOpen
            ? 18
            : 12
          : DRAG_SLOP_PX;
      const crossedDrag = dist >= slop || (g.pointerType === 'touch' && upwardPull >= 14);
      if (!crossedDrag && g.phase !== 'dragging') {
        if (g.inspectOpen || !g.playable || g.wasAimingSame) {
          clearInteraction();
          suppressNextClick();
          return;
        }

        const opts = optsRef.current;
        const living = opts.battle.enemies.filter((en) => en.alive);
        const defaultTarget =
          living.find((en) => en.uid === opts.selectedEnemyUid) ?? living[0] ?? null;
        const inst = opts.battle.players[0]?.hand.find((c) => c.uid === g.cardUid);
        const resolved = inst ? resolveCard(inst) : null;
        let aimX = g.x;
        let aimY = g.y;
        let preview = computePreview(g.cardUid, aimX, aimY, g.pointerType);

        if (resolved?.target === 'enemy' && defaultTarget) {
          const el = document.querySelector(`[data-enemy-uid="${escapeCss(defaultTarget.uid)}"]`);
          if (el) {
            const img = el.querySelector('img') ?? el;
            const er = img.getBoundingClientRect();
            aimX = er.left + er.width / 2;
            aimY = er.top + er.height * 0.5 + (g.pointerType === 'touch' ? 52 : 0);
            preview = computePreview(g.cardUid, aimX, aimY, g.pointerType);
          }
        }
        if (resolved?.target === 'ally') {
          const el = document.querySelector('[data-ally-slot]');
          if (el) {
            const er = el.getBoundingClientRect();
            aimX = er.left + er.width / 2;
            aimY = er.top + er.height * 0.5;
            preview = computePreview(g.cardUid, aimX, aimY, g.pointerType);
          }
        }

        if (resolved?.target === 'assistant') {
          const el = document.querySelector('[data-assistant-slot]');
          if (el) {
            const er = el.getBoundingClientRect();
            aimX = er.left + er.width / 2;
            aimY = er.top + er.height * 0.5;
            preview = computePreview(g.cardUid, aimX, aimY, g.pointerType);
          }
        }

        commitImmediate({
          ...g,
          phase: 'aiming',
          x: aimX,
          y: aimY,
          aimX: preview.aimX,
          aimY: preview.aimY,
          inCastZone: preview.inCastZone,
          targetEnemyUid: preview.targetEnemyUid,
          targetAllySlot: preview.targetAllySlot,
          targetAssistantSlot: preview.targetAssistantSlot,
          inspectOpen: false,
        });
        suppressNextClick();
        return;
      }

      const opts = optsRef.current;
      const inst = opts.battle.players[0]?.hand.find((c) => c.uid === g.cardUid);
      const resolved = inst ? resolveCard(inst) : null;
      const preview = computePreview(g.cardUid, e.clientX, e.clientY, g.pointerType);
      const decision = resolved
        ? resolveCardRelease({
            target: resolved.target,
            playable: g.playable && canPlayCard(opts.battle, g.cardUid),
            inCastZone: preview.inCastZone,
            targetEnemyUid: resolved.target === 'enemy' ? preview.targetEnemyUid : null,
            targetAllySlot: resolved.target === 'ally' ? preview.targetAllySlot : null,
            targetAssistantSlot:
              resolved.target === 'assistant' || resolved.canFeedAssistant
                ? preview.targetAssistantSlot
                : null,
            canFeedAssistant: Boolean(resolved.canFeedAssistant),
          })
        : { play: false };

      clearInteraction();
      suppressNextClick();
      if (decision.play) {
        performPlay(
          g.cardUid,
          decision.targetEnemyUid,
          decision.targetAllySlot,
          originCenter,
          decision.targetAssistantSlot
        );
      }
    };

    const onCancel = (e: PointerEvent) => {
      const g = gestureRef.current;
      if (!g || e.pointerId !== g.pointerId) return;
      if (g.phase !== 'pressing' && g.phase !== 'dragging') return;
      clearInteraction();
      suppressNextClick();
    };

    const onContextMenu = (e: MouseEvent) => {
      if (gestureRef.current?.pointerType === 'touch') {
        e.preventDefault();
      }
    };

    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') clearInteraction();
    };

    const onBlur = () => {
      if (gestureRef.current) clearInteraction();
    };
    const onViewportChange = () => {
      if (gestureRef.current) clearInteraction();
    };

    window.addEventListener('pointermove', onMove, { passive: false });
    window.addEventListener('pointerup', onUp, { passive: false });
    window.addEventListener('pointercancel', onCancel, { passive: false });
    window.addEventListener('contextmenu', onContextMenu, { passive: false });
    window.addEventListener('keydown', onKey);
    window.addEventListener('blur', onBlur);
    window.addEventListener('resize', onViewportChange);
    window.addEventListener('orientationchange', onViewportChange);

    return () => {
      mountedRef.current = false;
      clearTimers();
      if (suppressTimerRef.current !== null) window.clearTimeout(suppressTimerRef.current);
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onCancel);
      window.removeEventListener('contextmenu', onContextMenu);
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('blur', onBlur);
      window.removeEventListener('resize', onViewportChange);
      window.removeEventListener('orientationchange', onViewportChange);
    };
  }, [clearInteraction, clearTimers, commitImmediate, computePreview, performPlay, scheduleRender, suppressNextClick]);

  // Cancel safely if a card disappears from hand or modal/end-turn disables input.
  useEffect(() => {
    const g = gestureRef.current;
    if (!g) return;
    if (!options.enabled || !options.battle.players[0]?.hand.some((c) => c.uid === g.cardUid)) {
      clearInteraction();
    }
  }, [options.enabled, options.battle.players, clearInteraction]);

  const confirmAim = useCallback(() => {
    const g = gestureRef.current;
    if (!g || g.phase !== 'aiming') return;
    const inst = optsRef.current.battle.players[0]?.hand.find((c) => c.uid === g.cardUid);
    if (!inst) {
      clearInteraction();
      return;
    }
    const resolved = resolveCard(inst);
    const target = resolved.target === 'enemy' ? g.targetEnemyUid ?? undefined : undefined;
    clearInteraction();
    performPlay(
      g.cardUid,
      target,
      g.targetAllySlot ?? undefined,
      {
        x: g.origin.x + g.origin.width / 2,
        y: g.origin.y + 20,
      },
      g.targetAssistantSlot ?? undefined
    );
  }, [clearInteraction, performPlay]);

  const handleEnemyClick = useCallback(
    (enemy: EnemyState) => {
      if (suppressClickRef.current || pointerDownActiveRef.current) return;
      const g = gestureRef.current;
      if (g && (g.phase === 'pressing' || g.phase === 'dragging')) return;
      if (!enemy.alive) return;
      optsRef.current.onSelectEnemy?.(enemy.uid);
      if (!g || g.phase !== 'aiming') return;

      const opts = optsRef.current;
      const inst = opts.battle.players[0]?.hand.find((c) => c.uid === g.cardUid);
      if (!inst) {
        clearInteraction();
        return;
      }
      const resolved = resolveCard(inst);
      if (resolved.target === 'self' || resolved.target === 'ally' || resolved.target === 'assistant') return;
      const target = resolved.target === 'enemy' ? enemy.uid : undefined;
      const origin = { x: g.origin.x + g.origin.width / 2, y: g.origin.y + 20 };
      clearInteraction();
      performPlay(g.cardUid, target, undefined, origin);
    },
    [clearInteraction, performPlay]
  );

  const handleArenaClick = useCallback(
    (e: ReactMouseEvent<HTMLElement>) => {
      if (suppressClickRef.current || pointerDownActiveRef.current) return;
      // Reject clicks bubbled from React portals (their DOM target is outside .battle-root).
      if (!(e.target instanceof Node) || !e.currentTarget.contains(e.target)) return;
      const g = gestureRef.current;
      if (!g || g.phase !== 'aiming') return;
      const target = e.target as HTMLElement | null;
      if (target?.closest('button, [data-hand-card], [data-enemy-uid], [data-assistant-slot], [data-battle-hud], a')) {
        return;
      }
      const inst = optsRef.current.battle.players[0]?.hand.find((c) => c.uid === g.cardUid);
      if (!inst) {
        clearInteraction();
        return;
      }
      const resolved = resolveCard(inst);
      if (resolved.target === 'enemy' || resolved.target === 'ally' || resolved.target === 'assistant') {
        clearInteraction();
        return;
      }
      const origin = { x: g.origin.x + g.origin.width / 2, y: g.origin.y + 20 };
      clearInteraction();
      performPlay(g.cardUid, undefined, undefined, origin);
    },
    [clearInteraction, performPlay]
  );

  const handleAllyClick = useCallback(
    (slot: number) => {
      if (suppressClickRef.current || pointerDownActiveRef.current) return;
      const g = gestureRef.current;
      if (!g || g.phase !== 'aiming') return;
      const opts = optsRef.current;
      if (!opts.isAllyTargetable?.(slot)) return;
      const inst = opts.battle.players[0]?.hand.find((c) => c.uid === g.cardUid);
      if (!inst) {
        clearInteraction();
        return;
      }
      const resolved = resolveCard(inst);
      if (resolved.target !== 'ally') return;
      const origin = { x: g.origin.x + g.origin.width / 2, y: g.origin.y + 20 };
      clearInteraction();
      performPlay(g.cardUid, undefined, slot, origin);
    },
    [clearInteraction, performPlay]
  );

  const handleAssistantClick = useCallback(
    (slot: number) => {
      if (suppressClickRef.current || pointerDownActiveRef.current) return;
      const g = gestureRef.current;
      if (!g || g.phase !== 'aiming') return;
      const opts = optsRef.current;
      if (!opts.isAssistantTargetable?.(slot)) return;
      const inst = opts.battle.players[0]?.hand.find((c) => c.uid === g.cardUid);
      if (!inst) {
        clearInteraction();
        return;
      }
      const resolved = resolveCard(inst);
      if (resolved.target !== 'assistant' && !resolved.canFeedAssistant) return;
      const origin = { x: g.origin.x + g.origin.width / 2, y: g.origin.y + 20 };
      clearInteraction();
      performPlay(g.cardUid, undefined, undefined, origin, slot);
    },
    [clearInteraction, performPlay]
  );

  const phase = gesture ? gesture.phase : 'idle';
  const shouldBlockClick = useCallback(() => {
    const g = gestureRef.current;
    return suppressClickRef.current || Boolean(g && (g.phase === 'pressing' || g.phase === 'dragging'));
  }, []);

  return {
    shouldBlockClick,
    gesture,
    phase,
    activeGesture: gesture && (phase === 'dragging' || phase === 'aiming') ? gesture : null,
    clearInteraction,
    handleCardPointerDown,
    handleEnemyClick,
    handleAllyClick,
    handleAssistantClick,
    handleArenaClick,
    confirmAim,
  };
}
