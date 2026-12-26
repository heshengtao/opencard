import { useMemo, useState } from 'react';
import { ArrowLeft, Box } from 'lucide-react';
import { CARDS } from '../engine/data/cards';
import { CHARACTER_ORDER, getCharacterDef } from '../engine/data/characters';
import { RELIC_RARITY_COLOR, RELIC_RARITY_ORDER, RELICS } from '../engine/data/relics';
import type { CardKind, CardRarity, CharacterId, RelicRarity } from '../engine/types';
import { useI18n } from '../i18n';
import { ArkFrame, PORTRAIT_CROP } from './ArkShapes';
import { CardView } from './CardView';
import { CropMarks } from './EditorialDecor';
import { RelicBadge } from './GameArtUI';

type Tab = 'cards' | 'relics' | 'keywords';
type OwnerFilter = 'all' | CharacterId | 'neutral';

const RARITY_DOTS: { id: CardRarity; dot: string }[] = [
  { id: 'basic', dot: '#78716C' },
  { id: 'common', dot: '#475569' },
  { id: 'rare', dot: '#2563EB' },
  { id: 'epic', dot: '#7C3AED' },
  { id: 'legendary', dot: '#EA580C' },
  { id: 'mythic', dot: '#BE123C' },
];

const KIND_IDS: Array<'all' | CardKind> = ['all', 'attack', 'skill', 'power', 'status'];

const RARITY_ORDER: Record<CardRarity, number> = {
  mythic: 0,
  legendary: 1,
  epic: 2,
  rare: 3,
  common: 4,
  basic: 5,
  status: 6,
};

const RELIC_RARITY_FILTER_LIST: Array<'all' | RelicRarity> = [
  'all',
  'starter',
  'common',
  'rare',
  'shop',
  'boss',
  'event',
];

function OwnerFilterStrip({
  value,
  onChange,
  playableCharacters,
  wipCount,
}: {
  value: OwnerFilter;
  onChange: (next: OwnerFilter) => void;
  playableCharacters: CharacterId[];
  wipCount: number;
}) {
  const { ui, tCharacter } = useI18n();
  return (
    <div className="flex flex-wrap items-center gap-2.5">
      <button
        onClick={() => onChange('all')}
        className="cursor-pointer transition-transform hover:-translate-y-0.5"
      >
        <ArkFrame
          chamfer={{ tl: 8, tr: 8, br: 8, bl: 8 }}
          fill={value === 'all' ? '#1D2026' : '#FFFDF8'}
          stroke={value === 'all' ? '#1D2026' : 'rgba(24,26,31,0.34)'}
          strokeWidth={1.3}
          cornerAccent={value === 'all' ? 'yellow-bottom' : 'none'}
          className="h-[58px] min-w-[92px]"
        >
          <span
            className="flex items-center gap-2.5 px-4 text-[13px] font-black"
            style={{ color: value === 'all' ? '#FFFFFF' : '#181A1F' }}
          >
            <span className="grid grid-cols-2 gap-[3px]">
              <span className="h-[5px] w-[5px] bg-[#F0BE00]" />
              <span className="h-[5px] w-[5px] bg-[#F0BE00]" />
              <span className="h-[5px] w-[5px] bg-[#F0BE00]" />
              <span className="h-[5px] w-[5px] bg-[#F0BE00]" />
            </span>
            {ui.common.all}
          </span>
        </ArkFrame>
      </button>

      {playableCharacters.map((id) => {
        const c = tCharacter(id);
        const crop = PORTRAIT_CROP[id];
        const active = value === id;
        return (
          <button
            key={id}
            onClick={() => onChange(id)}
            title={c.name}
            className={`cursor-pointer overflow-hidden transition-transform duration-150 ${
              active ? '-translate-y-0.5 scale-[1.04]' : 'opacity-88 hover:opacity-100'
            }`}
          >
            <ArkFrame
              chamfer={{ tl: 8, tr: 8, br: 8, bl: 8 }}
              fill="#EDE7D9"
              stroke={active ? '#181A1F' : 'rgba(24,26,31,0.3)'}
              strokeWidth={active ? 2 : 1.2}
              shadow={active ? 'drop-shadow(0 6px 12px rgba(24,26,31,0.18))' : undefined}
              className="h-[58px] w-[86px] overflow-hidden"
            >
              <div className="relative h-[58px] w-[86px] overflow-hidden">
                <img
                  src={c.sprite}
                  alt={c.name}
                  draggable={false}
                  className="pointer-events-none h-full w-full object-cover"
                  style={{
                    objectPosition: crop.chipOrigin,
                    transform: `scale(${crop.chipScale})`,
                    transformOrigin: crop.chipOrigin,
                  }}
                />
                <div className="pointer-events-none absolute inset-x-0 bottom-0 flex items-center justify-center gap-1 bg-[#FFFDF8]/96 px-1 py-[2px]">
                  <span
                    className="inline-block h-[3px] w-2 shrink-0"
                    style={{ backgroundColor: c.accentColor }}
                  />
                  <span className="truncate font-mono-ui text-[9.5px] font-bold text-[#181A1F]">
                    {c.watermark}
                  </span>
                </div>
              </div>
            </ArkFrame>
          </button>
        );
      })}

      <button
        onClick={() => onChange('neutral')}
        className="cursor-pointer transition-transform hover:-translate-y-0.5"
      >
        <ArkFrame
          chamfer={{ tl: 8, tr: 8, br: 8, bl: 8 }}
          fill={value === 'neutral' ? '#1D2026' : '#EAE4D4'}
          stroke={value === 'neutral' ? '#1D2026' : 'rgba(24,26,31,0.3)'}
          strokeWidth={1.3}
          className="h-[58px] min-w-[76px]"
        >
          <div
            className="flex flex-col items-center justify-center gap-0.5 px-2.5 text-[11px] font-black"
            style={{ color: value === 'neutral' ? '#FFFFFF' : '#181A1F' }}
          >
            <Box size={17} strokeWidth={2.2} />
            <span>{ui.knowledge.neutralFilter}</span>
          </div>
        </ArkFrame>
      </button>

      {wipCount > 0 && (
        <span className="ml-1 border border-dashed border-[#181A1F]/28 bg-[#FFFDF8]/70 px-3 py-2 font-mono-ui text-[10.5px] font-bold text-[#5B606B]">
          {ui.knowledge.wipNotice(wipCount)}
        </span>
      )}
    </div>
  );
}

export function KnowledgeBaseScreen({ onBack }: { onBack: () => void }) {
  const { ui, tCharacter, tRelic, tKeywords } = useI18n();
  const [tab, setTab] = useState<Tab>('cards');
  const [ownerFilter, setOwnerFilter] = useState<OwnerFilter>('all');
  const [rarityFilter, setRarityFilter] = useState<'all' | CardRarity>('all');
  const [kindFilter, setKindFilter] = useState<'all' | CardKind>('all');
  const [previewUpgrade, setPreviewUpgrade] = useState(false);
  const [relicOwnerFilter, setRelicOwnerFilter] = useState<OwnerFilter>('all');
  const [relicRarityFilter, setRelicRarityFilter] = useState<'all' | RelicRarity>('all');
  const [keywordOwnerFilter, setKeywordOwnerFilter] = useState<OwnerFilter>('all');

  const playableCharacters = useMemo(
    () => CHARACTER_ORDER.filter((id) => getCharacterDef(id).playable),
    []
  );
  const wipCount = CHARACTER_ORDER.length - playableCharacters.length;

  const allCards = useMemo(() => Object.values(CARDS), []);
  const filteredCards = useMemo(() => {
    return allCards
      .filter((c) => (ownerFilter === 'all' ? true : c.owner === ownerFilter))
      .filter((c) => (rarityFilter === 'all' ? true : c.rarity === rarityFilter))
      .filter((c) => (kindFilter === 'all' ? true : c.kind === kindFilter))
      .sort((a, b) => {
        const rd = RARITY_ORDER[a.rarity] - RARITY_ORDER[b.rarity];
        if (rd !== 0) return rd;
        return a.cost - b.cost;
      });
  }, [allCards, ownerFilter, rarityFilter, kindFilter]);

  const allRelics = useMemo(
    () =>
      Object.keys(RELICS)
        .map((id) => tRelic(id))
        .sort((a, b) => {
          const rd = RELIC_RARITY_ORDER[a.rarity] - RELIC_RARITY_ORDER[b.rarity];
          if (rd !== 0) return rd;
          return Number(Boolean(b.owner)) - Number(Boolean(a.owner));
        }),
    [tRelic]
  );
  const filteredRelics = useMemo(
    () =>
      allRelics
        .filter((r) =>
          relicOwnerFilter === 'all'
            ? true
            : relicOwnerFilter === 'neutral'
              ? !r.owner
              : r.owner === relicOwnerFilter
        )
        .filter((r) => (relicRarityFilter === 'all' ? true : r.rarity === relicRarityFilter)),
    [allRelics, relicOwnerFilter, relicRarityFilter]
  );
  const localizedKeywords = tKeywords();
  const keywordGroups = useMemo(
    () =>
      [
        ...playableCharacters.map((id) => {
          const c = tCharacter(id);
          return {
            key: id as OwnerFilter,
            title: ui.knowledge.charMechanicsTitle(c.name),
            subtitle: `${c.watermark} // ${c.archetypes.join(' · ')}`,
            accent: c.accentColor,
            items: localizedKeywords.filter((k) => k.owner === id),
          };
        }),
        {
          key: 'neutral' as OwnerFilter,
          title: ui.knowledge.neutralKeywordsTitle,
          subtitle: 'SYSTEM // UNIVERSAL',
          accent: '#475569',
          items: localizedKeywords.filter((k) => k.owner === 'neutral'),
        },
      ].filter((g) => (keywordOwnerFilter === 'all' ? true : g.key === keywordOwnerFilter)),
    [playableCharacters, tCharacter, ui, localizedKeywords, keywordOwnerFilter]
  );
  const displayedKeywordCount = keywordGroups.reduce((acc, g) => acc + g.items.length, 0);

  return (
    <div className="ark-surface relative flex min-h-screen w-full flex-col overflow-x-hidden">
      <CropMarks showSlashes={false} />

      {/* Subtle architectural tower silhouette behind top header */}
      <img
        src="/assets/decor/tower_blueprint_v3.png"
        alt=""
        draggable={false}
        className="pointer-events-none fixed right-[6%] top-0 z-0 h-[55vh] w-auto select-none object-contain mix-blend-multiply opacity-20"
      />

      {/* Top Arknights Header (1:1 to v3_04_knowledge_base.png!) */}
      <header className="ark-enter-top sticky top-0 z-30 border-b-[1.5px] border-[#181A1F]/16 bg-[#F5EFE0]/94 px-6 pb-3.5 pt-4 backdrop-blur-sm md:px-12">
        <div className="mx-auto max-w-[1400px]">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-4">
              {/* Chamfered matte-black Return button */}
              <button
                onClick={onBack}
                className="cursor-pointer transition-transform hover:-translate-x-0.5"
              >
                <ArkFrame
                  shape="bevel-tab"
                  fill="#1D2026"
                  stroke="#1D2026"
                  strokeWidth={1.2}
                  className="h-[34px]"
                >
                  <span className="flex items-center gap-1.5 px-5 text-xs font-bold tracking-[0.08em] text-[#FFFFFF]">
                    <ArrowLeft size={14} strokeWidth={2.5} />
                    <span>{ui.common.back}</span>
                  </span>
                </ArkFrame>
              </button>

              <span className="h-7 w-[6px] bg-[#F0BE00]" />

              <div className="flex items-baseline gap-2.5">
                <h1 className="text-[26px] font-black tracking-[0.06em] text-[#181A1F] md:text-[30px]">
                  {ui.knowledge.title}
                </h1>
                <span className="hidden font-mono-ui text-[13px] font-semibold tracking-[0.18em] text-[#4A4F5A] sm:inline">
                  // COMPENDIUM
                </span>
              </div>
            </div>

            <div className="hidden items-center gap-2 font-mono-ui text-[12px] font-bold tracking-[0.12em] text-[#181A1F] md:flex">
              <span className="inline-block h-4 w-[10px] bg-[#F0BE00]" style={{ transform: 'skewX(-24deg)' }} />
              <span className="font-black">{ui.home.title}</span>
              <span className="font-normal text-[#5B606B]">/ EVAL ∞</span>
            </div>
          </div>

          {/* Asymmetric Beveled Closed-Outline Arknights Tabs */}
          <nav className="mt-4 flex flex-wrap items-center gap-3">
            {(
              [
                { id: 'cards', label: ui.knowledge.tabCards },
                { id: 'relics', label: ui.knowledge.tabPlugins },
                { id: 'keywords', label: ui.knowledge.tabKeywords },
              ] as const
            ).map((item) => {
              const active = tab === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => setTab(item.id)}
                  className="cursor-pointer transition-transform hover:-translate-y-0.5"
                >
                  <ArkFrame
                    shape="bevel-tab"
                    fill={active ? '#1D2026' : 'rgba(255,253,248,0.88)'}
                    stroke={active ? '#1D2026' : 'rgba(24,26,31,0.34)'}
                    strokeWidth={1.3}
                    cornerAccent={active ? 'yellow-bottom' : 'none'}
                    shadow={active ? 'drop-shadow(0 4px 10px rgba(24,26,31,0.18))' : undefined}
                    className="h-[40px] min-w-[164px]"
                  >
                    <span
                      className="px-7 text-[14px] font-black tracking-[0.08em]"
                      style={{ color: active ? '#FFFFFF' : '#181A1F' }}
                    >
                      {item.label}
                    </span>
                  </ArkFrame>
                </button>
              );
            })}
          </nav>
        </div>
      </header>

      <main className="ark-enter-up ark-delay-1 relative z-20 mx-auto w-full max-w-[1400px] flex-1 px-6 py-6 md:px-12">
        {tab === 'cards' && (
          <>
            {/* Filter Strip (1:1 to v3_04_knowledge_base.png!) */}
            <div className="mb-7 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <OwnerFilterStrip
                  value={ownerFilter}
                  onChange={setOwnerFilter}
                  playableCharacters={playableCharacters}
                  wipCount={wipCount}
                />

                {/* Right: Rarity Pill Chips + Upgrade Preview Switch */}
                <div className="flex flex-wrap items-center gap-2.5">
                  <span className="hidden h-7 w-[1px] bg-[#181A1F]/18 xl:inline-block" />

                  <div className="flex flex-wrap items-center gap-2">
                    {RARITY_DOTS.map((g) => {
                      const active = rarityFilter === g.id;
                      return (
                        <button
                          key={g.id}
                          onClick={() => setRarityFilter(active ? 'all' : g.id)}
                          className={`flex cursor-pointer items-center gap-1.5 rounded-full border-[1.4px] px-3.5 py-1.5 text-xs font-bold transition-all ${
                            active
                              ? 'border-[#181A1F] bg-[#1D2026] text-[#FFFFFF] shadow-xs'
                              : 'border-[#181A1F]/24 bg-[#FFFDF8] text-[#181A1F] hover:border-[#181A1F]'
                          }`}
                        >
                          <span
                            className="inline-block h-2.5 w-2.5 rounded-full"
                            style={{ backgroundColor: g.dot }}
                          />
                          <span>{ui.rarities[g.id]}</span>
                        </button>
                      );
                    })}
                  </div>

                  <span className="h-7 w-[1px] bg-[#181A1F]/18" />

                  <button
                    onClick={() => setPreviewUpgrade((v) => !v)}
                    className="flex cursor-pointer items-center gap-2.5 py-1 text-[13px] font-black text-[#181A1F]"
                  >
                    <span>{ui.knowledge.upgradePreview}</span>
                    <span
                      className="relative inline-flex h-[24px] w-[46px] items-center rounded-full border border-[#181A1F]/20 transition-colors"
                      style={{ backgroundColor: previewUpgrade ? '#F0BE00' : '#DED9CC' }}
                    >
                      <span
                        className="inline-block h-[18px] w-[18px] rounded-full bg-[#FFFFFF] shadow-sm transition-transform"
                        style={{ transform: previewUpgrade ? 'translateX(24px)' : 'translateX(3px)' }}
                      />
                    </span>
                  </button>
                </div>
              </div>

              {/* Subtle Type Filter Row */}
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#181A1F]/14 pb-2.5">
                <div className="flex flex-wrap items-center gap-1.5">
                  {KIND_IDS.map((fid) => {
                    const active = kindFilter === fid;
                    return (
                      <button
                        key={fid}
                        onClick={() => setKindFilter(fid)}
                        className={`cursor-pointer px-3 py-1 text-xs font-bold tracking-[0.06em] transition-colors ${
                          active
                            ? 'border-b-2 border-[#E04832] text-[#E04832]'
                            : 'text-[#5B606B] hover:text-[#181A1F]'
                        }`}
                      >
                        {fid === 'all' ? ui.common.all : ui.kinds[fid]}
                      </button>
                    );
                  })}
                  {rarityFilter !== 'all' && (
                    <button
                      onClick={() => setRarityFilter('all')}
                      className="ml-2 cursor-pointer font-mono-ui text-[10.5px] font-bold text-[#2563EB] hover:underline"
                    >
                      {ui.knowledge.clearRarity}
                    </button>
                  )}
                </div>
                <span className="font-mono-ui text-[11px] font-bold tracking-[0.14em] text-[#5B606B]">
                  {ui.knowledge.displaying(filteredCards.length, allCards.length)}
                </span>
              </div>
            </div>

            {filteredCards.length === 0 ? (
              <div className="py-20 text-center text-sm font-medium text-[#5B606B]">
                {ui.knowledge.emptyCards}
              </div>
            ) : (
              <div className="flex flex-wrap justify-center gap-7 pb-14">
                {filteredCards.map((def) => (
                  <div
                    key={def.id}
                    className="group relative transition-transform duration-150 hover:z-20 hover:-translate-y-2"
                  >
                    <span className="pointer-events-none absolute -inset-2.5 opacity-0 transition-opacity duration-100 group-hover:opacity-100">
                      <span className="absolute left-0 top-0 h-5 w-5 border-l-[3.5px] border-t-[3.5px] border-[#F0BE00]" />
                      <span className="absolute right-0 top-0 h-5 w-5 border-r-[3.5px] border-t-[3.5px] border-[#F0BE00]" />
                      <span className="absolute bottom-0 left-0 h-5 w-5 border-b-[3.5px] border-l-[3.5px] border-[#F0BE00]" />
                      <span className="absolute bottom-0 right-0 h-5 w-5 border-b-[3.5px] border-r-[3.5px] border-[#F0BE00]" />
                    </span>

                    <CardView
                      instance={{
                        uid: `kb_${def.id}`,
                        defId: def.id,
                        upgraded: previewUpgrade && Boolean(def.upgrade),
                      }}
                      scale={0.82}
                      playable
                      showKeywords
                    />
                  </div>
                ))}
              </div>
            )}
          </>
        )}

        {tab === 'relics' && (
          <div className="space-y-6 pb-14">
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <OwnerFilterStrip
                  value={relicOwnerFilter}
                  onChange={setRelicOwnerFilter}
                  playableCharacters={playableCharacters}
                  wipCount={wipCount}
                />

                <div className="flex flex-wrap items-center gap-2">
                  <span className="hidden h-7 w-[1px] bg-[#181A1F]/18 xl:inline-block" />
                  {RELIC_RARITY_FILTER_LIST.filter((rr) => rr !== 'all').map((rr) => {
                    const active = relicRarityFilter === rr;
                    const dotColor = RELIC_RARITY_COLOR[rr].border;
                    return (
                      <button
                        key={rr}
                        onClick={() => setRelicRarityFilter(active ? 'all' : rr)}
                        className={`flex cursor-pointer items-center gap-1.5 rounded-full border-[1.4px] px-3.5 py-1.5 text-xs font-bold transition-all ${
                          active
                            ? 'border-[#181A1F] bg-[#1D2026] text-[#FFFFFF] shadow-xs'
                            : 'border-[#181A1F]/24 bg-[#FFFDF8] text-[#181A1F] hover:border-[#181A1F]'
                        }`}
                      >
                        <span
                          className="inline-block h-2.5 w-2.5 rounded-full"
                          style={{ backgroundColor: dotColor }}
                        />
                        <span>{ui.relicRarities[rr]}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#181A1F]/14 pb-2.5">
                <div className="flex flex-wrap items-center gap-2">
                  {relicRarityFilter !== 'all' && (
                    <button
                      onClick={() => setRelicRarityFilter('all')}
                      className="cursor-pointer font-mono-ui text-[10.5px] font-bold text-[#2563EB] hover:underline"
                    >
                      {ui.knowledge.clearRarity}
                    </button>
                  )}
                </div>
                <span className="font-mono-ui text-[11px] font-bold tracking-[0.14em] text-[#5B606B]">
                  {ui.knowledge.displaying(filteredRelics.length, allRelics.length)}
                </span>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
              {filteredRelics.map((r) => {
                const pal = RELIC_RARITY_COLOR[r.rarity];
                return (
                  <ArkFrame
                    key={r.id}
                    chamfer={{ tl: 10, tr: 10, br: 10, bl: 10 }}
                    fill="#FFFDF8"
                    stroke={r.rarity === 'boss' ? '#E04832' : 'rgba(24,26,31,0.32)'}
                    strokeWidth={r.rarity === 'boss' ? 1.6 : 1.3}
                    shadow="drop-shadow(0 4px 12px rgba(24,26,31,0.06))"
                  >
                    <div className="relative flex w-full items-center gap-4 p-5">
                      <span
                        className="absolute inset-y-3 left-0 w-[4px]"
                        style={{ backgroundColor: pal.border }}
                      />
                      <RelicBadge relicId={r.id} size={56} showTooltip={false} />
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <h3 className="text-base font-black tracking-wider text-[#181A1F]">
                            {r.name}
                          </h3>
                          <span
                            className="border px-1.5 py-[1px] font-mono-ui text-[9px] font-black tracking-[0.08em]"
                            style={{
                              backgroundColor: pal.bg,
                              color: pal.text,
                              borderColor: pal.border,
                            }}
                          >
                            {ui.relicRarities[r.rarity]}
                          </span>
                          {r.owner && (
                            <span className="bg-[#181A1F] px-1.5 py-[1px] font-mono-ui text-[8.5px] font-bold tracking-[0.1em] text-[#F0BE00]">
                              {r.owner.toUpperCase()}
                            </span>
                          )}
                        </div>
                        <p className="mt-1.5 text-xs leading-relaxed text-[#4A4F5A]">
                          {r.description}
                        </p>
                      </div>
                    </div>
                  </ArkFrame>
                );
              })}
            </div>
          </div>
        )}

        {tab === 'keywords' && (
          <div className="space-y-8 pb-14">
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <OwnerFilterStrip
                  value={keywordOwnerFilter}
                  onChange={setKeywordOwnerFilter}
                  playableCharacters={playableCharacters}
                  wipCount={wipCount}
                />
              </div>
              <div className="flex flex-wrap items-center justify-end gap-2 border-b border-[#181A1F]/14 pb-2.5">
                <span className="font-mono-ui text-[11px] font-bold tracking-[0.14em] text-[#5B606B]">
                  {ui.knowledge.displaying(displayedKeywordCount, localizedKeywords.length)}
                </span>
              </div>
            </div>

            {keywordGroups.map((group) => (
              <section key={group.key}>
                <div className="mb-3.5 flex items-center gap-3 border-b border-[#181A1F]/14 pb-2">
                  <span className="h-5 w-[5px]" style={{ backgroundColor: group.accent }} />
                  <h2 className="text-base font-black tracking-[0.06em] text-[#181A1F]">
                    {group.title}
                  </h2>
                  <span className="font-mono-ui text-[10.5px] font-semibold tracking-[0.14em] text-[#5B606B]">
                    {group.subtitle}
                  </span>
                </div>
                <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
                  {group.items.map((kw) => (
                    <ArkFrame
                      key={kw.id}
                      chamfer={{ tl: 10, tr: 10, br: 10, bl: 10 }}
                      fill="#FFFDF8"
                      stroke="#181A1F"
                      strokeWidth={1.4}
                      shadow="drop-shadow(0 4px 12px rgba(24,26,31,0.06))"
                    >
                      <div className="h-full w-full overflow-hidden">
                        <div className="flex items-center justify-between bg-[#1D2026] px-4 py-2.5">
                          <span className="flex items-center gap-2 text-[15px] font-black tracking-[0.06em] text-[#FFFDF8]">
                            <span
                              className="inline-block h-2.5 w-2.5"
                              style={{ backgroundColor: group.accent === '#475569' ? '#F0BE00' : group.accent }}
                            />
                            {kw.term}
                          </span>
                          <span className="font-mono-ui text-[9.5px] tracking-[0.14em] text-[#FFFDF8]/60">
                            {kw.en}
                          </span>
                        </div>
                        <p className="px-4 py-3.5 text-[12.5px] font-medium leading-relaxed text-[#2B2F38]">
                          {kw.description}
                        </p>
                      </div>
                    </ArkFrame>
                  ))}
                </div>
              </section>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}
