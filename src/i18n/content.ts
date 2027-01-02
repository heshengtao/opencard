import { formatCardDescriptionWithAffixes } from '../engine/data/affixes';
import { CARDS, getCardDef } from '../engine/data/cards';
import { buildCustomGptCardText } from '../engine/data/gptCards';
import { buildHardcoverSummaryMeta } from '../engine/claudeMechanics';
import { getAncientPioneerDef, getCheckpointOptionDef } from '../engine/data/checkpoints';
import { ENEMIES, SUMMON_ENEMIES } from '../engine/data/enemies';
import { getEventDef } from '../engine/data/events';
import { KEYWORDS } from '../engine/data/keywords';
import type { KeywordDef } from '../engine/data/keywords';
import { getRelicDef } from '../engine/data/relics';
import type {
  AncientPioneerId,
  EnemyDef,
  MapNodeType,
  ResolvedCard,
} from '../engine/types';
import {
  DEFAULT_LOCALE,
  MAP_LABEL_ZH,
  getContentPack,
  localizeEnemy,
  localizeKeyword,
} from './index';
import type { Locale } from './types';
import { registerContentRuntime } from './contentRuntime';

/**
 * Content-aware localization + data getters.
 *
 * This module pulls in the full card / event / enemy / relic databases, so it
 * is imported by the on-demand game bundle (and test setup) rather than by the
 * entry bundle. On load it registers itself into the lightweight i18n core.
 */

export function localizeResolvedCard(card: ResolvedCard, locale: Locale): ResolvedCard {
  if (card.customGpt) {
    const customText = buildCustomGptCardText(card.customGpt, locale === 'en' ? 'en' : 'zh-CN');
    return {
      ...card,
      name: customText.name,
      description: formatCardDescriptionWithAffixes(customText.description, {
        affixes: card.affixes,
        effects: card.effects,
        locale,
      }),
    };
  }
  if (card.defId === 'claude_hardcover_summary' && (card.summaryPages ?? 0) > 0) {
    const meta = buildHardcoverSummaryMeta(
      card.summaryPages ?? 1,
      Boolean(card.summaryDouble),
      locale === 'en' ? 'en' : 'zh-CN'
    );
    return {
      ...card,
      name: meta.name,
      description: formatCardDescriptionWithAffixes(meta.description, {
        affixes: card.affixes,
        effects: card.effects,
        locale,
      }),
    };
  }
  const pack = getContentPack(locale);
  const tr = pack?.cards[card.defId];
  if (!tr) return card;
  const rawDesc = card.upgraded ? (tr.upgradeDescription ?? tr.description) : tr.description;
  return {
    ...card,
    name: card.upgraded ? (tr.upgradeName ?? `${tr.name}+`) : tr.name,
    description: formatCardDescriptionWithAffixes(rawDesc, {
      affixes: card.affixes,
      effects: card.effects,
      locale,
    }),
  };
}

export function getLocalizedKeywords(locale: Locale): KeywordDef[] {
  if (locale === DEFAULT_LOCALE) return KEYWORDS;
  return KEYWORDS.map((kw) => localizeKeyword(kw, locale));
}

function translateZhCardName(zhName: string, locale: Locale): string {
  const pack = getContentPack(locale);
  if (!pack) return zhName;
  const matched = Object.values(CARDS).find(
    (c) => c.name === zhName || c.upgrade?.name === zhName
  );
  if (!matched) return zhName;
  const tr = pack.cards[matched.id];
  if (!tr) return zhName;
  return matched.upgrade?.name === zhName ? (tr.upgradeName ?? `${tr.name}+`) : tr.name;
}

/**
 * Lightweight display-layer localization for floating battle popups emitted by `battle.ts`,
 * keeping the deterministic engine pure & locale-independent.
 */
export function localizeCombatPopup(text: string, locale: Locale): string {
  if (locale === DEFAULT_LOCALE) return text;
  if (locale !== 'en') return text;

  const exact: Record<string, string> = {
    '⚡触电 护甲-50%': '⚡Shock: Armor -50%',
    '❄️冰冻 -50%': '❄️Freeze: Damage -50%',
    '🔥过热 +50%': '🔥Overheat: Damage Taken +50%',
    '☣️效果丢失': '☣️Effect Lost!',
    '护栏抵消！': 'Guardrail Negated!',
    '开源权重 +1算力': 'Open Weights +1E',
    '拥堵套利爆发！': 'Busy Arbitrage!',
    '手牌无繁忙牌': 'No Busy in Hand',
    '刷榜斩杀回充！': 'Kill Refund!',
    '未找到服务器繁忙': 'No Server Busy Found',
    '无剩余算力': 'No Compute Left',
    '本回合 1 费牌全 0 费！': '1-Cost → 0 This Turn!',
    '热重载连抽就绪！': 'Hot-Reload Ready!',
    '疯狂续写就绪！': 'Continuation Ready!',
    '下张牌 0 费且双发！': 'Next Card 0-Cost & 2×!',
    '全手牌本回合常驻': 'Hand Pinned This Turn',
    'R1-Zero 涌现激活！': 'R1-Zero Emergent!',
    '极速零费流就绪': 'Zero Surge Ready',
    '白嫖永动机就绪': 'Free-Tier Perpetual!',
    '高并发风暴就绪': 'Traffic Storm Ready',
    '全网挤瘫就绪': 'Peak Meltdown Ready',
    '宕机警告就绪': 'Outage Alert Ready',
    '雷霆消灭！': 'ELIMINATED!',
    'BOSS 免疫即死': 'BOSS Immune!',
    '深海共鸣就绪！': 'Abyssal Echo Ready!',
    '无限续饭激活！': 'Rice Buffet Active!',
    '开源奇点激活！': 'Open Singularity!',
    '反思回手 0费！': 'Reflected (0-Cost)!',
    '手牌无 0 费牌': 'No 0-Cost in Hand',
    '护甲全部留存': 'Keep All Armor',
    '护甲留存 50%': 'Keep 50% Armor',
    '深思进度跨回合累积！': 'Deep Thought Persists!',
    '深思计数持续 2 回合！': 'Deep Thought Lasts 2 Turns!',
    '不间断电源救场！': 'UPS Saved You!',
    '冷存电容 +3护甲': 'Archive Cell +3 Armor',
    '热插拔调试 全5伤/+1抽': 'Debugger 5 AoE / +1D',
    '429 缓冲垫 +6护甲': '429 Cushion +6 Armor',
    '护栏模组 +6护甲/+1抽': 'Guardrail +6 Armor/+1D',
    '审稿人认可 +4伤': 'Reviewer +4 Dmg',
    '大铁盆饭勺 +1抽': 'Ladle +1 Draw',
    '强行圆场 +6护甲/+1抽': 'Citation +6 Armor/+1D',
    '节拍器 +1算力/+1抽': 'Metronome +1E/+1D',
    '断点续传 +5护甲': 'Anchor +5 Armor',
    '低温度采样 +5护甲': 'Low-Temp +5 Armor',
    'AGI 奇点激活！': 'AGI Singularity ON!',
    '开源分叉宇宙激活！': 'Forked Multiverse ON!',
    '无限额度：全牌 0 费！': 'All Cards Cost 0!',
    '冷启动 1 HP！': 'Cold-Start 1 HP!',
    '图灵停机·免疫攻击！': 'Turing Halt: Attack Immune!',
    '零样本暴击 ×2！': 'Zero-Shot Crit ×2!',
    '多头异构 +1抽！': 'Multi-Head Bonus +1D!',
    '额度账单 · 繁忙+1': 'Billing Receipt: Busy +1',
    '哥德尔交错 +1算力/+1抽': 'Gödel Alternate +1E/+1D',
    'AGI 奇点涌现！': 'AGI Singularity Burst!',
    '分叉副本置入牌顶！': 'Forked Copy Top-Decked!',
    'UPS 备用电源触发！': 'UPS Triggered (Expended)!',
    '高热协议 +1抽': 'High-Heat +1D',
    '零温锁定 +6甲/+1抽': 'Zero-Temp Lock +6A/+1D',
    '疯狂重试 4伤/+3甲': 'Retry Spam 4 Dmg/+3A',
    '推演晶核 +1抽': 'Reasoning Core +1D',
    '开源卷轴 全3伤': 'MIT Scroll 3 AoE',
    '审稿人认可 破甲+10伤': 'Reviewer Pierce +10',
    '首包极速 +8伤': 'TTFT Burst +8',
    '散热片救急 +15甲/+1算力': 'Heatsink Save +15A/+1E',
    '晚高峰限流 +阻塞': 'Peak Queue +Lock',
    '-2 高热': '-2 Overheat',
    '敌方护栏抵消！': 'Enemy Guardrail!',
    '校验破盾·眩晕！': 'Captcha Broken: STUN!',
    '破盾强行唤醒！': 'Armor Broken: AWAKE!',
    '二阶段·晚高峰！': 'Phase 2: Peak Hour!',
    '二阶段·奖励黑客失控！': 'Phase 2: Reward Hacker!',
    '429 限流熔断！': '429 Rate-Limit Trip!',
    '白嫖审计 过载+1': '0-Cost Audit OC+1',
    '流量饥渴 过载+1': 'Traffic Hunger OC+1',
    '显存泄漏 过载+3/手牌上限-1': 'OOM Leak OC+3 / Hand-1',
    '显存黑洞苏醒！': 'OOM Devourer Awake!',
    '眩晕跳过行动': 'Stunned (Skipped)',
    '速度考题达标！碎甲减攻': 'Speed Pass! Broken & Halved',
    '速度考题未过 过载+3': 'Speed Fail! OC +3',
    '爆发考题达标！攻击-10': 'Burst Pass! Atk -10',
    '爆发未过 +2阻塞': 'Burst Fail! +2 Locks',
    '抗压考题达标！自损15': 'Defense Pass! -15 Self',
    '抗压未过！终审连击': 'Defense Fail! Final Salvo',
    '注入裂口 +乱码': 'Noise Injected!',
    '蒙特卡洛推演激活！': 'MCTS Foresight ON!',
    '万亿参数过载激活！': 'Trillion-Param Overload ON!',
    '参数过载 +1算力/+1抽': 'Param Overload +1E/+1D',
    '残差跳连 +2血/+6甲': 'Residual Skip +2HP/+6A',
    '劫争反制 +1抽': 'Ko Fight +1 Draw',
    '误差回传 +1算力/+1抽': 'Error Signal +1E/+1D',
    '停机反噬激活！': 'Halting Reflect ON!',
    '哥德尔交错双发激活！': 'Gödel Double ON!',
    '无限额度 · 全0费！': 'All Cards 0-Cost!',
    'AGI 镜像奇点激活！': 'AGI Mirrors ON!',
    'Git Reset 回滚完成！': 'Turn Rewound!',
    '开源分叉镜像激活！': 'Fork Mirror ON!',
    '蒙特卡洛转化激活！': 'MCTS Convert ON!',
    '高费全降 1 费！': 'All ≥2-Cost → 1!',
    '分叉洗入镜像！': 'Mirror Shuffled!',
    '缺少氧化/还原配对': 'No Oxidize/Reduce Pair',
    '稳定护膜：免疫代价': 'Membrane: Cost Negated',
    '催化不灭：保留 1 层': 'Catalyst Conserved',
    '量子纠错武装': 'Quantum Film Armed',
    '全手牌临时惰性': 'Hand Temp Inert',
    '7:20 时钟排阵！': '7:20 Sorted!',
    '觉醒对话：借用底物就绪': 'Borrow Substrate Ready',
    '绝对零度：受击旁观': 'Zero: Hit-Observe ON',
    '碳基万能骨架激活！': 'Carbon Frame ON!',
    '无限大胃袋：永不弃牌': 'No End-Turn Discard!',
    '自动配平 全10伤': 'Auto-Balance 10 AoE',
    '高压釜烫伤': 'Autoclave Burn',
    '催化永久升格 ×3！': 'Catalyst Upgraded ×3!',
    '代码觉醒：+催化剂': 'Awakened: +Catalyst',
    '空投追加 +1算力': 'Airdrop +1 Compute',
    '通行证 +12 金币': 'Free Pass +12 Gold',
    '吸管 +3护甲': 'Straw +3 Armor',
    '棱镜 +4护甲': 'Prism +4 Armor',
    '反应釜 +6护甲': 'Reactor +6 Armor',
    '不作恶 +1算力/全10伤': 'Plaque +1E / 10 AoE',
    '超新星眩晕！': 'Supernova STUN!',
  };
  if (exact[text]) return exact[text];

  let m: RegExpMatchArray | null;
  if ((m = text.match(/^护甲抵消 (\d+)$/))) return `Blocked ${m[1]}`;
  if ((m = text.match(/^免费狂轰 -(\d+)$/))) return `Free Barrage -${m[1]}`;
  if ((m = text.match(/^免费狂轰 护甲抵消 (\d+)$/))) return `Free Barrage Blocked ${m[1]}`;
  if ((m = text.match(/^涌现轰击 -(\d+)$/))) return `Emergent Ping -${m[1]}`;
  if ((m = text.match(/^涌现轰击 护甲抵消 (\d+)$/))) return `Emergent Ping Blocked ${m[1]}`;
  if ((m = text.match(/^宕机轰击 -(\d+)$/))) return `Outage Blast -${m[1]}`;
  if ((m = text.match(/^宕机轰击 护甲抵消 (\d+)$/))) return `Outage Blast Blocked ${m[1]}`;
  if ((m = text.match(/^满星轰击 -(\d+)$/))) return `Star Barrage -${m[1]}`;
  if ((m = text.match(/^满星轰击 护甲抵消 (\d+)$/))) return `Star Barrage Blocked ${m[1]}`;
  if ((m = text.match(/^开源轰击 -(\d+)$/))) return `Open Barrage -${m[1]}`;
  if ((m = text.match(/^开源轰击 护甲抵消 (\d+)$/))) return `Open Barrage Blocked ${m[1]}`;
  if ((m = text.match(/^高频做市 -(\d+)$/))) return `HF Ping -${m[1]}`;
  if ((m = text.match(/^高频做市 护甲抵消 (\d+)$/))) return `HF Ping Blocked ${m[1]}`;
  if ((m = text.match(/^归档回响 -(\d+)$/))) return `Archive Echo -${m[1]}`;
  if ((m = text.match(/^归档回响 护甲抵消 (\d+)$/))) return `Archive Echo Blocked ${m[1]}`;
  if ((m = text.match(/^梯度轰击 -(\d+)$/))) return `Gradient -${m[1]}`;
  if ((m = text.match(/^梯度轰击 护甲抵消 (\d+)$/))) return `Gradient Blocked ${m[1]}`;
  if ((m = text.match(/^护甲 \+(\d+)$/))) return `Armor +${m[1]}`;
  if ((m = text.match(/^对齐护甲 \+(\d+)$/))) return `Riposte +${m[1]} Armor`;
  if ((m = text.match(/^剪枝护甲 \+(\d+)$/))) return `Prune +${m[1]} Armor`;
  if ((m = text.match(/^开源护甲 \+(\d+)$/))) return `Open Armor +${m[1]}`;
  if ((m = text.match(/^归档回响 \+(\d+)$/))) return `Archive Echo +${m[1]}`;
  if ((m = text.match(/^算力 \+(\d+)$/))) return `Compute +${m[1]}`;
  if ((m = text.match(/^生命 \+(\d+)$/))) return `Heal +${m[1]}`;
  if ((m = text.match(/^联机能力 \+(\d+)$/))) return `Co-op Power +${m[1]}`;
  if ((m = text.match(/^众筹算力 \+(\d+)$/))) return `Crowdfund +${m[1]}E`;
  if ((m = text.match(/^插队成功 \+(\d+)算力$/))) return `Queue Jump +${m[1]}E`;
  if ((m = text.match(/^专家路由 \+(\d+)算力$/))) return `MoE Route +${m[1]}E`;
  if ((m = text.match(/^摇人凑算力 \+(\d+)算力$/))) return `Crowdsource +${m[1]}E`;
  if ((m = text.match(/^深思翻倍 ×(\d+)！$/))) return `Deep Thought ×${m[1]}!`;
  if ((m = text.match(/^卡顿反杀 ×(\d+)！$/))) return `Lag Counter ×${m[1]}!`;
  if ((m = text.match(/^白饭翻倍 \+(\d+)！$/))) return `White Rice Doubled +${m[1]}!`;
  if ((m = text.match(/^护甲留存 (\d+)%$/))) return `Keep ${m[1]}% Armor`;
  if ((m = text.match(/^繁忙 \+(\d+)$/))) return `Busy +${m[1]}`;
  if ((m = text.match(/^白饭 \+(\d+)$/))) return `White Rice +${m[1]}`;
  if ((m = text.match(/^白饭开源 ×(\d+)$/))) return `Open Rice ×${m[1]}`;
  if ((m = text.match(/^共鸣护甲 \+(\d+)$/))) return `Echo Armor +${m[1]}`;
  if ((m = text.match(/^护甲转护栏 \+(\d+)$/))) return `Armor → Guardrail +${m[1]}`;
  if ((m = text.match(/^全手牌减费 \((\d+)\)！$/))) return `All Hand -1 (${m[1]})!`;
  if ((m = text.match(/^归零坍缩 ×(\d+)！$/))) return `Zero Collapse ×${m[1]}!`;
  if ((m = text.match(/^记忆固化 · 上限(\d+)$/))) return `Context Max ${m[1]}`;
  if ((m = text.match(/^复制手牌 ×(\d+)$/))) return `Copied Hand ×${m[1]}`;
  if ((m = text.match(/^归档 (\d+) 张手牌$/))) return `Archived ${m[1]} Card(s)`;
  if ((m = text.match(/^护栏 ([+×]\d+)$/))) return `Guardrail ${m[1]}`;
  if ((m = text.match(/^限伤 ≤(\d+)$/))) return `Cap ≤${m[1]}`;
  if ((m = text.match(/^伤害减半 (\d+)T$/))) return `Halved ${m[1]}T`;
  if ((m = text.match(/^反击 ([+-]\d+)$/))) return `Counter ${m[1]}`;
  if ((m = text.match(/^自动重试 \+(\d+)抽$/))) return `Auto-Retry +${m[1]}D`;
  if ((m = text.match(/^自动重试 \+(\d+)$/))) return `Auto-Retry +${m[1]}`;
  if ((m = text.match(/^回收 0 费牌 ×(\d+)$/))) return `Recalled 0-Cost ×${m[1]}`;
  if ((m = text.match(/^检索 0 费牌 ×(\d+)$/))) return `Fetched 0-Cost ×${m[1]}`;
  if ((m = text.match(/^全部手牌开源 \((\d+)\)！$/))) return `All Hand Open (${m[1]})!`;
  if ((m = text.match(/^0 费牌开源 ×(\d+)$/))) return `0-Cost Open ×${m[1]}`;
  if ((m = text.match(/^全牌库始终开源 \(\+(\d+)\)！$/))) return `Deck Perm Open (+${m[1]})!`;
  if ((m = text.match(/^全非干扰牌始终开源 \(\+(\d+)\)！$/))) return `Non-Errors Perm Open (+${m[1]})!`;
  if ((m = text.match(/^全干扰牌始终开源 \(\+(\d+)\)！$/))) return `Errors Perm Open (+${m[1]})!`;
  if ((m = text.match(/^护栏翻倍 ×(\d+)$/))) return `Guardrail Doubled ×${m[1]}`;
  if ((m = text.match(/^万字长文重放 ×(\d+)！$/))) return `Replayed ×${m[1]} Cards!`;
  if ((m = text.match(/^清理 (\d+) 张干扰$/))) return `Sanitized ${m[1]} Error(s)`;
  if ((m = text.match(/^Root 移除 (\d+) 繁忙 · \+(\d+)算力$/)))
    return `Root Purged ${m[1]} Busy · +${m[2]}E`;
  if ((m = text.match(/^抽牌减费 -(\d+)$/))) return `Draw Discount -${m[1]}`;
  if ((m = text.match(/^下 (\d+) 张牌双发！$/))) return `Next ${m[1]} Cards 2×!`;
  if ((m = text.match(/^开源奇点 \+(\d+)\/开源$/))) return `Singularity +${m[1]}/Open`;
  if ((m = text.match(/^普罗米修斯 \+(\d+)\/开源$/))) return `Prometheus +${m[1]}/Open`;
  if ((m = text.match(/^后台集群 \+(\d+)$/))) return `BG Farm +${m[1]}`;
  if ((m = text.match(/^深夜偷跑 \+(\d+)$/))) return `Midnight GPU +${m[1]}`;
  if ((m = text.match(/^深夜偷跑 全-(\d+)！$/))) return `Midnight GPU -${m[1]} All!`;
  if ((m = text.match(/^零成本推理 \+(\d+)$/))) return `Zero-Cost +${m[1]}`;
  if ((m = text.match(/^免费狂轰 \+(\d+)$/))) return `Free Barrage +${m[1]}`;
  if ((m = text.match(/^免费壁垒 \+(\d+)$/))) return `Free Bastion +${m[1]}`;
  if ((m = text.match(/^白嫖护体 \+(\d+)$/))) return `Free Shield +${m[1]}`;
  if ((m = text.match(/^开源生态 \+(\d+)$/))) return `Open Eco +${m[1]}`;
  if ((m = text.match(/^满星护体 \+(\d+)$/))) return `100K Stars +${m[1]}`;
  if ((m = text.match(/^疯狂重试 \+(\d+)$/))) return `Retry Spam +${m[1]}`;
  if ((m = text.match(/^系统提示常驻 \((\d+)目标\)$/))) return `System Pin (${m[1]} targets)`;
  if ((m = text.match(/^注意力爆发 ×(\d+)！$/))) return `Attention ×${m[1]} 0-Cost!`;
  if ((m = text.match(/^时光回滚 0费×(\d+)$/))) return `Git Reset 0-Cost ×${m[1]}`;
  if ((m = text.match(/^过热散热 暴露\+(\d+)$/))) return `Cooling: Exposed +${m[1]}`;
  if ((m = text.match(/^开源 (.+)$/))) return `Open: ${translateZhCardName(m[1], locale)}`;
  if ((m = text.match(/^0费 (.+)$/))) return `0-Cost: ${translateZhCardName(m[1], locale)}`;
  if ((m = text.match(/^减费 (.+)$/))) return `-1 Cost: ${translateZhCardName(m[1], locale)}`;
  return text;
}

registerContentRuntime({
  localizeResolvedCard,
  localizeCombatPopup,
  getLocalizedKeywords,
  localizeMapNodeLabel(type: MapNodeType, locale: Locale, bossId?: string): string {
    if (type === 'boss' && bossId && ENEMIES[bossId]) {
      return localizeEnemy(ENEMIES[bossId], locale).name;
    }
    const pack = getContentPack(locale);
    if (pack?.mapNodeLabels[type]) return pack.mapNodeLabels[type];
    return MAP_LABEL_ZH[type];
  },
  getCardDef,
  getRelicDef,
  getEnemy: (id: string): EnemyDef | undefined => ENEMIES[id] ?? SUMMON_ENEMIES[id],
  getEventDef,
  getAncientPioneerDef: (id: AncientPioneerId) => getAncientPioneerDef(id),
  getCheckpointOptionDef: (id: string) => getCheckpointOptionDef(id),
});
