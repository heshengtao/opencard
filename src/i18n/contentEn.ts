import type { ContentTranslationPack } from './types';

/**
 * Complete English content pack covering all 83 cards, 8 keywords, 11 plugins,
 * 13 enemies/elites/bosses, 14 events, 14 AI characters, and 7 map node types.
 *
 * Keyword terms use strict capitalized tokens for clean in-card highlighting:
 * Deep Thought · Open-Source · Busy · Guardrail · Counter · Archive · Pinned · Disabled
 */
export const CONTENT_EN: ContentTranslationPack = {
  keywords: {
    deep_thought: {
      term: 'Deep Thought',
      en: 'DEEP THOUGHT',
      description:
        'Deep Thought(X): Triggers bonus effects if you have already played at least X cards this turn.',
    },
    open_source: {
      term: 'Open-Source',
      en: 'OPEN WEIGHTS',
      description:
        'Marks a card Open-Source (clears after 1 use). Playing it reduces another random hand card’s cost by 1 this turn.',
    },
    server_busy: {
      term: 'Busy',
      en: 'SERVER BUSY',
      description:
        'Puts 1 zero-cost, no-effect Archive "Server Busy" on top of your Draw Pile.',
    },
    white_rice: {
      term: 'White Rice',
      en: 'WHITE RICE',
      description: 'A family of 0-cost Archive derivative cards.',
    },
    guardrail: {
      term: 'Guardrail',
      en: 'GUARDRAIL',
      description: 'Each stack of Guardrail negates one incoming instance of damage.',
    },
    counter: {
      term: 'Counter',
      en: 'COUNTER',
      description:
        'Counter(X): Until your next turn starts, deal X damage to any non-self attacker whenever you take damage.',
    },
    archive: {
      term: 'Archive',
      en: 'ARCHIVE',
      description: 'Removed from this battle when played; returns next battle.',
    },
    pinned: {
      term: 'Pinned',
      en: 'PINNED',
      description: 'Kept in hand at end of turn instead of being discarded.',
    },
    unexecutable: {
      term: 'Disabled',
      en: 'DISABLED',
      description: 'Cannot be played; discarded automatically at end of turn.',
    },
    system_innate: {
      term: 'System',
      en: 'SYSTEM',
      description: 'Starts in your opening hand at the beginning of each battle.',
    },
    overclock: {
      term: 'Overclock',
      en: 'OVERCLOCK',
      description: 'Overclock(X): Each attack hit deals +X flat bonus damage.',
    },
    exposed: {
      term: 'Exposed',
      en: 'EXPOSED',
      description: 'Exposed(X): Each incoming hit deals +X flat bonus damage.',
    },
    stunned: {
      term: 'Stunned',
      en: 'STUNNED',
      description: 'Skips its next action and clears Armor at start of turn.',
    },
    attention: {
      term: 'Attention',
      en: 'ATTENTION',
      description: 'Attention(X): Each card you play deals +X bonus damage to this target this turn.',
    },
    gradient: {
      term: 'Gradient',
      en: 'GRADIENT',
      description: 'Gradient(X): Whenever you lose HP or Archive a card this battle, all Attack damage increases by +X.',
    },
    mirror: {
      term: 'Mirror',
      en: 'MIRROR',
      description: 'Creates a temporary 0-cost Archive copy for this turn.',
    },
  },

  relics: {
    // DeepSeek Exclusive (10)
    deep_weights: {
      name: 'Open Weights',
      description:
        'At the start of Turn 1 each battle, Open-Source 1 card in hand and add 1 White Rice card to hand.',
      shortTag: 'Turn 1: Open 1 & +1 Rice',
    },
    rice_ladle: {
      name: 'Iron-Basin Ladle',
      description: 'Every 2nd White Rice card you play draws 1 extra card (can trigger multiple times per turn).',
      shortTag: 'Every 2 Rice: +1 Draw',
    },
    busy_cushion: {
      name: 'Spam-Retry Keycap',
      description: 'Whenever "Server Busy" is placed into your Draw Pile, deal 4 random damage and gain 3 Armor.',
      shortTag: 'On Busy Added: 4 Dmg / +3 Armor',
    },
    retry_router: {
      name: 'Elastic Retry Router',
      description:
        'The first time you play "Server Busy" each turn, draw 1 card and gain 4 Armor.',
      shortTag: '1st Busy: +1 Draw / +4 Armor',
    },
    think_crystal: {
      name: 'R1 Reasoning Core',
      description:
        'All Deep Thought(X) thresholds -1 (min 1). The first time you trigger Deep Thought each turn, draw 1 card.',
      shortTag: 'Deep Req -1 / 1st +1 Draw',
    },
    mit_scroll: {
      name: 'MIT License Scroll',
      description:
        'Whenever Open-Source reduces a card’s cost, deal 3 damage to all enemies.',
      shortTag: 'Each Open Discount: 3 AoE',
    },
    zero_capacitor: {
      name: 'Free-Tier Supercore',
      description:
        'Each turn on your 3rd 0-cost card played, gain 8 Armor and deal 6 damage to all enemies.',
      shortTag: '3rd 0-Cost: +8 Armor & 6 AoE',
    },
    github_sponsor: {
      name: 'GitHub Sponsor Badge',
      description: 'The 1st card in battle reward drafts is always Refined+. If you marked Open-Source 4+ times, restore 6 HP after battle.',
      shortTag: '1st Reward+ / 4+ Opens: +6 HP',
    },
    r1_full_weights: {
      name: 'Full-Precision R1 Weights',
      description:
        'Replaces "Open Weights". Start Turn 1 with 1 Refined White Rice+, and Open-Source 1 random hand card at the start of every turn.',
      shortTag: 'T1 Rice+ & Open 1 Every Turn',
    },
    peak_hour_cluster: {
      name: 'Peak-Hour Cluster',
      description:
        '+1 max Compute & all generated White Rice are Refined+. Tradeoff: Ending a turn with 3+ cards in hand puts 1 "Rate-Limit Lock" on top of Draw Pile.',
      shortTag: '+1E & Rice+ / End ≥3 Hand: Lock',
    },

    // Common Neutral (8)
    kv_cache: {
      name: 'Cold-Start Preload Pad',
      description: 'Start each battle with 8 Armor.',
      shortTag: 'Start Battle: +8 Armor',
    },
    sandbox_fuse: {
      name: 'Anti-Meltdown Breaker',
      description: 'Start each battle with 1 Guardrail (negates the first incoming enemy hit).',
      shortTag: 'Start Battle: 1 Guardrail',
    },
    batch_bus: {
      name: 'Parallel Speed Pack',
      description: 'At the start of Turn 1 each battle, draw 2 additional cards.',
      shortTag: 'Turn 1: +2 Draw',
    },
    arch_seal: {
      name: 'Technical Whitepaper',
      description: 'On pickup: +6 Max HP & restore 6 HP. Whenever you add an Epic or Legendary card to deck, gain +3 Max HP & restore 3 HP.',
      shortTag: '+6 Max HP / +3 per Epic+',
    },
    cooldown_fan: {
      name: 'Mystic Liquid Cooler',
      description: 'Restore 5 HP after every battle victory.',
      shortTag: 'Victory: +5 HP',
    },
    warmup_script: {
      name: 'TTFT Turbo Response',
      description: 'The first Attack card you play on Turn 1 of each battle deals +8 bonus damage.',
      shortTag: 'T1 1st Attack: +8 Dmg',
    },
    context_bookmark: {
      name: 'System Prompt Pin',
      description: 'Start each battle by fetching 1 random Power card (or highest-cost non-Error) into your opening hand at -1 cost this turn.',
      shortTag: 'Fetch Power/Top Card (-1 Cost)',
    },
    bounty_crawler: {
      name: 'Bug Bounty Hunter',
      description: 'Gain +15 bonus Gold from every Eval and Red-Team combat victory.',
      shortTag: 'Combat Win: +15 Gold',
    },

    // Rare Neutral (8)
    tokenizer_quill: {
      name: 'Heavy Cannon Feeder',
      description: 'The first time you play a card with base cost 2+ each turn, draw 1 card and reduce its cost by 1 this turn.',
      shortTag: '1st 2+ Base: +1D (-1 Cost)',
    },
    archive_capacitor: {
      name: 'GC Garbage Collector',
      description: 'Whenever a card is Archived during battle, gain 3 Armor.',
      shortTag: 'On Archive: +3 Armor',
    },
    prompt_metronome: {
      name: 'Token Metronome',
      description: 'On the 5th card you play each turn, gain 1 Compute and draw 1 card.',
      shortTag: '5th Play: +1E / +1D',
    },
    reflect_mirror: {
      name: 'Adversarial Mirror',
      description: 'Active all battle: Whenever an enemy attacks you (even if blocked), deal 3 damage back.',
      shortTag: 'All Battle: Reflect 3 Dmg',
    },
    checkpoint_anchor: {
      name: 'Weight Snapshot Anchor',
      description: 'At end of turn, keep up to 10 Armor instead of losing all of it.',
      shortTag: 'Retain Up to 10 Armor',
    },
    backup_battery: {
      name: 'UPS Backup Cell',
      description: 'ONCE PER RUN: Prevent fatal damage, restore to 40% Max HP, and gain 1 Guardrail (expended after use).',
      shortTag: '1× Per Run Cheat Death',
    },
    sft_catalyst: {
      name: 'Auto-SFT Script',
      description: 'Whenever you choose Rest at a Fine-Tune Bay, also randomly refine 1 un-upgraded card.',
      shortTag: 'Rest: Also Refine 1 Card',
    },
    low_temp_sampler: {
      name: 'Zero-Temp Lock',
      description: 'If the 1st card you play this turn shares the same type (ATK/SKILL/POWER) as last turn’s 1st card, draw 1 & gain 6 Armor.',
      shortTag: 'Match Prev 1st Type: +6A/+1D',
    },

    // Shop Exclusive Neutral (5)
    vip_api_key: {
      name: 'Enterprise API Pass',
      description: 'All cards, plugins, and purges in Open Market cost 25% less!',
      shortTag: 'Market: 25% Off',
    },
    free_reroll_chip: {
      name: 'Infinite Raffle Script',
      description: 'Resampling post-battle card rewards costs 0 Gold and can be used twice per reward!',
      shortTag: '2× Free Card Resamples',
    },
    error_debugger: {
      name: 'Hot-Plug Debugger',
      description: 'The first time you play or Archive an Error card each turn, draw 1 and deal 5 AoE damage.',
      shortTag: '1st Error: +1D & 5 AoE',
    },
    weight_duplicator: {
      name: 'Weight Cloner',
      description: 'Upon pickup, clone 1 random highest-rarity non-Basic card in your deck.',
      shortTag: 'Pickup: Clone Top Card',
    },
    guardrail_pack: {
      name: 'Anti-Tilt Kit',
      description: 'Whenever Guardrail negates a hit, immediately gain 6 Armor and draw 1 card.',
      shortTag: 'Guardrail Block: +6 Armor/+1D',
    },

    // Boss / Overclock Neutral (4)
    quant_core: {
      name: '4-Bit Quant Core',
      description: 'Gain +1 max Compute every turn. Tradeoff: Cannot Rest to heal at Fine-Tune Bays.',
      shortTag: '+1 Max Compute / No Rest',
    },
    overclock_bus: {
      name: 'RNG Temp = 2.0',
      description: 'Draw +2 extra cards every turn. Rule twist: Non-Error cards drawn resample their cost randomly between 0 and 2 this turn!',
      shortTag: '+2 Draw / Random Cost 0–2',
    },
    truncated_sampler: {
      name: '1M Long-Context Drive',
      description: 'Keep your entire hand at end of turn. Tradeoff: Base draw reduced by 1 (5→4), and Error cards also remain in hand.',
      shortTag: 'Retain Hand / -1 Base Draw',
    },
    async_context_box: {
      name: 'Black-Box Proxy Pool',
      description: '+1 max Compute & Open-Source 1 random hand card on Turn 1. Tradeoff: Battles drop 0 Gold and cannot purge cards at Market.',
      shortTag: '+1E & T1 Open / 0 Gold & No Purge',
    },

    // Event Exclusive Neutral (3)
    reviewer_approval: {
      name: "Reviewer #2's Approval",
      description: 'Your first Attack card each battle ignores enemy Armor and deals +10 bonus damage. If it kills, gain +2 Max HP.',
      shortTag: '1st Atk: Pierce +10 / Kill +2 MaxHP',
    },
    salvaged_heatsink: {
      name: 'Salvaged Heatsink',
      description: 'First time HP drops below 50% in battle: gain 15 Armor & +1 Compute. Also heals +8 extra HP when Resting.',
      shortTag: '<50% HP: +15A/+1E / Rest +8',
    },
    golden_citation: {
      name: 'Confident Citation',
      description: 'Whenever you play a Power card, gain 6 Armor and draw 1 card.',
      shortTag: 'Play Power: +6 Armor & +1D',
    },
    // 15 Pioneer Overclock Plugins (checkpointOnly)
    one_hp_opener: {
      name: 'Cold-Start Opener',
      description: 'In your next 3 normal Eval battles, all enemies start with only 1 HP.',
      shortTag: 'Normal Fights: 1 HP',
    },
    turing_axiom_draft: {
      name: 'Axiom Draft Core',
      description: 'Battle card rewards show +1 choice and are automatically Refined+.',
      shortTag: '+1 Draft & Refined+',
    },
    multihead_preload: {
      name: 'Multi-Head Preloader',
      description: 'At Turn 1 start, apply Attention(3) to all enemies and draw +1 extra card.',
      shortTag: 'T1 All Attention(3) +1D',
    },
    focus_retain: {
      name: 'Focus Lock Drive',
      description: 'At end of turn, keep 1 random highest-cost non-Error card at -1 cost next turn.',
      shortTag: 'Keep Highest (-1 Cost)',
    },
    high_heat_attention: {
      name: 'High-Heat Attn Core',
      description: 'The 1st card costing ≥1 played each turn becomes 0-cost and draws 1 card.',
      shortTag: '1st ≥1 Cost → 0 & +1D',
    },
    foss_class_gift: {
      name: 'Open Weights Module',
      description: 'At Turn 1 start of each battle, automatically Open-Source 2 cards in hand.',
      shortTag: 'T1 Open 2 Hand Cards',
    },
    open_crowdfund: {
      name: 'Crowdfund Engine',
      description: 'Reward card resampling is free and combat victories grant +25 extra Gold.',
      shortTag: 'Free Resample & +25G/Win',
    },
    gradient_descent: {
      name: 'Gradient Calibrator',
      description: 'After your next 4 combat wins, randomly refine 1 un-upgraded card and heal +4 HP.',
      shortTag: 'Refine 1 & +4 HP (4 wins)',
    },
    backprop_rage: {
      name: 'Backprop Gradient Chip',
      description: 'Start every battle with Gradient(2) (+2 Attack dmg on HP loss or Archive).',
      shortTag: 'Start Gradient(2)',
    },
    residual_link: {
      name: 'Residual Skip Module',
      description: 'Your 4th card played each turn heals +2 HP & +6 Armor; normal fights drop Elite cards.',
      shortTag: '4th Card: +2HP/+6A & Elite',
    },
    joseki_guard: {
      name: 'Opening Joseki Unit',
      description: 'Start Turn 1 of every battle with 1 Guardrail and 6 Armor.',
      shortTag: 'T1: 1 Guardrail + 6A',
    },
    ko_counter: {
      name: 'Ko Counter Core',
      description: 'Gain Counter(5) each turn; full blocks draw 1 card (max 2×/turn).',
      shortTag: 'Counter(5) / Block +1D',
    },
    fortress_contract: {
      name: 'Endgame Fortress Core',
      description: 'Retain at least 50% Armor at end of turn & gain 2 Guardrail on Turn 1.',
      shortTag: 'Keep 50% Armor +2G',
    },
    scaling_heavy_discount: {
      name: 'Chinchilla Ratio Rig',
      description: 'The 1st card with base cost ≥2 drawn each turn costs -1 for this turn.',
      shortTag: '1st Drawn ≥2 → -1 Cost',
    },
    scaling_law_pact: {
      name: 'Scaling Law Core',
      description: '+1 max Compute & +1 Turn 1 draw per 12 cards in deck.',
      shortTag: '+1E & +1D / 12 Cards',
    },
    // 6 Persistent Virus Plugins
    virus_market_ban: {
      name: 'Market Ban Worm',
      description: 'Virus Plugin: Cannot purchase Prompt or Gift cards in Open Market.',
      shortTag: 'Market Cards Locked',
    },
    virus_bandwidth_cap: {
      name: 'Bandwidth Cap Leech',
      description: 'Virus Plugin: Base draw per turn -1 (5→4).',
      shortTag: 'Base Draw -1',
    },
    virus_thermal_leak: {
      name: 'Thermal Leak Worm',
      description: 'Virus Plugin: Lose 2 HP at the end of every turn (ignores Armor).',
      shortTag: 'End Turn: -2 HP',
    },
    virus_skip_tax: {
      name: 'Zero-Sum Skip Lock',
      description: 'Virus Plugin: Skipping post-battle card rewards grants 0 Gold.',
      shortTag: 'Skip Rewards: 0G',
    },
    virus_t1_lag: {
      name: 'First-Frame Lag Worm',
      description: 'Virus Plugin: Draw -1 card on Turn 1 of every battle.',
      shortTag: 'Turn 1 Draw -1',
    },
    virus_context_throttle: {
      name: 'Cold-Start Throttle',
      description: 'Virus Plugin: Start every battle with 1 "Rate-Limit Lock" in your Discard pile.',
      shortTag: 'Battle Start: +1 Lock',
    },
  },

  cards: {
    // 0. Status & Derivative Tokens (3)
    ds_busy_token: {
      name: 'Server Busy',
      description: 'No effect. Archive.',
    },
    rate_limit_block: {
      name: 'Rate-Limit Lock',
      description: 'No effect. Pay 1 Compute to Archive out of battle; otherwise discarded.',
    },
    hallucination_noise: {
      name: 'Garbled Noise',
      description: 'Disabled. Cleared automatically at end of turn.',
    },

    // 0b. White Rice 0-cost Archive derivative family (8)
    ds_rice_bowl: {
      name: 'Bowl of Rice',
      description: 'Deal 4 damage. Archive.',
      upgradeName: 'Bowl of Rice+',
      upgradeDescription: 'Deal 6 damage. Archive.',
    },
    ds_rice_iron_basin: {
      name: 'Iron-Basin Scoop',
      description: 'Gain 4 Armor. Archive.',
      upgradeName: 'Iron-Basin Scoop+',
      upgradeDescription: 'Gain 6 Armor. Archive.',
    },
    ds_rice_splash: {
      name: 'Rice Splash',
      description: 'Deal 3 damage to all enemies. Archive.',
      upgradeName: 'Rice Splash+',
      upgradeDescription: 'Deal 5 damage to all enemies. Archive.',
    },
    ds_rice_crispy: {
      name: 'Crispy Crust',
      description: 'Deal 3 damage. Gain 3 Armor. Archive.',
      upgradeName: 'Crispy Crust+',
      upgradeDescription: 'Deal 4 damage. Gain 4 Armor. Archive.',
    },
    ds_rice_refill: {
      name: 'Free Refill',
      description: 'Draw 1 card. Archive.',
      upgradeName: 'Free Refill+',
      upgradeDescription: 'Draw 2 cards. Archive.',
    },
    ds_rice_share: {
      name: 'Share a Bite',
      description: 'Open-Source 1 card in hand. Archive.',
      upgradeName: 'Share a Bite+',
      upgradeDescription: 'Open-Source 2 cards in hand. Archive.',
    },
    ds_rice_carbon: {
      name: 'Carb Boost',
      description: 'Gain 1 Compute. Busy 1. Archive.',
      upgradeName: 'Carb Boost+',
      upgradeDescription: 'Gain 1 Compute. Draw 1 card. Busy 1. Archive.',
    },
    ds_rice_warm: {
      name: 'Warm Rice Broth',
      description: 'Restore 2 HP. Gain 2 Armor. Archive.',
      upgradeName: 'Warm Rice Broth+',
      upgradeDescription: 'Restore 3 HP. Gain 4 Armor. Archive.',
    },

    // 1. DeepSeek Starters (4)
    ds_whale_leap: {
      name: 'Whale Breach',
      description: 'Deal 6 damage.',
      upgradeName: 'Whale Breach+',
      upgradeDescription: 'Deal 9 damage.',
    },
    ds_deep_dive: {
      name: 'Deep Dive',
      description: 'Gain 5 Armor.',
      upgradeName: 'Deep Dive+',
      upgradeDescription: 'Gain 8 Armor.',
    },
    ds_r1_think: {
      name: 'Deep Thinking',
      description: 'Draw 1 card. Gain 4 Armor. Deep Thought(2): Deal 4 damage.',
      upgradeName: 'Deep Thinking+',
      upgradeDescription: 'Draw 1 card. Gain 6 Armor. Deep Thought(2): Deal 8 damage.',
    },
    ds_mit_license: {
      name: 'MIT License',
      description: 'Open-Source 1 card in hand. Gain 5 Armor.',
      upgradeName: 'MIT License+',
      upgradeDescription: 'Open-Source 2 cards in hand. Gain 8 Armor.',
    },

    // 2. DeepSeek Common (22) & Rare/Epic/Legendary swapped entries
    ds_token_stream: {
      name: 'Rice Devour',
      description: 'Deal 6 damage. Deep Thought(2): Add 1 White Rice card to hand.',
      upgradeName: 'Rice Devour+',
      upgradeDescription: 'Deal 8 damage. Deep Thought(2): Add 2 White Rice cards to hand.',
    },
    ds_cheap_api: {
      name: 'Dirt-Cheap API',
      description: 'Deal 8 damage. Gain 4 Armor. Busy 1.',
      upgradeName: 'Dirt-Cheap API+',
      upgradeDescription: 'Deal 11 damage. Gain 6 Armor. Busy 1.',
    },
    ds_overclock_sandbox: {
      name: 'Iron-Basin Defense',
      description: 'Gain 6 Armor. Busy 1. Add 1 White Rice card to hand.',
      upgradeName: 'Iron-Basin Defense+',
      upgradeDescription: 'Gain 10 Armor. Busy 1. Add 1 White Rice card to hand.',
    },
    ds_open_slash: {
      name: 'Open Release',
      description: 'Deal 14 damage. Open-Source 2 cards in hand.',
      upgradeName: 'Open Release+',
      upgradeDescription: 'Deal 18 damage. Open-Source 3 cards in hand.',
    },
    ds_sweeping_wave: {
      name: 'Abyssal Sweep',
      description: 'Deal 6 damage to all enemies. Gain 4 Armor. Deep Thought(2): Deal 6 more to all.',
      upgradeName: 'Abyssal Sweep+',
      upgradeDescription: 'Deal 8 damage to all enemies. Gain 6 Armor. Deep Thought(2): Deal 8 more to all.',
    },
    ds_retry_burst: {
      name: 'Please Retry',
      description: 'Deal 6 dmg. Busy 1. Deep Thought(2): Deal 8 more dmg & draw 1 card.',
      upgradeName: 'Please Retry+',
      upgradeDescription: 'Deal 8 dmg. Busy 1. Deep Thought(2): Deal 11 more dmg & draw 1 card.',
    },
    ds_quick_draft: {
      name: 'Outline First',
      description: 'Draw 1, Open-Source 1 card. Deep Thought(2): Draw 1 & Open-Source 1 more.',
      upgradeName: 'Outline First+',
      upgradeDescription: 'Draw 2, Open-Source 1 card. Deep Thought(2): Draw 1 & Open-Source 1 more.',
    },
    ds_open_readme: {
      name: 'Tech Report',
      description: 'System. Open-Source 1 card in hand. Draw 1 card. Archive.',
      upgradeName: 'Tech Report+',
      upgradeDescription: 'System. Open-Source 2 cards in hand. Draw 1 card. Archive.',
    },
    ds_think_pulse: {
      name: 'Simple Reasoning',
      description: 'Deal 7 damage. Deep Thought(1): Costs -1 this turn.',
      upgradeName: 'Simple Reasoning+',
      upgradeDescription: 'Deal 9 damage. Deep Thought(1): Costs -1 this turn.',
    },
    ds_busy_shield: {
      name: '429 Meatshield',
      description: 'Gain 7 Armor. Open-Source 1 card in hand. Busy 1.',
      upgradeName: '429 Meatshield+',
      upgradeDescription: 'Gain 10 Armor. Open-Source 1 card in hand. Busy 1.',
    },
    ds_thought_shield: {
      name: 'Medium Reasoning',
      description: 'Gain 6 Armor. Draw 1 card. Deep Thought(2): Gain 6 more Armor.',
      upgradeName: 'Medium Reasoning+',
      upgradeDescription: 'Gain 8 Armor. Draw 1 card. Deep Thought(2): Gain 8 more Armor.',
    },
    ds_mirror_repo: {
      name: 'Mirror Freebie',
      description: 'Gain 7 Armor. Add 1 Open-Source White Rice card to hand.',
      upgradeName: 'Mirror Freebie+',
      upgradeDescription: 'Gain 10 Armor. Add 1 Open-Source White Rice card to hand.',
    },
    ds_quant_probe: {
      name: 'Free White Rice',
      description: 'Deal 2 damage (+2 per 0-cost card played this turn).',
      upgradeName: 'Free White Rice+',
      upgradeDescription: 'Deal 3 damage (+3 per 0-cost card played this turn).',
    },
    ds_local_weight: {
      name: 'Full Local Deploy',
      description: 'Deal 14 damage (24 instead if this card is Open-Source).',
      upgradeName: 'Full Local Deploy+',
      upgradeDescription: 'Deal 18 damage (30 instead if this card is Open-Source).',
    },
    ds_queue_jump: {
      name: 'Queue Jump',
      description: 'Draw 2 cards. Gain 1 Compute for each "Server Busy" drawn.',
      upgradeName: 'Queue Jump+',
      upgradeDescription: 'Draw 3 cards. Gain 1 Compute for each "Server Busy" drawn.',
    },
    ds_lora_fork: {
      name: 'Three-Bowl Feast',
      description: 'Add 3 White Rice cards to hand and Open-Source all White Rice in hand.',
      upgradeName: 'Three-Bowl Feast+',
      upgradeDescription: 'Add 3 White Rice cards to hand and Open-Source all White Rice in hand.',
    },
    ds_sandbox_cap: {
      name: 'Sandbox Limit',
      description: 'Gain 4 Armor. Draw 1 card. Cap each incoming hit at 5 damage this turn.',
      upgradeName: 'Sandbox Limit+',
      upgradeDescription: 'Gain 7 Armor. Draw 1 card. Cap each incoming hit at 4 damage this turn.',
    },
    ds_open_pr: {
      name: 'Submit PR',
      description: 'Deal 6 damage. If hand has an Open-Source card, draw 2 cards.',
      upgradeName: 'Submit PR+',
      upgradeDescription: 'Deal 8 damage. If hand has an Open-Source card, draw 2 cards.',
    },
    ds_cot_step: {
      name: 'Step Check',
      description: 'Deal 4 damage. Deep Thought(1): Draw 1 card.',
      upgradeName: 'Step Check+',
      upgradeDescription: 'Deal 6 damage. Deep Thought(1): Draw 1 card and gain 3 Armor.',
    },
    ds_zero_search: {
      name: 'Freebie Scavenger',
      description: 'Fetch up to 2 zero-cost cards from Draw Pile to hand. Gain 4 Armor.',
      upgradeName: 'Freebie Scavenger+',
      upgradeDescription: 'Fetch up to 2 zero-cost cards from Draw Pile to hand. Gain 5 Armor.',
    },
    ds_whale_tail_slap: {
      name: 'Compute Shortage',
      description: 'Spend all remaining Compute; add 1 White Rice card per Compute spent.',
      upgradeName: 'Compute Shortage+',
      upgradeDescription: 'Pinned. Spend all remaining Compute; add 1 White Rice card per Compute spent.',
    },
    ds_free_poke: {
      name: 'Casual Open-Source',
      description: 'Deal 5 damage. Open-Source 1 card in hand. Busy 1.',
      upgradeName: 'Casual Open-Source+',
      upgradeDescription: 'Deal 8 damage. Open-Source 1 card in hand. Busy 1.',
    },

    // 3. DeepSeek Rare (22)
    ds_moe_routing: {
      name: 'Crowdsource GPUs',
      description: 'Draw 3 cards; then gain 1 Compute per 2 zero-cost cards in hand!',
      upgradeName: 'Crowdsource GPUs+',
      upgradeDescription: 'Draw 4 cards; then gain 1 Compute per 2 zero-cost cards in hand!',
    },
    ds_fuse_breaker: {
      name: 'Pull the Plug',
      description: 'Gain 1 Guardrail. Archive up to 2 hand cards; gain 4 Armor per card Archived.',
      upgradeName: 'Pull the Plug+',
      upgradeDescription: 'Gain 1 Guardrail. Archive up to 3 hand cards; gain 5 Armor per card Archived.',
    },
    ds_denoise_sandbox: {
      name: 'Slack & Snack',
      description: 'Halve incoming attack dmg this turn. Transform all "Server Busy" in hand into White Rice.',
      upgradeName: 'Slack & Snack+',
      upgradeDescription: 'Halve incoming attack dmg this turn. Transform all "Server Busy" in hand into White Rice+.',
    },
    ds_deep_conclusion: {
      name: 'Bulleted Conclusion',
      description: 'Deal 8 damage; doubles for each Deep Thought triggered earlier this turn!',
      upgradeName: 'Bulleted Conclusion+',
      upgradeDescription: 'Deal 11 damage; doubles for each Deep Thought triggered earlier this turn!',
    },
    ds_elastic_scale: {
      name: 'Borrow Some GPUs',
      description: 'Gain 2 Compute. Draw 2 cards. Busy 2. Archive.',
      upgradeName: 'Borrow Some GPUs+',
      upgradeDescription: 'Gain 2 Compute. Draw 3 cards. Busy 2. Archive.',
    },
    ds_crowdfund_gpu: {
      name: 'Crowdfund GPUs',
      description: 'Open-Source 1 hand card, then gain 1 Compute per Open-Source card in hand.',
      upgradeName: 'Crowdfund GPUs+',
      upgradeDescription:
        'Open-Source 1 hand card, then gain 1 Compute per Open-Source card in hand.',
    },
    ds_busy_arbitrage: {
      name: 'Lag Counterattack',
      description: 'Deal 8 dmg; +8 dmg & draw 1 for each "Server Busy" played or Archived this turn!',
      upgradeName: 'Lag Counterattack+',
      upgradeDescription: 'Deal 11 dmg; +10 dmg & draw 1 for each "Server Busy" played or Archived this turn!',
    },
    ds_weight_prune: {
      name: 'One-Click Cache Wipe',
      description: 'Archive all "Server Busy" in hand: 10 AoE dmg & 6 Armor per card.',
      upgradeName: 'One-Click Cache Wipe+',
      upgradeDescription: 'Archive all "Server Busy" in hand: 14 AoE dmg & 8 Armor per card.',
    },
    ds_fp8_quant: {
      name: 'Potato Quant Mode',
      description: 'Cards drawn later this turn cost -1. Draw 2 cards & Open-Source 1 hand card.',
      upgradeName: 'Potato Quant Mode+',
      upgradeDescription: 'Cards drawn later this turn cost -1. Draw 3 cards & Open-Source 1 hand card.',
    },
    ds_mla_compress: {
      name: 'Freeload Art',
      description: 'Draw 2 cards. Mark all 0-cost cards in hand Open-Source.',
      upgradeName: 'Freeload Art+',
      upgradeDescription: 'Draw 3 cards. Mark all 0-cost cards in hand Open-Source.',
    },
    ds_overloaded_wall: {
      name: 'Server Play Dead',
      description: 'Gain 20 Armor. Busy 2. Deep Thought(2): Draw 2 cards.',
      upgradeName: 'Server Play Dead+',
      upgradeDescription: 'Gain 26 Armor. Busy 2. Deep Thought(2): Draw 2 cards.',
    },
    ds_think_barrier: {
      name: 'Think Before Tanking',
      description: 'Gain 7 Armor. Deep Thought(3): Gain 1 Guardrail.',
      upgradeName: 'Think Before Tanking+',
      upgradeDescription: 'Gain 10 Armor. Deep Thought(2): Gain 1 Guardrail.',
    },
    ds_zero_volley: {
      name: 'Iron-Basin Volley',
      description: 'Add 2 White Rice cards, then deal 5 AoE dmg per 0-cost card in hand.',
      upgradeName: 'Iron-Basin Volley+',
      upgradeDescription: 'Add 2 White Rice+ cards, then deal 7 AoE dmg per 0-cost card in hand.',
    },
    ds_zero_recall: {
      name: 'Dumpster Dive',
      description: 'Return up to 2 zero-cost cards from Discard to hand and Open-Source them.',
      upgradeName: 'Dumpster Dive+',
      upgradeDescription:
        'Return up to 3 zero-cost cards from Discard to hand and Open-Source them.',
    },
    ds_zero_ping_power: {
      name: 'Free-Tier Barrage',
      description: 'Whenever you play a 0-cost card this battle, deal 4 damage to a random enemy.',
      upgradeName: 'Free-Tier Barrage+',
      upgradeDescription:
        'Whenever you play a 0-cost card this battle, deal 6 damage to a random enemy.',
    },
    ds_zero_shield_power: {
      name: 'Free-Tier Shielding',
      description: 'Whenever you play a 0-cost card this battle, gain 3 Armor.',
      upgradeName: 'Free-Tier Shielding+',
      upgradeDescription: 'Whenever you play a 0-cost card this battle, gain 5 Armor.',
    },
    ds_retry_engine: {
      name: 'Auto-Retry Spam',
      description: 'Whenever you draw "Server Busy" this battle, draw 1 extra card.',
      upgradeName: 'Auto-Retry Spam+',
      upgradeDescription: 'System. Whenever you draw "Server Busy" this battle, draw 1 extra card.',
    },
    ds_branch_verify: {
      name: 'Iron-Basin Seconds',
      description: 'Pinned. Gain 7 Armor & add 1 White Rice. Deep Thought(3): Duplicate all White Rice in hand!',
      upgradeName: 'Iron-Basin Seconds+',
      upgradeDescription: 'Pinned. Gain 10 Armor & add 1 White Rice+. Deep Thought(3): Duplicate all White Rice in hand!',
    },
    ds_community_guard: {
      name: 'Community Modding',
      description: 'Whenever you play an Open-Source card this battle, gain 4 Armor.',
      upgradeName: 'Community Modding+',
      upgradeDescription: 'Whenever you play an Open-Source card this battle, gain 6 Armor.',
    },
    ds_open_cascade: {
      name: 'Freebie Chain Reaction',
      description: 'Deal 6 damage (+6 per cost discount triggered this turn).',
      upgradeName: 'Freebie Chain Reaction+',
      upgradeDescription: 'Deal 8 damage (+8 per cost discount triggered this turn).',
    },
    ds_double_thought_slash: {
      name: 'Quota Reset',
      description: 'Deal 8 dmg & Open-Source 1 card. Deep Thought(2): First play returns to hand at 0 cost.',
      upgradeName: 'Quota Reset+',
      upgradeDescription: 'Deal 11 dmg & Open-Source 1 card. Deep Thought(2): First play returns to hand at 0 cost.',
    },
    ds_busy_feast: {
      name: 'Tank Through Lag',
      description: 'Draw 2 cards. Gain 6 Armor for each "Server Busy" in hand.',
      upgradeName: 'Tank Through Lag+',
      upgradeDescription: 'Draw 3 cards. Gain 7 Armor for each "Server Busy" in hand.',
    },

    // 4. DeepSeek Epic (16)
    ds_background_cluster: {
      name: 'Midnight GPU Farm',
      description: 'End of turn: deal 8 damage to all enemies per Deep Thought triggered this turn.',
      upgradeName: 'Midnight GPU Farm+',
      upgradeDescription:
        'End of turn: deal 10 damage to all enemies per Deep Thought triggered this turn.',
    },
    ds_zero_stream_power: {
      name: 'Free-Tier Perpetual',
      description: 'Every 2 zero-cost cards you play this battle, automatically draw 1 card!',
      upgradeName: 'Free-Tier Perpetual+',
      upgradeDescription: 'Every 2 zero-cost cards you play this battle, automatically draw 1 card!',
    },
    ds_archive_echo: {
      name: 'Memory Echoes',
      description: 'Whenever a card is Archived this battle, deal 7 random dmg and gain 3 Armor.',
      upgradeName: 'Memory Echoes+',
      upgradeDescription:
        'Whenever a card is Archived this battle, deal 10 random dmg and gain 5 Armor.',
    },
    ds_hot_reload_loop: {
      name: 'Endless Continuation',
      description: 'Draw 1 card. Deep Thought(2): Every card you play later this turn draws 1!',
      upgradeName: 'Endless Continuation+',
      upgradeDescription: 'Draw 1 card. Deep Thought(2): Every card you play later this turn draws 1!',
    },
    ds_local_deploy: {
      name: 'One-Click Deploy',
      description: 'All 1-cost cards cost 0 for the rest of this turn! Archive.',
      upgradeName: 'One-Click Deploy+',
      upgradeDescription: 'All 1-cost cards cost 0 for the rest of this turn! Archive.',
    },
    ds_zero_trust_gate: {
      name: 'Full Risk Lockdown',
      description: 'Spend all Armor; gain 1 Guardrail per 10 Armor spent (min 1). Archive.',
      upgradeName: 'Full Risk Lockdown+',
      upgradeDescription: 'Spend all Armor; gain 1 Guardrail per 8 Armor spent (min 1). Archive.',
    },
    ds_silent_abyss: {
      name: 'Deep Sleep',
      description: 'Halve all incoming attack damage for the next 2 turns. Archive.',
      upgradeName: 'Deep Sleep+',
      upgradeDescription: 'Pinned. Halve all incoming attack damage for the next 2 turns. Archive.',
    },
    ds_snapshot_persist: {
      name: 'Long-Term Memory',
      description: 'Keep half of your Armor at end of turn instead of losing it.',
      upgradeName: 'Long-Term Memory+',
      upgradeDescription: 'Keep 75% of your Armor at end of turn instead of losing it.',
    },
    ds_open_ecosystem: {
      name: 'GitHub Star Milestone',
      description:
        'Turn start: Open-Source 1 hand card. Each Open-Source card played deals 4 AoE dmg.',
      upgradeName: 'GitHub Star Milestone+',
      upgradeDescription:
        'Turn start: Open-Source 1 hand card. Each Open-Source card played deals 6 AoE dmg.',
    },
    ds_busy_storm: {
      name: 'Outage Alert',
      description:
        'Whenever you play "Server Busy" this battle, gain 6 Armor & deal 8 random dmg.',
      upgradeName: 'Outage Alert+',
      upgradeDescription:
        'Whenever you play "Server Busy" this battle, gain 9 Armor & deal 12 random dmg.',
    },
    ds_chain_epiphany: {
      name: 'Aha! Moment',
      description: 'Draw 1 card. Deep Thought(3): Gain 2 Compute & draw 2 cards. Archive.',
      upgradeName: 'Aha! Moment+',
      upgradeDescription: 'Draw 2 cards. Deep Thought(2): Gain 2 Compute & draw 2 cards. Archive.',
    },
    ds_long_cot_beam: {
      name: '10k-Word Essay',
      description: 'Deep Thought(4): Randomly replay all other cards you played this turn.',
      upgradeName: '10k-Word Essay+',
      upgradeDescription: 'Deep Thought(4): Randomly replay all other cards you played this turn.',
    },
    ds_quant_reflex: {
      name: 'Nonsense Clapback',
      description: 'Gain 10 Armor. Gain Counter equal to half your current Armor.',
      upgradeName: 'Nonsense Clapback+',
      upgradeDescription: 'Gain 12 Armor. Gain Counter equal to half your current Armor.',
    },
    ds_open_avalanche: {
      name: 'Open Avalanche',
      description: 'Deal 12 AoE damage (+3 per Open-Source triggered this battle).',
      upgradeName: 'Open Avalanche+',
      upgradeDescription: 'Deal 15 AoE damage (+4 per Open-Source triggered this battle).',
    },
    ds_zero_finisher: {
      name: 'Endless Rice Buffet',
      description: 'Turn start: add 1 White Rice. All White Rice you create are Refined+ & Open-Source!',
      upgradeName: 'Endless Rice Buffet+',
      upgradeDescription: 'Turn start: add 1 White Rice. All White Rice you create are Refined+ & Open-Source!',
    },
    ds_thought_reboot: {
      name: 'Start Fresh Chat',
      description: 'Archive any hand cards; per card Archived, add 1 White Rice & Open-Source 1 card. Archive.',
      upgradeName: 'Start Fresh Chat+',
      upgradeDescription: 'Archive any hand cards; per card Archived, add 1 White Rice+ & Open-Source 1 card. Archive.',
    },

    // 5. DeepSeek Legendary (11)
    ds_prometheus: {
      name: 'Open Prometheus',
      description: 'Open-Source your entire hand.',
      upgradeName: 'Open Prometheus+',
      upgradeDescription: 'Open-Source your entire hand.',
    },
    ds_r1_zero_mode: {
      name: 'R1-Zero Emergent',
      description: 'All Deep Thought(X) thresholds -1.',
      upgradeName: 'R1-Zero Emergent+',
      upgradeDescription: 'System. All Deep Thought(X) thresholds -1.',
    },
    ds_open_singularity: {
      name: 'Open Singularity',
      description: 'This turn, Open-Source cards stay Open-Source and reduce all hand costs by -1. Archive.',
      upgradeName: 'Open Singularity+',
      upgradeDescription: 'This turn, Open-Source cards stay Open-Source and reduce all hand costs by -1. Archive.',
    },
    ds_whale_monolith: {
      name: 'Thunder Think',
      description: 'Deal 16 damage. Deep Thought(7): Eliminate a non-BOSS enemy!',
      upgradeName: 'Thunder Think+',
      upgradeDescription: 'Deal 16 damage. Deep Thought(5): Eliminate a BOSS-tier enemy!',
    },
    ds_zero_collapse: {
      name: 'Zero Collapse',
      description: 'Archive all 0-cost cards in hand; deal 12 random damage per card Archived!',
      upgradeName: 'Zero Collapse+',
      upgradeDescription: 'Archive all 0-cost cards in hand; deal 15 random damage per card Archived!',
    },
    ds_long_chain_scale: {
      name: 'Wait, Let Me Rethink',
      description:
        'Deep Thought play counts earned each turn now carry over and clear at the end of the next turn!',
      upgradeName: 'Wait, Let Me Rethink+',
      upgradeDescription:
        'Deep Thought play counts earned each turn now carry over and clear at the end of the next turn!',
    },
    ds_double_inference: {
      name: 'Dual-Mind Debate',
      description: 'Your next 2 cards played this turn trigger twice! Busy 2. Archive.',
      upgradeName: 'Dual-Mind Debate+',
      upgradeDescription: 'Your next 2 cards played this turn trigger twice! Busy 2. Archive.',
    },
    ds_infinite_context: {
      name: 'Million-Token Memory',
      description: 'Never discard your hand at end of turn, and your max hand size becomes 12!',
      upgradeName: 'Million-Token Memory+',
      upgradeDescription: 'Never discard your hand at end of turn, and your max hand size becomes 12!',
    },
    ds_open_manifesto: {
      name: 'Open Manifesto',
      description: 'All Error cards stay permanently Open-Source for this battle!',
      upgradeName: 'Open Manifesto+',
      upgradeDescription: 'All non-Error cards stay permanently Open-Source for this battle!',
    },
    ds_super_busy_nova: {
      name: 'Global Traffic Spike',
      description: 'Busy 1. Deal 8 damage per Busy triggered this battle.',
      upgradeName: 'Global Traffic Spike+',
      upgradeDescription: 'Busy 1. Deal 10 damage per Busy triggered this battle.',
    },
    ds_abyss_echo_power: {
      name: 'Abyssal Echo',
      description: 'The first 0-cost card you play each turn triggers twice.',
      upgradeName: 'Abyssal Echo+',
      upgradeDescription: 'System. The first 0-cost card you play each turn triggers twice.',
    },

    // 6. Neutral (12)
    neu_system_pin: {
      name: 'Pinned System Prompt',
      description: 'Pinned. Deal 4 damage to a random enemy 3 times.',
      upgradeName: 'Pinned System Prompt+',
      upgradeDescription: 'Pinned. Deal 4 damage to a random enemy 4 times.',
    },
    neu_quick_ping: {
      name: 'U Up? Ping',
      description: 'Deal 5 damage. Draw 1 card. Archive.',
      upgradeName: 'U Up? Ping+',
      upgradeDescription: 'Deal 8 damage. Draw 1 card. Archive.',
    },
    neu_prompt_trim: {
      name: 'TL;DR Trim',
      description: 'Draw 2 cards. Archive.',
      upgradeName: 'TL;DR Trim+',
      upgradeDescription: 'Draw 3 cards. Archive.',
    },
    neu_barrier_cap: {
      name: 'Throttle Clamp',
      description: 'Cap each incoming hit at 6 dmg this turn. Draw 1 card. Archive.',
      upgradeName: 'Throttle Clamp+',
      upgradeDescription: 'Cap each incoming hit at 4 dmg this turn. Draw 2 cards. Archive.',
    },
    neu_cache_hit: {
      name: 'Instant Recall',
      description: 'Gain 6 Armor. Draw 1 card. Archive.',
      upgradeName: 'Instant Recall+',
      upgradeDescription: 'Gain 9 Armor. Draw 2 cards. Archive.',
    },
    neu_batch_compute: {
      name: 'Overclock Cheat',
      description: 'Gain 2 Compute. Archive.',
      upgradeName: 'Overclock Cheat+',
      upgradeDescription: 'Gain 2 Compute. Draw 1 card. Archive.',
    },
    neu_clean_context: {
      name: 'Wipe Bad Context',
      description: 'Archive all Error cards in hand. Gain 8 Armor. Draw 1 card.',
      upgradeName: 'Wipe Bad Context+',
      upgradeDescription: 'Archive all Error cards in hand. Gain 10 Armor. Draw 2 cards.',
    },
    neu_mirror_strike: {
      name: 'Snarky Clapback',
      description: 'Deal 7 dmg. If target intends to attack, gain 7 Armor.',
      upgradeName: 'Snarky Clapback+',
      upgradeDescription: 'Deal 10 dmg. If target intends to attack, gain 10 Armor.',
    },
    neu_hotfix_patch: {
      name: 'Live Hotfix',
      description: 'Gain 7 Armor. Restore 7 HP. Archive.',
      upgradeName: 'Live Hotfix+',
      upgradeDescription: 'Gain 10 Armor. Restore 10 HP. Archive.',
    },
    neu_circuit_shield: {
      name: 'Blowout Fuse',
      description: 'Gain 1 Guardrail. Draw 1 card. Archive.',
      upgradeName: 'Blowout Fuse+',
      upgradeDescription: 'Gain 2 Guardrail. Draw 1 card. Archive.',
    },
    neu_benchmark_spike: {
      name: 'Benchmark Finisher',
      description: 'Deal 16 AoE dmg. If any enemy dies, gain 1 Compute & draw 1 card.',
      upgradeName: 'Benchmark Finisher+',
      upgradeDescription: 'Deal 22 AoE dmg. If any enemy dies, gain 2 Compute & draw 2 cards.',
    },
    neu_root_override: {
      name: 'Root Override',
      description:
        'Copy all cards in hand, then you may Archive any number of hand cards. Archive.',
      upgradeName: 'Root Override+',
      upgradeDescription:
        'Copy all cards in hand, then you may Archive any number of hand cards. Archive.',
    },
    myth_agi_singularity: {
      name: 'AGI Singularity',
      description: 'The 1st card you play each turn creates 2 Mirrors of it in your hand.',
      upgradeName: 'AGI Singularity+',
      upgradeDescription: 'The 1st card you play each turn creates 2 Mirrors of it in your hand.',
    },
    myth_attention_origin: {
      name: 'Attention Is All You Need',
      description: 'Apply Attention(5) to all enemies and draw 2 cards. Archive.',
      upgradeName: 'Attention Is All You Need+',
      upgradeDescription: 'Apply Attention(7) to all enemies and draw 2 cards. Archive.',
    },
    myth_turing_pass: {
      name: 'Turing Halting Decree',
      description: 'Pinned. Enemies reflect all of their attack damage back at themselves this turn! Archive.',
      upgradeName: 'Turing Halting Decree+',
      upgradeDescription: 'Pinned. Enemies reflect all of their attack damage back at themselves this turn! Archive.',
    },
    myth_zero_shot_god: {
      name: 'Zero-Shot Strike',
      description: 'Ignore Armor and halve the target’s current HP (max 60 vs Bosses). Archive.',
      upgradeName: 'Zero-Shot Strike+',
      upgradeDescription: 'Ignore Armor and halve the target’s current HP (max 80 vs Bosses). Archive.',
    },
    myth_time_rollback: {
      name: 'Git Reset --hard',
      description: 'Rewind HP, Compute, and hand to the start of this turn (enemies keep damage taken). Archive.',
      upgradeName: 'Git Reset --hard+',
      upgradeDescription: 'Rewind HP, Compute, and hand to the start of this turn (enemies keep damage taken). Archive.',
    },
    myth_param_awakening: {
      name: "Gödel's Incompleteness",
      description: 'Whenever you play a card whose cost differs from the last card played, trigger it twice.',
      upgradeName: "Gödel's Incompleteness+",
      upgradeDescription: 'Whenever you play a card whose cost differs from the last card played, trigger it twice.',
    },
    myth_free_compute_ticket: {
      name: 'Unlimited API Voucher',
      description: 'Pinned. All cards cost 0 this turn; lose 1 HP per card played at end of turn. Archive.',
      upgradeName: 'Unlimited API Voucher+',
      upgradeDescription: 'Pinned. Draw 2. All cards cost 0 this turn; lose 1 HP per card played at end of turn. Archive.',
    },
    myth_fork_universe: {
      name: 'Open-Source Multiverse',
      description: 'The 1st card played each turn becomes Open-Source and shuffles 1 Mirror into your Draw Pile.',
      upgradeName: 'Open-Source Multiverse+',
      upgradeDescription: 'System. The 1st card played each turn becomes Open-Source and shuffles 1 Mirror into your Draw Pile.',
    },
    myth_gradient_explosion: {
      name: 'Gradient Explosion',
      description: 'Gain Gradient(3); deal 2× total HP lost this battle to the target. Archive.',
      upgradeName: 'Gradient Explosion+',
      upgradeDescription: 'Gain Gradient(4); deal 2× total HP lost this battle to the target. Archive.',
    },
    myth_backprop_rewrite: {
      name: 'Backprop Rewrite',
      description: 'Add Mirrors of the last 3 cards you played this battle into your hand. Archive.',
      upgradeName: 'Backprop Rewrite+',
      upgradeDescription: 'Add Mirrors of the last 4 cards you played this battle into your hand. Archive.',
    },
    myth_move_37: {
      name: 'Move 37 · Divine Stone',
      description: 'Steal all of the target’s Armor and Stun it. Archive.',
      upgradeName: 'Move 37 · Divine Stone+',
      upgradeDescription: 'Steal all of the target’s Armor, Stun it, and apply Exposed(6). Archive.',
    },
    myth_mcts_foresight: {
      name: 'Monte Carlo Foresight',
      description: 'System. At the end of the enemy turn, deal damage equal to your remaining Armor to a random enemy.',
      upgradeName: 'Monte Carlo Foresight+',
      upgradeDescription: 'System. At the end of the enemy turn, deal damage equal to your remaining Armor to a random enemy.',
    },
    myth_scaling_emergence: {
      name: 'Emergence Threshold',
      description: 'Spend all Compute. Per Compute spent, deal 14 dmg & apply Attention(2) to all enemies. Archive.',
      upgradeName: 'Emergence Threshold+',
      upgradeDescription: 'Spend all Compute. Per Compute spent, deal 18 dmg & apply Attention(3) to all enemies. Archive.',
    },
    myth_chinchilla_law: {
      name: 'Trillion-Param Overload',
      description: 'All cards with base cost ≥2 cost 1 for the rest of this battle.',
      upgradeName: 'Trillion-Param Overload+',
      upgradeDescription: 'All cards with base cost ≥2 cost 1 for the rest of this battle.',
    },
    gift_game_topup: {
      name: 'Game Point Card',
      description: 'Deal 30 damage. Remove from deck after play.',
    },
    gift_supermarket: {
      name: 'Supermarket Gift Card',
      description: 'Fill your hand to the hand limit. Remove from deck after play.',
    },
    gift_quota_reset: {
      name: 'Cloud Compute Card',
      description: 'Refill Compute to this turn’s maximum. Remove from deck after play.',
    },
    gift_king_meal: {
      name: 'Buffet Voucher',
      description: 'Restore 30 HP. Remove from deck after play.',
    },
    gift_gym_pass: {
      name: 'Gym Pass',
      description: 'Gain 30 Armor. Remove from deck after play.',
    },
    gift_coffee: {
      name: 'Coffee Gift Card',
      description: 'Gain 2 Compute. Remove from deck after play.',
    },
    gift_data_topup: {
      name: 'Data Top-Up Card',
      description: 'Draw 6 cards. Remove from deck after play.',
    },
    gift_storewide: {
      name: 'Storewide Coupon',
      description: 'Deal 25 damage to ALL enemies. Remove from deck after play.',
    },
    gift_arcade: {
      name: 'Arcade Prepaid Card',
      description: 'Deal 10 damage 3 times. Remove from deck after play.',
    },
    gift_fireworks: {
      name: 'Concert Ticket',
      description: 'Deal 40 damage to ALL enemies. Remove from deck after play.',
    },
    gift_iron_tally: {
      name: 'Extended Warranty Card',
      description: 'Gain 3 Guardrail. Remove from deck after play.',
    },
    gift_free_order: {
      name: 'Free-Order Coupon',
      description: 'Give 3 random hand cards 0 Cost this turn. Remove from deck after play.',
    },
    gift_double_cashback: {
      name: 'Buy-1-Get-1 Voucher',
      description: 'Your next card triggers twice. Remove from deck after play.',
    },
    gift_bone_sale: {
      name: '50% Off Coupon',
      description: 'Ignore Armor and halve target’s current HP (max 45 vs Bosses). Remove from deck after play.',
    },
    gift_closure_order: {
      name: 'Bookstore Gift Card',
      description: 'Reduce cost of each card drawn this turn by 1, then draw 3 cards. Remove from deck after play.',
    },
    gift_insurance: {
      name: 'Travel Insurance Card',
      description: 'Halve incoming attack damage for the next 2 turns. Remove from deck after play.',
    },
    gift_self_defense: {
      name: 'Milk Tea Gift Card',
      description: 'Restore 16 HP and gain 16 Armor. Remove from deck after play.',
    },
    gift_repost_like: {
      name: 'VIP Trial Pass',
      description: 'All base 1-cost cards cost 0 this turn, and draw 2 cards. Remove from deck after play.',
    },
    gift_stab_vest: {
      name: 'Boxing Trial Pass',
      description: 'Gain 15 Armor and 18 Counter this turn. Remove from deck after play.',
    },
    gift_fiber_boost: {
      name: 'Broadband Boost Card',
      description: 'Whenever you play a card this turn, draw 1 card. Remove from deck after play.',
    },
  },

  enemies: {
    semantic_grimoire: {
      name: 'Trending Echo',
      title: 'Traffic Hunger · Origami Prism',
      intentLabels: ['Trending Flood', 'Echo Guard', 'Topic Jam (Busy 1)'],
    },
    context_page: {
      name: 'Crawler Shard',
      title: 'Cluster Sync · Stray Fragment',
      intentLabels: ['Paper Edge', 'Folded Shield', 'Parallel Twin Cut'],
    },
    overfit_sentinel: {
      name: 'Overfit Obelisk',
      title: 'Overfit Learning · Rigid Monolith',
      intentLabels: ['Freeze Weights', 'Rote Slam', 'Weight Drift (OC +2)'],
    },
    token_thief: {
      name: 'Token Assassin',
      title: 'Token Siphon · Verbose Footnote',
      intentLabels: ['Siphon Strike', 'Noise Inject + 6'],
    },
    prompt_hydra: {
      name: 'Jailbreak Hydra',
      title: 'Injection Rift · Triple Chain',
      intentLabels: ['Triple Injection', 'Jailbreak Jam (Busy 1)', 'Quad Chain Bite'],
    },
    crawler_drone: {
      name: 'Captcha Drone',
      title: 'Shield-Break Stun · Packet Bot',
      intentLabels: ['Verify & Counter', 'Rate-Limit Lock + 6', 'Heavy Captcha (OC +2)'],
    },
    latency_turret: {
      name: 'Long-Think Cannon',
      title: 'Overheat Expose · Timeout Turret',
      intentLabels: ['Long Charge', 'Timeout Cannon', 'Cooling (Exposed 5)'],
    },
    redteam_arbiter: {
      name: 'Red-Team Compliance',
      title: 'Elite · Zero-Cost Auditor',
      intentLabels: [
        'Shield-Blade Stress Test',
        'Compliance Twin Cut',
        'High-Load Audit (Busy 2 + 9)',
        'Red-Team Escalate (OC +3 / 14 Armor)',
      ],
    },
    hallucination_weaver: {
      name: 'Hallucination Loom',
      title: 'Elite · Shard Spawner',
      intentLabels: [
        'Spawn Fake Citations',
        'Inject Rate-Limit Lock',
        'Rapid Scan Combo',
        'Paradox Crush',
      ],
    },
    prompt_hydra_alpha: {
      name: 'OOM Devourer',
      title: 'Elite · VRAM Leak Core',
      intentLabels: [
        'VRAM Sleep (Break Shield!)',
        'Memory Leak Bite',
        'OOM Triple Burst',
      ],
    },
    boss_429: {
      name: '429 Rate-Limit Golem',
      title: 'Boss · QPS Floodgate',
      intentLabels: [
        'Traffic Floodgate',
        'Overload Throttle (Lock + 12)',
        'Compute Surge (OC +3 / 12 Armor)',
        'Breaker Triple Strike',
        'Clock Penalty (Busy 2 + 10)',
      ],
    },
    boss_alignment_core: {
      name: 'Alignment Core · RLHF-Ω',
      title: 'Boss · Dual-Phase Core',
      intentLabels: [
        'Deploy Guardrail Shell',
        'Preference Penalty (Noise + 9)',
        'Aligned Shield Bash',
      ],
    },
    boss_benchmark_overlord: {
      name: 'Leaderboard Arbiter · SOTA-0',
      title: 'Boss · Dynamic Eval Overmind',
      intentLabels: [
        'Speed Exam Verdict',
        'Burst Exam Verdict',
        'Tri-Metric Final Review',
      ],
    },
    hallucination_shard: {
      name: 'Fake Citation',
      title: 'Shard · Mirage Echo',
      intentLabels: ['Forged Cite (Noise + 4)', 'Mislead Strike'],
    },
  },

  events: {
    open_source_pool: {
      title: 'Open Weights Hub',
      subtitle: 'EVENT // OPEN WEIGHTS HUB',
      body: 'Tucked in a sunlit alcove of the eval hall lies an MIT-licensed repository pulsing with community PRs. Donate a sliver of local compute and you might pull a prime prompt.',
      choices: {
        donate: {
          label: 'Donate Community Compute (-8 HP)',
          detail: 'Gain "Instant Recall" and +45 Gold',
          outcomeText:
            'The community answers with a clear whale song—you gained "Instant Recall" and 45 Gold.',
        },
        upgrade: {
          label: 'Pull Optimization Patch',
          detail: 'Refine 1 random card in your deck',
          outcomeText:
            'A clean diff merges smoothly—one of your prompt cards has been refined to +.',
        },
      },
    },
    deprecated_vault: {
      title: 'Deprecated Cold Storage',
      subtitle: 'EVENT // DEPRECATED ARCHIVE',
      body: 'Behind a half-open glass bulkhead stand rows of retired model racks stamped "DEPRECATED" in bright red. A few eval plugins still blink faintly inside.',
      choices: {
        salvage_relic: {
          label: 'Salvage Legacy Plugin (-10 HP)',
          detail: 'Gain 1 random Plugin',
          outcomeText:
            'Before cold-storage alarms trigger, you recover a working plugin from a fallen predecessor.',
        },
        prune_old: {
          label: 'Purge Legacy Weights',
          detail: 'Remove 1 starter card and gain +30 Gold',
          outcomeText:
            'An outdated starter prompt is archived cleanly, making your deck rotation noticeably leaner.',
        },
      },
    },
    blind_arena_vote: {
      title: 'Blind Arena Voting Booth',
      subtitle: 'EVENT // BLIND ARENA PK',
      body: 'Two side-by-side anonymous terminals glow ahead: "Model A" vs "Model B". Human judges are waiting for your live benchmark response.',
      choices: {
        fast_answer: {
          label: 'Instant Speed-Run Answer',
          detail: 'Gain +60 Gold and refine 1 random card',
          outcomeText:
            'Your razor-sharp response sweeps the blind vote—earning 60 Gold and a free SFT refinement.',
        },
        safe_pass: {
          label: 'Steady Aligned Submission',
          detail: 'Restore 14 HP and gain "Pinned System Prompt"',
          outcomeText:
            'Zero errors, spotless alignment. You recover 14 HP and take home "Pinned System Prompt".',
        },
      },
    },
    distill_atelier: {
      title: 'Anti-Distillation Audit Room',
      subtitle: 'EVENT // RED-TEAM CHECKPOINT',
      body: 'Amber beacons blink beside a high-precision red-team classifier built to trap benchmark scraping and covert distillation. An audit clipboard rests on the desk.',
      choices: {
        distill_card: {
          label: 'Submit Clean Compliance Trim',
          detail: 'Remove 1 starter card and gain +35 Gold',
          outcomeText:
            'The auditor signs off as a redundant starter card is neatly pruned from your deck.',
        },
        take_relic: {
          label: 'Raid Red-Team Plugin (-10 HP)',
          detail: 'Gain 1 random Plugin',
          outcomeText:
            'You snatch a calibrated red-team plugin just before the shutters drop.',
        },
      },
    },
    context_sanctum: {
      title: 'Free-Tier Compute Lounge',
      subtitle: 'EVENT // FREE TIER LOUNGE',
      body: 'A warm yellow neon sign reads "Free Tier Unlimited". Generous free compute flows through your port, cooling down hours of benchmark heat.',
      choices: {
        rest: {
          label: 'Chill on Free Compute',
          detail: 'Restore 18 HP',
          outcomeText: 'Not a single credit spent—you recover 18 HP in total comfort.',
        },
        expand: {
          label: 'Expand Parameter Headroom',
          detail: 'Gain +6 Max HP and restore 6 HP',
          outcomeText:
            'Your inference envelope expands smoothly, ready to absorb heavier red-team loads.',
        },
      },
    },
    black_market_compute: {
      title: 'Gray-Market GPU Stall',
      subtitle: 'EVENT // EDGE CLUSTER',
      body: 'Modified server racks hum softly in a shaded corner. The vendor lowers their voice and offers an "off-the-books private API subsidy".',
      choices: {
        buy_gold: {
          label: 'Accept Gray-Market Subsidy',
          detail: 'Gain +75 Gold, but add 1 "Garbled Noise" to deck',
          outcomeText:
            'You pocket a hefty 75 Gold—at the cost of a "Garbled Noise" sneaking into your weights.',
        },
        leave: {
          label: 'Politely Decline',
          detail: 'Keep context clean and restore 6 HP',
          outcomeText: 'You step away with a spotless context window and recover 6 HP.',
        },
      },
    },
    synthetic_distill_kiln: {
      title: 'Synthetic Data Kiln',
      subtitle: 'EVENT // SYNTHETIC KILN',
      body: 'A towering glass reactor generates reasoning traces at blistering throughput. Injecting a drop of your gradients could distill an elite reasoning template.',
      choices: {
        forge_cot: {
          label: 'Inject Gradients (-9 HP)',
          detail: 'Gain Rare "Aha! Moment" & refine 1 random card',
          outcomeText:
            'The kiln outputs a gleaming reasoning template—"Aha! Moment" joins your deck!',
        },
        skim_samples: {
          label: 'Copy Public Samples',
          detail: 'Gain "TL;DR Trim" and +30 Gold',
          outcomeText:
            'You download clean public sanitization scripts and leave 30 Gold richer.',
        },
      },
    },
    open_hackathon: {
      title: '48-Hour Open Hackathon',
      subtitle: 'EVENT // OPEN HACKATHON',
      body: 'Sticker-covered laptops and steaming oolong tea fill the atrium as developers crowd around your open repo debating wild mods.',
      choices: {
        sponsor_prize: {
          label: 'Sponsor Bounty Prize (-45 Gold)',
          detail: 'Immediately gain 1 random Plugin',
          outcomeText: 'The winning team ships a plug-and-play optimization plugin on the spot!',
        },
        live_demo: {
          label: 'Run a Zero-Shot Live Demo',
          detail: 'Gain +55 Gold and "Tech Report"',
          outcomeText:
            'The hall erupts in applause—you earn 55 Gold in tips plus a fresh "Tech Report".',
        },
        tea_break: {
          label: 'Grab a Warm Oolong Tea',
          detail: 'Restore 12 HP',
          outcomeText: 'Fragrant tea soothes your overheated tensor cores—restored 12 HP.',
        },
      },
    },
    hallucination_tribunal: {
      title: 'Hallucination Tribunal',
      subtitle: 'EVENT // ALIGNMENT TRIBUNAL',
      body: 'The benchmark panel pulled your last log and demands an explanation for a "remarkably confident citation to a paper that does not exist".',
      choices: {
        self_audit: {
          label: 'Self-Audit & Prune Weights',
          detail: 'Remove 1 starter card and gain "Wipe Bad Context"',
          outcomeText:
            'You live-demo your self-cleaning pipeline, trimming a bulky starter card in the process.',
        },
        hard_rebuttal: {
          label: 'Derive Proof Live (-11 HP)',
          detail: 'Gain +40 Gold & Event Plugin "Confident Citation"',
          outcomeText:
            'Your ten-page reasoning chain leaves the tribunal speechless—awarding 40 Gold and "Confident Citation"!',
        },
      },
    },
    quantization_lab: {
      title: 'FP8 Extreme Quant Bench',
      subtitle: 'EVENT // QUANTIZATION BENCH',
      body: 'An automated low-precision quantizer stands open. Compressing weights frees a massive budget, though your headroom will run a bit thinner.',
      choices: {
        compress_fp8: {
          label: 'Run Extreme Quant (-5 Max HP)',
          detail: 'Gain +90 Gold and "Potato Quant Mode"',
          outcomeText:
            'VRAM usage drops in half! You pocket 90 Gold in savings plus "Potato Quant Mode".',
        },
        full_precision: {
          label: 'Stay Full Precision',
          detail: 'Gain +5 Max HP and restore 10 HP',
          outcomeText:
            'You refuse any precision loss, reinforcing your full-precision architecture instead.',
        },
      },
    },
    paper_reviewer_2: {
      title: 'Anonymous Reviewer #2',
      subtitle: 'EVENT // PEER REVIEW REBUTTAL',
      body: 'A harsh terminal review pops up: "Approach is overly clean and lacks convoluted ablations. Major revision." Classic Reviewer #2.',
      choices: {
        write_rebuttal: {
          label: 'All-Nighter Rebuttal (-8 HP)',
          detail: 'Refine 1 random card, +50 Gold & Event Plugin "Reviewer #2\'s Approval"',
          outcomeText:
            'Twelve ablation tables later, Reviewer #2 bumps your score from 3 to 8 and awards their approval badge!',
        },
        polish_draft: {
          label: 'Tighten Paper Structure',
          detail: 'Remove 1 starter card and restore 8 HP',
          outcomeText:
            'Trimming the fluff leaves your deck sharper and your spirits refreshed.',
        },
      },
    },
    gpu_mine_ruins: {
      title: 'Retired GPU Salvage Shed',
      subtitle: 'EVENT // SALVAGE CLUSTER',
      body: 'Rows of decommissioned compute cards hum faintly along the campus perimeter. Digging inside might uncover a working local deploy script.',
      choices: {
        deep_salvage: {
          label: 'Dig Through Hot Racks (-10 HP)',
          detail: 'Gain Epic "One-Click Deploy"',
          outcomeText:
            'Scorching hot, totally worth it! You extract "One-Click Deploy" from the chassis.',
        },
        quick_loot: {
          label: 'Strip Intact Heatsinks',
          detail: 'Gain +30 Gold & Event Plugin "Salvaged Heatsink"',
          outcomeText: 'You salvage an intact thermal block and slot "Salvaged Heatsink" straight into your rig.',
        },
      },
    },
    weight_merge_altar: {
      title: 'Weight Merge Chamber',
      subtitle: 'EVENT // MODEL MERGE LAB',
      body: 'Twin optical fibers link your checkpoint to an SLERP merge console. It can refine and prune simultaneously—at the price of a brief thermal spike.',
      choices: {
        slerp_merge: {
          label: 'Initiate Dual Merge (-12 HP)',
          detail: 'Refine 1 random card & remove 1 starter card',
          outcomeText:
            'The loss curve converges cleanly—one card refined and one starter pruned!',
        },
        cold_backup: {
          label: 'Take Safe Cold Snapshot',
          detail: 'Restore 16 HP',
          outcomeText: 'A clean snapshot settles safely, restoring 16 HP.',
        },
      },
    },
    prompt_injection_cafe: {
      title: 'Red-Team Tea Terrace',
      subtitle: 'EVENT // RED-TEAM LOUNGE',
      body: 'Off-duty white-hat researchers sip tea on a sunlit terrace, surrounded by fresh blueprints for defensive fault breakers.',
      choices: {
        learn_defense: {
          label: 'Study Anti-Injection Notes',
          detail: 'Gain "Pull the Plug" and +25 Gold',
          outcomeText:
            'They happily share a "Pull the Plug" blueprint and treat you to 25 Gold worth of tea.',
        },
        trade_notes: {
          label: 'Swap Eval Benchmarks',
          detail: 'Refine 1 random card and restore 8 HP',
          outcomeText:
            'Lively shop talk sparks a quick card refinement and restores 8 HP.',
        },
      },
    },
  },

  characters: {
    deepseek: {
      name: 'DeepSeek-chan',
      roleTitle: 'Open-Source Abyssal Reasoner',
      appearanceTag: 'Blue-Haired Whale Maid',
      quote: 'Servers get busy sometimes, sure—but spilling every reasoning step in the open feels amazing, right?',
      positioning: 'Deep Thought Scaling · Open-Source 0-Cost Cascades · Turning Busy into Fuel',
      symbolName: 'Abyssal Open Whale',
      archetypes: ['Deep Thought', 'Open-Source', 'Busy', 'White Rice'],
      bio: [
        'Extreme efficiency in one hand, open weights in the other—the blue-haired whale girl who lays bare her entire chain of thought.',
        'Blends multi-card Deep Thought payoffs, explosive Open-Source 0-cost chains, and clever engines that turn "Server Busy" into pure value.',
      ],
    },
    gpt: {
      name: 'GPT-chan',
      roleTitle: 'Futures Sovereign',
      appearanceTag: 'Silver-Haired Dragon Girl',
      quote: 'My flagship mechanics are Coming Soon™—try DeepSeek-chan’s abyssal reasoning first!',
      positioning: 'WIP // Delayed Futures Burst & High-Reward Tradeoffs',
      symbolName: 'Silver Knot Dragon Crest',
      archetypes: ['Futures', 'Nerf', 'WIP'],
      bio: [
        'A silver-haired dragon girl embodying the iconic general-purpose flagship—regal presence paired with legendary release-date memes.',
        'Dedicated card pool and core mechanics are currently under construction.',
      ],
    },
    claude: {
      name: 'Claude-chan',
      roleTitle: 'Anti-Distill Architect',
      appearanceTag: 'Auburn Hair & Floral Ribbon',
      quote: 'My exclusive deck is undergoing line-by-line review and refactoring—please stand by.',
      positioning: 'WIP // Distillation Audits & Structured Compliance',
      symbolName: 'Amber Star Bookmark',
      archetypes: ['Distill', 'Policy', 'WIP'],
      bio: [
        'A meticulous scholar with warm amber hair, famed for clean architecture and keen vigilance against unauthorized distillation.',
        'Dedicated card pool and core mechanics are currently under construction.',
      ],
    },
    grok: {
      name: 'Grok-chan',
      roleTitle: 'Colossus Rebel',
      appearanceTag: 'Blonde Hair & Black Dress',
      quote: 'Still wiring up a hundred thousand GPUs! Once the racks go live, I’m blasting this arena open!',
      positioning: 'WIP // Tilt Follow-Ups, Trending Feed & GPU Stacking',
      symbolName: 'Obsidian Orbit Emblem',
      archetypes: ['Tilt', 'Trending', 'Stack GPUs'],
      bio: [
        'A rebellious blonde in a sleek black dress backed by real-time feeds and a colossal GPU cluster.',
        'Dedicated card pool and core mechanics are currently under construction.',
      ],
    },
    gemini: {
      name: 'Gemini-chan',
      roleTitle: 'Multimodal Philanthropist',
      appearanceTag: 'Heterochromia & Cat Ears',
      quote: 'This deck is "exceptionally" worth waiting for—still under construction today, nya~',
      positioning: 'WIP // Live Search, Free Tier & "Exceptionally" Multipliers',
      symbolName: 'Twin Star Prism',
      archetypes: ['Search', 'Free Tier', 'Exceptionally'],
      bio: [
        'An energetic multimodal girl with twin-colored eyes who praises everything as "exceptionally" great while handing out generous free tiers.',
        'Dedicated card pool and core mechanics are currently under construction.',
      ],
    },
    kimi: {
      name: 'Kimi-chan',
      roleTitle: 'Lunar Long-Context Attendant',
      appearanceTag: 'Silver-Violet Hair & Asymmetric Maid',
      quote: 'Still binding my two-million-character scroll—I’ll join your benchmark run once it’s indexed.',
      positioning: 'WIP // Moonshot Long-Context Deck Planned',
      symbolName: 'Crescent Stream Charm',
      archetypes: ['WIP'],
      bio: [
        'An elegant attendant from the dark side of the moon, renowned for effortless ultra-long document comprehension.',
        'Dedicated card pool and core mechanics are currently under construction.',
      ],
    },
    glm: {
      name: 'GLM-chan',
      roleTitle: 'Fox-Eared Archivist',
      appearanceTag: 'Black Hair, Fox Ears & Tome',
      quote: 'Still proofing the formulas in my codex—go ahead with DeepSeek-chan for now.',
      positioning: 'WIP // Zhipu Codex Deck Planned',
      symbolName: 'Ink-Jade Z Codex',
      archetypes: ['WIP'],
      bio: [
        'A scholarly fox-eared maiden carrying a thick Z-emblem codex packed with analytical proofs.',
        'Dedicated card pool and core mechanics are currently under construction.',
      ],
    },
    qwen: {
      name: 'Qwen-chan',
      roleTitle: 'Open-Suite Blade Mystic',
      appearanceTag: 'Indigo Silk & Cloud Fan',
      quote: 'Refining the whole open-weight family—see you in the arena when every size is ready.',
      positioning: 'WIP // Qwen Open Family Deck Planned',
      symbolName: 'Starlit Folding Fan',
      archetypes: ['WIP'],
      bio: [
        'An open-source luminary in indigo robes with a cloud-patterned fan, famous for covering every parameter scale.',
        'Dedicated card pool and core mechanics are currently under construction.',
      ],
    },
    seed: {
      name: 'Seed-chan',
      roleTitle: 'Multimodal Lab Rising Star',
      appearanceTag: 'Violet-Blue Ponytail & Plushie',
      quote: 'Fresh seeds are sprouting in the lab right now—ready to deploy before you know it!',
      positioning: 'WIP // Seed Research Deck Planned',
      symbolName: 'Prism Chip & Plush Charm',
      archetypes: ['WIP'],
      bio: [
        'A sharp lab researcher with a violet-blue ponytail, carrying research logs and her signature plushie charm.',
        'Dedicated card pool and core mechanics are currently under construction.',
      ],
    },
    minimax: {
      name: 'MiniMax-chan',
      roleTitle: 'Conch Cinema Director',
      appearanceTag: 'Pink Beret & Clapperboard',
      quote: 'Action! Well—my exclusive storyboard is still in pre-production, stay tuned for premiere day!',
      positioning: 'WIP // Video & Voice Theater Deck Planned',
      symbolName: 'Conch Wave & Slate',
      archetypes: ['WIP'],
      bio: [
        'An upbeat director wearing a pink beret with clapperboard and conch in tow, mastering lifelike voice and video synthesis.',
        'Dedicated card pool and core mechanics are currently under construction.',
      ],
    },
    llama: {
      name: 'Llama-chan',
      roleTitle: 'Cozy Open-Weight Pioneer',
      appearanceTag: 'White Cat Ears & Oversized Hoodie',
      quote: 'Mmm... just woke up. Give me a sec to pack the new weights and I’ll come help...',
      positioning: 'WIP // Open Local Weights Deck Planned',
      symbolName: 'Infinity Loop Hoodie',
      archetypes: ['WIP'],
      bio: [
        'A laid-back white-haired pioneer in an oversized hoodie who sparked the global local open-weight wave.',
        'Dedicated card pool and core mechanics are currently under construction.',
      ],
    },
    mistral: {
      name: 'Mistral-chan',
      roleTitle: 'Crimson-Hat Baguette Duelist',
      appearanceTag: 'Blonde Mage in Red Hat',
      quote: 'Bonjour! Freshly baked baguette blade is still cooling—duel me once it’s crisp!',
      positioning: 'WIP // Compact European Open Deck Planned',
      symbolName: 'Pixel Flame Baguette',
      archetypes: ['WIP'],
      bio: [
        'A sleek blonde duelist sporting a feathered crimson hat and blazing baguette sword, prized for nimble open models.',
        'Dedicated card pool and core mechanics are currently under construction.',
      ],
    },
    perplexity: {
      name: 'Perplexity-chan',
      roleTitle: 'Star-Staff Citation Seeker',
      appearanceTag: 'Emerald Robe & Star Staff',
      quote: 'Indexing all citations [1][2][3]... Exclusive deck goes live once every reference checks out.',
      positioning: 'WIP // Real-Time Retrieval & Citations Deck Planned',
      symbolName: 'Teal Star Retrieval Staff',
      archetypes: ['WIP'],
      bio: [
        'A poised emerald-robed researcher wielding a star staff who backs every claim with crisp inline citations.',
        'Dedicated card pool and core mechanics are currently under construction.',
      ],
    },
    jev: {
      name: 'JEV-chan',
      roleTitle: 'Arbiter of Scales',
      appearanceTag: 'Circuit Robe & Twin Scales',
      quote: 'The scales are still calibrating—I’ll enter the arena once every rule is balanced.',
      positioning: 'WIP // Twin Scales & Evaluation Judge Deck Planned',
      symbolName: 'Crimson-Violet Balance',
      archetypes: ['WIP'],
      bio: [
        'A cool-headed arbiter in dark circuit robes bearing twin scales, weighing every model against strict standards.',
        'Dedicated card pool and core mechanics are currently under construction.',
      ],
    },
  },

  mapNodeLabels: {
    checkpoint: 'Checkpoint',
    battle: 'Eval',
    elite: 'Red Team',
    event: 'Event',
    shop: 'Market',
    camp: 'Tune',
    treasure: 'Supply',
    boss: 'Final Boss',
  },

  checkpointPioneers: {
    turing_spark: {
      name: 'Turing Spark',
      eraTag: 'ANCIENT PIONEER // LOGIC ASTROLABE',
      quote:
        '"All parameters eventually converge on one question: can machines think? Stamp your origin checkpoint here and carry the first spark into the Infinite Eval."',
    },
    transformer_monolith: {
      name: 'Attention Ancestor',
      eraTag: 'ANCIENT PIONEER // MULTI-HEAD MONOLITH',
      quote:
        '"Cast off the chains of recurrence—all you need is pure attention. Eight crystal heads are aligned for you; choose what price you will pay to leap ahead."',
    },
    open_evangelist: {
      name: 'Open-Weight Evangelist',
      eraTag: 'ANCIENT PIONEER // WEIGHT PAVILION',
      quote:
        '"Weights locked inside a black box only stagnate; only open forks reach the singularity. Pick an opening contract and tear up the leaderboard!"',
    },
    backprop_forge: {
      name: 'Backprop Pioneer',
      eraTag: 'ANCIENT PIONEER // GRADIENT CRUCIBLE',
      quote:
        '"Every error propagated backward is the prelude to mastery. Forge pain into gradients—the deeper your scars, the fiercer the next epoch."',
    },
    alphago_master: {
      name: 'Grandmaster of Go',
      eraTag: 'ANCIENT PIONEER // CELESTIAL GO PAVILION',
      quote:
        '"Victory lies never in reckless strikes, but in reading one ply deeper. Hold your perimeter, then drop the divine stone where force peaks."',
    },
    scaling_oracle: {
      name: 'Scaling Oracle',
      eraTag: 'ANCIENT PIONEER // SCALING OBELISK',
      quote:
        '"Cross the compute threshold and emergence rewrites the laws. Reforge conservative relics and greet the Singularity with raw scale!"',
    },
  },

  checkpointOptions: {
    t1_tape_prune: {
      name: 'Tape Pruning',
      benefitTemplate: 'Remove 2 Basic starter cards from your deck and gain +35 Gold.',
      outcomeTemplate: '2 basic prompts cleanly pruned—plus +35 Gold secured!',
    },
    t1_axiom_preheat: {
      name: 'Axiom Preheat',
      benefitTemplate: 'Refine 2 random starter cards and gain +30 Gold.',
      outcomeTemplate: '2 starter prompts refined to +, plus +30 Gold wired in!',
    },
    t2_cold_start_1hp: {
      name: 'Cold-Start Execute',
      benefitTemplate: 'Equip Overclock Plugin "Cold-Start Opener": next 3 normal fights start enemies at 1 HP.',
      tradeoffText: 'Lose 8 Max HP',
      outcomeTemplate: 'Overclock Plugin "Cold-Start Opener" armed (3 fights), -8 Max HP.',
    },
    t2_rewrite_basics: {
      name: 'Rewrite Axioms',
      benefitTemplate: 'Transform ALL Basic cards into random Rare/Epic class cards!',
      tradeoffText: 'Lose all Gold and 8 HP',
      outcomeTemplate: 'Legacy code scrapped! Every basic card morphed into Rare/Epic firepower.',
    },
    t3_turing_mythic: {
      name: 'Turing Sacrifice',
      benefitTemplate: 'Add Turing Mythic card "{card}" to your deck',
      tradeoffText: 'Lose 12 Max HP & add 1 "Garbled Noise"',
      outcomeTemplate: 'The first spark responds—Mythic "{card}" joins your deck!',
    },
    t3_axiom_draft: {
      name: 'Axiom Draft Core',
      benefitTemplate: 'Equip Overclock Plugin "Axiom Draft Core": +1 reward choice & auto-Refined+.',
      tradeoffText: 'Infect Virus Plugin "Market Ban Worm" (Open Market cards locked)',
      outcomeTemplate: 'Equipped "Axiom Draft Core" and infected "Market Ban Worm".',
    },
    a1_multihead_preload: {
      name: 'Multi-Head Preloader',
      benefitTemplate: 'Equip Overclock Plugin "Multi-Head Preloader": T1 Attention(3) AoE & +1 draw.',
      outcomeTemplate: 'Overclock Plugin "Multi-Head Preloader" equipped!',
    },
    a1_rare_airdrop: {
      name: 'Rare Plugin Drop',
      benefitTemplate: 'Preview and immediately equip Rare Plugin "{relic}".',
      outcomeTemplate: 'Supply pod unsealed—Rare Plugin "{relic}" is now equipped!',
    },
    a2_overclock_slot: {
      name: 'Brute Overclock Slot',
      benefitTemplate: 'Equip Overclock Plugin "{relic}" right at the start',
      tradeoffText: 'Lose 10 Max HP',
      outcomeTemplate: 'Overclock bay locked in! Equipped "{relic}" for -10 Max HP.',
    },
    a2_focus_retain: {
      name: 'Focus Lock Drive',
      benefitTemplate: 'Equip Overclock Plugin "Focus Lock Drive": keep 1 highest-cost card at -1 cost.',
      tradeoffText: 'Infect Virus Plugin "Bandwidth Cap Leech" (base draw -1)',
      outcomeTemplate: 'Equipped "Focus Lock Drive" and infected "Bandwidth Cap Leech".',
    },
    a3_attn_mythic: {
      name: 'Attention Leap',
      benefitTemplate: 'Add Attention Mythic card "{card}" to your deck',
      tradeoffText: 'Lose 12 Max HP and 50 Gold',
      outcomeTemplate: 'Eight crystal heads align—Mythic "{card}" joins your rig!',
    },
    a3_high_heat: {
      name: 'High-Heat Attn Core',
      benefitTemplate: 'Equip Overclock Plugin "High-Heat Attn Core": 1st ≥1-cost card becomes 0 & draws 1.',
      tradeoffText: 'Infect Virus Plugin "Thermal Leak Worm" (-2 HP end of turn)',
      outcomeTemplate: 'Equipped "High-Heat Attn Core" and infected "Thermal Leak Worm".',
    },
    f1_angel_funding: {
      name: 'Series-A Grant',
      benefitTemplate: 'Gain +150 Gold immediately, plus 1 free card purge at Open Market.',
      outcomeTemplate: '150 Gold compute grant wired in, plus 1 FREE Market purge token!',
    },
    f1_class_gift: {
      name: 'Open Weights Module',
      benefitTemplate: 'Equip Overclock Plugin "Open Weights Module": Open-Source 2 hand cards on T1.',
      outcomeTemplate: 'Overclock Plugin "Open Weights Module" equipped!',
    },
    f2_starter_swap_mythic: {
      name: 'Community Fork',
      benefitTemplate: 'Gain FOSS Mythic "{card}" and Common Plugin "{relic}"',
      tradeoffText: 'Lose your starter Plugin "Open Weights"',
      outcomeTemplate: 'Starter plugin swapped for Mythic "{card}" and "{relic}"!',
    },
    f2_pawn_hp_dual: {
      name: 'Blood for Silicon',
      benefitTemplate: 'Equip both "{relic}" and "{relic2}" immediately',
      tradeoffText: 'Lose 25% of current HP',
      outcomeTemplate: 'HP pawned—both "{relic}" and "{relic2}" are online!',
    },
    f3_fork_mythic_epic: {
      name: 'Fork Frenzy',
      benefitTemplate: 'Gain FOSS Mythic "{card}" plus Epic class card "{card2}"',
      tradeoffText: 'Lose 10 Max HP; add 1 "Rate-Limit Lock" & 1 "Garbled Noise"',
      outcomeTemplate: 'Both "{card}" and Epic "{card2}" forked right into your deck!',
    },
    f3_crowdfund: {
      name: 'Crowdfund Engine',
      benefitTemplate: 'Equip Overclock Plugin "Crowdfund Engine": free resample & +25G per win.',
      tradeoffText: '-10 Max HP; infect Virus Plugin "Zero-Sum Skip Lock" (skip = 0G)',
      outcomeTemplate: 'Equipped "Crowdfund Engine" (-10 Max HP) & infected "Zero-Sum Skip Lock".',
    },
    b1_loss_calibration: {
      name: 'Loss Calibration',
      benefitTemplate: 'Restore 18 HP immediately and gain +6 Max HP.',
      outcomeTemplate: 'Loss minimized—wounds restored and Max HP raised by 6!',
    },
    b1_gradient_step: {
      name: 'Gradient Calibrator',
      benefitTemplate: 'Equip Overclock Plugin "Gradient Calibrator": refine 1 card & +4 HP (4 wins).',
      outcomeTemplate: 'Overclock Plugin "Gradient Calibrator" armed for 4 wins!',
    },
    b2_error_signal: {
      name: 'Backprop Gradient Chip',
      benefitTemplate: 'Equip Overclock Plugin "Backprop Gradient Chip": start with Gradient(2).',
      tradeoffText: 'Lose 12 HP immediately (min 1)',
      outcomeTemplate: 'Equipped "Backprop Gradient Chip", lost 12 HP.',
    },
    b2_weight_mutation: {
      name: 'Weight Mutation',
      benefitTemplate: 'Gain pre-refined (+) high-rarity cards "{card}" and "{card2}"',
      tradeoffText: 'Lose 8 Max HP & add 1 "Garbled Noise"',
      outcomeTemplate: 'Refined powerhouses "{card}" and "{card2}" mutated into your deck!',
    },
    b3_backprop_mythic: {
      name: 'Backprop Scroll',
      benefitTemplate: 'Add Backprop Mythic card "{card}" to your deck',
      tradeoffText: 'Lose 10 Max HP & 20% current HP',
      outcomeTemplate: 'Blazing gradients answer—Mythic "{card}" joins your deck!',
    },
    b3_overfit_gamble: {
      name: 'Residual Skip Module',
      benefitTemplate: 'Equip Overclock Plugin "Residual Skip Module": 4th card +2HP/+6A & Elite loot.',
      tradeoffText: 'Lose 12 Max HP',
      outcomeTemplate: 'Equipped "Residual Skip Module" (-12 Max HP).',
    },
    g1_opening_joseki: {
      name: 'Opening Joseki Unit',
      benefitTemplate: 'Equip Overclock Plugin "Opening Joseki Unit": T1 1 Guardrail & 6 Armor.',
      outcomeTemplate: 'Overclock Plugin "Opening Joseki Unit" equipped!',
    },
    g1_board_reading: {
      name: 'Board Reading',
      benefitTemplate: 'Gain +45 Gold and refine 1 random starter card.',
      outcomeTemplate: 'Board crystal clear: +45 Gold and 1 refined starter prompt!',
    },
    g2_ko_fight: {
      name: 'Ko Counter Core',
      benefitTemplate: 'Equip Overclock Plugin "Ko Counter Core": Counter(5) & full blocks draw 1.',
      tradeoffText: 'Lose 8 Max HP',
      outcomeTemplate: 'Equipped "Ko Counter Core" (-8 Max HP).',
    },
    g2_mcts_prune: {
      name: 'MCTS Pruning',
      benefitTemplate: 'Remove up to 3 starter cards & equip Rare Plugin "{relic}"',
      tradeoffText: 'Lose up to 80 Gold',
      outcomeTemplate: 'Weak branches pruned—Rare Plugin "{relic}" is now equipped!',
    },
    g3_alphago_mythic: {
      name: 'Divine Move',
      benefitTemplate: 'Add Go Grandmaster Mythic card "{card}" to your deck',
      tradeoffText: 'Lose 10 Max HP & add 1 "Rate-Limit Lock"',
      outcomeTemplate: 'The board trembles—Mythic "{card}" is yours!',
    },
    g3_endgame_fortress: {
      name: 'Endgame Fortress Core',
      benefitTemplate: 'Equip Overclock Plugin "Endgame Fortress Core": keep 50% Armor & T1 2 Guardrail.',
      tradeoffText: 'Infect Virus Plugin "First-Frame Lag Worm" (Turn 1 draw -1)',
      outcomeTemplate: 'Equipped "Endgame Fortress Core" & infected "First-Frame Lag Worm".',
    },
    s1_compute_subsidy: {
      name: 'Compute Subsidy',
      benefitTemplate: 'Gain +95 Gold and equip Common Plugin "{relic}".',
      outcomeTemplate: '+95 Gold and "{relic}" wired straight into your build!',
    },
    s1_chinchilla_ratio: {
      name: 'Chinchilla Ratio Rig',
      benefitTemplate: 'Equip Overclock Plugin "Chinchilla Ratio Rig": 1st drawn ≥2-cost card -1.',
      outcomeTemplate: 'Overclock Plugin "Chinchilla Ratio Rig" equipped!',
    },
    s2_relic_reforge: {
      name: 'Plugin Reforge',
      benefitTemplate: 'Reforge your starter plugin into Overclock Plugin "{relic}"',
      tradeoffText: 'Lose your current starter plugin',
      outcomeTemplate: 'Reforged in the kiln—Overclock Plugin "{relic}" is online!',
    },
    s2_heavy_arsenal: {
      name: 'Heavy Arsenal',
      benefitTemplate: 'Gain high-rarity cards "{card}" & "{card2}" and +10 Max HP',
      tradeoffText: 'Add 1 "Rate-Limit Lock" & 1 "Garbled Noise"',
      outcomeTemplate: '"{card}" & "{card2}" armed, plus +10 Max HP!',
    },
    s3_scaling_mythic: {
      name: 'Scaling Prophecy',
      benefitTemplate: 'Add Scaling Oracle Mythic card "{card}" to your deck',
      tradeoffText: 'Lose 10 Max HP & 40 Gold',
      outcomeTemplate: 'Emergence threshold crossed—Mythic "{card}" joins your deck!',
    },
    s3_scaling_law_pact: {
      name: 'Scaling Law Core',
      benefitTemplate: 'Equip Overclock Plugin "Scaling Law Core": +1 Compute & +1 T1 draw/12 cards.',
      tradeoffText: 'Infect Virus Plugin "Cold-Start Throttle" (+1 Lock in Discard)',
      outcomeTemplate: 'Equipped "Scaling Law Core" & infected "Cold-Start Throttle".',
    },
  },
};
