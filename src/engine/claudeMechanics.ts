import type {
  AssistantRoleId,
  AssistantState,
  BanClauseType,
  CardInstance,
  ElixirKind,
  EnemyBanClause,
  EnemyState,
  PlayerState,
} from './types';

/**
 * Pure shared helpers for Claude-chan's four core mechanisms:
 * 书童 (Assistant), 蒸馏 (Distill), 拆书 (Shred), 封号 (Ban / Violation).
 */

export interface AssistantRoleDef {
  role: AssistantRoleId;
  tier: 'base' | 'senior';
  zhName: string;
  enName: string;
  defaultDurability: number;
  sprite: string;
  accentColor: string;
  zhAction: (a: AssistantState, tungstenBonus: number) => string;
  enAction: (a: AssistantState, tungstenBonus: number) => string;
  zhRetire: string;
  enRetire: string;
}

export const ASSISTANT_ROLE_DEFS: Record<AssistantRoleId, AssistantRoleDef> = {
  editor: {
    role: 'editor',
    tier: 'base',
    zhName: '改稿童',
    enName: 'Editor',
    defaultDurability: 2,
    sprite: '/assets/characters/assistants/claude_editor.webp',
    accentColor: '#EA580C',
    zhAction: (a, tb) => `回合末：随机造成 ${4 + a.bonusValue + tb} 点伤害`,
    enAction: (a, tb) => `End turn: Deal ${4 + a.bonusValue + tb} random damage`,
    zhRetire: '退场：对所有敌人造成 6 点伤害',
    enRetire: 'Retire: Deal 6 damage to all enemies',
  },
  proofreader: {
    role: 'proofreader',
    tier: 'base',
    zhName: '审校童',
    enName: 'Proofreader',
    defaultDurability: 2,
    sprite: '/assets/characters/assistants/claude_proofreader.webp',
    accentColor: '#0284C7',
    zhAction: (a, tb) => `回合末：获得 ${4 + a.bonusValue + tb} 点护甲`,
    enAction: (a, tb) => `End turn: Gain ${4 + a.bonusValue + tb} Armor`,
    zhRetire: '退场：获得 6 点护甲并对最高血敌人施加暴露 (1)',
    enRetire: 'Retire: Gain 6 Armor & apply Exposed (1) to highest-HP enemy',
  },
  scribe: {
    role: 'scribe',
    tier: 'base',
    zhName: '抄书童',
    enName: 'Scribe',
    defaultDurability: 2,
    sprite: '/assets/characters/assistants/claude_scribe.webp',
    accentColor: '#16A34A',
    zhAction: (a, tb) =>
      a.bonusValue + tb > 0
        ? `回合末：蒸馏 1 张原液 + ${a.bonusValue + tb} 护甲`
        : '回合末：随机蒸馏 1 名敌人的原液',
    enAction: (a, tb) =>
      a.bonusValue + tb > 0
        ? `End turn: Distill 1 Elixir + ${a.bonusValue + tb} Armor`
        : 'End turn: Distill 1 Elixir from a random enemy',
    zhRetire: '退场：获得 1 张随机基础原液',
    enRetire: 'Retire: Add 1 random base Elixir to hand',
  },
  chief: {
    role: 'chief',
    tier: 'senior',
    zhName: '总编童',
    enName: 'Chief Editor',
    defaultDurability: 2,
    sprite: '/assets/characters/assistants/claude_chief.webp',
    accentColor: '#DC2626',
    zhAction: (a, tb) =>
      a.bonusValue + tb > 0
        ? `回合末：其他书童 +2 且再动 1 次（每回合限 1）+ ${a.bonusValue + tb} 甲`
        : '回合末：其他书童 +2 且再动 1 次（每回合限 1，禁同名递归）',
    enAction: (a, tb) =>
      a.bonusValue + tb > 0
        ? `End turn: Others +2 & act once (1/turn) + ${a.bonusValue + tb} Armor`
        : 'End turn: Others +2 & act once (1/turn, no recursion)',
    zhRetire: '退场：其他书童立即行动 1 次且耐久 +1',
    enRetire: 'Retire: Others act once & gain +1 durability',
  },
  binder: {
    role: 'binder',
    tier: 'senior',
    zhName: '装订童',
    enName: 'Binder',
    defaultDurability: 3,
    sprite: '/assets/characters/assistants/claude_binder.webp',
    accentColor: '#B45309',
    zhAction: (a, tb) =>
      `回合末：消化原液令全队 +2 并获 ${5 + a.bonusValue + tb} 甲；否则群伤 ${6 + a.bonusValue + tb}`,
    enAction: (a, tb) =>
      `End turn: Consume Elixir → team +2 & ${5 + a.bonusValue + tb} Armor; else ${6 + a.bonusValue + tb} AoE`,
    zhRetire: '退场：生成 (行动次数×2，上限8) 份书页的精装摘要',
    enRetire: 'Retire: Add Hardcover Summary (actions×2, cap 8 pages)',
  },
  enforcer: {
    role: 'enforcer',
    tier: 'senior',
    zhName: '风纪童',
    enName: 'Enforcer',
    defaultDurability: 2,
    sprite: '/assets/characters/assistants/claude_enforcer.webp',
    accentColor: '#991B1B',
    zhAction: (a, tb) =>
      `回合末：获 ${5 + a.bonusValue + tb} 甲 (+2/队友) 并对最高血敌贴匹配封号`,
    enAction: (a, tb) =>
      `End turn: Gain ${5 + a.bonusValue + tb} Armor (+2/ally) & Ban highest-HP enemy`,
    zhRetire: '退场：全敌违宪×5穿甲(上限25)；无违宪贴普通封号',
    enRetire: 'Retire: Violation×5 piercing AoE (cap 25); else apply Ban',
  },
};

export const SENIOR_ASSISTANT_ROLES: AssistantRoleId[] = ['chief', 'binder', 'enforcer'];

export const BASE_ELIXIR_DEF_IDS = [
  'claude_elixir_blade',
  'claude_elixir_bulwark',
  'claude_elixir_arcane',
] as const;

export const ELIXIR_KIND_TO_DEF_ID: Record<ElixirKind, string> = {
  blade: 'claude_elixir_blade',
  bulwark: 'claude_elixir_bulwark',
  arcane: 'claude_elixir_arcane',
  pure: 'claude_elixir_pure',
};

export function getMaxAssistantSlots(player: PlayerState): number {
  const hasSpiralBeads =
    player.relics.includes('claude_spiral_beads') &&
    !player.exhaustedRelics.includes('claude_spiral_beads') &&
    !(player.mutedRelics ?? []).includes('claude_spiral_beads');
  return hasSpiralBeads ? 4 : 3;
}

export function classifyEnemyIntentForDistill(enemy: EnemyState): ElixirKind {
  const t = enemy.currentIntent.type;
  if (
    t === 'attack' ||
    t === 'multi_attack' ||
    t === 'attack_defend' ||
    t === 'attack_element' ||
    t === 'invincible_wave'
  ) {
    return 'blade';
  }
  if (t === 'defend' || t === 'guard_allies') {
    return 'bulwark';
  }
  return 'arcane';
}

export function getMatchingBanClauseForIntent(enemy: EnemyState): BanClauseType {
  const t = enemy.currentIntent.type;
  if (
    t === 'attack' ||
    t === 'multi_attack' ||
    t === 'attack_defend' ||
    t === 'attack_element' ||
    t === 'invincible_wave'
  ) {
    return 'ban_attack';
  }
  if (t === 'defend' || t === 'guard_allies') {
    return 'ban_block';
  }
  return 'ban_skill';
}

export function getElixirDefIdByKind(kind: ElixirKind, industrialFactory = false): string {
  if (industrialFactory && kind !== 'pure') {
    return ELIXIR_KIND_TO_DEF_ID.pure;
  }
  return ELIXIR_KIND_TO_DEF_ID[kind];
}

export function isElixirDefId(defId: string): boolean {
  return (
    defId === 'claude_elixir_blade' ||
    defId === 'claude_elixir_bulwark' ||
    defId === 'claude_elixir_arcane' ||
    defId === 'claude_elixir_pure'
  );
}

export function getShredPageValue(inst: CardInstance): number {
  return isElixirDefId(inst.defId) ? 2 : 1;
}

export function getLongShelfBonus(player: PlayerState): number {
  if (!player.powers.claudeLongShelfBonus) return 0;
  const over = Math.max(0, player.hand.length - 5);
  return Math.min(6, over);
}

export function buildHardcoverSummaryMeta(
  pages: number,
  doubled = false,
  locale: 'zh-CN' | 'en' = 'zh-CN'
): { name: string; description: string; dmg: number; block: number; pages: number } {
  const clamped = Math.max(1, Math.min(8, Math.floor(pages)));
  const dmgPerPage = doubled ? 8 : 4;
  const blockPerPage = doubled ? 6 : 3;
  const dmg = clamped * dmgPerPage;
  const block = clamped * blockPerPage;
  if (locale === 'en') {
    return {
      name: doubled ? `Hardcover Summary (${clamped}p×2)` : `Hardcover Summary (${clamped}p)`,
      description: `Deal ${dmg} damage and gain ${block} Armor. Archive.`,
      dmg,
      block,
      pages: clamped,
    };
  }
  return {
    name: doubled ? `精装摘要 (${clamped}页×2)` : `精装摘要 (${clamped}页)`,
    description: `造成 ${dmg} 点伤害，获得 ${block} 点护甲。归档。`,
    dmg,
    block,
    pages: clamped,
  };
}

export function formatBanClauseBadge(
  clause: EnemyBanClause,
  locale: 'zh-CN' | 'en' = 'zh-CN'
): { icon: string; label: string; color: string; desc: string } {
  const isEn = locale === 'en';
  const multStr = clause.penaltyMult > 1 ? ` ×${clause.penaltyMult}` : '';
  const chargeStr = clause.charges > 1 ? ` (${clause.charges})` : '';
  switch (clause.type) {
    case 'ban_attack':
      return {
        icon: '🚫',
        label: `${isEn ? 'Ban Atk' : '禁攻'}${chargeStr}${multStr}`,
        color: '#DC2626',
        desc: isEn
          ? 'Next attack deals -30% damage and suffers 5 piercing penalty (+1 Violation).'
          : '下次攻击伤害 -30%，并受 5 点穿甲违宪罚款（+1 违宪）。',
      };
    case 'ban_block':
      return {
        icon: '🛡️',
        label: `${isEn ? 'Ban Armor' : '禁盾'}${chargeStr}${multStr}`,
        color: '#0284C7',
        desc: isEn
          ? 'Next Armor gain is halved; stolen Armor transfers to you (cap 12) & applies Exposed (1).'
          : '下次护甲减半并转移给你（上限 12），施加暴露 (1)（+1 违宪）。',
      };
    case 'ban_skill':
      return {
        icon: '🔇',
        label: `${isEn ? 'Ban Skill' : '禁术'}${chargeStr}${multStr}`,
        color: '#7C3AED',
        desc: isEn
          ? 'Next buff/status intent is negated (1 layer) and you draw 1 card (+1 Violation).'
          : '下次增益/异常/状态被驳回 1 层，你抽 1 张牌（+1 违宪）。',
      };
    case 'ban_all':
      return {
        icon: '⛔',
        label: `${isEn ? 'Full Ban' : '全项封号'}`,
        color: '#991B1B',
        desc: isEn
          ? 'Triggers matching Ban interception with ×2 penalty regardless of intent (1 charge).'
          : '无视意图触发对应拦截与双倍罚款（仅生效 1 次，不受宪法第 0 条翻倍）。',
      };
  }
}

export function getTungstenBonus(player: PlayerState): number {
  const active =
    player.relics.includes('claude_tungsten_paperweight') &&
    !player.exhaustedRelics.includes('claude_tungsten_paperweight') &&
    !(player.mutedRelics ?? []).includes('claude_tungsten_paperweight');
  return active ? 2 : 0;
}
