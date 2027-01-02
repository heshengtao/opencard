import { useEffect, useMemo, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import {
  applyShopAffixToCard,
  buyShopCard,
  buyShopGiftCard,
  buyShopRelic,
  campDraftCard,
  campPruneCard,
  campRest,
  campUpgradeCard,
  chooseCheckpointOption,
  chooseEventOption,
  claimRewardRelic,
  openTreasureChest,
  pickBossRewardRelic,
  pickRewardCard,
  purgeShopCard,
  rerollRewardCards,
  resolvePendingRelicDeckPicker,
  skipRewardCards,
} from '../engine/run';
import type { BattleState, CharacterId, RunState } from '../engine/types';
import { useI18n } from '../i18n';
import { CoopRoomConnection } from '../services/coopClient';
import type { IdentityState } from '../services/identity';
import { buildCoopProfile, type AuthUser } from '../services/leaderboardApi';
import {
  COOP_SLOT_COLORS,
  type CoopClientAction,
  type CoopPlayerProfile,
  type CoopQuickPingId,
  type CoopRoomState,
} from '../shared/coopTypes';
import { BattleScreen } from './BattleScreen';
import { SettingsButton } from './SettingsButton';
import { CampScreen } from './CampScreen';
import { CardSelectView } from './CardSelectView';
import { CharacterSelectScreen } from './CharacterSelectScreen';
import { CheckpointScreen } from './CheckpointScreen';
import { DeckModal } from './DeckModal';
import { EventScreen } from './EventScreen';
import { MapScreen, type MapNodeVoteChip } from './MapScreen';
import { RewardModal } from './RewardModal';
import { ResourceFxOverlay, RunChangeToastOverlay } from './RunChangeToastOverlay';
import { RunEndScreen } from './RunEndScreen';
import { ShopScreen } from './ShopScreen';
import { TreasureScreen } from './TreasureScreen';
import { useRunChangeEffects } from './useRunChangeEffects';

/**
 * Re-orients the authoritative multi-player BattleState so `mySlot` sits at `players[0]`
 * (and events targeting `myPlayer.id` map to `'player'`) for the real single-player BattleScreen.
 */
function orientBattleForSlot(battle: BattleState, mySlot: number): BattleState {
  const me = battle.players[mySlot];
  if (!me) return battle;
  const reordered = [me, ...battle.players.filter((_, idx) => idx !== mySlot)];
  const events = battle.events.map((ev) =>
    ev.target === me.id ? { ...ev, target: 'player' } : ev
  );
  const relicTriggers = (battle.relicTriggers ?? []).filter(
    (tr) => !tr.playerId || tr.playerId === me.id
  );
  return { ...battle, players: reordered, events, relicTriggers };
}

export function CoopSessionView({
  roomCode,
  identity,
  authUser,
  onExit,
}: {
  roomCode: string;
  identity: IdentityState;
  authUser: AuthUser | null;
  onExit: () => void;
}) {
  const { ui } = useI18n();
  const [room, setRoom] = useState<CoopRoomState | null>(null);
  const [connStatus, setConnStatus] = useState<'connecting' | 'connected' | 'error' | 'closed'>(
    'connecting'
  );
  const [connError, setConnError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [showDeck, setShowDeck] = useState(false);
  const connRef = useRef<CoopRoomConnection | null>(null);

  const profile: CoopPlayerProfile = useMemo(
    () => buildCoopProfile(authUser, identity),
    [authUser, identity.guestToken, identity.activeCodename]
  );

  const myRunForFx = room?.playerRuns[profile.playerId] ?? null;
  const { toastBatch, dismissToastBatch, resourceFxList, removeResourceFx } =
    useRunChangeEffects(myRunForFx);

  useEffect(() => {
    const conn = new CoopRoomConnection(roomCode, profile, {
      onState: (next) => setRoom(next),
      onStatus: (st, msg) => {
        setConnStatus(st);
        if (msg) setConnError(msg);
      },
    });
    connRef.current = conn;
    conn.connect();
    return () => {
      conn.dispose();
      connRef.current = null;
    };
  }, [roomCode, profile.playerId, profile.displayName, profile.authType, profile.avatarUrl]);

  const withRunFx = (node: ReactNode) => (
    <>
      {node}
      {toastBatch && (
        <RunChangeToastOverlay batch={toastBatch} onDone={dismissToastBatch} />
      )}
      <ResourceFxOverlay events={resourceFxList} onDone={removeResourceFx} />
    </>
  );

  const send = (action: CoopClientAction) => {
    connRef.current?.sendAction(action);
  };

  const handleCopyInvite = () => {
    // Copy ONLY the bare room code (e.g. EV4092), not a full http:// URL.
    navigator.clipboard?.writeText(roomCode).catch(() => {});
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1800);
  };

  if (!room) {
    return (
      <div className="ark-surface relative flex h-full w-full flex-1 flex-col items-center justify-center gap-4 bg-[#F5EFE0] p-6 text-[#181A1F]">
        <SettingsButton className="absolute right-3 top-3 h-8 w-8" iconSize={16} />
        <div className="font-mono-ui text-sm font-black tracking-[0.14em]">
          {connStatus === 'error'
            ? `CO-OP ERROR // ${connError ?? 'Failed to connect'}`
            : `CONNECTING TO ROOM #${roomCode}...`}
        </div>
        <button
          type="button"
          onClick={onExit}
          className="cursor-pointer border-[1.5px] border-[#181A1F] bg-[#1D2026] px-5 py-2 text-xs font-black text-[#F0BE00]"
        >
          {ui.coop.exitRoom}
        </button>
      </div>
    );
  }

  const me = room.members.find((m) => m.playerId === profile.playerId);
  const mySlot = me?.slot ?? 0;
  const myRun: RunState | undefined = room.playerRuns[profile.playerId];

  // --- STAGING CHARACTER SELECT ---
  if (room.phase === 'staging') {
    return (
      <CharacterSelectScreen
        selectedId={(me?.selectedCharacterId ?? 'deepseek') as CharacterId}
        onSelect={(charId) => send({ type: 'select_char', characterId: charId })}
        onBack={onExit}
        onStartRun={() => send({ type: 'start_run' })}
        coop={{
          room,
          myPlayerId: profile.playerId,
          copied,
          onCopyInvite: handleCopyInvite,
          onToggleReady: () => send({ type: 'toggle_ready' }),
          onStartGame: () => send({ type: 'start_run' }),
        }}
      />
    );
  }

  // --- REAL BATTLE SCREEN (shared 1:1 with single-player!) ---
  if (room.phase === 'battle' && room.battle && myRun) {
    const viewBattle = orientBattleForSlot(room.battle, mySlot);
    return (
      <BattleScreen
        run={myRun}
        battle={viewBattle}
        fullDeck={myRun.deck}
        floor={room.floor}
        gold={myRun.gold}
        onPlayCard={(cardUid, targetEnemyUid, targetAllySlot, targetAssistantSlot) =>
          send({ type: 'play_card', cardUid, targetEnemyUid, targetAllySlot, targetAssistantSlot })
        }
        onResolveHandChoice={(selectedUids) =>
          send({ type: 'resolve_hand_choice', selectedUids })
        }
        onEndTurn={() => send({ type: 'toggle_end_turn' })}
        onReturnHome={onExit}
        onRestartRun={() => send({ type: 'return_to_staging' })}
        coop={{
          room,
          myPlayerId: profile.playerId,
          mySlot,
          onAssistAlly: (targetSlot) => send({ type: 'assist_ally', targetSlot }),
          onRebootAlly: (targetSlot) => send({ type: 'reboot_ally', targetSlot }),
          onSendPing: (pingId: CoopQuickPingId) => send({ type: 'send_ping', pingId }),
          onToggleEndTurn: () => send({ type: 'toggle_end_turn' }),
        }}
      />
    );
  }

  // --- VICTORY / DEFEAT ---
  if ((room.phase === 'victory' || room.phase === 'defeat') && myRun) {
    return (
      <RunEndScreen
        run={{ ...myRun, phase: room.phase }}
        onRestart={() => send({ type: 'return_to_staging' })}
        onHome={onExit}
      />
    );
  }

  // --- PARALLEL NON-COMBAT NODE (returns immediately to Map once `me.nodeReady`!) ---
  if (room.phase === 'node' && myRun && !me?.nodeReady) {
    const updateMyNode = (updater: (r: RunState) => RunState) => {
      const rawNext = updater(myRun);
      // Prevent solo event ambush battles from soft-locking a player inside room.phase === 'node'
      const next =
        rawNext.phase === 'battle'
          ? { ...rawNext, phase: 'map' as const, battle: null }
          : rawNext;
      send({ type: 'update_node_run', run: next });
      if (next.phase === 'map') {
        send({ type: 'finish_node' });
      }
    };
    const finishMyNode = () => send({ type: 'finish_node' });

    if (myRun.pendingRelicDeckPicker) {
      return withRunFx(
        <CardSelectView
          variant="overlay"
          title={ui.shop.innatePickerTitle}
          enTag="// SYSTEM PIN"
          subtitle={ui.shop.innatePickerSub}
          items={myRun.deck.map((c) => ({ id: c.uid, card: c }))}
          min={1}
          max={1}
          onCancel={() => updateMyNode((r) => resolvePendingRelicDeckPicker(r, null))}
          onConfirm={(ids) => updateMyNode((r) => resolvePendingRelicDeckPicker(r, ids[0] ?? null))}
        />
      );
    }

    if (myRun.phase === 'reward' && myRun.reward) {
      return withRunFx(
        <RewardModal
          reward={myRun.reward}
          gold={myRun.gold}
          freeReroll={
            myRun.relics.includes('free_reroll_chip') ||
            myRun.relics.includes('open_crowdfund')
          }
          noSkipGold={myRun.relics.includes('virus_skip_tax')}
          onPickCard={(defId) => updateMyNode((r) => pickRewardCard(r, defId))}
          onSkipCards={() => updateMyNode((r) => skipRewardCards(r))}
          onReroll={() => updateMyNode((r) => rerollRewardCards(r))}
          onClaimRelic={() => updateMyNode((r) => claimRewardRelic(r))}
          onPickBossRelic={(rid) => updateMyNode((r) => pickBossRewardRelic(r, rid))}
          onContinue={finishMyNode}
        />
      );
    }
    if (myRun.phase === 'checkpoint') {
      return withRunFx(
        <CheckpointScreen
          run={myRun}
          onChoose={(id, payload) => updateMyNode((r) => chooseCheckpointOption(r, id, payload))}
          onLeave={finishMyNode}
        />
      );
    }
    if (myRun.phase === 'camp') {
      return withRunFx(
        <CampScreen
          run={myRun}
          onRest={() => updateMyNode((r) => campRest(r))}
          onUpgrade={(uid) => updateMyNode((r) => campUpgradeCard(r, uid))}
          onPrune={(uid) => updateMyNode((r) => campPruneCard(r, uid))}
          onDraft={(defId) => updateMyNode((r) => campDraftCard(r, defId))}
          onLeave={finishMyNode}
        />
      );
    }
    if (myRun.phase === 'event') {
      return withRunFx(
        <EventScreen
          run={myRun}
          onChoose={(id) => updateMyNode((r) => chooseEventOption(r, id))}
          onLeave={finishMyNode}
        />
      );
    }
    if (myRun.phase === 'shop') {
      return withRunFx(
        <ShopScreen
          run={myRun}
          onBuyCard={(id) => updateMyNode((r) => buyShopCard(r, id))}
          onBuyGift={(id) => updateMyNode((r) => buyShopGiftCard(r, id))}
          onBuyRelic={(id) => updateMyNode((r) => buyShopRelic(r, id))}
          onPurgeCard={(uid) => updateMyNode((r) => purgeShopCard(r, uid))}
          onApplyAffix={(uid) => updateMyNode((r) => applyShopAffixToCard(r, uid))}
          onLeave={finishMyNode}
        />
      );
    }
    if (myRun.phase === 'treasure') {
      return withRunFx(
        <TreasureScreen
          run={myRun}
          onOpenChest={() => updateMyNode((r) => openTreasureChest(r))}
          onLeave={finishMyNode}
        />
      );
    }
  }

  // --- MAP VOTING (non-blocking: players who finished a node can immediately vote next!) ---
  const mapRun: RunState = {
    ...(myRun ?? ({} as RunState)),
    act: room.act,
    floor: room.floor,
    map: room.map,
    currentNodeId: room.currentNodeId,
    visitedNodeIds: room.visitedNodeIds,
    phase: 'map',
  };

  const coopNodeVotes: Record<string, MapNodeVoteChip[]> = {};
  for (const m of room.members) {
    const votedNodeId = room.mapVotes[m.playerId];
    if (!votedNodeId) continue;
    const chip: MapNodeVoteChip = {
      slot: m.slot,
      color: COOP_SLOT_COLORS[m.slot % COOP_SLOT_COLORS.length],
      label: `P${m.slot + 1}`,
      isMe: m.playerId === profile.playerId,
    };
    if (!coopNodeVotes[votedNodeId]) coopNodeVotes[votedNodeId] = [];
    coopNodeVotes[votedNodeId].push(chip);
  }

  const stillInNodeCount =
    room.phase === 'node'
      ? room.members.filter((m) => m.connected && !m.nodeReady).length
      : 0;
  const coopStatusText =
    stillInNodeCount > 0
      ? ui.coop.waitingTeammatesNode(
          room.members.filter((m) => m.connected && m.nodeReady).length,
          room.members.filter((m) => m.connected).length
        )
      : undefined;

  return withRunFx(
    <div className="relative flex h-full min-h-0 w-full flex-1 flex-col overflow-hidden">
      <MapScreen
        run={mapRun}
        onEnterNode={(nodeId) => send({ type: 'vote_node', nodeId })}
        onOpenDeck={() => setShowDeck(true)}
        onGoHome={onExit}
        coopNodeVotes={coopNodeVotes}
        coopStatusText={coopStatusText}
      />

      {showDeck && myRun && (
        <DeckModal
          title={ui.common.deck}
          cards={myRun.deck}
          onClose={() => setShowDeck(false)}
        />
      )}
    </div>
  );
}
