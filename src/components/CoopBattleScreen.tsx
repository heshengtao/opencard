import { useState } from 'react';
import { ArrowLeft, BookOpen, Shield, Zap } from 'lucide-react';
import { canPlayCardForPlayer } from '../engine/battle';
import { getActDef, TOTAL_ACTS } from '../engine/data/acts';
import { resolveCard } from '../engine/data/cards';
import { ELEMENT_META } from '../engine/elements';
import type { ElementType } from '../engine/types';
import { useI18n } from '../i18n';
import {
  COOP_QUICK_PINGS,
  COOP_SLOT_COLORS,
  type CoopClientAction,
  type CoopRoomState,
} from '../shared/coopTypes';
import { assetUrl } from '../ui/assetUrl';
import { useViewportSize } from '../ui/useViewportSize';
import { ArkFrame } from './ArkShapes';
import { CardView } from './CardView';
import { CoopCardQueue } from './CoopCardQueue';
import { DeckModal } from './DeckModal';
import { RelicBadge } from './GameArtUI';

const HERO_OFFSETS = [
  { left: 22, bottom: 205, h: 212, z: 12 },
  { left: 162, bottom: 222, h: 204, z: 11 },
  { left: 294, bottom: 196, h: 198, z: 10 },
  { left: 96, bottom: 126, h: 218, z: 18 },
] as const;

export function CoopBattleScreen({
  room,
  myPlayerId,
  onAction,
  onLeave,
}: {
  room: CoopRoomState;
  myPlayerId: string;
  onAction: (action: CoopClientAction) => void;
  onLeave: () => void;
}) {
  const { ui, locale, tCharacter } = useI18n();
  const { isCompact, isCompactLandscape } = useViewportSize();
  const portraitMode = isCompact && !isCompactLandscape;

  const battle = room.battle;
  const me = room.members.find((m) => m.playerId === myPlayerId);
  const mySlot = me?.slot ?? 0;
  const myPlayer = battle?.players[mySlot] ?? null;

  const [selectedEnemyUid, setSelectedEnemyUid] = useState<string | null>(null);
  const [showDeck, setShowDeck] = useState<'deck' | 'draw' | 'discard' | 'exhaust' | null>(null);
  const [showMobilePings, setShowMobilePings] = useState(false);

  if (!battle || !myPlayer) return null;

  const aliveEnemies = battle.enemies.filter((e) => e.alive && !e.escaped);
  const activeTargetUid =
    selectedEnemyUid && aliveEnemies.some((e) => e.uid === selectedEnemyUid)
      ? selectedEnemyUid
      : (aliveEnemies[0]?.uid ?? null);

  const actDef = getActDef(room.act);
  const endedMap = battle.coopEndedTurn ?? {};
  const aliveMembers = room.members.filter(
    (m) => m.connected && (battle.players[m.slot]?.hp ?? 0) > 0
  );
  const doneCount = aliveMembers.filter((m) => Boolean(endedMap[m.slot])).length;
  const myEnded = Boolean(endedMap[mySlot]);
  const myAssistUsed = Boolean(battle.coopAssistUsed?.[mySlot]);
  const latestPing = room.pings[room.pings.length - 1];

  const handlePlay = (cardUid: string) => {
    if (myEnded || myPlayer.hp <= 0) return;
    if (!canPlayCardForPlayer(battle, mySlot, cardUid)) return;
    const inst = myPlayer.hand.find((c) => c.uid === cardUid);
    if (!inst) return;
    const resolved = resolveCard(inst);
    const targetUid = resolved.target === 'enemy' ? activeTargetUid ?? undefined : undefined;
    onAction({ type: 'play_card', cardUid, targetEnemyUid: targetUid });
  };

  const renderTeammateActionBtn = (slot: number, targetHp: number, compactBtn: boolean) => {
    if (slot === mySlot || myPlayer.hp <= 0 || myEnded) return null;
    if (targetHp <= 0) {
      if (myPlayer.energy < 2) return null;
      return (
        <button
          type="button"
          onClick={() => onAction({ type: 'reboot_ally', targetSlot: slot })}
          className={`flex shrink-0 cursor-pointer items-center gap-0.5 bg-[#E04832] font-black text-[#FFFDF8] hover:brightness-110 ${
            compactBtn ? 'px-1.5 py-0.5 text-[8px]' : 'px-1.5 py-0.5 text-[8.5px]'
          }`}
        >
          <Zap size={9} />
          <span>{ui.coop.rebootBtn}</span>
        </button>
      );
    }
    if (myPlayer.energy < 1 || myAssistUsed) return null;
    return (
      <button
        type="button"
        data-coop-assist={slot}
        onClick={() => onAction({ type: 'assist_ally', targetSlot: slot })}
        className={`flex shrink-0 cursor-pointer items-center gap-0.5 bg-[#1D2026] font-black text-[#F0BE00] hover:bg-[#2563EB] hover:text-[#FFFDF8] ${
          compactBtn ? 'px-1.5 py-0.5 text-[8px]' : 'px-1.5 py-0.5 text-[8.5px]'
        }`}
      >
        <Shield size={9} />
        <span>+8</span>
      </button>
    );
  };

  const renderEnemyCard = (enemy: (typeof battle.enemies)[number], compactEnemy: boolean) => {
    const isTarget = enemy.uid === activeTargetUid;
    const assigned = battle.coopEnemyTargets?.[enemy.uid];
    const targetText =
      assigned === 'all'
        ? ui.coop.targetAll
        : typeof assigned === 'number'
          ? `P${assigned + 1}`
          : '';
    const targetColor =
      assigned === 'all'
        ? '#1D2026'
        : typeof assigned === 'number'
          ? COOP_SLOT_COLORS[assigned % COOP_SLOT_COLORS.length]
          : '#E04832';
    const intent = enemy.currentIntent;
    const intentVal =
      intent.type === 'multi_attack'
        ? `${intent.value}×${intent.times ?? 2}`
        : intent.value > 0
          ? `${intent.value}`
          : '';
    const hpPct = Math.max(0, Math.min(100, Math.round((enemy.hp / Math.max(1, enemy.maxHp)) * 100)));
    const activeElements = (Object.entries(enemy.elements ?? {}) as Array<[ElementType, number]>).filter(
      ([, v]) => v > 0
    );

    return (
      <button
        key={enemy.uid}
        type="button"
        data-enemy-uid={enemy.uid}
        onClick={() => setSelectedEnemyUid(enemy.uid)}
        className={`flex cursor-pointer flex-col items-center gap-1 transition-transform ${
          isTarget ? 'scale-[1.03]' : 'opacity-92 hover:opacity-100'
        }`}
      >
        <div className="flex flex-wrap items-center justify-center gap-1">
          {intentVal && (
            <span
              className={`font-mono-ui px-1.5 py-0.5 font-black ${compactEnemy ? 'text-[8.5px]' : 'text-[10.5px]'}`}
              style={{
                backgroundColor: targetColor,
                color: targetColor === '#F0BE00' ? '#181A1F' : '#FFFDF8',
              }}
            >
              ATK {intentVal} {targetText ? `▸ ${targetText}` : ''}
            </span>
          )}
          {activeElements.map(([el, stacks]) => (
            <span
              key={el}
              className="font-mono-ui border bg-[#FFFDF8]/95 px-1.5 py-0.5 font-black"
              style={{
                fontSize: compactEnemy ? '8px' : '9.5px',
                borderColor: ELEMENT_META[el]?.color ?? '#E04832',
                color: ELEMENT_META[el]?.color ?? '#B91C1C',
              }}
            >
              {(locale === 'en' ? ELEMENT_META[el]?.en : ELEMENT_META[el]?.zh) ?? el}({stacks})
            </span>
          ))}
        </div>

        <img
          src={assetUrl(enemy.sprite)}
          alt={enemy.name}
          draggable={false}
          className={`w-auto object-contain ${
            compactEnemy
              ? enemy.tier === 'boss'
                ? 'h-[146px]'
                : 'h-[118px]'
              : enemy.tier === 'boss'
                ? 'h-[246px]'
                : 'h-[188px]'
          }`}
          style={{ filter: isTarget ? 'drop-shadow(0 0 12px rgba(240,190,0,0.65))' : 'drop-shadow(0 12px 16px rgba(24,26,31,0.22))' }}
        />

        <div
          className={`border bg-[#FFFDF8] px-2 py-1 ${
            isTarget ? 'border-[2px] border-[#F0BE00]' : 'border-[1.4px] border-[#181A1F]'
          } ${compactEnemy ? 'w-[144px]' : 'w-[196px]'}`}
        >
          <div className={`flex items-center justify-between gap-1 font-black ${compactEnemy ? 'text-[9px]' : 'text-[10.5px]'}`}>
            <span className="truncate">{enemy.name}</span>
            <span className="font-mono-ui shrink-0 text-[#E04832]">
              {enemy.hp}/{enemy.maxHp}
            </span>
          </div>
          <div className="mt-1 h-[5px] w-full bg-[#E2E8F0]">
            <div className="h-full bg-[#E04832] transition-all" style={{ width: `${hpPct}%` }} />
          </div>
          {enemy.block > 0 && (
            <div className="font-mono-ui mt-0.5 text-right text-[8.5px] font-bold text-[#2563EB]">
              甲 {enemy.block}
            </div>
          )}
        </div>
      </button>
    );
  };

  // ==================== MOBILE PORTRAIT LAYOUT ====================
  if (portraitMode) {
    return (
      <div
        data-screen="coop-battle"
        className="relative flex h-full min-h-0 w-full flex-1 flex-col overflow-hidden bg-[#F5EFE0] select-none"
        style={{
          backgroundImage: `linear-gradient(rgba(245,239,224,0.82), rgba(245,239,224,0.88)), url('${assetUrl(battle.stageBg)}')`,
          backgroundSize: 'cover',
          backgroundPosition: 'center',
        }}
      >
        {/* Top bar matching solo mobile battle */}
        <header className="relative z-30 flex h-12 shrink-0 items-center justify-between border-b-[1.5px] border-[#181A1F] bg-[#F5EFE0]/96 px-2.5 pt-[env(safe-area-inset-top,0px)]">
          <div className="flex items-center gap-1.5 min-w-0">
            <button type="button" onClick={onLeave} className="shrink-0 p-1 text-[#181A1F]">
              <ArrowLeft size={15} />
            </button>
            <span className="font-mono-ui shrink-0 bg-[#2563EB] px-1.5 py-0.5 text-[8.5px] font-black text-[#FFFDF8]">
              {room.members.length}P·{actDef.shortLabel.replace('ACT ', '')}/{TOTAL_ACTS}
            </span>
            <span className="truncate text-[11.5px] font-black text-[#181A1F]">
              {String(room.floor).padStart(2, '0')}·{battle.nodeType === 'boss' ? ui.battle.bossTitle : ui.battle.normalTitle}
            </span>
            <span className="font-mono-ui shrink-0 text-[10px] font-black text-[#E04832]">
              T{battle.turn}
            </span>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => setShowDeck('deck')}
              className="flex h-7 items-center gap-1 border border-[#181A1F]/40 bg-[#FFFDF8] px-1.5 font-mono-ui text-[10.5px] font-black text-[#E04832]"
            >
              <BookOpen size={12} className="text-[#181A1F]" />
              <span>{myPlayer.hand.length + myPlayer.drawPile.length + myPlayer.discardPile.length}</span>
            </button>
          </div>
        </header>

        {/* Slim relic / self HUD strip */}
        <div className="relative z-20 flex shrink-0 items-center gap-1.5 overflow-x-auto px-2.5 py-1.5 no-scrollbar">
          {myPlayer.relics.slice(0, 4).map((rid) => (
            <RelicBadge key={rid} relicId={rid} size={24} />
          ))}
          <span className="font-mono-ui shrink-0 bg-[#2563EB] px-2 py-0.5 text-[9.5px] font-black text-[#FFFDF8]">
            P{mySlot + 1}: {myPlayer.hp}/{myPlayer.maxHp} · 甲{myPlayer.block} · {myPlayer.energy}/{myPlayer.maxEnergy}
          </span>
        </div>

        {/* Main arena */}
        <div className="relative flex min-h-0 flex-1 flex-col overflow-hidden">
          {/* TOP-LEFT TEAMMATE AVATARS & STATUS */}
          <div
            data-coop-mobile-teammates="true"
            className="absolute left-2 top-1 z-25 flex w-[134px] flex-col gap-1"
          >
            {room.members
              .filter((m) => m.playerId !== myPlayerId)
              .map((m) => {
                const p = battle.players[m.slot];
                if (!p) return null;
                const color = COOP_SLOT_COLORS[m.slot % COOP_SLOT_COLORS.length];
                const cDef = tCharacter(m.characterId);
                const downed = p.hp <= 0;
                const hpPct = Math.max(0, Math.min(100, Math.round((p.hp / Math.max(1, p.maxHp)) * 100)));
                const targeted = Object.values(battle.coopEnemyTargets ?? {}).some(
                  (t) => t === m.slot || t === 'all'
                );
                return (
                  <div
                    key={m.playerId}
                    className={`flex items-center gap-1.5 bg-[#FFFDF8]/92 px-1.5 py-1 ${
                      downed || targeted
                        ? 'border-[1.4px] border-[#E04832]'
                        : 'border border-[#181A1F]'
                    }`}
                    style={{ borderLeftWidth: '3.5px', borderLeftColor: color }}
                  >
                    <img
                      src={assetUrl(cDef.sprites?.portrait ?? cDef.sprite)}
                      alt={m.displayName}
                      className={`h-6 w-6 shrink-0 bg-[#1D2026] object-cover object-[50%_10%] ${downed ? 'grayscale' : ''}`}
                    />
                    <div className="min-w-0 flex-1 leading-tight">
                      <div className="flex items-center justify-between gap-1 text-[8.5px] font-black">
                        <span className="truncate">
                          P{m.slot + 1} {m.displayName.replace(/\s*#\d+$/, '')}
                        </span>
                        <span className={`shrink-0 ${downed ? 'text-[#E04832]' : endedMap[m.slot] ? 'text-[#0D9488]' : 'text-[#2563EB]'}`}>
                          {downed ? 'KO' : endedMap[m.slot] ? '✓' : '▸'}
                        </span>
                      </div>
                      <div className="my-0.5 h-[3.5px] w-full bg-[#E2E8F0]">
                        <div
                          className="h-full"
                          style={{
                            width: `${hpPct}%`,
                            backgroundColor: downed || targeted ? '#E04832' : '#0D9488',
                          }}
                        />
                      </div>
                      <div className="flex items-center justify-between gap-1 font-mono-ui text-[7.5px] font-bold text-[#475569]">
                        <span>
                          {p.hp}/{p.maxHp}
                        </span>
                        {renderTeammateActionBtn(m.slot, p.hp, true)}
                      </div>
                    </div>
                  </div>
                );
              })}
          </div>

          {/* Enemy area (shifted slightly right when teammates stack top-left) */}
          <div className="relative z-10 flex items-center justify-end gap-2 px-2.5 pt-2">
            {aliveEnemies.slice(0, 2).map((e) => renderEnemyCard(e, true))}
          </div>

          {/* Live latest ping toast */}
          {latestPing && Date.now() - latestPing.timestamp < 5000 && (
            <div className="absolute right-2 top-2 z-30 border border-[#181A1F] bg-[#FFFDF8] px-2 py-1 text-[9.5px] font-black shadow">
              P{latestPing.slot + 1}:{' '}
              {locale === 'en'
                ? COOP_QUICK_PINGS.find((x) => x.id === latestPing.pingId)?.en
                : COOP_QUICK_PINGS.find((x) => x.id === latestPing.pingId)?.zh}
            </div>
          )}

          {/* Center-Stage FIFO Card Queue */}
          {room.cardQueue.length > 0 && (
            <div className="relative z-25 mt-auto mb-3 flex w-full justify-center px-2">
              <CoopCardQueue entries={room.cardQueue} compact />
            </div>
          )}

          {/* Fanned Hand Cards */}
          <div className="relative z-30 mt-auto flex items-end justify-start gap-0.5 overflow-x-auto px-1.5 pb-1.5 no-scrollbar">
            {myPlayer.hand.map((inst) => (
              <button
                key={inst.uid}
                type="button"
                onClick={() => handlePlay(inst.uid)}
                className="shrink-0 cursor-pointer transition-transform active:-translate-y-2"
              >
                <CardView
                  instance={inst}
                  scale={0.38}
                  playable={!myEnded && canPlayCardForPlayer(battle, mySlot, inst.uid)}
                />
              </button>
            ))}
          </div>
        </div>

        {/* Quick Ping popup */}
        {showMobilePings && (
          <div className="relative z-40 grid grid-cols-4 gap-1 border-t border-[#181A1F] bg-[#FFFDF8] px-2 py-1.5">
            {COOP_QUICK_PINGS.map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => {
                  onAction({ type: 'send_ping', pingId: p.id });
                  setShowMobilePings(false);
                }}
                className="border border-[#181A1F] bg-[#F5EFE0] py-1 text-[9.5px] font-black text-[#181A1F]"
              >
                {locale === 'en' ? p.en : p.zh}
              </button>
            ))}
          </div>
        )}

        {/* Bottom Pile & End Turn Bar matching solo mobile battle */}
        <footer className="relative z-30 flex h-[60px] shrink-0 items-stretch justify-between gap-1.5 border-t-[1.5px] border-[#181A1F] bg-[#F5EFE0]/96 px-2.5 pb-[calc(8px+env(safe-area-inset-bottom,0px))] pt-1.5">
          <button
            type="button"
            onClick={() => setShowDeck('draw')}
            className="flex w-[74px] flex-col items-center justify-center border-[1.3px] border-[#181A1F] bg-[#FFFDF8]"
          >
            <span className="text-[10px] font-black">
              {ui.battle.drawPile} <span className="font-mono-ui text-[#E04832]">{myPlayer.drawPile.length}</span>
            </span>
          </button>
          <button
            type="button"
            onClick={() => setShowMobilePings((v) => !v)}
            className="border-[1.2px] border-[#181A1F] bg-[#FFFDF8] px-2 text-[9.5px] font-black"
          >
            {ui.coop.quickPingTitle}
          </button>
          <button
            type="button"
            onClick={() => setShowDeck('discard')}
            className="flex w-[50px] flex-col items-center justify-center border-[1.2px] border-[#181A1F] bg-[#FFFDF8]"
          >
            <span className="text-[8.5px] font-bold">{ui.battle.discardPile}</span>
            <span className="font-mono-ui text-[11px] font-black text-[#E04832]">
              {myPlayer.discardPile.length}
            </span>
          </button>
          <button
            type="button"
            onClick={() => setShowDeck('exhaust')}
            className="flex w-[50px] flex-col items-center justify-center border-[1.2px] border-[#181A1F] bg-[#FFFDF8]"
          >
            <span className="text-[8.5px] font-bold">{ui.battle.archivePile}</span>
            <span className="font-mono-ui text-[11px] font-black">
              {myPlayer.exhaustPile.length}
            </span>
          </button>
          <button
            type="button"
            data-coop-end-turn=""
            disabled={myPlayer.hp <= 0}
            onClick={() => onAction({ type: 'toggle_end_turn' })}
            className={`flex flex-1 flex-col items-center justify-center font-black ${
              myEnded ? 'bg-[#0D9488] text-[#FFFDF8]' : 'bg-[#1D2026] text-[#FFFDF8]'
            }`}
          >
            <span className="text-[11px]">
              {myEnded ? ui.coop.endedBadge : ui.battle.endTurn}
            </span>
            <span className="font-mono-ui text-[8.5px] text-[#F0BE00]">
              {ui.coop.endTurnDone(doneCount, aliveMembers.length)}
            </span>
          </button>
        </footer>

        {showDeck && (
          <DeckModal
            cards={
              showDeck === 'draw'
                ? myPlayer.drawPile
                : showDeck === 'discard'
                  ? myPlayer.discardPile
                  : showDeck === 'exhaust'
                    ? myPlayer.exhaustPile
                    : [...myPlayer.hand, ...myPlayer.drawPile, ...myPlayer.discardPile]
            }
            onClose={() => setShowDeck(null)}
          />
        )}
      </div>
    );
  }

  // ==================== DESKTOP / LANDSCAPE LAYOUT ====================
  return (
    <div
      data-screen="coop-battle"
      className="relative flex h-full min-h-0 w-full flex-1 flex-col overflow-hidden bg-[#F5EFE0] select-none"
      style={{
        backgroundImage: `linear-gradient(rgba(245,239,224,0.8), rgba(245,239,224,0.86)), url('${assetUrl(battle.stageBg)}')`,
        backgroundSize: 'cover',
        backgroundPosition: 'center',
      }}
    >
      {/* Top Bar */}
      <header className="relative z-30 flex h-[54px] shrink-0 items-center justify-between border-b-[1.5px] border-[#181A1F] bg-[#F5EFE0]/95 px-5">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onLeave}
            className="flex cursor-pointer items-center gap-1 border border-[#181A1F] bg-[#FFFDF8] px-2.5 py-1 text-[11px] font-black text-[#181A1F] hover:bg-[#1D2026] hover:text-[#F0BE00]"
          >
            <ArrowLeft size={13} />
          </button>
          <span className="font-mono-ui bg-[#2563EB] px-2 py-0.5 text-[10px] font-black text-[#FFFDF8]">
            CO-OP {room.members.length}P
          </span>
          <span className="font-mono-ui bg-[#1D2026] px-2 py-0.5 text-[11.5px] font-black text-[#F0BE00]">
            {actDef.shortLabel}/{TOTAL_ACTS} · {String(room.floor).padStart(2, '0')}
          </span>
          <span className="text-[14px] font-black text-[#181A1F]">
            {battle.nodeType === 'boss' ? ui.battle.bossTitle : battle.nodeType === 'elite' ? ui.battle.eliteTitle : ui.battle.normalTitle}
          </span>
          <span className="font-mono-ui text-[11.5px] font-black text-[#E04832]">
            TURN {battle.turn}
          </span>
        </div>

        {/* Squad Sync Strip */}
        <ArkFrame
          chamfer={{ tl: 8, tr: 8, br: 8, bl: 8 }}
          fill="#FFFDF8"
          stroke="#181A1F"
          strokeWidth={1.4}
          className="h-[34px]"
        >
          <div className="flex items-center gap-2.5 px-3 text-[11px] font-extrabold">
            {room.members.map((m, idx) => {
              const color = COOP_SLOT_COLORS[m.slot % COOP_SLOT_COLORS.length];
              const p = battle.players[m.slot];
              const downed = !p || p.hp <= 0;
              return (
                <span key={m.playerId} className="flex items-center gap-1.5">
                  {idx > 0 && <span className="text-[#CBD5E1]">|</span>}
                  <span style={{ color: color === '#F0BE00' ? '#B45309' : color }}>
                    P{m.slot + 1} {downed ? 'KO' : endedMap[m.slot] ? '✓' : ui.coop.actingBadge}
                  </span>
                </span>
              );
            })}
            <span className="font-mono-ui bg-[#1D2026] px-1.5 py-0.5 text-[9.5px] font-black text-[#F0BE00]">
              {doneCount}/{aliveMembers.length}
            </span>
          </div>
        </ArkFrame>

        <div className="flex items-center gap-2">
          {myPlayer.relics.slice(0, 5).map((rid) => (
            <RelicBadge key={rid} relicId={rid} size={30} />
          ))}
          <button
            type="button"
            onClick={() => setShowDeck('deck')}
            className="flex cursor-pointer items-center gap-1.5 border-[1.3px] border-[#181A1F] bg-[#FFFDF8] px-2.5 py-1 font-mono-ui text-[11px] font-black text-[#181A1F]"
          >
            <BookOpen size={13} />
            <span>{myPlayer.hand.length + myPlayer.drawPile.length + myPlayer.discardPile.length}</span>
          </button>
        </div>
      </header>

      {/* Main Arena */}
      <div className="relative min-h-0 flex-1 overflow-hidden">
        {/* BOTTOM-LEFT: OVERLAPPING SCALED-DOWN SQUAD FORMATION WITH OVERHEAD HP/STATUS */}
        <div
          data-coop-squad-stage="true"
          className="pointer-events-none absolute inset-0 z-15"
        >
          {room.members.map((m, idx) => {
            const p = battle.players[m.slot];
            if (!p) return null;
            const pos = HERO_OFFSETS[idx] ?? HERO_OFFSETS[0];
            const color = COOP_SLOT_COLORS[m.slot % COOP_SLOT_COLORS.length];
            const cDef = tCharacter(m.characterId);
            const isMe = m.playerId === myPlayerId;
            const downed = p.hp <= 0;
            const hpPct = Math.max(0, Math.min(100, Math.round((p.hp / Math.max(1, p.maxHp)) * 100)));
            const targeted = Object.values(battle.coopEnemyTargets ?? {}).some(
              (t) => t === m.slot || t === 'all'
            );

            return (
              <div
                key={m.playerId}
                style={{
                  position: 'absolute',
                  left: `${pos.left}px`,
                  bottom: `${pos.bottom}px`,
                  zIndex: isMe ? 22 : pos.z,
                }}
                className="pointer-events-auto flex flex-col items-center"
              >
                {/* Compact overhead HP / Block / Slot / Assist HUD */}
                <div
                  className={`mb-[-4px] bg-[#FFFDF8]/95 px-2 py-1 shadow ${
                    downed || targeted
                      ? 'border-[1.8px] border-[#E04832]'
                      : isMe
                        ? 'border-[1.8px] border-[#181A1F] bg-[#FFFBEF]'
                        : 'border-[1.2px] border-[#181A1F]'
                  }`}
                  style={{
                    minWidth: isMe ? '118px' : '102px',
                    borderTopWidth: '3.5px',
                    borderTopColor: color,
                  }}
                >
                  <div className="flex items-center justify-between gap-1.5 text-[9px] font-black">
                    <span
                      className="font-mono-ui truncate"
                      style={{ color: color === '#F0BE00' ? '#B45309' : color }}
                    >
                      P{m.slot + 1} {isMe ? '我' : m.displayName.replace(/\s*#\d+$/, '').slice(0, 6)}
                    </span>
                    <span className={`shrink-0 ${downed ? 'text-[#E04832]' : endedMap[m.slot] ? 'text-[#0D9488]' : 'text-[#2563EB]'}`}>
                      {downed ? 'KO' : endedMap[m.slot] ? '✓' : '▸'}
                    </span>
                  </div>
                  <div className="my-0.5 h-[4.5px] w-full bg-[#E2E8F0]">
                    <div
                      className="h-full"
                      style={{
                        width: `${hpPct}%`,
                        backgroundColor: downed || targeted ? '#E04832' : isMe ? '#1D2026' : '#0D9488',
                      }}
                    />
                  </div>
                  <div className="flex items-center justify-between gap-1 font-mono-ui text-[8.5px] font-bold text-[#334155]">
                    <span>
                      {p.hp}/{p.maxHp} 甲{p.block}
                    </span>
                    {renderTeammateActionBtn(m.slot, p.hp, false)}
                  </div>
                </div>

                <img
                  src={assetUrl(cDef.sprites?.battle ?? cDef.sprite)}
                  alt={m.displayName}
                  draggable={false}
                  style={{
                    height: `${pos.h}px`,
                    filter: downed ? 'grayscale(1) opacity(0.5)' : 'drop-shadow(0 10px 12px rgba(24,26,31,0.18))',
                  }}
                  className="w-auto object-contain"
                />
              </div>
            );
          })}

          <svg
            viewBox="0 0 420 84"
            style={{ position: 'absolute', left: '16px', bottom: '176px', width: '380px', zIndex: 1, opacity: 0.65 }}
          >
            <ellipse cx="210" cy="42" rx="194" ry="28" fill="none" stroke="#181A1F" strokeWidth="1.5" />
            <ellipse cx="210" cy="42" rx="136" ry="19" fill="none" stroke="#F0BE00" strokeWidth="2" />
          </svg>
        </div>

        {/* CENTER-STAGE: SLAY-THE-SPIRE-2 PERSPECTIVE FIFO CARD QUEUE */}
        {room.cardQueue.length > 0 && (
          <div className="absolute left-1/2 top-[34%] z-35 -translate-x-1/2 -translate-y-1/2">
            <CoopCardQueue entries={room.cardQueue} />
          </div>
        )}

        {/* Latest ping toast */}
        {latestPing && Date.now() - latestPing.timestamp < 5000 && (
          <div className="absolute left-[50%] top-4 z-40 -translate-x-1/2 border-[1.5px] border-[#181A1F] bg-[#FFFDF8] px-3 py-1.5 text-[12px] font-black shadow-lg">
            P{latestPing.slot + 1} ({latestPing.playerName}):{' '}
            <span className="text-[#2563EB]">
              {locale === 'en'
                ? COOP_QUICK_PINGS.find((x) => x.id === latestPing.pingId)?.en
                : COOP_QUICK_PINGS.find((x) => x.id === latestPing.pingId)?.zh}
            </span>
          </div>
        )}

        {/* RIGHT: SCALED CO-OP ENEMIES */}
        <div className="absolute bottom-[174px] right-8 z-20 flex items-end gap-5">
          {aliveEnemies.map((e) => renderEnemyCard(e, false))}
        </div>

        {/* BOTTOM HAND + QUICK PINGS + COMPUTE + END TURN */}
        <div className="absolute bottom-0 left-0 right-0 z-40 flex h-[178px] items-end justify-between gap-4 bg-gradient-to-t from-[#F5EFE0]/95 via-[#F5EFE0]/85 to-transparent px-6 pb-3.5">
          <div className="flex w-[268px] shrink-0 items-end gap-2.5">
            <button
              type="button"
              onClick={() => setShowDeck('draw')}
              className="cursor-pointer border-[1.5px] border-[#181A1F] bg-[#FFFDF8] px-3 py-2 text-center hover:bg-[#FFFBEF]"
            >
              <div className="font-mono-ui text-[16px] font-black text-[#181A1F]">
                {myPlayer.drawPile.length}
              </div>
              <div className="text-[9px] font-bold text-[#64748B]">{ui.battle.drawPile}</div>
            </button>
            <div className="grid flex-1 grid-cols-2 gap-1.5">
              {COOP_QUICK_PINGS.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => onAction({ type: 'send_ping', pingId: p.id })}
                  className="cursor-pointer border-[1.2px] border-[#181A1F] bg-[#FFFDF8] px-2 py-1 text-[10px] font-black text-[#181A1F] transition-colors hover:bg-[#F0BE00]"
                >
                  {locale === 'en' ? p.en : p.zh}
                </button>
              ))}
            </div>
          </div>

          <div className="flex flex-1 items-end justify-center gap-2.5 overflow-x-auto pb-1 no-scrollbar">
            {myPlayer.hand.map((inst) => (
              <button
                key={inst.uid}
                type="button"
                data-coop-card={inst.defId}
                onClick={() => handlePlay(inst.uid)}
                className="shrink-0 cursor-pointer transition-transform duration-150 hover:-translate-y-2.5"
              >
                <CardView
                  instance={inst}
                  scale={0.56}
                  playable={!myEnded && canPlayCardForPlayer(battle, mySlot, inst.uid)}
                />
              </button>
            ))}
          </div>

          <div className="flex w-[250px] shrink-0 items-end justify-end gap-2.5">
            <div className="border-[1.5px] border-[#181A1F] bg-[#FFFDF8] px-3 py-1.5 text-center">
              <div className="font-mono-ui text-[18px] font-black leading-tight text-[#2563EB]">
                {myPlayer.energy}/{myPlayer.maxEnergy}
              </div>
              <div className="text-[8.5px] font-bold text-[#64748B]">{ui.common.compute}</div>
            </div>

            <button
              type="button"
              data-coop-end-turn=""
              disabled={myPlayer.hp <= 0}
              onClick={() => onAction({ type: 'toggle_end_turn' })}
              className="cursor-pointer disabled:opacity-50"
            >
              <ArkFrame
                chamfer={{ tl: 8, tr: 4, br: 14, bl: 4 }}
                fill={myEnded ? '#0D9488' : '#1D2026'}
                stroke="#181A1F"
                strokeWidth={1.8}
                cornerAccent={myEnded ? undefined : 'yellow-br'}
                className="h-[52px] px-5"
              >
                <span className="flex flex-col items-center justify-center px-1 text-[#FFFDF8]">
                  <span className="whitespace-nowrap text-[13.5px] font-black">
                    {myEnded ? ui.coop.endedBadge : ui.battle.endTurn}
                  </span>
                  <span className="font-mono-ui text-[9.5px] font-bold text-[#F0BE00]">
                    {ui.coop.endTurnDone(doneCount, aliveMembers.length)}
                  </span>
                </span>
              </ArkFrame>
            </button>
          </div>
        </div>
      </div>

      {showDeck && (
        <DeckModal
          cards={
            showDeck === 'draw'
              ? myPlayer.drawPile
              : showDeck === 'discard'
                ? myPlayer.discardPile
                : showDeck === 'exhaust'
                  ? myPlayer.exhaustPile
                  : [...myPlayer.hand, ...myPlayer.drawPile, ...myPlayer.discardPile]
          }
          onClose={() => setShowDeck(null)}
        />
      )}
    </div>
  );
}
