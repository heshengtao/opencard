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
  },

  relics: {
    deep_weights: {
      name: 'Open Weights',
      description:
        'At the start of Turn 1 each battle, gain +1 Compute and Open-Source 1 card in hand.',
      shortTag: 'Turn 1: +1 Compute & Open 1',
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
        'The first time you trigger Deep Thought each turn, gain 1 Compute and draw 1 card.',
      shortTag: '1st Deep Thought: +1E / +1D',
    },
    mit_scroll: {
      name: 'MIT License Scroll',
      description:
        'The first time Open-Source reduces a card’s cost each turn, deal 5 damage to all enemies.',
      shortTag: '1st Open Discount: 5 AoE',
    },
    zero_capacitor: {
      name: 'Zero-Cost Capacitor',
      description:
        'Each turn on your 3rd 0-cost card played, gain 8 Armor and deal 6 damage to all enemies.',
      shortTag: '3rd 0-Cost: +8 Armor & 6 AoE',
    },
    kv_cache: {
      name: 'KV Cache Unit',
      description: 'Start each battle with 7 Armor.',
      shortTag: 'Start Battle: +7 Armor',
    },
    sandbox_fuse: {
      name: 'Zero-Trust Fuse',
      description: 'Start each battle with 1 Guardrail (negates the first incoming enemy hit).',
      shortTag: 'Start Battle: 1 Guardrail',
    },
    tokenizer_quill: {
      name: 'Tokenizer Quill',
      description: 'The first time you play a card costing 2+ each turn, draw 1 card.',
      shortTag: '1st 2+ Cost Card: +1 Draw',
    },
    quant_core: {
      name: '4-Bit Quant Core',
      description: 'Gain +1 max Compute every turn (base becomes 4/4).',
      shortTag: '+1 Max Compute',
    },
    batch_bus: {
      name: 'Batch Data Bus',
      description: 'At the start of Turn 1 each battle, draw 2 additional cards.',
      shortTag: 'Turn 1: +2 Draw',
    },
    arch_seal: {
      name: 'Architect Seal',
      description: 'Upon pickup, restore 12 HP and gain +8 Max HP.',
      shortTag: '+8 Max HP',
    },
  },

  cards: {
    // 0. Status & Derivative Tokens (4)
    ds_busy_token: {
      name: 'Server Busy',
      description: 'No effect. Archive.',
    },
    ds_lora_patch: {
      name: 'LoRA Patch',
      description: 'Deal 4 damage. Archive.',
      upgradeName: 'LoRA Patch+',
      upgradeDescription: 'Deal 6 damage. Archive.',
    },
    rate_limit_block: {
      name: 'Rate-Limit Lock',
      description: 'No effect. Pay 1 Compute to Archive out of battle; otherwise discarded.',
    },
    hallucination_noise: {
      name: 'Garbled Noise',
      description: 'Disabled. Cleared automatically at end of turn.',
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
      name: 'R1 Deep Reason',
      description: 'Draw 1 card. Gain 4 Armor. Deep Thought(2): Deal 4 damage.',
      upgradeName: 'R1 Deep Reason+',
      upgradeDescription: 'Draw 1 card. Gain 6 Armor. Deep Thought(2): Draw 2 more cards.',
    },
    ds_mit_license: {
      name: 'MIT License',
      description: 'Open-Source 1 card in hand. Gain 5 Armor.',
      upgradeName: 'MIT License+',
      upgradeDescription: 'Open-Source 2 cards in hand. Gain 8 Armor.',
    },

    // 2. DeepSeek Common (20)
    ds_token_stream: {
      name: 'Token Stream',
      description: 'Deal 6 damage. Deep Thought(2): Deal 6 more damage.',
      upgradeName: 'Token Stream+',
      upgradeDescription: 'Deal 8 damage. Deep Thought(2): Deal 8 more damage.',
    },
    ds_cheap_api: {
      name: 'Dirt-Cheap API',
      description: 'Deal 10 damage. Busy 1.',
      upgradeName: 'Dirt-Cheap API+',
      upgradeDescription: 'Deal 14 damage. Busy 1.',
    },
    ds_overclock_sandbox: {
      name: 'Overclock Sandbox',
      description: 'Gain 12 Armor. Busy 1.',
      upgradeName: 'Overclock Sandbox+',
      upgradeDescription: 'Gain 16 Armor. Busy 1.',
    },
    ds_open_slash: {
      name: 'Open Release',
      description: 'Deal 7 damage. Open-Source 1 card in hand.',
      upgradeName: 'Open Release+',
      upgradeDescription: 'Deal 10 damage. Open-Source 2 cards in hand.',
    },
    ds_sweeping_wave: {
      name: 'Abyssal Sweep',
      description: 'Deal 6 damage to all enemies. Deep Thought(2): Deal 6 more to all.',
      upgradeName: 'Abyssal Sweep+',
      upgradeDescription: 'Deal 8 damage to all enemies. Deep Thought(2): Deal 8 more to all.',
    },
    ds_retry_burst: {
      name: 'Concurrent Burst',
      description: 'Deal 6 damage twice. Busy 1.',
      upgradeName: 'Concurrent Burst+',
      upgradeDescription: 'Deal 8 damage twice. Busy 1.',
    },
    ds_quick_draft: {
      name: 'Quick Draft',
      description: 'Draw 1 card. Gain 4 Armor. Deep Thought(2): Draw 2 more cards.',
      upgradeName: 'Quick Draft+',
      upgradeDescription: 'Draw 2 cards. Gain 5 Armor. Deep Thought(2): Draw 2 more cards.',
    },
    ds_open_readme: {
      name: 'Tech Report',
      description: 'Open-Source 1 card in hand.',
      upgradeName: 'Tech Report+',
      upgradeDescription: 'Open-Source 2 cards in hand.',
    },
    ds_think_pulse: {
      name: 'Logic Pulse',
      description: 'Deal 6 damage. Deep Thought(3): Deal 10 more damage and draw 1 card.',
      upgradeName: 'Logic Pulse+',
      upgradeDescription: 'Deal 8 damage. Deep Thought(3): Deal 14 more damage and draw 1 card.',
    },
    ds_busy_shield: {
      name: 'Throttle Barrier',
      description: 'Gain 9 Armor. Busy 1.',
      upgradeName: 'Throttle Barrier+',
      upgradeDescription: 'Gain 12 Armor. Busy 1.',
    },
    ds_thought_shield: {
      name: 'Ponder Sandbox',
      description: 'Gain 6 Armor. Deep Thought(2): Gain 6 more Armor.',
      upgradeName: 'Ponder Sandbox+',
      upgradeDescription: 'Gain 8 Armor. Deep Thought(2): Gain 8 more Armor.',
    },
    ds_mirror_repo: {
      name: 'Mirror Sync',
      description: 'Mark all 0-cost cards in hand Open-Source. Gain 6 Armor.',
      upgradeName: 'Mirror Sync+',
      upgradeDescription: 'Mark all 0-cost cards in hand Open-Source. Gain 7 Armor.',
    },
    ds_quant_probe: {
      name: 'Zero-Cost Probe',
      description: 'Deal 4 damage (+2 per 0-cost card played this turn).',
      upgradeName: 'Zero-Cost Probe+',
      upgradeDescription: 'Deal 5 damage (+3 per 0-cost card played this turn).',
    },
    ds_local_weight: {
      name: 'Full Local Weights',
      description: 'Deal 14 damage (24 instead if this card is Open-Source).',
      upgradeName: 'Full Local Weights+',
      upgradeDescription: 'Deal 18 damage (30 instead if this card is Open-Source).',
    },
    ds_queue_jump: {
      name: 'Queue Jump',
      description: 'Draw 2 cards. Gain 1 Compute for each "Server Busy" drawn.',
      upgradeName: 'Queue Jump+',
      upgradeDescription: 'Draw 3 cards. Gain 1 Compute for each "Server Busy" drawn.',
    },
    ds_lora_fork: {
      name: 'LoRA Branch',
      description: 'Add 2 zero-cost "LoRA Patch" cards to hand.',
      upgradeName: 'LoRA Branch+',
      upgradeDescription: 'Add 3 zero-cost "LoRA Patch" cards to hand.',
    },
    ds_sandbox_cap: {
      name: 'Sandbox Quota',
      description: 'Gain 4 Armor. Cap each incoming hit at 5 damage this turn.',
      upgradeName: 'Sandbox Quota+',
      upgradeDescription: 'Gain 7 Armor. Cap each incoming hit at 4 damage this turn.',
    },
    ds_open_pr: {
      name: 'Submit PR',
      description: 'Deal 8 damage. If hand has an Open-Source card, draw 1 card.',
      upgradeName: 'Submit PR+',
      upgradeDescription: 'Deal 11 damage. If hand has an Open-Source card, draw 1 card.',
    },
    ds_cot_step: {
      name: 'Step Check',
      description: 'Deal 4 damage. Deep Thought(2): Draw 1 card.',
      upgradeName: 'Step Check+',
      upgradeDescription: 'Deal 6 damage. Deep Thought(2): Draw 1 card and gain 3 Armor.',
    },
    ds_zero_search: {
      name: 'Zero Index',
      description: 'Fetch up to 2 zero-cost cards from Draw Pile to hand. Gain 4 Armor.',
      upgradeName: 'Zero Index+',
      upgradeDescription: 'Fetch up to 2 zero-cost cards from Draw Pile to hand. Gain 5 Armor.',
    },

    // 3. DeepSeek Rare (20)
    ds_moe_routing: {
      name: 'MoE Router',
      description: 'Draw 3 cards. If hand then has a 0-cost card, gain 1 Compute.',
      upgradeName: 'MoE Router+',
      upgradeDescription: 'Draw 4 cards. If hand then has a 0-cost card, gain 1 Compute.',
    },
    ds_fuse_breaker: {
      name: 'Fault Breaker',
      description: 'Gain 1 Guardrail. Gain 4 Armor.',
      upgradeName: 'Fault Breaker+',
      upgradeDescription: 'Gain 1 Guardrail. Gain 8 Armor.',
    },
    ds_denoise_sandbox: {
      name: 'Denoise Sandbox',
      description: 'Halve all incoming attack damage this turn. Draw 1 card.',
      upgradeName: 'Denoise Sandbox+',
      upgradeDescription: 'Halve all incoming attack damage this turn. Draw 1 card.',
    },
    ds_deep_conclusion: {
      name: 'Deep Conclusion',
      description: 'Deal 12 dmg. Deep Thought(3): +14 dmg. Deep Thought(5): +16 dmg!',
      upgradeName: 'Deep Conclusion+',
      upgradeDescription: 'Deal 15 dmg. Deep Thought(3): +18 dmg. Deep Thought(5): +20 dmg!',
    },
    ds_elastic_scale: {
      name: 'Elastic Scale',
      description: 'Gain 2 Compute. Draw 2 cards. Busy 2. Archive.',
      upgradeName: 'Elastic Scale+',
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
      name: 'Busy Arbitrage',
      description: 'Deal 9 dmg. If "Server Busy" was played this turn, +12 dmg & draw 2.',
      upgradeName: 'Busy Arbitrage+',
      upgradeDescription: 'Deal 12 dmg. If "Server Busy" was played this turn, +16 dmg & draw 2.',
    },
    ds_weight_prune: {
      name: 'Weight Pruning',
      description: 'Archive all "Server Busy" in hand: 10 AoE dmg & 6 Armor per card.',
      upgradeName: 'Weight Pruning+',
      upgradeDescription: 'Archive all "Server Busy" in hand: 14 AoE dmg & 8 Armor per card.',
    },
    ds_fp8_quant: {
      name: 'FP8 Inference',
      description: 'Cards you draw later this turn cost -1 this turn. Draw 2 cards.',
      upgradeName: 'FP8 Inference+',
      upgradeDescription: 'Cards you draw later this turn cost -1 this turn. Draw 3 cards.',
    },
    ds_mla_compress: {
      name: 'MLA Cache',
      description: 'Draw 2 cards. Mark all 0-cost cards in hand Open-Source.',
      upgradeName: 'MLA Cache+',
      upgradeDescription: 'Draw 3 cards. Mark all 0-cost cards in hand Open-Source.',
    },
    ds_overloaded_wall: {
      name: 'Overload Firewall',
      description: 'Gain 24 Armor. Busy 2.',
      upgradeName: 'Overload Firewall+',
      upgradeDescription: 'Gain 30 Armor. Busy 2.',
    },
    ds_think_barrier: {
      name: 'Thought Bastion',
      description: 'Gain 7 Armor. Deep Thought(3): Gain 1 Guardrail.',
      upgradeName: 'Thought Bastion+',
      upgradeDescription: 'Gain 10 Armor. Deep Thought(2): Gain 1 Guardrail.',
    },
    ds_zero_volley: {
      name: 'Zero-Cost Volley',
      description: 'Deal 6 damage (+5 per 0-cost card currently in hand).',
      upgradeName: 'Zero-Cost Volley+',
      upgradeDescription: 'Deal 8 damage (+7 per 0-cost card currently in hand).',
    },
    ds_zero_recall: {
      name: 'Hot-Cold Recall',
      description: 'Return up to 2 zero-cost cards from Discard to hand and Open-Source them.',
      upgradeName: 'Hot-Cold Recall+',
      upgradeDescription:
        'Return up to 3 zero-cost cards from Discard to hand and Open-Source them.',
    },
    ds_zero_ping_power: {
      name: 'Zero-Cost Compute',
      description: 'Whenever you play a 0-cost card this battle, deal 4 damage to a random enemy.',
      upgradeName: 'Zero-Cost Compute+',
      upgradeDescription:
        'Whenever you play a 0-cost card this battle, deal 6 damage to a random enemy.',
    },
    ds_zero_shield_power: {
      name: 'Free-Tier Bastion',
      description: 'Whenever you play a 0-cost card this battle, gain 3 Armor.',
      upgradeName: 'Free-Tier Bastion+',
      upgradeDescription: 'Whenever you play a 0-cost card this battle, gain 5 Armor.',
    },
    ds_retry_engine: {
      name: 'Auto-Retry Engine',
      description: 'Whenever you draw "Server Busy" this battle, draw 1 extra card.',
      upgradeName: 'Auto-Retry Engine+',
      upgradeDescription: 'Whenever you draw "Server Busy" this battle, draw 1 extra card.',
    },
    ds_branch_verify: {
      name: 'Branch Verify',
      description: 'Pinned. Draw 1 card. Deep Thought(3): Gain 2 Compute & draw 2 cards.',
      upgradeName: 'Branch Verify+',
      upgradeDescription: 'Pinned. Draw 1 card. Deep Thought(3): Gain 2 Compute & draw 2 cards.',
    },
    ds_community_guard: {
      name: 'Community Fork',
      description: 'Whenever you play an Open-Source card this battle, gain 4 Armor.',
      upgradeName: 'Community Fork+',
      upgradeDescription: 'Whenever you play an Open-Source card this battle, gain 6 Armor.',
    },
    ds_open_cascade: {
      name: 'Open Cascade',
      description: 'Deal 6 damage (+6 per cost discount triggered this turn).',
      upgradeName: 'Open Cascade+',
      upgradeDescription: 'Deal 8 damage (+8 per cost discount triggered this turn).',
    },

    // 4. DeepSeek Epic (13)
    ds_background_cluster: {
      name: 'BG Inference Farm',
      description: 'End of turn: deal 8 damage to all enemies per Deep Thought triggered this turn.',
      upgradeName: 'BG Inference Farm+',
      upgradeDescription:
        'End of turn: deal 10 damage to all enemies per Deep Thought triggered this turn.',
    },
    ds_zero_stream_power: {
      name: 'Zero-Cost Surge',
      description: 'Every 2 zero-cost cards you play this battle, automatically draw 1 card!',
      upgradeName: 'Zero-Cost Surge+',
      upgradeDescription: 'Every 2 zero-cost cards you play this battle, automatically draw 1 card!',
    },
    ds_archive_echo: {
      name: 'Cold Archive Echo',
      description: 'Whenever a card is Archived this battle, deal 7 random dmg and gain 3 Armor.',
      upgradeName: 'Cold Archive Echo+',
      upgradeDescription:
        'Whenever a card is Archived this battle, deal 10 random dmg and gain 5 Armor.',
    },
    ds_hot_reload_loop: {
      name: 'Hot-Reload Loop',
      description: 'Draw 1 card. After playing 3+ cards this turn, each extra card draws 1!',
      upgradeName: 'Hot-Reload Loop+',
      upgradeDescription: 'Draw 1 card. After playing 3+ cards this turn, each extra card draws 1!',
    },
    ds_local_deploy: {
      name: 'One-Click Deploy',
      description: 'All 1-cost cards cost 0 for the rest of this turn! Archive.',
      upgradeName: 'One-Click Deploy+',
      upgradeDescription: 'All 1-cost cards cost 0 for the rest of this turn! Archive.',
    },
    ds_zero_trust_gate: {
      name: 'Zero-Trust Gate',
      description: 'Gain 1 Guardrail, then double your Guardrail stacks. Busy 1. Archive.',
      upgradeName: 'Zero-Trust Gate+',
      upgradeDescription:
        'Gain 2 Guardrail, then double your Guardrail stacks. Busy 1. Archive.',
    },
    ds_silent_abyss: {
      name: 'Silent Abyss',
      description:
        'Halve incoming attack dmg for 2 turns. Deep Thought(3): +1 Guardrail & draw 2. Archive.',
      upgradeName: 'Silent Abyss+',
      upgradeDescription:
        'Halve incoming attack dmg for 2 turns. Deep Thought(3): +1 Guardrail & draw 2. Archive.',
    },
    ds_snapshot_persist: {
      name: 'Persist Snapshot',
      description: 'End of turn: keep up to 14 Armor into your next turn.',
      upgradeName: 'Persist Snapshot+',
      upgradeDescription: 'End of turn: keep up to 22 Armor into your next turn.',
    },
    ds_open_ecosystem: {
      name: 'Open Ecosystem',
      description:
        'Turn start: Open-Source 1 hand card. Each Open-Source card played deals 4 AoE dmg.',
      upgradeName: 'Open Ecosystem+',
      upgradeDescription:
        'Turn start: Open-Source 1 hand card. Each Open-Source card played deals 6 AoE dmg.',
    },
    ds_busy_storm: {
      name: 'Traffic Storm',
      description:
        'Whenever you play "Server Busy" this battle, gain 6 Armor & deal 8 random dmg.',
      upgradeName: 'Traffic Storm+',
      upgradeDescription:
        'Whenever you play "Server Busy" this battle, gain 9 Armor & deal 12 random dmg.',
    },
    ds_chain_epiphany: {
      name: 'CoT Epiphany',
      description: 'Draw 1 card. Deep Thought(3): Gain 2 Compute & draw 2 cards. Archive.',
      upgradeName: 'CoT Epiphany+',
      upgradeDescription: 'Draw 2 cards. Deep Thought(2): Gain 2 Compute & draw 2 cards. Archive.',
    },
    ds_long_cot_beam: {
      name: '10k-Word Essay',
      description: 'Deep Thought(4): Randomly replay all other cards you played this turn.',
      upgradeName: '10k-Word Essay+',
      upgradeDescription: 'Deep Thought(4): Randomly replay all other cards you played this turn.',
    },
    ds_quant_reflex: {
      name: 'Quant Reflex Wall',
      description: 'Gain 10 Armor. Counter 8.',
      upgradeName: 'Quant Reflex Wall+',
      upgradeDescription: 'Gain 10 Armor. Counter 12.',
    },

    // 5. DeepSeek Legendary (10)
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
      upgradeDescription: 'All Deep Thought(X) thresholds -1.',
    },
    ds_open_singularity: {
      name: 'Open Singularity',
      description: 'Each Open-Source card played this turn deals 5 random dmg. Archive.',
      upgradeName: 'Open Singularity+',
      upgradeDescription: 'Each Open-Source card played this turn deals 5 random dmg. Archive.',
    },
    ds_whale_monolith: {
      name: 'Thunder Think',
      description: 'Deal 16 damage. Deep Thought(7): Eliminate a non-BOSS enemy!',
      upgradeName: 'Thunder Think+',
      upgradeDescription: 'Deal 16 damage. Deep Thought(5): Eliminate a BOSS-tier enemy!',
    },
    ds_zero_collapse: {
      name: 'Zero Collapse',
      description:
        'Deal 4 dmg per 0-cost card played this turn. Deep Thought(4): Hit a second time!',
      upgradeName: 'Zero Collapse+',
      upgradeDescription:
        'Deal 6 dmg per 0-cost card played this turn. Deep Thought(4): Hit a second time!',
    },
    ds_long_chain_scale: {
      name: 'Long Chain of Thought',
      description:
        'Deal 10 dmg. Deep Thought(3): Draw 2 & deal +5 dmg per Deep Thought triggered this battle.',
      upgradeName: 'Long Chain of Thought+',
      upgradeDescription:
        'Deal 10 dmg. Deep Thought(3): Draw 2 & deal +7 dmg per Deep Thought triggered this battle.',
    },
    ds_double_inference: {
      name: 'Speculative Decode',
      description: 'Your next 2 cards played this turn trigger twice! Busy 2. Archive.',
      upgradeName: 'Speculative Decode+',
      upgradeDescription: 'Your next 2 cards played this turn trigger twice! Busy 2. Archive.',
    },
    ds_infinite_context: {
      name: 'Abyssal Recall',
      description:
        'Keep entire hand this turn. Gain 10 Armor. Deep Thought(3): 2 hand cards cost 0.',
      upgradeName: 'Abyssal Recall+',
      upgradeDescription:
        'Keep entire hand this turn. Gain 14 Armor. Deep Thought(3): 2 hand cards cost 0.',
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

    // 6. Neutral (12)
    neu_system_pin: {
      name: 'Pinned System Prompt',
      description: 'Pinned. Busy 2. Playing "Server Busy" also deals 4 dmg to 1 random enemy.',
      upgradeName: 'Pinned System Prompt+',
      upgradeDescription:
        'Pinned. Busy 2. Playing "Server Busy" also deals 4 dmg to 2 random enemies.',
    },
    neu_quick_ping: {
      name: 'Health Ping',
      description: 'Deal 5 damage. Draw 1 card. Archive.',
      upgradeName: 'Health Ping+',
      upgradeDescription: 'Deal 8 damage. Draw 1 card. Archive.',
    },
    neu_prompt_trim: {
      name: 'Trim Context',
      description: 'Draw 2 cards. Archive.',
      upgradeName: 'Trim Context+',
      upgradeDescription: 'Draw 3 cards. Archive.',
    },
    neu_barrier_cap: {
      name: 'Rate Limiter',
      description: 'Cap each incoming hit at 6 dmg this turn. Draw 1 card. Archive.',
      upgradeName: 'Rate Limiter+',
      upgradeDescription: 'Cap each incoming hit at 4 dmg this turn. Draw 2 cards. Archive.',
    },
    neu_cache_hit: {
      name: 'KV Cache Hit',
      description: 'Gain 6 Armor. Draw 1 card. Archive.',
      upgradeName: 'KV Cache Hit+',
      upgradeDescription: 'Gain 9 Armor. Draw 2 cards. Archive.',
    },
    neu_batch_compute: {
      name: 'Batch Boost',
      description: 'Gain 2 Compute. Archive.',
      upgradeName: 'Batch Boost+',
      upgradeDescription: 'Gain 2 Compute. Draw 1 card. Archive.',
    },
    neu_clean_context: {
      name: 'Sanitize Context',
      description: 'Archive all Error cards in hand. Gain 8 Armor. Draw 1 card.',
      upgradeName: 'Sanitize Context+',
      upgradeDescription: 'Archive all Error cards in hand. Gain 10 Armor. Draw 2 cards.',
    },
    neu_mirror_strike: {
      name: 'Aligned Riposte',
      description: 'Deal 7 dmg. If target intends to attack, gain 7 Armor.',
      upgradeName: 'Aligned Riposte+',
      upgradeDescription: 'Deal 10 dmg. If target intends to attack, gain 10 Armor.',
    },
    neu_hotfix_patch: {
      name: 'Live Hotfix',
      description: 'Gain 7 Armor. Deep Thought(2): Restore 7 HP. Archive.',
      upgradeName: 'Live Hotfix+',
      upgradeDescription: 'Gain 10 Armor. Deep Thought(2): Restore 10 HP. Archive.',
    },
    neu_circuit_shield: {
      name: 'Hardware Watchdog',
      description: 'Gain 1 Guardrail. Draw 1 card. Archive.',
      upgradeName: 'Hardware Watchdog+',
      upgradeDescription: 'Gain 2 Guardrail. Draw 1 card. Archive.',
    },
    neu_benchmark_spike: {
      name: 'Benchmark Finisher',
      description: 'Deal 16 AoE dmg. If Open-Source, refund 1 Compute & draw 1 card.',
      upgradeName: 'Benchmark Finisher+',
      upgradeDescription: 'Deal 22 AoE dmg. If Open-Source, refund 2 Compute & draw 2 cards.',
    },
    neu_root_override: {
      name: 'Root Override',
      description:
        'Remove all "Server Busy" from Draw Pile; gain 1 Compute per card removed. Archive.',
      upgradeName: 'Root Override+',
      upgradeDescription:
        'Remove all "Server Busy" from Draw, Hand & Discard; gain 1 Compute each. Archive.',
    },
  },

  enemies: {
    semantic_grimoire: {
      name: 'Semantic Prowler',
      title: 'Floating Origami Prism',
      intentLabels: ['Semantic Slash', 'Folded Guard', 'Ambiguity Jam (Busy 1)'],
    },
    context_page: {
      name: 'Context Shard',
      title: 'Stray Fragment',
      intentLabels: ['Paper Edge', 'Folded Shield', 'Shuffled Twin Cut'],
    },
    overfit_sentinel: {
      name: 'Overfit Sentinel',
      title: 'Rigid Obelisk',
      intentLabels: ['Freeze Weights', 'Rote Slam', 'Weight Drift (OC +2)'],
    },
    token_thief: {
      name: 'Token Pilferer',
      title: 'Verbose Footnote',
      intentLabels: ['Noise Inject + Strike', 'Verbose Pursuit'],
    },
    prompt_hydra: {
      name: 'Injection Hydra',
      title: 'Triple Jailbreak Chain',
      intentLabels: ['Triple Injection', 'Jailbreak Jam (Busy 1)', 'Twin Chain Bite'],
    },
    crawler_drone: {
      name: 'Scraper Harvester',
      title: 'High-Freq Packet Drone',
      intentLabels: ['Scrape & Fortify', 'Rate-Limit Lock + 5', 'Parallel Boost (OC +2)'],
    },
    latency_turret: {
      name: 'Latency Turret',
      title: 'Heavy Timeout Cannon',
      intentLabels: ['Long Charge (OC +3 / 10 Armor)', 'Timeout Blast', 'Thermal Barrier'],
    },
    hallucination_weaver: {
      name: 'Audit Loom',
      title: 'Elite · Mirage Prism Weaver',
      intentLabels: [
        'Inject Rate-Limit Lock',
        'Rapid Scan Combo',
        'Threshold Surge (OC +2 / 10 Armor)',
        'Paradox Crush',
      ],
    },
    redteam_arbiter: {
      name: 'Red-Team Arbiter',
      title: 'Elite · Zero-Trust Executor',
      intentLabels: [
        'Shield-Blade Stress Test',
        'Twin Breaker Slash',
        'High-Load Audit (Busy 2 + 9)',
        'Red-Team Escalate (OC +3 / 14 Armor)',
      ],
    },
    prompt_hydra_alpha: {
      name: 'Injection Matrix · α',
      title: 'Elite · Jailbreak Cluster',
      intentLabels: [
        'Triple Injection Salvo',
        'Context Poison (Noise + 9)',
        'Recursive Jailbreak (OC +2 / 8 Armor)',
        'Full-Band Injection',
      ],
    },
    boss_429: {
      name: '429 Rate-Limit Golem',
      title: 'Boss · Compute Floodgate',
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
      title: 'Boss · Value Alignment Singularity',
      intentLabels: [
        'Deploy Guardrail Shell',
        'Alignment Verdict Beam',
        'Preference Penalty (Noise + 10)',
        'Reward Hack (OC +3 / 14 Armor)',
        'Quad-Ring Judgment',
      ],
    },
    boss_benchmark_overlord: {
      name: 'Leaderboard Arbiter · SOTA-0',
      title: 'Boss · Blind Eval Overmind',
      intentLabels: [
        'Benchmark Suppression',
        'Global Stress Test (Busy 2 + 11)',
        'Overclocked SOTA Push (OC +4 / 10 Armor)',
        'Tri-Metric Final Review',
        'Deprecation Lockdown (Lock + 14)',
      ],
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
          detail: 'Gain "KV Cache Hit" and +45 Gold',
          outcomeText:
            'The community answers with a clear whale song—you gained "KV Cache Hit" and 45 Gold.',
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
          detail: 'Gain Epic "CoT Epiphany" & refine 1 random card',
          outcomeText:
            'The kiln outputs a gleaming reasoning template—"CoT Epiphany" joins your deck!',
        },
        skim_samples: {
          label: 'Copy Public Samples',
          detail: 'Gain "Trim Context" and +30 Gold',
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
          detail: 'Remove 1 starter card and gain "Sanitize Context"',
          outcomeText:
            'You live-demo your self-cleaning pipeline, trimming a bulky starter card in the process.',
        },
        hard_rebuttal: {
          label: 'Derive Proof Live (-11 HP)',
          detail: 'Gain 1 random Plugin and +40 Gold',
          outcomeText:
            'Your ten-page reasoning chain leaves the tribunal speechless—awarding a Plugin and 40 Gold!',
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
          detail: 'Gain +90 Gold and "FP8 Inference"',
          outcomeText:
            'VRAM usage drops in half! You pocket 90 Gold in savings plus "FP8 Inference".',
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
          detail: 'Refine 1 random card and gain +70 Gold',
          outcomeText:
            'Twelve ablation tables later, Reviewer #2 quietly bumps your score from 3 to 8!',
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
          detail: 'Gain +45 Gold',
          outcomeText: 'You salvage clean thermal blocks and cash them in for 45 Gold.',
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
          detail: 'Gain "Fault Breaker" and +25 Gold',
          outcomeText:
            'They happily share a "Fault Breaker" blueprint and treat you to 25 Gold worth of tea.',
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
      archetypes: ['Deep Thought', 'Open-Source', 'Busy'],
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
    battle: 'Eval',
    elite: 'Red Team',
    event: 'Event',
    shop: 'Market',
    camp: 'Tune',
    treasure: 'Supply',
    boss: 'Final Boss',
  },
};
