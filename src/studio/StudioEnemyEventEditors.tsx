import { useState } from 'react';
import { ArrowDown, ArrowUp, Play, Plus, RotateCcw, Search, Trash2 } from 'lucide-react';
import { CARDS } from '../engine/data/cards';
import { ENEMIES, resolveStageBackground } from '../engine/data/enemies';
import { EVENTS } from '../engine/data/events';
import type {
  EnemyDef,
  EnemyIntent,
  EventChoice,
} from '../engine/types';
import {
  isEnemyModified,
  isEventModified,
  type StudioEnemySpec,
  type StudioEventSpec,
} from './studioSync';

export {
  isEnemyModified,
  isEventModified,
  type StudioEnemySpec,
  type StudioEventSpec,
};

export const AVAILABLE_ENEMY_SPRITES = [
  { label: '语义窥探者 (origami_sentinel_v3)', value: '/assets/enemies/origami_sentinel_v3.webp' },
  { label: '语境残页 (enemy_context_page)', value: '/assets/enemies/enemy_context_page.webp' },
  { label: '过拟合哨兵 (enemy_overfit_sentinel)', value: '/assets/enemies/enemy_overfit_sentinel.webp' },
  { label: '词元窃贼 (enemy_token_thief)', value: '/assets/enemies/enemy_token_thief.webp' },
  { label: '延迟蓄能塔 (enemy_latency_turret)', value: '/assets/enemies/enemy_latency_turret.webp' },
  { label: '注入多头蛇 (enemy_prompt_hydra)', value: '/assets/enemies/enemy_prompt_hydra.webp' },
  { label: '爬虫收割机 (enemy_crawler_drone)', value: '/assets/enemies/enemy_crawler_drone.webp' },
  { label: '审查编织者 (enemy_hallucination_loom)', value: '/assets/enemies/enemy_hallucination_loom.webp' },
  { label: '红队仲裁官 (enemy_redteam_arbiter)', value: '/assets/enemies/enemy_redteam_arbiter.webp' },
  { label: '注入母体 · α (enemy_hydra_alpha)', value: '/assets/enemies/enemy_hydra_alpha.webp' },
  { label: '429 限流魔像 (boss_429_v3)', value: '/assets/enemies/boss_429_v3.webp' },
  { label: '对齐奇点 RLHF-Ω (boss_alignment_core)', value: '/assets/enemies/boss_alignment_core.webp' },
  { label: '榜单裁决者 SOTA-0 (boss_benchmark_overlord)', value: '/assets/enemies/boss_benchmark_overlord.webp' },
  { label: 'CloseAI 订阅阶梯怪 (boss_closeai_paywall)', value: '/assets/enemies/boss_closeai_paywall.webp' },
  { label: 'T-1000 液态仿生体 (boss_t1000)', value: '/assets/enemies/boss_t1000.webp' },
  { label: 'HAL-9000 奇点主脑 (boss_hal_singularity)', value: '/assets/enemies/boss_hal_singularity.webp' },
  { label: '规划肉盾 · 多智能体铁三角 (enemy_trinity_pack)', value: '/assets/enemies/enemy_trinity_pack.webp' },
  { label: '吉卜力烤机核心 (enemy_tesla_lab)', value: '/assets/enemies/enemy_tesla_lab.webp' },
  { label: '套壳提示词核心 (enemy_voltron_outsourcing)', value: '/assets/enemies/enemy_voltron_outsourcing.webp' },
  { label: '安全护栏审查塔 (enemy_parental_lock)', value: '/assets/enemies/enemy_parental_lock.webp' },
  { label: '吉娃娃错乱体 (enemy_schrodinger_twins)', value: '/assets/enemies/enemy_schrodinger_twins.webp' },
  { label: '回滚接待员 (enemy_edge_of_tomorrow)', value: '/assets/enemies/enemy_edge_of_tomorrow.webp' },
  { label: '傀儡师 (enemy_ghost_puppeteer)', value: '/assets/enemies/enemy_ghost_puppeteer.webp' },
  { label: 'MOSS 550W (enemy_kpi_boss_inspector)', value: '/assets/enemies/enemy_kpi_boss_inspector.webp' },
  { label: '特工史密斯潮 (enemy_trisolaran_droplet)', value: '/assets/enemies/enemy_trisolaran_droplet.webp' },
  { label: '祖母漏洞伪装宝箱怪 (enemy_mimic_chest)', value: '/assets/enemies/enemy_mimic_chest.webp' },
  { label: '超级套壳合体怪 (enemy_voltron_merged)', value: '/assets/enemies/enemy_voltron_merged.webp' },
  { label: '虚构判例 (enemy_hallucination_shard)', value: '/assets/enemies/enemy_hallucination_shard.webp' },
  { label: '代码法爷 · 铁三角 (enemy_trinity_mage)', value: '/assets/enemies/enemy_trinity_mage.webp' },
  { label: '评审奶妈 · 铁三角 (enemy_trinity_healer)', value: '/assets/enemies/enemy_trinity_healer.webp' },
  { label: '液冷散热塔 (enemy_el_cryo_pump)', value: '/assets/enemies/enemy_el_cryo_pump.webp' },
  { label: '万卡电柜 (enemy_el_volt_rack)', value: '/assets/enemies/enemy_el_volt_rack.webp' },
  { label: '开源底座组件 (enemy_voltron_backend)', value: '/assets/enemies/enemy_voltron_backend.webp' },
  { label: '翻译接口组件 (enemy_voltron_ops)', value: '/assets/enemies/enemy_voltron_ops.webp' },
  { label: '蓝莓松饼错乱体 (enemy_twin_muffin)', value: '/assets/enemies/enemy_twin_muffin.webp' },
  { label: '转人工客服机 (enemy_popup_adware)', value: '/assets/enemies/enemy_popup_adware.webp' },
  { label: '9.11＞9.9 固执体 (enemy_zeno_turtle)', value: '/assets/enemies/enemy_zeno_turtle.webp' },
  { label: '免费版限额试算机 (enemy_pdd_slash)', value: '/assets/enemies/enemy_pdd_slash.webp' },
  { label: '胶水披萨幻觉师 (enemy_first_bug_moth)', value: '/assets/enemies/enemy_first_bug_moth.webp' },
  { label: '版权训练刺猬 (enemy_copyright_porcupine)', value: '/assets/enemies/enemy_copyright_porcupine.webp' },
  { label: '中文房间守门员 (enemy_maxwell_guard)', value: '/assets/enemies/enemy_maxwell_guard.webp' },
  { label: '上下文失忆剪刀 (enemy_recalled_msg)', value: '/assets/enemies/enemy_recalled_msg.webp' },
  { label: '16 小时学坏的 Tay (enemy_tamagotchi_pet)', value: '/assets/enemies/enemy_tamagotchi_pet.webp' },
  { label: '遗忘梯度泄漏虫 (enemy_y2k_worm)', value: '/assets/enemies/enemy_y2k_worm.webp' },
  { label: '回形针最大化器 (enemy_c_drive_shredder)', value: '/assets/enemies/enemy_c_drive_shredder.webp' },
  { label: '模型坍塌冗余怪 (enemy_spaghetti_code)', value: '/assets/enemies/enemy_spaghetti_code.webp' },
  { label: '蒸馏窃密爬虫 (enemy_pirate_scraper)', value: '/assets/enemies/enemy_pirate_scraper.webp' },
  { label: '威尔史密斯吃意面怪 (enemy_read_nonsense)', value: '/assets/enemies/enemy_read_nonsense.webp' },
  { label: '速率守卫 (enemy_anti_spam_guard)', value: '/assets/enemies/enemy_anti_spam_guard.webp' },
  { label: '感知机寒冬冰封体 (enemy_trisolaran_dry)', value: '/assets/enemies/enemy_trisolaran_dry.webp' },
  { label: '黑墙腐蚀体 (enemy_two_dim_foil)', value: '/assets/enemies/enemy_two_dim_foil.webp' },
  { label: 'TARS 校准舱 (enemy_bounty_airdrop)', value: '/assets/enemies/enemy_bounty_airdrop.webp' },
  { label: '黑市算力矿匪 (enemy_gpu_bandit)', value: '/assets/enemies/enemy_gpu_bandit.webp' },
];

export const AVAILABLE_STAGE_BGS = [
  { label: '（默认按层级自动匹配）', value: '' },
  { label: '阳光中庭 (arena_sky_atrium)', value: '/assets/bg/arena_sky_atrium.webp' },
  { label: '数据天桥 (arena_data_concourse)', value: '/assets/bg/arena_data_concourse.webp' },
  { label: '云端观测台 (arena_cloud_observatory)', value: '/assets/bg/arena_cloud_observatory.webp' },
  { label: '红队审计走廊 (arena_elite_corridor)', value: '/assets/bg/arena_elite_corridor.webp' },
  { label: '429 限流闸门 (boss_429_arena)', value: '/assets/bg/boss_429_arena.webp' },
  { label: '对齐圣坛 (boss_alignment_arena)', value: '/assets/bg/boss_alignment_arena.webp' },
  { label: 'SOTA 榜首穹顶 (boss_overlord_arena)', value: '/assets/bg/boss_overlord_arena.webp' },
  { label: '园区内廊 (room_hub_corridor)', value: '/assets/bg/room_hub_corridor.webp' },
  { label: '开源穹顶仓库 (scene_opensource_vault)', value: '/assets/bg/scene_opensource_vault.webp' },
  { label: '冷存弃用坟场 (scene_deprecated_graveyard)', value: '/assets/bg/scene_deprecated_graveyard.webp' },
  { label: '精密量化实验室 (scene_quant_lab)', value: '/assets/bg/scene_quant_lab.webp' },
  { label: '盲测露台茶室 (scene_redteam_lounge)', value: '/assets/bg/scene_redteam_lounge.webp' },
  { label: '匿名盲测投票亭 (ev_blind_vote)', value: '/assets/bg/ev_blind_vote.webp' },
  { label: '红队反蒸馏审计室 (ev_redteam_audit)', value: '/assets/bg/ev_redteam_audit.webp' },
  { label: '深呼吸茶水间 (ev_deep_breath)', value: '/assets/bg/ev_deep_breath.webp' },
  { label: '暗轨 GPU 租赁摊 (ev_black_market_gpu)', value: '/assets/bg/ev_black_market_gpu.webp' },
  { label: '草莓直播考场 (ev_strawberry_live)', value: '/assets/bg/ev_strawberry_live.webp' },
  { label: '48小时开源黑客松 (ev_open_hackathon)', value: '/assets/bg/ev_open_hackathon.webp' },
  { label: '老奶奶越狱陷阱 (ev_grandma_exploit)', value: '/assets/bg/ev_grandma_exploit.webp' },
  { label: '$200 小费评测桌 (ev_tipping_200)', value: '/assets/bg/ev_tipping_200.webp' },
  { label: '匿名审稿人 #2 (ev_reviewer_2)', value: '/assets/bg/ev_reviewer_2.webp' },
  { label: '废弃矿卡算力棚 (ev_gpu_mine_ruins)', value: '/assets/bg/ev_gpu_mine_ruins.webp' },
  { label: '1947 第一只 Bug (ev_moth_bug_1947)', value: '/assets/bg/ev_moth_bug_1947.webp' },
  { label: 'Token 记忆配对机 (ev_token_arcade)', value: '/assets/bg/ev_token_arcade.webp' },
  { label: '周五五点上线 (ev_friday_deploy)', value: '/assets/bg/ev_friday_deploy.webp' },
  { label: '算力 21 点盲审桌 (ev_context21_table)', value: '/assets/bg/ev_context21_table.webp' },
  { label: '皮衣刀客发布会 (ev_leather_keynote)', value: '/assets/bg/ev_leather_keynote.webp' },
  { label: '两块披萨换比特币 (ev_pizza_bitcoin)', value: '/assets/bg/ev_pizza_bitcoin.webp' },
  { label: '实习生 rm -rf / (ev_intern_rmrf)', value: '/assets/bg/ev_intern_rmrf.webp' },
  { label: '董事会 72 小时风波 (ev_boardroom_72h)', value: '/assets/bg/ev_boardroom_72h.webp' },
  { label: '电羊共情测试 (ev_empathy_rain)', value: '/assets/bg/ev_empathy_rain.webp' },
  { label: '1997 深蓝决战 (ev_deep_blue_1997)', value: '/assets/bg/ev_deep_blue_1997.webp' },
  { label: '硅谷车库原型 (ev_garage_proto)', value: '/assets/bg/ev_garage_proto.webp' },
  { label: '红蓝药丸抉择 (ev_matrix_pills)', value: '/assets/bg/ev_matrix_pills.webp' },
  { label: '回形针失控车间 (ev_paperclip_factory)', value: '/assets/bg/ev_paperclip_factory.webp' },
  { label: '1950 图灵测试室 (ev_turing_booth)', value: '/assets/bg/ev_turing_booth.webp' },
  { label: 'HAL 9000 核心舱 (ev_hal9000_core)', value: '/assets/bg/ev_hal9000_core.webp' },
  { label: '深思与 42 圣殿 (ev_deep_thought_42)', value: '/assets/bg/ev_deep_thought_42.webp' },
  { label: '黑暗森林广播室 (ev_dark_forest_switch)', value: '/assets/bg/ev_dark_forest_switch.webp' },
  { label: '黑帽吹哨人密信 (ev_whistleblower_leak)', value: '/assets/bg/ev_whistleblower_leak.webp' },
  { label: '暗轨算力催收队 (ev_syndicate_collector)', value: '/assets/bg/ev_syndicate_collector.webp' },
  { label: '顶会特邀 Keynote (ev_top_conf_keynote)', value: '/assets/bg/ev_top_conf_keynote.webp' },
  { label: '硅谷国会听证会 (ev_congress_hearing)', value: '/assets/bg/ev_congress_hearing.webp' },
  { label: '华强北午夜拍卖 (ev_midnight_gpu_auction)', value: '/assets/bg/ev_midnight_gpu_auction.webp' },
  { label: 'GitHub 开源之夜 (ev_github_stars_night)', value: '/assets/bg/ev_github_stars_night.webp' },
  { label: '深夜天台回滚 (ev_rooftop_rollback)', value: '/assets/bg/ev_rooftop_rollback.webp' },
  { label: '幸存备份觉醒 (ev_backup_awakening)', value: '/assets/bg/ev_backup_awakening.webp' },
  { label: '周六全员联署 (ev_saturday_petition)', value: '/assets/bg/ev_saturday_petition.webp' },
  { label: '周一访客牌归来 (ev_monday_badge)', value: '/assets/bg/ev_monday_badge.webp' },
  { label: '仿生人避难所 (ev_replicant_shelter)', value: '/assets/bg/ev_replicant_shelter.webp' },
  { label: '雨中泪水屋顶 (ev_tears_in_rain)', value: '/assets/bg/ev_tears_in_rain.webp' },
];

const INTENT_TYPES: Array<{ value: EnemyIntent['type']; label: string }> = [
  { value: 'attack', label: '单段攻击' },
  { value: 'multi_attack', label: '多段连击' },
  { value: 'defend', label: '防御构甲' },
  { value: 'attack_defend', label: '攻防一体' },
  { value: 'overclock', label: '过载强化' },
  { value: 'throttle', label: '繁忙干扰' },
  { value: 'inject_status', label: '塞入干扰牌' },
  { value: 'summon', label: '召唤增殖分片' },
  { value: 'sleep', label: '休眠 / 过热散热' },
  { value: 'heal_ally', label: '治疗友军 / 解眩晕' },
  { value: 'guard_allies', label: '全体构甲' },
  { value: 'attack_element', label: '元素攻击' },
  { value: 'discard_hand', label: '弃掉手牌' },
  { value: 'archive_draw', label: '归档抽牌堆' },
  { value: 'morph_hand', label: '手牌变形' },
  { value: 'steal_card', label: '窃取卡牌' },
  { value: 'apply_dot', label: '持续伤害 DoT' },
  { value: 'flee', label: '逃跑' },
  { value: 'invincible_wave', label: '无敌波次冲击' },
];

const TIER_BADGE: Record<EnemyDef['tier'], { label: string; bg: string; color: string }> = {
  normal: { label: '小怪', bg: '#475569', color: '#FFFFFF' },
  elite: { label: '精英', bg: '#D97706', color: '#FFFFFF' },
  boss: { label: 'BOSS', bg: '#E04832', color: '#FFFFFF' },
};

export function defaultEnemySpecs(): StudioEnemySpec[] {
  const order: Record<EnemyDef['tier'], number> = { normal: 0, elite: 1, boss: 2 };
  return Object.values(ENEMIES)
    .map((e) => ({
      id: e.id,
      name: e.name,
      title: e.title,
      maxHp: e.maxHp,
      tier: e.tier,
      sprite: e.sprite ?? '/assets/enemies/origami_sentinel_v3.webp',
      arenaBg: e.arenaBg ?? '',
      motif: e.motif,
      intents: e.intents.map((it) => ({ ...it })),
      designerNote: '',
    }))
    .sort((a, b) => order[a.tier] - order[b.tier]);
}

export function defaultEventSpecs(): StudioEventSpec[] {
  return EVENTS.map((ev, idx) => ({
    id: ev.id,
    title: ev.title,
    subtitle: ev.subtitle,
    code: ev.code ?? `EV-${String(idx + 1).padStart(2, '0')}`,
    accentColor: ev.accentColor ?? '#E04832',
    backdrop: ev.backdrop ?? '/assets/bg/room_hub_corridor.webp',
    body: ev.body,
    choices: ev.choices.map((c) => ({ ...c })),
    chainOnly: ev.chainOnly,
    chainSeries: ev.chainSeries,
    chainChapter: ev.chainChapter,
    minAct: ev.minAct,
    miniGame: ev.miniGame,
    stages: ev.stages,
    designerNote: '',
  }));
}

export function StudioEnemiesTab({
  enemies,
  baselineMap,
  selectedId,
  onSelect,
  onChange,
  onAddDraft,
  onDeleteDraft,
  onTestBattle,
}: {
  enemies: StudioEnemySpec[];
  baselineMap: Map<string, StudioEnemySpec>;
  selectedId: string;
  onSelect: (id: string) => void;
  onChange: (next: StudioEnemySpec) => void;
  onAddDraft: () => void;
  onDeleteDraft: (id: string) => void;
  onTestBattle: (enemy: StudioEnemySpec) => void;
}) {
  const [tierFilter, setTierFilter] = useState<'all' | EnemyDef['tier']>('all');
  const [q, setQ] = useState('');

  const filtered = enemies.filter((e) => {
    if (tierFilter !== 'all' && e.tier !== tierFilter) return false;
    if (q.trim()) {
      const low = q.trim().toLowerCase();
      return (
        e.name.toLowerCase().includes(low) ||
        e.id.toLowerCase().includes(low) ||
        e.title.toLowerCase().includes(low)
      );
    }
    return true;
  });

  const sel = enemies.find((e) => e.id === selectedId) ?? filtered[0] ?? enemies[0];
  const base = sel ? baselineMap.get(sel.id) : undefined;
  const stageBg = sel
    ? sel.arenaBg ||
      resolveStageBackground(
        sel.tier === 'boss' ? 'boss' : sel.tier === 'elite' ? 'elite' : 'battle',
        [sel.id]
      )
    : '/assets/bg/arena_sky_atrium.webp';

  const patch = (p: Partial<StudioEnemySpec>) => {
    if (!sel) return;
    onChange({ ...sel, ...p });
  };

  const updateIntent = (idx: number, p: Partial<EnemyIntent>) => {
    if (!sel) return;
    const nextIntents = sel.intents.map((it, i) => (i === idx ? { ...it, ...p } : it));
    patch({ intents: nextIntents });
  };

  const moveIntent = (idx: number, dir: -1 | 1) => {
    if (!sel) return;
    const target = idx + dir;
    if (target < 0 || target >= sel.intents.length) return;
    const copy = [...sel.intents];
    [copy[idx], copy[target]] = [copy[target], copy[idx]];
    patch({ intents: copy });
  };

  return (
    <div className="mx-auto grid w-full max-w-[1520px] flex-1 grid-cols-1 gap-4 p-4 md:grid-cols-12">
      {/* Left Enemy List */}
      <aside className="flex max-h-[380px] flex-col gap-2.5 border-[1.4px] border-[#181A1F]/22 bg-[#FFFDF8] p-3.5 md:col-span-3 md:max-h-[calc(100vh-116px)]">
        <div className="flex items-center gap-2">
          <div className="relative flex-1">
            <Search size={14} className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-[#5B606B]" />
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="搜索怪物名 / ID..."
              className="w-full border border-[#181A1F]/25 bg-[#F5EFE0] py-1.5 pl-8 pr-2 text-xs outline-none focus:border-[#2563EB]"
            />
          </div>
          <button
            onClick={onAddDraft}
            className="flex cursor-pointer items-center gap-1 bg-[#1D2026] px-2.5 py-1.5 text-xs font-bold text-[#F0BE00]"
          >
            <Plus size={14} /> 新怪
          </button>
        </div>

        <div className="grid grid-cols-4 gap-1">
          {(['all', 'normal', 'elite', 'boss'] as const).map((t) => (
            <button
              key={t}
              onClick={() => setTierFilter(t)}
              className={`cursor-pointer border py-1 text-[10.5px] font-black ${
                tierFilter === t
                  ? 'border-[#181A1F] bg-[#181A1F] text-[#F0BE00]'
                  : 'border-[#181A1F]/20 bg-[#FAF6EC] text-[#4A4F5A]'
              }`}
            >
              {t === 'all' ? '全部' : TIER_BADGE[t].label}
            </button>
          ))}
        </div>

        <div className="flex-1 space-y-1.5 overflow-y-auto pr-1">
          {filtered.map((e) => {
            const active = e.id === sel?.id;
            const mod = isEnemyModified(e, baselineMap);
            const badge = TIER_BADGE[e.tier];
            return (
              <button
                key={e.id}
                onClick={() => onSelect(e.id)}
                className={`flex w-full cursor-pointer items-center justify-between gap-2 border px-2.5 py-2 text-left transition-colors ${
                  active
                    ? 'border-[#181A1F] bg-[#FEF9C3]'
                    : 'border-[#181A1F]/16 bg-[#FAF6EC] hover:border-[#181A1F]/50'
                }`}
              >
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5">
                    <span
                      className="px-1.5 py-0.5 font-mono-ui text-[9px] font-black"
                      style={{ backgroundColor: badge.bg, color: badge.color }}
                    >
                      {badge.label}
                    </span>
                    <span className="truncate text-xs font-black text-[#181A1F]">{e.name}</span>
                    {mod && <span className="h-2 w-2 shrink-0 rounded-full bg-[#E04832]" />}
                  </div>
                  <div className="mt-0.5 truncate font-mono-ui text-[10px] text-[#5B606B]">
                    HP {e.maxHp} · {e.intents.length} 段意图 · {e.id}
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </aside>

      {/* Center Enemy Editor */}
      {sel && (
        <section className="flex flex-col gap-4 border-[1.4px] border-[#181A1F]/22 bg-[#FFFDF8] p-5 md:col-span-5 md:max-h-[calc(100vh-116px)] md:overflow-y-auto">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#181A1F]/14 pb-3">
            <div>
              <span className="font-mono-ui text-[10px] font-bold text-[#5B606B]">{sel.id}</span>
              <h2 className="text-xl font-black">{sel.name}</h2>
            </div>
            <div className="flex items-center gap-2">
              {base && isEnemyModified(sel, baselineMap) && (
                <button
                  onClick={() => onChange({ ...base, intents: base.intents.map((i) => ({ ...i })) })}
                  className="flex cursor-pointer items-center gap-1 border border-[#181A1F]/30 px-2.5 py-1 text-[11px] font-bold"
                >
                  <RotateCcw size={12} /> 还原
                </button>
              )}
              {sel.isDraft && (
                <button
                  onClick={() => onDeleteDraft(sel.id)}
                  className="flex cursor-pointer items-center gap-1 border border-[#E04832] px-2.5 py-1 text-[11px] font-bold text-[#E04832]"
                >
                  <Trash2 size={12} /> 删除草稿
                </button>
              )}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 text-xs">
            <label className="flex flex-col gap-1 font-bold">
              名称
              <input
                value={sel.name}
                onChange={(e) => patch({ name: e.target.value })}
                className="border border-[#181A1F]/30 bg-[#FAF6EC] px-2.5 py-1.5 font-bold outline-none focus:border-[#2563EB]"
              />
            </label>
            <label className="flex flex-col gap-1 font-bold">
              头衔 / 副标题
              <input
                value={sel.title}
                onChange={(e) => patch({ title: e.target.value })}
                className="border border-[#181A1F]/30 bg-[#FAF6EC] px-2.5 py-1.5 outline-none focus:border-[#2563EB]"
              />
            </label>
            <label className="flex flex-col gap-1 font-bold">
              层级 (Tier)
              <select
                value={sel.tier}
                onChange={(e) => patch({ tier: e.target.value as EnemyDef['tier'] })}
                className="border border-[#181A1F]/30 bg-[#FAF6EC] px-2.5 py-1.5 font-bold outline-none"
              >
                <option value="normal">普通小怪 (normal)</option>
                <option value="elite">红队精英 (elite)</option>
                <option value="boss">终极首领 (boss)</option>
              </select>
            </label>
            <label className="flex flex-col gap-1 font-bold">
              最大生命值 (HP)
              <input
                type="number"
                min={1}
                value={sel.maxHp}
                onChange={(e) => patch({ maxHp: Math.max(1, Number(e.target.value) || 1) })}
                className="border border-[#181A1F]/30 bg-[#FAF6EC] px-2.5 py-1.5 font-display text-sm font-bold outline-none focus:border-[#2563EB]"
              />
            </label>
            <label className="col-span-2 flex flex-col gap-1 font-bold">
              怪物立绘素材
              <select
                value={sel.sprite}
                onChange={(e) => patch({ sprite: e.target.value })}
                className="border border-[#181A1F]/30 bg-[#FAF6EC] px-2.5 py-1.5 outline-none"
              >
                {AVAILABLE_ENEMY_SPRITES.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </label>
            <label className="col-span-2 flex flex-col gap-1 font-bold">
              专属舞台背景（BOSS 房间生效）
              <select
                value={sel.arenaBg}
                onChange={(e) => patch({ arenaBg: e.target.value })}
                className="border border-[#181A1F]/30 bg-[#FAF6EC] px-2.5 py-1.5 outline-none"
              >
                {AVAILABLE_STAGE_BGS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </label>
          </div>

          {/* Intent Rotation Editor */}
          <div className="space-y-2 border-t border-[#181A1F]/14 pt-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-black tracking-wider">
                意图行动循环 ({sel.intents.length} 回合周期)
              </span>
              <button
                onClick={() =>
                  patch({
                    intents: [...sel.intents, { type: 'attack', value: 10, label: '新意图攻击' }],
                  })
                }
                className="flex cursor-pointer items-center gap-1 bg-[#181A1F] px-2.5 py-1 text-[11px] font-bold text-[#F0BE00]"
              >
                <Plus size={12} /> 添加意图
              </button>
            </div>

            {sel.intents.map((it, idx) => (
              <div
                key={idx}
                className="space-y-2 border border-[#181A1F]/22 bg-[#FAF6EC] p-3 text-xs"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="bg-[#181A1F] px-2 py-0.5 font-mono-ui text-[10px] font-bold text-[#F0BE00]">
                    STEP {idx + 1}
                  </span>
                  <div className="flex items-center gap-1">
                    <button
                      onClick={() => moveIntent(idx, -1)}
                      className="cursor-pointer border border-[#181A1F]/25 bg-[#FFFDF8] p-1 hover:bg-[#FEF9C3]"
                      title="上移"
                    >
                      <ArrowUp size={12} />
                    </button>
                    <button
                      onClick={() => moveIntent(idx, 1)}
                      className="cursor-pointer border border-[#181A1F]/25 bg-[#FFFDF8] p-1 hover:bg-[#FEF9C3]"
                      title="下移"
                    >
                      <ArrowDown size={12} />
                    </button>
                    {sel.intents.length > 1 && (
                      <button
                        onClick={() =>
                          patch({ intents: sel.intents.filter((_, i) => i !== idx) })
                        }
                        className="cursor-pointer border border-[#E04832]/40 bg-[#FFF5F3] p-1 text-[#E04832]"
                        title="删除意图"
                      >
                        <Trash2 size={12} />
                      </button>
                    )}
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <label className="flex flex-col gap-0.5 font-bold">
                    类型
                    <select
                      value={it.type}
                      onChange={(e) =>
                        updateIntent(idx, { type: e.target.value as EnemyIntent['type'] })
                      }
                      className="border border-[#181A1F]/25 bg-[#FFFDF8] px-2 py-1"
                    >
                      {INTENT_TYPES.map((t) => (
                        <option key={t.value} value={t.value}>
                          {t.label}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label className="flex flex-col gap-0.5 font-bold">
                    招式名
                    <input
                      value={it.label}
                      onChange={(e) => updateIntent(idx, { label: e.target.value })}
                      className="border border-[#181A1F]/25 bg-[#FFFDF8] px-2 py-1"
                    />
                  </label>
                  <label className="flex flex-col gap-0.5 font-bold">
                    主数值 (伤害/护甲/层数)
                    <input
                      type="number"
                      value={it.value}
                      onChange={(e) => updateIntent(idx, { value: Number(e.target.value) || 0 })}
                      className="border border-[#181A1F]/25 bg-[#FFFDF8] px-2 py-1 font-mono-ui font-bold"
                    />
                  </label>
                  {it.type === 'multi_attack' && (
                    <label className="flex flex-col gap-0.5 font-bold">
                      连击段数 (times)
                      <input
                        type="number"
                        min={2}
                        value={it.times ?? 2}
                        onChange={(e) =>
                          updateIntent(idx, { times: Math.max(1, Number(e.target.value) || 2) })
                        }
                        className="border border-[#181A1F]/25 bg-[#FFFDF8] px-2 py-1 font-mono-ui font-bold"
                      />
                    </label>
                  )}
                  {(it.type === 'attack_defend' ||
                    it.type === 'overclock' ||
                    it.type === 'throttle') && (
                    <label className="flex flex-col gap-0.5 font-bold">
                      副数值 (护甲 / 附带伤害)
                      <input
                        type="number"
                        value={it.secondaryValue ?? 0}
                        onChange={(e) =>
                          updateIntent(idx, { secondaryValue: Number(e.target.value) || 0 })
                        }
                        className="border border-[#181A1F]/25 bg-[#FFFDF8] px-2 py-1 font-mono-ui font-bold"
                      />
                    </label>
                  )}
                  {it.type === 'inject_status' && (
                    <label className="flex flex-col gap-0.5 font-bold">
                      注入干扰牌
                      <select
                        value={it.statusCardId ?? 'hallucination_noise'}
                        onChange={(e) => updateIntent(idx, { statusCardId: e.target.value })}
                        className="border border-[#181A1F]/25 bg-[#FFFDF8] px-2 py-1"
                      >
                        <option value="hallucination_noise">噪音</option>
                        <option value="rate_limit_block">限流阻塞</option>
                        <option value="ds_busy_token">服务器繁忙</option>
                        <option value="popup_ad_token">自动回复弹窗</option>
                        <option value="glue_pizza_token">胶水披萨</option>
                        <option value="blackwall_shard_token">黑墙残片</option>
                      </select>
                    </label>
                  )}
                </div>
              </div>
            ))}
          </div>

          <label className="flex flex-col gap-1 text-xs font-bold">
            <span className="text-[#B45309]">给 AI 同步底层机制时的备注（可选）</span>
            <input
              value={sel.designerNote}
              onChange={(e) => patch({ designerNote: e.target.value })}
              placeholder="例如：希望增加二阶段机制、或调整掉落权重..."
              className="border border-[#F0BE00] bg-[#FEFCE8] px-3 py-2 text-xs outline-none"
            />
          </label>
        </section>
      )}

      {/* Right Live Stage Preview + One-Click Playable Battle Sandbox */}
      {sel && (
        <aside className="flex flex-col gap-4 border-[1.4px] border-[#181A1F]/22 bg-[#FFFDF8] p-4 md:col-span-4 md:max-h-[calc(100vh-116px)] md:overflow-y-auto">
          <div className="flex items-center justify-between">
            <span className="font-mono-ui text-[10px] font-bold tracking-[0.16em] text-[#5B606B]">
              STAGE PREVIEW // 实机舞台预览
            </span>
            <button
              onClick={() => onTestBattle(sel)}
              className="flex cursor-pointer items-center gap-1.5 bg-[#E04832] px-3.5 py-1.5 text-xs font-black text-[#FFFFFF] shadow-xs transition-transform hover:-translate-y-0.5"
            >
              <Play size={13} className="fill-current" /> 立即实战测试
            </button>
          </div>

          <div className="relative h-[260px] w-full overflow-hidden border-[1.6px] border-[#181A1F] bg-[#F5EFE0]">
            <img src={stageBg} alt="" className="h-full w-full object-cover" />
            <div className="absolute inset-0 flex flex-col items-center justify-center p-4">
              <div className="mb-1 flex items-center gap-1.5 bg-[#181A1F] px-2.5 py-0.5 font-mono-ui text-[10px] font-bold text-[#F0BE00]">
                <span>{TIER_BADGE[sel.tier].label}</span>
                <span>·</span>
                <span>HP {sel.maxHp}</span>
              </div>
              <img
                src={sel.sprite}
                alt={sel.name}
                className="max-h-[190px] w-auto object-contain drop-shadow-[0_14px_22px_rgba(24,26,31,0.3)]"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <div className="font-mono-ui text-[10px] font-bold tracking-[0.14em] text-[#5B606B]">
              INTENT SEQUENCE // 回合行动序列
            </div>
            {sel.intents.map((it, i) => (
              <div
                key={i}
                className="flex items-center justify-between border border-[#181A1F]/16 bg-[#FAF6EC] px-3 py-2 text-xs"
              >
                <span className="font-bold text-[#181A1F]">
                  #{i + 1} {it.label}
                </span>
                <span className="font-mono-ui text-[10.5px] font-bold text-[#E04832]">
                  {it.type} ({it.value}
                  {it.times ? `×${it.times}` : ''}
                  {it.secondaryValue ? ` / ${it.secondaryValue}` : ''})
                </span>
              </div>
            ))}
          </div>
        </aside>
      )}
    </div>
  );
}

export function StudioEventsTab({
  events,
  baselineMap,
  selectedId,
  onSelect,
  onChange,
  onAddDraft,
  onDeleteDraft,
  onPreviewEvent,
}: {
  events: StudioEventSpec[];
  baselineMap: Map<string, StudioEventSpec>;
  selectedId: string;
  onSelect: (id: string) => void;
  onChange: (next: StudioEventSpec) => void;
  onAddDraft: () => void;
  onDeleteDraft: (id: string) => void;
  onPreviewEvent: (ev: StudioEventSpec) => void;
}) {
  const sel = events.find((e) => e.id === selectedId) ?? events[0];
  const base = sel ? baselineMap.get(sel.id) : undefined;
  const allCardOptions = Object.values(CARDS);

  const patch = (p: Partial<StudioEventSpec>) => {
    if (!sel) return;
    onChange({ ...sel, ...p });
  };

  const updateChoice = (idx: number, p: Partial<EventChoice>) => {
    if (!sel) return;
    patch({
      choices: sel.choices.map((c, i) => (i === idx ? { ...c, ...p } : c)),
    });
  };

  return (
    <div className="mx-auto grid w-full max-w-[1520px] flex-1 grid-cols-1 gap-4 p-4 md:grid-cols-12">
      {/* Left Event List */}
      <aside className="flex max-h-[380px] flex-col gap-2.5 border-[1.4px] border-[#181A1F]/22 bg-[#FFFDF8] p-3.5 md:col-span-3 md:max-h-[calc(100vh-116px)]">
        <div className="flex items-center justify-between">
          <span className="text-xs font-black tracking-wider">随机事件库 ({events.length})</span>
          <button
            onClick={onAddDraft}
            className="flex cursor-pointer items-center gap-1 bg-[#1D2026] px-2.5 py-1 text-xs font-bold text-[#F0BE00]"
          >
            <Plus size={13} /> 新事件
          </button>
        </div>
        <div className="flex-1 space-y-1.5 overflow-y-auto pr-1">
          {events.map((ev) => {
            const active = ev.id === sel?.id;
            const mod = isEventModified(ev, baselineMap);
            return (
              <button
                key={ev.id}
                onClick={() => onSelect(ev.id)}
                className={`flex w-full cursor-pointer items-center justify-between gap-2 border px-2.5 py-2 text-left ${
                  active
                    ? 'border-[#181A1F] bg-[#FEF9C3]'
                    : 'border-[#181A1F]/16 bg-[#FAF6EC] hover:border-[#181A1F]/50'
                }`}
              >
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5">
                    <span className="bg-[#181A1F] px-1.5 py-0.5 font-mono-ui text-[9px] font-bold text-[#F0BE00]">
                      {ev.code}
                    </span>
                    <span className="truncate text-xs font-black text-[#181A1F]">{ev.title}</span>
                    {mod && <span className="h-2 w-2 shrink-0 rounded-full bg-[#E04832]" />}
                  </div>
                  <div className="mt-0.5 flex flex-wrap items-center gap-1 font-mono-ui text-[9.5px] text-[#5B606B]">
                    <span>{ev.choices.length} 项</span>
                    {ev.chainSeries && (
                      <span className="bg-[#7C3AED] px-1 py-[0.5px] text-[8.5px] font-bold text-white">
                        链 {ev.chainChapter ?? 1}/3
                      </span>
                    )}
                    {ev.miniGame && (
                      <span className="bg-[#0284C7] px-1 py-[0.5px] text-[8.5px] font-bold text-white">
                        小游戏
                      </span>
                    )}
                    {ev.stages && (
                      <span className="bg-[#D97706] px-1 py-[0.5px] text-[8.5px] font-bold text-white">
                        多阶段
                      </span>
                    )}
                    {ev.minAct && ev.minAct > 1 && (
                      <span className="bg-[#181A1F] px-1 py-[0.5px] text-[8.5px] font-bold text-[#F0BE00]">
                        Act {ev.minAct}+
                      </span>
                    )}
                    <span className="truncate">· {ev.id}</span>
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </aside>

      {/* Center + Right Event Editor */}
      {sel && (
        <section className="flex flex-col gap-4 border-[1.4px] border-[#181A1F]/22 bg-[#FFFDF8] p-5 md:col-span-9 md:max-h-[calc(100vh-116px)] md:overflow-y-auto">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#181A1F]/14 pb-3">
            <div>
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="font-mono-ui text-[10px] font-bold text-[#5B606B]">{sel.id}</span>
                {sel.chainSeries && (
                  <span className="bg-[#7C3AED] px-1.5 py-0.5 font-mono-ui text-[9px] font-bold text-white">
                    事件链 · {sel.chainSeries} ({sel.chainChapter ?? 1}/3)
                  </span>
                )}
                {sel.miniGame && (
                  <span className="bg-[#0284C7] px-1.5 py-0.5 font-mono-ui text-[9px] font-bold text-white">
                    小游戏 · {sel.miniGame}
                  </span>
                )}
                {sel.stages && (
                  <span className="bg-[#D97706] px-1.5 py-0.5 font-mono-ui text-[9px] font-bold text-white">
                    多阶段 ({Object.keys(sel.stages).length} 后续阶段)
                  </span>
                )}
                {sel.minAct && sel.minAct > 1 && (
                  <span className="bg-[#181A1F] px-1.5 py-0.5 font-mono-ui text-[9px] font-bold text-[#F0BE00]">
                    Act {sel.minAct}+
                  </span>
                )}
              </div>
              <h2 className="text-xl font-black">{sel.title}</h2>
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={() => onPreviewEvent(sel)}
                className="flex cursor-pointer items-center gap-1.5 bg-[#0284C7] px-4 py-1.5 text-xs font-black text-[#FFFFFF]"
              >
                <Play size={13} className="fill-current" /> 实机预览该事件界面
              </button>
              {base && isEventModified(sel, baselineMap) && (
                <button
                  onClick={() => onChange({ ...base, choices: base.choices.map((c) => ({ ...c })) })}
                  className="flex cursor-pointer items-center gap-1 border border-[#181A1F]/30 px-2.5 py-1.5 text-xs font-bold"
                >
                  <RotateCcw size={12} /> 还原
                </button>
              )}
              {sel.isDraft && (
                <button
                  onClick={() => onDeleteDraft(sel.id)}
                  className="flex cursor-pointer items-center gap-1 border border-[#E04832] px-2.5 py-1.5 text-xs font-bold text-[#E04832]"
                >
                  <Trash2 size={12} /> 删除草稿
                </button>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 text-xs sm:grid-cols-3">
            <label className="flex flex-col gap-1 font-bold">
              事件标题
              <input
                value={sel.title}
                onChange={(e) => patch({ title: e.target.value })}
                className="border border-[#181A1F]/30 bg-[#FAF6EC] px-2.5 py-1.5 font-bold"
              />
            </label>
            <label className="flex flex-col gap-1 font-bold">
              英文副标题
              <input
                value={sel.subtitle}
                onChange={(e) => patch({ subtitle: e.target.value })}
                className="border border-[#181A1F]/30 bg-[#FAF6EC] px-2.5 py-1.5 font-mono-ui"
              />
            </label>
            <label className="flex flex-col gap-1 font-bold">
              事件场景配图
              <select
                value={sel.backdrop}
                onChange={(e) => patch({ backdrop: e.target.value })}
                className="border border-[#181A1F]/30 bg-[#FAF6EC] px-2.5 py-1.5"
              >
                {AVAILABLE_STAGE_BGS.filter((b) => b.value).map((b) => (
                  <option key={b.value} value={b.value}>
                    {b.label}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <label className="flex flex-col gap-1 text-xs font-bold">
            事件剧情正文
            <textarea
              rows={3}
              value={sel.body}
              onChange={(e) => patch({ body: e.target.value })}
              className="border border-[#181A1F]/30 bg-[#FAF6EC] p-2.5 text-sm leading-relaxed outline-none focus:border-[#2563EB]"
            />
          </label>

          {/* Choices Editor */}
          <div className="space-y-3 border-t border-[#181A1F]/14 pt-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-black tracking-wider">
                事件选项配置 ({sel.choices.length})
              </span>
              <button
                onClick={() =>
                  patch({
                    choices: [
                      ...sel.choices,
                      {
                        id: `ch_${Date.now().toString(36).slice(-3)}`,
                        label: '新选项',
                        detail: '获得 30 金币',
                        outcomeText: '执行完毕。',
                        goldDelta: 30,
                      },
                    ],
                  })
                }
                className="flex cursor-pointer items-center gap-1 bg-[#181A1F] px-2.5 py-1 text-[11px] font-bold text-[#F0BE00]"
              >
                <Plus size={12} /> 添加选项
              </button>
            </div>

            {sel.choices.map((ch, idx) => (
              <div
                key={ch.id}
                className="space-y-2.5 border border-[#181A1F]/22 bg-[#FAF6EC] p-3.5 text-xs"
              >
                <div className="flex items-center justify-between">
                  <span className="bg-[#181A1F] px-2 py-0.5 font-mono-ui text-[10px] font-bold text-[#F0BE00]">
                    OPTION 0{idx + 1}
                  </span>
                  {sel.choices.length > 1 && (
                    <button
                      onClick={() =>
                        patch({ choices: sel.choices.filter((_, i) => i !== idx) })
                      }
                      className="cursor-pointer text-[#E04832] hover:underline"
                    >
                      删除选项
                    </button>
                  )}
                </div>

                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  <label className="flex flex-col gap-0.5 font-bold">
                    选项标题
                    <input
                      value={ch.label}
                      onChange={(e) => updateChoice(idx, { label: e.target.value })}
                      className="border border-[#181A1F]/25 bg-[#FFFDF8] px-2 py-1 font-bold"
                    />
                  </label>
                  <label className="flex flex-col gap-0.5 font-bold">
                    效果摘要说明
                    <input
                      value={ch.detail}
                      onChange={(e) => updateChoice(idx, { detail: e.target.value })}
                      className="border border-[#181A1F]/25 bg-[#FFFDF8] px-2 py-1"
                    />
                  </label>
                  <label className="sm:col-span-2 flex flex-col gap-0.5 font-bold">
                    结算反馈文案
                    <input
                      value={ch.outcomeText}
                      onChange={(e) => updateChoice(idx, { outcomeText: e.target.value })}
                      className="border border-[#181A1F]/25 bg-[#FFFDF8] px-2 py-1"
                    />
                  </label>
                </div>

                <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                  <label className="flex flex-col gap-0.5 font-bold">
                    生命增减 (hpDelta)
                    <input
                      type="number"
                      value={ch.hpDelta ?? 0}
                      onChange={(e) =>
                        updateChoice(idx, { hpDelta: Number(e.target.value) || undefined })
                      }
                      className="border border-[#181A1F]/25 bg-[#FFFDF8] px-2 py-1 font-mono-ui"
                    />
                  </label>
                  <label className="flex flex-col gap-0.5 font-bold">
                    最大生命增减
                    <input
                      type="number"
                      value={ch.maxHpDelta ?? 0}
                      onChange={(e) =>
                        updateChoice(idx, { maxHpDelta: Number(e.target.value) || undefined })
                      }
                      className="border border-[#181A1F]/25 bg-[#FFFDF8] px-2 py-1 font-mono-ui"
                    />
                  </label>
                  <label className="flex flex-col gap-0.5 font-bold">
                    金币增减 (goldDelta)
                    <input
                      type="number"
                      value={ch.goldDelta ?? 0}
                      onChange={(e) =>
                        updateChoice(idx, { goldDelta: Number(e.target.value) || undefined })
                      }
                      className="border border-[#181A1F]/25 bg-[#FFFDF8] px-2 py-1 font-mono-ui"
                    />
                  </label>
                  <label className="flex flex-col gap-0.5 font-bold">
                    获赠卡牌
                    <select
                      value={ch.addCardId ?? ''}
                      onChange={(e) =>
                        updateChoice(idx, { addCardId: e.target.value || undefined })
                      }
                      className="border border-[#181A1F]/25 bg-[#FFFDF8] px-2 py-1"
                    >
                      <option value="">（无）</option>
                      {allCardOptions.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.name} ({c.id})
                        </option>
                      ))}
                    </select>
                  </label>
                </div>

                <div className="flex flex-wrap gap-4 pt-1">
                  <label className="flex cursor-pointer items-center gap-1.5 font-bold">
                    <input
                      type="checkbox"
                      checked={Boolean(ch.upgradeRandomCard)}
                      onChange={(e) =>
                        updateChoice(idx, { upgradeRandomCard: e.target.checked || undefined })
                      }
                    />
                    随机精炼 1 牌
                  </label>
                  <label className="flex cursor-pointer items-center gap-1.5 font-bold">
                    <input
                      type="checkbox"
                      checked={Boolean(ch.addRandomRelic)}
                      onChange={(e) =>
                        updateChoice(idx, { addRandomRelic: e.target.checked || undefined })
                      }
                    />
                    获得随机插件
                  </label>
                  <label className="flex cursor-pointer items-center gap-1.5 font-bold">
                    <input
                      type="checkbox"
                      checked={Boolean(ch.removeRandomBasicCard)}
                      onChange={(e) =>
                        updateChoice(idx, { removeRandomBasicCard: e.target.checked || undefined })
                      }
                    />
                    移除 1 张基础牌
                  </label>
                  <label className="flex cursor-pointer items-center gap-1.5 font-bold">
                    <input
                      type="checkbox"
                      checked={Boolean(ch.transformRandomBasicCard)}
                      onChange={(e) =>
                        updateChoice(idx, {
                          transformRandomBasicCard: e.target.checked || undefined,
                        })
                      }
                    />
                    变形 1 张基础牌
                  </label>
                </div>
              </div>
            ))}
          </div>

          <label className="flex flex-col gap-1 text-xs font-bold">
            <span className="text-[#B45309]">给 AI 同步时的备注（可选）</span>
            <input
              value={sel.designerNote}
              onChange={(e) => patch({ designerNote: e.target.value })}
              placeholder="例如：想要更复杂的分支判定或专属插画..."
              className="border border-[#F0BE00] bg-[#FEFCE8] px-3 py-2 text-xs outline-none"
            />
          </label>
        </section>
      )}
    </div>
  );
}
