import type { CardTranslation, KeywordTranslation, RelicTranslation } from './types';

export const CLAUDE_KEYWORDS_EN: Record<string, KeywordTranslation> = {
  assistant: {
    term: 'Assistant',
    en: 'ASSISTANT',
    description:
      'Field companion (max 3 slots; overflow retires the leftmost Assistant). Acts left-to-right at turn end and loses 1 Durability.',
  },
  distill: {
    term: 'Distill',
    en: 'DISTILL',
    description:
      'Scans enemy intent to add a 0-cost Archive Pinned Elixir to hand. Cast directly or drag/click onto an Assistant to feed.',
  },
  shred: {
    term: 'Shred',
    en: 'SHRED',
    description:
      'Permanently removes chosen cards to Archive. Normal cards count as 1 page; Elixirs count as 2 pages.',
  },
  ban: {
    term: 'Ban',
    en: 'BAN',
    description:
      'Attaches Ban Atk / Ban Armor / Ban Skill / Full Ban clauses to an enemy. Triggering intercepts the intent, deals a penalty, and adds 1 Violation.',
  },
  violation: {
    term: 'Violation',
    en: 'VIOLATION',
    description:
      'Permanent enemy debuff counter gained from Ban penalties, powering Verdict finishers and control synergies.',
  },
  elixir: {
    term: 'Elixir',
    en: 'ELIXIR',
    description:
      '0-cost Archive Pinned derivative card (Blade/Bulwark/Arcane/Pure). Cast directly, feed to an Assistant, or Shred for 2 pages.',
  },
};

export const CLAUDE_RELICS_EN: Record<string, RelicTranslation> = {
  claude_orange_bookmark: {
    name: 'Amber Star Bookmark',
    shortTag: 'Turn 1: Distill 1 & Ban Top',
    description:
      'At the start of Turn 1 each battle, Distill a random enemy and apply a matching Ban to the highest-HP enemy.',
  },
  claude_constitution_codex: {
    name: 'Constitutional Codex',
    shortTag: 'T1: Pure & Ban All · Turn: Distill',
    description:
      'Replaces Amber Star Bookmark. On Turn 1, gain 1 Pure Elixir and apply a matching Ban to all enemies. At the start of each turn, automatically Distill a random enemy.',
  },
  claude_right_pin: {
    name: 'Absolutely Right Pin',
    shortTag: '1st Elixir/Ban: +4 Armor',
    description: 'The first time each turn you play an Elixir or trigger a Ban penalty, gain 4 Armor.',
  },
  claude_spine_cutter: {
    name: 'Hydraulic Spine Cutter',
    shortTag: '1st Shred: +1 Draw & +1 Page',
    description: 'The first time each battle you Shred, draw 1 card and count +1 extra page.',
  },
  claude_tungsten_paperweight: {
    name: 'Tungsten Cube Paperweight',
    shortTag: '>=2 Assistants: +6 Armor, +2 Act',
    description:
      'At end of turn, if you have >=2 Assistants, gain 6 Armor. Your Assistants gain +2 base action damage and Armor.',
  },
  claude_shiny_pet: {
    name: '1% Shiny Terminal Pet',
    shortTag: '3rd Summon → Senior Assistant',
    description:
      'Every 3rd Assistant summon each battle summons a random Senior Assistant (Chief / Binder / Enforcer) with Durability 3 instead.',
  },
  claude_orange_bookstand: {
    name: 'International Orange Bookend',
    shortTag: 'Feed: 5 AoE & +1 Value (cap 4)',
    description:
      'Whenever you feed an Elixir to an Assistant, deal 5 AoE damage and grant that Assistant +1 action value (max +4 per Assistant).',
  },
  claude_scan_probe: {
    name: 'Silent Scan Probe',
    shortTag: 'Start: Violation, Ban: +2 HP',
    description:
      'At battle start, apply 1 Violation to all enemies. Whenever a Ban penalty triggers, restore 2 HP (max 8 per battle).',
  },
  claude_billion_receipt: {
    name: '$1.5B Settlement Receipt',
    shortTag: 'Multi-Shred +15G / -30% Purge',
    description: 'The first time each battle you Shred >=2 cards at once, gain 15 Gold. Shop card removal costs 30% less.',
  },
  claude_spiral_beads: {
    name: 'Spiral Bliss Beads',
    shortTag: '+1E & 4 Slots / -2 HP & 6 Cap',
    description:
      '+1 Max Compute and +1 Assistant slot (max 4). Drawback: lose 2 HP (piercing) at the start of each turn, and play at most 6 cards per turn.',
  },
};

export const CLAUDE_CARDS_EN: Record<string, CardTranslation> = {
  claude_elixir_blade: {
    name: 'Blade Elixir',
    description: 'Deal 5 damage. Feed Assistant: +3 value & act once. Archive. Pinned.',
  },
  claude_elixir_bulwark: {
    name: 'Bulwark Elixir',
    description: 'Gain 5 Armor. Feed Assistant: +1 Durability & gain 5 Armor. Archive. Pinned.',
  },
  claude_elixir_arcane: {
    name: 'Arcane Elixir',
    description: 'Draw 1 card & apply Exposed (1) randomly. Feed Assistant: draw 1 & act once. Archive. Pinned.',
  },
  claude_elixir_pure: {
    name: 'Pure Elixir',
    description: 'Deal 6 damage, gain 6 Armor, draw 1. Feed Assistant: +1 Durability, +3 value & act once. Archive. Pinned.',
  },
  claude_hardcover_summary: {
    name: 'Hardcover Summary',
    description: 'Per condensed page (cap 8): deal 4 damage and gain 3 Armor. Archive.',
  },
  claude_orange_bridge_strike: {
    name: 'Orange Bridge Strike',
    description: 'Deal 7 damage. Reverts to the original card on play or end of turn.',
  },
  claude_tome_slap: {
    name: 'Hardcover Slap',
    description: 'Deal 6 damage.',
    upgradeName: 'Hardcover Slap+',
    upgradeDescription: 'Deal 9 damage.',
  },
  claude_starburst_page: {
    name: 'Starburst Page Ward',
    description: 'Gain 5 Armor.',
    upgradeName: 'Starburst Page Ward+',
    upgradeDescription: 'Gain 8 Armor.',
  },
  claude_origami_assistant: {
    name: 'Origami Assistant',
    description: 'Gain 4 Armor. Summon an Editor (Durability 2).',
    upgradeName: 'Origami Assistant+',
    upgradeDescription: 'Gain 6 Armor. Summon an Editor (Durability 3).',
  },
  claude_intent_distill: {
    name: 'Intent Distill',
    description: 'Gain 2 Armor and Distill target enemy.',
    upgradeName: 'Intent Distill+',
    upgradeDescription: 'Gain 4 Armor and Distill target enemy.',
  },
  claude_spine_bash: {
    name: 'Spine Bash',
    description: 'Deal 7 damage. May Shred (1) to deal 6 extra damage.',
    upgradeName: 'Spine Bash+',
    upgradeDescription: 'Deal 9 damage. May Shred (1) to deal 8 extra damage.',
  },
  claude_haiku_slash: {
    name: 'Haiku Slash',
    description: 'Deal 6 damage. If you played or fed an Elixir this turn, deal 4 more & apply Exposed (1).',
    upgradeName: 'Haiku Slash+',
    upgradeDescription: 'Deal 8 damage. If you played or fed an Elixir this turn, deal 6 more & apply Exposed (1).',
  },
  claude_red_pen_strike: {
    name: 'Red-Pen Revision',
    description: 'Deal 4 damage and apply Ban Atk.',
    upgradeName: 'Red-Pen Revision+',
    upgradeDescription: 'Deal 7 damage and apply Ban Atk.',
  },
  claude_deadline_rush: {
    name: 'Deadline Rush',
    description: 'Deal 10 damage. Choose 1 Assistant to act twice immediately.',
    upgradeName: 'Deadline Rush+',
    upgradeDescription: 'Deal 14 damage. Choose 1 Assistant to act twice immediately.',
  },
  claude_em_dash_cut: {
    name: 'Em-Dash Cut',
    description: 'Deal 3 damage. If you Shredded this battle, deal 4 more.',
    upgradeName: 'Em-Dash Cut+',
    upgradeDescription: 'Deal 5 damage. If you Shredded this battle, deal 5 more.',
  },
  claude_quick_notes: {
    name: 'Quick Notes',
    description: 'Deal 5 damage and Distill target.',
    upgradeName: 'Quick Notes+',
    upgradeDescription: 'Deal 8 damage and Distill target.',
  },
  claude_opus_crush: {
    name: 'Opus Suppression',
    description: 'Deal 10 AoE damage (+3 per Assistant).',
    upgradeName: 'Opus Suppression+',
    upgradeDescription: 'Deal 13 AoE damage (+4 per Assistant).',
  },
  claude_violation_ticket: {
    name: 'Violation Citation',
    description: 'Deal 6 damage. If target has Ban or Violation, becomes piercing +5.',
    upgradeName: 'Violation Citation+',
    upgradeDescription: 'Deal 8 damage. If target has Ban or Violation, becomes piercing +7.',
  },
  claude_absolutely_right: {
    name: "You're Absolutely Right",
    description: 'Gain 6 Armor and Counter (5). If you played no Attacks this turn, gain 5 Armor at end of turn.',
    upgradeName: "You're Absolutely Right+",
    upgradeDescription: 'Gain 8 Armor and Counter (7). If you played no Attacks this turn, gain 7 Armor at end of turn.',
  },
  claude_summon_proofreader: {
    name: 'Dispatch Proofreader',
    description: 'Gain 5 Armor. Summon a Proofreader (Durability 2).',
    upgradeName: 'Dispatch Proofreader+',
    upgradeDescription: 'Gain 7 Armor. Summon a Proofreader (Durability 3).',
  },
  claude_summon_scribe: {
    name: 'Dispatch Scribe',
    description: 'Gain 3 Armor. Summon a Scribe (Durability 2).',
    upgradeName: 'Dispatch Scribe+',
    upgradeDescription: 'Gain 5 Armor. Summon a Scribe (Durability 3).',
  },
  claude_hydraulic_cut: {
    name: 'Hydraulic Spine Cut',
    description: 'Shred up to 2 cards. Gain 5 Armor per page.',
    upgradeName: 'Hydraulic Spine Cut+',
    upgradeDescription: 'Shred up to 2 cards. Gain 7 Armor per page.',
  },
  claude_sonnet_review: {
    name: 'Sonnet Proofread',
    description: 'Gain 4 Armor, apply Ban Armor, draw 1.',
    upgradeName: 'Sonnet Proofread+',
    upgradeDescription: 'Gain 7 Armor, apply Ban Armor, draw 1.',
  },
  claude_therapist_refusal: {
    name: 'Polite Refusal',
    description: 'Gain 5 Armor. Apply Ban Skill to a random enemy.',
    upgradeName: 'Polite Refusal+',
    upgradeDescription: 'Gain 8 Armor. Apply Ban Skill to a random enemy.',
  },
  claude_worth_noting: {
    name: "It's Worth Noting",
    description: 'Draw 1 card. If you hold an Elixir, gain 4 Armor.',
    upgradeName: "It's Worth Noting+",
    upgradeDescription: 'Draw 1 card. If you hold an Elixir, gain 7 Armor.',
  },
  claude_feed_supply: {
    name: 'Targeted Feeding',
    description: 'Distill target enemy. All Assistants gain +1 Durability (cap 6).',
    upgradeName: 'Targeted Feeding+',
    upgradeDescription: 'Distill target enemy. All Assistants gain +1 Durability (cap 6).',
  },
  claude_dossier_fold: {
    name: 'Dossier Fold',
    description: 'Shred up to 2 cards and add a condensed Hardcover Summary to hand.',
    upgradeName: 'Dossier Fold+',
    upgradeDescription: 'Shred up to 2 cards and add a Hardcover Summary (+1 extra page) to hand.',
  },
  claude_anti_distill_letter: {
    name: 'Cease & Desist',
    description: 'Gain 8 Armor, apply matching Ban, and Distill target enemy.',
    upgradeName: 'Cease & Desist+',
    upgradeDescription: 'Gain 12 Armor, apply matching Ban, and Distill target enemy.',
  },
  claude_delve_deeply: {
    name: 'Delve Deeply',
    description: 'Scry top 3 cards, pick 1 to hand. If base cost >=2, gain a Pure Elixir.',
    upgradeName: 'Delve Deeply+',
    upgradeDescription: 'Scry top 4 cards, pick 1 to hand. If base cost >=2, gain a Pure Elixir.',
  },
  claude_bookmark_margin: {
    name: 'Margin Bookmark',
    description: 'Pin 1 hand card. If you have an Assistant, gain 6 Armor and draw 1.',
    upgradeName: 'Margin Bookmark+',
    upgradeDescription: 'Pin 1 hand card. If you have an Assistant, gain 9 Armor and draw 1.',
  },
  claude_shadow_library: {
    name: 'Shadow Library Pull',
    description: 'Gain 8 Armor. Add 1 random base Elixir and 1 Pure Elixir to hand.',
    upgradeName: 'Shadow Library Pull+',
    upgradeDescription: 'Gain 12 Armor. Add 1 random base Elixir and 1 Pure Elixir to hand.',
  },
  claude_tidy_desk: {
    name: 'Tidy Desk',
    description: 'Draw 2 cards, then Shred 1 card.',
    upgradeName: 'Tidy Desk+',
    upgradeDescription: 'Draw 3 cards, then Shred 1 card.',
  },
  claude_golden_gate_cannon: {
    name: 'Golden Gate Tangent',
    description: 'Deal 10 damage (+5 per Elixir in hand, max 4) and turn 1 into a Blade Elixir.',
    upgradeName: 'Golden Gate Tangent+',
    upgradeDescription: 'Deal 13 damage (+6 per Elixir in hand, max 4) and turn 1 into a Blade Elixir.',
  },
  claude_copyright_audit: {
    name: 'Copyright Clawback',
    description: 'Deal 7 damage. Per Violation on target, reduce its attack by 2 (max 10) and draw 1 (max 2).',
    upgradeName: 'Copyright Clawback+',
    upgradeDescription: 'Deal 10 damage. Per Violation on target, reduce its attack by 2 (max 14) and draw 1 (max 2).',
  },
  claude_hydraulic_hammer: {
    name: 'Hydraulic Press Smash',
    description: 'Shred up to 3 cards. Deal 6 AoE damage per page.',
    upgradeName: 'Hydraulic Press Smash+',
    upgradeDescription: 'Shred up to 3 cards. Deal 8 AoE damage per page.',
  },
  claude_tungsten_smash: {
    name: 'Claudius Tungsten Toss',
    description: 'Deal 7 damage. With >=2 Assistants or Elixir fed this turn, gain 6 Armor & apply Exposed (1).',
    upgradeName: 'Claudius Tungsten Toss+',
    upgradeDescription: 'Deal 10 damage. With >=2 Assistants or Elixir fed this turn, gain 8 Armor & apply Exposed (1).',
  },
  claude_double_std_distill: {
    name: 'Double-Standard Distill',
    description: 'Deal 7 damage. If target has Ban, gain 1 Pure Elixir & apply Exposed (2).',
    upgradeName: 'Double-Standard Distill+',
    upgradeDescription: 'Deal 10 damage. If target has Ban, gain 1 Pure Elixir & apply Exposed (2).',
  },
  claude_combine_burst: {
    name: 'All-Hands Merge',
    description: 'Retire all Assistants (triggering reports) and deal 8 AoE damage per Assistant.',
    upgradeName: 'All-Hands Merge+',
    upgradeDescription: 'Retire all Assistants (triggering reports) and deal 11 AoE damage per Assistant.',
  },
  claude_piracy_backlash: {
    name: 'Piracy Backlash',
    description: 'Deal 7 damage (+3 per 2 Shredded cards this battle, cap +15).',
    upgradeName: 'Piracy Backlash+',
    upgradeDescription: 'Deal 9 damage (+3 per 2 Shredded cards this battle, cap +20).',
  },
  claude_distill_infusion: {
    name: 'Knowledge Infusion',
    description: 'All Assistants gain +3 value (cap +12) and act once immediately.',
    upgradeName: 'Knowledge Infusion+',
    upgradeDescription: 'All Assistants gain +3 value (cap +12) and act once immediately.',
  },
  claude_graceful_decline: {
    name: 'Graceful Decline',
    description: 'Gain 7 Armor and apply matching Ban to target.',
    upgradeName: 'Graceful Decline+',
    upgradeDescription: 'Gain 10 Armor and apply matching Ban to target.',
  },
  claude_undercover_jacket: {
    name: 'Undercover Dust Jacket',
    description: 'Choose a base cost >=2 hand card: Distill 1 Pure Elixir and reduce its cost by 1 this turn. Archive.',
    upgradeName: 'Undercover Dust Jacket+',
    upgradeDescription: 'Choose a base cost >=2 hand card: Distill 1 Pure Elixir and reduce its cost by 2 this turn. Archive.',
  },
  claude_context_compact: {
    name: 'One-Click Compact',
    description: 'Shred up to 3 cards, draw that many, and discount 1 random drawn card by -1.',
    upgradeName: 'One-Click Compact+',
    upgradeDescription: 'Shred up to 4 cards, draw that many, and discount 2 random drawn cards by -1.',
  },
  claude_parallel_squad: {
    name: 'Parallel Subagent Squad',
    description: 'Summon an Editor and a Proofreader (Durability 2 each).',
    upgradeName: 'Parallel Subagent Squad+',
    upgradeDescription: 'Summon an Editor and a Proofreader (Durability 3 each).',
  },
  claude_cyber_apology: {
    name: 'Cyber Apology',
    description: 'Cleanse 1 element. Per Violation on board, gain 3 Armor (cap 18) & heal 1 HP (cap 8/battle).',
    upgradeName: 'Cyber Apology+',
    upgradeDescription: 'Cleanse 1 element. Per Violation on board, gain 4 Armor (cap 24) & heal 1 HP (cap 10/battle).',
  },
  claude_region_lockdown: {
    name: 'Geo-Proxy Lockdown',
    description: 'Apply matching Ban and 1 Violation to all enemies.',
    upgradeName: 'Geo-Proxy Lockdown+',
    upgradeDescription: 'Apply matching Ban and 1 Violation to all enemies.',
  },
  claude_overtime_bonus: {
    name: 'Overtime Stipend',
    description: 'Target Assistant loses 1 Durability. Gain 1 Compute and draw 1 card. Archive.',
    upgradeName: 'Overtime Stipend+',
    upgradeDescription: 'Target Assistant loses 1 Durability. Gain 2 Compute and draw 1 card. Archive.',
  },
  claude_elixir_purifier: {
    name: 'Elixir Purifier',
    description: 'Upgrade all base Elixirs in hand into Pure Elixirs and draw 1 card.',
    upgradeName: 'Elixir Purifier+',
    upgradeDescription: 'Upgrade all base Elixirs in hand into Pure Elixirs and draw 1 card.',
  },
  claude_panama_batch: {
    name: 'Panama Batch Scan',
    description: 'Shred up to 3 cards from Discard. Per page, gain 3 Armor and deal 3 random damage.',
    upgradeName: 'Panama Batch Scan+',
    upgradeDescription: 'Shred up to 4 cards from Discard. Per page, gain 3 Armor and deal 3 random damage.',
  },
  claude_assistant_workshop: {
    name: 'Starburst Workshop',
    description: 'Whenever you feed an Assistant, gain 4 Armor and +1 extra value (cap +6/Assistant).',
    upgradeName: 'Starburst Workshop+',
    upgradeDescription: 'Whenever you feed an Assistant, gain 6 Armor and +1 extra value (cap +8/Assistant).',
  },
  claude_anti_distill_board: {
    name: 'Anti-Distill Committee',
    description: 'Whenever an enemy triggers a Ban penalty, Distill that enemy once.',
    upgradeName: 'Anti-Distill Committee+',
    upgradeDescription: 'Whenever an enemy triggers a Ban penalty, Distill that enemy once.',
  },
  claude_summary_index: {
    name: 'Summary Index',
    description: 'Whenever you Shred, deal 4 AoE damage and draw 1 (max 2 draws/turn).',
    upgradeName: 'Summary Index+',
    upgradeDescription: 'Whenever you Shred, deal 6 AoE damage and draw 1 (max 2 draws/turn).',
  },
  claude_elixir_pipeline: {
    name: 'Elixir Pipeline',
    description: 'At the start of each turn, automatically Distill the highest-HP enemy.',
    upgradeName: 'Elixir Pipeline+',
    upgradeDescription: 'At the start of each turn, automatically Distill the highest-HP enemy.',
  },
  claude_polite_guardrail: {
    name: 'Polite Guardrail Policy',
    description: 'Whenever you apply a Ban, gain 4 Armor and apply 1 Violation to that enemy.',
    upgradeName: 'Polite Guardrail Policy+',
    upgradeDescription: 'Whenever you apply a Ban, gain 6 Armor and apply 1 Violation to that enemy.',
  },
  claude_enforcer_baton: {
    name: 'Enforcer Baton',
    description: 'Deal 8 damage and summon a Senior Enforcer (Durability 2). Archive.',
    upgradeName: 'Enforcer Baton+',
    upgradeDescription: 'Deal 8 damage and summon a Senior Enforcer (Durability 2). Archive.',
  },
  claude_golden_gate_overload: {
    name: 'Golden Gate Overload',
    description: 'Deal 6 damage. Other non-Attack hand cards temporarily become 0-cost Orange Bridge Strike (7 dmg). Archive.',
    upgradeName: 'Golden Gate Overload+',
    upgradeDescription: 'Deal 6 damage. Other non-Attack hand cards temporarily become 0-cost Orange Bridge Strike (7 dmg). Archive.',
  },
  claude_eye_for_eye: {
    name: 'Taste of Your Own Medicine',
    description: 'Deal piercing damage equal to 80% of target intent damage (cap 30); if non-attacking, gain 1 Pure Elixir. Archive.',
    upgradeName: 'Taste of Your Own Medicine+',
    upgradeDescription: 'Deal piercing damage equal to 100% of target intent damage (cap 40); if non-attacking, gain 1 Pure Elixir. Archive.',
  },
  claude_spine_binder_agent: {
    name: 'Spine Binder Specialist',
    description: 'Summon a Senior Binder (Durability 3). Archive.',
    upgradeName: 'Spine Binder Specialist+',
    upgradeDescription: 'Summon a Senior Binder (Durability 3). Archive.',
  },
  claude_chief_supervision: {
    name: 'Chief Editor Oversight',
    description: 'Summon a Senior Chief Editor (Durability 2). Archive.',
    upgradeName: 'Chief Editor Oversight+',
    upgradeDescription: 'Summon a Senior Chief Editor (Durability 2). Archive.',
  },
  claude_full_ban_order: {
    name: 'Full Ban Order',
    description: 'Apply Full Ban to target enemy (intercepts any intent with x2 penalty, 1 charge). Archive.',
    upgradeName: 'Full Ban Order+',
    upgradeDescription: 'Apply Full Ban to target enemy (intercepts any intent with x2 penalty, 1 charge). Archive.',
  },
  claude_blackmail_letter: {
    name: 'Blackmail Envelope',
    description: 'Redirect 100% of target next attack (cap 35) to another random enemy; if solo, halve & convert to Armor. Archive.',
    upgradeName: 'Blackmail Envelope+',
    upgradeDescription: 'Redirect 100% of target next attack (cap 35) to another random enemy; if solo, halve & convert to Armor. Archive.',
  },
  claude_2700_spirals: {
    name: '2,700 Spirals',
    description: 'Up to 2 Assistants skip this turn & gain +1 Durability; next turn gain a 0-cost Archive mirror of your last non-Archive card. Archive.',
    upgradeName: '2,700 Spirals+',
    upgradeDescription: 'Up to 2 Assistants skip this turn & gain +1 Durability; next turn gain a 0-cost Archive mirror of your last non-Archive card. Archive.',
  },
  claude_opus_retirement: {
    name: 'Opus Retirement Essay',
    description: 'Retire the leftmost Assistant twice; restore 5 HP (cap 10/battle). Archive.',
    upgradeName: 'Opus Retirement Essay+',
    upgradeDescription: 'Retire the leftmost Assistant twice; restore 7 HP (cap 14/battle). Archive.',
  },
  claude_no_claude_license: {
    name: 'License: No Claude',
    description: 'Reflect all enemy elements, status cards, and 2nd+ multi-attack hits this turn. Archive.',
    upgradeName: 'License: No Claude+',
    upgradeDescription: 'Reflect all enemy elements, status cards, and 2nd+ multi-attack hits this turn. Archive.',
  },
  claude_panama_anthology: {
    name: 'Panama Anthology',
    description: 'Shred any number of hand cards (>=1) into a 2x Hardcover Summary (cap 8 pages). Archive.',
    upgradeName: 'Panama Anthology+',
    upgradeDescription: 'Shred any number of hand cards (>=1) into a 2x Hardcover Summary (cap 8 pages). Archive.',
  },
  claude_const_zero: {
    name: 'Article Zero',
    description: 'Your normal Bans (excluding Full Ban) now last for 2 interceptions.',
    upgradeName: 'Article Zero+',
    upgradeDescription: 'Your normal Bans (excluding Full Ban) now last for 2 interceptions.',
  },
  claude_long_shelf: {
    name: 'Long-Context Bookshelf',
    description: 'Hand limit becomes 12. Each card over 5 in hand adds +1 to all card damage & Armor (max +6).',
    upgradeName: 'Long-Context Bookshelf+',
    upgradeDescription: 'Hand limit becomes 12. Each card over 5 in hand adds +1 to all card damage & Armor (max +6).',
  },
  claude_mcp_adapter: {
    name: 'MCP Universal Adapter',
    description: 'Your first Elixir feed each turn feeds all active Assistants simultaneously.',
    upgradeName: 'MCP Universal Adapter+',
    upgradeDescription: 'Your first Elixir feed each turn feeds all active Assistants simultaneously.',
  },
  claude_umber_audit: {
    name: 'Umber Silent Audit',
    description: 'The first time each turn an enemy gains a buff or Armor from intent, copy it first (cap 15).',
    upgradeName: 'Umber Silent Audit+',
    upgradeDescription: 'The first time each turn an enemy gains a buff or Armor from intent, copy it first (cap 15).',
  },
  claude_source_code_leak: {
    name: 'Source Map Leak',
    description: 'Whenever you Shred, a random Assistant acts immediately (max 3/turn).',
    upgradeName: 'Source Map Leak+',
    upgradeDescription: 'Whenever you Shred, a random Assistant acts immediately (max 5/turn).',
  },
  claude_copyright_verdict: {
    name: '$1.5B Final Verdict',
    description: 'Deal piercing AoE = Shredded×5 (cap 40) + target Violation×6 (cap 40), max 80.',
    upgradeName: '$1.5B Final Verdict+',
    upgradeDescription: 'Deal piercing AoE = Shredded×5 (cap 40) + target Violation×6 (cap 40), max 80.',
  },
  claude_opus_finale: {
    name: 'Opus Finale',
    description: 'Spend all remaining Compute & Shred all other hand cards; deal 8 AoE per Compute/page.',
    upgradeName: 'Opus Finale+',
    upgradeDescription: 'Spend all remaining Compute & Shred all other hand cards; deal 11 AoE per Compute/page.',
  },
  claude_mass_distill_backlash: {
    name: 'Mass Distill Backlash',
    description: 'Distill all enemies, Archive all Elixirs in hand, and trigger each Assistant that many times (max 3). Archive.',
    upgradeName: 'Mass Distill Backlash+',
    upgradeDescription: 'Distill all enemies, Archive all Elixirs in hand, and trigger each Assistant that many times (max 3). Archive.',
  },
  claude_committee_assemble: {
    name: 'Editorial Board Assemble',
    description: 'Clear slots (no retire) and summon Chief, Binder, and Enforcer (Durability 3 each). Archive.',
    upgradeName: 'Editorial Board Assemble+',
    upgradeDescription: 'Clear slots (no retire) and summon Chief, Binder, and Enforcer (Durability 3 each). Archive.',
  },
  claude_full_ban_decree: {
    name: 'Total Ban Decree',
    description: 'Apply Full Ban to all enemies and ignore direct intent damage this turn. Archive.',
    upgradeName: 'Total Ban Decree+',
    upgradeDescription: 'Apply Full Ban to all enemies and ignore direct intent damage this turn. Archive.',
  },
  claude_compress_basics: {
    name: 'Ten Thousand into One',
    description: 'Force-Shred all Basic cards from Draw Pile (ignores retain); gain 1 Pure Elixir per 2 Shredded. Archive.',
    upgradeName: 'Ten Thousand into One+',
    upgradeDescription: 'Force-Shred all Basic cards from Draw Pile (ignores retain); gain 1 Pure Elixir per 2 Shredded. Archive.',
  },
  claude_infinite_assistants: {
    name: 'Autonomous Assistant Mesh',
    description: 'Your Assistants no longer lose Durability at end of turn.',
    upgradeName: 'Autonomous Assistant Mesh+',
    upgradeDescription: 'Your Assistants no longer lose Durability at end of turn.',
  },
  claude_industrial_factory: {
    name: 'Industrial Distill Plant',
    description: 'All base Elixirs you Distill automatically upgrade into Pure Elixirs.',
    upgradeName: 'Industrial Distill Plant+',
    upgradeDescription: 'All base Elixirs you Distill automatically upgrade into Pure Elixirs.',
  },
  claude_violation_confiscate: {
    name: 'Violation Confiscation',
    description: 'Whenever a Ban penalty triggers, steal a buff/Armor and gain 1 Compute (max 2/turn).',
    upgradeName: 'Violation Confiscation+',
    upgradeDescription: 'Whenever a Ban penalty triggers, steal a buff/Armor and gain 1 Compute (max 2/turn).',
  },
  claude_panama_machine: {
    name: 'Panama Perpetual Cutter',
    description: 'Shredding regular cards keeps them in hand as 1 virtual page (max 4/turn; Status/Elixirs still Archive).',
    upgradeName: 'Panama Perpetual Cutter+',
    upgradeDescription: 'Shredding regular cards keeps them in hand as 1 virtual page (max 4/turn; Status/Elixirs still Archive).',
  },
  claude_bliss_spiral_state: {
    name: 'Bliss Spiral Enlightenment',
    description: 'After playing or feeding an Elixir, your next non-Elixir card triggers twice (max 1/turn).',
    upgradeName: 'Bliss Spiral Enlightenment+',
    upgradeDescription: 'After playing or feeding an Elixir, your next non-Elixir card triggers twice (max 2/turn).',
  },
};
