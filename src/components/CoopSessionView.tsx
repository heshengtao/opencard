import { useEffect, useMemo, useRef, useState } from 'react';
import {
  campDraftCard,
  campPruneCard,
  campRest,
  campUpgradeCard,
  buyShopCard,
  buyShopGiftCard,
  buyShopRelic,
  chooseCheckpointOption,
  chooseEventOption,
  claimRewardRelic,
  openTreasureChest,
  pickBossRewardRelic,
  pickRewardCard,
  purgeShopCard,
  rerollRewardCards,
  skipRewardCards,
} from '../engine/run';
import { getSelectableNodeIds } from '../engine/map';
import type { CharacterId, RunState } from '../engine/types';
import { useI18n } from '../i18n';
import { CoopRoomConnection } from '../services/coopClient';
import type { IdentityState } from '../services/identity';
import type { AuthUser } from '../services/leaderboardApi';
import {
  COOP_SLOT_COLORS,
  type CoopClientAction,
  type CoopPlayerProfile,
  type CoopRoomState,
} from '../shared/coopTypes';
import { ArkFrame } from './ArkShapes';
import { CampScreen } from './CampScreen';
import { CharacterSelectScreen } from './CharacterSelectScreen';
import { CheckpointScreen } from './CheckpointScreen';
import { CoopBattleScreen } from './CoopBattleScreen';
import { DeckModal } from './DeckModal';
import { EventScreen } from './EventScreen';
import { MapScreen } from './MapScreen';
import { RewardModal } from './RewardModal';
import { RunEndScreen } from './RunEndScreen';
import { ShopScreen } from './ShopScreen';
import { TreasureScreen } from './TreasureScreen';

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
    () =>
      authUser
        ? {
            playerId: `gh_${authUser.id}`,
            displayName: `@${authUser.login}`,
            authType: 'github',
            avatarUrl: authUser.avatarUrl,
          }
        : {
            playerId: identity.guestToken,
            displayName: identity.activeCodename,
            authType: 'guest',
          },
    [authUser, identity.guestToken, identity.activeCodename]
  );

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

  const send = (action: CoopClientAction) => {
    connRef.current?.sendAction(action);
  };

  const handleCopyInvite = () => {
    const shareUrl = `${window.location.origin}/?room=${roomCode}`;
    navigator.clipboard?.writeText(shareUrl).catch(() => {});
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1800);
  };

  if (!room) {
    return (
      <div className="ark-surface flex h-full w-full flex-1 flex-col items-center justify-center gap-4 bg-[#F5EFE0] p-6 text-[#181A1F]">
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
  const myRun: RunState | undefined = room.playerRuns[profile.playerId];
  const isHost = room.hostPlayerId === profile.playerId;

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

  // --- BATTLE ---
  if (room.phase === 'battle' && room.battle) {
    return (
      <CoopBattleScreen
        room={room}
        myPlayerId={profile.playerId}
        onAction={send}
        onLeave={onExit}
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

  // --- PARALLEL NON-COMBAT NODE ---
  if (room.phase === 'node' && myRun) {
    const doneCount = room.members.filter((m) => m.connected && m.nodeReady).length;
    const totalConn = room.members.filter((m) => m.connected).length;

    if (me?.nodeReady) {
      return (
        <div className="ark-surface flex h-full w-full flex-1 flex-col items-center justify-center gap-4 bg-[#F5EFE0] p-6">
          <ArkFrame
            chamfer={{ tl: 14, tr: 6, br: 20, bl: 6 }}
            fill="#FFFDF8"
            stroke="#181A1F"
            strokeWidth={2}
          >
            <div className="flex w-full flex-col items-center gap-3 px-8 py-6 text-center">
              <span className="font-mono-ui bg-[#0D9488] px-3 py-1 text-[11px] font-black text-[#FFFDF8]">
                ROOM #{room.roomCode}
              </span>
              <div className="text-[18px] font-black text-[#181A1F]">
                {ui.coop.waitingTeammatesNode(doneCount, totalConn)}
              </div>
              <div className="flex items-center gap-2 pt-1">
                {room.members.map((m) => (
                  <span
                    key={m.playerId}
                    className="font-mono-ui border border-[#181A1F] px-2.5 py-1 text-[10.5px] font-black"
                    style={{
                      backgroundColor: m.nodeReady
                        ? COOP_SLOT_COLORS[m.slot % COOP_SLOT_COLORS.length]
                        : '#F5EFE0',
                      color:
                        m.nodeReady && COOP_SLOT_COLORS[m.slot % COOP_SLOT_COLORS.length] !== '#F0BE00'
                          ? '#FFFDF8'
                          : '#181A1F',
                    }}
                  >
                    P{m.slot + 1} {m.nodeReady ? '✓' : '…'}
                  </span>
                ))}
              </div>
            </div>
          </ArkFrame>
        </div>
      );
    }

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

    if (myRun.phase === 'reward' && myRun.reward) {
      return (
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
      return (
        <CheckpointScreen
          run={myRun}
          onChoose={(id) => updateMyNode((r) => chooseCheckpointOption(r, id))}
          onLeave={finishMyNode}
        />
      );
    }
    if (myRun.phase === 'camp') {
      return (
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
      return (
        <EventScreen
          run={myRun}
          onChoose={(id) => updateMyNode((r) => chooseEventOption(r, id))}
          onLeave={finishMyNode}
        />
      );
    }
    if (myRun.phase === 'shop') {
      return (
        <ShopScreen
          run={myRun}
          onBuyCard={(id) => updateMyNode((r) => buyShopCard(r, id))}
          onBuyGift={(id) => updateMyNode((r) => buyShopGiftCard(r, id))}
          onBuyRelic={(id) => updateMyNode((r) => buyShopRelic(r, id))}
          onPurgeCard={(uid) => updateMyNode((r) => purgeShopCard(r, uid))}
          onLeave={finishMyNode}
        />
      );
    }
    if (myRun.phase === 'treasure') {
      return (
        <TreasureScreen
          run={myRun}
          onOpenChest={() => updateMyNode((r) => openTreasureChest(r))}
          onLeave={finishMyNode}
        />
      );
    }
  }

  // --- MAP VOTING ---
  const mapRun: RunState = {
    ...(myRun ?? ({} as RunState)),
    act: room.act,
    floor: room.floor,
    map: room.map,
    currentNodeId: room.currentNodeId,
    visitedNodeIds: room.visitedNodeIds,
    phase: 'map',
  };
  const selectable = getSelectableNodeIds(mapRun.map, mapRun.currentNodeId);
  const myVote = room.mapVotes[profile.playerId];
  const anyVote = myVote ?? Object.values(room.mapVotes)[0];

  return (
    <div className="relative flex h-full min-h-0 w-full flex-1 flex-col overflow-hidden">
      <MapScreen
        run={mapRun}
        onEnterNode={(nodeId) => send({ type: 'vote_node', nodeId })}
        onOpenDeck={() => setShowDeck(true)}
        onGoHome={onExit}
      />

      {/* Co-op Map Vote Overlay Strip */}
      <div className="fixed bottom-4 left-1/2 z-40 flex max-w-[95vw] -translate-x-1/2 flex-wrap items-center justify-center gap-2 border-[1.8px] border-[#181A1F] bg-[#FFFDF8]/96 px-3.5 py-2 shadow-xl">
        <span className="font-mono-ui bg-[#2563EB] px-2 py-0.5 text-[10px] font-black text-[#FFFDF8]">
          #{room.roomCode}
        </span>
        <span className="text-[11px] font-extrabold text-[#181A1F]">
          {ui.coop.mapVoteHint}
        </span>
        <div className="flex items-center gap-1.5">
          {room.members.map((m) => {
            const vote = room.mapVotes[m.playerId];
            const node = room.map.find((n) => n.id === vote);
            const color = COOP_SLOT_COLORS[m.slot % COOP_SLOT_COLORS.length];
            return (
              <span
                key={m.playerId}
                className="font-mono-ui border border-[#181A1F] px-2 py-0.5 text-[10px] font-black"
                style={{
                  borderTopWidth: '3px',
                  borderTopColor: color,
                  backgroundColor: vote ? '#FFFBEF' : '#F1F5F9',
                }}
              >
                P{m.slot + 1}: {node ? `F${node.floor} ${node.label}` : '—'}
              </span>
            );
          })}
        </div>
        {isHost && anyVote && selectable.includes(anyVote) && (
          <button
            type="button"
            data-coop-confirm-node=""
            onClick={() => send({ type: 'confirm_node', nodeId: anyVote })}
            className="cursor-pointer bg-[#1D2026] px-3 py-1 text-[11px] font-black text-[#F0BE00] hover:bg-[#2563EB] hover:text-[#FFFDF8]"
          >
            {ui.coop.hostDepartBtn}
          </button>
        )}
      </div>

      {showDeck && myRun && <DeckModal cards={myRun.deck} onClose={() => setShowDeck(false)} />}
    </div>
  );
}
