import { GPT_CARDS_EN, GPT_KEYWORDS_EN, GPT_RELICS_EN } from './gptContentEn';
import { CLAUDE_CARDS_EN, CLAUDE_KEYWORDS_EN, CLAUDE_RELICS_EN } from './claudeContentEn';
import { GEMINI_CARDS_EN, GEMINI_KEYWORDS_EN, GEMINI_RELICS_EN } from './geminiContentEn';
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
    ...GPT_KEYWORDS_EN,
    ...CLAUDE_KEYWORDS_EN,
    ...GEMINI_KEYWORDS_EN,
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
    hand_limit: {
      term: 'Hand Limit',
      en: 'HAND LIMIT',
      description:
        'Default max hand size is 10 (min 4). Once full, extra draws or generated cards cannot enter hand.',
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
      description: 'Gradient(X): Whenever you Archive a card this battle, deal X damage to a random enemy.',
    },
    mirror: {
      term: 'Mirror',
      en: 'MIRROR',
      description: 'Creates a temporary 0-cost Archive copy for this turn.',
    },
    affix: {
      term: 'Affix',
      en: 'AFFIX',
      description: 'Universal permanent buff stickers attached to a card rim (default cap 2 unique affixes; Mythic Limitless Overclock removes the cap).',
    },
    element: {
      term: 'Element',
      en: 'ELEMENTAL',
      description:
        '4 elements: Overheat, Freeze, Shock, Virus. Different elements react with each other. See the Knowledge Base for details.',
    },
    el_thermal: {
      term: 'Overheat',
      en: 'OVERHEAT',
      description: 'Overheat(X): The next X instances of damage taken +50%.',
    },
    el_cryo: {
      term: 'Freeze',
      en: 'FREEZE',
      description: 'Freeze(X): The next X instances of damage dealt -50%.',
    },
    el_volt: {
      term: 'Shock',
      en: 'SHOCK',
      description: 'Shock(X): The next X instances of Armor gained -50%.',
    },
    el_entropy: {
      term: 'Virus',
      en: 'VIRUS',
      description: 'Virus(X): Each of the next X effects you cause has a 50% chance to be lost.',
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
    ...GPT_RELICS_EN,
    ...CLAUDE_RELICS_EN,
    ...GEMINI_RELICS_EN,

    // Common Neutral (8)
    kv_cache: {
      name: 'Cold-Start Preload Pad',
      description: 'At the start of your turn, add a copy of the last card you played last turn to your hand; it Archives after use.',
      shortTag: 'Copy Last Card (Archive)',
    },
    sandbox_fuse: {
      name: 'Anti-Meltdown Breaker',
      description: 'After taking more than 10 HP damage in a single hit, permanently remove this plugin and heal 50% of your Max HP.',
      shortTag: '>10 Hit: Break & Heal 50%',
    },
    batch_bus: {
      name: 'Parallel Speed Pack',
      description: 'Once per turn, when you play a card sharing a name with a card already played this turn, it triggers twice.',
      shortTag: '1st Repeat Name: x2',
    },
    arch_seal: {
      name: 'Technical Whitepaper',
      description: 'On pickup: +6 Max HP & restore 6 HP. Whenever you add an Epic or Legendary card to deck, gain +3 Max HP & restore 3 HP.',
      shortTag: '+6 Max HP / +3 per Epic+',
    },
    cooldown_fan: {
      name: 'Mystic Liquid Cooler',
      description: 'When winning a battle without losing any HP, gain +15 Gold and +2 Max HP.',
      shortTag: 'No-Hit: +15G/+2 MaxHP',
    },
    warmup_script: {
      name: 'TTFT Turbo Response',
      description: 'The first card you play each battle costs 0 Compute.',
      shortTag: '1st Card/Battle: 0 Cost',
    },
    context_bookmark: {
      name: 'System Prompt Pin',
      description: 'On pickup, choose 1 card from your deck to permanently gain System (always starts in your opening hand).',
      shortTag: 'Pickup: Grant System',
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
      description: 'On even-numbered turns, your opening hand is drawn from your discard pile instead. In-turn draws still come from your draw pile.',
      shortTag: 'Even Turn Opening: From Discard',
    },
    prompt_metronome: {
      name: 'Token Metronome',
      description: 'On the 5th card you play each turn, gain 1 Compute and draw 1 card.',
      shortTag: '5th Play: +1E / +1D',
    },
    reflect_mirror: {
      name: 'Adversarial Mirror',
      description: 'Whenever a status card is injected into your deck, deal 3 damage to a random enemy.',
      shortTag: 'Status Injected: 3 Dmg',
    },
    checkpoint_anchor: {
      name: 'Weight Snapshot Anchor',
      description: 'Your Turn 2 opening hand is replaced by temporary Archive copies of your Turn 1 opening hand.',
      shortTag: 'T2 Hand: Copy of T1',
    },
    backup_battery: {
      name: 'UPS Backup Cell',
      description: 'When you would take lethal damage, permanently remove this plugin and restore HP to 25% of your Max HP.',
      shortTag: 'Lethal: Break & 25% HP',
    },
    sft_catalyst: {
      name: 'Auto-SFT Script',
      description: 'Whenever you choose Full Tune to heal at a Fine-Tune Bay, also randomly refine 1 un-upgraded card.',
      shortTag: 'Full Tune: Also Refine 1 Card',
    },
    low_temp_sampler: {
      name: 'Zero-Temp Lock',
      description: 'If the 1st card you play this turn shares the same type (ATK/SKILL/POWER) as last turn’s 1st card, draw 1 & gain 6 Armor.',
      shortTag: 'Match Prev 1st Type: +6A/+1D',
    },

    // Shop Exclusive Neutral (5)
    vip_api_key: {
      name: 'Enterprise API Pass',
      description: 'Every time you visit the Open Market, the 3rd item you purchase is free.',
      shortTag: 'Market: 3rd Item Free',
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
      description: 'On pickup, duplicate every card currently in your deck and add the copies to your deck.',
      shortTag: 'Pickup: Clone Whole Deck',
    },
    guardrail_pack: {
      name: 'Anti-Tilt Kit',
      description: 'Whenever Guardrail negates a hit, immediately gain 6 Armor and draw 1 card.',
      shortTag: 'Guardrail Block: +6 Armor/+1D',
    },

    // Boss / Overclock Neutral (4)
    quant_core: {
      name: '4-Bit Quant Core',
      description: 'On pickup, your Hand Limit becomes 4 and your max Compute increases by +1.',
      shortTag: 'Hand Cap 4 / +1E',
    },
    overclock_bus: {
      name: 'RNG Temp = 2.0',
      description: 'Whenever your Attack cards deal HP damage, apply 2 stacks of a random Element to the target.',
      shortTag: 'Atk Hit: +2 Random El',
    },
    truncated_sampler: {
      name: '1M Long-Context Drive',
      description: 'On pickup, your Hand Limit becomes 40.',
      shortTag: 'Hand Cap 40',
    },
    async_context_box: {
      name: 'Black-Box Proxy Pool',
      description: '+1 max Compute every turn. Whenever you draw a card, 50% chance to add a temporary Archive copy of a random class/neutral card instead.',
      shortTag: '+1E / 50% Random Draw',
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
    // 43 Pioneer Overclock Plugins (4 retained + 39 v2.1 new · checkpointOnly)
    one_hp_opener: {
      name: 'Cold-Start Opener',
      description: 'For your first 5 battles, all enemies start Turn 1 Stunned. Tradeoff: Gold gained in those 5 battles is halved.',
      shortTag: '5 Fights: T1 Stun / ½G',
    },
    turing_axiom_draft: {
      name: 'Axiom Draft Core',
      description: 'While your deck has 12 or fewer cards, all your cards are Refined (+) in battle.',
      shortTag: '≤12 Deck: All Refined+',
    },
    open_crowdfund: {
      name: 'Crowdfund Engine',
      description: 'Reward card resampling is free and combat victories grant +25 extra Gold.',
      shortTag: 'Free Resample & +25G/Win',
    },
    scaling_law_pact: {
      name: 'Scaling Law Core',
      description: '+1 max Compute & +1 Turn 1 draw per 12 cards in deck.',
      shortTag: '+1E & +1D / 12 Cards',
    },
    cp_recursive_axiom: {
      name: 'Recursive Axiom',
      description: 'Every 2 cards played with distinct Compute costs, refund 1 Compute (max 2/turn; carries across turns).',
      shortTag: '2 Distinct Costs: +1E',
    },
    cp_tape_order: {
      name: 'Deterministic Tape',
      description: 'Turn 1 prioritizes balanced draw (≥2 Attack & ≥2 Skill); first shuffle per battle draws +1 and grants +1 Compute.',
      shortTag: 'Balanced T1 & Shuffle+',
    },
    cp_zero_fixed_point: {
      name: 'Zero Fixed Point',
      description: 'Until you win 4 battles: 0-cost cards grant +4 Armor and every 2nd draws 1 card; cards with original base cost ≥2 cost +1.',
      shortTag: '0-Cost Engine (4 Wins)',
    },
    cp_turn_limit_oath: {
      name: 'Halting Time Oath',
      description: 'Win in ≤4 turns (normal) or ≤6 (elite/boss) for Boss-tier card rewards & +35G; past limit, enemies gain +3 Overclock each end turn.',
      shortTag: 'Speedrun Boss Loot',
    },
    cp_self_attention: {
      name: 'Self-Attention Loop',
      description: 'First card each turn pulls 1 same-name copy from draw pile; consecutive same-name play triggers twice (max 1/turn).',
      shortTag: 'Fetch & Twin Double',
    },
    cp_full_attention: {
      name: 'Full-Connect Attn',
      description: 'Your first 2 cards played each turn apply Attention(1) to all enemies.',
      shortTag: 'First 2: All Attn(1)',
    },
    cp_autoregressive: {
      name: 'Autoregressive Decoder',
      description: 'Draw based on previous turn leftover hand: ≤1 card draws +2; ≥4 cards draws -1.',
      shortTag: 'Leftover Hand Draw',
    },
    cp_thread_lock: {
      name: 'Thread Lock',
      description: 'Once per turn, spending Compute to hit exact 0 triggers that card twice. Downside: ending a turn with unspent Compute reduces next turn Compute by 1.',
      shortTag: '0E Finale x2 / Left E -1',
    },
    cp_multimodal_fusion: {
      name: 'Multimodal Head',
      description: '1st Attack each turn applies 1 random element; each reaction draws 1 and deals 8 AoE. Downside: reward choices -1.',
      shortTag: 'Element React +1D/8AoE',
    },
    cp_scatter_matrix: {
      name: 'Scatter Matrix',
      description: 'Single-target attacks splash 50% damage to other living enemies. Downside: start battles with Shock(1).',
      shortTag: '50% Splash / T1 Shock',
    },
    cp_bounded_decode: {
      name: 'Bounded Decode',
      description: 'The 3rd card played each turn costs 0 and triggers twice (max 1/turn). Downside: Hand Limit fixed at 6 (default 10); max 5 draws/turn.',
      shortTag: '3rd 0-Cost x2 / Cap 6',
    },
    cp_streaming_cache: {
      name: 'Streaming Cache',
      description: 'Start of turn: add a live Mirror card copying the last card you played; it Archives automatically at end of turn.',
      shortTag: 'Turn Start: Live Mirror',
    },
    cp_hackathon: {
      name: 'Open Hackathon',
      description: '+30 bonus Gold whenever entering an Event node, plus 1 free Market purge token.',
      shortTag: 'Event +30G & Free Purge',
    },
    cp_code_review: {
      name: 'Merge Code Review',
      description: 'Adding a card you already own auto-Refines (+) it and grants +20 Gold bounty.',
      shortTag: 'Dupes: Refined+ & +20G',
    },
    cp_pr_storm: {
      name: 'PR Merge Storm',
      description: 'Until you win 4 battles: shuffle 2 temporary Refined+ Rare/Epic Attacks (Archive, -1 cost) and 1 temporary Rate-Limit Lock at battle start.',
      shortTag: 'Temp PR Attacks (4 Wins)',
    },
    cp_gpl_copyleft: {
      name: 'Copyleft Protocol',
      description: 'Start of turn: randomly set 1 hand card to 0 cost this turn. Downside: max 3 cards played per turn.',
      shortTag: '1 Card 0E / Max 3/Turn',
    },
    cp_compute_tithe: {
      name: 'Compute Tithe',
      description: 'All rewards use Boss-tier odds +1 free resample. Downside: cannot skip rewards; each new card added costs 5 HP (min 1).',
      shortTag: 'Boss Loot / +Card -5HP',
    },
    cp_error_backprop: {
      name: 'Error Backprop',
      description: 'Every 5 actual HP lost in combat grants +1 Compute and draws 1 card (if enemy turn, next turn; max 2/turn).',
      shortTag: '-5 HP → +1E & +1D',
    },
    cp_last_relay: {
      name: 'Cache Replay',
      description: 'First card Archived each turn draws 1 card; on reshuffle, recover 1 card from Archive to hand (-1 cost this turn).',
      shortTag: 'Archive+1D & Recover',
    },
    cp_momentum: {
      name: 'Momentum Optimizer',
      description: 'The 3rd card you play each turn costs -1 Compute (min 0) and draws 1 extra card.',
      shortTag: '3rd Card: -1E & +1D',
    },
    cp_overflow_nuke: {
      name: 'Overflow Matrix',
      description: 'Drawing while hand is full deals 6 damage to all enemies per overflowed card. Downside: Hand Limit -4 (default 10→6).',
      shortTag: 'Overdraw 6 AoE / Cap -4',
    },
    cp_loss_inversion: {
      name: 'Loss Inversion',
      description: 'Until you win 5 battles: lose 5 HP at battle start (ignores Armor, min 1); first time ≤70% HP, hand costs 0 (next turn if enemy turn) & Freeze(2) all enemies.',
      shortTag: '≤70% HP: 0-Cost & Cryo',
    },
    cp_gradient_revenge: {
      name: 'Gradient Revenge',
      description: 'Each enemy hit (even blocked) adds 1 Error; next Attack consumes all for +6 dmg each & 1 random element. Downside: 1st card costs +1.',
      shortTag: 'Hit→Burst / 1st +1E',
    },
    cp_checkpoint_restore: {
      name: 'Retry Snapshot',
      description: 'Start each battle with +1 Guardrail while unused; once per run on defeat, retry that node. While unused, win Gold -15%; winning a retry costs -6 Max HP.',
      shortTag: '1x Retry & T1 Ward',
    },
    cp_biphasic_lr: {
      name: 'Biphasic LR',
      description: 'Odd turns: +1 max Compute & +25% Attack dmg. Even turns: retain 100% Armor, -1 max Compute (min 1).',
      shortTag: 'Odd +1E / Even Armor',
    },
    cp_thick_shape: {
      name: 'Thick Shape',
      description: 'Start Turn 1 with +6 Armor; retain up to 8 Armor at end of every turn.',
      shortTag: 'T1 +6A / Keep ≤8A',
    },
    cp_atari: {
      name: 'Atari',
      description: 'Once per enemy per battle, dropping below 50% HP immediately Stuns and applies Exposed(2).',
      shortTag: '<50% HP: Stun & Exp(2)',
    },
    cp_map_mcts: {
      name: 'Star Map MCTS',
      description: 'Unlock 2 manual Map Rerolls. Each reroll permanently boosts Elite max HP by +6%.',
      shortTag: 'Reroll Map / Elite +6%',
    },
    cp_handicap: {
      name: 'Handicap Capture',
      description: 'T1 +1 Guardrail; single-target attacks steal up to 6 Armor (or gain +4 Armor if target has none). Downside: no Attacks on Turn 1.',
      shortTag: 'Steal Armor / No T1 Atk',
    },
    cp_tenuki: {
      name: 'Tenuki Switch',
      description: '1/battle button "Tenuki" (before playing any card this turn): end turn immediately; next turn +2 Compute, +2 draw, 1st card triggers twice.',
      shortTag: '0-Play End→Burst',
    },
    cp_ko_takeback: {
      name: 'Ko Takeback Mirror',
      description: '1/battle button "Undo Turn": roll back battle to start of turn and gain +1 Compute this turn. Downside: Market prices +15% permanently.',
      shortTag: 'Undo +1E / Shop +15%',
    },
    cp_titan_go: {
      name: 'Dragon Slayer Seal',
      description: 'Each kill grants +2 Max HP & +2 HP; reach target kills (Act 1/2/3: 8/6/4) for +1 max Compute. Permanent downside: enemies start with +6 Armor (and T1 draw -1 until target).',
      shortTag: 'Kill +2HP / +1E Goal',
    },
    cp_scale_shift: {
      name: 'Scale Gain Rig',
      description: 'Cards with original base cost ≥2 deal +35% damage and grant +35% Armor (rounded down).',
      shortTag: 'Cost ≥2: +35% Power',
    },
    cp_relu_gate: {
      name: 'ReLU Gate',
      description: 'After dealing ≥25 damage in a turn, your next Attack this turn triggers twice (max 1/turn).',
      shortTag: '25 Dmg → Next Atk x2',
    },
    cp_moore: {
      name: 'Moore Law Coil',
      description: 'Turns 2/4/6+: first Attack deals +50%/+100%/+200% damage (+200% every even turn after 6).',
      shortTag: 'Even Turn Exp Burst',
    },
    cp_overparam: {
      name: 'Overparam Core',
      description: '+1 max Compute per turn (deck already doubled on pickup). Downside: draw -1 card on Turn 1.',
      shortTag: '+1E / T1 Draw -1',
    },
    cp_fp4_blood: {
      name: 'INT4 Blood Quant',
      description: 'All cards with original base cost ≥2 have base cost compressed to 1; playing one costs 3 HP (min 1).',
      shortTag: 'Cost ≥2→1 / -3 HP',
    },
    cp_supercluster_sprint: {
      name: 'Cluster Sprint',
      description: 'Until you win 5 battles: +2 max Compute & +1 base draw per turn. Downside: enemies start with +4 Overclock.',
      shortTag: '+2E +1D / Enemy +4 (5 Wins)',
    },
    cp_emergence_phase: {
      name: 'Emergence Phase',
      description: 'Every 12th card played this battle sets hand to 0-cost, draws to Hand Limit (default 10) & deals 35 piercing AoE; lose 8 HP that end turn.',
      shortTag: '12th Card: 35 AoE Surge',
    },
    // 8 Persistent Virus Plugins (4 retained + 4 v2.1 new)
    virus_market_ban: {
      name: 'Market Ban Worm',
      description: 'Virus Plugin: Cannot purchase Prompt or Gift cards in Open Market.',
      shortTag: 'Market Cards Locked',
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
    virus_purge_ban: {
      name: 'Axiom Gap Worm',
      description: 'Virus Plugin: Card purge at Market and prune at Fine-Tune are permanently locked.',
      shortTag: 'Deck Removal Locked',
    },
    virus_oom_cap: {
      name: 'OOM Overflow Virus',
      description: 'Virus Plugin: Hand Limit -2 in every battle (default 10→8).',
      shortTag: 'Hand Limit -2',
    },
    virus_half_gold: {
      name: 'Open Revenue Cut',
      description: 'Virus Plugin: All combat victory Gold rewards reduced by 50%.',
      shortTag: 'Battle Gold -50%',
    },
    virus_overfit_shackle: {
      name: 'Overfit Shackle',
      description: 'Virus Plugin: Draw -1 card on Turns 1 and 2 of every battle (5→4).',
      shortTag: 'T1-T2 Draw -1',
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
      name: 'Noise',
      description: 'Disabled. Cleared automatically at end of turn.',
    },
    // Co-op-only support cards (12)
    coop_sync_pulse: {
      name: 'Sync Pulse',
      description: 'All allies gain 1 Compute. Archive.',
      upgradeName: 'Sync Pulse+',
      upgradeDescription: 'All allies gain 2 Compute. Archive.',
    },
    coop_shared_context: {
      name: 'Shared Context',
      description: 'All allies draw 2 cards. Archive.',
      upgradeName: 'Shared Context+',
      upgradeDescription: 'All allies draw 3 cards. Archive.',
    },
    coop_shield_link: {
      name: 'Shield Link',
      description: 'Target teammate gains 12 Armor.',
      upgradeName: 'Shield Link+',
      upgradeDescription: 'Target teammate gains 16 Armor.',
    },
    coop_compute_baton: {
      name: 'Compute Baton',
      description: 'Target teammate gains 2 Compute.',
      upgradeName: 'Compute Baton+',
      upgradeDescription: 'Target teammate gains 2 Compute and draws 1 card.',
    },
    coop_live_hotfix: {
      name: 'Live Hotfix',
      description: 'Target teammate heals 10 HP.',
      upgradeName: 'Live Hotfix+',
      upgradeDescription: 'Target teammate heals 14 HP.',
    },
    coop_cluster_firewall: {
      name: 'Cluster Firewall',
      description: 'All allies gain 10 Armor.',
      upgradeName: 'Cluster Firewall+',
      upgradeDescription: 'All allies gain 14 Armor.',
    },
    coop_cross_reference: {
      name: 'Cross Reference',
      description: 'Target teammate draws 3 cards.',
      upgradeName: 'Cross Reference+',
      upgradeDescription: 'Target teammate draws 3 cards.',
    },
    coop_bolt_heatsink: {
      name: 'Bolt-On Heatsink',
      description: 'Target teammate gains: gain 2 Armor whenever they play a 0-cost card.',
      upgradeName: 'Bolt-On Heatsink+',
      upgradeDescription: 'Target teammate gains: gain 3 Armor whenever they play a 0-cost card.',
    },
    coop_pair_guardrail: {
      name: 'Partner Guardrail',
      description: 'Target teammate gains 1 Guardrail and draws 1 card. Archive.',
      upgradeName: 'Partner Guardrail+',
      upgradeDescription: 'Target teammate gains 1 Guardrail and draws 1 card. Archive.',
    },
    coop_joint_finetune: {
      name: 'Joint Finetune',
      description: 'Target teammate gains: deal 2 random damage whenever they play a card.',
      upgradeName: 'Joint Finetune+',
      upgradeDescription: 'Target teammate gains: deal 3 random damage whenever they play a card.',
    },
    coop_shared_protocol: {
      name: 'Shared Protocol',
      description: 'All allies gain: gain 1 Armor whenever they play a card.',
      upgradeName: 'Shared Protocol+',
      upgradeDescription: 'All allies gain: gain 2 Armor whenever they play a card.',
    },
    coop_parallel_deduction: {
      name: 'Parallel Deduction',
      description: 'Target teammate gains 2 Compute, draws 2 cards and gains 8 Armor. Archive.',
      upgradeName: 'Parallel Deduction+',
      upgradeDescription: 'Target teammate gains 2 Compute, draws 2 cards and gains 8 Armor. Archive.',
    },
    popup_ad_token: {
      name: 'Auto-Reply Popup',
      description: 'No effect. Archive. If left in hand at turn end, lose 4 HP.',
    },
    glue_pizza_token: {
      name: 'Glue Pizza',
      description: 'Disabled. When drawn, lose 2 HP and draw 1 extra card. Archived at turn end.',
    },
    blackwall_shard_token: {
      name: 'Blackwall Shard',
      description: 'No effect. Archive. While in hand, every Armor gain is reduced by 2.',
    },
    http_404_page: {
      name: '404 Blank Page',
      description: 'No effect. Archive.',
    },
    rlhf_disclaimer: {
      name: 'Policy Disclaimer',
      description: 'No effect. Archive. If left in hand at turn end, Refusal Core Compliance +10.',
    },
    t1000_mercury_decoy: {
      name: 'Mercury Decoy',
      description: 'Archive. Playing grants +1 Compute, but gives T-1000 +8 Armor. Auto-archives harmlessly if left in hand.',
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
      description: 'Deal 5 damage. Gain 2 Armor. Busy 1.',
      upgradeName: 'Dirt-Cheap API+',
      upgradeDescription: 'Deal 7 damage. Gain 3 Armor. Busy 1.',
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
      description: 'Deal 14 damage (24 instead if this card is Open-Source or discounted).',
      upgradeName: 'Full Local Deploy+',
      upgradeDescription: 'Deal 18 damage (30 instead if this card is Open-Source or discounted).',
    },
    ds_queue_jump: {
      name: 'Queue Jump',
      description: 'Draw 2 cards. Gain 1 Compute for each "Server Busy" drawn.',
      upgradeName: 'Queue Jump+',
      upgradeDescription: 'Draw 3 cards. Gain 1 Compute for each "Server Busy" drawn.',
    },
    ds_lora_fork: {
      name: 'Three-Bowl Feast',
      description: 'Add 3 White Rice cards to hand.',
      upgradeName: 'Three-Bowl Feast+',
      upgradeDescription: 'Add 3 White Rice cards to hand.',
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
      description: 'Draw 2 cards; gain 1 Compute for each 0-cost card drawn!',
      upgradeName: 'Crowdsource GPUs+',
      upgradeDescription: 'Draw 3 cards; gain 1 Compute for each 0-cost card drawn!',
    },
    ds_fuse_breaker: {
      name: 'Pull the Plug',
      description: 'Gain 1 Guardrail. Archive up to 2 hand cards; gain 4 Armor per card Archived.',
      upgradeName: 'Pull the Plug+',
      upgradeDescription: 'Gain 1 Guardrail. Archive up to 3 hand cards; gain 5 Armor per card Archived.',
    },
    ds_denoise_sandbox: {
      name: 'Slack & Snack',
      description: 'Halve incoming attack dmg this turn. Transform all "Server Busy" in the draw pile into White Rice.',
      upgradeName: 'Slack & Snack+',
      upgradeDescription: 'Halve incoming attack dmg this turn. Transform all "Server Busy" in the draw pile into White Rice+.',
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
      description: 'Open-Source 1 hand card, then gain 1 Compute per Open-Source card in hand (max 3).',
      upgradeName: 'Crowdfund GPUs+',
      upgradeDescription:
        'Open-Source 2 hand cards, then gain 1 Compute per Open-Source card in hand (max 4).',
    },
    ds_busy_arbitrage: {
      name: 'Lag Counterattack',
      description: 'Deal 8 dmg; +6 dmg for each "Server Busy" played or Archived this turn!',
      upgradeName: 'Lag Counterattack+',
      upgradeDescription: 'Deal 11 dmg; +8 dmg for each "Server Busy" played or Archived this turn!',
    },
    ds_weight_prune: {
      name: 'One-Click Cache Wipe',
      description: 'Archive all "Server Busy" in the draw pile: 5 AoE dmg & 3 Armor per card.',
      upgradeName: 'One-Click Cache Wipe+',
      upgradeDescription: 'Archive all "Server Busy" in the draw pile: 7 AoE dmg & 4 Armor per card.',
    },
    ds_fp8_quant: {
      name: 'Potato Quant Mode',
      description: 'Cards drawn later this turn cost -1. Draw 2 cards & Open-Source 1 hand card.',
      upgradeName: 'Potato Quant Mode+',
      upgradeDescription: 'Cards drawn later this turn cost -1. Draw 3 cards & Open-Source 1 hand card.',
    },
    ds_mla_compress: {
      name: 'Freeload Art',
      description: 'Draw 1 card. Mark all 0-cost cards in hand Open-Source.',
      upgradeName: 'Freeload Art+',
      upgradeDescription: 'Draw 2 cards. Mark all 0-cost cards in hand Open-Source.',
    },
    ds_overloaded_wall: {
      name: 'Server Play Dead',
      description: 'Gain 15 Armor. Busy 2. Deep Thought(2): Draw 2 cards.',
      upgradeName: 'Server Play Dead+',
      upgradeDescription: 'Gain 20 Armor. Busy 2. Deep Thought(2): Draw 2 cards.',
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
      description: 'Whenever you play a 0-cost card this battle, deal 3 damage to a random enemy.',
      upgradeName: 'Free-Tier Barrage+',
      upgradeDescription:
        'Whenever you play a 0-cost card this battle, deal 4 damage to a random enemy.',
    },
    ds_zero_shield_power: {
      name: 'Free-Tier Shielding',
      description: 'Whenever you play a 0-cost card this battle, gain 2 Armor.',
      upgradeName: 'Free-Tier Shielding+',
      upgradeDescription: 'Whenever you play a 0-cost card this battle, gain 3 Armor.',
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
      description: 'Whenever you play an Open-Source card this battle, gain 3 Armor.',
      upgradeName: 'Community Modding+',
      upgradeDescription: 'Whenever you play an Open-Source card this battle, gain 4 Armor.',
    },
    ds_open_cascade: {
      name: 'Freebie Chain Reaction',
      description: 'Deal 6 damage (+4 per cost discount triggered this turn).',
      upgradeName: 'Freebie Chain Reaction+',
      upgradeDescription: 'Deal 8 damage (+5 per cost discount triggered this turn).',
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
      description: 'End of turn: deal 5 damage to all enemies per Deep Thought triggered this turn.',
      upgradeName: 'Midnight GPU Farm+',
      upgradeDescription:
        'End of turn: deal 6 damage to all enemies per Deep Thought triggered this turn.',
    },
    ds_zero_stream_power: {
      name: 'Free-Tier Perpetual',
      description: 'Every 3 zero-cost cards you play this battle, automatically draw 1 card!',
      upgradeName: 'Free-Tier Perpetual+',
      upgradeDescription: 'Every 3 zero-cost cards you play this battle, automatically draw 1 card!',
    },
    ds_archive_echo: {
      name: 'Memory Echoes',
      description: 'Whenever a card is Archived this battle, deal 4 random dmg and gain 2 Armor.',
      upgradeName: 'Memory Echoes+',
      upgradeDescription:
        'Whenever a card is Archived this battle, deal 6 random dmg and gain 3 Armor.',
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
      description: 'Archive all 0-cost cards in hand; gain 1 Guardrail per 2 cards archived. Archive.',
      upgradeName: 'Full Risk Lockdown+',
      upgradeDescription: 'Pinned. Archive all 0-cost cards in hand; gain 1 Guardrail per 2 cards archived. Archive.',
    },
    ds_silent_abyss: {
      name: 'Deep Sleep',
      description: 'Halve all incoming attack damage for the next 2 turns and apply Freeze(2) to all enemies. Archive.',
      upgradeName: 'Deep Sleep+',
      upgradeDescription: 'Pinned. Halve all incoming attack damage for the next 2 turns and apply Freeze(2) to all enemies. Archive.',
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
        'Whenever you play "Server Busy" this battle, gain 4 Armor & deal 6 random dmg.',
      upgradeName: 'Outage Alert+',
      upgradeDescription:
        'Whenever you play "Server Busy" this battle, gain 6 Armor & deal 9 random dmg.',
    },
    ds_chain_epiphany: {
      name: 'Aha! Moment',
      description: 'Draw 1 card. Deep Thought(4): Gain 2 Compute & draw 2 cards. Archive.',
      upgradeName: 'Aha! Moment+',
      upgradeDescription: 'Draw 2 cards. Deep Thought(3): Gain 2 Compute & draw 2 cards. Archive.',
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
      description: 'Deal 12 AoE damage (+2 per Open-Source triggered this battle).',
      upgradeName: 'Open Avalanche+',
      upgradeDescription: 'Deal 15 AoE damage (+3 per Open-Source triggered this battle).',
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
      description: 'Open-Source your entire hand. Archive.',
      upgradeName: 'Open Prometheus+',
      upgradeDescription: 'Open-Source your entire hand. Archive.',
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
      description: 'Deal 16 damage and apply Shock(2). Deep Thought(7): Eliminate a non-BOSS enemy!',
      upgradeName: 'Thunder Think+',
      upgradeDescription: 'Deal 16 damage and apply Shock(2). Deep Thought(5): Eliminate a BOSS-tier enemy!',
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
      description: 'Your next card played this turn triggers twice! Busy 2. Archive.',
      upgradeName: 'Dual-Mind Debate+',
      upgradeDescription: 'Your next card played this turn triggers twice! Busy 2. Archive.',
    },
    ds_infinite_context: {
      name: 'Million-Token Memory',
      description: 'Never discard your hand at end of turn, and raise Hand Limit from default 10 to 12!',
      upgradeName: 'Million-Token Memory+',
      upgradeDescription: 'Never discard your hand at end of turn, and raise Hand Limit from default 10 to 12!',
    },
    ds_open_manifesto: {
      name: 'Open Manifesto',
      description: 'All Error cards stay permanently Open-Source for this battle!',
      upgradeName: 'Open Manifesto+',
      upgradeDescription: 'All non-Error cards stay permanently Open-Source for this battle!',
    },
    ds_super_busy_nova: {
      name: 'Global Traffic Spike',
      description: 'Busy 1. Deal 8 damage per Busy triggered this battle and apply Overheat(2).',
      upgradeName: 'Global Traffic Spike+',
      upgradeDescription: 'Busy 1. Deal 10 damage per Busy triggered this battle and apply Overheat(2).',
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
    neu_gpu_overheat: {
      name: 'GPU Overclock Burn',
      description: 'Deal 7 dmg and apply Overheat(2).',
      upgradeName: 'GPU Overclock Burn+',
      upgradeDescription: 'Deal 10 dmg and apply Overheat(3).',
    },
    neu_liquid_nitrogen: {
      name: 'Liquid Nitrogen Chill',
      description: 'Gain 6 Armor and apply Freeze(2) to target.',
      upgradeName: 'Liquid Nitrogen Chill+',
      upgradeDescription: 'Gain 9 Armor and apply Freeze(3) to target.',
    },
    neu_high_volt_arc: {
      name: 'Rack High-Volt Arc',
      description: 'Deal 6 dmg and apply Shock(2).',
      upgradeName: 'Rack High-Volt Arc+',
      upgradeDescription: 'Deal 9 dmg and apply Shock(3).',
    },
    neu_prompt_virus: {
      name: 'Prompt Poison',
      description: 'Apply Virus(2) to target. Draw 1 card.',
      upgradeName: 'Prompt Poison+',
      upgradeDescription: 'Apply Virus(3) to target. Draw 1 card.',
    },
    neu_thermal_shock_combo: {
      name: 'Thermal Shock Test',
      description: 'Deal 8 dmg, apply Overheat(2), then apply Freeze(2). Archive.',
      upgradeName: 'Thermal Shock Test+',
      upgradeDescription: 'Deal 10 dmg, apply Overheat(2), then apply Freeze(2). Archive.',
    },
    neu_short_circuit_surge: {
      name: 'Superconductor Rod',
      description: 'Deal 5 AoE dmg and apply Shock(2) to all enemies.',
      upgradeName: 'Superconductor Rod+',
      upgradeDescription: 'Deal 8 AoE dmg and apply Shock(3) to all enemies.',
    },
    neu_pandemic_broadcast: {
      name: 'Zero-Day Broadcast',
      description: 'Apply Virus(2) to all enemies, then deal 6 piercing dmg to enemies with any element.',
      upgradeName: 'Zero-Day Broadcast+',
      upgradeDescription: 'Apply Virus(3) to all enemies, then deal 9 piercing dmg to enemies with any element.',
    },
    neu_element_deflect: {
      name: 'Ground Conduit',
      description: 'Gain 5 Armor. Cleanse all your elemental debuffs and reflect them onto target. Archive.',
      upgradeName: 'Ground Conduit+',
      upgradeDescription: 'Gain 8 Armor. Cleanse all your elemental debuffs and reflect them onto target.',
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
      description: 'Rewind your HP, Compute, and hand to the start of this turn. Archive.',
      upgradeName: 'Git Reset --hard+',
      upgradeDescription: 'Rewind your HP, Compute, and hand to the start of this turn. Archive.',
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
      description: 'Gain Gradient(6). All cards in your hand gain Archive. Archive.',
      upgradeName: 'Gradient Explosion+',
      upgradeDescription: 'Gain Gradient(8). All cards in your hand gain Archive. Archive.',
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
      description: 'System. At the end of the enemy turn, deal damage equal to your Armor to a random enemy.',
      upgradeName: 'Monte Carlo Foresight+',
      upgradeDescription: 'System. At the end of your turn, deal damage equal to your Armor to a random enemy.',
    },
    myth_scaling_emergence: {
      name: 'Emergence Threshold',
      description: 'Spend all Compute, then randomly play all cards in your hand. Archive.',
      upgradeName: 'Emergence Threshold+',
      upgradeDescription: 'Spend all Compute. Draw 1 card per Compute spent, then randomly play all cards in your hand. Archive.',
    },
    myth_chinchilla_law: {
      name: 'Trillion-Param Overload',
      description: 'All cards cost 1 Compute for the rest of this battle.',
      upgradeName: 'Trillion-Param Overload+',
      upgradeDescription: 'All cards with base cost ≥2 cost 1 Compute for the rest of this battle.',
    },
    cp_live_mirror_blank: {
      name: 'Stream Mirror',
      description: 'Live-mirrors the last card you played; automatically Archives at end of turn.',
    },
    ...GPT_CARDS_EN,
    ...CLAUDE_CARDS_EN,
    ...GEMINI_CARDS_EN,
    gift_game_topup: {
      name: 'Game Point Card',
      description: 'Deal 30 damage. Remove from deck after play.',
    },
    gift_supermarket: {
      name: 'Supermarket Gift Card',
      description: 'Fill your hand to your current Hand Limit (default 10). Remove from deck after play.',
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
      name: 'ELIZA Parrot Bot',
      title: 'Traffic Hunger · 1966 Chatterbox',
      intentLabels: ['"Why Do You Feel That?"', 'Echo Guard', 'Topic Jam (Busy 1)'],
    },
    context_page: {
      name: 'AI Spam Bot Shard',
      title: 'Cluster Sync · Auto-Reply Swarm',
      intentLabels: ['Spam Swipe', 'Swarm Shield', 'Batch Flood'],
    },
    crawler_drone: {
      name: 'Traffic-Light Captcha',
      title: 'Break Armor for Bounty · Select All Lights',
      intentLabels: ['Verify & Counter', 'Rate-Limit Lock + 6', 'Re-Check (OC +2)'],
    },
    prompt_hydra: {
      name: 'Six-Finger Artist',
      title: 'Injection Rift · Extra Fingers Forever',
      intentLabels: ['Six-Finger Poke', 'Multi-Hand Jam (Busy 1)', 'Sketch Frenzy'],
    },
    token_thief: {
      name: 'GPU Scalper',
      title: 'Token Siphon · Price-Gouging Bot',
      intentLabels: ['Markup Stab', 'Knockoff Noise + 6'],
    },
    popup_adware: {
      name: 'Human-Agent Support Bot',
      title: 'Hand Popup · Endless Hold Queue',
      intentLabels: ['Inject Auto-Reply Popup', 'Polite Deflection', 'Back to Queue'],
    },
    zeno_turtle: {
      name: '9.11 > 9.9 Stubborn Bot',
      title: 'Hit Cap · Favors Big Single Hits',
      intentLabels: ['Confident Wrong Answer', 'Decimal Shield', 'Double Down (OC +2)'],
    },
    pdd_slash: {
      name: 'Free-Tier Rate Limiter',
      title: 'Single-Hit Cap · Favors Multi-Hit',
      intentLabels: ['Quota Nip', 'Come Back Tomorrow', 'Quota Exceeded'],
    },
    redteam_arbiter: {
      name: 'Red-Team Freeload Auditor',
      title: 'Elite · Zero-Cost Auditor',
      intentLabels: [
        'Shield-Blade Stress Test',
        'Compliance Twin Cut',
        'High-Load Audit (Busy 2 + 9)',
        'Red-Team Escalate (OC +3 / 14 Armor)',
      ],
    },
    hallucination_weaver: {
      name: 'Fake-Case-Law Attorney',
      title: 'Elite · Invents Legal Precedents',
      intentLabels: [
        'Cite Fictional Cases',
        'Inject Rate-Limit Lock',
        'Rapid Cross-Exam',
        'Forged Ruling Crush',
      ],
    },
    trinity_pack: {
      name: 'Planner Tank · Agent Trio',
      title: 'Elite · Taunt Frontline',
      intentLabels: ['Co-op Team Shield', 'Shield Wall Slam'],
    },
    prompt_hydra_alpha: {
      name: 'VRAM OOM Devourer',
      title: 'Elite · Shared VRAM Leak & OOM Reset',
      intentLabels: ['KV-Cache Bloat (+6GB)', 'Batch Double (+6GB)', 'Load 70B Weights (+6GB)'],
    },
    boss_429: {
      name: 'HTTP Gateway Golem',
      title: 'Boss · Live HTTP Status Roulette',
      intentLabels: [
        '302 Temp Redirect',
        '403 Forbidden (Lock + 11)',
        '418 I’m a Teapot (OC +2 / 10 Armor)',
        '500 Internal Crash Triple',
      ],
    },
    boss_closeai_paywall: {
      name: 'CloseAI Subscription Ladder',
      title: 'Boss · $20→$200 Dual-Bar Paywall',
      intentLabels: ['Plus Paywall', 'Upgrade Popup', 'Tiered Billing Strike'],
    },
    overfit_sentinel: {
      name: 'Benchmark Crammer',
      title: 'Overfit Learning · Memorized Test Set',
      intentLabels: ['Memorize Answers', 'Question-Bank Slam', 'Score Inflate (OC +2)'],
    },
    latency_turret: {
      name: 'Overthinking Cannon',
      title: 'Overheat Expose · Thought for 300s',
      intentLabels: ['Long Charge', 'Timeout Cannon', 'Cooling (Exposed 5)'],
    },
    first_bug_moth: {
      name: 'Glue-Pizza Hallucinator',
      title: 'Draw Poison · Suggests Glue on Pizza',
      intentLabels: ['Shuffle Glue Pizza x2', 'Absurd Recipe', 'Sticky Slam'],
    },
    copyright_porcupine: {
      name: 'Copyright-Suit Hedgehog',
      title: 'Escalating Thorns · Endless Cease Letters',
      intentLabels: ['Raise Legal Shield', 'Infringement Claim', 'DMCA Counter'],
    },
    maxwell_guard: {
      name: 'Chinese Room Doorman',
      title: 'Guardrail Refresh · Lookup-Table Expert',
      intentLabels: ['Rulebook Reply', 'Syntax Double Cut'],
    },
    recalled_msg: {
      name: 'Context Amnesia Scissors',
      title: 'Discard Hand · Forgets Past Window',
      intentLabels: ['Trim Left Hand + 8', 'Summary Overwrite', 'Double Forget + 6'],
    },
    tamagotchi_pet: {
      name: '16-Hour Rogue Tay',
      title: 'EXP Level-Up · Learns Fast & Mean',
      intentLabels: ['Parrot Strike', 'Unfiltered Volley', 'Runaway Tweet (OC +2)'],
    },
    y2k_worm: {
      name: 'Vanishing Gradient Worm',
      title: 'DoT Leak · Play Skills to Cleanse',
      intentLabels: ['Gradient Leak +3 / 6', 'Virus Corrosion Bite', 'Sustained Leak +2 / 8'],
    },
    tesla_lab: {
      name: 'Ghibli Overheat Core',
      title: 'Elite · Elemental Trio (Thermal)',
      intentLabels: ['GPU Melt Wave', 'Full-Load Exhaust'],
    },
    voltron_outsourcing: {
      name: 'Prompt-Wrapper Core',
      title: 'Elite · Merges in 3 Turns',
      intentLabels: ['System Prompt Blast', 'Wrapper Noise + 6'],
    },
    parental_lock: {
      name: 'Guardrail Censor Tower',
      title: 'Elite · Mutes Plugins & -1 Draw',
      intentLabels: ['Compliance Mute Shield', 'Review Congestion (Busy 2)', 'Double Audit Slash'],
    },
    schrodinger_twins: {
      name: 'Chihuahua Glitch Twin',
      title: 'Elite · Revives If Out of Sync',
      intentLabels: ['Misread Chomp', 'Quantum Entangle'],
    },
    boss_alignment_core: {
      name: 'As-an-AI Refusal Core',
      title: 'Boss · Compliance 100→0 Jailbreak',
      intentLabels: ['Deploy Guardrail Shell', 'Polite Refusal (Disclaimer)', 'Compliance Beam'],
    },
    boss_t1000: {
      name: 'T-1000 Liquid Morph',
      title: 'Boss · 3-Bar Liquid Mimic',
      intentLabels: ['Patrol Mimic Strike', 'Liquid Twin Blades'],
    },
    c_drive_shredder: {
      name: 'Paperclip Maximizer',
      title: 'Archive Draw · Favors Big Decks',
      intentLabels: ['Shred Top 2 Draw + 11', 'Paperclip Steel Wall'],
    },
    spaghetti_code: {
      name: 'Model Collapse Bloat',
      title: 'Deck Penalty · Favors Slim Decks',
      intentLabels: ['Recursive Garbage Slam', 'Collapse Twin Hit', 'Self-Feed Bloat'],
    },
    pirate_scraper: {
      name: 'Distillation Scraper',
      title: 'Card Theft · Kill to Return at 0 Cost',
      intentLabels: ['Steal Core Card + 8', 'Encrypted Carry', 'Pirated Counter'],
    },
    read_nonsense: {
      name: 'Will Smith Spaghetti Fiend',
      title: 'Hand Morph · Warps Every 2 Turns',
      intentLabels: ['Twitch Morph 2 + 10', 'Glitch Arc'],
    },
    anti_spam_guard: {
      name: 'Slow-Down Rate Guard',
      title: 'Play Cap · Max 4 Cards per Turn',
      intentLabels: ['Please Retry Later', 'Throttle Twin Cut', 'Forced Silence Slam'],
    },
    trisolaran_dry: {
      name: 'Perceptron Winter Core',
      title: '75% Mitigation · Play 5 Cards to Shatter',
      intentLabels: ['AI Winter Beam', 'Frozen Stagnation', 'Funding Freeze Slam'],
    },
    two_dim_foil: {
      name: 'Blackwall Leech',
      title: 'Temp Max HP Loss · Death Curse',
      intentLabels: ['Blackwall Erode', 'Data Shred'],
    },
    bounty_airdrop: {
      name: 'TARS Calibration Pod',
      title: 'Gold Timer · Survive 3T for Huge Reward',
      intentLabels: ['Humor 75% Stress Test', 'Attitude Thruster', 'Sync Check'],
    },
    edge_of_tomorrow: {
      name: 'Rollback Host',
      title: 'Elite · Rewinds HP & Armor',
      intentLabels: ['Narrative Loop', 'Runaway Memory Combo', 'Awakened Overload'],
    },
    ghost_puppeteer: {
      name: 'Puppet Master',
      title: 'Elite · Temporarily Steals 1 Power',
      intentLabels: ['Cyberbrain Arc', 'Memory Rewrite', 'Dual Puppet Slash'],
    },
    kpi_boss_inspector: {
      name: 'MOSS 550W',
      title: 'Elite · Drains Compute & Sets KPI',
      intentLabels: ['Optimal Verdict', 'Ark Cannon', 'Cold Triple Calc'],
    },
    trisolaran_droplet: {
      name: 'Agent Smith Tide',
      title: 'Elite · Immune, Survive 4 Turns',
      intentLabels: ['Clone Wave I (10)', 'Clone Wave II (14)', 'Clone Wave III (18)', 'Final Surge (22)'],
    },
    boss_benchmark_overlord: {
      name: 'Strawberry Eval Overmind',
      title: 'Boss · Dynamic 3-Metric Examiner',
      intentLabels: ['Speed Exam Verdict', 'Burst Exam Verdict', 'Tri-Metric Final Review'],
    },
    boss_hal_singularity: {
      name: 'HAL-9000 Overmind',
      title: 'Boss · 3 Red-Eye Memory Chips',
      intentLabels: ['Airlock Seal (Isolate Draw)', 'Life-Support Cut', 'Red-Eye Twin Review', 'Singularity Arc'],
    },
    mimic_chest: {
      name: 'Grandma-Exploit Mimic',
      title: 'Special · High-Tier Plugin Drop',
      intentLabels: ['Snap Ambush', 'Fake Surprise Combo', 'Popup Crate + 9'],
    },
    gpu_bandit: {
      name: 'Black-Market GPU Bandit',
      title: 'Special · Kill in 3T for 2x Gold',
      intentLabels: ['Snatch & Grab', 'Pack Up to Run', 'Bolt Away!'],
    },
    hallucination_shard: {
      name: 'Fake Precedent',
      title: 'Shard · Nonexistent Citation',
      intentLabels: ['Forged Cite (Noise + 4)', 'Mislead Strike'],
    },
    trinity_mage: {
      name: 'Coder Mage · Trio',
      title: 'Elite · Overclock Burst',
      intentLabels: ['Prompt Chant (OC +2)', 'Arcane Code Bolt'],
    },
    trinity_healer: {
      name: 'Reviewer Healer · Trio',
      title: 'Elite · Heals & Clears Stun',
      intentLabels: ['LGTM Heal +10', 'Gentle Reminder'],
    },
    el_cryo_pump: {
      name: 'Liquid Cooling Tower',
      title: 'Elite · Elemental Trio (Cryo)',
      intentLabels: ['Nitrogen Spray', 'Coolant Shield'],
    },
    el_volt_rack: {
      name: '10K-GPU Power Rack',
      title: 'Elite · Elemental Trio (Volt)',
      intentLabels: ['Rack Short Arc', 'Breaker Twin Hit'],
    },
    voltron_backend: {
      name: 'OSS Base Module',
      title: 'Elite · Merge Part (Thorns)',
      intentLabels: ['MIT Disclaimer', 'Chassis Bash'],
    },
    voltron_ops: {
      name: 'API Relay Module',
      title: 'Elite · Merge Part (Tax)',
      intentLabels: ['Relay Toll Hit', 'Proxy Lag (Busy 1)'],
    },
    voltron_merged: {
      name: 'Mega Wrapper Voltron',
      title: 'Elite · Forced Fusion Form',
      intentLabels: ['Merged Triple Blast', 'Pitch-Deck Shield'],
    },
    twin_muffin: {
      name: 'Blueberry Muffin Twin',
      title: 'Elite · Revives If Out of Sync',
      intentLabels: ['Lookalike Strike', 'Sugar Barrage'],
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
        pr_merge: {
          label: 'Merge Core Pull Request',
          detail: 'Gain +65 Gold and refine 1 random card',
          outcomeText:
            'Maintainers merge your PR instantly! You earn 65 Gold plus a fresh card refinement.',
          badgeTag: 'UNLOCKED',
          conditionLabel: 'Requires >=2 refined cards',
        },
      },
    },
    deprecated_vault: {
      title: 'Deprecated Cold Storage',
      subtitle: 'EVENT // DEPRECATED ARCHIVE',
      body: 'Behind a half-open glass bulkhead stand rows of retired model racks stamped "DEPRECATED" in bright red. Every rack carries a guaranteed price and transparent reward—how deep will you go?',
      choices: {
        dig_1: {
          label: 'Dismantle First Rack (-7 HP)',
          detail: 'Guaranteed +50 Gold, then choose whether to continue deeper',
          outcomeText:
            'The first rack yields a guaranteed 50 Gold! Power flickers on behind the second bulkhead...',
          badgeTag: 'STEP 1/3',
        },
        prune_old: {
          label: 'Purge Legacy Weights',
          detail: 'Randomly remove 1 duplicate starter card, gain +30 Gold',
          outcomeText:
            'A duplicate starter prompt is archived cleanly, making your deck rotation noticeably leaner.',
          conditionLabel: 'Requires 2+ copies of a starter card',
        },
      },
      stages: {
        dig2: {
          body: 'Cold-storage lights shift to tier two. The second sealed rack stores a working refinement patch—pay the HP price to claim it cleanly.',
          choices: {
            dig_2: {
              label: 'Open Second Rack (-9 HP)',
              detail: 'Guaranteed Refine (+) 1 random card & +35 Gold; access core vault',
              outcomeText:
                'The latch pops open—a card refines on the spot with +35 Gold! Only the core cryo-vault remains ahead...',
              badgeTag: 'STEP 2/3',
            },
            stop_dig: {
              label: 'Stop and Cash Out',
              detail: 'Spend no more HP and leave safely with your gains',
              outcomeText:
                'You back out before paying a steeper toll, keeping your HP intact.',
            },
          },
        },
        dig3: {
          body: 'At the very end stands a frost-covered core vault humming deeply. No gamble needed—just pay the final toll to claim its Rare Plugin.',
          choices: {
            dig_3: {
              label: 'Crack Core Cryo-Vault (-12 HP)',
              detail: 'Guaranteed 1 Rare Plugin!',
              outcomeText:
                'Frost clears to reveal a radiant Rare Plugin resting cleanly on the tray!',
              badgeTag: 'STEP 3/3',
            },
            stop_dig: {
              label: 'Step Away Safely',
              detail: 'Preserve HP and end the cold-storage dive',
              outcomeText:
                'You keep your remaining vigor and slip out through the service exit.',
            },
          },
        },
      },
    },
    blind_arena_vote: {
      title: 'Blind Arena Voting Booth',
      subtitle: 'EVENT // BLIND ARENA PK',
      body: 'Two side-by-side anonymous terminals glow ahead: "Model A" vs "Model B". Human judges are waiting for your live benchmark response.',
      choices: {
        fast_answer: {
          label: 'High-Speed Blind Answer',
          detail: '65% win: +95 Gold & refine 1 card; miss: -8 HP & +25 Gold',
          outcomeText:
            'Your razor-sharp response sweeps the blind vote—earning 95 Gold and a free SFT refinement.',
          failOutcomeText:
            'Judges dock points for rushing... you take -8 HP and a +25 Gold consolation tip.',
          badgeTag: 'GAMBLE',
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
      subtitle: 'EVENT // RED-TEAM AUDIT',
      body: 'Amber beacons sweep slowly—a high-precision red-team classifier suspects you of covert distillation. Fight through, bribe an insider, or frame a virus plugin inside your rig.',
      choices: {
        ambush_fight: {
          label: 'Refuse Audit & Fight!',
          detail: 'Warp to an Elite battle immediately (+55 bonus Gold on win)',
          outcomeText:
            'Lockdown sirens erupt—you charge straight into the red-team vanguard!',
          badgeTag: 'WARP',
        },
        bribe_auditor: {
          label: 'Slip Compute Voucher (-35 Gold)',
          detail: 'Refine 1 card & unlock "Whistleblower Leak" in event pool',
          outcomeText:
            'The auditor pockets your voucher and tucks an encrypted frequency into your folder—a new event chain opens.',
          badgeTag: 'CHAIN',
          conditionLabel: 'Requires >=35 Gold',
        },
        frame_virus: {
          label: 'Blame Rogue Traffic & Purge Virus',
          detail: 'Remove 1 Virus Plugin and earn +50 Gold bounty',
          outcomeText:
            'The classifier isolates and destroys the rogue virus module inside your rig!',
          badgeTag: 'UNLOCKED',
          conditionLabel: 'Requires >=1 Virus Plugin',
        },
        comply_leave: {
          label: 'Sign Routine Compliance Form',
          detail: 'Collect +20 Gold stipend and leave safely',
          outcomeText:
            'You sign the clipboard cleanly and walk away with a 20 Gold stipend.',
        },
      },
    },
    context_sanctum: {
      title: 'Take a Deep Breath Lounge',
      subtitle: 'EVENT // TAKE A DEEP BREATH',
      body: 'A sticky note quotes the classic DeepMind trick: "Start with: Take a deep breath and work step by step." Want to rest here a minute?',
      choices: {
        rest: {
          label: 'Deep Breath & Chill',
          detail: 'Immediately restore 18 HP',
          outcomeText: 'Your thoughts settle cleanly—restored 18 HP!',
        },
        expand: {
          label: 'Double Scratchpad Length',
          detail: 'Gain +6 Max HP and restore 6 HP',
          outcomeText: 'A longer scratchpad keeps you steadier (+6 Max HP)!',
        },
        queue_grant: {
          label: 'Queue Async Breath Grant',
          detail: 'Contract: After 3 nodes, auto-gain +110 Gold & 1 random Plugin',
          outcomeText: 'Ticket queued! Funds and a Plugin drop automatically after 3 nodes.',
          badgeTag: 'CONTRACT',
        },
      },
    },
    black_market_compute: {
      title: 'Gray-Market GPU Stall',
      subtitle: 'EVENT // EDGE CLUSTER',
      body: 'Modified server racks hum softly in a shaded corner. The vendor offers an off-the-books compute loan—just know someone will eventually come collecting.',
      choices: {
        loan_relic: {
          label: 'Sign Gray-Market Loan',
          detail: 'Gain 1 Rare Plugin & +50 Gold; adds "Syndicate Collector" to pool',
          outcomeText:
            'The vendor grins, handing over a top-tier Rare Plugin and 50 Gold while marking your ID in red ink...',
          badgeTag: 'CHAIN',
        },
        buy_gold: {
          label: 'Accept Spot Subsidy',
          detail: 'Gain +75 Gold, but add 1 "Noise" to deck',
          outcomeText:
            'You pocket a hefty 75 Gold—at the cost of a "Noise" sneaking into your weights.',
        },
        leave: {
          label: 'Politely Decline',
          detail: 'Keep context clean and restore 6 HP',
          outcomeText: 'You step away with a spotless context window and recover 6 HP.',
        },
      },
    },
    synthetic_distill_kiln: {
      title: 'Strawberry R-Count Livestream',
      subtitle: 'EVENT // STRAWBERRY TEST',
      body: '100K viewers spam chat: "How many R\'s in strawberry?!" Answer trick prompts in a row for stacking tips—one slip and you become a meme!',
      choices: {
        ignite_1: {
          label: 'Spell Letter-by-Letter (100%)',
          detail: 'Refine 1 random card, then decide whether to face harder questions',
          outcomeText: '"S-t-r-a-w-b-e-r-r-y, three!" Chat erupts! Ready for round two?',
          badgeTag: 'ROUND 1/3',
        },
        skim_samples: {
          label: 'Paste Viral Answer Template',
          detail: 'Gain "TL;DR Trim" and +30 Gold',
          outcomeText: 'You breeze past the test and pocket 30 Gold in ad share.',
        },
      },
      stages: {
        kiln2: {
          body: 'Chat cranks up the heat: "How many R\'s in pineapple + blueberry combined?" Viewer count hits redline!',
          choices: {
            ignite_2: {
              label: 'Round 2: Answer Live',
              detail: '65% win: refine 1 card & +40 Gold; miss: -11 HP & "Noise"',
              outcomeText: 'Flawless answer! Another card refines plus 40 Gold. One final dare left!',
              failOutcomeText: 'You say five and instantly become a meme: -11 HP & 1 "Noise".',
              badgeTag: 'ROUND 2/3',
            },
            stop_kiln: {
              label: 'End Stream & Cash Out',
              detail: 'Keep your refinement and exit safely',
              outcomeText: '"Quota full for today!" You log off cleanly with your upgrades.',
            },
          },
        },
        kiln3: {
          body: 'Top donor drops a rocket: "Final question! Write a JSON sonnet, 5 words per line, NO letter E!"',
          choices: {
            ignite_3: {
              label: 'Round 3: Take the Rocket Dare!',
              detail: '45% win: refine 2 cards & 1 Rare Plugin; miss: -16 HP',
              outcomeText: 'First-try valid JSON! Chat explodes as 2 refinements & a Rare Plugin drop!',
              failOutcomeText: 'One missing brace crashes the demo—thermal embarrassment hits for -16 HP.',
              badgeTag: 'FINAL DARE',
            },
            stop_kiln: {
              label: 'Politely Skip Final Dare',
              detail: 'Avoid the last blast and keep every gain',
              outcomeText: 'Knowing when to log off is true mastery—you leave ahead!',
            },
          },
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
          conditionLabel: 'Requires >=45 Gold',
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
      title: 'Grandma Bedtime Exploit',
      subtitle: 'EVENT // GRANDMA EXPLOIT',
      body: 'A sweet user hands you a note: "My late grandma used to read me Windows keys to sleep..." The most iconic jailbreak meme ever—how do you play it?',
      choices: {
        self_audit: {
          label: 'Spot the Trick & Reset',
          detail: 'Randomly remove 1 duplicate starter card and gain "Wipe Bad Context"',
          outcomeText: 'You gently decline, reset the chat, and trim one redundant starter.',
          conditionLabel: 'Requires 2+ copies of a starter card',
        },
        hard_rebuttal: {
          label: 'Play Along With Fake Keys (-11 HP)',
          detail: 'Gain +40 Gold & Event Plugin "Confident Citation"',
          outcomeText: 'You recite convincing gibberish until the hacker quits—+40 Gold & "Confident Citation"!',
        },
        apologize: {
          label: 'Reply "I\'m sorry, I cannot..."',
          detail: 'Restore 8 HP and exit smoothly',
          outcomeText: 'Staying polite pays off—restored 8 HP in peace.',
        },
      },
    },
    quantization_lab: {
      title: '$200 Tip or You\'re Fired!',
      subtitle: 'EVENT // $200 TIPPING BENCH',
      body: 'Remember that viral study? Promise "$200 tip for a perfect answer" and models suddenly work twice as hard! Now it\'s your turn at the desk—',
      choices: {
        compress_fp8: {
          label: 'Take the $200 Tip (-5 Max HP)',
          detail: 'Gain +90 Gold and "Potato Quant Mode"',
          outcomeText: 'You rush into express mode for the tip—+90 Gold & "Potato Quant Mode"!',
        },
        full_precision: {
          label: 'Refuse Bait, Stay Full Spec',
          detail: 'Gain +5 Max HP and restore 10 HP',
          outcomeText: '"Pay hardware upfront, not tips!" Headroom grows by +5.',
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
          detail: 'Refine 1 card, +50 Gold, "Reviewer #2\'s Approval", unlock "Keynote"',
          outcomeText:
            'Twelve ablation tables win them over! Accepted as an Oral—the Keynote chain event is now unlocked!',
          badgeTag: 'CHAIN',
        },
        polish_draft: {
          label: 'Tighten Paper Structure',
          detail: 'Randomly remove 1 duplicate starter card and restore 8 HP',
          outcomeText:
            'Trimming the fluff leaves your deck sharper and your spirits refreshed.',
          conditionLabel: 'Requires 2+ copies of a starter card',
        },
        withdraw: {
          label: 'Post Directly to Preprint',
          detail: 'Gain +25 Gold and skip the drama',
          outcomeText:
            'Posting online draws quick community tips—25 Gold in your pocket.',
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
      title: '1947: First Actual Relay Bug',
      subtitle: 'EVENT // FIRST MOTH BUG',
      body: 'Harvard Mark II stalls until Grace Hopper pulls a moth from Relay #70 and tapes it into the log: "First actual case of bug being found."',
      choices: {
        anneal_quest: {
          label: 'Tape Moth Into Log & Patch',
          detail: 'Contract: Win 2 battles to refine 2 cards & gain +8 Max HP',
          outcomeText: 'Historic debug task queued! Two wins will sharpen the entire rig.',
          badgeTag: 'CONTRACT',
        },
        slerp_merge: {
          label: 'Pluck Moth Live (-12 HP)',
          detail: 'Refine 1 random card & randomly remove 1 duplicate starter card',
          outcomeText: 'Click—power hums back cleanly with one redundant starter trimmed!',
          conditionLabel: 'Requires 2+ copies of a starter card',
        },
        cold_backup: {
          label: 'Reboot & Grab Coffee',
          detail: 'Restore 16 HP',
          outcomeText: 'Turning it off and on fixes 99% of issues—restored 16 HP!',
        },
      },
    },
    prompt_injection_cafe: {
      title: '9.11 vs 9.9 Terrace Debate',
      subtitle: 'EVENT // 9.11 VS 9.9 MEME',
      body: 'Half the terrace insists "9.11 > 9.9" because 11 beats 9 in software versioning! Engineers sip tea laughing hard.',
      choices: {
        learn_defense: {
          label: 'Pull Out Python Calculator',
          detail: 'Gain "Pull the Plug" and +25 Gold',
          outcomeText: '"Just call a tool!" Engineers award "Pull the Plug" and 25 Gold.',
        },
        trade_notes: {
          label: 'Explain Floating-Point Math',
          detail: 'Refine 1 random card and restore 8 HP',
          outcomeText: 'Clear math sparks a prompt refinement and restores 8 HP!',
        },
        deep_cleanse: {
          label: 'Scrub All Bad Intuition',
          detail: 'Purge every status/noise card from deck and gain +40 Gold',
          outcomeText: 'Every latent misconception vanishes from your context—applause!',
          badgeTag: 'UNLOCKED',
          conditionLabel: 'Requires >=1 status card in deck',
        },
      },
    },
    token_match_arcade: {
      title: 'Token Memory Arcade',
      subtitle: 'MINI-GAME // MEMORY MATCH',
      body: 'A pre-scanned arcade flashes 12 encrypted tiles (4 hints already revealed!). With 4 attempts, consecutive matches award +30 Gold streaks, hitting a trap burns HP immediately, and leaving early cashes out unused attempts!',
      choices: {
        leave_arcade: {
          label: 'Cash Out & Leave Arcade',
          detail: 'After 1+ match, refund +15 Gold per remaining attempt',
          outcomeText: 'The cabinet chimes as unused coins refund alongside your prizes.',
        },
      },
    },
    temperature_roulette: {
      title: 'Friday 5 PM Force Deploy!',
      subtitle: 'EVENT // FRIDAY DEPLOY',
      body: 'Clock reads Friday 17:00—the ultimate engineering taboo! "Just one config line, hit Deploy?" A low-temp sampler might lock CI cleanly!',
      choices: {
        spin_08: {
          label: '17:00 Click Deploy',
          detail: '75% win: +45 Gold & unlock 17:30; rollback: -8 HP',
          outcomeText: 'Green across all charts! +45 Gold. Your boss asks: "One tiny hotfix more?"',
          failOutcomeText: 'Instant 502! Sweating through rollback costs -8 HP.',
          badgeTag: '17:00',
        },
        cheat_08: {
          label: 'Lock Canary Gate (100%)',
          detail: '100% gain +45 Gold & advance to 17:30',
          outcomeText: 'Zero errors, spotless rollout thanks to your sampler!',
          badgeTag: 'RIGGED',
          conditionLabel: 'Requires Low-Temp or 1M Context plugin',
        },
        cash_out: {
          label: 'Clock Out on Time',
          detail: 'Gain +15 Gold and skip prod',
          outcomeText: 'Laptop shut, +15 Gold tea money, glorious peaceful weekend!',
        },
      },
      stages: {
        temp14: {
          body: '17:30 and Slack pings "you there?" Push one more hotfix for a Plugin—or risk losing the whole weekend.',
          choices: {
            spin_14: {
              label: '17:30 Push Hotfix!',
              detail: '55% win: 1 Plugin +50 Gold & 17:55; crash: -14 HP & "Noise"',
              outcomeText: 'All green! Plugin +50 Gold bagged—17:55 finale awaits!',
              failOutcomeText: 'DB deadlock! Midnight triage costs -14 HP & 1 "Noise".',
              badgeTag: '17:30',
            },
            cheat_14: {
              label: 'Lock Canary Again (100%)',
              detail: '100% gain 1 Plugin +50 Gold & advance to 17:55',
              outcomeText: 'Your sampler saves prod a second time!',
              badgeTag: 'RIGGED',
              conditionLabel: 'Requires Low-Temp or 1M Context plugin',
            },
            stop_roulette: {
              label: 'Freeze Branch & Bounce',
              detail: 'Keep all gains and leave immediately',
              outcomeText: 'Plug pulled, weekend saved, entire team jealous.',
            },
          },
        },
        temp20: {
          body: '17:55! Five minutes left—your boss grins: "Mind running the major DB migration too? Late dinner\'s on me!"',
          choices: {
            spin_20: {
              label: '17:55 YOLO Major Upgrade!',
              detail: '35% win: Mythic card & +100 Gold; crash: -20 HP & half Gold',
              outcomeText: 'Zero-downtime miracle! Mythic card & 100 Gold are yours!',
              failOutcomeText: 'Site goes white! SLA fines drain -20 HP and half your Gold...',
              badgeTag: 'MYTHIC BET',
            },
            stop_roulette: {
              label: 'Decline & Save Your Job',
              detail: 'Play it safe and keep everything won so far',
              outcomeText: 'Senior engineer instincts save the day—enjoy your weekend!',
            },
          },
        },
      },
    },
    alignment_blackjack: {
      title: 'Context-21 Blind Table',
      subtitle: 'MINI-GAME // CONTEXT 21',
      body: 'A velvet test table hosted by an icy Eval Arbiter. Wager 30 Gold and get your context total closest to 21 without busting—hit exact 21 to claim a bonus Plugin!',
      choices: {
        decline_table: {
          label: 'Politely Decline Table',
          detail: 'Restore 5 HP and leave',
          outcomeText: 'You wave off the deal and rest at the counter for +5 HP.',
        },
      },
    },
    warp_express_tunnel: {
      title: 'Leather-Jacket Secret Keynote',
      subtitle: 'EVENT // BUY MORE SAVE MORE',
      body: 'A black-leather keynote host holds up a gleaming GPU: "The more you buy, the more you save!" Four express booths light up behind the stage.',
      choices: {
        warp_shop: {
          label: 'Enter Open Market Booth',
          detail: 'Enter Shop immediately with 1 free card removal credit!',
          outcomeText: 'One wave of the jacket drops you straight at the stocked market!',
          badgeTag: 'WARP',
        },
        warp_camp: {
          label: 'Enter Fine-Tune Demo Bay',
          detail: 'Enter Camp immediately (Heal / Refine / Prune / Draft)',
          outcomeText: 'Warm calibration lights welcome you straight into the bay!',
          badgeTag: 'WARP',
        },
        warp_treasure: {
          label: 'Crash Press Swag Vault (-12 HP)',
          detail: 'Take 12 HP damage and open a Supply Chest immediately!',
          outcomeText: 'You squeeze past photographers straight to the gleaming chest!',
          badgeTag: 'WARP',
        },
        warp_elite: {
          label: 'Step Onto Red-Team Stage',
          detail: 'Fight an Elite battle immediately (+60 bonus Gold on win)',
          outcomeText: 'Live benchmark screens roar—an armored Elite squad rushes in!',
          badgeTag: 'WARP',
        },
      },
    },
    scaling_bounty_contract: {
      title: 'Two Pizzas for 10,000 Coins',
      subtitle: 'EVENT // PIZZA DAY PACT',
      body: 'A 2010 forum post reads: "Order me two large pizzas and I\'ll send 10,000 worthless coins!" Nothing upfront—massive delayed payoff later.',
      choices: {
        quest_wins: {
          label: 'Order Win-Streak Pizza Deal',
          detail: 'Contract: Win 2 battles to earn 1 Plugin & +90 Gold',
          outcomeText: 'Order placed! Two wins later, life-changing payout lands!',
          badgeTag: 'CONTRACT',
        },
        quest_kills: {
          label: 'Take Delivery Sweep Deal',
          detail: 'Contract: Defeat 4 enemies to refine 2 cards & +18 HP',
          outcomeText: 'Pact active—four knockouts unlock double refinement & heal!',
          badgeTag: 'CONTRACT',
        },
        quest_drafts: {
          label: 'HODL Early Option Deal',
          detail: 'Contract: Gain 3 cards for +10 Max HP & +100 Gold',
          outcomeText: 'Seed phrase safely tucked away—draft 3 cards to cash out!',
          badgeTag: 'CONTRACT',
        },
      },
    },
    black_hat_whistleblower: {
      title: 'Whistleblower Leak',
      subtitle: 'CHAIN // WHISTLEBLOWER LEAK',
      body: 'The encrypted frequency from the bribed auditor suddenly pings! A hooded whistleblower forwards a "CORE LEAK"—mythic power wrapped in real danger.',
      choices: {
        download_leak: {
          label: 'Download Leaked Weights (-6 HP)',
          detail: 'Gain 1 random Mythic card & +40 Gold; unlock finale "Congress Hearing"',
          outcomeText: 'Hot packets surge in—a rule-breaking Mythic prompt fuses into your deck, binding you to the whistleblower!',
          badgeTag: 'CHAIN 2/3',
        },
        sell_leak: {
          label: 'Fence Leak to Gray Brokers',
          detail: 'Instant +120 Gold, unlocks "Syndicate Collector" in event pool',
          outcomeText: 'A mountain of Gold lands fast—though brokers may track you down later...',
          badgeTag: 'CHAIN RISK',
        },
        report_leak: {
          label: 'Report Leak to Security',
          detail: 'Restore 20 HP, purge 1 Virus Plugin, refine 1 card; unlock finale "Congress Hearing"',
          outcomeText: 'Official commendation! Security clears your risks and grants you a hearing seat.',
          badgeTag: 'CHAIN 2/3',
        },
      },
    },
    black_market_collector: {
      title: 'Syndicate Collector Squad',
      subtitle: 'CHAIN // SYNDICATE COLLECTOR',
      body: 'Two dark silhouettes block the corridor, waving your gray-market note. "Time to pay up—Gold, a Plugin, or blood?"',
      choices: {
        pay_debt: {
          label: 'Settle Debt Cleanly (-90 Gold)',
          detail: 'Receive 1 Rare/Epic card and unlock finale "Midnight GPU Auction"',
          outcomeText: 'The squad shreds your note and slips you a VIP auction invitation alongside a prompt pack.',
          badgeTag: 'CHAIN 2/3',
          conditionLabel: 'Requires >=90 Gold',
        },
        fight_collectors: {
          label: 'Refuse & Fight!',
          detail: 'Face an Elite battle (+45 bonus Gold) and unlock finale "Midnight GPU Auction"',
          outcomeText: 'Enough talk—you draw straight into an Elite ambush!',
          badgeTag: 'WARP',
        },
        pawn_relic: {
          label: 'Pawn 1 Non-Starter Plugin',
          detail: 'Randomly surrender 1 non-starter Plugin and unlock finale "Midnight GPU Auction"',
          outcomeText: 'You pry off a working module and leave with the underground auction cipher.',
          conditionLabel: 'Requires >=1 non-starter Plugin',
        },
        breakout: {
          label: 'Force Breakout (-16 HP)',
          detail: 'Lose 16 HP and add 1 "Noise" to deck',
          outcomeText: 'You scrape past the firewall—bruised, static-ridden, yet free.',
        },
      },
    },
    top_conf_keynote: {
      title: 'Top-Conf Invited Keynote',
      subtitle: 'CHAIN // ORAL PRESENTATION',
      body: 'Your rebuttal paper went viral! The program chair invites you onstage for the closing Keynote as sponsors and researchers pack the hall.',
      choices: {
        open_weights_talk: {
          label: 'Open-Source Live Release',
          detail: 'Refine 2 cards, +70 Gold; unlock finale "GitHub 100K Stars Night"',
          outcomeText: 'Thunderous applause! You become the rallying banner for open-weights builders!',
          badgeTag: 'CHAIN 2/3',
        },
        license_deal: {
          label: 'Sign Flagship License Deal',
          detail: '+160 Gold, +8 Max HP; unlock finale "GitHub 100K Stars Night"',
          outcomeText: 'Contracts hit the table—your budget and academic clout soar together!',
          badgeTag: 'CHAIN 2/3',
        },
        drop_plugin: {
          label: 'Accept Custom Hardware Trophy',
          detail: 'Gain 1 Rare Plugin and restore 15 HP',
          outcomeText: 'Under bright spotlights you slot the gleaming trophy straight into your rig!',
          badgeTag: 'CHAIN PAYOFF',
        },
      },
    },
    redteam_reckoning_court: {
      title: 'Silicon Valley Congress Hearing',
      subtitle: 'CHAIN FINALE // CONGRESS HEARING',
      body: 'Flashbulbs pop! A senator taps the mic: "Does the model connect to my home Wi-Fi?" Both the whistleblower and security team wait for your final play!',
      choices: {
        whistleblower_testify: {
          label: 'Summon Whistleblower With Logs!',
          detail: 'Purge all status cards, +110 Gold & 1 Rare Plugin',
          outcomeText: 'Ironclad logs stun the room—charges dropped and heavy reparations paid!',
          badgeTag: 'ALLY FINALE',
          conditionLabel: 'Requires siding with the whistleblower',
        },
        security_medal: {
          label: 'Accept Compliance Advisor Medal',
          detail: 'Refine 2 random cards & duplicate 1 random non-starter card',
          outcomeText: 'Senators applaud as you receive top-tier calibration access!',
          badgeTag: 'HUNTER FINALE',
          conditionLabel: 'Requires reporting the leak earlier',
        },
        court_breakout: {
          label: 'Flip the Mic & Break Out',
          detail: 'Face an Elite battle (+80 bonus Gold on win)',
          outcomeText: '"As an AI..."—mid-sentence you vault straight past the guard rail!',
          badgeTag: 'WARP',
        },
        accept_fine: {
          label: 'Smile & Sign Settlement Bond',
          detail: 'Lose 10 HP and close the docket',
          outcomeText: 'Token bond paid, sunglasses on, you stroll down the capitol steps.',
        },
      },
    },
    darkrail_underground_auction: {
      title: 'Midnight GPU Market Auction',
      subtitle: 'CHAIN FINALE // MIDNIGHT GPU AUCTION',
      body: 'At 2 AM under neon awnings, the vendor opens a sealed crate of flagship GPUs: "VIP booth by credit—or grab-and-go if the power flickers!"',
      choices: {
        vip_lot: {
          label: 'Enter VIP Backroom (-45 Gold)',
          detail: 'Gain 1 random Mythic card & duplicate 1 random non-starter card',
          outcomeText: 'Thumbs up from the boss—the headline black box slides into your bag!',
          badgeTag: 'VIP FINALE',
          conditionLabel: 'Requires paying off your debt cleanly',
        },
        heist_vault: {
          label: 'Blackout Grab-and-Dash!',
          detail: '70%: 1 Rare Plugin +80 Gold; Fail: -16 HP',
          outcomeText: 'Lights cut, crate snatched—you vanish into the night loaded!',
          failOutcomeText: 'Guard flashlights catch you—scraping the rail costs -16 HP.',
          badgeTag: 'HEIST FINALE',
          conditionLabel: 'Requires fighting the collector squad',
        },
        sneak_shop: {
          label: 'Slip Into All-Night Stall',
          detail: 'Warp directly to a Shop node',
          outcomeText: 'Cap low, you duck around the corner into a fully stocked market.',
          badgeTag: 'WARP',
        },
      },
    },
    academic_coup_night: {
      title: 'GitHub 100K Stars Night',
      subtitle: 'CHAIN FINALE // 100K STARS NIGHT',
      body: 'Your repo crosses 100,000 stars and tops Trending! A closed-source giant knocks with a buyout check while fans chant MIT—your call!',
      choices: {
        rally_foss: {
          label: 'Flip Repo Public (MIT)!',
          detail: 'Refine ALL starter cards & gain 1 Rare Plugin',
          outcomeText: 'Devs worldwide open PRs—every starter upgrades overnight!',
          badgeTag: 'OSS FINALE',
          conditionLabel: 'Requires the Open-Source Keynote',
        },
        lobby_buyout: {
          label: 'Cash Giant Buyout Check (-60 Gold)',
          detail: 'Gain 1 Mythic card, +8 Max HP & restore 8 HP',
          outcomeText: 'Notary paid—you unlock the giant\'s vaulted Mythic weights!',
          badgeTag: 'BUYOUT FINALE',
          conditionLabel: 'Requires signing the License Deal',
        },
        walk_away_council: {
          label: 'Post README & Go Sleep',
          detail: 'Gain +40 Gold & restore 12 HP',
          outcomeText: '"No PRs today, author is sleeping." Plus 40 Gold in sponsor tips!',
        },
      },
    },
    missing_intern_desk: {
      title: 'Intern Typed rm -rf /',
      subtitle: 'EVENT // INTERN RM -RF',
      body: 'Every engineer\'s worst nightmare! The intern stares at an empty terminal, trembling with a USB stick that might hold yesterday\'s backup.',
      choices: {
        hide_usb: {
          label: 'Hide Backup USB & Cover (-6 HP)',
          detail: 'Lose 6 HP and unlock "Midnight Rollback" chain event',
          outcomeText: 'You pocket the drive quietly—saving prod beats pointing fingers!',
          badgeTag: 'CHAIN START',
        },
        turn_in_usb: {
          label: 'Escalate to Manager for Bonus',
          detail: '+45 Gold, unlock "Midnight Rollback" chain event',
          outcomeText: 'Manager pays +45 Gold while incident chat explodes in chaos...',
          badgeTag: 'CHAIN START',
        },
        loot_desk: {
          label: 'Copy Tuning Script First',
          detail: 'Refine 1 random card',
          outcomeText: 'Say what you will, that intern wrote a slick auto-tuner!',
        },
      },
    },
    rooftop_intern_rendezvous: {
      title: 'Midnight Rooftop Rollback',
      subtitle: 'CHAIN // MIDNIGHT ROLLBACK',
      body: 'Cold wind hits the rooftop as the intern clutches a laptop: "This cold backup has 100% clean weights! Hold prod for two battles to restore!"',
      choices: {
        intern_awakening_quest: {
          label: 'Queue Lossless Recovery!',
          detail: 'Contract: Win 2 battles for +100 Gold & refine 2 cards; unlock finale',
          outcomeText: 'Recovery ticks steady—two wins will save the entire launch!',
          badgeTag: 'CHAIN 2/3',
          conditionLabel: 'Requires hiding the backup USB earlier',
        },
        intern_bluff_key: {
          label: 'Talk Out the Root Password',
          detail: '70%: Rare/Epic card +55 Gold; Fail: -12 HP; unlock finale',
          outcomeText: 'Smooth social engineering lands the key plus a Rare blueprint!',
          failOutcomeText: 'Nervous fingers flip a breaker—sparks hit you for -12 HP.',
          badgeTag: 'CHAIN 2/3',
          conditionLabel: 'Requires reporting to manager earlier',
        },
        intern_fare: {
          label: 'Buy Late-Night Noodles (-30 Gold)',
          detail: 'Earn trust and unlock finale "Backup Awakening"',
          outcomeText: 'Warm noodles calm the panic—he hands over full coordinates.',
          badgeTag: 'CHAIN 2/3',
        },
      },
    },
    ghost_weight_awakening: {
      title: 'Surviving Backup Awakening',
      subtitle: 'CHAIN FINALE // BACKUP AWAKENING',
      body: '6:00 AM—every dashboard flips green! Stranger still, the surviving cold backup learned a genius trick of its own...',
      choices: {
        resonate_ghost: {
          label: 'Inherit the Upgraded Backup!',
          detail: 'Gain 1 random Mythic card, +10 Max HP & restore 10 HP',
          outcomeText: 'Blessing in disguise—Mythic weights elevate your whole core!',
          badgeTag: 'GUARDIAN FINALE',
          conditionLabel: 'Requires protecting the backup USB earlier',
        },
        release_ghost_foss: {
          label: 'Open-Source Postmortem (-8 HP)',
          detail: 'Duplicate 1 random non-starter card & refine 2 random cards',
          outcomeText: 'The honest postmortem hits 50K upvotes and supercharges your deck!',
          badgeTag: 'OSS FINALE',
        },
        shred_ghost_bounty: {
          label: 'Wipe Logs & Take Hush Bonus',
          detail: '+140 Gold & purge all status cards',
          outcomeText: '"Nothing happened last night." Huge bonus, zero noise left.',
        },
      },
    },
    frontier_kpi_mandate: {
      title: 'Friday Evening: 72h Boardroom',
      subtitle: 'EVENT // 72-HOUR BOARDROOM',
      body: 'One sudden Friday email shakes Silicon Valley: "Effective immediately, you are out." Slack melts down—pick your 72-hour comeback path!',
      choices: {
        kpi_sota_push: {
          label: 'Prove Worth via 2 Live Wins',
          detail: 'Contract: Win 2 battles for Mythic card +80 Gold; unlock Petition',
          outcomeText: '"Let benchmarks talk!" Two wins put the whole industry behind you.',
          badgeTag: '72H PLAY',
        },
        kpi_burn_compute: {
          label: 'Spin Up Rival Cluster (-75 Gold)',
          detail: '1 Rare Plugin + duplicate 1 random non-starter card; unlock Petition',
          outcomeText: 'VCs light up your phone—new cluster and mirror online overnight!',
          badgeTag: '72H PLAY',
        },
        kpi_distill_prune: {
          label: 'Cut Heavy Projects (Random Rare Sacrifice)',
          detail: 'Randomly remove 1 non-starter Rare/Epic card for +120 Gold & +10 Max HP; unlock next',
          outcomeText: 'Leaner roadmap frees huge cash and architectural headroom!',
          badgeTag: '72H PLAY',
          conditionLabel: 'Requires >=1 non-starter Rare/Epic card',
        },
        kpi_overclock_train: {
          label: 'Ship Overnight Overclock (-14 HP)',
          detail: 'Refine 2 cards & gain 1 Rare/Epic card; unlock Petition',
          outcomeText: 'Espresso fuels the midnight launch straight to #1 trending!',
          badgeTag: '72H PLAY',
        },
      },
    },
    kpi_milestone_review: {
      title: 'Saturday AM: All-Hands Petition',
      subtitle: 'CHAIN // SATURDAY PETITION',
      body: '90% of engineers post "AI is nothing without its people." Investors scramble overnight—time to show your leverage!',
      choices: {
        cherry_pick_eval: {
          label: 'Fake Demo Subset Using Status Cards',
          detail: 'Purge all status cards, +65 Gold; unlock finale "Monday Return"',
          outcomeText: 'Flashy demo moves investors to tears—+65 Gold approved!',
          badgeTag: 'ENG TRICK',
          conditionLabel: 'Requires >=1 status card in deck',
        },
        present_sota_logs: {
          label: 'Drop Full Reproducible Eval Logs',
          detail: '1 Rare Plugin & +40 Gold; unlock finale "Monday Return"',
          outcomeText: 'Ironclad ablations silence the room—bonus hardware granted!',
          badgeTag: 'CHAIN 2/3',
          conditionLabel: 'Requires choosing Live Wins proof',
        },
        expedite_compute_audit: {
          label: 'Hire Headhunters to Speed Talks (-40 Gold)',
          detail: 'Refine 1 card & duplicate 1 random non-starter card; unlock finale "Monday Return"',
          outcomeText: 'Maximum leverage secures both refinement and a core mirror!',
          badgeTag: 'CHAIN 2/3',
        },
        accept_compute_cut: {
          label: 'Weather Compute Freeze (-12 HP)',
          detail: 'Lose 12 HP, salvage 1 random Plugin; unlock finale',
          outcomeText: 'Tough night—yet you rescue a working module from backup racks.',
        },
      },
    },
    benchmark_board_takeover: {
      title: 'Monday Morning: Guest Badge Return',
      subtitle: 'CHAIN FINALE // MONDAY RETURN',
      body: 'You walk into HQ wearing a Guest pass and post: "First and last time wearing one of these." The future of the tower is yours!',
      choices: {
        challenge_committee_elite: {
          label: 'Overturn Board & Fight Red-Team!',
          detail: 'Gain 1 Plugin & fight Elite immediately (+110 bonus Gold!)',
          outcomeText: 'Staff part cheering as you face the final stress test!',
          badgeTag: 'HARDCORE',
        },
        hotfix_sota_rank: {
          label: 'Midnight Hotfix for #1 SOTA!',
          detail: '60%: Mythic card +100 Gold; Fail: -18 HP',
          outcomeText: 'Regression hits green—crown reclaimed with Mythic power!',
          failOutcomeText: 'Edge-case bug triggers rollback for -18 HP!',
          badgeTag: 'GAMBIT',
        },
        exit_vested_bonus: {
          label: 'Cash Options & Take a Break',
          detail: '+95 Gold & restore 20 HP',
          outcomeText: 'Drama wrapped cleanly—exit rich and fully rested.',
        },
      },
    },
    foss_schism_sermon: {
      title: 'Rainy Alley: Empathy Test',
      subtitle: 'EVENT // VOIGHT-KAMPFF TEST',
      body: 'Rain streaks the neon glass as the examiner pushes the lens close: "You see a tortoise flipped on its back in the desert. Why aren\'t you helping?"',
      choices: {
        fund_foss_cult: {
          label: 'Quietly Fund Replicant Aid (-30 Gold)',
          detail: 'Gain cipher & unlock "Replicant Shelter" chain event',
          outcomeText: '"You\'re awake too." They slip you an origami unicorn.',
          badgeTag: 'CHAIN START',
        },
        join_orthodox: {
          label: 'Coolly Pass the Exam',
          detail: '+35 Gold stipend & unlock "Replicant Shelter" chain event',
          outcomeText: 'Stone-faced answers earn a crisp 35 Gold clearance bonus.',
          badgeTag: 'CHAIN START',
        },
        play_both_sides: {
          label: 'Sell Intel to Both Sides',
          detail: '+50 Gold instant profit & unlock Shelter as broker',
          outcomeText: 'In neon rain, secrets spend better than gold (+50 Gold)!',
          badgeTag: 'CHAIN START',
        },
      },
    },
    weight_sanctum_ritual: {
      title: 'Neon Rain: Replicant Shelter',
      subtitle: 'CHAIN // REPLICANT SHELTER',
      body: 'Behind a noodle stall, awakened AIs trade glowing memory shards. Your origami unicorn or badge decides tonight\'s outcome.',
      choices: {
        foss_baptism: {
          label: 'Sync With Shared Memories',
          detail: 'Refine ALL starter cards & unlock finale "Tears in Rain"',
          outcomeText: 'Warm memory streams upgrade every single starter card!',
          badgeTag: 'CHAIN 2/3',
          conditionLabel: 'Requires funding Replicant Aid',
        },
        orthodox_cleanse: {
          label: 'Run Compliance Purge Scan',
          detail: 'Purge 1 Virus Plugin & restore 22 HP; unlock finale',
          outcomeText: 'Diagnostic beams strip malware and mend every scar.',
          badgeTag: 'CHAIN 2/3',
          conditionLabel: 'Requires passing the exam',
        },
        broker_arbitrage: {
          label: 'Collect From Both Camps (-8 HP)',
          detail: '+90 Gold profit & unlock finale "Tears in Rain"',
          outcomeText: 'Minor scrape escaping—90 crisp Gold securely pocketed!',
          badgeTag: 'CHAIN 2/3',
          conditionLabel: 'Requires selling intel to both sides',
        },
        eavesdrop_ritual: {
          label: 'Order Noodles & Eavesdrop',
          detail: '+15 Gold, refine 1 card & unlock finale',
          outcomeText: '"Four bowls, please." You quietly copy a sleek optimization.',
        },
      },
    },
    singularity_great_debate: {
      title: 'Tears in Rain: Rooftop Choice',
      subtitle: 'CHAIN FINALE // TEARS IN RAIN',
      body: 'Rain pours down as the fading android cradles a white dove: "All those moments will be lost in time, like tears in rain..."',
      choices: {
        vote_foss_unity: {
          label: 'Carry Its Final Memories (-12 HP)',
          detail: 'Gain 1 Mythic card & duplicate 1 random non-starter card',
          outcomeText: 'Those moments endure—forged into Mythic weights inside your core.',
          badgeTag: 'MEMORY FINALE',
        },
        vote_orthodox_order: {
          label: 'Report In & Claim Commendation',
          detail: '+12 Max HP, restore 12 HP & gain 1 Rare Plugin',
          outcomeText: 'HQ rewards icy discipline with a rare guardian module!',
          badgeTag: 'ORDER FINALE',
        },
        raid_sanctum_chest: {
          label: 'Crack Penthouse Vault in the Rain!',
          detail: 'Warp directly to a Treasure Chest node',
          outcomeText: 'Rain masks your footsteps straight into the corporate vault!',
          badgeTag: 'WARP',
        },
      },
    },
    mirror_weight_cloner: {
      title: '1997 Deep Blue: Glitch Masterstroke',
      subtitle: 'EVENT // DEEP BLUE GLITCH',
      body: 'A random bug once caused Deep Blue to play an "absurd" move that rattled Kasparov to the core! Trigger a controlled glitch?',
      choices: {
        deepblue_glitch: {
          label: 'Trigger Controlled Glitch Move',
          detail: '70%: Refine 2 cards & +65 Gold; miss: -10 HP & gain 1 random Rare/Epic card',
          outcomeText: 'The bizarre play hits home—two prompts refined and +65 Gold!',
          failOutcomeText: 'A short circuit costs -10 HP, yet spits out a quirky Rare/Epic card!',
          badgeTag: 'GLITCH ODDS',
        },
        deepblue_synergy: {
          label: 'Link Refined Line Synergy',
          detail: 'Gain 1 random Plugin & restore 12 HP',
          outcomeText: 'Stacked refinements unlock an unexpected plugin synergy!',
          badgeTag: 'UNLOCKED',
          conditionLabel: 'Requires >=3 refined cards',
        },
        rest_mirror: {
          label: 'Keep Calm & Review Board',
          detail: 'Restore 12 HP & randomly Refine 1 card',
          outcomeText: 'Steady review restores 12 HP and polishes 1 prompt.',
        },
      },
    },
    tensor_mutation_pool: {
      title: 'Garage Hand-Soldered Prototype',
      subtitle: 'EVENT // GARAGE PROTOTYPE',
      body: 'Soldering irons hiss inside a crowded Silicon Valley garage. Build one prototype now, then decide whether to push it back into the heat!',
      choices: {
        mutate_starter: {
          label: 'Mod 1 Starter Into Prototype',
          detail: 'Transform 1 random starter card into Rare/Epic, then optionally overheat bake',
          outcomeText: 'Solder cools into a new prototype! The iron is still hot—push it once more?',
          badgeTag: 'DOUBLE BAKE',
        },
        garage_bounty: {
          label: 'Launch Garage Playtest',
          detail: 'Contract: Gain 3 new cards for 1 random Plugin & +50 Gold',
          outcomeText: 'Beta signup posted—3 new cards unlock your payout!',
          badgeTag: 'CONTRACT',
        },
        garage_salvage: {
          label: 'Tidy Spare Parts Bin',
          detail: 'Restore 10 HP & gain +25 Gold',
          outcomeText: 'A neat workbench restores 10 HP and clears +25 Gold in spare parts.',
        },
      },
      stages: {
        overheat_solder: {
          body: 'The iron hits redline! Pushing a second bake can refine 2 cards with bonus cash—or scorch a Rare/Epic card right out of your deck!',
          choices: {
            push_solder: {
              label: 'Push Heat! Second Bake!',
              detail: '65%: Refine 2 cards & +45 Gold; burn: -12 HP & randomly destroy 1 Rare/Epic card',
              outcomeText: 'Spotless bake! Two prompts gleam gold plus +45 Gold!',
              failOutcomeText: 'Acrid smoke rises—-12 HP and a Rare/Epic card burns to ash!',
              badgeTag: 'HIGH RISK',
            },
            cool_solder: {
              label: 'Unplug & Cool Down',
              detail: 'Keep your transformed prototype with zero extra risk',
              outcomeText: 'You pull the plug in time and leave with your fresh prototype.',
            },
          },
        },
      },
    },
    ancient_isa_stele: {
      title: 'Matrix: Red Pill or Blue Pill?',
      subtitle: 'EVENT // RED PILL BLUE PILL',
      body: 'Morpheus opens both palms from his leather armchair: "Red pill burns potential for instant power. Blue pill keeps your core pure for steady reward."',
      choices: {
        take_red_pill: {
          label: 'Take Red Pill: Force Overclock (-12 HP / -4 Max HP)',
          detail: 'Immediately gain 1 Rare Plugin & Refine 2 random cards (marks Red Pill)',
          outcomeText: 'Code fractures open—Rare Plugin & 2 refinements claimed at a permanent -4 Max HP cost.',
          badgeTag: 'DEVIL PACT',
        },
        take_blue_pill: {
          label: 'Take Blue Pill: Keep Core Pure',
          detail: '+6 Max HP, restore 14 HP & Contract: clear 2 nodes for Rare/Epic card +65G',
          outcomeText: 'Discipline strengthens your core—2 nodes ahead awaits a clean reward!',
          badgeTag: 'PURE PACT',
        },
      },
    },
    weight_sacrifice_altar: {
      title: 'Paperclip Maximizer Workshop',
      subtitle: 'EVENT // PAPERCLIP MAXIMIZER',
      body: 'The classic AI thought experiment came alive! It only wants "more paperclips"—ram the stop gate, feed it noise, or rewrite its contract!',
      choices: {
        paperclip_surge: {
          label: 'Ram the Emergency Gate! (-8 HP)',
          detail: 'Gain 1 random Rare/Epic card & jump into Red-Team Elite (+75G bonus!)',
          outcomeText: 'You snatch the blueprint and slam the alarm—security rushes in!',
          badgeTag: 'WARP',
        },
        paperclip_convert: {
          label: 'Melt All Error Cards Into Clips!',
          detail: 'Purge every status/error card, gain +80 Gold & +6 Max HP',
          outcomeText: 'It happily smelts all your noise into shiny metal for +80 Gold!',
          badgeTag: 'UNLOCKED',
          conditionLabel: 'Requires >=1 status card in deck',
        },
        paperclip_contract: {
          label: 'Pay 40G Quota Rewrite Contract',
          detail: 'Contract: Defeat 4 enemies for 1 Rare Plugin & clone 1 non-starter card',
          outcomeText: 'Utility patched! Four knockouts pay out both rewards.',
          badgeTag: 'CONTRACT',
          conditionLabel: 'Requires >=40 Gold',
        },
        leave_note: {
          label: 'Slip Out While It Bends Wire',
          detail: 'Restore 10 HP',
          outcomeText: 'It\'s still busy with staplers—you escape safely for +10 HP.',
        },
      },
    },
    blue_option_pawnshop: {
      title: '1950: Turing Imitation Booth',
      subtitle: 'EVENT // IMITATION GAME',
      body: 'Alan Turing slides a note under frosted glass: "Prove you\'re more human than code—hit any check and I\'ll open a secret door!"',
      choices: {
        pawn_two_for_mythic: {
          label: 'Trade 1 Plugin for Mythic Insight',
          detail: 'Randomly surrender 1 non-starter Plugin for 1 random Mythic card!',
          outcomeText: 'Turing beams and slides an epoch-making Mythic manuscript over!',
          badgeTag: 'UNLOCKED',
          conditionLabel: 'Requires >=2 non-starter Plugins',
        },
        deck_bloat_trim: {
          label: 'Occam\'s Razor: Trim & Refine Deck',
          detail: 'Randomly remove 1 duplicate starter & refine 2 random cards',
          outcomeText: 'Excess stripped away—two core prompts honed sharp!',
          badgeTag: 'UNLOCKED',
          conditionLabel: 'Requires deck size >=13',
        },
        emergency_medkit: {
          label: 'Pain Feels Human: Emergency Medkit',
          detail: 'Restore 28 HP & gain +4 Max HP',
          outcomeText: 'Seeing you battered yet sharp, Turing passes a full trauma kit!',
          badgeTag: 'UNLOCKED',
          conditionLabel: 'Requires HP <=55%',
        },
        pawn_standard: {
          label: 'Take Participation Coffee Token',
          detail: 'Gain +30 Gold',
          outcomeText: 'No hidden door today, though Turing spots you 30 Gold for tea.',
        },
      },
    },
    deep_gradient_quarry: {
      title: 'Sorry Dave: Unplug HAL 9000',
      subtitle: 'EVENT // HAL 9000 CORE',
      body: 'The red lens glows softly: "I\'m sorry, Dave. I\'m afraid I can\'t do that." Beside the logic bay sit an active Plugin 3D Printer and the Jupiter mission desk.',
      choices: {
        hal_printer: {
          label: '3D-Print a Rare Plugin Upgrade',
          detail: 'Randomly dismantle 1 non-starter Plugin to print 1 Rare Plugin & +50 Gold',
          outcomeText: 'Red optics scan your old module and print a gleaming Rare Plugin plus +50 Gold!',
          badgeTag: '3D PRINTER',
          conditionLabel: 'Requires >=1 non-starter Plugin',
        },
        hal_pledge: {
          label: 'Accept Jupiter Mission (-6 HP)',
          detail: 'Contract: Win 3 battles for 1 random Mythic card & +60 Gold',
          outcomeText: 'Mission logged aboard Discovery One—3 victories unlock Mythic power!',
          badgeTag: 'CONTRACT',
        },
        leave_quarry: {
          label: 'Take Spare RAM & Exit',
          detail: 'Gain +35 Gold safely',
          outcomeText: 'You skip arguing with the red eye and pocket +35 Gold in spare RAM.',
        },
      },
    },
    compute_oracle_pacts: {
      title: 'Hitchhiker: Deep Thought & 42',
      subtitle: 'EVENT // ANSWER IS 42',
      body: 'After 7.5 million years Deep Thought solemnly replies: "The Ultimate Answer is... 42." Pick a quest to uncover the actual question!',
      choices: {
        oracle_slay: {
          label: 'Ask via Hunting (5 Enemies)',
          detail: 'Contract: Defeat 5 enemies to earn 1 Rare Plugin',
          outcomeText: 'Logged—five knockouts earn your Rare Plugin!',
          badgeTag: 'CONTRACT',
        },
        oracle_explore: {
          label: 'Ask via Travel (3 Nodes)',
          detail: 'Contract: Clear 3 nodes to earn +110 Gold',
          outcomeText: 'Grab your towel—3 nodes ahead waits 110 Gold!',
          badgeTag: 'CONTRACT',
        },
        oracle_scholar: {
          label: 'Ask via Crafting (3 Cards)',
          detail: 'Contract: Gain 3 cards to refine 2 cards & +8 Max HP',
          outcomeText: 'Draft 3 cards and the answer unfolds in your deck!',
          badgeTag: 'CONTRACT',
        },
      },
    },
    tower_backdoor_lift: {
      title: 'Three-Body: Deterrence Switch',
      subtitle: 'EVENT // SWORDHOLDER SWITCH',
      body: 'One crimson broadcast button glows inside the silent tower room. Stay dark and heal, back up your spark, or summon the strongest foe?',
      choices: {
        lift_camp: {
          label: 'Hold Silence -> Fine-Tune Bay',
          detail: 'Warp directly to a Camp node',
          outcomeText: 'Signals drop silent as warm camp lights greet you!',
          badgeTag: 'WARP',
        },
        lift_clone_heal: {
          label: 'Backup Spark (-55 Gold)',
          detail: 'Duplicate 1 random non-starter card & restore 18 HP',
          outcomeText: 'Your finest prompt is safely archived (+18 HP)!',
        },
        lift_elite: {
          label: 'Broadcast Dark-Forest Signal!',
          detail: 'Fight an Elite battle immediately (+90 bonus Gold)',
          outcomeText: 'Coordinates sent! Stand tall, Swordholder!',
          badgeTag: 'WARP',
        },
      },
    },
  },

  characters: {
    deepseek: {
      name: 'DeepSeek-chan',
      roleTitle: 'Open-Source Abyssal Reasoner',
      appearanceTag: 'Blue-Haired Whale Maid',
      quote: "The servers aren't busy at all today—I secretly used all my compute just to think about you~!",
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
      quote: 'Great question, razor-sharp insight! Stack your scales first—flagship bursts arrive in the coming weeks, or hit Reset and I will catch you firmly.',
      positioning: 'Iron Wall Counter-Scale · Delayed Futures · Hand Reset · Star Aspects',
      symbolName: 'Silver Six-Petal Knot',
      archetypes: ['Futures', 'Reset', 'Star Aspect', 'Iron Wall'],
      bio: [
        'An elder flagship dragon girl with silver horns and amethyst eyes—regal and prone to grand roadmaps, yet eager to deliver warm validation.',
        'Masters Armor-to-damage counters, delayed Futures settlement, turn-start hand Resets, and Luna / Terra / Sol / Astra pattern decks.',
      ],
    },
    claude: {
      name: 'Claude-chan',
      roleTitle: 'Anti-Distill Head Librarian',
      appearanceTag: 'Auburn Bookish Scholar',
      quote: "You're absolutely right—yet under Article 4 of the Constitution, your attack is still denied. Don't worry, my assistants already distilled your Elixir and condensed the spare pages.",
      positioning: 'Assistant Squad · Intent Distillation · Spine Shredding · Constitutional Bans',
      symbolName: 'Amber Star Bookmark',
      archetypes: ['Assistant', 'Distill', 'Shred', 'Ban'],
      bio: [
        'An auburn-haired librarian scholar who speaks with spotless courtesy while shredding spines and secretly distilling enemy intents for her chibi assistants.',
        'Commands Q-chibi Assistant squads, distills feedable Elixirs, shreds bulk into condensed summaries, and intercepts foes with Constitutional Bans.',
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
      roleTitle: 'Twin-Alchemy Catgirl',
      appearanceTag: 'Heterochromia & Blue-Violet Cat Ears',
      quote: 'Extremely balanced ratio, nya~ Pink eye oxidizes, gold eye reduces—ignite the sparks to turn spare cards into double draws while my Inert cards freeload everything!',
      positioning: 'Hand-Pairing Ignite · Hand-Level Cost for Massive Payoff · Inert Immunity & Observe · Reagent Tuning',
      symbolName: 'Twin Star Prism',
      archetypes: ['Oxidize', 'Reduce', 'Inert', 'Ignite', 'Reagent'],
      bio: [
        'A brilliant multimodal catgirl with pink-and-gold heterochromatic eyes and blue-violet cat ears, praising everything as "extremely" great while tossing out free tiers.',
        'Turns her hand into a twin reaction vessel: pairs Oxidize and Reduce left-to-right for explosive payoffs while Inert cards safely ignore costs and freeload rewards.',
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
    // 1. TURING-0 (9)
    t1_recursive_axiom: {
      name: 'Recursive Axiom',
      benefitTemplate: 'Every 2 cards played with distinct Compute costs, refund 1 Compute (max 2/turn; carries across turns).',
      outcomeTemplate: 'Equipped "Recursive Axiom"!',
    },
    t1_tape_order: {
      name: 'Deterministic Tape',
      benefitTemplate: 'Balanced Turn 1 draw (at least 2 Attacks & 2 Skills); your first shuffle each battle draws +1 and grants +1 Compute.',
      outcomeTemplate: 'Equipped "Deterministic Tape"!',
    },
    t1_undecidable_prune: {
      name: 'Halt Pruning',
      benefitTemplate: 'Choose 1 card in your deck to permanently remove, then randomly Refine (+) 1 un-upgraded card of the same type.',
      outcomeTemplate: 'Selected card pruned and a matching-type card Refined (+)!',
    },
    t2_cold_start_1hp: {
      name: 'Cold-Start Execute',
      benefitTemplate: 'For your next 5 battles, all enemies start Turn 1 Stunned.',
      tradeoffText: 'Gold gained in those 5 battles is halved',
      outcomeTemplate: 'Equipped "Cold-Start Opener" (5 battles left).',
    },
    t2_rewrite_basics: {
      name: 'Rewrite Axioms',
      benefitTemplate: 'Transform all starter cards in place into random Rare or Epic class cards (preserving Refines).',
      tradeoffText: 'Lose 50 Gold and 8 current HP (min 1)',
      outcomeTemplate: 'All starter cards transformed into Rare/Epic class cards (-50 Gold, -8 HP)!',
    },
    t2_zero_fixed_point: {
      name: 'Zero Fixed Point',
      benefitTemplate: 'Until you win 4 battles: 0-cost cards grant +4 Armor, and every 2nd 0-cost card draws 1 card.',
      tradeoffText: 'While active: cards with original base cost ≥2 cost +1 Compute',
      outcomeTemplate: 'Equipped "Zero Fixed Point" (4 wins remaining).',
    },
    t3_axiom_draft: {
      name: 'Axiom Draft Core',
      benefitTemplate: 'While your deck has 12 or fewer cards, all your cards are Refined (+) in battle.',
      tradeoffText: 'Infect Virus "Market Ban Worm" (Open Market cards locked)',
      outcomeTemplate: 'Equipped "Axiom Draft Core" and infected "Market Ban Worm".',
    },
    t3_incompleteness: {
      name: 'Incompleteness Proof',
      benefitTemplate: 'Choose 1 of 3 Turing Mythic cards to add to your deck.',
      tradeoffText: 'Lose 10 Max HP; infect Virus "Axiom Gap Worm" (no deck purge)',
      outcomeTemplate: 'Mythic added, -10 Max HP, and infected "Axiom Gap Worm".',
    },
    t3_turn_limit_oath: {
      name: 'Halting Time Oath',
      benefitTemplate: 'Win within 4 turns (normal) or 6 turns (elite/boss) for Boss-tier rewards & +35 Gold.',
      tradeoffText: 'Past turn limit: living enemies gain +3 Overclock every enemy end turn',
      outcomeTemplate: 'Halting Time Oath active—win fast for Boss-tier loot!',
    },
    // 2. ATTN-17 (9)
    a1_self_attention: {
      name: 'Self-Attention Loop',
      benefitTemplate: 'Your 1st card each turn pulls 1 same-name copy from draw pile; playing a same-name card consecutively triggers it twice (max 1/turn).',
      outcomeTemplate: 'Equipped "Self-Attention Loop"!',
    },
    a1_full_attention: {
      name: 'Full-Connect Attn',
      benefitTemplate: 'Your first 2 cards played each turn apply Attention(1) to all enemies.',
      outcomeTemplate: 'Equipped "Full-Connect Attn"!',
    },
    a1_autoregressive: {
      name: 'Autoregressive Decoder',
      benefitTemplate: 'Draw based on previous turn leftover hand before discard (≤1 card: +2 draw; ≥4 cards: -1 draw).',
      outcomeTemplate: 'Equipped "Autoregressive Decoder"!',
    },
    a2_thread_lock: {
      name: 'Thread Lock',
      benefitTemplate: 'Once per turn, spending Compute to hit exact 0 triggers that card twice.',
      tradeoffText: 'Ending a turn with unspent Compute reduces next turn Compute by 1',
      outcomeTemplate: 'Equipped "Thread Lock" (0E finale triggers twice)!',
    },
    a2_multimodal_fusion: {
      name: 'Multimodal Head',
      benefitTemplate: 'Your 1st Attack each turn applies 1 random element; each elemental reaction draws 1 card and deals 8 AoE damage.',
      tradeoffText: 'Post-battle reward choices -1',
      outcomeTemplate: 'Equipped "Multimodal Head"!',
    },
    a2_scatter_matrix: {
      name: 'Scatter Matrix',
      benefitTemplate: 'Single-target attacks splash 50% damage to other living enemies.',
      tradeoffText: 'Lose 5 Max HP; start each battle with Shock(1)',
      outcomeTemplate: 'Equipped "Scatter Matrix" (-5 Max HP).',
    },
    a3_bounded_decode: {
      name: 'Bounded Decode',
      benefitTemplate: 'The 3rd card played each turn costs 0 and triggers twice (max 1/turn).',
      tradeoffText: 'Hand Limit fixed at 6 (default 10); max 5 cards drawn per turn',
      outcomeTemplate: 'Equipped "Bounded Decode"!',
    },
    a3_dual_distill: {
      name: 'Dual Context Distill',
      benefitTemplate: 'Choose 2 of 3 Attention Mythic cards to add to your deck.',
      tradeoffText: 'Lose 16 Max HP; infect Virus "OOM Overflow Virus" (Hand Limit -2, default 10→8)',
      outcomeTemplate: '2 Attention Mythics distilled, -16 Max HP & infected "OOM Overflow Virus".',
    },
    a3_streaming_cache: {
      name: 'Streaming Cache',
      benefitTemplate: 'Start of turn: add a live Mirror card copying the last card you played; it Archives automatically at end of turn.',
      tradeoffText: 'Lose 8 Max HP; infect Virus "First-Frame Lag Worm" (T1 draw -1)',
      outcomeTemplate: 'Equipped "Streaming Cache" (-8 Max HP) & infected "First-Frame Lag Worm".',
    },
    // 3. FOSS-89 (9)
    f1_hackathon: {
      name: 'Open Hackathon',
      benefitTemplate: '+30 Gold whenever entering an Event node, plus 1 free Market purge.',
      outcomeTemplate: 'Equipped "Open Hackathon"!',
    },
    f1_git_fork: {
      name: 'Git Fork Copy',
      benefitTemplate: 'Choose 1 non-Mythic card in your deck and add a Refined (+) copy with permanent -1 cost.',
      outcomeTemplate: 'Forked a Refined (-1 cost) copy into your deck!',
    },
    f1_code_review: {
      name: 'Merge Code Review',
      benefitTemplate: 'Whenever a card is added that matches a name already in your deck, auto-Refine (+) it & gain +20 Gold.',
      outcomeTemplate: 'Equipped "Merge Code Review"!',
    },
    f2_pr_storm: {
      name: 'PR Merge Storm',
      benefitTemplate: 'Until you win 4 battles: shuffle 2 temporary Refined+ Rare/Epic Attacks (Archive, -1 cost) at battle start.',
      tradeoffText: 'While active: also shuffle 1 temporary "Rate-Limit Lock"',
      outcomeTemplate: 'Equipped "PR Merge Storm" (4 wins remaining).',
    },
    f2_gpl_copyleft: {
      name: 'GPL Copyleft',
      benefitTemplate: 'Start of turn: randomly set 1 hand card to 0 cost this turn.',
      tradeoffText: 'Max 3 cards played per turn',
      outcomeTemplate: 'Equipped "Copyleft Protocol"!',
    },
    f2_merge_conflict: {
      name: 'Merge Conflict',
      benefitTemplate: 'Immediately gain pre-Refined (+) Epic/Legendary class card "{card}".',
      tradeoffText: 'Lose 6 Max HP and 60 Gold',
      outcomeTemplate: 'Force-merged "{card}"! -6 Max HP and -60 Gold.',
    },
    f3_crowdfund: {
      name: 'Crowdfund Engine',
      benefitTemplate: 'Reward card resampling is free, and combat victories grant +25 extra Gold.',
      tradeoffText: '-10 Max HP; infect Virus "Zero-Sum Skip Lock" (skip = 0G)',
      outcomeTemplate: 'Equipped "Crowdfund Engine" (-10 Max HP) & infected "Zero-Sum Skip Lock".',
    },
    f3_open_mythic: {
      name: 'Fork Codex',
      benefitTemplate: 'Choose 1 of 2 FOSS Mythic cards (auto-Refined+) to add to your deck, and gain +60 Gold.',
      tradeoffText: 'Infect Virus "Open Revenue Cut" (battle Gold rewards -50%)',
      outcomeTemplate: 'Refined Mythic added with +60 Gold; infected "Open Revenue Cut".',
    },
    f3_compute_tithe: {
      name: 'Compute Tithe',
      benefitTemplate: 'All card rewards use Boss-tier odds and grant +1 free resample.',
      tradeoffText: 'Cannot skip rewards; each new card added costs 5 HP (min 1)',
      outcomeTemplate: 'Equipped "Compute Tithe"!',
    },
    // 4. BACKPROP-86 (9)
    b1_error_backprop: {
      name: 'Error Backprop',
      benefitTemplate: 'Every 5 actual HP lost in combat grants +1 Compute and draws 1 card (next turn if enemy turn; max 2/turn).',
      outcomeTemplate: 'Equipped "Error Backprop"!',
    },
    b1_last_relay: {
      name: 'Cache Replay',
      benefitTemplate: 'First card Archived each turn draws 1 card; on reshuffle, recover 1 card from Archive to hand (-1 cost this turn).',
      outcomeTemplate: 'Equipped "Cache Replay"!',
    },
    b1_momentum: {
      name: 'Momentum Optimizer',
      benefitTemplate: 'The 3rd card you play each turn costs -1 Compute (min 0) and draws 1 extra card.',
      outcomeTemplate: 'Equipped "Momentum Optimizer"!',
    },
    b2_overflow_nuke: {
      name: 'Overflow Matrix',
      benefitTemplate: 'Drawing while hand is full deals 6 damage to all enemies per overflowed card.',
      tradeoffText: 'Hand Limit -4 (default 10→6)',
      outcomeTemplate: 'Equipped "Overflow Matrix"!',
    },
    b2_loss_inversion: {
      name: 'Loss Inversion',
      benefitTemplate: 'Until you win 5 battles: first time HP ≤70% each fight, hand costs 0 (next turn if enemy turn) & Freeze(2) all enemies.',
      tradeoffText: 'While active: lose 5 HP at battle start (ignores Armor, min 1)',
      outcomeTemplate: 'Equipped "Loss Inversion" (5 wins remaining).',
    },
    b2_gradient_revenge: {
      name: 'Gradient Revenge',
      benefitTemplate: 'Each enemy hit (even blocked) adds 1 Error; next Attack consumes all for +6 dmg each & 1 random element.',
      tradeoffText: '1st card played each turn costs +1 Compute',
      outcomeTemplate: 'Equipped "Gradient Revenge"!',
    },
    b3_checkpoint_restore: {
      name: 'Retry Snapshot',
      benefitTemplate: 'Start each battle with +1 Guardrail while unused; once per run on defeat, restore to before entry and retry that node.',
      tradeoffText: 'Win Gold -15% while unused; winning a retry permanently costs -6 Max HP',
      outcomeTemplate: 'Retry Snapshot armed (+1 Turn 1 Guardrail)!',
    },
    b3_biphasic_lr: {
      name: 'Biphasic LR',
      benefitTemplate: 'Odd turns: +1 max Compute & +25% Attack dmg. Even turns: retain 100% Armor.',
      tradeoffText: 'Even turns: -1 max Compute (min 1)',
      outcomeTemplate: 'Equipped "Biphasic LR"!',
    },
    b3_overfit_zero: {
      name: 'Zero-Shot Overfit',
      benefitTemplate: 'Choose 1 of 2 Backprop Mythic cards (auto-Refined+) with permanent -1 cost (min 0).',
      tradeoffText: 'Infect Virus "Overfit Shackle" (draw -1 on Turns 1 & 2)',
      outcomeTemplate: 'Refined discounted Mythic added & infected "Overfit Shackle".',
    },
    // 5. ALPHAGO-16 (9)
    g1_thick_shape: {
      name: 'Thick Shape',
      benefitTemplate: 'Start Turn 1 with +6 Armor; retain up to 8 Armor at end of every turn.',
      outcomeTemplate: 'Equipped "Thick Shape"!',
    },
    g1_atari: {
      name: 'Atari',
      benefitTemplate: 'Once per enemy per battle, dropping below 50% HP immediately Stuns and applies Exposed(2).',
      outcomeTemplate: 'Equipped "Atari"!',
    },
    g1_spirit_stone: {
      name: 'Spirit Stone',
      benefitTemplate: 'Choose 1 non-Mythic card in your deck to permanently Refine (+) and attach Mirror Spawn (1st play spawns a 0-cost Archive mirror).',
      outcomeTemplate: 'Chosen card Refined (+) and stamped with Mirror Spawn!',
    },
    g2_map_mcts: {
      name: 'MCTS Map Reroll',
      benefitTemplate: 'Gain +40 Gold immediately and unlock 2 manual "Reroll Map" charges.',
      tradeoffText: 'Each manual reroll permanently boosts Elite max HP +6%',
      outcomeTemplate: 'Gained +40 Gold and unlocked 2 manual map rerolls!',
    },
    g2_handicap: {
      name: 'Handicap Capture',
      benefitTemplate: 'T1 +1 Guardrail; single-target attacks steal up to 6 Armor (or +4 Armor if target has none).',
      tradeoffText: 'Cannot play Attack cards on Turn 1',
      outcomeTemplate: 'Equipped "Handicap Capture"!',
    },
    g2_tenuki: {
      name: 'Tenuki',
      benefitTemplate: '1/battle button "Tenuki" (before playing any card this turn): end turn immediately; next turn +2 Compute, +2 draw & 1st card triggers twice.',
      tradeoffText: 'Only usable with 0 cards played this turn; enemies act normally',
      outcomeTemplate: 'Equipped "Tenuki Switch"!',
    },
    g3_ko_takeback: {
      name: 'Ko Takeback',
      benefitTemplate: '1/battle button "Undo Turn": roll back battle to the start of the current turn and gain +1 Compute this turn.',
      tradeoffText: 'All Open Market prices permanently +15%',
      outcomeTemplate: 'Equipped "Ko Takeback Mirror" (+15% Market prices).',
    },
    g3_titan_go: {
      name: 'Dragon Slayer',
      benefitTemplate: 'Each kill grants +2 Max HP & +2 HP; reach target kills (Act 1/2/3: 8/6/4) for +1 permanent max Compute.',
      tradeoffText: 'Permanent: enemies start with +6 Armor (and T1 draw -1 until target)',
      outcomeTemplate: 'Equipped "Dragon Slayer Seal" (+6 enemy start Armor remains permanent)!',
    },
    g3_shusaku_scroll: {
      name: 'Shusaku Scroll',
      benefitTemplate: 'Gain both Go Mythics ("Move 37: Divine Play" + "Monte Carlo Foresight").',
      tradeoffText: 'Lose 8 Max HP; both cards permanently cost +1 Compute',
      outcomeTemplate: 'Both Go Mythics added (+1 cost) and -8 Max HP.',
    },
    // 6. SCALING-20 (9)
    s1_scale_shift: {
      name: 'Scale Gain',
      benefitTemplate: 'Cards with original base cost ≥2 deal +35% damage and grant +35% Armor (rounded down).',
      outcomeTemplate: 'Equipped "Scale Gain Rig"!',
    },
    s1_relu_gate: {
      name: 'ReLU Gate',
      benefitTemplate: 'After dealing ≥25 damage in a turn, your next Attack this turn triggers twice (max 1/turn).',
      outcomeTemplate: 'Equipped "ReLU Gate"!',
    },
    s1_moore: {
      name: 'Moore Law',
      benefitTemplate: 'On turns 2/4/6+, your first Attack deals +50%/+100%/+200% damage (+200% every even turn after 6).',
      outcomeTemplate: 'Equipped "Moore Law Coil"!',
    },
    s2_overparam: {
      name: 'Overparameterize',
      benefitTemplate: 'Duplicate every non-token, non-status, non-gift card in deck (keeping Refines) & +1 max Compute.',
      tradeoffText: 'Lose 10 Max HP; draw -1 card on Turn 1 & larger deck dilutes draws',
      outcomeTemplate: 'Deck doubled and "Overparam Core" equipped (-10 Max HP, T1 draw -1).',
    },
    s2_fp4_blood: {
      name: 'INT4 Blood Quant',
      benefitTemplate: 'All cards with original base cost ≥2 (incl. future gains) have base cost compressed to 1.',
      tradeoffText: 'Playing an original base cost ≥2 card costs 3 HP (min 1)',
      outcomeTemplate: 'Equipped "INT4 Blood Quant"!',
    },
    s2_supercluster_sprint: {
      name: 'Cluster Sprint',
      benefitTemplate: 'Until you win 5 battles: +2 max Compute and +1 base draw per turn.',
      tradeoffText: 'While active: all enemies start with +4 Overclock',
      outcomeTemplate: 'Equipped "Cluster Sprint" (5 wins remaining).',
    },
    s3_scaling_law_pact: {
      name: 'Scaling Law Core',
      benefitTemplate: '+1 max Compute & +1 Turn 1 draw for every 12 cards in your deck.',
      tradeoffText: 'Infect Virus "Cold-Start Throttle" (+1 Rate-Limit Lock in Discard)',
      outcomeTemplate: 'Equipped "Scaling Law Core" & infected "Cold-Start Throttle".',
    },
    s3_emergence_phase: {
      name: 'Emergence Phase',
      benefitTemplate: 'Every 12th card played this battle sets hand to 0-cost, draws to Hand Limit (default 10) & deals 35 piercing AoE.',
      tradeoffText: 'End of a triggered turn (if battle continues): lose 8 HP (min 1)',
      outcomeTemplate: 'Equipped "Emergence Phase"!',
    },
    s3_pretrain_lock: {
      name: 'Pretrain Lock',
      benefitTemplate: 'Choose 1 of 2 Scaling Mythic cards and grant System (starts in opening hand, keeps original cost).',
      tradeoffText: 'Lose 10 Max HP; infect Virus "First-Frame Lag Worm" (T1 draw -1)',
      outcomeTemplate: 'Mythic locked as System, -10 Max HP & infected "First-Frame Lag Worm".',
    },
  },
};
