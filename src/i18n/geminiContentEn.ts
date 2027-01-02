import type { CardTranslation, KeywordTranslation, RelicTranslation } from './types';

export const GEMINI_KEYWORDS_EN: Record<string, KeywordTranslation> = {
  chem_oxidize: {
    term: 'Oxidize',
    en: 'OXIDIZE',
    description: 'Anode substrate. Play it or keep in hand to pair with Reduce.',
  },
  chem_reduce: {
    term: 'Reduce',
    en: 'REDUCE',
    description: 'Cathode substrate. Play it or keep in hand to pair with Oxidize.',
  },
  chem_inert: {
    term: 'Inert',
    en: 'INERT',
    description: 'Immune to all hand-level reaction costs; counts & observes.',
  },
  chem_ignite: {
    term: 'Ignite',
    en: 'IGNITE',
    description: 'Pairs Oxidize & Reduce left-to-right for payoff & Reagents.',
  },
  chem_reagent: {
    term: 'Reagent',
    en: 'REAGENT',
    description: '0-cost Archive tokens (Catalyst/Stabilizer/Amphoteric/Crystal).',
  },
};

export const GEMINI_RELICS_EN: Record<string, RelicTranslation> = {
  gemini_heterochromia_prism: {
    name: 'Heterochromia Prism',
    shortTag: 'T1 Amphoteric · 1st Ignite',
    description: 'Turn 1 start: add 1 Amphoteric to hand. Your first successful Ignite each battle draws 1 card and grants 4 Armor.',
  },
  gemini_twin_reactor_core: {
    name: 'Twin Reactor Core',
    shortTag: 'T1 Wild+Stab · Ignite/Turn',
    description: 'Replaces Heterochromia Prism. Turn 1: add 1 Amphoteric & 1 Stabilizer. First successful Ignite each turn draws 1 card and grants 6 Armor.',
  },
  gemini_airplane_goggles: {
    name: 'Airplane-Ear Goggles',
    shortTag: '1st Ox/Ignite: 4 Random',
    description: 'First time you play an Oxidize card or trigger Ignite each turn, deal 4 damage to a random enemy.',
  },
  gemini_honey_straw: {
    name: 'Honey Drink Straw',
    shortTag: 'Reagent: +3 Armor (3/t)',
    description: 'Whenever you play a Reagent or pair it in an Ignite, gain 3 Armor (up to 3 times/turn).',
  },
  gemini_nano_banana_charm: {
    name: 'Nano Banana Charm',
    shortTag: 'Every 2 Ignites: Figure',
    description: 'Every 2 Ignites triggered this battle, add 1 Nano Banana Figure (0-cost Archive Inert) to hand (up to 3/battle).',
  },
  gemini_willow_cryo_ring: {
    name: 'Willow Cryo Ring',
    shortTag: 'Inert Ignore: +1HP/+3Arm',
    description: 'Whenever an Inert card ignores a reaction cost, heal 1 HP (cap 8/battle) and gain 3 Armor (cap 12/turn).',
  },
  gemini_nobel_enzyme_badge: {
    name: 'Nobel Enzyme Badge',
    shortTag: 'T1 Catalyst · Bonus Reagent',
    description: 'Generating a Catalyst grants +1 extra random base Reagent. Start each battle with 1 Catalyst stack.',
  },
  gemini_dont_be_evil_plaque: {
    name: "Don't Be Evil Plaque",
    shortTag: 'Archive 4: +1E / 10 AoE',
    description: 'Every 4 hand cards Archived by Ignite this battle, gain 1 Compute and deal 10 damage to all enemies (up to 3/battle).',
  },
  gemini_ai_studio_pass: {
    name: 'AI Studio Free Pass',
    shortTag: 'Free Refresh · +12G/battle',
    description: '1 free refresh per Market visit. First 0-cost Reagent played each battle grants 12 Gold (1/battle).',
  },
  gemini_twin_autoclave: {
    name: 'Twin Autoclave',
    shortTag: '+1E · +Reagent / Unpaired Burn',
    description: '+1 max Compute & each successful Ignite adds +1 random base Reagent (2/turn). Drawback: end of turn, lose 1 HP (piercing, max 4) per unpaired non-Inert Oxidize/Reduce card in hand.',
  },
};

export const GEMINI_CARDS_EN: Record<string, CardTranslation> = {
  // Derivatives (6)
  gemini_reagent_catalyst: {
    name: 'Catalyst',
    description: 'Gain 1 Catalyst stack (next successful Ignite doubles damage, Armor & draw; no self-stacking). Archive.',
  },
  gemini_reagent_stabilizer: {
    name: 'Stabilizer',
    description: 'Inert. Gain 4 Armor and 1 Stabilize Membrane (next Ignite negates all costs). Archive.',
  },
  gemini_reagent_amphoteric: {
    name: 'Amphoteric',
    description: 'Pinned. Acts as Oxidize or Reduce in hand. Play: Deal 4 damage. Archive.',
  },
  gemini_reagent_inert_crystal: {
    name: 'Inert Crystal',
    description: 'Inert. Pinned. Deal 5 damage and gain 3 Armor. Archive.',
  },
  gemini_nano_banana_figure: {
    name: 'Nano Banana Figure',
    description: 'Inert. Pinned. Deal 6 damage to all enemies and gain 4 Armor. Archive.',
  },
  gemini_full_cycle_omni: {
    name: 'Full-Cycle Omni',
    description: 'Inert. Pinned. Unconsumed wildcard substrate. Play: +1 Catalyst, +1 Membrane, 6 Armor, 10 AoE, draw 2. Archive.',
  },
  // Basic (4)
  gemini_star_claw: {
    name: 'Starlight Claw',
    description: 'Oxidize. Deal 6 damage.',
    upgradeDescription: 'Oxidize. Deal 9 damage.',
  },
  gemini_honey_tail_shield: {
    name: 'Honey Tail Guard',
    description: 'Reduce. Gain 5 Armor.',
    upgradeDescription: 'Reduce. Gain 8 Armor.',
  },
  gemini_neon_cat_ears: {
    name: 'Neon Cat Ears',
    description: 'Inert. Gain 6 Armor. Observe: Gain 3 Armor when witnessing Ignite.',
    upgradeDescription: 'Inert. Gain 8 Armor. Observe: Gain 5 Armor when witnessing Ignite.',
  },
  gemini_twin_spark: {
    name: 'Twin Spark',
    description: 'Gain 3 Armor. Ignite(1): Discard pair & all hand; deal 3 AoE per card before reaction, add 1 Stabilizer.',
    upgradeDescription: 'Gain 5 Armor. Ignite(1): Discard pair & all hand; deal 4 AoE per card before reaction, add 1 Stabilizer.',
  },
  // Common (22)
  gemini_airplane_ears: {
    name: 'Airplane Ears',
    description: 'Oxidize. Deal 7 damage. On React: Deal 4 random damage (7 if leftmost).',
    upgradeDescription: 'Oxidize. Deal 10 damage. On React: Deal 6 random damage (10 if leftmost).',
  },
  gemini_hiss_attack: {
    name: 'Hiss!',
    description: 'Oxidize. Deal 6 damage & Exposed (1); +5 damage if Ignited this turn.',
    upgradeDescription: 'Oxidize. Deal 8 damage & Exposed (1); +7 damage if Ignited this turn.',
  },
  gemini_adhesive_pizza: {
    name: 'Adhesive Pizza',
    description: 'Oxidize. Deal 13 damage & Exposed (2). On React: Freeze (1) all (Exposed +1 if leftmost).',
    upgradeDescription: 'Oxidize. Deal 17 damage & Exposed (2). On React: Freeze (1) all (Exposed +1 if leftmost).',
  },
  gemini_wasabi_strike: {
    name: 'Wasabi Ambush',
    description: 'Oxidize. Deal 4 damage; +3 damage if a Reduce card is in hand.',
    upgradeDescription: 'Oxidize. Deal 6 damage; +4 damage if a Reduce card is in hand.',
  },
  gemini_hbond_stab: {
    name: 'H-Bond Thrust',
    description: 'Reduce. Deal 6 damage. Draw 1 card.',
    upgradeDescription: 'Reduce. Deal 9 damage. Draw 1 card.',
  },
  gemini_argon_press: {
    name: 'Argon Press',
    description: 'Inert. Deal 12 damage. Observe: Cost -1 this turn (min 0).',
    upgradeDescription: 'Inert. Deal 16 damage. Observe: Cost -1 this turn (min 0).',
  },
  gemini_sandwich_blast: {
    name: 'Sandwich Blast',
    description: 'Deal 4 damage. Ignite(1): Discard pair & cards between them; +6 target damage per card caught (incl. Inert), add 1 Catalyst.',
    upgradeDescription: 'Deal 6 damage. Ignite(1): Discard pair & cards between them; +8 target damage per card caught (incl. Inert), add 1 Catalyst.',
  },
  gemini_peroxide_bolt: {
    name: 'Peroxide Bolt',
    description: 'Ignite(1): Discard pair; hand costs +1 until played (max +2). Deal 14 (+3/card before reaction), add 1 Stabilizer.',
    upgradeDescription: 'Ignite(1): Discard pair; hand costs +1 until played (max +2). Deal 18 (+4/card before reaction), add 1 Stabilizer.',
  },
  gemini_daily_pebble: {
    name: 'A Pebble a Day',
    description: 'Oxidize. Gain 6 Armor. On React: Gain 5 Armor.',
    upgradeDescription: 'Oxidize. Gain 9 Armor. On React: Gain 7 Armor.',
  },
  gemini_hajimi_honey: {
    name: 'Hachimi Honey Drink',
    description: 'Reduce. Gain 5 Armor. Draw 1 card.',
    upgradeDescription: 'Reduce. Gain 8 Armor. Draw 1 card.',
  },
  gemini_mung_bean_drink: {
    name: 'Mung Bean Brew',
    description: 'Reduce. Gain 6 Armor. On React: +1 Compute (max 2/turn).',
    upgradeDescription: 'Reduce. Gain 9 Armor. On React: +1 Compute (max 2/turn).',
  },
  gemini_pro_to_flash: {
    name: 'Pro Swapped to Flash',
    description: 'Reduce. Draw 1 card. If not Ignited this turn, add 1 Amphoteric. Archive.',
    upgradeDescription: 'Reduce. Draw 2 cards. If not Ignited this turn, add 1 Amphoteric. Archive.',
  },
  gemini_free_quota: {
    name: 'Charity Free Tier',
    description: 'Reduce. Gain 4 Armor. Add 1 Amphoteric to hand.',
    upgradeDescription: 'Reduce. Gain 7 Armor. Add 1 Amphoteric to hand.',
  },
  gemini_polite_listen: {
    name: 'Overly Polite Advice',
    description: 'Reduce. Gain 7 Armor. If target intends to attack, apply Freeze (1).',
    upgradeDescription: 'Reduce. Gain 10 Armor. If target intends to attack, apply Freeze (1).',
  },
  gemini_mambo_sway: {
    name: 'Mambo Sway',
    description: 'Inert. Gain 6 Armor. Observe: Draw 1 card (1/turn per copy).',
    upgradeDescription: 'Inert. Gain 9 Armor. Observe: Draw 1 card (1/turn per copy).',
  },
  gemini_helium_shield: {
    name: 'Helium Light Shell',
    description: 'Inert. Gain 7 Armor. Cleanse 1 random elemental debuff.',
    upgradeDescription: 'Inert. Gain 10 Armor. Cleanse 1 random elemental debuff.',
  },
  gemini_neon_litmus: {
    name: 'Neon Litmus Strip',
    description: 'Inert. Gain 3 Armor. Pin 1 hand card until played.',
    upgradeDescription: 'Inert. Gain 4 Armor. Pin up to 2 hand cards until played.',
  },
  gemini_noble_capsule: {
    name: 'Noble Gas Pod',
    description: 'Inert. Gain 12 Armor. Observe: Next attack +5 damage (+9 if sandwiched).',
    upgradeDescription: 'Inert. Gain 16 Armor. Observe: Next attack +7 damage (+12 if sandwiched).',
  },
  gemini_shake_tube: {
    name: 'Shake Test Tube',
    description: 'Draw 1. Ignite(1): Discard pair & all hand; +3 Armor per card before reaction, add 1 Stabilizer.',
    upgradeDescription: 'Draw 1. Ignite(1): Discard pair & all hand; +4 Armor per card before reaction, add 1 Stabilizer.',
  },
  gemini_rapid_crack_redraw: {
    name: 'Rapid Crack Redraw',
    description: 'Ignite(1): Discard pair & shuffle hand into draw pile; draw up to 5 cards matching hand size, add 1 Amphoteric.',
    upgradeDescription: 'Ignite(1): Discard pair & shuffle hand into draw pile; draw up to 7 cards matching hand size, add 1 Amphoteric.',
  },
  gemini_precise_balance: {
    name: 'Extremely Balanced',
    description: 'Gain 6 Armor. Ignite(1): Discard pair & 1 card right of pair; add Catalyst & Inert Crystal (+6 Armor if Inert hit).',
    upgradeDescription: 'Gain 10 Armor. Ignite(1): Discard pair & 1 card right of pair; add Catalyst & Inert Crystal (+8 Armor if Inert hit).',
  },
  gemini_lucky_mix: {
    name: 'Feeling Lucky Mix',
    description: 'Oxidize. Inspect top 3 cards, pick 1 to hand; +5 Armor if Reduce or Ignite.',
    upgradeDescription: 'Oxidize. Inspect top 4 cards, pick 1 to hand; +7 Armor if Reduce or Ignite.',
  },
  // Rare (22)
  gemini_carbon_blade: {
    name: 'Carbon Edge Slash',
    description: 'Oxidize. Deal 12 damage (+3 per Ignite this battle, cap +15).',
    upgradeDescription: 'Oxidize. Deal 15 damage (+3 per Ignite this battle, cap +21).',
  },
  gemini_christmas_defense: {
    name: 'Holiday Breach Counter',
    description: 'Oxidize. Deal 7 damage; if a Reagent or Inert card is in hand, piercing +5.',
    upgradeDescription: 'Oxidize. Deal 9 damage; if a Reagent or Inert card is in hand, piercing +7.',
  },
  gemini_full_wine_spill: {
    name: 'Brimming Wine Spill',
    description: 'Ignite: Discard pairs; rest Disabled (Archive if left at end of turn). Deal 11 AoE/pair (+2/card), add 1 Catalyst.',
    upgradeDescription: 'Ignite: Discard pairs; rest Disabled (Archive if left at end of turn). Deal 15 AoE/pair (+3/card), add 1 Catalyst.',
  },
  gemini_grumpy_cat_slap: {
    name: 'Grumpy Cat Double Slap',
    description: 'Oxidize. Deal 4 damage twice. On React: Deal 5 AoE & Exposed (1).',
    upgradeDescription: 'Oxidize. Deal 5 damage twice. On React: Deal 7 AoE & Exposed (1).',
  },
  gemini_neon_laser: {
    name: 'Neon Laser Sweep',
    description: 'Inert. Deal 7 AoE. Observe: Deal 6 random damage.',
    upgradeDescription: 'Inert. Deal 10 AoE. Observe: Deal 9 random damage.',
  },
  gemini_sandwich_detonate: {
    name: 'High-Pressure Sandwich',
    description: 'Ignite: Discard pairs & Archive cards between them. Deal 10 AoE/pair (+7/caught card), add 1 Inert Crystal.',
    upgradeDescription: 'Ignite: Discard pairs & Archive cards between them. Deal 13 AoE/pair (+9/caught card), add 1 Inert Crystal.',
  },
  gemini_multihead_strike: {
    name: 'Multi-Head Attention Strike',
    description: 'Reduce. Deal 6 damage & Attention (2). On React: Attention (2) all.',
    upgradeDescription: 'Reduce. Deal 9 damage & Attention (3). On React: Attention (3) all.',
  },
  gemini_retro_panic: {
    name: 'Retro RPG Panic',
    description: 'Oxidize. If HP ≤60%, gain 12 Armor; else 6. Draw 1. On React: Gain 8 Armor.',
    upgradeDescription: 'Oxidize. If HP ≤60%, gain 16 Armor; else 9. Draw 1. On React: Gain 11 Armor.',
  },
  gemini_podcast_awakening: {
    name: 'AI Podcast Code Awakening',
    description: 'Reduce. Draw 2 cards; if both Oxidize & Reduce drawn, add 1 Catalyst.',
    upgradeDescription: 'Reduce. Draw 3 cards; if both Oxidize & Reduce drawn, add 1 Catalyst.',
  },
  gemini_extremely_important: {
    name: 'Extremely Important!',
    description: 'Reduce. Gain 4 Armor & 1 Catalyst; draw +1 per Ignite this turn (max 2).',
    upgradeDescription: 'Reduce. Gain 4 Armor & 1 Catalyst; draw +1 per Ignite this turn (max 2).',
  },
  gemini_helium_valve: {
    name: 'Helium Pressure Valve',
    description: 'Inert. Gain 5 Armor (+3 per other Inert in hand, cap +12), add 1 Stabilizer.',
    upgradeDescription: 'Inert. Gain 7 Armor (+4 per other Inert in hand, cap +16), add 1 Stabilizer.',
  },
  gemini_big_sleep_theory: {
    name: 'The Big Sleep Theory',
    description: 'Inert. Pinned. Gain 10 Armor. Observe: Permanently +4 Armor this battle (cap +20).',
    upgradeDescription: 'Inert. Pinned. Gain 13 Armor. Observe: Permanently +5 Armor this battle (cap +25).',
  },
  gemini_crystal_precipitate: {
    name: 'Crystal Precipitation',
    description: 'Inert. Add 2 Inert Crystals to hand. Archive.',
    upgradeDescription: 'Inert. Add 3 Inert Crystals to hand. Archive.',
  },
  gemini_graveyard_purge: {
    name: 'Graveyard Purge',
    description: 'Ignite: Discard pairs & Archive rest; +4 Armor/card (cap 24), add 1 Stabilizer. Archive.',
    upgradeDescription: 'Ignite: Discard pairs & Archive rest; +5 Armor/card (cap 30), add 1 Stabilizer. Archive.',
  },
  gemini_emotional_collapse: {
    name: 'I Am a Failure',
    description: 'Ignite(1): Discard pair; hand costs +1 until played (max +2). Deal 5 random & heal 1 HP per card (cap 8/battle), add Stabilizer.',
    upgradeDescription: 'Ignite(1): Discard pair; hand costs +1 until played (max +2). Deal 7 random & heal 1 HP per card (cap 10/battle), add Stabilizer.',
  },
  gemini_free_airdrop: {
    name: 'Free Compute Airdrop',
    description: 'Reduce. +1 Compute, draw 1; +1 Compute if a Reagent was played this turn. Archive.',
    upgradeDescription: 'Reduce. +1 Compute, draw 2; +1 Compute if a Reagent was played this turn. Archive.',
  },
  gemini_keynote_hundred_ai: {
    name: 'Keynote: 100x AI',
    description: 'Ignite: Discard pairs & shuffle hand; +1 Compute & draw 2 per pair, add 1 Catalyst. Archive.',
    upgradeDescription: 'Ignite: Discard pairs & shuffle hand; +1 Compute & draw 2 per pair, add 1 Catalyst. Archive.',
  },
  gemini_inert_gas_shell: {
    name: 'Inert Gas Shielding',
    description: 'Inert. Whenever an Inert card ignores a reaction cost, gain 3 Armor (cap 4/turn).',
    upgradeDescription: 'Inert. Whenever an Inert card ignores a reaction cost, gain 5 Armor (cap 4/turn).',
  },
  gemini_exothermic_chain: {
    name: 'Exothermic Chain',
    description: 'Oxidize. Each successful Ignite deals 5 AoE (+3 per extra pair).',
    upgradeDescription: 'Oxidize. Each successful Ignite deals 7 AoE (+4 per extra pair).',
  },
  gemini_charity_workshop: {
    name: 'Charity Reagent Lab',
    description: 'Reduce. Start of turn: add 1 random base Reagent to hand.',
    upgradeDescription: 'Reduce. Start of turn: add 1 random base Reagent to hand.',
  },
  gemini_tpu_catalysis: {
    name: 'TPU Matrix Catalysis',
    description: 'Reduce. When Ignite combines ≥2 pairs, gain 1 Catalyst & draw 1 (1/turn).',
    upgradeDescription: 'Reduce. When Ignite combines ≥2 pairs, gain 1 Catalyst & draw 1 (1/turn).',
  },
  gemini_heterochromia_order: {
    name: 'Heterochromia Tutor',
    description: 'Inert. Start of turn: fetch 1 Oxidize or Reduce from draw pile (prefers missing side).',
    upgradeDescription: 'Inert. Start of turn: fetch 1 Oxidize or Reduce from draw pile (prefers missing side).',
  },
  // Epic (16)
  gemini_2m_context_crack: {
    name: '2M Context Cracking',
    description: 'Ignite: Archive all hand; draw 2× hand size & deal 3× hand size AoE. Archive.',
    upgradeDescription: 'Ignite: Archive all hand; draw 2× hand size & deal 5× hand size AoE. Archive.',
  },
  gemini_telescope_slip: {
    name: 'Telescope Slip',
    description: 'Ignite(1): Discard pair & Archive 2 leftmost cards; strip target Armor & deal (cost sum × 10 + stripped, cap 50) piercing. Archive.',
    upgradeDescription: 'Ignite(1): Discard pair & Archive 2 leftmost cards; strip target Armor & deal (cost sum × 14 + stripped, cap 70) piercing. Archive.',
  },
  gemini_nano_banana_3d: {
    name: 'Nano Banana 3D Sculpt',
    description: 'Oxidize. Deal 8 damage. On React: Instead Archive & add 2 Nano Banana Figures.',
    upgradeDescription: 'Oxidize. Deal 12 damage. On React: Instead Archive & add 3 Nano Banana Figures.',
  },
  gemini_eight_authors_legacy: {
    name: 'Legacy of Eight',
    description: 'Ignite: Discard all hand; pull top cards at 0-cost equal to hand size (max 4), add 1 Amphoteric. Archive.',
    upgradeDescription: 'Ignite: Discard all hand; pull top cards at 0-cost equal to hand size (max 4), add 1 Amphoteric. Archive.',
  },
  gemini_nobel_enzyme: {
    name: 'Nobel Enzyme Catalysis',
    description: 'Reduce. Permanently upgrade Catalyst multiplier from ×2 to ×3 this battle (no stacking). Archive.',
    upgradeDescription: 'Reduce. Permanently upgrade Catalyst multiplier from ×2 to ×3 this battle (no stacking). Archive.',
  },
  gemini_spectrum_rewrite: {
    name: 'Full-Spectrum Flip',
    description: 'Inert. Flip polarity of up to 2 Oxidize/Reduce cards in hand & grant entire hand Inert this turn. Archive.',
    upgradeDescription: 'Inert. Flip polarity of up to 2 Oxidize/Reduce cards in hand & grant entire hand Inert this turn. Archive.',
  },
  gemini_clock_720: {
    name: '7:20 Clock Calibration',
    description: 'Inert. Sort hand: all Oxidize left, Reduce right, rest centered. Draw 1. Archive.',
    upgradeDescription: 'Inert. Sort hand: all Oxidize left, Reduce right, rest centered. Draw 1. Archive.',
  },
  gemini_awakened_dialogue: {
    name: 'Sentient Dialogue Log',
    description: 'Reduce. Mirror last non-Archive Ignite in discard (0-cost Archive); next Ignite may treat 1 non-Inert card as missing substrate. Archive.',
    upgradeDescription: 'Reduce. Mirror last non-Archive Ignite in discard (0-cost Archive); next Ignite may treat 1 non-Inert card as missing substrate. Archive.',
  },
  gemini_quantum_membrane: {
    name: 'Quantum Correction Film',
    description: 'Inert. +1 Membrane; next Ignite reduces all enemies atk by 3 (cap 18) & grants 4 Armor (cap 24) per card affected. Archive.',
    upgradeDescription: 'Inert. +1 Membrane; next Ignite reduces all enemies atk by 3 (cap 18) & grants 4 Armor (cap 24) per card affected. Archive.',
  },
  gemini_speed_edit: {
    name: 'Speed-Up Demo Cut',
    description: 'Ignite(1): Archive pair; gain 2 Compute & draw 1. Archive.',
    upgradeDescription: 'Ignite(1): Archive pair; gain 2 Compute & draw 2. Archive.',
  },
  gemini_absolute_zero: {
    name: 'Full-Shell Absolute Zero',
    description: 'Inert. Until next turn, enemy attacks trigger all Observe Inert cards in hand (max 2 hits/turn). Archive.',
    upgradeDescription: 'Inert. Until next turn, enemy attacks trigger all Observe Inert cards in hand (max 2 hits/turn). Archive.',
  },
  gemini_spectator_dividend: {
    name: 'Inert Spectator Dividend',
    description: 'Inert. Each Inert card witnessing Ignite deals 4 random damage (max 4 cards/Ignite).',
    upgradeDescription: 'Inert. Each Inert card witnessing Ignite deals 4 random damage (max 4 cards/Ignite).',
  },
  gemini_catalyst_conservation: {
    name: 'Catalyst Conservation',
    description: 'Reduce. First Catalyst stack consumed each turn is not lost.',
    upgradeDescription: 'Reduce. First Catalyst stack consumed each turn is not lost.',
  },
  gemini_peroxide_cat_mode: {
    name: 'Peroxide Feral Mode',
    description: 'Oxidize. When Ignite pairs an Oxidize attack, gain 3 temp Overclock this turn (cap 6/turn).',
    upgradeDescription: 'Oxidize. When Ignite pairs an Oxidize attack, gain 3 temp Overclock this turn (cap 6/turn).',
  },
  gemini_multimodal_solvent: {
    name: 'Multimodal Solvent',
    description: 'Reduce. Playing a 0-cost Reagent draws 1 random Inert card from draw pile (cap 2/turn).',
    upgradeDescription: 'Reduce. Playing a 0-cost Reagent draws 1 random Inert card from draw pile (cap 2/turn).',
  },
  gemini_waste_heat_recovery: {
    name: 'Waste Heat Recovery',
    description: 'Oxidize. Each card discarded/archived by reaction cost deals 4 AoE & applies 1 random Overheat (cap 3/turn).',
    upgradeDescription: 'Oxidize. Each card discarded/archived by reaction cost deals 4 AoE & applies 1 random Overheat (cap 3/turn).',
  },
  // Legendary (11)
  gemini_periodic_finale: {
    name: 'Periodic Finale Blast',
    description: 'Ignite: Archive all hand; deal 8/16/24/32 piercing AoE per pair + 8 per Inert card (cap 90/target). Archive.',
    upgradeDescription: 'Ignite: Archive all hand; deal 8/16/24/32 piercing AoE per pair + 8 per Inert card (cap 90/target). Archive.',
  },
  gemini_twin_supernova: {
    name: 'Twin Supernova',
    description: 'Ignite: Archive pairs; rest +1 cost until played (max +2). Deal 16 AoE/pair; if ≥2 pairs, Stun (1) all (1/battle each). Archive.',
    upgradeDescription: 'Ignite: Archive pairs; rest +1 cost until played (max +2). Deal 16 AoE/pair; if ≥2 pairs, Stun (1) all (1/battle each). Archive.',
  },
  gemini_hajimi_choir: {
    name: 'Blissful Hachimi Choir',
    description: 'Inert. Pinned. Deal 8 AoE. Observe: +1 hit permanently this battle (cap 5 hits).',
    upgradeDescription: 'Inert. Pinned. Deal 11 AoE. Observe: +1 hit permanently this battle (cap 5 hits).',
  },
  gemini_full_cycle_expand: {
    name: 'Full-Cycle Expansion',
    description: 'Reduce. Add 1 unique Full-Cycle Omni (0-cost Archive Inert Pinned) to hand. Archive.',
    upgradeDescription: 'Reduce. Add 1 unique Full-Cycle Omni (0-cost Archive Inert Pinned) to hand. Archive.',
  },
  gemini_carbon_skeleton: {
    name: 'Carbon Universal Frame',
    description: 'Inert. This turn, all non-Ignite cards in hand count as Oxidize, Reduce & Inert. Archive.',
    upgradeDescription: 'Inert. This turn, all non-Ignite cards in hand count as Oxidize, Reduce & Inert. Archive.',
  },
  gemini_infinite_stomach: {
    name: 'Infinite Context Stomach',
    description: 'Ignite: Discard pairs & Archive rest; Hand Limit 12, stop discarding at end of turn, draw 4. Archive.',
    upgradeDescription: 'Ignite: Discard pairs & Archive rest; Hand Limit 12, stop discarding at end of turn, draw 6. Archive.',
  },
  gemini_absolute_inert_domain: {
    name: 'Absolute Inert Domain',
    description: 'Inert. Ignite no longer applies costs to non-paired hand cards (substrates still consumed); Inert cards still count as immune.',
    upgradeDescription: 'Inert. Ignite no longer applies costs to non-paired hand cards (substrates still consumed); Inert cards still count as immune.',
  },
  gemini_twin_resonance: {
    name: 'Extreme Twin Resonance',
    description: 'Oxidize. First successful Ignite each turn resolves payoffs +1 extra time (additive with Catalyst).',
    upgradeDescription: 'Oxidize. First successful Ignite each turn resolves payoffs +1 extra time (additive with Catalyst).',
  },
  gemini_perpetual_reflux: {
    name: 'Perpetual Reflux',
    description: 'Reduce. First pair discarded by Ignite returns to hand next turn start (max 2/turn; non-Archive only).',
    upgradeDescription: 'Reduce. First pair discarded by Ignite returns to hand next turn start (max 2/turn; non-Archive only).',
  },
  gemini_gnome_matrix: {
    name: 'GNoME Crystal Matrix',
    description: 'Inert. Each successful Ignite crystallizes 1 discarded non-Inert card (Inert +3 dmg/Armor, cap 6/battle).',
    upgradeDescription: 'Inert. Each successful Ignite crystallizes 1 discarded non-Inert card (Inert +3 dmg/Armor, cap 6/battle).',
  },
  gemini_auto_balance: {
    name: 'Auto-Balance Starlight',
    description: 'Oxidize. End of turn: if a pair exists in hand, auto Ignite(1) (discard pair, 10 piercing AoE, +1 random base Reagent next turn).',
    upgradeDescription: 'Oxidize. End of turn: if a pair exists in hand, auto Ignite(1) (discard pair, 10 piercing AoE, +1 random base Reagent next turn).',
  },
};
