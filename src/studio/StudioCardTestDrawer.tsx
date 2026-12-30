import { useMemo, useState } from 'react';
import {
  Activity,
  ChevronLeft,
  Cpu,
  Plus,
  RotateCcw,
  Search,
  Shield,
  Sparkles,
  Trash2,
  X,
  Zap,
} from 'lucide-react';
import { AFFIXES, attachAffixToCard } from '../engine/data/affixes';
import { CARDS, getCardDef } from '../engine/data/cards';
import { ENEMIES } from '../engine/data/enemies';
import { RELICS } from '../engine/data/relics';
import { getMaxHandSize } from '../engine/battle';
import type {
  CardAffixId,
  CardInstance,
  CardKind,
  EnemyState,
  PlayerState,
  RunState,
} from '../engine/types';

type DrawerTab = 'cards' | 'controls' | 'telemetry';

const KIND_FILTERS: Array<{ id: 'all' | CardKind; label: string }> = [
  { id: 'all', label: '全部' },
  { id: 'attack', label: '攻击' },
  { id: 'skill', label: '技能' },
  { id: 'power', label: '能力' },
  { id: 'status', label: '干扰' },
  { id: 'gift', label: '礼品' },
];

const KIND_DOT: Record<CardKind, string> = {
  attack: '#E04832',
  skill: '#2563EB',
  power: '#D97706',
  status: '#7C2D12',
  gift: '#0F766E',
};

function makeLabUid(run: RunState, prefix: string): { nextUid: number; uid: string } {
  const nextUid = (run.nextUid ?? 100) + 1;
  return { nextUid, uid: `${prefix}_${nextUid}_${Math.floor(Math.random() * 999)}` };
}

function makeDummyEnemy(uid: string): EnemyState {
  const def = ENEMIES.token_thief ?? Object.values(ENEMIES)[0];
  return {
    uid,
    defId: def.id,
    name: '测试木桩',
    title: 'TEST DUMMY',
    hp: 999,
    maxHp: 999,
    block: 0,
    overclock: 0,
    tier: 'normal',
    motif: def.motif,
    sprite: def.sprite,
    stolenGold: 0,
    alive: true,
    intentIndex: 0,
    currentIntent: { type: 'defend', value: 0, label: '原地待机' },
    traits: [],
    traitCounter: 0,
    damageTakenThisTurn: 0,
    maxSingleHitThisTurn: 0,
    negateHits: 0,
    exposeBonus: 0,
    thorns: 0,
    attentionStacks: 0,
    stunned: false,
    phase: 1,
    elements: {},
  };
}

export function StudioCardTestDrawer({
  run,
  onUpdateRun,
  onResetBattle,
  onClose,
}: {
  run: RunState;
  onUpdateRun: (updater: (r: RunState) => RunState) => void;
  onResetBattle: () => void;
  onClose: () => void;
}) {
  const [tab, setTab] = useState<DrawerTab>('cards');
  const [cardQuery, setCardQuery] = useState('');
  const [kindFilter, setKindFilter] = useState<'all' | CardKind>('all');
  const [addUpgraded, setAddUpgraded] = useState(false);
  const [addOpenSourced, setAddOpenSourced] = useState(false);
  const [addZeroCost, setAddZeroCost] = useState(false);
  const [addAffix, setAddAffix] = useState<'' | CardAffixId>('');
  const [relicQuery, setRelicQuery] = useState('');

  const battle = run.battle;
  const player = battle?.players[0];

  const allCards = useMemo(() => {
    const q = cardQuery.trim().toLowerCase();
    return Object.values(CARDS).filter((c) => {
      if (kindFilter !== 'all' && c.kind !== kindFilter) return false;
      if (
        q &&
        !c.name.toLowerCase().includes(q) &&
        !c.id.toLowerCase().includes(q) &&
        !c.description.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [cardQuery, kindFilter]);

  const filteredRelics = useMemo(() => {
    const q = relicQuery.trim().toLowerCase();
    return Object.values(RELICS).filter(
      (r) =>
        !q ||
        r.name.toLowerCase().includes(q) ||
        r.id.toLowerCase().includes(q) ||
        r.description.toLowerCase().includes(q)
    );
  }, [relicQuery]);

  if (!battle || !player) return null;

  const activePowers = Object.entries(player.powers).filter(([, val]) =>
    typeof val === 'number' ? val !== 0 : Boolean(val)
  );

  const injectCard = (defId: string, dest: 'hand' | 'draw' | 'discard') => {
    onUpdateRun((prev) => {
      if (!prev.battle) return prev;
      const p0 = prev.battle.players[0];
      const { nextUid, uid } = makeLabUid(prev, 'lab');
      let inst: CardInstance = {
        uid,
        defId,
        upgraded: addUpgraded,
        openSourced: addOpenSourced || undefined,
        tempCostOverride: addZeroCost ? 0 : undefined,
      };
      if (addAffix) {
        inst = attachAffixToCard(inst, addAffix);
      }
      const nextHand = [...p0.hand];
      const nextDraw = [...p0.drawPile];
      const nextDiscard = [...p0.discardPile];
      if (dest === 'hand') {
        if (nextHand.length >= getMaxHandSize(p0)) {
          nextHand.shift();
        }
        nextHand.push(inst);
      } else if (dest === 'draw') {
        nextDraw.unshift(inst);
      } else {
        nextDiscard.push(inst);
      }
      const def = getCardDef(defId);
      return {
        ...prev,
        nextUid,
        battle: {
          ...prev.battle,
          players: [
            { ...p0, hand: nextHand, drawPile: nextDraw, discardPile: nextDiscard },
            ...prev.battle.players.slice(1),
          ],
          log: [
            ...prev.battle.log,
            `[测试台] 添加「${def.name}${addUpgraded ? '+' : ''}」→ ${
              dest === 'hand' ? '手牌' : dest === 'draw' ? '牌堆顶' : '弃牌堆'
            }${addZeroCost ? ' (减费0)' : ''}${addOpenSourced ? ' (开源)' : ''}${
              addAffix ? ` (${AFFIXES[addAffix].name})` : ''
            }`,
          ],
        },
      };
    });
  };

  const mutatePlayer = (fn: (p: PlayerState) => PlayerState, logMsg?: string) => {
    onUpdateRun((prev) => {
      if (!prev.battle) return prev;
      const nextP = fn(prev.battle.players[0]);
      return {
        ...prev,
        battle: {
          ...prev.battle,
          players: [nextP, ...prev.battle.players.slice(1)],
          log: logMsg ? [...prev.battle.log, `[测试台] ${logMsg}`] : prev.battle.log,
        },
      };
    });
  };

  const toggleRelic = (relicId: string) => {
    onUpdateRun((prev) => {
      if (!prev.battle) return prev;
      const p0 = prev.battle.players[0];
      const has = p0.relics.includes(relicId);
      const nextRelics = has
        ? p0.relics.filter((id) => id !== relicId)
        : [...p0.relics, relicId];
      return {
        ...prev,
        relics: nextRelics,
        battle: {
          ...prev.battle,
          players: [{ ...p0, relics: nextRelics }, ...prev.battle.players.slice(1)],
          log: [
            ...prev.battle.log,
            `[测试台] ${has ? '移除' : '装备'}插件「${RELICS[relicId]?.name ?? relicId}」`,
          ],
        },
      };
    });
  };

  return (
    <aside
      data-studio-card-lab="true"
      onClick={(e) => e.stopPropagation()}
      onPointerDown={(e) => e.stopPropagation()}
      className="fixed left-3 top-[62px] z-[78] flex h-[min(480px,calc(100vh-390px))] min-h-[250px] w-[356px] max-w-[calc(100vw-24px)] flex-col overflow-hidden border-[1.8px] border-[#181A1F] bg-[#FAF6EC]/96 text-[#181A1F] shadow-[0_14px_34px_rgba(24,26,31,0.34)] backdrop-blur-xs"
    >
      {/* Header */}
      <div className="flex items-center justify-between border-b border-[#181A1F] bg-[#181A1F] px-3 py-2 text-[#FFFDF8]">
        <div className="flex items-center gap-2">
          <span className="h-2.5 w-2.5 bg-[#F0BE00]" />
          <span className="text-xs font-black tracking-[0.06em]">卡牌实测控制台</span>
          <span className="font-mono-ui bg-[#2563EB] px-1.5 py-0.5 text-[9px] font-bold">
            {Object.keys(CARDS).length} 卡
          </span>
        </div>
        <button
          type="button"
          onClick={onClose}
          title="收起控制台"
          className="flex cursor-pointer items-center gap-0.5 border border-[#FFFDF8]/30 px-1.5 py-0.5 text-[10px] font-bold hover:bg-[#FFFDF8] hover:text-[#181A1F]"
        >
          <ChevronLeft size={12} /> 收起
        </button>
      </div>

      {/* Tabs */}
      <div className="grid grid-cols-3 border-b border-[#181A1F]/20 bg-[#FFFDF8] text-[11px] font-black">
        {(
          [
            { id: 'cards', label: '发牌器', icon: Plus },
            { id: 'controls', label: '战场调控', icon: Zap },
            { id: 'telemetry', label: '状态日志', icon: Activity },
          ] as const
        ).map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            type="button"
            onClick={() => setTab(id)}
            className={`flex cursor-pointer items-center justify-center gap-1 border-b-2 py-2 transition-colors ${
              tab === id
                ? 'border-[#F0BE00] bg-[#1D2026] text-[#F0BE00]'
                : 'border-transparent text-[#4A4F5A] hover:bg-[#F5EFE0]'
            }`}
          >
            <Icon size={12} />
            {label}
          </button>
        ))}
      </div>

      {/* Tab 1: Card Spawner */}
      {tab === 'cards' && (
        <div className="flex min-h-0 flex-1 flex-col gap-2 p-2.5">
          <div className="relative">
            <Search
              size={13}
              className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-[#5B606B]"
            />
            <input
              data-studio-card-search="true"
              value={cardQuery}
              onChange={(e) => setCardQuery(e.target.value)}
              placeholder="搜牌名 / ID / 关键词..."
              className="w-full border border-[#181A1F]/30 bg-[#FFFDF8] py-1.5 pl-8 pr-7 text-xs font-bold outline-none focus:border-[#2563EB]"
            />
            {cardQuery && (
              <button
                type="button"
                onClick={() => setCardQuery('')}
                className="absolute right-2 top-1/2 -translate-y-1/2 cursor-pointer text-[#5B606B] hover:text-[#181A1F]"
              >
                <X size={13} />
              </button>
            )}
          </div>

          <div className="flex flex-wrap gap-1">
            {KIND_FILTERS.map((k) => (
              <button
                key={k.id}
                type="button"
                onClick={() => setKindFilter(k.id)}
                className={`cursor-pointer border px-2 py-0.5 text-[10.5px] font-bold ${
                  kindFilter === k.id
                    ? 'border-[#181A1F] bg-[#181A1F] text-[#F0BE00]'
                    : 'border-[#181A1F]/22 bg-[#FFFDF8] text-[#4A4F5A]'
                }`}
              >
                {k.label}
              </button>
            ))}
          </div>

          {/* Pre-add modifiers */}
          <div className="space-y-1.5 border border-[#181A1F]/18 bg-[#FFFDF8] p-2 text-[10.5px] font-bold">
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
              <label className="flex cursor-pointer items-center gap-1">
                <input
                  type="checkbox"
                  checked={addUpgraded}
                  onChange={(e) => setAddUpgraded(e.target.checked)}
                  className="accent-[#D97706]"
                />
                精炼+
              </label>
              <label className="flex cursor-pointer items-center gap-1">
                <input
                  type="checkbox"
                  checked={addOpenSourced}
                  onChange={(e) => setAddOpenSourced(e.target.checked)}
                  className="accent-[#0284C7]"
                />
                开源
              </label>
              <label className="flex cursor-pointer items-center gap-1 text-[#B45309]">
                <input
                  data-studio-toggle-zero="true"
                  type="checkbox"
                  checked={addZeroCost}
                  onChange={(e) => setAddZeroCost(e.target.checked)}
                  className="accent-[#F0BE00]"
                />
                减费0费
              </label>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="shrink-0 text-[#5B606B]">附词条:</span>
              <select
                value={addAffix}
                onChange={(e) => setAddAffix(e.target.value as '' | CardAffixId)}
                className="min-w-0 flex-1 border border-[#181A1F]/25 bg-[#FAF6EC] px-1.5 py-0.5 text-[10.5px] font-bold"
              >
                <option value="">（无词条）</option>
                {Object.values(AFFIXES).map((af) => (
                  <option key={af.id} value={af.id}>
                    [{af.rarity}] {af.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Card list */}
          <div className="flex-1 space-y-1.5 overflow-y-auto pr-0.5">
            {allCards.map((c) => (
              <div
                key={c.id}
                data-studio-card-row={c.id}
                className="border border-[#181A1F]/18 bg-[#FFFDF8] p-2 text-[11px]"
              >
                <div className="flex items-center justify-between gap-1.5">
                  <div className="flex min-w-0 items-center gap-1.5">
                    <span
                      className="inline-block h-2 w-2 shrink-0 rounded-full"
                      style={{ backgroundColor: KIND_DOT[c.kind] }}
                    />
                    <span className="font-display font-bold text-[#5B606B]">[{c.cost}]</span>
                    <span className="truncate font-black">{c.name}</span>
                  </div>
                  <div className="flex shrink-0 items-center gap-1">
                    <button
                      type="button"
                      data-studio-add-hand={c.id}
                      onClick={() => injectCard(c.id, 'hand')}
                      className="cursor-pointer bg-[#181A1F] px-1.5 py-0.5 text-[10px] font-black text-[#F0BE00] hover:bg-[#2563EB] hover:text-[#FFFFFF]"
                    >
                      +手牌
                    </button>
                    <button
                      type="button"
                      onClick={() => injectCard(c.id, 'draw')}
                      className="cursor-pointer border border-[#181A1F]/30 bg-[#FAF6EC] px-1 py-0.5 text-[9.5px] font-bold hover:border-[#181A1F]"
                    >
                      +顶
                    </button>
                    <button
                      type="button"
                      onClick={() => injectCard(c.id, 'discard')}
                      className="cursor-pointer border border-[#181A1F]/30 bg-[#FAF6EC] px-1 py-0.5 text-[9.5px] font-bold hover:border-[#181A1F]"
                    >
                      +弃
                    </button>
                  </div>
                </div>
                <p className="mt-1 line-clamp-2 text-[10px] leading-snug text-[#4A4F5A]">
                  {c.description}
                </p>
              </div>
            ))}
            {allCards.length === 0 && (
              <div className="py-8 text-center text-xs font-bold text-[#5B606B]">
                没有匹配的卡牌
              </div>
            )}
          </div>
        </div>
      )}

      {/* Tab 2: Controls */}
      {tab === 'controls' && (
        <div className="flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto p-3 text-[11px]">
          <section className="space-y-1.5">
            <div className="flex items-center gap-1.5 font-black text-[#181A1F]">
              <Sparkles size={13} className="text-[#D97706]" /> 玩家状态调控
            </div>
            <div className="grid grid-cols-2 gap-1.5 font-bold">
              <button
                type="button"
                onClick={() =>
                  mutatePlayer((p) => ({ ...p, energy: 9, maxEnergy: Math.max(p.maxEnergy, 9) }), '算力设为 9/9')
                }
                className="cursor-pointer border border-[#181A1F]/30 bg-[#FFFDF8] py-1.5 hover:bg-[#FEF9C3]"
              >
                算力 9/9
              </button>
              <button
                type="button"
                onClick={() => mutatePlayer((p) => ({ ...p, energy: p.energy + 3 }), '算力 +3')}
                className="cursor-pointer border border-[#181A1F]/30 bg-[#FFFDF8] py-1.5 hover:bg-[#FEF9C3]"
              >
                +3 算力
              </button>
              <button
                type="button"
                onClick={() => mutatePlayer((p) => ({ ...p, hp: p.maxHp }), '生命回复至满')}
                className="cursor-pointer border border-[#181A1F]/30 bg-[#FFFDF8] py-1.5 hover:bg-[#DCFCE7]"
              >
                满血
              </button>
              <button
                type="button"
                onClick={() => mutatePlayer((p) => ({ ...p, block: p.block + 20 }), '护甲 +20')}
                className="cursor-pointer border border-[#181A1F]/30 bg-[#FFFDF8] py-1.5 hover:bg-[#DBEAFE]"
              >
                +20 护甲
              </button>
              <button
                type="button"
                onClick={() =>
                  mutatePlayer((p) => {
                    const nextP = { ...p, hand: [...p.hand], drawPile: [...p.drawPile] };
                    for (let i = 0; i < 3; i++) {
                      const top = nextP.drawPile.shift();
                      if (top && nextP.hand.length < getMaxHandSize(nextP)) nextP.hand.push(top);
                    }
                    return nextP;
                  }, '强制抽 3 张')
                }
                className="cursor-pointer border border-[#181A1F]/30 bg-[#FFFDF8] py-1.5 hover:bg-[#FEF9C3]"
              >
                抽 3 张
              </button>
              <button
                type="button"
                onClick={() =>
                  mutatePlayer((p) => ({ ...p, hand: [] }), '清空手牌')
                }
                className="flex cursor-pointer items-center justify-center gap-1 border border-[#E04832]/40 bg-[#FFF5F3] py-1.5 text-[#B91C1C] hover:bg-[#FEE2E2]"
              >
                <Trash2 size={11} /> 清空手牌
              </button>
              <button
                type="button"
                onClick={() =>
                  mutatePlayer((p) => ({ ...p, zeroCostOnesThisTurn: true }), '本回合 1 费牌变 0 费')
                }
                className="cursor-pointer border border-[#D97706]/50 bg-[#FEFCE8] py-1.5 text-[#92400E] hover:bg-[#FEF08A]"
              >
                1费变0费 (本回合)
              </button>
              <button
                type="button"
                onClick={() =>
                  mutatePlayer((p) => ({ ...p, allCardsZeroThisTurn: true }), '本回合全牌变 0 费')
                }
                className="cursor-pointer border border-[#BE123C]/50 bg-[#FFF1F2] py-1.5 text-[#9F1239] hover:bg-[#FFE4E6]"
              >
                全牌0费 (本回合)
              </button>
              <button
                type="button"
                onClick={() =>
                  mutatePlayer(
                    (p) => ({
                      ...p,
                      hand: p.hand.map((c) => ({ ...c, openSourced: true })),
                    }),
                    '当前手牌全部开源'
                  )
                }
                className="cursor-pointer border border-[#0284C7]/40 bg-[#F0F9FF] py-1.5 text-[#075985] hover:bg-[#E0F2FE]"
              >
                全手牌开源
              </button>
              <button
                type="button"
                onClick={() =>
                  mutatePlayer(
                    (p) => ({ ...p, cardsPlayedThisTurn: p.cardsPlayedThisTurn + 3 }),
                    '深思出牌计数 +3'
                  )
                }
                className="cursor-pointer border border-[#2563EB]/40 bg-[#EFF6FF] py-1.5 text-[#1D4ED8] hover:bg-[#DBEAFE]"
              >
                深思计数 +3
              </button>
              <button
                type="button"
                onClick={onResetBattle}
                className="col-span-2 flex cursor-pointer items-center justify-center gap-1.5 bg-[#181A1F] py-2 font-black text-[#F0BE00]"
              >
                <RotateCcw size={13} /> 重置本场测试战斗
              </button>
            </div>
          </section>

          <section className="space-y-1.5 border-t border-[#181A1F]/15 pt-2.5">
            <div className="flex items-center gap-1.5 font-black text-[#181A1F]">
              <Shield size={13} className="text-[#E04832]" /> 敌方木桩调控
            </div>
            <div className="grid grid-cols-2 gap-1.5 font-bold">
              <button
                type="button"
                onClick={() =>
                  onUpdateRun((prev) =>
                    prev.battle
                      ? {
                          ...prev,
                          battle: {
                            ...prev.battle,
                            enemies: prev.battle.enemies.map((e) => ({
                              ...e,
                              hp: 999,
                              maxHp: 999,
                              alive: true,
                              traits: [],
                            })),
                            log: [...prev.battle.log, '[测试台] 敌方全员设为 999 HP 木桩'],
                          },
                        }
                      : prev
                  )
                }
                className="cursor-pointer border border-[#181A1F]/30 bg-[#FFFDF8] py-1.5 hover:bg-[#FEF9C3]"
              >
                木桩满血 (999)
              </button>
              <button
                type="button"
                onClick={() =>
                  onUpdateRun((prev) => {
                    if (!prev.battle) return prev;
                    return {
                      ...prev,
                      battle: {
                        ...prev.battle,
                        enemies: prev.battle.enemies.map((e) => ({
                          ...e,
                          block: e.block + 20,
                        })),
                        log: [...prev.battle.log, '[测试台] 敌方全体护甲 +20'],
                      },
                    };
                  })
                }
                className="cursor-pointer border border-[#181A1F]/30 bg-[#FFFDF8] py-1.5 hover:bg-[#DBEAFE]"
              >
                敌方 +20 护甲
              </button>
              <button
                type="button"
                onClick={() =>
                  onUpdateRun((prev) => {
                    if (!prev.battle) return prev;
                    return {
                      ...prev,
                      battle: {
                        ...prev.battle,
                        enemies: prev.battle.enemies.map((e) => ({ ...e, block: 0 })),
                        log: [...prev.battle.log, '[测试台] 清除敌方护甲'],
                      },
                    };
                  })
                }
                className="cursor-pointer border border-[#181A1F]/30 bg-[#FFFDF8] py-1.5 hover:bg-[#F5EFE0]"
              >
                清除敌甲
              </button>
              <button
                type="button"
                onClick={() =>
                  onUpdateRun((prev) => {
                    if (!prev.battle) return prev;
                    const { nextUid, uid } = makeLabUid(prev, 'dummy');
                    return {
                      ...prev,
                      nextUid,
                      battle: {
                        ...prev.battle,
                        enemies: [...prev.battle.enemies, makeDummyEnemy(uid)],
                        log: [...prev.battle.log, '[测试台] 新增 1 只 999 HP 木桩怪'],
                      },
                    };
                  })
                }
                className="cursor-pointer border border-[#181A1F]/30 bg-[#FFFDF8] py-1.5 hover:bg-[#FEE2E2]"
              >
                +1 木桩怪
              </button>
              <button
                type="button"
                onClick={() =>
                  onUpdateRun((prev) =>
                    prev.battle
                      ? {
                          ...prev,
                          battle: {
                            ...prev.battle,
                            enemies: prev.battle.enemies.map((e) => ({ ...e, traits: [] })),
                            log: [...prev.battle.log, '[测试台] 清除敌方所有特性'],
                          },
                        }
                      : prev
                  )
                }
                className="col-span-2 cursor-pointer border border-[#181A1F]/30 bg-[#FFFDF8] py-1.5 hover:bg-[#F5EFE0]"
              >
                清除敌方被动特性
              </button>
            </div>
          </section>

          <section className="space-y-1.5 border-t border-[#181A1F]/15 pt-2.5">
            <div className="flex items-center justify-between">
              <span className="flex items-center gap-1.5 font-black text-[#181A1F]">
                <Cpu size={13} className="text-[#2563EB]" /> 插件实时开关 ({player.relics.length})
              </span>
            </div>
            <input
              value={relicQuery}
              onChange={(e) => setRelicQuery(e.target.value)}
              placeholder="搜索插件..."
              className="w-full border border-[#181A1F]/25 bg-[#FFFDF8] px-2 py-1 text-[10.5px] font-bold outline-none focus:border-[#2563EB]"
            />
            <div className="flex max-h-[168px] flex-wrap gap-1 overflow-y-auto border border-[#181A1F]/16 bg-[#FFFDF8] p-1.5">
              {filteredRelics.map((r) => {
                const active = player.relics.includes(r.id);
                return (
                  <button
                    key={r.id}
                    type="button"
                    onClick={() => toggleRelic(r.id)}
                    title={r.description}
                    className={`cursor-pointer border px-1.5 py-0.5 text-[10px] font-bold ${
                      active
                        ? 'border-[#181A1F] bg-[#F0BE00] text-[#181A1F]'
                        : 'border-[#181A1F]/20 bg-[#FAF6EC] text-[#5B606B]'
                    }`}
                  >
                    {r.name}
                  </button>
                );
              })}
            </div>
          </section>
        </div>
      )}

      {/* Tab 3: Live Telemetry & Logs */}
      {tab === 'telemetry' && (
        <div
          data-studio-telemetry="true"
          className="flex min-h-0 flex-1 flex-col gap-2.5 overflow-y-auto p-3 text-[11px]"
        >
          <div className="grid grid-cols-2 gap-1.5 font-mono-ui text-[10px]">
            <div className="border border-[#181A1F]/18 bg-[#FFFDF8] p-2">
              <div className="text-[#5B606B]">回合 / 出牌</div>
              <div className="text-sm font-black">
                T{battle.turn} · {player.cardsPlayedThisTurn}
              </div>
            </div>
            <div className="border border-[#181A1F]/18 bg-[#FFFDF8] p-2">
              <div className="text-[#5B606B]">0 费 (回合 / 本场)</div>
              <div className="text-sm font-black text-[#D97706]">
                {player.zeroCostPlayedThisTurn} / {player.zeroCostPlayedBattle}
              </div>
            </div>
            <div className="border border-[#181A1F]/18 bg-[#FFFDF8] p-2">
              <div className="text-[#5B606B]">减费 / 开源</div>
              <div className="text-sm font-black text-[#0284C7]">
                {player.discountsThisTurn} / {player.openSourceCount}
              </div>
            </div>
            <div className="border border-[#181A1F]/18 bg-[#FFFDF8] p-2">
              <div className="text-[#5B606B]">深思触发 (回合/本场)</div>
              <div className="text-sm font-black text-[#7C3AED]">
                {player.thinkTriggersTurn} / {player.thinkTriggersBattle}
              </div>
            </div>
          </div>

          <section className="space-y-1">
            <div className="font-black text-[#181A1F]">生效能力 (player.powers)</div>
            {activePowers.length === 0 ? (
              <div className="border border-dashed border-[#181A1F]/20 bg-[#FFFDF8] px-2.5 py-2 text-[10.5px] text-[#5B606B]">
                暂无非零能力字段
              </div>
            ) : (
              <div className="space-y-1 border border-[#181A1F]/18 bg-[#FFFDF8] p-2 font-mono-ui text-[10px]">
                {activePowers.map(([k, v]) => (
                  <div key={k} className="flex items-center justify-between gap-2">
                    <span className="truncate font-bold text-[#4A4F5A]">{k}</span>
                    <span className="shrink-0 bg-[#181A1F] px-1.5 py-0.5 font-black text-[#F0BE00]">
                      {String(v)}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </section>

          <section className="space-y-1">
            <div className="font-black text-[#181A1F]">本步飘字事件 ({battle.events.length})</div>
            <div className="flex flex-wrap gap-1">
              {battle.events.length === 0 ? (
                <span className="text-[10.5px] text-[#5B606B]">无</span>
              ) : (
                battle.events.map((ev) => (
                  <span
                    key={ev.id}
                    className="border border-[#181A1F]/25 bg-[#FFFDF8] px-1.5 py-0.5 font-mono-ui text-[10px] font-bold"
                  >
                    [{ev.target}] {ev.text}
                  </span>
                ))
              )}
            </div>
          </section>

          <section className="flex min-h-0 flex-1 flex-col space-y-1">
            <div className="font-black text-[#181A1F]">战斗日志 (最新 25 条)</div>
            <div className="flex-1 space-y-1 overflow-y-auto border border-[#181A1F]/18 bg-[#181A1F] p-2 font-mono-ui text-[10px] text-[#FFFDF8]/90">
              {battle.log
                .slice(-25)
                .reverse()
                .map((line, i) => (
                  <div key={i} className="border-b border-white/10 pb-0.5 last:border-b-0">
                    {line}
                  </div>
                ))}
            </div>
          </section>
        </div>
      )}
    </aside>
  );
}
