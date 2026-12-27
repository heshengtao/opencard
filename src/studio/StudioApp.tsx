import { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  Check,
  Copy,
  FileDiff,
  Plus,
  RotateCcw,
  Save,
  Search,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { ArkFrame } from '../components/ArkShapes';
import { CardView } from '../components/CardView';
import { RelicVectorGlyph } from '../components/GameArtUI';
import { CARDS } from '../engine/data/cards';
import { CHARACTER_ORDER, getCharacterDef } from '../engine/data/characters';
import { KEYWORDS } from '../engine/data/keywords';
import { RELICS } from '../engine/data/relics';
import type {
  ArtMotif,
  CardDef,
  CardKind,
  CardRarity,
  CardTarget,
  CharacterId,
  RelicDef,
  RelicRarity,
  ResolvedCard,
} from '../engine/types';
import {
  defaultEnemySpecs,
  defaultEventSpecs,
  isEnemyModified,
  isEventModified,
  StudioEnemiesTab,
  StudioEventsTab,
  type StudioEnemySpec,
  type StudioEventSpec,
} from './StudioEnemyEventEditors';
import {
  buildBattleSandboxRun,
  buildEventSandboxRun,
  StudioSandboxPanel,
  type SandboxMode,
} from './StudioSandboxPanel';

export interface StudioCardSpec {
  id: string;
  name: string;
  cost: number;
  kind: CardKind;
  rarity: CardRarity;
  target: CardTarget;
  owner: CharacterId | 'neutral';
  artMotif: ArtMotif;
  description: string;
  exhaust: boolean;
  retain: boolean;
  innate?: boolean;
  unplayable: boolean;
  starter: boolean;
  isToken: boolean;
  upgradeName: string;
  upgradeCost: number | null;
  upgradeDescription: string;
  designerNote: string;
  isDraft?: boolean;
}

export interface StudioKeywordSpec {
  id: string;
  term: string;
  en: string;
  owner: CharacterId | 'neutral';
  colorLight: string;
  description: string;
  designerNote: string;
  isDraft?: boolean;
}

export interface StudioRelicSpec {
  id: string;
  name: string;
  description: string;
  rarity: RelicRarity;
  motif: RelicDef['motif'];
  owner: CharacterId | 'neutral';
  designerNote: string;
  isDraft?: boolean;
}

interface SavedSpecPayload {
  schemaVersion: 3;
  updatedAt?: string;
  cards: StudioCardSpec[];
  keywords: StudioKeywordSpec[];
  relics: StudioRelicSpec[];
  enemies: StudioEnemySpec[];
  events: StudioEventSpec[];
  pendingSync: {
    modifiedCardIds: string[];
    addedCardIds: string[];
    modifiedKeywordIds: string[];
    addedKeywordIds: string[];
    modifiedRelicIds: string[];
    addedRelicIds: string[];
    modifiedEnemyIds: string[];
    addedEnemyIds: string[];
    modifiedEventIds: string[];
    addedEventIds: string[];
  };
}

const ART_MOTIFS: ArtMotif[] = [
  'whale_tail',
  'deep_wave',
  'book_tea',
  'whale_star',
  'pages',
  'compass',
  'knot',
  'spark',
  'hourglass',
  'circuit',
  'shield',
  'glitch',
  'guardrail_wall',
  'counter_prism',
  'zero_core',
  'server_cluster',
  'root_terminal',
  'lora_branch',
  'sota_crown',
  'quant_matrix',
];

const RELIC_MOTIFS: RelicDef['motif'][] = [
  'whale',
  'knot',
  'spark',
  'hourglass',
  'book',
  'shield',
  'compass',
  'feather',
  'circuit',
  'crown',
  'ladle',
  'fan',
  'mirror',
  'battery',
  'key',
  'bug',
  'medal',
  'terminal',
  'virus',
];

const RELIC_RARITY_LABELS: Record<RelicRarity, string> = {
  starter: '初始',
  common: '普通',
  rare: '稀有',
  shop: '集市专属',
  boss: '过载高危',
  event: '事件专属',
  virus: '病毒插件',
};

const RARITY_LABEL: Record<CardRarity, string> = {
  basic: '基础',
  common: '普通',
  rare: '稀有',
  epic: '史诗',
  legendary: '传说',
  mythic: '神话',
  special: '特殊',
  status: '干扰',
};

const RARITY_DOT: Record<CardRarity, string> = {
  basic: '#78716C',
  common: '#475569',
  rare: '#2563EB',
  epic: '#7C3AED',
  legendary: '#EA580C',
  mythic: '#BE123C',
  special: '#0F766E',
  status: '#E04832',
};

function cardDefToSpec(c: CardDef): StudioCardSpec {
  return {
    id: c.id,
    name: c.name,
    cost: c.cost,
    kind: c.kind,
    rarity: c.rarity,
    target: c.target,
    owner: c.owner,
    artMotif: c.artMotif,
    description: c.description,
    exhaust: Boolean(c.exhaust),
    retain: Boolean(c.retain),
    innate: Boolean(c.innate),
    unplayable: Boolean(c.unplayable),
    starter: Boolean(c.starter),
    isToken: Boolean(c.isToken),
    upgradeName: c.upgrade?.name ?? `${c.name}+`,
    upgradeCost: c.upgrade?.cost ?? null,
    upgradeDescription: c.upgrade?.description ?? '',
    designerNote: '',
  };
}

function defaultCardSpecs(): StudioCardSpec[] {
  return Object.values(CARDS)
    .map(cardDefToSpec)
    .sort((a, b) => Number(a.isToken) - Number(b.isToken));
}

function defaultKeywordSpecs(): StudioKeywordSpec[] {
  return KEYWORDS.map((k) => ({
    id: k.id,
    term: k.term,
    en: k.en,
    owner: k.owner,
    colorLight: k.colorLight,
    description: k.description,
    designerNote: '',
  }));
}

function defaultRelicSpecs(): StudioRelicSpec[] {
  return Object.values(RELICS).map((r) => ({
    id: r.id,
    name: r.name,
    description: r.description,
    rarity: r.rarity,
    motif: r.motif,
    owner: r.owner ?? 'neutral',
    designerNote: '',
  }));
}

function isCardModified(spec: StudioCardSpec, baselineMap: Map<string, StudioCardSpec>): boolean {
  const base = baselineMap.get(spec.id);
  if (!base) return true;
  return (
    spec.name !== base.name ||
    spec.cost !== base.cost ||
    spec.kind !== base.kind ||
    spec.rarity !== base.rarity ||
    spec.target !== base.target ||
    spec.owner !== base.owner ||
    spec.artMotif !== base.artMotif ||
    spec.description !== base.description ||
    spec.exhaust !== base.exhaust ||
    spec.retain !== base.retain ||
    Boolean(spec.innate) !== Boolean(base.innate) ||
    spec.upgradeName !== base.upgradeName ||
    spec.upgradeCost !== base.upgradeCost ||
    spec.upgradeDescription !== base.upgradeDescription ||
    spec.designerNote.trim() !== ''
  );
}

function isKeywordModified(
  spec: StudioKeywordSpec,
  baselineMap: Map<string, StudioKeywordSpec>
): boolean {
  const base = baselineMap.get(spec.id);
  if (!base) return true;
  return (
    spec.term !== base.term ||
    spec.en !== base.en ||
    spec.owner !== base.owner ||
    spec.description !== base.description ||
    spec.designerNote.trim() !== ''
  );
}

function isRelicModified(
  spec: StudioRelicSpec,
  baselineMap: Map<string, StudioRelicSpec>
): boolean {
  const base = baselineMap.get(spec.id);
  if (!base) return true;
  return (
    spec.name !== base.name ||
    spec.description !== base.description ||
    spec.rarity !== base.rarity ||
    spec.motif !== base.motif ||
    spec.owner !== base.owner ||
    spec.designerNote.trim() !== ''
  );
}

function specToResolvedCard(spec: StudioCardSpec, upgraded: boolean): ResolvedCard {
  const hasUpgrade = upgraded && Boolean(spec.upgradeDescription.trim());
  const cost = hasUpgrade && spec.upgradeCost !== null ? spec.upgradeCost : spec.cost;
  return {
    uid: `studio_${spec.id}_${upgraded ? 'up' : 'base'}`,
    defId: spec.id,
    name: hasUpgrade ? spec.upgradeName || `${spec.name}+` : spec.name,
    cost,
    baseCost: cost,
    kind: spec.kind,
    rarity: spec.rarity,
    target: spec.target,
    owner: spec.owner,
    artMotif: spec.artMotif,
    description: hasUpgrade ? spec.upgradeDescription : spec.description,
    effects: [],
    exhaust: spec.exhaust,
    retain: spec.retain,
    innate: Boolean(spec.innate),
    unplayable: spec.unplayable,
    upgraded: hasUpgrade,
    isToken: spec.isToken,
    giftCard: spec.kind === 'gift',
    openSourced: false,
    permanentOpenSourced: false,
    tempDiscounted: false,
  };
}

export default function StudioApp() {
  const baselineCards = useMemo(() => defaultCardSpecs(), []);
  const baselineCardMap = useMemo(
    () => new Map(baselineCards.map((c) => [c.id, c])),
    [baselineCards]
  );
  const baselineKeywords = useMemo(() => defaultKeywordSpecs(), []);
  const baselineKwMap = useMemo(
    () => new Map(baselineKeywords.map((k) => [k.id, k])),
    [baselineKeywords]
  );
  const baselineRelics = useMemo(() => defaultRelicSpecs(), []);
  const baselineRelicMap = useMemo(
    () => new Map(baselineRelics.map((r) => [r.id, r])),
    [baselineRelics]
  );
  const baselineEnemies = useMemo(() => defaultEnemySpecs(), []);
  const baselineEnemyMap = useMemo(
    () => new Map(baselineEnemies.map((e) => [e.id, e])),
    [baselineEnemies]
  );
  const baselineEvents = useMemo(() => defaultEventSpecs(), []);
  const baselineEventMap = useMemo(
    () => new Map(baselineEvents.map((e) => [e.id, e])),
    [baselineEvents]
  );

  const [tab, setTab] = useState<
    'cards' | 'relics' | 'enemies' | 'events' | 'keywords' | 'sandbox' | 'review'
  >('cards');
  const [cards, setCards] = useState<StudioCardSpec[]>(baselineCards);
  const [relics, setRelics] = useState<StudioRelicSpec[]>(baselineRelics);
  const [enemies, setEnemies] = useState<StudioEnemySpec[]>(baselineEnemies);
  const [events, setEvents] = useState<StudioEventSpec[]>(baselineEvents);
  const [keywords, setKeywords] = useState<StudioKeywordSpec[]>(baselineKeywords);
  const [selectedCardId, setSelectedCardId] = useState<string>(baselineCards[0]?.id ?? '');
  const [selectedRelicId, setSelectedRelicId] = useState<string>(baselineRelics[0]?.id ?? '');
  const [selectedEnemyId, setSelectedEnemyId] = useState<string>(baselineEnemies[0]?.id ?? '');
  const [selectedEventId, setSelectedEventId] = useState<string>(baselineEvents[0]?.id ?? '');
  const [selectedKwId, setSelectedKwId] = useState<string>(baselineKeywords[0]?.id ?? '');
  const [activeSandbox, setActiveSandbox] = useState<SandboxMode | null>(null);

  // Card Filters
  const [search, setSearch] = useState('');
  const [ownerFilter, setOwnerFilter] = useState<'all' | CharacterId | 'neutral'>('all');
  const [rarityFilter, setRarityFilter] = useState<'all' | CardRarity>('all');
  const [onlyModified, setOnlyModified] = useState(false);

  // Persistence state
  const [saving, setSaving] = useState(false);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [lastSavedAt, setLastSavedAt] = useState<string | null>(null);
  const [copiedPrompt, setCopiedPrompt] = useState(false);

  // Load saved design/content-spec.json on mount
  useEffect(() => {
    let active = true;
    fetch('/__studio/spec')
      .then((r) => r.json())
      .then((res: { exists: boolean; spec?: Partial<SavedSpecPayload> }) => {
        if (!active || !res.exists || !res.spec) return;
        const savedCardMap = new Map((res.spec.cards ?? []).map((c) => [c.id, c]));
        const mergedCards = baselineCards.map((b) => savedCardMap.get(b.id) ?? b);
        for (const sc of res.spec.cards ?? []) {
          if (!baselineCardMap.has(sc.id)) mergedCards.push({ ...sc, isDraft: true });
        }
        const savedKwMap = new Map((res.spec.keywords ?? []).map((k) => [k.id, k]));
        const mergedKws = baselineKeywords.map((b) => savedKwMap.get(b.id) ?? b);
        for (const sk of res.spec.keywords ?? []) {
          if (!baselineKwMap.has(sk.id)) mergedKws.push({ ...sk, isDraft: true });
        }
        const savedRelicMap = new Map((res.spec.relics ?? []).map((r) => [r.id, r]));
        const mergedRelics = baselineRelics.map((b) => {
          const saved = savedRelicMap.get(b.id);
          return saved ? { ...b, ...saved, rarity: saved.rarity ?? b.rarity } : b;
        });
        for (const sr of res.spec.relics ?? []) {
          if (!baselineRelicMap.has(sr.id)) {
            mergedRelics.push({ ...sr, rarity: sr.rarity ?? 'rare', isDraft: true });
          }
        }
        const savedEnemyMap = new Map((res.spec.enemies ?? []).map((e) => [e.id, e]));
        const mergedEnemies = baselineEnemies.map((b) => savedEnemyMap.get(b.id) ?? b);
        for (const se of res.spec.enemies ?? []) {
          if (!baselineEnemyMap.has(se.id)) mergedEnemies.push({ ...se, isDraft: true });
        }
        const savedEventMap = new Map((res.spec.events ?? []).map((e) => [e.id, e]));
        const modifiedEventIdSet = new Set(res.spec.pendingSync?.modifiedEventIds ?? []);
        const mergedEvents = baselineEvents.map((b) => {
          const saved = savedEventMap.get(b.id);
          if (!saved) return b;
          const keepSaved =
            modifiedEventIdSet.has(b.id) || (saved.designerNote ?? '').trim() !== '';
          return keepSaved
            ? {
                ...b,
                ...saved,
                chainOnly: b.chainOnly,
                chainSeries: b.chainSeries,
                chainChapter: b.chainChapter,
                minAct: b.minAct,
                miniGame: b.miniGame,
                stages: b.stages,
              }
            : b;
        });
        for (const sv of res.spec.events ?? []) {
          if (!baselineEventMap.has(sv.id)) mergedEvents.push({ ...sv, isDraft: true });
        }
        setCards(mergedCards);
        setKeywords(mergedKws);
        setRelics(mergedRelics);
        setEnemies(mergedEnemies);
        setEvents(mergedEvents);
        if (res.spec.updatedAt) setLastSavedAt(res.spec.updatedAt);
      })
      .catch(() => {
        // Ignore if middleware unavailable
      });
    return () => {
      active = false;
    };
  }, [
    baselineCards,
    baselineCardMap,
    baselineKeywords,
    baselineKwMap,
    baselineRelics,
    baselineRelicMap,
    baselineEnemies,
    baselineEnemyMap,
    baselineEvents,
    baselineEventMap,
  ]);

  const modifiedCards = useMemo(
    () => cards.filter((c) => isCardModified(c, baselineCardMap)),
    [cards, baselineCardMap]
  );
  const modifiedRelics = useMemo(
    () => relics.filter((r) => isRelicModified(r, baselineRelicMap)),
    [relics, baselineRelicMap]
  );
  const modifiedEnemies = useMemo(
    () => enemies.filter((e) => isEnemyModified(e, baselineEnemyMap)),
    [enemies, baselineEnemyMap]
  );
  const modifiedEvents = useMemo(
    () => events.filter((e) => isEventModified(e, baselineEventMap)),
    [events, baselineEventMap]
  );
  const modifiedKeywords = useMemo(
    () => keywords.filter((k) => isKeywordModified(k, baselineKwMap)),
    [keywords, baselineKwMap]
  );

  const filteredCards = useMemo(() => {
    const q = search.trim().toLowerCase();
    return cards.filter((c) => {
      if (ownerFilter !== 'all' && c.owner !== ownerFilter) return false;
      if (rarityFilter !== 'all' && c.rarity !== rarityFilter) return false;
      if (onlyModified && !isCardModified(c, baselineCardMap)) return false;
      if (
        q &&
        !c.name.toLowerCase().includes(q) &&
        !c.id.toLowerCase().includes(q) &&
        !c.description.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [cards, ownerFilter, rarityFilter, onlyModified, search, baselineCardMap]);

  const selectedCard = cards.find((c) => c.id === selectedCardId) ?? filteredCards[0] ?? cards[0];
  const selectedRelic = relics.find((r) => r.id === selectedRelicId) ?? relics[0];
  const selectedKw = keywords.find((k) => k.id === selectedKwId) ?? keywords[0];

  const updateSelectedCard = (patch: Partial<StudioCardSpec>) => {
    if (!selectedCard) return;
    setCards((prev) =>
      prev.map((c) => {
        if (c.id !== selectedCard.id) return c;
        const next = { ...c, ...patch };
        // Auto-sync upgradeName (`<name>+`) whenever renaming base card if upgradeName wasn't custom-overridden
        if (
          patch.name !== undefined &&
          patch.upgradeName === undefined &&
          (!c.upgradeName || c.upgradeName === `${c.name}+`)
        ) {
          next.upgradeName = `${patch.name}+`;
        }
        return next;
      })
    );
  };

  const updateSelectedRelic = (patch: Partial<StudioRelicSpec>) => {
    if (!selectedRelic) return;
    setRelics((prev) => prev.map((r) => (r.id === selectedRelic.id ? { ...r, ...patch } : r)));
  };

  const updateSelectedKw = (patch: Partial<StudioKeywordSpec>) => {
    if (!selectedKw) return;
    setKeywords((prev) => prev.map((k) => (k.id === selectedKw.id ? { ...k, ...patch } : k)));
  };

  const addDraftCard = () => {
    const owner: CharacterId | 'neutral' = ownerFilter === 'all' ? 'deepseek' : ownerFilter;
    const id = `draft_${owner}_${Date.now().toString(36).slice(-4)}`;
    const draft: StudioCardSpec = {
      id,
      name: '新提示词草稿',
      cost: 1,
      kind: 'attack',
      rarity: 'rare',
      target: 'enemy',
      owner,
      artMotif: 'whale_tail',
      description: '在这里写下你想要的新卡牌效果描述……',
      exhaust: false,
      retain: false,
      innate: false,
      unplayable: false,
      starter: false,
      isToken: false,
      upgradeName: '新提示词草稿+',
      upgradeCost: null,
      upgradeDescription: '在这里写下精炼+版本的效果描述……',
      designerNote: '新建草稿卡牌，待同步实现引擎逻辑',
      isDraft: true,
    };
    setCards((prev) => [draft, ...prev]);
    setSelectedCardId(id);
    setTab('cards');
  };

  const addDraftRelic = () => {
    const id = `plugin_draft_${Date.now().toString(36).slice(-4)}`;
    const draft: StudioRelicSpec = {
      id,
      name: '新插件草稿',
      description: '在这里写下你想要的新插件被动效果描述……',
      rarity: 'rare',
      motif: 'circuit',
      owner: 'deepseek',
      designerNote: '新建插件草稿，待同步实现引擎逻辑',
      isDraft: true,
    };
    setRelics((prev) => [...prev, draft]);
    setSelectedRelicId(id);
    setTab('relics');
  };

  const addDraftKeyword = () => {
    const id = `kw_draft_${Date.now().toString(36).slice(-4)}`;
    const draft: StudioKeywordSpec = {
      id,
      term: '新快捷指令',
      en: 'NEW COMMAND',
      owner: 'deepseek',
      colorLight: '#2563EB',
      description: '在这里写下新快捷指令的简短机制说明……',
      designerNote: '新增快捷指令草稿',
      isDraft: true,
    };
    setKeywords((prev) => [...prev, draft]);
    setSelectedKwId(id);
    setTab('keywords');
  };

  const addDraftEnemy = () => {
    const id = `enemy_draft_${Date.now().toString(36).slice(-4)}`;
    const draft: StudioEnemySpec = {
      id,
      name: '新测试构装体',
      title: '草稿单位',
      maxHp: 50,
      tier: 'normal',
      sprite: '/assets/enemies/enemy_prompt_hydra.webp',
      arenaBg: '',
      motif: 'hydra',
      intents: [
        { type: 'attack', value: 9, label: '基准冲击' },
        { type: 'defend', value: 10, label: '护甲展开' },
      ],
      designerNote: '新建怪物草稿',
      isDraft: true,
    };
    setEnemies((prev) => [draft, ...prev]);
    setSelectedEnemyId(id);
    setTab('enemies');
  };

  const addDraftEvent = () => {
    const id = `event_draft_${Date.now().toString(36).slice(-4)}`;
    const draft: StudioEventSpec = {
      id,
      title: '新盲测事件草稿',
      subtitle: 'EVENT // NEW SCENARIO',
      code: `EV-${String(events.length + 1).padStart(2, '0')}`,
      accentColor: '#2563EB',
      backdrop: '/assets/bg/room_hub_corridor.webp',
      body: '在这里写下新事件的剧情文本……',
      choices: [
        {
          id: 'opt_1',
          label: '选项一',
          detail: '获得 45 金币',
          outcomeText: '你收获了 45 金币。',
          goldDelta: 45,
        },
        {
          id: 'opt_2',
          label: '选项二',
          detail: '恢复 12 点生命值',
          outcomeText: '状态恢复了 12 点。',
          hpDelta: 12,
        },
      ],
      designerNote: '新建事件草稿',
      isDraft: true,
    };
    setEvents((prev) => [...prev, draft]);
    setSelectedEventId(id);
    setTab('events');
  };

  const saveSpecToDisk = async () => {
    setSaving(true);
    setStatusMsg(null);
    const payload: SavedSpecPayload = {
      schemaVersion: 3,
      cards,
      keywords,
      relics,
      enemies,
      events,
      pendingSync: {
        modifiedCardIds: modifiedCards.filter((c) => !c.isDraft).map((c) => c.id),
        addedCardIds: modifiedCards.filter((c) => c.isDraft).map((c) => c.id),
        modifiedKeywordIds: modifiedKeywords.filter((k) => !k.isDraft).map((k) => k.id),
        addedKeywordIds: modifiedKeywords.filter((k) => k.isDraft).map((k) => k.id),
        modifiedRelicIds: modifiedRelics.filter((r) => !r.isDraft).map((r) => r.id),
        addedRelicIds: modifiedRelics.filter((r) => r.isDraft).map((r) => r.id),
        modifiedEnemyIds: modifiedEnemies.filter((e) => !e.isDraft).map((e) => e.id),
        addedEnemyIds: modifiedEnemies.filter((e) => e.isDraft).map((e) => e.id),
        modifiedEventIds: modifiedEvents.filter((e) => !e.isDraft).map((e) => e.id),
        addedEventIds: modifiedEvents.filter((e) => e.isDraft).map((e) => e.id),
      },
    };
    try {
      const resp = await fetch('/__studio/spec', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const json = (await resp.json()) as { ok: boolean; savedAt?: string; error?: string };
      if (!json.ok) throw new Error(json.error ?? '保存失败');
      setLastSavedAt(json.savedAt ?? new Date().toISOString());
      setStatusMsg(
        `已写入 design/content-spec.json（${modifiedCards.length} 卡牌 · ${modifiedRelics.length} 插件 · ${modifiedEnemies.length} 怪物 · ${modifiedEvents.length} 事件 · ${modifiedKeywords.length} 快捷指令）`
      );
    } catch (err) {
      setStatusMsg(`保存失败：${String(err)}`);
    } finally {
      setSaving(false);
    }
  };

  const copySyncPrompt = () => {
    const text = `我已经在本地策划工作台提交了最新设定到 design/content-spec.json（变更：${modifiedCards.length} 卡牌、${modifiedRelics.length} 插件、${modifiedEnemies.length} 怪物、${modifiedEvents.length} 事件、${modifiedKeywords.length} 快捷指令）。请读取 design/content-spec.json，按照我写的新描述和备注批量同步更新游戏逻辑与单元测试。`;
    navigator.clipboard?.writeText(text);
    setCopiedPrompt(true);
    window.setTimeout(() => setCopiedPrompt(false), 2200);
  };

  const totalPending =
    modifiedCards.length +
    modifiedRelics.length +
    modifiedEnemies.length +
    modifiedEvents.length +
    modifiedKeywords.length;

  return (
    <div className="ark-surface flex min-h-screen w-full flex-col text-[#181A1F]">
      {/* Top Studio Header */}
      <header className="sticky top-0 z-30 flex flex-wrap items-center justify-between gap-3 border-b-[1.5px] border-[#181A1F]/18 bg-[#FAF6EC]/96 px-6 py-3 backdrop-blur-xs">
        <div className="flex items-center gap-4">
          <a
            href="/"
            className="inline-flex cursor-pointer items-center gap-1.5 bg-[#1D2026] px-4 py-2 text-xs font-bold tracking-[0.08em] text-[#FFFFFF] transition-transform hover:-translate-x-0.5"
          >
            <ArrowLeft size={14} />
            返回游戏
          </a>
          <span className="h-6 w-[5px] bg-[#F0BE00]" />
          <div>
            <div className="flex items-baseline gap-2">
              <h1 className="text-lg font-black tracking-[0.06em]">无限盲测 · 策划工作台</h1>
              <span className="font-mono-ui bg-[#2563EB] px-2 py-0.5 text-[10px] font-bold text-[#FFFFFF]">
                LOCAL DEV STUDIO
              </span>
            </div>
            <p className="font-mono-ui text-[10px] text-[#5B606B]">
              修改卡牌 / 插件 / 快捷指令描述 → 提交保存到 design/content-spec.json → 让 AI 批量同步重写代码逻辑
            </p>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="flex flex-wrap items-center gap-1.5">
          {(
            [
              { id: 'cards', label: `卡牌 (${cards.length})` },
              { id: 'relics', label: `插件 (${relics.length})` },
              { id: 'enemies', label: `怪物/BOSS (${enemies.length})` },
              { id: 'events', label: `事件 (${events.length})` },
              { id: 'keywords', label: `快捷指令 (${keywords.length})` },
              { id: 'sandbox', label: '界面与实战测试' },
              { id: 'review', label: `提交 (${totalPending})` },
            ] as const
          ).map((item) => {
            const active = tab === item.id;
            const isSandbox = item.id === 'sandbox';
            return (
              <button
                key={item.id}
                onClick={() => setTab(item.id)}
                className={`cursor-pointer border-[1.4px] px-3 py-1.5 text-xs font-black tracking-[0.04em] transition-colors ${
                  active
                    ? 'border-[#181A1F] bg-[#1D2026] text-[#F0BE00]'
                    : isSandbox
                      ? 'border-[#0284C7] bg-[#E0F2FE] text-[#075985] hover:bg-[#0284C7] hover:text-[#FFFFFF]'
                      : 'border-[#181A1F]/28 bg-[#FFFDF8] text-[#181A1F] hover:border-[#181A1F]'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </div>

        {/* Quick Save Button */}
        <div className="flex items-center gap-2.5">
          {lastSavedAt && (
            <span className="hidden font-mono-ui text-[10px] text-[#5B606B] xl:inline">
              上次保存 {new Date(lastSavedAt).toLocaleTimeString()}
            </span>
          )}
          <button
            onClick={saveSpecToDisk}
            disabled={saving}
            className="flex cursor-pointer items-center gap-2 bg-[#F0BE00] px-4 py-2 text-xs font-black tracking-[0.08em] text-[#181A1F] shadow-xs transition-transform hover:-translate-y-0.5 disabled:opacity-50"
          >
            <Save size={15} />
            {saving ? '保存中...' : '提交保存到 JSON'}
          </button>
        </div>
      </header>

      {statusMsg && (
        <div className="flex items-center justify-between border-b border-[#181A1F]/16 bg-[#FEF9C3] px-6 py-2 text-xs font-bold text-[#181A1F]">
          <span>{statusMsg}</span>
          <button
            onClick={copySyncPrompt}
            className="flex cursor-pointer items-center gap-1.5 bg-[#1D2026] px-3 py-1 text-[11px] font-bold text-[#F0BE00]"
          >
            {copiedPrompt ? <Check size={13} /> : <Copy size={13} />}
            {copiedPrompt ? '已复制同步指令！' : '复制给 AI 的同步指令'}
          </button>
        </div>
      )}

      {/* ==================== TAB 1: CARD EDITOR ==================== */}
      {tab === 'cards' && (
        <div className="mx-auto grid w-full max-w-[1520px] flex-1 grid-cols-1 gap-4 p-4 md:grid-cols-12">
          {/* Left Card List & Filters */}
          <aside className="flex max-h-[360px] flex-col gap-3 border-[1.4px] border-[#181A1F]/22 bg-[#FFFDF8] p-3.5 md:col-span-3 md:max-h-[calc(100vh-116px)]">
            <div className="flex items-center gap-2">
              <div className="relative flex-1">
                <Search
                  size={14}
                  className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-[#5B606B]"
                />
                <input
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="搜索牌名 / ID / 描述..."
                  className="w-full border border-[#181A1F]/25 bg-[#F5EFE0] py-1.5 pl-8 pr-2.5 text-xs font-medium outline-none focus:border-[#2563EB]"
                />
              </div>
              <button
                onClick={addDraftCard}
                title="新建一张卡牌草稿"
                className="flex cursor-pointer items-center gap-1 bg-[#1D2026] px-2.5 py-1.5 text-xs font-bold text-[#F0BE00] hover:bg-[#2563EB] hover:text-[#FFFFFF]"
              >
                <Plus size={14} />
                新卡
              </button>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <select
                value={ownerFilter}
                onChange={(e) => setOwnerFilter(e.target.value as 'all' | CharacterId | 'neutral')}
                className="border border-[#181A1F]/25 bg-[#F5EFE0] px-2 py-1 text-xs font-bold outline-none"
              >
                <option value="all">全部归属</option>
                <option value="deepseek">DeepSeek 娘</option>
                <option value="neutral">通用中立</option>
                {CHARACTER_ORDER.filter((id) => id !== 'deepseek').map((id) => (
                  <option key={id} value={id}>
                    {getCharacterDef(id).name}（规划）
                  </option>
                ))}
              </select>

              <select
                value={rarityFilter}
                onChange={(e) => setRarityFilter(e.target.value as 'all' | CardRarity)}
                className="border border-[#181A1F]/25 bg-[#F5EFE0] px-2 py-1 text-xs font-bold outline-none"
              >
                <option value="all">全部稀有度</option>
                <option value="basic">基础</option>
                <option value="common">普通</option>
                <option value="rare">稀有</option>
                <option value="epic">史诗</option>
                <option value="legendary">传说</option>
                <option value="mythic">神话</option>
                <option value="special">特殊</option>
                <option value="status">干扰/状态</option>
              </select>
            </div>

            <label className="flex cursor-pointer items-center justify-between border-b border-[#181A1F]/12 pb-2 text-xs font-bold text-[#4A4F5A]">
              <span>仅显示已修改 ({modifiedCards.length})</span>
              <input
                type="checkbox"
                checked={onlyModified}
                onChange={(e) => setOnlyModified(e.target.checked)}
                className="h-3.5 w-3.5 accent-[#2563EB]"
              />
            </label>

            <div className="flex-1 space-y-1.5 overflow-y-auto pr-1">
              {filteredCards.map((c) => {
                const active = selectedCard?.id === c.id;
                const dirty = isCardModified(c, baselineCardMap);
                return (
                  <button
                    key={c.id}
                    onClick={() => setSelectedCardId(c.id)}
                    className={`flex w-full cursor-pointer items-center justify-between border px-2.5 py-2 text-left transition-colors ${
                      active
                        ? 'border-[#181A1F] bg-[#1D2026] text-[#FFFDF8]'
                        : 'border-[#181A1F]/12 bg-[#FAF6EC] text-[#181A1F] hover:border-[#181A1F]/40'
                    }`}
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5">
                        <span
                          className="inline-block h-2 w-2 shrink-0 rounded-full"
                          style={{ backgroundColor: RARITY_DOT[c.rarity] }}
                        />
                        <span className="font-display text-xs font-bold opacity-75">[{c.cost}]</span>
                        <span className="truncate text-xs font-black">{c.name}</span>
                      </div>
                      <div className="mt-0.5 truncate font-mono-ui text-[9.5px] opacity-65">
                        {c.id} · {c.owner === 'neutral' ? '中立' : c.owner.toUpperCase()}
                      </div>
                    </div>
                    {dirty && (
                      <span className="ml-2 shrink-0 bg-[#F0BE00] px-1.5 py-0.5 font-mono-ui text-[9px] font-black text-[#181A1F]">
                        {c.isDraft ? 'NEW' : 'MOD'}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </aside>

          {/* Center Editor Form */}
          {selectedCard && (
            <section className="flex flex-col gap-3.5 border-[1.4px] border-[#181A1F]/22 bg-[#FFFDF8] p-4 md:col-span-5">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#181A1F]/14 pb-3">
                <div>
                  <span className="font-mono-ui text-[10px] font-bold tracking-[0.14em] text-[#5B606B]">
                    CARD ID // {selectedCard.id}
                  </span>
                  <h2 className="text-xl font-black">{selectedCard.name}</h2>
                </div>
                <div className="flex items-center gap-2">
                  {baselineCardMap.has(selectedCard.id) ? (
                    <button
                      onClick={() => {
                        const base = baselineCardMap.get(selectedCard.id)!;
                        setCards((prev) => prev.map((c) => (c.id === base.id ? base : c)));
                      }}
                      className="flex cursor-pointer items-center gap-1 border border-[#181A1F]/30 px-2.5 py-1 text-xs font-bold text-[#4A4F5A] hover:border-[#181A1F] hover:text-[#181A1F]"
                    >
                      <RotateCcw size={13} />
                      还原原版
                    </button>
                  ) : (
                    <button
                      onClick={() => {
                        setCards((prev) => prev.filter((c) => c.id !== selectedCard.id));
                        setSelectedCardId(cards[0]?.id ?? '');
                      }}
                      className="flex cursor-pointer items-center gap-1 border border-[#E04832] bg-[#FFF5F3] px-2.5 py-1 text-xs font-bold text-[#E04832]"
                    >
                      <Trash2 size={13} />
                      删除草稿
                    </button>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                <label className="flex flex-col gap-1 text-xs font-bold">
                  <span className="text-[#5B606B]">卡牌名称</span>
                  <input
                    value={selectedCard.name}
                    onChange={(e) => updateSelectedCard({ name: e.target.value })}
                    className="border border-[#181A1F]/28 bg-[#FAF6EC] px-2.5 py-1.5 text-sm font-bold outline-none focus:border-[#2563EB]"
                  />
                </label>

                <label className="flex flex-col gap-1 text-xs font-bold">
                  <span className="text-[#5B606B]">算力费用</span>
                  <input
                    type="number"
                    min={0}
                    max={9}
                    value={selectedCard.cost}
                    onChange={(e) =>
                      updateSelectedCard({ cost: Math.max(0, Number(e.target.value) || 0) })
                    }
                    className="border border-[#181A1F]/28 bg-[#FAF6EC] px-2.5 py-1.5 font-display text-sm font-bold outline-none focus:border-[#2563EB]"
                  />
                </label>

                <label className="flex flex-col gap-1 text-xs font-bold">
                  <span className="text-[#5B606B]">所属角色</span>
                  <select
                    value={selectedCard.owner}
                    onChange={(e) =>
                      updateSelectedCard({ owner: e.target.value as CharacterId | 'neutral' })
                    }
                    className="border border-[#181A1F]/28 bg-[#FAF6EC] px-2 py-1.5 text-xs font-bold outline-none"
                  >
                    <option value="deepseek">DeepSeek 娘</option>
                    <option value="neutral">通用中立</option>
                    {CHARACTER_ORDER.filter((id) => id !== 'deepseek').map((id) => (
                      <option key={id} value={id}>
                        {getCharacterDef(id).name}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="flex flex-col gap-1 text-xs font-bold">
                  <span className="text-[#5B606B]">稀有度</span>
                  <select
                    value={selectedCard.rarity}
                    onChange={(e) => updateSelectedCard({ rarity: e.target.value as CardRarity })}
                    className="border border-[#181A1F]/28 bg-[#FAF6EC] px-2 py-1.5 text-xs font-bold outline-none"
                  >
                    {(Object.keys(RARITY_LABEL) as CardRarity[]).map((r) => (
                      <option key={r} value={r}>
                        {RARITY_LABEL[r]}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="flex flex-col gap-1 text-xs font-bold">
                  <span className="text-[#5B606B]">牌类型</span>
                  <select
                    value={selectedCard.kind}
                    onChange={(e) => updateSelectedCard({ kind: e.target.value as CardKind })}
                    className="border border-[#181A1F]/28 bg-[#FAF6EC] px-2 py-1.5 text-xs font-bold outline-none"
                  >
                    <option value="attack">攻击</option>
                    <option value="skill">技能</option>
                    <option value="power">能力</option>
                    <option value="status">干扰</option>
                    <option value="gift">礼品</option>
                  </select>
                </label>

                <label className="flex flex-col gap-1 text-xs font-bold">
                  <span className="text-[#5B606B]">指向目标</span>
                  <select
                    value={selectedCard.target}
                    onChange={(e) => updateSelectedCard({ target: e.target.value as CardTarget })}
                    className="border border-[#181A1F]/28 bg-[#FAF6EC] px-2 py-1.5 text-xs font-bold outline-none"
                  >
                    <option value="enemy">单体敌人</option>
                    <option value="all_enemies">全体敌人</option>
                    <option value="self">自身 / 无目标</option>
                  </select>
                </label>
              </div>

              <div className="flex flex-wrap items-center gap-4 border-y border-[#181A1F]/12 py-2.5 text-xs font-bold">
                <label className="flex items-center gap-2">
                  <span className="text-[#5B606B]">卡面插图</span>
                  <select
                    value={selectedCard.artMotif}
                    onChange={(e) => updateSelectedCard({ artMotif: e.target.value as ArtMotif })}
                    className="border border-[#181A1F]/25 bg-[#FAF6EC] px-2 py-1 text-xs font-bold"
                  >
                    {ART_MOTIFS.map((m) => (
                      <option key={m} value={m}>
                        {m}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="flex cursor-pointer items-center gap-1.5">
                  <input
                    type="checkbox"
                    checked={selectedCard.exhaust}
                    onChange={(e) => updateSelectedCard({ exhaust: e.target.checked })}
                    className="accent-[#181A1F]"
                  />
                  归档
                </label>

                <label className="flex cursor-pointer items-center gap-1.5">
                  <input
                    type="checkbox"
                    checked={selectedCard.retain}
                    onChange={(e) => updateSelectedCard({ retain: e.target.checked })}
                    className="accent-[#181A1F]"
                  />
                  常驻
                </label>

                <label className="flex cursor-pointer items-center gap-1.5">
                  <input
                    type="checkbox"
                    checked={Boolean(selectedCard.innate)}
                    onChange={(e) => updateSelectedCard({ innate: e.target.checked })}
                    className="accent-[#181A1F]"
                  />
                  系统
                </label>
              </div>

              <label className="flex flex-col gap-1.5 text-xs font-bold">
                <span className="flex items-center justify-between text-[#181A1F]">
                  <span>基础卡牌描述（自动高亮：深思 / 开源 / 繁忙 / 白饭 / 护栏 / 反击 / 归档 / 常驻 / 系统）</span>
                  <span className="font-mono-ui text-[10px] text-[#5B606B]">
                    {selectedCard.description.length} 字
                  </span>
                </span>
                <textarea
                  rows={3}
                  value={selectedCard.description}
                  onChange={(e) => updateSelectedCard({ description: e.target.value })}
                  className="border-[1.4px] border-[#181A1F]/32 bg-[#FAF6EC] p-3 text-sm font-medium leading-relaxed outline-none focus:border-[#2563EB]"
                />
              </label>

              <div className="space-y-2.5 border border-[#2563EB]/30 bg-[#F4F8FF] p-3.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="flex items-center gap-1.5 text-xs font-black text-[#1D4ED8]">
                    <Sparkles size={13} />
                    精炼升级版（+）
                  </span>
                  <div className="flex items-center gap-2 text-xs">
                    <span className="font-bold text-[#5B606B]">精炼名</span>
                    <input
                      value={selectedCard.upgradeName}
                      onChange={(e) => updateSelectedCard({ upgradeName: e.target.value })}
                      className="w-28 border border-[#2563EB]/35 bg-[#FFFFFF] px-2 py-0.5 text-xs font-bold outline-none"
                    />
                    <span className="font-bold text-[#5B606B]">费用</span>
                    <input
                      type="number"
                      min={0}
                      max={9}
                      value={selectedCard.upgradeCost === null ? '' : selectedCard.upgradeCost}
                      onChange={(e) =>
                        updateSelectedCard({
                          upgradeCost: e.target.value === '' ? null : Number(e.target.value),
                        })
                      }
                      placeholder={String(selectedCard.cost)}
                      className="w-12 border border-[#2563EB]/35 bg-[#FFFFFF] px-2 py-0.5 text-center font-display text-xs font-bold outline-none"
                    />
                  </div>
                </div>
                <textarea
                  rows={2}
                  value={selectedCard.upgradeDescription}
                  onChange={(e) => updateSelectedCard({ upgradeDescription: e.target.value })}
                  placeholder="填写升级+后的卡牌效果描述..."
                  className="w-full border border-[#2563EB]/30 bg-[#FFFFFF] p-2.5 text-sm font-medium leading-relaxed outline-none focus:border-[#2563EB]"
                />
              </div>

              <label className="flex flex-col gap-1 text-xs font-bold">
                <span className="text-[#B45309]">给 AI 重写逻辑时的补充备注（可选）</span>
                <input
                  value={selectedCard.designerNote}
                  onChange={(e) => updateSelectedCard({ designerNote: e.target.value })}
                  placeholder="例如：希望这张牌改成全体伤害，或希望调整慢思考阈值..."
                  className="border border-[#F0BE00] bg-[#FEFCE8] px-3 py-2 text-xs font-medium outline-none"
                />
              </label>
            </section>
          )}

          {/* Right Live Card Preview + Diff */}
          {selectedCard && (
            <section className="flex flex-col gap-4 border-[1.4px] border-[#181A1F]/22 bg-[#FFFDF8] p-4 md:col-span-4">
              <div className="flex items-center justify-between border-b border-[#181A1F]/14 pb-2">
                <span className="font-mono-ui text-xs font-bold tracking-[0.14em] text-[#5B606B]">
                  LIVE PREVIEW // 实时卡面预览
                </span>
                {isCardModified(selectedCard, baselineCardMap) && (
                  <span className="bg-[#F0BE00] px-2 py-0.5 font-mono-ui text-[10px] font-black text-[#181A1F]">
                    已修改 · 待同步逻辑
                  </span>
                )}
              </div>

              <div className="flex flex-wrap items-start justify-center gap-5 py-2">
                <div className="flex flex-col items-center gap-1.5">
                  <span className="font-mono-ui text-[10px] font-bold text-[#5B606B]">基础版</span>
                  <CardView
                    card={specToResolvedCard(selectedCard, false)}
                    scale={0.74}
                    playable
                    showKeywords
                  />
                </div>
                {selectedCard.upgradeDescription.trim() && (
                  <div className="flex flex-col items-center gap-1.5">
                    <span className="font-mono-ui text-[10px] font-bold text-[#2563EB]">
                      精炼 + 版
                    </span>
                    <CardView
                      card={specToResolvedCard(selectedCard, true)}
                      scale={0.74}
                      playable
                      showKeywords
                    />
                  </div>
                )}
              </div>

              {baselineCardMap.has(selectedCard.id) &&
                isCardModified(selectedCard, baselineCardMap) && (
                  <div className="space-y-2 border border-[#181A1F]/18 bg-[#FAF6EC] p-3.5 text-xs">
                    <div className="flex items-center gap-1.5 font-black text-[#181A1F]">
                      <FileDiff size={14} />
                      描述变更对比
                    </div>
                    <div className="bg-[#FEE2E2] p-2 text-[#991B1B] line-through">
                      原：{baselineCardMap.get(selectedCard.id)!.description}
                    </div>
                    <div className="bg-[#DCFCE7] p-2 font-bold text-[#166534]">
                      新：{selectedCard.description}
                    </div>
                  </div>
                )}
            </section>
          )}
        </div>
      )}

      {/* ==================== TAB 2: PLUGIN / RELIC EDITOR ==================== */}
      {tab === 'relics' && (
        <div className="mx-auto grid w-full max-w-[1360px] flex-1 grid-cols-1 gap-5 p-5 md:grid-cols-12">
          <aside className="flex max-h-[380px] flex-col gap-2 border-[1.4px] border-[#181A1F]/22 bg-[#FFFDF8] p-4 md:col-span-4 md:max-h-[calc(100vh-120px)]">
            <div className="flex items-center justify-between border-b border-[#181A1F]/12 pb-2.5">
              <span className="text-sm font-black">插件清单 ({relics.length})</span>
              <button
                onClick={addDraftRelic}
                className="flex cursor-pointer items-center gap-1 bg-[#1D2026] px-2.5 py-1 text-xs font-bold text-[#F0BE00]"
              >
                <Plus size={14} />
                新增插件
              </button>
            </div>
            <div className="flex-1 space-y-1.5 overflow-y-auto pr-1">
              {relics.map((r) => {
                const active = selectedRelic?.id === r.id;
                const dirty = isRelicModified(r, baselineRelicMap);
                return (
                  <button
                    key={r.id}
                    onClick={() => setSelectedRelicId(r.id)}
                    className={`flex w-full cursor-pointer items-center justify-between border px-3 py-2.5 text-left ${
                      active
                        ? 'border-[#181A1F] bg-[#1D2026] text-[#FFFFFF]'
                        : 'border-[#181A1F]/15 bg-[#FAF6EC] text-[#181A1F] hover:border-[#181A1F]/45'
                    }`}
                  >
                    <div className="min-w-0 flex-1">
                      <div className="truncate text-sm font-black">{r.name}</div>
                      <div className="font-mono-ui text-[10px] opacity-65">
                        {RELIC_RARITY_LABELS[r.rarity] ?? r.rarity} ·{' '}
                        {r.owner === 'neutral' ? '通用插件' : r.owner.toUpperCase()}
                      </div>
                    </div>
                    {dirty && (
                      <span className="ml-2 shrink-0 bg-[#F0BE00] px-1.5 py-0.5 font-mono-ui text-[9px] font-black text-[#181A1F]">
                        {r.isDraft ? 'NEW' : 'MOD'}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </aside>

          {selectedRelic && (
            <section className="flex flex-col gap-4 border-[1.4px] border-[#181A1F]/22 bg-[#FFFDF8] p-6 md:col-span-8">
              <div className="flex items-center justify-between border-b border-[#181A1F]/14 pb-3">
                <div>
                  <span className="font-mono-ui text-[10px] font-bold tracking-[0.14em] text-[#5B606B]">
                    PLUGIN ID // {selectedRelic.id}
                  </span>
                  <h2 className="text-xl font-black">编辑插件：{selectedRelic.name}</h2>
                </div>
                {baselineRelicMap.has(selectedRelic.id) ? (
                  <button
                    onClick={() => {
                      const base = baselineRelicMap.get(selectedRelic.id)!;
                      setRelics((prev) => prev.map((r) => (r.id === base.id ? base : r)));
                    }}
                    className="flex cursor-pointer items-center gap-1 border border-[#181A1F]/30 px-2.5 py-1 text-xs font-bold"
                  >
                    <RotateCcw size={13} />
                    还原原版
                  </button>
                ) : (
                  <button
                    onClick={() => {
                      setRelics((prev) => prev.filter((r) => r.id !== selectedRelic.id));
                      setSelectedRelicId(relics[0]?.id ?? '');
                    }}
                    className="flex cursor-pointer items-center gap-1 border border-[#E04832] bg-[#FFF5F3] px-2.5 py-1 text-xs font-bold text-[#E04832]"
                  >
                    <Trash2 size={13} />
                    删除草稿
                  </button>
                )}
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
                <label className="flex flex-col gap-1 text-xs font-bold">
                  <span className="text-[#5B606B]">插件名称</span>
                  <input
                    value={selectedRelic.name}
                    onChange={(e) => updateSelectedRelic({ name: e.target.value })}
                    className="border border-[#181A1F]/28 bg-[#FAF6EC] px-3 py-1.5 text-sm font-bold outline-none focus:border-[#2563EB]"
                  />
                </label>

                <label className="flex flex-col gap-1 text-xs font-bold">
                  <span className="text-[#5B606B]">稀有度 / 来源</span>
                  <select
                    value={selectedRelic.rarity}
                    onChange={(e) =>
                      updateSelectedRelic({ rarity: e.target.value as RelicRarity })
                    }
                    className="border border-[#181A1F]/28 bg-[#FAF6EC] px-2.5 py-1.5 text-xs font-bold outline-none"
                  >
                    {(Object.keys(RELIC_RARITY_LABELS) as RelicRarity[]).map((rk) => (
                      <option key={rk} value={rk}>
                        {RELIC_RARITY_LABELS[rk]}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="flex flex-col gap-1 text-xs font-bold">
                  <span className="text-[#5B606B]">所属角色</span>
                  <select
                    value={selectedRelic.owner}
                    onChange={(e) =>
                      updateSelectedRelic({ owner: e.target.value as CharacterId | 'neutral' })
                    }
                    className="border border-[#181A1F]/28 bg-[#FAF6EC] px-2.5 py-1.5 text-xs font-bold outline-none"
                  >
                    <option value="neutral">通用插件</option>
                    <option value="deepseek">DeepSeek 娘专属</option>
                    {CHARACTER_ORDER.filter((id) => id !== 'deepseek').map((id) => (
                      <option key={id} value={id}>
                        {getCharacterDef(id).name}专属
                      </option>
                    ))}
                  </select>
                </label>

                <label className="flex flex-col gap-1 text-xs font-bold">
                  <span className="text-[#5B606B]">图标样式</span>
                  <select
                    value={selectedRelic.motif}
                    onChange={(e) =>
                      updateSelectedRelic({ motif: e.target.value as RelicDef['motif'] })
                    }
                    className="border border-[#181A1F]/28 bg-[#FAF6EC] px-2.5 py-1.5 font-mono-ui text-xs font-bold outline-none"
                  >
                    {RELIC_MOTIFS.map((m) => (
                      <option key={m} value={m}>
                        {m}
                      </option>
                    ))}
                  </select>
                </label>
              </div>

              <label className="flex flex-col gap-1.5 text-xs font-bold">
                <span className="text-[#5B606B]">插件效果描述</span>
                <textarea
                  rows={3}
                  value={selectedRelic.description}
                  onChange={(e) => updateSelectedRelic({ description: e.target.value })}
                  className="border-[1.4px] border-[#181A1F]/30 bg-[#FAF6EC] p-3 text-sm leading-relaxed outline-none focus:border-[#2563EB]"
                />
              </label>

              <label className="flex flex-col gap-1 text-xs font-bold">
                <span className="text-[#B45309]">给 AI 同步插件逻辑时的备注（可选）</span>
                <input
                  value={selectedRelic.designerNote}
                  onChange={(e) => updateSelectedRelic({ designerNote: e.target.value })}
                  placeholder="例如：希望改为战斗胜利后触发，或只在精英房掉落..."
                  className="border border-[#F0BE00] bg-[#FEFCE8] px-3 py-2 text-xs outline-none"
                />
              </label>

              {/* Live Plugin Tooltip Preview */}
              <div className="mt-2">
                <div className="mb-2 font-mono-ui text-[10px] font-bold tracking-[0.14em] text-[#5B606B]">
                  PLUGIN PREVIEW // 游戏内悬浮卡片预览
                </div>
                <ArkFrame
                  chamfer={{ tl: 8, tr: 8, br: 8, bl: 8 }}
                  fill="#FFFDF8"
                  stroke="#181A1F"
                  strokeWidth={1.6}
                  className="max-w-md"
                >
                  <div className="w-full overflow-hidden">
                    <div className="flex items-center justify-between gap-2 bg-[#181A1F] px-4 py-2">
                      <span className="text-sm font-bold tracking-[0.06em] text-[#FFFDF8]">
                        {selectedRelic.name}
                      </span>
                      <span className="font-mono-ui text-[9.5px] tracking-[0.12em] text-[#F0BE00]">
                        {selectedRelic.owner === 'neutral'
                          ? 'PLUGIN'
                          : `${selectedRelic.owner.toUpperCase()} // 专属`}
                      </span>
                    </div>
                    <div className="flex items-center gap-3.5 px-4 py-3.5">
                      <ArkFrame
                        chamfer={{ tl: 7, tr: 7, br: 7, bl: 7 }}
                        fill="#F5EFE0"
                        stroke="rgba(24,26,31,0.28)"
                        strokeWidth={1.2}
                        className="h-12 w-12 shrink-0"
                      >
                        <RelicVectorGlyph relicId={selectedRelic.id} size={28} />
                      </ArkFrame>
                      <p className="text-xs leading-relaxed text-[#2B2F38]">
                        {selectedRelic.description}
                      </p>
                    </div>
                  </div>
                </ArkFrame>
              </div>
            </section>
          )}
        </div>
      )}

      {/* ==================== TAB 3: KEYWORD EDITOR ==================== */}
      {tab === 'keywords' && (
        <div className="mx-auto grid w-full max-w-[1360px] flex-1 grid-cols-1 gap-5 p-5 md:grid-cols-12">
          <aside className="flex flex-col gap-2 border-[1.4px] border-[#181A1F]/22 bg-[#FFFDF8] p-4 md:col-span-4">
            <div className="flex items-center justify-between border-b border-[#181A1F]/12 pb-2.5">
              <span className="text-sm font-black">快捷指令清单</span>
              <button
                onClick={addDraftKeyword}
                className="flex cursor-pointer items-center gap-1 bg-[#1D2026] px-2.5 py-1 text-xs font-bold text-[#F0BE00]"
              >
                <Plus size={14} />
                新增快捷指令
              </button>
            </div>
            <div className="space-y-1.5">
              {keywords.map((kw) => {
                const active = selectedKw?.id === kw.id;
                const dirty = isKeywordModified(kw, baselineKwMap);
                return (
                  <button
                    key={kw.id}
                    onClick={() => setSelectedKwId(kw.id)}
                    className={`flex w-full cursor-pointer items-center justify-between border px-3 py-2.5 text-left ${
                      active
                        ? 'border-[#181A1F] bg-[#1D2026] text-[#FFFFFF]'
                        : 'border-[#181A1F]/15 bg-[#FAF6EC] text-[#181A1F] hover:border-[#181A1F]/45'
                    }`}
                  >
                    <div>
                      <div className="text-sm font-black">{kw.term}</div>
                      <div className="font-mono-ui text-[10px] opacity-65">
                        {kw.en} · {kw.owner === 'neutral' ? '通用' : kw.owner.toUpperCase()}
                      </div>
                    </div>
                    {dirty && (
                      <span className="bg-[#F0BE00] px-1.5 py-0.5 font-mono-ui text-[9px] font-black text-[#181A1F]">
                        MOD
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </aside>

          {selectedKw && (
            <section className="flex flex-col gap-4 border-[1.4px] border-[#181A1F]/22 bg-[#FFFDF8] p-6 md:col-span-8">
              <div className="flex items-center justify-between border-b border-[#181A1F]/14 pb-3">
                <h2 className="text-xl font-black">编辑快捷指令：{selectedKw.term}</h2>
                {baselineKwMap.has(selectedKw.id) && (
                  <button
                    onClick={() => {
                      const base = baselineKwMap.get(selectedKw.id)!;
                      setKeywords((prev) => prev.map((k) => (k.id === base.id ? base : k)));
                    }}
                    className="flex cursor-pointer items-center gap-1 border border-[#181A1F]/30 px-2.5 py-1 text-xs font-bold"
                  >
                    <RotateCcw size={13} />
                    还原原版
                  </button>
                )}
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <label className="flex flex-col gap-1 text-xs font-bold">
                  <span className="text-[#5B606B]">中文词条名</span>
                  <input
                    value={selectedKw.term}
                    onChange={(e) => updateSelectedKw({ term: e.target.value })}
                    className="border border-[#181A1F]/28 bg-[#FAF6EC] px-3 py-1.5 text-sm font-bold outline-none"
                  />
                </label>
                <label className="flex flex-col gap-1 text-xs font-bold">
                  <span className="text-[#5B606B]">英文副标</span>
                  <input
                    value={selectedKw.en}
                    onChange={(e) => updateSelectedKw({ en: e.target.value })}
                    className="border border-[#181A1F]/28 bg-[#FAF6EC] px-3 py-1.5 font-mono-ui text-xs font-bold outline-none"
                  />
                </label>
                <label className="flex flex-col gap-1 text-xs font-bold">
                  <span className="text-[#5B606B]">所属角色</span>
                  <select
                    value={selectedKw.owner}
                    onChange={(e) =>
                      updateSelectedKw({ owner: e.target.value as CharacterId | 'neutral' })
                    }
                    className="border border-[#181A1F]/28 bg-[#FAF6EC] px-2.5 py-1.5 text-xs font-bold outline-none"
                  >
                    <option value="deepseek">DeepSeek 娘</option>
                    <option value="neutral">通用规则</option>
                    {CHARACTER_ORDER.filter((id) => id !== 'deepseek').map((id) => (
                      <option key={id} value={id}>
                        {getCharacterDef(id).name}
                      </option>
                    ))}
                  </select>
                </label>
              </div>

              <label className="flex flex-col gap-1.5 text-xs font-bold">
                <span className="text-[#5B606B]">机制说明文案</span>
                <textarea
                  rows={4}
                  value={selectedKw.description}
                  onChange={(e) => updateSelectedKw({ description: e.target.value })}
                  className="border-[1.4px] border-[#181A1F]/30 bg-[#FAF6EC] p-3 text-sm leading-relaxed outline-none focus:border-[#2563EB]"
                />
              </label>

              <label className="flex flex-col gap-1 text-xs font-bold">
                <span className="text-[#B45309]">给 AI 同步底层机制时的备注（可选）</span>
                <input
                  value={selectedKw.designerNote}
                  onChange={(e) => updateSelectedKw({ designerNote: e.target.value })}
                  placeholder="例如：希望改变触发时机、叠加上限或与其他快捷指令的互动方式..."
                  className="border border-[#F0BE00] bg-[#FEFCE8] px-3 py-2 text-xs outline-none"
                />
              </label>

              <div className="mt-2">
                <div className="mb-2 font-mono-ui text-[10px] font-bold tracking-[0.14em] text-[#5B606B]">
                  GAME TOOLTIP PREVIEW // 悬浮提示效果预览
                </div>
                <ArkFrame
                  chamfer={{ tl: 10, tr: 10, br: 10, bl: 10 }}
                  fill="#FFFDF8"
                  stroke="#181A1F"
                  strokeWidth={1.5}
                  className="max-w-md"
                >
                  <div className="w-full overflow-hidden">
                    <div className="flex items-center justify-between bg-[#1D2026] px-4 py-2">
                      <span className="flex items-center gap-2 text-sm font-black text-[#FFFFFF]">
                        <span
                          className="inline-block h-2.5 w-2.5"
                          style={{ backgroundColor: selectedKw.colorLight }}
                        />
                        {selectedKw.term}
                      </span>
                      <span className="font-mono-ui text-[10px] text-[#FFFFFF]/65">
                        {selectedKw.en}
                      </span>
                    </div>
                    <p className="p-4 text-xs leading-relaxed text-[#2B2F38]">
                      {selectedKw.description}
                    </p>
                  </div>
                </ArkFrame>
              </div>
            </section>
          )}
        </div>
      )}

      {/* ==================== TAB 3: ENEMY / ELITE / BOSS EDITOR ==================== */}
      {tab === 'enemies' && (
        <StudioEnemiesTab
          enemies={enemies}
          baselineMap={baselineEnemyMap}
          selectedId={selectedEnemyId}
          onSelect={setSelectedEnemyId}
          onChange={(next) =>
            setEnemies((prev) => prev.map((e) => (e.id === next.id ? next : e)))
          }
          onAddDraft={addDraftEnemy}
          onDeleteDraft={(id) => {
            setEnemies((prev) => prev.filter((e) => e.id !== id));
            setSelectedEnemyId(baselineEnemies[0]?.id ?? '');
          }}
          onTestBattle={(enemy) => {
            setActiveSandbox({
              kind: 'battle',
              run: buildBattleSandboxRun(
                [enemy.isDraft ? 'semantic_grimoire' : enemy.id],
                'open_source_test',
                ['deep_weights', 'think_crystal'],
                enemy
              ),
              label: `实战测试：${enemy.name}`,
            });
            setTab('sandbox');
          }}
        />
      )}

      {/* ==================== TAB 4: EVENT EDITOR ==================== */}
      {tab === 'events' && (
        <StudioEventsTab
          events={events}
          baselineMap={baselineEventMap}
          selectedId={selectedEventId}
          onSelect={setSelectedEventId}
          onChange={(next) =>
            setEvents((prev) => prev.map((e) => (e.id === next.id ? next : e)))
          }
          onAddDraft={addDraftEvent}
          onDeleteDraft={(id) => {
            setEvents((prev) => prev.filter((e) => e.id !== id));
            setSelectedEventId(baselineEvents[0]?.id ?? '');
          }}
          onPreviewEvent={(ev) => {
            setActiveSandbox({
              kind: 'event',
              run: buildEventSandboxRun(ev.id),
              label: `事件预览：${ev.title}`,
            });
            setTab('sandbox');
          }}
        />
      )}

      {/* ==================== TAB 5: LIVE UI & BATTLE SANDBOX ==================== */}
      {(tab === 'sandbox' || activeSandbox) && (
        <StudioSandboxPanel
          enemies={enemies}
          events={events}
          activeSandbox={activeSandbox}
          onLaunch={setActiveSandbox}
          onClose={() => setActiveSandbox(null)}
        />
      )}

      {/* ==================== TAB 6: REVIEW & SUBMIT ==================== */}
      {tab === 'review' && (
        <div className="mx-auto flex w-full max-w-[1100px] flex-1 flex-col gap-5 p-6">
          <div className="flex flex-wrap items-center justify-between gap-4 border-[1.5px] border-[#181A1F] bg-[#FFFDF8] p-5">
            <div>
              <h2 className="text-xl font-black">待同步变更清单</h2>
              <p className="mt-1 text-xs text-[#4A4F5A]">
                点击右侧「提交保存到 JSON」后，所有更改会写入仓库根目录的{' '}
                <code className="bg-[#F5EFE0] px-1.5 py-0.5 font-mono-ui font-bold">
                  design/content-spec.json
                </code>
                。随后在对话中告诉我即可批量重写对应卡牌/插件的引擎逻辑。
              </p>
            </div>
            <div className="flex items-center gap-2.5">
              <button
                onClick={copySyncPrompt}
                className="flex cursor-pointer items-center gap-1.5 border border-[#181A1F] bg-[#FFFDF8] px-4 py-2.5 text-xs font-black"
              >
                {copiedPrompt ? <Check size={14} /> : <Copy size={14} />}
                {copiedPrompt ? '已复制指令' : '复制 AI 同步指令'}
              </button>
              <button
                onClick={saveSpecToDisk}
                disabled={saving}
                className="flex cursor-pointer items-center gap-2 bg-[#1D2026] px-5 py-2.5 text-xs font-black text-[#F0BE00]"
              >
                <Save size={15} />
                {saving ? '写入中...' : '提交保存到 design/content-spec.json'}
              </button>
            </div>
          </div>

          {totalPending === 0 ? (
            <div className="border border-dashed border-[#181A1F]/28 bg-[#FFFDF8]/70 py-16 text-center text-sm font-medium text-[#5B606B]">
              当前还没有改动任何卡牌、插件或快捷指令描述——去前面标签页自由修改吧！
            </div>
          ) : (
            <>
              {modifiedKeywords.length > 0 && (
                <div className="space-y-2.5">
                  <h3 className="text-sm font-black tracking-wider">
                    变更快捷指令 ({modifiedKeywords.length})
                  </h3>
                  {modifiedKeywords.map((kw) => {
                    const base = baselineKwMap.get(kw.id);
                    return (
                      <div
                        key={kw.id}
                        className="border border-[#181A1F]/22 bg-[#FFFDF8] p-4 text-xs"
                      >
                        <div className="text-sm font-black">
                          {kw.term} <span className="font-mono-ui text-[#5B606B]">({kw.id})</span>
                        </div>
                        {base && (
                          <div className="mt-1.5 bg-[#FEE2E2] px-2.5 py-1.5 text-[#991B1B] line-through">
                            原：{base.description}
                          </div>
                        )}
                        <div className="mt-1 bg-[#DCFCE7] px-2.5 py-1.5 font-bold text-[#166534]">
                          新：{kw.description}
                        </div>
                        {kw.designerNote && (
                          <div className="mt-1 bg-[#FEFCE8] px-2.5 py-1 text-[#92400E]">
                            备注：{kw.designerNote}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}

              {modifiedRelics.length > 0 && (
                <div className="space-y-2.5">
                  <h3 className="text-sm font-black tracking-wider">
                    变更插件 ({modifiedRelics.length})
                  </h3>
                  {modifiedRelics.map((r) => {
                    const base = baselineRelicMap.get(r.id);
                    return (
                      <div
                        key={r.id}
                        className="border border-[#181A1F]/22 bg-[#FFFDF8] p-4 text-xs"
                      >
                        <div className="flex items-center justify-between">
                          <span className="text-sm font-black">
                            {r.name}{' '}
                            <span className="font-mono-ui text-[11px] font-normal text-[#5B606B]">
                              ({r.id})
                            </span>
                          </span>
                          <button
                            onClick={() => {
                              setSelectedRelicId(r.id);
                              setTab('relics');
                            }}
                            className="cursor-pointer font-bold text-[#2563EB] hover:underline"
                          >
                            去编辑 ›
                          </button>
                        </div>
                        {base && base.description !== r.description && (
                          <div className="mt-1.5 bg-[#FEE2E2] px-2.5 py-1.5 text-[#991B1B] line-through">
                            原：{base.description}
                          </div>
                        )}
                        <div className="mt-1 bg-[#DCFCE7] px-2.5 py-1.5 font-bold text-[#166534]">
                          新：{r.description}
                        </div>
                        {r.designerNote && (
                          <div className="mt-1 bg-[#FEFCE8] px-2.5 py-1 text-[#92400E]">
                            备注：{r.designerNote}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}

              {modifiedEnemies.length > 0 && (
                <div className="space-y-2.5">
                  <h3 className="text-sm font-black tracking-wider">
                    变更怪物 / 精英 / BOSS ({modifiedEnemies.length})
                  </h3>
                  {modifiedEnemies.map((e) => (
                    <div
                      key={e.id}
                      className="border border-[#181A1F]/22 bg-[#FFFDF8] p-4 text-xs"
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-sm font-black">
                          [{e.tier.toUpperCase()} · HP {e.maxHp}] {e.name}{' '}
                          <span className="font-mono-ui text-[11px] font-normal text-[#5B606B]">
                            ({e.id})
                          </span>
                        </span>
                        <button
                          onClick={() => {
                            setSelectedEnemyId(e.id);
                            setTab('enemies');
                          }}
                          className="cursor-pointer font-bold text-[#2563EB] hover:underline"
                        >
                          去编辑 ›
                        </button>
                      </div>
                      <div className="mt-1 font-mono-ui text-[11px] text-[#4A4F5A]">
                        意图序列：{e.intents.map((i) => `${i.label}(${i.type}:${i.value})`).join(' → ')}
                      </div>
                      {e.designerNote && (
                        <div className="mt-1 bg-[#FEFCE8] px-2.5 py-1 text-[#92400E]">
                          备注：{e.designerNote}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}

              {modifiedEvents.length > 0 && (
                <div className="space-y-2.5">
                  <h3 className="text-sm font-black tracking-wider">
                    变更随机事件 ({modifiedEvents.length})
                  </h3>
                  {modifiedEvents.map((ev) => (
                    <div
                      key={ev.id}
                      className="border border-[#181A1F]/22 bg-[#FFFDF8] p-4 text-xs"
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-sm font-black">
                          [{ev.code}] {ev.title}{' '}
                          <span className="font-mono-ui text-[11px] font-normal text-[#5B606B]">
                            ({ev.id})
                          </span>
                        </span>
                        <button
                          onClick={() => {
                            setSelectedEventId(ev.id);
                            setTab('events');
                          }}
                          className="cursor-pointer font-bold text-[#2563EB] hover:underline"
                        >
                          去编辑 ›
                        </button>
                      </div>
                      <div className="mt-1 text-[#2B2F38]">{ev.body}</div>
                      {ev.designerNote && (
                        <div className="mt-1 bg-[#FEFCE8] px-2.5 py-1 text-[#92400E]">
                          备注：{ev.designerNote}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}

              {modifiedCards.length > 0 && (
                <div className="space-y-2.5">
                  <h3 className="text-sm font-black tracking-wider">
                    变更卡牌 ({modifiedCards.length})
                  </h3>
                  {modifiedCards.map((c) => {
                    const base = baselineCardMap.get(c.id);
                    return (
                      <div
                        key={c.id}
                        className="border border-[#181A1F]/22 bg-[#FFFDF8] p-4 text-xs"
                      >
                        <div className="flex items-center justify-between">
                          <span className="text-sm font-black">
                            [{c.cost}费 · {RARITY_LABEL[c.rarity]}] {c.name}{' '}
                            <span className="font-mono-ui text-[11px] font-normal text-[#5B606B]">
                              ({c.id})
                            </span>
                          </span>
                          <button
                            onClick={() => {
                              setSelectedCardId(c.id);
                              setTab('cards');
                            }}
                            className="cursor-pointer font-bold text-[#2563EB] hover:underline"
                          >
                            去编辑 ›
                          </button>
                        </div>
                        {base && base.description !== c.description && (
                          <div className="mt-1.5 bg-[#FEE2E2] px-2.5 py-1.5 text-[#991B1B] line-through">
                            原：{base.description}
                          </div>
                        )}
                        <div className="mt-1 bg-[#DCFCE7] px-2.5 py-1.5 font-bold text-[#166534]">
                          新：{c.description}
                        </div>
                        {c.upgradeDescription &&
                          (!base || base.upgradeDescription !== c.upgradeDescription) && (
                            <div className="mt-1 bg-[#EFF6FF] px-2.5 py-1.5 font-bold text-[#1D4ED8]">
                              升级+：{c.upgradeDescription}
                            </div>
                          )}
                        {c.designerNote && (
                          <div className="mt-1 bg-[#FEFCE8] px-2.5 py-1 text-[#92400E]">
                            备注：{c.designerNote}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </>
          )}
        </div>
      )}
    </div>
  );
}
