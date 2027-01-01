import { createContext, useContext, useEffect, useMemo, useState } from 'react';
import type { ReactNode } from 'react';
import { formatCardDescriptionWithAffixes } from '../engine/data/affixes';
import { CARDS, getCardDef } from '../engine/data/cards';
import { getCharacterDef } from '../engine/data/characters';
import {
  getAncientPioneerDef,
  getCheckpointOptionDef,
} from '../engine/data/checkpoints';
import type {
  AncientPioneerDef,
  CheckpointOptionDef,
} from '../engine/data/checkpoints';
import { ENEMIES, SUMMON_ENEMIES } from '../engine/data/enemies';
import { getEventDef } from '../engine/data/events';
import { KEYWORDS } from '../engine/data/keywords';
import type { KeywordDef } from '../engine/data/keywords';
import { getRelicDef } from '../engine/data/relics';
import { getStorageAdapter } from '../engine/storage';
import type {
  AncientPioneerId,
  CardDef,
  CharacterDef,
  CharacterId,
  EnemyDef,
  EventDef,
  MapNodeType,
  RelicDef,
  ResolvedCard,
} from '../engine/types';
import { DEFAULT_LOCALE, SUPPORTED_LOCALES } from './types';
import type { ContentTranslationPack, Locale, LocaleMeta } from './types';
import { UI_PACKS } from './ui';
import type { UIMessages } from './ui';

export { DEFAULT_LOCALE, SUPPORTED_LOCALES };
export type { Locale, LocaleMeta, UIMessages };

export const LOCALE_STORAGE_KEY = 'opencard_locale_v1';

/**
 * Registry of content translation packs for non-source locales.
 * Source canonical text lives in `src/engine/data/*` (zh-CN).
 * Adding a new language later only requires registering a pack here + in `UI_PACKS` + `SUPPORTED_LOCALES`.
 *
 * Packs are registered lazily (see `ensureContentPack`) so the large English
 * content bundle is only downloaded when the player actually uses English.
 */
const CONTENT_PACKS: Partial<Record<Locale, ContentTranslationPack>> = {};

const CONTENT_PACK_LOADERS: Partial<Record<Locale, () => Promise<{ CONTENT_EN: ContentTranslationPack }>>> = {
  en: () => import('./contentEn'),
};

export function registerContentPack(locale: Locale, pack: ContentTranslationPack): void {
  CONTENT_PACKS[locale] = pack;
}

let pendingContentPackLoad: Promise<void> | null = null;

/** Load + register the content pack for a non-source locale on demand. */
export function ensureContentPack(locale: Locale): Promise<void> {
  if (locale === DEFAULT_LOCALE || CONTENT_PACKS[locale]) return Promise.resolve();
  const loader = CONTENT_PACK_LOADERS[locale];
  if (!loader) return Promise.resolve();
  if (!pendingContentPackLoad) {
    pendingContentPackLoad = loader()
      .then((mod) => {
        registerContentPack(locale, mod.CONTENT_EN);
      })
      .catch(() => {
        // Missing pack: fall back to source text instead of blocking the UI.
      })
      .finally(() => {
        pendingContentPackLoad = null;
      });
  }
  return pendingContentPackLoad;
}

const RELIC_SHORT_TAG_ZH: Record<string, string> = {
  deep_weights: '首回合开源 1 牌 · +1 白饭',
  rice_ladle: '每 2 张白饭 +1 抽牌',
  busy_cushion: '每次繁忙 随机4伤/+3甲',
  retry_router: '首打繁忙 +1抽/+4护甲',
  think_crystal: '深思门槛-1 · 首触发抽1',
  mit_scroll: '每次开源减费 全体 3 伤',
  zero_capacitor: '第 3 张 0 费 +8护甲/全6伤',
  github_sponsor: '首奖必升级+ · 开源≥4回6',
  r1_full_weights: '每回合开源1 · 首回合白饭+',
  peak_hour_cluster: '+1算力/白饭+ · 留3牌阻塞',
  kv_cache: '开局 +8 护甲',
  sandbox_fuse: '开局 1 层护栏',
  batch_bus: '首回合 +2 抽牌',
  arch_seal: '+6上限 · 加史诗/传+3上限',
  cooldown_fan: '战斗胜利恢复 5 生命',
  warmup_script: '首回合首攻 +8 伤害',
  context_bookmark: '开局检索能力牌且 -1 费',
  bounty_crawler: '战后额外 +15 金币',
  tokenizer_quill: '≥2费首打抽1且-1费',
  archive_capacitor: '偶数回合起手来自弃牌堆',
  prompt_metronome: '第 5 牌 +1算力/+1抽',
  reflect_mirror: '常驻受击反弹 3 伤',
  checkpoint_anchor: '回合末最多保留 10 护甲',
  backup_battery: '整局1次免死 回40%血+护栏',
  sft_catalyst: '休整时额外随机精炼 1 牌',
  low_temp_sampler: '首牌同上回合类型 +6甲/+1抽',
  vip_api_key: '集市全场 75 折',
  free_reroll_chip: '重采样免费 · 每场 2 次',
  error_debugger: '首清干扰 +1抽/全5伤',
  weight_duplicator: '拾取复制最高稀有牌',
  guardrail_pack: '护栏抵消 +6甲/+1抽',
  quant_core: '+1 最大算力 · 禁休整',
  overclock_bus: '+2抽 · 抽牌费用随机 0~2',
  truncated_sampler: '全手牌保留 · 基础抽牌-1',
  async_context_box: '+1算力/开源1 · 无金禁删牌',
  reviewer_approval: '首攻破甲+10 · 击杀+2上限',
  salvaged_heatsink: '破50%血+15甲/+1算力',
  golden_citation: '打能力牌 +6甲/+1抽',
};

const MAP_LABEL_ZH: Record<MapNodeType, string> = {
  checkpoint: '模型检查点',
  battle: '评测',
  elite: '红队',
  event: '事件',
  shop: '集市',
  camp: '微调',
  treasure: '补给',
  boss: '终极考核',
};

export function isSupportedLocale(value: string | null | undefined): value is Locale {
  return Boolean(value && SUPPORTED_LOCALES.some((l) => l.id === value));
}

export function loadSavedLocale(): Locale {
  const saved = getStorageAdapter().getItem(LOCALE_STORAGE_KEY);
  if (isSupportedLocale(saved)) return saved;
  return DEFAULT_LOCALE;
}

export function saveLocale(locale: Locale): void {
  getStorageAdapter().setItem(LOCALE_STORAGE_KEY, locale);
}

export function getUIMessages(locale: Locale): UIMessages {
  return UI_PACKS[locale] ?? UI_PACKS[DEFAULT_LOCALE];
}

export function getContentPack(locale: Locale): ContentTranslationPack | null {
  return CONTENT_PACKS[locale] ?? null;
}

export function localizeCardDef(def: CardDef, locale: Locale): CardDef {
  const pack = getContentPack(locale);
  const tr = pack?.cards[def.id];
  if (!tr) return def;
  return {
    ...def,
    name: tr.name,
    description: tr.description,
    upgrade: def.upgrade
      ? {
          ...def.upgrade,
          name: tr.upgradeName ?? `${tr.name}+`,
          description: tr.upgradeDescription ?? tr.description,
        }
      : undefined,
  };
}

export function localizeResolvedCard(card: ResolvedCard, locale: Locale): ResolvedCard {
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

export function localizeKeyword(kw: KeywordDef, locale: Locale): KeywordDef {
  const pack = getContentPack(locale);
  const tr = pack?.keywords[kw.id];
  if (!tr) return kw;
  return {
    ...kw,
    term: tr.term,
    en: tr.en,
    description: tr.description,
  };
}

export function getLocalizedKeywords(locale: Locale): KeywordDef[] {
  if (locale === DEFAULT_LOCALE) return KEYWORDS;
  return KEYWORDS.map((kw) => localizeKeyword(kw, locale));
}

export function localizeRelic(def: RelicDef, locale: Locale): RelicDef {
  const pack = getContentPack(locale);
  const tr = pack?.relics[def.id];
  if (!tr) return def;
  return {
    ...def,
    name: tr.name,
    description: tr.description,
  };
}

export function localizeRelicShortTag(relicId: string, locale: Locale): string {
  const pack = getContentPack(locale);
  if (pack?.relics[relicId]?.shortTag) return pack.relics[relicId].shortTag;
  if (locale === DEFAULT_LOCALE) return RELIC_SHORT_TAG_ZH[relicId] ?? '被动插件';
  return getUIMessages(locale).common.passivePlugin;
}

export function localizeEnemy(def: EnemyDef, locale: Locale): EnemyDef {
  const pack = getContentPack(locale);
  const tr = pack?.enemies[def.id];
  if (!tr) return def;
  return {
    ...def,
    name: tr.name,
    title: tr.title,
    intents: def.intents.map((intent, i) => ({
      ...intent,
      label: tr.intentLabels[i] ?? intent.label,
    })),
  };
}

export function localizeEnemyIntentLabel(
  enemyDefId: string,
  intentIndex: number,
  fallbackLabel: string,
  locale: Locale
): string {
  const pack = getContentPack(locale);
  const tr = pack?.enemies[enemyDefId];
  if (!tr) return fallbackLabel;
  return tr.intentLabels[intentIndex] ?? fallbackLabel;
}

export function localizeEvent(ev: EventDef, locale: Locale): EventDef {
  const pack = getContentPack(locale);
  const tr = pack?.events[ev.id];
  if (!tr) return ev;
  const mapChoice = (
    ch: EventDef['choices'][number],
    dict: Record<string, { label: string; detail: string; outcomeText: string; failOutcomeText?: string; conditionLabel?: string; badgeTag?: string }>
  ) => {
    const chTr = dict[ch.id];
    if (!chTr) return ch;
    return {
      ...ch,
      label: chTr.label,
      detail: chTr.detail,
      outcomeText: chTr.outcomeText,
      failOutcomeText: chTr.failOutcomeText ?? ch.failOutcomeText,
      conditionLabel: chTr.conditionLabel ?? ch.conditionLabel,
      badgeTag: chTr.badgeTag ?? ch.badgeTag,
    };
  };
  let nextStages = ev.stages;
  if (ev.stages && tr.stages) {
    nextStages = {};
    for (const [sid, st] of Object.entries(ev.stages)) {
      const stTr = tr.stages[sid];
      nextStages[sid] = stTr
        ? {
            ...st,
            body: stTr.body,
            choices: st.choices.map((ch) => mapChoice(ch, stTr.choices)),
          }
        : st;
    }
  }
  return {
    ...ev,
    title: tr.title,
    subtitle: tr.subtitle,
    body: tr.body,
    choices: ev.choices.map((ch) => mapChoice(ch, tr.choices)),
    stages: nextStages,
  };
}

export function localizeCharacter(char: CharacterDef, locale: Locale): CharacterDef {
  const pack = getContentPack(locale);
  const tr = pack?.characters[char.id];
  if (!tr) return char;
  return {
    ...char,
    name: tr.name,
    roleTitle: tr.roleTitle,
    appearanceTag: tr.appearanceTag,
    quote: tr.quote,
    positioning: tr.positioning,
    symbolName: tr.symbolName,
    bio: tr.bio,
    archetypes: tr.archetypes,
  };
}

export function localizeMapNodeLabel(type: MapNodeType, locale: Locale, bossId?: string): string {
  if (type === 'boss' && bossId && ENEMIES[bossId]) {
    return localizeEnemy(ENEMIES[bossId], locale).name;
  }
  const pack = getContentPack(locale);
  if (pack?.mapNodeLabels[type]) return pack.mapNodeLabels[type];
  return MAP_LABEL_ZH[type];
}

export function localizePioneer(def: AncientPioneerDef, locale: Locale): AncientPioneerDef {
  const pack = getContentPack(locale);
  const tr = pack?.checkpointPioneers?.[def.id];
  if (!tr) return def;
  return { ...def, name: tr.name, eraTag: tr.eraTag, quote: tr.quote };
}

export function localizeCheckpointOption(
  def: CheckpointOptionDef,
  locale: Locale
): CheckpointOptionDef {
  const pack = getContentPack(locale);
  const tr = pack?.checkpointOptions?.[def.id];
  if (!tr) return def;
  return {
    ...def,
    name: tr.name,
    benefitTemplate: tr.benefitTemplate,
    tradeoffText: tr.tradeoffText ?? def.tradeoffText,
    outcomeTemplate: tr.outcomeTemplate,
  };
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

export function getLocalizedCardNameToIdMap(locale: Locale): Map<string, string> | undefined {
  const pack = getContentPack(locale);
  if (!pack) return undefined;
  const map = new Map<string, string>();
  for (const [id, tr] of Object.entries(pack.cards)) {
    map.set(tr.name, id);
    if (tr.upgradeName) map.set(tr.upgradeName, id);
  }
  return map;
}

interface I18nContextValue {
  locale: Locale;
  setLocale: (next: Locale) => void;
  locales: LocaleMeta[];
  ui: UIMessages;
  cardNameToId: Map<string, string> | undefined;
  tCard: (card: ResolvedCard) => ResolvedCard;
  tCardDef: (defId: string) => CardDef;
  tRelic: (relicId: string) => RelicDef;
  tRelicShortTag: (relicId: string) => string;
  tKeyword: (kw: KeywordDef) => KeywordDef;
  tKeywords: () => KeywordDef[];
  tEnemy: (defId: string) => EnemyDef | undefined;
  tEnemyIntentLabel: (defId: string, intentIndex: number, fallbackLabel: string) => string;
  tEvent: (eventId: string) => EventDef;
  tCharacter: (charId: CharacterId) => CharacterDef;
  tMapNodeLabel: (type: MapNodeType, bossId?: string) => string;
  tPioneer: (id: AncientPioneerId) => AncientPioneerDef;
  tCheckpointOption: (id: string) => CheckpointOptionDef;
  tCombatPopup: (text: string) => string;
}

const I18nContext = createContext<I18nContextValue | null>(null);

export function I18nProvider({ children }: { children: ReactNode }) {
  const [locale, setLocaleState] = useState<Locale>(() => loadSavedLocale());
  const [packVersion, setPackVersion] = useState(0);

  const setLocale = (next: Locale) => {
    if (!isSupportedLocale(next)) return;
    setLocaleState(next);
    saveLocale(next);
  };

  useEffect(() => {
    if (locale === DEFAULT_LOCALE || getContentPack(locale)) return;
    let active = true;
    ensureContentPack(locale).then(() => {
      if (active) setPackVersion((v) => v + 1);
    });
    return () => {
      active = false;
    };
  }, [locale]);

  useEffect(() => {
    if (typeof document === 'undefined') return;
    const meta = SUPPORTED_LOCALES.find((l) => l.id === locale);
    document.documentElement.lang = meta?.htmlLang ?? locale;
    document.title = getUIMessages(locale).docTitle;
  }, [locale]);

  const value = useMemo<I18nContextValue>(() => {
    const ui = getUIMessages(locale);
    const cardNameToId = getLocalizedCardNameToIdMap(locale);
    return {
      locale,
      setLocale,
      locales: SUPPORTED_LOCALES,
      ui,
      cardNameToId,
      tCard: (card) => localizeResolvedCard(card, locale),
      tCardDef: (defId) => localizeCardDef(getCardDef(defId), locale),
      tRelic: (relicId) => localizeRelic(getRelicDef(relicId), locale),
      tRelicShortTag: (relicId) => localizeRelicShortTag(relicId, locale),
      tKeyword: (kw) => localizeKeyword(kw, locale),
      tKeywords: () => getLocalizedKeywords(locale),
      tEnemy: (defId) => {
        const raw = ENEMIES[defId] ?? SUMMON_ENEMIES[defId];
        return raw ? localizeEnemy(raw, locale) : undefined;
      },
      tEnemyIntentLabel: (defId, intentIndex, fallbackLabel) =>
        localizeEnemyIntentLabel(defId, intentIndex, fallbackLabel, locale),
      tEvent: (eventId) => localizeEvent(getEventDef(eventId), locale),
      tCharacter: (charId) => localizeCharacter(getCharacterDef(charId), locale),
      tMapNodeLabel: (type, bossId) => localizeMapNodeLabel(type, locale, bossId),
      tPioneer: (id) => localizePioneer(getAncientPioneerDef(id), locale),
      tCheckpointOption: (id) => localizeCheckpointOption(getCheckpointOptionDef(id), locale),
      tCombatPopup: (text) => localizeCombatPopup(text, locale),
    };
  }, [locale, packVersion]);

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useI18n(): I18nContextValue {
  const ctx = useContext(I18nContext);
  if (!ctx) {
    // Safe fallback if a component renders outside provider (e.g., isolated preview/tests)
    const locale = DEFAULT_LOCALE;
    return {
      locale,
      setLocale: () => {},
      locales: SUPPORTED_LOCALES,
      ui: getUIMessages(locale),
      cardNameToId: undefined,
      tCard: (card) => card,
      tCardDef: (defId) => getCardDef(defId),
      tRelic: (relicId) => getRelicDef(relicId),
      tRelicShortTag: (relicId) => localizeRelicShortTag(relicId, locale),
      tKeyword: (kw) => kw,
      tKeywords: () => KEYWORDS,
      tEnemy: (defId) => ENEMIES[defId] ?? SUMMON_ENEMIES[defId],
      tEnemyIntentLabel: (_defId, _idx, fb) => fb,
      tEvent: (eventId) => getEventDef(eventId),
      tCharacter: (charId) => getCharacterDef(charId),
      tMapNodeLabel: (type, bossId) => localizeMapNodeLabel(type, locale, bossId),
      tPioneer: (id) => getAncientPioneerDef(id),
      tCheckpointOption: (id) => getCheckpointOptionDef(id),
      tCombatPopup: (text) => text,
    };
  }
  return ctx;
}
