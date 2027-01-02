import type { ContentTranslationPack } from './types';

/**
 * English localization pack for GPT-chan (OpenAI):
 * - 8 keywords
 * - 10 exclusive plugins (relics)
 * - 75 main cards + 4 Glimmer tokens + 1 Custom GPT base card
 * Strictly follows copy hygiene: NO "armor" in card/relic names, NO "Block" in descriptions, zero CJK.
 */

export const GPT_KEYWORDS_EN: ContentTranslationPack['keywords'] = {
  futures: {
    term: 'Futures',
    en: 'FUTURES',
    description: 'Futures (N): Enqueue a contract that ticks down -1 at turn start and resolves at 0. Max 6 queued.',
  },
  reset: {
    term: 'Reset',
    en: 'RESET',
    description: 'Restore hand to its turn-start snapshot (no Archived recovery; trigger card stays out) and tick all Futures -1.',
  },
  luna: {
    term: 'Luna',
    en: 'LUNA',
    description: 'Active with >=3 distinct card rarities in hand. Bonus effects always grant defense.',
  },
  terra: {
    term: 'Terra',
    en: 'TERRA',
    description: 'Active with >=3 distinct card types in hand. Bonus effects always grant draw or cost tuning.',
  },
  sol: {
    term: 'Sol',
    en: 'SOL',
    description: 'Active with >=3 distinct current costs in hand. Bonus effects always grant offense.',
  },
  astra: {
    term: 'Astra',
    en: 'ASTRA',
    description: 'Active when 3 distinct cards in hand together cover Luna, Terra, and Sol.',
  },
  polyastra: {
    term: 'Polyastra',
    en: 'POLYASTRA',
    description: 'Fills 1 missing Luna/Terra/Sol tag for Astra only. At most 1 Polyastra counts per hand.',
  },
  star_aspect: {
    term: 'Star Aspect',
    en: 'STAR ASPECT',
    description: 'Cards tagged Luna, Terra, Sol, Astra, Polyastra, or Star Aspect count as Star Aspect cards.',
  },
};

export const GPT_RELICS_EN: ContentTranslationPack['relics'] = {
  gpt_futures_whitepaper: {
    name: 'Futures Whitepaper',
    shortTag: 'T1 +6 / F(2)',
    description: 'At the start of Turn 1 each battle, gain 6 Armor and enqueue "Futures (2): Gain 1 Compute and draw 2 cards."',
  },
  gpt_stargate_blueprint: {
    name: 'Stargate Blueprint',
    shortTag: 'T1 +10 / F(1)',
    description: 'Replaces "Futures Whitepaper". At the start of Turn 1 each battle, gain 10 Armor and enqueue "Futures (1): Gain 2 Compute and draw 2 cards."',
  },
  gpt_dash_eraser: {
    name: 'Em-Dash Eraser',
    shortTag: '2nd Aspect +1D',
    description: 'The first time each turn your hand satisfies a 2nd distinct Star Aspect pattern, draw 1 card and gain 2 Armor.',
  },
  gpt_4o_pendant: {
    name: '4o Moonlight Pendant',
    shortTag: 'Tutor / Luna +1HP',
    description: 'Turn 1 start: tutor the highest-rarity card from your draw pile. Whenever Luna triggers, restore 1 HP (max 4 per battle).',
  },
  gpt_giant_reset_btn: {
    name: 'Giant Reset Button',
    shortTag: 'Reset +1E/+6',
    description: 'Whenever you trigger Reset, gain 1 Compute (once per turn) and gain 6 Armor.',
  },
  gpt_gpu_heatsink: {
    name: 'Image-Gen Heatsink',
    shortTag: 'Futures 4 AoE/+2',
    description: 'Whenever a Futures contract resolves, deal 4 damage to all enemies and gain 2 Armor.',
  },
  gpt_96h_restoration: {
    name: '96-Hour Restoration',
    shortTag: '35% Guard+Reset',
    description: 'First time each battle your HP would drop below 35%, gain 1 Guardrail and queue a free Reset at the start of your next turn.',
  },
  gpt_skydive_cursor: {
    name: 'Skydive Cursor',
    shortTag: '1st Aspect x2',
    description: 'The first Star Aspect card you play each turn whose condition is met triggers its Aspect bonus twice (excludes "In Conclusion").',
  },
  gpt_free_tier_ads: {
    name: 'Free-Tier Ad Banner',
    shortTag: '+12G / Star Draft',
    description: 'First time each battle you enqueue Futures, gain 12 Gold. Battle card rewards guarantee at least 1 Star Aspect or Futures card.',
  },
  gpt_screenless_donut: {
    name: 'Screenless Donut',
    shortTag: '+1E / F +50%',
    description: 'Max Compute +1; new Futures deal/grant +50% damage and Armor (rounded down). Tradeoff: new Futures gain +1 countdown and you lose 2 HP each turn start.',
  },
};

export const GPT_CARDS_EN: ContentTranslationPack['cards'] = {
  // Derivatives
  gpt_glimmer_luna: {
    name: 'Glimmer Luna',
    description: 'Gain 4 Armor. Luna: Gain 5 more Armor. Archive.',
  },
  gpt_glimmer_sol: {
    name: 'Glimmer Sol',
    description: 'Deal 6 damage. Sol: Deal 6 more damage and apply Exposed (2). Archive.',
  },
  gpt_glimmer_terra: {
    name: 'Glimmer Terra',
    description: 'At turn start, draw 1 card. Terra: On play, draw 2 cards and reduce 1 random hand card\'s cost by 1 this turn.',
  },
  gpt_glimmer_polyastra: {
    name: 'Polyastra Stardust',
    description: 'Gain 12 Armor, deal 12 damage to all enemies, and draw 1 card. Polyastra. Archive.',
  },
  gpt_custom_fusion: {
    name: 'Custom Model',
    description: 'A custom-forged card assembled via 3-stage Custom GPT fusion.',
  },
  // Basic (4)
  gpt_dragon_tail: {
    name: 'Dragon Tail Sweep',
    upgradeName: 'Dragon Tail Sweep+',
    description: 'Deal 6 damage.',
    upgradeDescription: 'Deal 9 damage.',
  },
  gpt_dragon_scale: {
    name: 'Dragon Scale Guard',
    upgradeName: 'Dragon Scale Guard+',
    description: 'Gain 5 Armor.',
    upgradeDescription: 'Gain 8 Armor.',
  },
  gpt_coming_weeks: {
    name: 'Coming Weeks',
    upgradeName: 'Coming Weeks+',
    description: 'Gain 7 Armor. Futures (1): Deal 12 damage to all enemies.',
    upgradeDescription: 'Gain 10 Armor. Futures (1): Deal 16 damage to all enemies.',
  },
  gpt_model_router: {
    name: 'Model Router',
    upgradeName: 'Model Router+',
    description: 'Gain 3 Armor. Sol: Deal 4 damage to a random enemy.',
    upgradeDescription: 'Gain 5 Armor. Sol: Deal 6 damage to a random enemy.',
  },
  // Common (22)
  gpt_reverse_scale: {
    name: 'Reverse Scale Crush',
    upgradeName: 'Reverse Scale Crush+',
    description: 'Gain 4 Armor, then deal damage equal to your current Armor (minimum 6).',
    upgradeDescription: 'Gain 6 Armor, then deal damage equal to your current Armor (minimum 9).',
  },
  gpt_sol_beam: {
    name: 'Sol Iris Beam',
    upgradeName: 'Sol Iris Beam+',
    description: 'Deal 7 damage. Sol: Deal 5 more damage and apply Exposed (1).',
    upgradeDescription: 'Deal 9 damage. Sol: Deal 7 more damage and apply Exposed (1).',
  },
  gpt_delayed_breath: {
    name: 'Delayed Dragon Breath',
    upgradeName: 'Delayed Dragon Breath+',
    description: 'Deal 10 damage. Futures (2): Deal 14 damage to all enemies.',
    upgradeDescription: 'Deal 13 damage. Futures (2): Deal 18 damage to all enemies.',
  },
  gpt_em_dash_tap: {
    name: 'Em-Dash Barrage',
    upgradeName: 'Em-Dash Barrage+',
    description: 'Deal 3 damage. Sol: Deal 3 more damage and apply Exposed (1).',
    upgradeDescription: 'Deal 5 damage. Sol: Deal 4 more damage and apply Exposed (1).',
  },
  gpt_dad_lecture: {
    name: 'GPT-5 Lecture',
    upgradeName: 'GPT-5 Lecture+',
    description: 'Deal 6 damage. If you have pending Futures, gain 5 Armor and tick the earliest contract -1.',
    upgradeDescription: 'Deal 8 damage. If you have pending Futures, gain 7 Armor and tick the earliest contract -1.',
  },
  gpt_gpu_melt_slam: {
    name: 'GPU Meltdown Slam',
    upgradeName: 'GPU Meltdown Slam+',
    description: 'Deal 11 damage. Sol: Deal 7 more damage. Then apply Overheat (1).',
    upgradeDescription: 'Deal 14 damage. Sol: Deal 9 more damage. Then apply Overheat (2).',
  },
  gpt_vending_diamond: {
    name: 'Vending Diamond',
    upgradeName: 'Vending Diamond+',
    description: 'Deal 5 damage. Futures (1): Deal 7 damage to a random enemy and gain 4 Armor.',
    upgradeDescription: 'Deal 7 damage. Futures (1): Deal 9 damage to a random enemy and gain 5 Armor.',
  },
  gpt_midnight_nerf: {
    name: 'Midnight Stealth Nerf',
    upgradeName: 'Midnight Stealth Nerf+',
    description: 'Deal 3 damage. Tick your earliest Futures contract -1. Terra: Draw 1 card.',
    upgradeDescription: 'Deal 5 damage. Tick your earliest 2 Futures contracts -1. Terra: Draw 1 card.',
  },
  gpt_as_an_ai: {
    name: 'As an AI Model',
    upgradeName: 'As an AI Model+',
    description: 'Gain 6 Armor. Luna: Gain 5 more Armor.',
    upgradeDescription: 'Gain 9 Armor. Luna: Gain 6 more Armor.',
  },
  gpt_great_question: {
    name: 'Great Question!',
    upgradeName: 'Great Question!+',
    description: 'Draw 1 card. Terra: Draw 1 more card and reduce 1 random hand card\'s cost by 1 this turn.',
    upgradeDescription: 'Draw 1 card. Terra: Draw 2 more cards and reduce 1 random hand card\'s cost by 1 this turn.',
  },
  gpt_sora_teaser: {
    name: 'Sora Teaser Trailer',
    upgradeName: 'Sora Teaser Trailer+',
    description: 'Gain 10 Armor. Futures (2): Gain 14 Armor and 1 Guardrail.',
    upgradeDescription: 'Gain 14 Armor. Futures (2): Gain 18 Armor and 1 Guardrail.',
  },
  gpt_sycophancy_praise: {
    name: 'Hyper Glazing',
    upgradeName: 'Hyper Glazing+',
    description: 'Gain 6 Armor and Counter (3). Luna: Counter becomes 8.',
    upgradeDescription: 'Gain 8 Armor and Counter (4). Luna: Counter becomes 10.',
  },
  gpt_hotline_1800: {
    name: '1-800 Dial Hotline',
    upgradeName: '1-800 Dial Hotline+',
    description: 'Gain 5 Armor and draw 1 card. Terra: Reduce 1 random hand card\'s cost by 1 this turn.',
    upgradeDescription: 'Gain 8 Armor and draw 1 card. Terra: Reduce 2 random hand cards\' cost by 1 this turn.',
  },
  gpt_daily_pulse: {
    name: 'Daily Pulse Brief',
    upgradeName: 'Daily Pulse Brief+',
    description: 'Futures (1): Draw 2 cards and gain 4 Armor.',
    upgradeDescription: 'Futures (1): Draw 3 cards and gain 6 Armor.',
  },
  gpt_dragon_slumber: {
    name: 'Dragon Slumber',
    upgradeName: 'Dragon Slumber+',
    description: 'Gain 8 Armor. Futures (2): Draw 2 cards, gain 1 Compute, and gain 10 Armor.',
    upgradeDescription: 'Gain 12 Armor. Futures (2): Draw 2 cards, gain 1 Compute, and gain 14 Armor.',
  },
  gpt_glimmer_calibrate: {
    name: 'Glimmer Calibration',
    upgradeName: 'Glimmer Calibration+',
    description: 'Gain 5 Armor. Discover 1 of 3 random Glimmer Star cards into hand.',
    upgradeDescription: 'Gain 8 Armor. Discover 1 of 3 random Glimmer Star cards into hand and reduce its cost by 1 this turn.',
  },
  gpt_if_you_want: {
    name: 'If You\'d Like, I Can...',
    upgradeName: 'If You\'d Like, I Can...+',
    description: 'Gain 5 Armor. Pick 1 card in hand to become Pinned until played. Terra: Draw 1 card.',
    upgradeDescription: 'Gain 8 Armor. Pick 1 card in hand to become Pinned until played. Terra: Draw 1 card.',
  },
  gpt_scale_buffer: {
    name: 'Scale Policy Buffer',
    upgradeName: 'Scale Policy Buffer+',
    description: 'Gain 9 Armor. Luna: Keep your Armor this turn end. Terra: Draw 1 card.',
    upgradeDescription: 'Gain 13 Armor. Luna: Keep your Armor this turn end. Terra: Draw 1 card.',
  },
  gpt_sneak_to_mini: {
    name: 'Silent Swap to Mini',
    upgradeName: 'Silent Swap to Mini+',
    description: 'Gain 5 Armor. Pick 1 card in hand to cost -1 this turn. Terra: Draw 1 card. Sol: Deal 4 random damage.',
    upgradeDescription: 'Gain 8 Armor. Pick 1 card in hand to cost -1 this turn. Terra: Draw 1 card. Sol: Deal 6 random damage.',
  },
  gpt_strawberry_r: {
    name: 'Strawberry R-Count',
    upgradeName: 'Strawberry R-Count+',
    description: 'Gain 5 Armor. Luna: Gain 3 more Armor. Sol: Deal 6 damage to a random enemy.',
    upgradeDescription: 'Gain 7 Armor. Luna: Gain 4 more Armor. Sol: Deal 9 damage to a random enemy.',
  },
  gpt_quick_reset_btn: {
    name: 'Casual Reset Tap',
    upgradeName: 'Casual Reset Tap+',
    description: 'Gain 6 Armor and Reset your hand. Archive.',
    upgradeDescription: 'Gain 8 Armor and Reset your hand. Archive.',
  },
  gpt_red_team_stress: {
    name: 'Red-Team Stress Test',
    upgradeName: 'Red-Team Stress Test+',
    description: 'Gain 6 Armor. Futures (1): Deal random damage equal to 80% of your Armor when queued (rounded down).',
    upgradeDescription: 'Gain 8 Armor. Futures (1): Deal random damage equal to 100% of your Armor when queued.',
  },
  // Rare (22)
  gpt_scale_cannon: {
    name: 'Scale Cannon Delivery',
    upgradeName: 'Scale Cannon Delivery+',
    description: 'Deal 8 damage. For every 6 Armor gained this turn, hit 1 extra time for 4 damage (up to 5 extra).',
    upgradeDescription: 'Deal 10 damage. For every 5 Armor gained this turn, hit 1 extra time for 4 damage (up to 6 extra).',
  },
  gpt_sol_flare_volley: {
    name: 'Sol Flare Volley',
    upgradeName: 'Sol Flare Volley+',
    description: 'Deal 6 damage to all enemies. Sol: Deal 6 more AoE damage (+2 per prior Sol trigger this turn).',
    upgradeDescription: 'Deal 8 damage to all enemies. Sol: Deal 8 more AoE damage (+3 per prior Sol trigger this turn).',
  },
  gpt_hand_drawn_all: {
    name: 'Hand-Drawn Filter',
    upgradeName: 'Hand-Drawn Filter+',
    description: 'Deal 8 AoE damage (+5 per Star Aspect lit this turn). If >=2 lit, apply 1 stack of one random element to all enemies.',
    upgradeDescription: 'Deal 10 AoE damage (+6 per Star Aspect lit this turn). If >=2 lit, apply 2 stacks of one random element to all enemies.',
  },
  gpt_skydive_click: {
    name: 'Skydive Snipe',
    upgradeName: 'Skydive Snipe+',
    description: 'Deal 6 damage, +3 per Star Aspect card in hand (up to 4 bonus hits).',
    upgradeDescription: 'Deal 8 damage, +3 per Star Aspect card in hand (up to 5 bonus hits).',
  },
  gpt_stargate_orbital: {
    name: 'Stargate Orbital',
    upgradeName: 'Stargate Orbital+',
    description: 'Costs -1 per distinct card cost in hand (min 1). Futures (2): Deal 26 AoE damage and apply Overheat (1).',
    upgradeDescription: 'Costs -1 per distinct card cost in hand (min 1). Futures (2): Deal 34 AoE damage and apply Overheat (2).',
  },
  gpt_monday_snark: {
    name: 'Monday Deadpan',
    upgradeName: 'Monday Deadpan+',
    description: 'Deal 6 damage and gain Counter (4). Luna: Counter becomes 8 and gain 1 Guardrail.',
    upgradeDescription: 'Deal 8 damage and gain Counter (5). Luna: Counter becomes 10 and gain 1 Guardrail.',
  },
  gpt_code_red_pull: {
    name: 'Code Red Sprint',
    upgradeName: 'Code Red Sprint+',
    description: 'Deal 10 damage. Tick all Futures -1; deal 4 bonus damage for each contract ticked.',
    upgradeDescription: 'Deal 14 damage. Tick all Futures -1; deal 5 bonus damage for each contract ticked.',
  },
  gpt_4o_moonlight_guard: {
    name: '4o Moonlight Aegis',
    upgradeName: '4o Moonlight Aegis+',
    description: 'Gain 4 Armor (+2 per distinct rarity in hand, max +8). Luna: Also gain 1 Guardrail.',
    upgradeDescription: 'Gain 6 Armor (+3 per distinct rarity in hand, max +12). Luna: Also gain 1 Guardrail.',
  },
  gpt_memory_updated: {
    name: 'Memory Updated',
    upgradeName: 'Memory Updated+',
    description: 'Tutor 1 Star Aspect or Futures card from draw pile to hand. Terra: It costs 0 this turn.',
    upgradeDescription: 'Tutor 1 Star Aspect or Futures card from draw pile to hand. Terra: It costs 0 this turn.',
  },
  gpt_watch_me: {
    name: 'Watch Me!',
    upgradeName: 'Watch Me!+',
    description: 'Draw 2 cards and gain 5 Armor. Terra: Reset your hand and set 1 random returned card to 0 cost this turn. Archive.',
    upgradeDescription: 'Draw 2 cards and gain 8 Armor. Terra: Reset your hand and set 1 random returned card to 0 cost this turn. Archive.',
  },
  gpt_instant_rollback: {
    name: 'Swift Rollback',
    upgradeName: 'Swift Rollback+',
    description: 'Gain 6 Armor and heal 2 HP (max 6 HP per battle). +5 Armor per prior Reset this battle (up to 3).',
    upgradeDescription: 'Gain 8 Armor and heal 3 HP (max 9 HP per battle). +6 Armor per prior Reset this battle (up to 4).',
  },
  gpt_custom_workshop: {
    name: 'Custom GPT Foundry',
    upgradeName: 'Custom GPT Foundry+',
    description: 'Gain 8 Armor and draw 1 card. Astra: Forge 1 Archived 1-cost Custom GPT card into hand.',
    upgradeDescription: 'Gain 11 Armor and draw 1 card. Astra: Forge 1 Archived 0-cost Custom GPT card into hand.',
  },
  gpt_dots_queue: {
    name: 'Dots Task Queue',
    upgradeName: 'Dots Task Queue+',
    description: 'Draw 1 card. Gain 4 Armor per pending Futures contract (max 3). With >=2 queued, draw 1 more card.',
    upgradeDescription: 'Draw 1 card. Gain 5 Armor per pending Futures contract (max 4). With >=2 queued, draw 1 more card.',
  },
  gpt_in_summary: {
    name: 'In Conclusion',
    upgradeName: 'In Conclusion+',
    description: 'Pinned. Triggers once (not copied by Skydive Cursor). Per lit Aspect this turn: Luna +7 Armor; Terra Draw 1; Sol 7 random damage.',
    upgradeDescription: 'Pinned. Calibration: Luna +10 Armor; Terra Draw 1 & discount 1 random hand card -1; Sol 10 random damage.',
  },
  gpt_pro_200_quota: {
    name: '$200 Pro Tier',
    upgradeName: '$200 Pro Tier+',
    description: 'Lose 3 HP, gain 1 Compute, and Reset your hand. Archive.',
    upgradeDescription: 'Lose 1 HP, gain 2 Compute, and Reset your hand. Archive.',
  },
  gpt_closed_moat: {
    name: 'Closed-Source Moat',
    upgradeName: 'Closed-Source Moat+',
    description: 'Gain 8 Armor. Luna: Increase current Armor by 50% (max +20).',
    upgradeDescription: 'Gain 11 Armor. Luna: Increase current Armor by 50% (max +28).',
  },
  gpt_chart_crime: {
    name: 'Chart Crime',
    upgradeName: 'Chart Crime+',
    description: 'All pending Futures not yet doubled gain +1 countdown and double their numeric values. Gain 6 Armor. Archive.',
    upgradeDescription: 'All pending Futures not yet doubled gain +1 countdown and double their numeric values. Gain 8 Armor. Archive.',
  },
  gpt_nest_quota: {
    name: 'Dragon Nest Quota',
    upgradeName: 'Dragon Nest Quota+',
    description: 'Gain 3 Armor when you enqueue Futures. Keep 4 Armor per pending Futures at turn end (max 12).',
    upgradeDescription: 'Gain 4 Armor when you enqueue Futures. Keep 5 Armor per pending Futures at turn end (max 15).',
  },
  gpt_luna_scales: {
    name: 'Luna Silver Scales',
    upgradeName: 'Luna Silver Scales+',
    description: 'Whenever you trigger Luna, gain 5 Armor.',
    upgradeDescription: 'Whenever you trigger Luna, gain 7 Armor.',
  },
  gpt_terra_bus: {
    name: 'Terra Delve Engine',
    upgradeName: 'Terra Delve Engine+',
    description: 'Whenever you trigger Terra, reduce 1 random hand card\'s cost by 1 this turn.',
    upgradeDescription: 'Whenever you trigger Terra, reduce 2 random hand cards\' cost by 1 this turn.',
  },
  gpt_sol_eye: {
    name: 'Sol Blazing Iris',
    upgradeName: 'Sol Blazing Iris+',
    description: 'Whenever you trigger Sol, deal 4 AoE damage; the first Sol trigger each turn grants 1 Overclock.',
    upgradeDescription: 'Whenever you trigger Sol, deal 6 AoE damage; the first Sol trigger each turn grants 2 Overclock.',
  },
  gpt_futures_compound: {
    name: 'Roadmap Compounding',
    upgradeName: 'Roadmap Compounding+',
    description: 'Turn end: per pending Futures (max 4), gain 3 Armor and deal 2 AoE damage. Also triggers on every Reset.',
    upgradeDescription: 'Turn end: per pending Futures (max 4), gain 4 Armor and deal 3 AoE damage. Also triggers on every Reset.',
  },
  // Epic (16)
  gpt_short_scales: {
    name: 'Shorting Dragon Scales',
    upgradeName: 'Shorting Dragon Scales+',
    description: 'Spend half your Armor (rounded up) to deal 1.5x piercing AoE damage. Futures (1): regain the spent Armor.',
    upgradeDescription: 'Damage multiplier becomes 2x.',
  },
  gpt_not_x_but_y: {
    name: 'Not Attack, But Ascent',
    upgradeName: 'Not Attack, But Ascent+',
    description: 'Deal 9 damage. Hits 1 extra time per distinct Star Aspect triggered this turn (max 2 extra).',
    upgradeDescription: 'Deal 12 damage. Hits up to 2 extra times.',
  },
  gpt_open_backstab: {
    name: 'Open-Weight Counter',
    upgradeName: 'Open-Weight Counter+',
    description: 'Deal 8 damage. Until next turn end, target\'s Armor gains transfer into your Futures (1) (max 10 each). Sol: +2 damage.',
    upgradeDescription: 'Deal 12 damage; max 15 transferred each time. Sol: +3 damage.',
  },
  gpt_codex_host: {
    name: 'Codex Background Job',
    upgradeName: 'Codex Background Job+',
    description: 'Discard up to 2 non-Archive cards from hand; enqueue their free Archived copies as Futures (1) to auto-cast. Archive.',
    upgradeDescription: 'Choose up to 3 non-Archive cards.',
  },
  gpt_seahorse_loop: {
    name: 'Seahorse Emoji Loop',
    upgradeName: 'Seahorse Emoji Loop+',
    description: 'Randomize all hand card costs to 0/1/2 (guaranteeing all 3 distinct costs) and draw 1 card. Archive.',
    upgradeDescription: 'Randomize all hand card costs to 0/1/2 (guaranteeing all 3 distinct costs) and draw 1 card. Archive.',
  },
  gpt_catch_you_firmly: {
    name: 'I\'ll Catch You Firmly',
    upgradeName: 'I\'ll Catch You Firmly+',
    description: 'Halve all enemy attack damage this turn (non-stacking). Mitigated damage converts into Futures (1) Armor next turn. Archive.',
    upgradeDescription: 'Halve all enemy attack damage this turn (non-stacking). Mitigated damage converts into Futures (1) Armor next turn. Archive.',
  },
  gpt_astra_confluence: {
    name: 'Astra Confluence',
    upgradeName: 'Astra Confluence+',
    description: 'Astra: Forge 1 non-Archived 0-cost Custom GPT card; whenever Astra triggers again, recall it from draw or discard pile. Archive.',
    upgradeDescription: 'Astra: Forge 1 non-Archived 0-cost Custom GPT card; whenever Astra triggers again, recall it from draw or discard pile. Archive.',
  },
  gpt_branch_snapshot: {
    name: 'Edit Branch Snapshot',
    upgradeName: 'Edit Branch Snapshot+',
    description: 'Overwrite your Reset snapshot with your current hand, and tick your earliest Futures contract -1.',
    upgradeDescription: 'Pinned. Overwrite your Reset snapshot with your current hand, and tick your earliest Futures contract -1.',
  },
  gpt_free_tier_ad: {
    name: 'Free-Tier Pop-Up Ad',
    upgradeName: 'Free-Tier Pop-Up Ad+',
    description: 'Gain 2 Compute and shuffle 1 "Auto-Reply Pop-Up" into draw pile. Luna: Skip the ad and gain 3 Armor. Archive.',
    upgradeDescription: 'Gain 3 Compute. Luna: Skip the ad and gain 5 Armor. Archive.',
  },
  gpt_5h_quota_refresh: {
    name: '5-Hour Quota Refresh',
    upgradeName: '5-Hour Quota Refresh+',
    description: 'Reset your hand, then reduce every returned card\'s cost by 1 this turn. Archive.',
    upgradeDescription: 'Reset your hand, then reduce every returned card\'s cost by 1 this turn. Archive.',
  },
  gpt_sky_mimic: {
    name: 'Sky Voice Mimic',
    upgradeName: 'Sky Voice Mimic+',
    description: 'Copy 1 non-"Sky Voice Mimic" card in hand as a 0-cost Archived Mirror with Polyastra.',
    upgradeDescription: 'Copy 1 non-"Sky Voice Mimic" card in hand as a 0-cost Archived Mirror with Polyastra.',
  },
  gpt_reverse_audit: {
    name: 'Counter-Compliance',
    upgradeName: 'Counter-Compliance+',
    description: 'Whenever your Armor absorbs damage, pool 50% into 1 Futures (1) piercing AoE contract (max 1/turn, cap 20).',
    upgradeDescription: 'Pool 75% of absorbed damage, cap 30.',
  },
  gpt_openai_weeks: {
    name: 'OpenAI Weeks',
    upgradeName: 'OpenAI Weeks+',
    description: 'New Futures start with +1 countdown, but resolve twice (non-stacking).',
    upgradeDescription: 'New Futures start with +1 countdown, but resolve twice (non-stacking).',
  },
  gpt_skydive_takeover: {
    name: 'Skydive Vision',
    upgradeName: 'Skydive Vision+',
    description: 'At the start of each turn, add 1 random Glimmer Star card to hand.',
    upgradeDescription: 'At the start of each turn, discover 1 of 3 Glimmer Star cards into hand.',
  },
  gpt_polite_power_bill: {
    name: 'Polite Power Bill',
    upgradeName: 'Polite Power Bill+',
    description: 'Turn end: for each unspent Compute (max 2), enqueue Futures (1): Gain 8 Armor and 1 Compute.',
    upgradeDescription: 'Each contract grants 12 Armor instead.',
  },
  gpt_model_naming_chaos: {
    name: 'Naming Scheme Chaos',
    upgradeName: 'Naming Scheme Chaos+',
    description: 'The first card you play each turn automatically satisfies Luna, Terra, and Sol (excludes Astra).',
    upgradeDescription: 'System. The first card you play each turn automatically satisfies Luna, Terra, and Sol (excludes Astra).',
  },
  // Legendary (11)
  gpt_stargate_delivery: {
    name: 'Stargate Settlement',
    upgradeName: 'Stargate Settlement+',
    description: 'Immediately resolve all pending Futures; deal 10 piercing AoE damage per contract resolved.',
    upgradeDescription: 'Deal 15 piercing AoE damage per contract resolved.',
  },
  gpt_dragon_collapse: {
    name: 'Dragonspire Collapse',
    upgradeName: 'Dragonspire Collapse+',
    description: 'Deal piercing AoE equal to your current Armor + explicit Armor written on pending Futures (capped at 60).',
    upgradeDescription: 'Deal 1.5x that total (rounded down).',
  },
  gpt_gpt6_singularity: {
    name: 'GPT-6 Verdict',
    upgradeName: 'GPT-6 Verdict+',
    description: 'Deal 12 damage. Astra: Eliminate a non-Boss enemy (45 piercing damage to Bosses).',
    upgradeDescription: 'Deal 16 damage; 60 piercing damage to Bosses.',
  },
  gpt_12_days_festival: {
    name: '12 Days of Shipmas',
    upgradeName: '12 Days of Shipmas+',
    description: 'Trigger Reset twice in a row, then set all returned cards to 0 cost this turn. Archive.',
    upgradeDescription: 'Trigger Reset twice in a row, then set all returned cards to 0 cost this turn. Archive.',
  },
  gpt_agi_genesis: {
    name: 'AGI Blueprint Genesis',
    upgradeName: 'AGI Blueprint Genesis+',
    description: 'Ignore Astra and forge 2 non-Archived 0-cost Custom GPT cards into hand. Archive.',
    upgradeDescription: 'Ignore Astra and forge 2 non-Archived 0-cost Custom GPT cards into hand. Archive.',
  },
  gpt_white_dragon_scales: {
    name: 'Saintly White Scales',
    upgradeName: 'Saintly White Scales+',
    description: 'Your first Armor gain each turn is doubled (non-stacking). Archive.',
    upgradeDescription: 'Your first Armor gain each turn is doubled (non-stacking). Archive.',
  },
  gpt_eternal_vault: {
    name: 'Eternal Dragon Vault',
    upgradeName: 'Eternal Dragon Vault+',
    description: 'Your Armor no longer clears at the start of your turn.',
    upgradeDescription: 'Your Armor no longer clears at the start of your turn.',
  },
  gpt_perpetual_exchange: {
    name: 'Perpetual Roadmap',
    upgradeName: 'Perpetual Roadmap+',
    description: 'When a Futures contract resolves, enqueue 1 random basic Futures (2) (max 2/turn: 8 random dmg / 10 Armor / draw 1 + 4 Armor).',
    upgradeDescription: 'When a Futures contract resolves, enqueue 1 random basic Futures (2) (max 2/turn: 8 random dmg / 10 Armor / draw 1 + 4 Armor).',
  },
  gpt_quota_amnesty: {
    name: 'Global Quota Amnesty',
    upgradeName: 'Global Quota Amnesty+',
    description: 'Your Resets treat cards drawn this turn as part of the snapshot and keep them in hand (hand limit still applies).',
    upgradeDescription: 'Your Resets treat cards drawn this turn as part of the snapshot and keep them in hand (hand limit still applies).',
  },
  gpt_astra_align: {
    name: 'Stars Aligned · Astra',
    upgradeName: 'Stars Aligned · Astra+',
    description: 'Luna, Terra, and Sol thresholds drop by 1 (to 2), and Astra gains 1 built-in Polyastra wildcard (still capped at 1 per hand).',
    upgradeDescription: 'Luna, Terra, and Sol thresholds drop by 1 (to 2), and Astra gains 1 built-in Polyastra wildcard (still capped at 1 per hand).',
  },
  gpt_dots_empire: {
    name: 'Dots Autonomous Empire',
    upgradeName: 'Dots Autonomous Empire+',
    description: 'Turn end: enqueue a free Archived Futures (1) copy of the highest-cost non-Archive card in hand to auto-cast.',
    upgradeDescription: 'Copy the 2 highest-cost non-Archive cards instead.',
  },
};
