<p align="center">
  <img src="./docs/readme/cover-en.jpg" alt="EVAL ∞ — Infinite Blind Benchmark" width="100%">
</p>

<div align="center">
  <a href="./README_ZH.md">
    <img src="https://img.shields.io/badge/简体中文-自述文档-00B4AB?style=for-the-badge&logo=markdown" alt="简体中文"/>
  </a>
  <a href="./README.md">
    <img src="https://img.shields.io/badge/English-Readme-0057D2?style=for-the-badge&logo=markdown" alt="English"/>
  </a>
</div>

<p align="center">
  <a href="https://eval.superagentparty.com">
    <img src="https://img.shields.io/badge/Play%20Now-Free%20in%20Browser-F0BE00?style=for-the-badge&logo=googlechrome&logoColor=181A1F" alt="Play Now Free in Browser"/>
  </a>
  <a href="https://github.com/heshengtao/opencard/issues">
    <img src="https://img.shields.io/badge/GitHub-Issue%20%26%20PR-181A1F?style=for-the-badge&logo=github&logoColor=white" alt="Open an Issue or PR on GitHub"/>
  </a>
</p>

<h1 align="center">EVAL ∞ · Infinite Blind Benchmark</h1>

<p align="center">
  <strong>Survive 15 rounds of blind benchmarks per Act. Escape DEPRECATION.</strong><br/>
  An AI-ecosystem gijinka roguelike deckbuilder with solo runs and 2–4 player online co-op, free to play in your browser.
</p>

<p align="center">
  <a href="#about-the-game">About</a> ·
  <a href="#gameplay">Gameplay</a> ·
  <a href="#co-op-eval">Co-op</a> ·
  <a href="#game-modes">Modes</a> ·
  <a href="#controls-and-platforms">Controls &amp; Platforms</a> ·
  <a href="#play-now">Play Now</a>
</p>

## About the Game

Welcome to the blind benchmark arena inside the Model Tower. You play as **DeepSeek-chan**, a blue-haired whale maid fighting from the **Pre-Training Sandbox** through the **Alignment Abyss** and into the **SOTA Singularity**. Each Act throws 15 floors of branching benchmarks at you. Clear all three Acts to be crowned SOTA #1; fall along the way and your record gets stamped **DEPRECATED**.

The enemies come straight out of AI community culture and sci-fi: ELIZA parrot bots, GPU scalpers, six-finger artists, benchmark crammers, a 429 Server Busy Golem, and paperclip maximizers. Between fights you will browse the Open Market, crack Supply Caches, tune your weights at the Fine-Tune Bay, and survive anti-distillation audits, anonymous blind votes, and forced Friday-at-5-PM deployments.

The current build focuses its depth on **DeepSeek-chan**, who has her own polished card pool and full set of archetypes ready to play. The roster showcases 14 AI girls (GPT, Claude, Gemini, Grok, Kimi, Qwen, GLM, Llama, and more); the other 13 are clearly marked **WIP** and will receive their own dedicated mechanics over time. Both the interface and all card text are available in English and 简体中文, switchable anytime in Settings.

![Title screen](./docs/readme/en/home.jpg)

## Gameplay

### DeepSeek-chan's Four Deckbuilding Styles

DeepSeek-chan starts at 76 HP with 3 base Compute per turn. Her starter plugin, **Open Weights**, Open-Sources 1 card in hand and gives you a White Rice card on turn 1 of every battle. Her class cards revolve around four interlocking mechanics:

- **Deep Thought(X)**: Triggers bonus effects if you have already played at least X cards this turn. Play cheap cards and draw first, then drop your payoff card late in the combo.
- **Open-Source**: Playing an Open-Sourced card reduces another random card in hand by 1 Compute this turn. Chain enough of them to turn an expensive hand into a 0-cost storm.
- **Busy**: Puts 1 zero-cost, no-effect Archive **"Server Busy"** card on top of your Draw Pile. It clogs your draws by default, until your deck learns to turn drawing, playing, or Archiving it into damage, Armor, and extra cards.
- **White Rice**: A family of 0-cost **Archive** derivative cards. Archive cards leave play for the rest of the current battle and return to your deck for the next fight, rewarding high card velocity.

![DeepSeek-chan and the character roster](./docs/readme/en/character.jpg)

### Turn-Based Combat: Read Intents and Find Lethal

Fights play out in turns. Spend Compute on attacks, skills, and lasting powers while watching enemy intents above their HP bars to decide between blocking, setting up, or pushing lethal. Beyond regular Armor, you can stack **Guardrail** (each stack negates one instance of damage), **Counter** damage back at attackers, and **Attention** that punishes marked targets every time you play a card. Status cards injected by enemies clog your hand, unless you purge them or turn them Open-Source.

Targeted cards can be clicked onto a target or dragged over it, with live damage estimates shown before you commit. Each Act draws its Final Exam from its own boss pool, featuring rate-limit card injection, multi-bar HP shells, locked card rarities, and overclocked defenses.

![429 boss fight and target preview](./docs/readme/en/battle.jpg)

### Four Elements and Pairwise Reactions: Careless Stacking Backfires

**Overheat, Freeze, Shock, and Virus** are shared by enemies and players alike. The X on a badge is its remaining trigger count, not a turn timer: it does not tick down at the end of a turn. Applying the same element adds charges; applying a different element triggers a pairwise reaction and consumes both.

| Element | Base effect on the next X triggers |
| --- | --- |
| **Overheat** | Damage taken +50% |
| **Freeze** | Damage dealt -50% |
| **Shock** | Armor gained -50% |
| **Virus** | 50% chance for effects to fizzle |

Combining different elements triggers **Thermal Shock**, **Short Circuit**, **Arc Overload**, or **Virus Spread**, causing armor strip plus piercing damage, Expose and Compute swings, stuns and splash damage, or spreading the debuff to other enemies. Stacking elements onto yourself triggers reactions too, and player-triggered reactions apply their own penalties. The full rulebook and side-specific numbers live in **Compendium → Commands → Elemental**.

![Elemental debuffs in a Red Team fight](./docs/readme/en/elements.jpg)

### Floor 00 Model Checkpoints: Pick Your Opening Contract

Every run starts on Floor 00 at a **Model Checkpoint**, hosted by one of six Ancient Pioneers: **Turing Spark** (TURING-0), **Attention Ancestor** (ATTN-17), **Open-Weight Evangelist** (FOSS-89), **Backprop Pioneer** (BACKPROP-86), **Grandmaster of Go** (ALPHAGO-16), or **Scaling Oracle** (SCALING-20). Each pioneer favors a different philosophy: pruning and refinement, parallel draw, community economy, gradient scaling, guardrail counters, or heavy compute.

You pick 1 of 3 protocols across safe boosts, overclocked tradeoffs, and mythic slots. Greedier contracts can hand out Overclock Plugins, pre-refined high-rarity cards, or checkpoint-exclusive Mythic super-cards, paid for with Max HP, starting gold, penalty cards, or persistent **Virus Plugins**. Mythic cards bend the rules outright: **Turing Halting Decree** reflects all enemy attack damage back this turn, and **Git Reset --hard** rolls back HP, Compute, and hand to the start of the turn.

![Model Checkpoint protocol choice](./docs/readme/en/checkpoint.jpg)

### Three Acts of Branching Routes

Each Act generates a seeded, branching map. Floor 1 is always an Eval battle, Floor 8 guarantees a row of Supply Caches, Floor 14 is always a Fine-Tune Bay, and Floor 15 is the Act boss. Between them, Eval fights, Red Team elites, events, and markets shuffle by seed. Every Red Team elite node sits next to a Fine-Tune Bay, so you can weigh your current HP and deck strength before detouring for elite loot. By the late floors, enemy stats and multi-step intents punish bloated decks and greedy draft picks.

![Branching Act map](./docs/readme/en/map.jpg)

### 42 Events, Story Chains, and Card-Table Minigames

There are 42 event entries, mixing standalone choices, multi-node story chains, and minigames like Token memory matching and **Context 21** blackjack. Expect anonymous arena votes, anti-distillation audits, **9.11 vs 9.9**, **$200 tipping benches**, an intern typing `rm -rf /`, and trading two pizzas for 10,000 Bitcoin. Some options require enough Gold, specific cards, Virus Plugins, or prior story flags, and several decisions unlock new events into the pool.

![Random event: Anti-Distillation Audit Room](./docs/readme/en/event.jpg)

### The Open Market and One-Shot Gift Vouchers

The Open Market sells Prompt Cards and Plugin Modules, and lets you pay Gold to permanently purge a card from your deck. Its dedicated **Gift Voucher** shelf offers 20 everyday prepaid-card designs that only appear in shops, never in normal post-battle rewards, and cannot be upgraded:

- **Consumed once played**: A Gift Voucher played in battle is permanently removed from your run deck after the fight. Leave it unplayed and it stays in your deck for later.
- **Immediate swing effects**: **Cloud Compute Card** refills your Compute to this turn's maximum, **Buffet Voucher** heals 30 HP, **Supermarket Gift Card** fills your hand to its limit, and **Gym Pass** gives 30 Armor. Stashing one before a boss can save a run without permanently bloating your draw.

![Open Market and Gift Voucher shelf](./docs/readme/en/shop.jpg)

### Fine-Tune Bay: Heal, Upgrade, Prune, or LoRA Draft

Every Fine-Tune Bay lets you pick one of four calibration options. **Full Tune** restores HP. **Prompt Tuning** refines one card into its stronger `+` version. **Pruning** removes a redundant card in exchange for HP, thinning your deck at a cost. **LoRA Tuning** lets you draft 1 new card from 3 candidates. Deciding between minus 8 HP for a cleaner deck or saving that HP for the next boss is the whole game in miniature.

![Fine-Tune Bay options](./docs/readme/en/camp.jpg)

### 59 Plugins and a Full Compendium

There are 59 Plugins in the game: 38 regular plugins (including DeepSeek exclusives and shared neutral plugins), 15 checkpoint-only Overclock Plugins with powerful boosts (some with battle charges), and 6 Virus Plugins carrying persistent negative effects. Stacking plugins can push Deep Thought, Open-Source, Busy, White Rice, or elemental decks well past their starting limits.

The built-in **Compendium** indexes all 155 card entries (class, neutral, tokens, Mythics, Gift Vouchers, and co-op exclusives), every plugin, and every keyword rule. Filter by character, rarity, card kind, or **Co-op Only**, toggle **Refined Preview +** to inspect upgraded versions, and hover highlighted keywords to read their exact effects mid-run.

![Compendium and Mythic card art](./docs/readme/en/compendium.jpg)

## Co-op Eval

Open **Co-op Eval** from the title screen to create a public or private room, invite friends with a room code, or join straight from the public room browser. Co-op squads currently play as DeepSeek-chan teams, color-coded Blue, Gold, Teal, and Red with **P1–P4** badges, with multiple players allowed to pick the same model.

- **12 co-op-only support cards**: Send Compute, draw, Armor, healing, Guardrail, or lasting powers to one teammate, or buff the entire squad. Click or drag a card onto a teammate's P badge or character to target them.
- **First-in, first-out play queue**: Cards played by teammates enter a shared queue and resolve in order, with clear trigger animations and summaries.
- **Vote on routes, keep separate rewards**: Routes are decided by squad vote, and a majority vote departs immediately. Non-combat nodes and post-battle card rewards resolve individually in parallel, so nobody steals your card. Once everyone marks the node done, the squad regroups automatically.
- **Downed teammates don't wipe the squad**: A teammate hitting 0 HP enters **KO** and stops playing cards for that fight while surviving teammates keep going. Win the battle and fallen teammates rejoin with partial HP; the squad only loses when everyone is down.
- **Quick-ping comic bubbles**: Send **"I Go First"**, **"I Have Lethal"**, **"Low HP!"**, or **"Nice Play!"** to pop a speech bubble above your character without needing voice chat.

![4-player co-op battle and ally targeting](./docs/readme/en/coop.jpg)

## Game Modes

Three solo protocols are available from the mode select screen:

- **Standard Eval**: The classic 3-Act, 15-floors-per-Act run. Pick your loadout, draft freely, and chase a SOTA clear.
- **Daily Benchmark**: Refreshes at 00:00 UTC+8 with a shared daily seed, fixed character, starting plugin, and a 12-card mixed starter deck for everyone. Compete on the same starting hand, check Daily, Yesterday, and historical boards, and see participant counts and clear rates.
- **Endless Stress**: Continue seamlessly into ACT 4+ loops after clearing Act 3, or start an Endless run directly from Mode Select. Enemy HP, damage, and bonus Armor keep scaling each loop to test how far your finished deck can go.

Daily and Endless leaderboards accept guest submissions with no account required. The game assigns a reusable guest codename and remembers past codenames for repeat runs. Linking a GitHub account is optional and lets you post under your real handle and sync records across devices.

![Standard, Daily, and Endless modes](./docs/readme/en/modes.jpg)

## Controls and Platforms

Play directly in a browser on desktop, tablet, or phone:

| Device and orientation | Controls |
| --- | --- |
| **Desktop / landscape** | Click a card then click a target, or drag it upward to cast. Right-click or press Esc to cancel targeting. Hover cards, plugins, and keywords to inspect them. |
| **Phone portrait** | Tuned for one hand: press and hold a card to enlarge it in place, then drag it out of the hand zone and release to play immediately. Single-enemy fights auto-target. Maps scroll vertically. |
| **Phone / tablet landscape** | Keeps the desktop battlefield composition scaled uniformly to fit your screen. The map centers on your current node on entry and supports touch swiping. |

Quality-of-life features:

- **Auto-save and resume**: Active solo runs save automatically in your current browser. Close the tab, come back later, and click **Resume Current Run** on the cover. Clearing site data removes this local save.
- **Fullscreen and app install**: Open Settings from the gear button anytime to enter fullscreen, or install the game to your desktop or home screen for a standalone window without browser tabs. On iPhone, use Safari's **Share → Add to Home Screen**.
- **English and Chinese anytime**: Switch between English and 简体中文 in Settings; menus, events, cards, and keyword tooltips update together.

<p align="center">
  <img src="./docs/readme/en/mobile-home.jpg" alt="Mobile portrait home screen" width="28%">
  &nbsp;
  <img src="./docs/readme/en/mobile-battle.jpg" alt="Mobile portrait battle screen" width="28%">
</p>

## Play Now

<p align="center">
  <a href="https://eval.superagentparty.com"><strong>👉 Play now at https://eval.superagentparty.com</strong></a>
</p>

1. **Play solo**: Click **Enter Eval** → choose **Standard Eval**, **Daily Benchmark**, or **Endless Stress** → deploy DeepSeek-chan → sign your first protocol at the Floor 00 Checkpoint.
2. **Play co-op**: Click **Co-op Eval** → **Create a room** → share the room code with friends (or have them join from the public room list) → everyone readies up and the host starts.
3. **Bugs and ideas**: Report issues, suggest cards, or send a PR on [GitHub Issues](https://github.com/heshengtao/opencard/issues).

## License & Disclaimer

- **Source code**: Licensed under the **[MIT License](./LICENSE)** (`Copyright (c) 2026 heshengtao`).
- **Art and content copyright**: Character illustrations, card art, backgrounds, icons, prototypes, README covers and screenshots, and original copy are **excluded from the MIT code license** and remain the property of the author. Non-commercial learning, local play, and research are welcome with source attribution; please contact the author before commercial use or large-scale redistribution. See **[NOTICE.md](./NOTICE.md)** for full terms.
- **Unofficial parody notice**: OpenCard / EVAL ∞ is an independent, unofficial fan-made parody and tribute. It is not affiliated with, endorsed by, sponsored by, or authorized by **DeepSeek, OpenAI, Anthropic, Google, xAI, Meta, Alibaba (Qwen), Zhipu AI (GLM), Moonshot AI (Kimi), ByteDance (Seed), MiniMax, Mistral AI, Perplexity**, or any other AI company or organization. All third-party names and trademarks belong to their respective owners and are referenced for parody and cultural commentary only.
- **Fictional mechanics and AI-assisted art**: Plugin effects, card numbers, and in-game events are fictional game mechanics, not evaluations of real models, services, or companies. Portions of the character art, card illustrations, and backgrounds were created with AI assistance and manually curated, cleaned, and optimized.
- **Contact**: For copyright, trademark, or content concerns, email **`hst97@qq.com`** or open a GitHub Issue.
