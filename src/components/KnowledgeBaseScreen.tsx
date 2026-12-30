import { useEffect, useMemo, useState } from 'react';
import { ArrowLeft, Box } from 'lucide-react';
import { AFFIX_RARITY_ORDER, AFFIXES, ALL_AFFIX_IDS } from '../engine/data/affixes';
import { CARDS } from '../engine/data/cards';
import { CHARACTER_ORDER, getCharacterDef } from '../engine/data/characters';
import { RELIC_RARITY_COLOR, RELIC_RARITY_ORDER, RELICS } from '../engine/data/relics';
import type { CardKind, CardRarity, CharacterId, RelicRarity } from '../engine/types';
import { useI18n } from '../i18n';
import { ArkFrame, PORTRAIT_CROP } from './ArkShapes';
import { CardZoomModal } from './CardZoomModal';
import { CardView, VinylHoloSticker } from './CardView';
import { CropMarks, V2GeometricBackdrop } from './EditorialDecor';
import { EnemyCompendiumView } from './EnemyCompendiumView';
import { RelicBadge } from './GameArtUI';
import { SettingsButton } from './SettingsButton';

type Tab = 'cards' | 'relics' | 'affixes' | 'enemies' | 'keywords';
type OwnerFilter = 'all' | CharacterId | 'neutral';

const RARITY_DOTS: { id: CardRarity; dot: string }[] = [
  { id: 'basic', dot: '#78716C' },
  { id: 'common', dot: '#475569' },
  { id: 'rare', dot: '#2563EB' },
  { id: 'epic', dot: '#7C3AED' },
  { id: 'legendary', dot: '#EA580C' },
  { id: 'mythic', dot: '#BE123C' },
  { id: 'special', dot: '#0F766E' },
];

const KIND_IDS: Array<'all' | CardKind> = ['all', 'attack', 'skill', 'power', 'status', 'gift'];

/** Shared label + pill switch used by the card filter bar (co-op / upgrade preview). */
function FilterSwitch({
  label,
  active,
  onToggle,
  compact,
  dataAttr,
}: {
  label: string;
  active: boolean;
  onToggle: () => void;
  compact: boolean;
  dataAttr?: string;
}) {
  const attrs = dataAttr ? { [dataAttr]: 'true' } : {};
  return (
    <button
      type="button"
      role="switch"
      aria-checked={active}
      onClick={onToggle}
      {...attrs}
      className={`flex shrink-0 cursor-pointer items-center font-black text-[#181A1F] ${
        compact
          ? 'gap-1.5 py-0.5 text-[11px]'
          : 'gap-2.5 py-1 text-[13px] max-xl:min-h-[36px]'
      }`}
    >
      <span className="whitespace-nowrap">{label}</span>
      <span
        className={`relative inline-flex items-center rounded-full border border-[#181A1F]/20 transition-colors ${
          compact ? 'h-[20px] w-[38px]' : 'h-[24px] w-[46px]'
        }`}
        style={{ backgroundColor: active ? '#F0BE00' : '#DED9CC' }}
      >
        <span
          className={`inline-block rounded-full bg-[#FFFFFF] shadow-sm transition-transform ${
            compact ? 'h-[14px] w-[14px]' : 'h-[18px] w-[18px]'
          }`}
          style={{
            transform: active
              ? compact
                ? 'translateX(20px)'
                : 'translateX(24px)'
              : 'translateX(3px)',
          }}
        />
      </span>
    </button>
  );
}

const RARITY_ORDER: Record<CardRarity, number> = {
  mythic: 0,
  legendary: 1,
  epic: 2,
  rare: 3,
  common: 4,
  basic: 5,
  special: 6,
  status: 7,
};

const RELIC_RARITY_FILTER_LIST: Array<'all' | RelicRarity> = [
  'all',
  'starter',
  'common',
  'rare',
  'shop',
  'boss',
  'event',
  'virus',
];

function OwnerFilterStrip({
  value,
  onChange,
  playableCharacters,
  wipCount,
  compact = false,
}: {
  value: OwnerFilter;
  onChange: (next: OwnerFilter) => void;
  playableCharacters: CharacterId[];
  wipCount: number;
  compact?: boolean;
}) {
  const { ui, tCharacter } = useI18n();
  return (
    <div className={`flex flex-wrap items-center px-1 py-1.5 ${compact ? 'gap-1.5' : 'gap-2.5'}`}>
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
          className={compact ? 'h-[38px] min-w-[60px]' : 'h-[58px] min-w-[92px]'}
        >
          <span
            className={`flex items-center font-black ${compact ? 'gap-1.5 px-2.5 text-[11px]' : 'gap-2.5 px-4 text-[13px]'}`}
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
              className={`overflow-hidden ${compact ? 'h-[38px] w-[66px]' : 'h-[58px] w-[86px]'}`}
            >
              <div className={`relative overflow-hidden ${compact ? 'h-[38px] w-[66px]' : 'h-[58px] w-[86px]'}`}>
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
                  <span className={`truncate font-mono-ui font-bold text-[#181A1F] ${compact ? 'text-[8px]' : 'text-[9.5px]'}`}>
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
          className={compact ? 'h-[38px] min-w-[56px]' : 'h-[58px] min-w-[76px]'}
        >
          <div
            className={`flex items-center justify-center font-black ${
              compact ? 'flex-row gap-1 px-2 text-[10px]' : 'flex-col gap-0.5 px-2.5 text-[11px]'
            }`}
            style={{ color: value === 'neutral' ? '#FFFFFF' : '#181A1F' }}
          >
            <Box size={compact ? 14 : 17} strokeWidth={2.2} />
            <span>{ui.knowledge.neutralFilter}</span>
          </div>
        </ArkFrame>
      </button>

      {wipCount > 0 && (
        <span className={`font-mono-ui font-bold text-[#5B606B] ${
          compact
            ? 'max-w-[120px] truncate px-1 py-0.5 text-[9px]'
            : 'ml-1 border border-dashed border-[#181A1F]/28 bg-[#FFFDF8]/70 px-3 py-2 text-[10.5px]'
        }`}>
          {ui.knowledge.wipNotice(wipCount)}
        </span>
      )}
    </div>
  );
}

export function KnowledgeBaseScreen({ onBack }: { onBack: () => void }) {
  const { locale, ui, tCharacter, tRelic, tKeywords } = useI18n();
  const isEn = locale === 'en';
  const [tab, setTab] = useState<Tab>('cards');
  const [ownerFilter, setOwnerFilter] = useState<OwnerFilter>('all');
  const [rarityFilter, setRarityFilter] = useState<'all' | CardRarity>('all');
  const [kindFilter, setKindFilter] = useState<'all' | CardKind>('all');
  const [coopOnlyFilter, setCoopOnlyFilter] = useState(false);
  const [previewUpgrade, setPreviewUpgrade] = useState(false);
  const [zoomCardId, setZoomCardId] = useState<string | null>(null);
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
      .filter((c) => (coopOnlyFilter ? Boolean(c.coopOnly) : true))
      .filter((c) => (ownerFilter === 'all' ? true : c.owner === ownerFilter))
      .filter((c) => (rarityFilter === 'all' ? true : c.rarity === rarityFilter))
      .filter((c) => (kindFilter === 'all' ? true : c.kind === kindFilter))
      .sort((a, b) => {
        const rd = RARITY_ORDER[a.rarity] - RARITY_ORDER[b.rarity];
        if (rd !== 0) return rd;
        return a.cost - b.cost;
      });
  }, [allCards, ownerFilter, rarityFilter, kindFilter, coopOnlyFilter]);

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

  const [viewportW, setViewportW] = useState(() =>
    typeof window === 'undefined' ? 1440 : window.innerWidth
  );
  useEffect(() => {
    const onResize = () => setViewportW(window.innerWidth);
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);
  const compact = viewportW < 1024;
  const compactCols = 3;
  const compactGap = 8;
  const compactPadding = viewportW < 640 ? 24 : viewportW < 768 ? 48 : 96;
  const compactCardW =
    (viewportW - compactPadding - compactGap * (compactCols - 1)) / compactCols;
  const compactCardScale = compact
    ? Math.min(0.78, Math.floor((compactCardW / 240) * 100) / 100)
    : 0.82;

  const zoomDef = zoomCardId ? CARDS[zoomCardId] : undefined;

  return (
    <div data-screen="knowledge" className="ark-surface relative flex h-full min-h-0 w-full flex-1 flex-col overflow-hidden">
      <V2GeometricBackdrop topLeftColor="#64748B" bottomRightColor="#F0BE00" />
      <CropMarks showSlashes={false} />

      {/* Top Flat Matte v2 Header */}
      <header
        data-knowledge-header="true"
        style={{ paddingTop: 'calc(0.5rem + env(safe-area-inset-top, 0px))' }}
        className="relative z-30 shrink-0 border-b-[1.5px] border-[#181A1F] bg-[#FAF6EC] px-3 pb-2 sm:px-6 md:px-12 md:py-3.5"
      >
        <div className="mx-auto max-w-[1400px]">
          <div className="flex flex-nowrap items-center justify-between gap-3">
            <div className="flex items-center gap-4">
              {/* Chamfered matte-black Return button */}
              <button
                onClick={onBack}
                className="shrink-0 cursor-pointer transition-transform hover:-translate-x-0.5"
              >
                <ArkFrame
                  shape="bevel-tab"
                  fill="#1D2026"
                  stroke="#1D2026"
                  strokeWidth={1.2}
                  className="h-[36px] xl:h-[34px]"
                >
                  <span className="flex items-center gap-1.5 whitespace-nowrap px-4 text-xs font-bold tracking-[0.08em] text-[#FFFFFF] sm:px-5">
                    <ArrowLeft size={14} strokeWidth={2.5} />
                    <span>{ui.common.back}</span>
                  </span>
                </ArkFrame>
              </button>

              <svg viewBox="0 0 14 16" width={12} height={14} className="shrink-0">
                <polygon points="1,1 13,8 1,15" fill="#F0BE00" />
              </svg>

              <div className="flex items-baseline gap-2.5">
                <h1 className="text-[26px] font-black tracking-[0.06em] text-[#181A1F] md:text-[30px]">
                  {ui.knowledge.title}
                </h1>
                <span className="hidden font-mono-ui text-[13px] font-semibold tracking-[0.18em] text-[#4A4F5A] sm:inline">
                  // COMPENDIUM
                </span>
              </div>
            </div>

            <div className="flex shrink-0 items-center gap-2.5">
              <div className="hidden items-center gap-2 font-mono-ui text-[12px] font-bold tracking-[0.12em] text-[#181A1F] md:flex">
                <span className="inline-block h-4 w-[10px] bg-[#F0BE00]" style={{ transform: 'skewX(-24deg)' }} />
                <span className="font-black">{ui.home.title}</span>
                <span className="font-normal text-[#5B606B]">/ EVAL ∞</span>
              </div>
              <SettingsButton className="h-8 w-8" iconSize={15} />
            </div>
          </div>

          {/* Asymmetric Beveled Closed-Outline Arknights Tabs */}
          <nav className="no-scrollbar mt-2 flex flex-nowrap items-center gap-1.5 overflow-x-auto pb-0.5 sm:mt-3 sm:gap-2.5">
            {(
              [
                { id: 'cards', label: ui.knowledge.tabCards },
                { id: 'relics', label: ui.knowledge.tabPlugins },
                { id: 'affixes', label: ui.knowledge.tabAffixes },
                { id: 'enemies', label: ui.knowledge.tabEnemies },
                { id: 'keywords', label: ui.knowledge.tabKeywords },
              ] as const
            ).map((item) => {
              const active = tab === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => setTab(item.id)}
                  className="shrink-0 cursor-pointer transition-transform hover:-translate-y-0.5"
                >
                  <ArkFrame
                    shape="bevel-tab"
                    fill={active ? '#1D2026' : 'rgba(255,253,248,0.88)'}
                    stroke={active ? '#1D2026' : 'rgba(24,26,31,0.34)'}
                    strokeWidth={1.3}
                    cornerAccent={active ? 'yellow-bottom' : 'none'}
                    shadow={active ? 'drop-shadow(0 4px 10px rgba(24,26,31,0.18))' : undefined}
                    className="h-[34px] min-w-0 md:h-[40px] md:min-w-[144px]"
                  >
                    <span
                      className="whitespace-nowrap px-1.5 text-[11px] font-black tracking-[0.03em] sm:px-5 sm:text-[13px] md:px-7 md:text-[14px] md:tracking-[0.08em]"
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

      <main
        key={tab}
        data-scroll-region="knowledge"
        className="game-scroll relative z-20 w-full flex-1"
      >
        <div className="mx-auto w-full max-w-[1400px] px-3 pt-3 pb-[calc(2.5rem+env(safe-area-inset-bottom,0px))] sm:px-6 sm:pt-5 md:px-12 md:pt-6">
        {tab === 'cards' && (
          <>
            {/* Filter Strip (1:1 to v3_04_knowledge_base.png!) */}
            <div className="mb-3 space-y-2 md:mb-7 md:space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2 md:gap-4">
                <OwnerFilterStrip
                  value={ownerFilter}
                  onChange={setOwnerFilter}
                  playableCharacters={playableCharacters}
                  wipCount={wipCount}
                  compact={compact}
                />

                {/* Right: Rarity Pill Chips + Upgrade Preview Switch */}
                <div className="flex w-full flex-wrap items-center gap-1.5 md:w-auto md:gap-2.5">
                  <span className="hidden h-7 w-[1px] bg-[#181A1F]/18 xl:inline-block" />

                  <div className="flex flex-wrap items-center gap-1 md:gap-2">
                    {RARITY_DOTS.map((g) => {
                      const active = rarityFilter === g.id;
                      return (
                        <button
                          key={g.id}
                          onClick={() => setRarityFilter(active ? 'all' : g.id)}
                          className={`flex cursor-pointer items-center rounded-full border-[1.2px] font-bold transition-all ${
                            compact
                              ? 'gap-1 px-2 py-1 text-[10.5px] min-h-[30px]'
                              : 'gap-1.5 px-3.5 py-1.5 text-xs max-xl:min-h-[36px] max-xl:py-2'
                          } ${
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

                  {!compact && <span className="h-7 w-[1px] bg-[#181A1F]/18" />}

                  <div
                    className={`flex flex-wrap items-center ${
                      compact ? 'w-full justify-end gap-x-3 gap-y-1' : 'gap-4'
                    }`}
                  >
                    <FilterSwitch
                      label={ui.knowledge.coopFilter}
                      active={coopOnlyFilter}
                      onToggle={() => setCoopOnlyFilter((v) => !v)}
                      compact={compact}
                      dataAttr="data-knowledge-coop-filter"
                    />
                    {!compact && <span className="h-5 w-[1px] bg-[#181A1F]/18" />}
                    <FilterSwitch
                      label={ui.knowledge.upgradePreview}
                      active={previewUpgrade}
                      onToggle={() => setPreviewUpgrade((v) => !v)}
                      compact={compact}
                    />
                  </div>
                </div>
              </div>

              {/* Subtle Type Filter Row */}
              <div className={`flex items-center justify-between border-b border-[#181A1F]/14 pb-1.5 ${compact ? 'flex-wrap gap-y-1.5 gap-x-2' : 'flex-wrap gap-2 pb-2.5'}`}>
                <div className={`flex items-center ${compact ? 'min-w-0 w-full flex-nowrap gap-0.5 overflow-x-auto no-scrollbar' : 'flex-wrap gap-1.5'}`}>
                  {KIND_IDS.map((fid) => {
                    const active = kindFilter === fid;
                    return (
                      <button
                        key={fid}
                        onClick={() => setKindFilter(fid)}
                    className={`cursor-pointer font-bold tracking-[0.04em] transition-colors ${
                      compact ? 'shrink-0 px-1.5 py-1 text-[11px]' : 'px-3 py-1 text-xs max-xl:min-h-[36px] max-xl:py-2'
                    } ${
                          active
                            ? 'border-b-2 border-[#E04832] text-[#E04832]'
                            : 'text-[#5B606B] hover:text-[#181A1F]'
                        }`}
                      >
                        {fid === 'all' ? ui.common.all : ui.kinds[fid]}
                      </button>
                    );
                  })}
                  {!compact && rarityFilter !== 'all' && (
                    <button
                      type="button"
                      onClick={() => setRarityFilter('all')}
                      className="touch-safe-button ark-chamfer-sm ml-2 inline-flex shrink-0 cursor-pointer items-center gap-1 border border-[#181A1F]/35 bg-[#FFFDF8] px-2.5 py-1 font-mono-ui text-[10.5px] font-black text-[#181A1F] shadow-2xs transition-colors hover:border-[#E04832] hover:bg-[#FEF2F2] hover:text-[#E04832]"
                    >
                      {ui.knowledge.clearRarity}
                    </button>
                  )}
                </div>
                {compact && rarityFilter !== 'all' && (
                  <button
                    type="button"
                    onClick={() => setRarityFilter('all')}
                    className="touch-safe-button ark-chamfer-sm inline-flex shrink-0 cursor-pointer items-center gap-1 border border-[#181A1F]/35 bg-[#FFFDF8] px-2.5 py-1 font-mono-ui text-[10px] font-black text-[#181A1F] shadow-2xs transition-colors hover:border-[#E04832] hover:bg-[#FEF2F2] hover:text-[#E04832]"
                  >
                    {ui.knowledge.clearRarity}
                  </button>
                )}
                <span className={`shrink-0 font-mono-ui font-bold text-[#5B606B] ${compact ? 'ml-auto text-[9px] tracking-normal' : 'text-[11px] tracking-[0.14em]'}`}>
                  {ui.knowledge.displaying(filteredCards.length, allCards.length)}
                </span>
              </div>
            </div>

            {filteredCards.length === 0 ? (
              <div className="py-20 text-center text-sm font-medium text-[#5B606B]">
                {ui.knowledge.emptyCards}
              </div>
            ) : (
              <div
                className={
                  compact
                    ? 'grid justify-items-center px-2 pb-10 pt-3'
                    : 'flex flex-wrap justify-center gap-7 px-3 pb-14 pt-5'
                }
                style={
                  compact
                    ? {
                        gridTemplateColumns: `repeat(${compactCols}, minmax(0, 1fr))`,
                        gap: `${compactGap}px`,
                      }
                    : undefined
                }
              >
                {filteredCards.map((def) => (
                  <div
                    key={def.id}
                    role="button"
                    tabIndex={0}
                    onClick={() => setZoomCardId(def.id)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        setZoomCardId(def.id);
                      }
                    }}
                    className={
                      compact
                        ? 'group relative flex w-full min-w-0 max-w-full cursor-pointer touch-manipulation justify-center transition-transform duration-150 hover:z-20 hover:-translate-y-2 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#E04832]'
                        : 'group relative max-w-full cursor-pointer touch-manipulation transition-transform duration-150 hover:z-20 hover:-translate-y-2 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#E04832]'
                    }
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
                      scale={compact ? compactCardScale : 0.82}
                      playable
                      showKeywords={!compact}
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
                  compact={compact}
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
                        className={`flex cursor-pointer items-center gap-1.5 rounded-full border-[1.4px] px-3.5 py-1.5 text-xs font-bold transition-all max-xl:min-h-[36px] max-xl:py-2 ${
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
                      type="button"
                      onClick={() => setRelicRarityFilter('all')}
                      className="touch-safe-button ark-chamfer-sm inline-flex shrink-0 cursor-pointer items-center gap-1 border border-[#181A1F]/35 bg-[#FFFDF8] px-2.5 py-1 font-mono-ui text-[10.5px] font-black text-[#181A1F] shadow-2xs transition-colors hover:border-[#E04832] hover:bg-[#FEF2F2] hover:text-[#E04832]"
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
                    stroke={
                      r.rarity === 'virus'
                        ? '#BE123C'
                        : r.rarity === 'boss'
                          ? '#E04832'
                          : 'rgba(24,26,31,0.32)'
                    }
                    strokeWidth={r.rarity === 'virus' || r.rarity === 'boss' ? 1.6 : 1.3}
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

        {tab === 'affixes' && (
          <div className="space-y-6 pb-14">
            <ArkFrame
              chamfer={{ tl: 12, tr: 0, br: 12, bl: 0 }}
              fill="#1D2026"
              stroke="#181A1F"
              strokeWidth={1.5}
              cornerAccent="yellow-br"
              shadow="drop-shadow(0 6px 14px rgba(24,26,31,0.14))"
              className="w-full"
            >
              <div className="flex w-full flex-wrap items-center justify-between gap-2.5 px-4 py-3 text-left">
                <div className="flex min-w-0 flex-1 items-center gap-2.5">
                  <span
                    aria-hidden="true"
                    className="h-3 w-2.5 shrink-0 bg-[#F0BE00]"
                    style={{ clipPath: 'polygon(0 0, 100% 50%, 0 100%)' }}
                  />
                  <span
                    aria-hidden="true"
                    className="h-4 w-2 shrink-0 bg-[#F0BE00]/90"
                    style={{ transform: 'skewX(-24deg)' }}
                  />
                  <p className="m-0 text-[12px] font-bold leading-snug text-[#FFFDF8] sm:text-[12.5px]">
                    {ui.knowledge.affixRuleBanner}
                  </p>
                </div>
                <span
                  className="shrink-0 bg-[#F0BE00] px-3 py-0.5 font-mono-ui text-[10.5px] font-black tracking-[0.12em] text-[#181A1F]"
                  style={{ clipPath: 'polygon(7px 0, 100% 0, calc(100% - 7px) 100%, 0 100%)' }}
                >
                  {ALL_AFFIX_IDS.length} AFFIXES
                </span>
              </div>
            </ArkFrame>
            {AFFIX_RARITY_ORDER.map((rarity) => {
              const items = ALL_AFFIX_IDS.map((id) => AFFIXES[id]).filter((a) => a.rarity === rarity);
              if (items.length === 0) return null;
              const tierMeta: Record<typeof rarity, { sub: string; accent: string }> = {
                mythic: { sub: 'MYTHIC // UNLIMITED', accent: '#BE123C' },
                legendary: { sub: 'LEGENDARY // TIER S', accent: '#EA580C' },
                epic: { sub: 'EPIC // TIER A', accent: '#7C3AED' },
                rare: { sub: 'RARE // TIER B', accent: '#2563EB' },
                common: { sub: 'COMMON // TIER C', accent: '#475569' },
              };
              const meta = tierMeta[rarity];
              return (
                <section key={rarity} className="space-y-3">
                  <div className="flex items-center justify-between gap-2 border-b-[1.5px] border-[#181A1F]/18 pb-2">
                    <div className="flex min-w-0 items-center gap-2.5">
                      <span className="h-5 w-[5px] shrink-0" style={{ backgroundColor: meta.accent }} />
                      <span
                        aria-hidden="true"
                        className="h-3 w-2 shrink-0 bg-[#F0BE00]"
                        style={{ transform: 'skewX(-24deg)' }}
                      />
                      <h2 className="m-0 truncate text-[15px] font-black tracking-[0.06em] text-[#181A1F]">
                        {ui.knowledge.affixRarityLabels[rarity]}
                      </h2>
                      <span className="hidden font-mono-ui text-[10px] font-semibold tracking-[0.14em] text-[#5B606B] sm:inline">
                        {meta.sub}
                      </span>
                    </div>
                    <span
                      className="shrink-0 bg-[#1D2026] px-2.5 py-0.5 font-mono-ui text-[10px] font-black text-[#F0BE00]"
                      style={{ clipPath: 'polygon(6px 0, 100% 0, calc(100% - 6px) 100%, 0 100%)' }}
                    >
                      {String(items.length).padStart(2, '0')}
                    </span>
                  </div>
                  <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
                    {items.map((af) => {
                      const highTier = af.rarity === 'mythic' || af.rarity === 'legendary';
                      return (
                        <ArkFrame
                          key={af.id}
                          chamfer={{ tl: 12, tr: 0, br: 12, bl: 0 }}
                          fill="#FFFDF8"
                          stroke={highTier ? af.borderColor : 'rgba(24,26,31,0.34)'}
                          strokeWidth={highTier ? 1.8 : 1.4}
                          cornerAccent={highTier ? 'yellow-br' : 'none'}
                          shadow="drop-shadow(0 4px 12px rgba(24,26,31,0.06))"
                        >
                          <div className="relative flex h-full w-full items-start gap-3 py-3.5 pl-4 pr-3.5 text-left">
                            <span
                              className="absolute inset-y-3 left-0 w-[4px]"
                              style={{ backgroundColor: af.borderColor }}
                            />
                            <div className="flex min-w-[68px] shrink-0 justify-start pt-0.5">
                              <VinylHoloSticker
                                statusId={af.id}
                                badge={isEn ? af.badgeEn : af.badge}
                                gradient={af.gradient}
                                borderColor={af.borderColor}
                                textColor={af.textColor}
                                barcodeColor={af.barcodeColor}
                                rotate={0}
                              />
                            </div>
                            <div className="min-w-0 flex-1">
                              <div className="flex flex-wrap items-center gap-1.5">
                                <div className="text-[13.5px] font-black tracking-[0.03em] text-[#181A1F]">
                                  {isEn ? af.nameEn : af.name}
                                </div>
                                <span
                                  className="px-1.5 py-[1px] font-mono-ui text-[8.5px] font-black uppercase tracking-[0.08em] text-[#FFFDF8]"
                                  style={{
                                    backgroundColor: af.borderColor,
                                    clipPath: 'polygon(4px 0, 100% 0, calc(100% - 4px) 100%, 0 100%)',
                                  }}
                                >
                                  {af.rarity}
                                </span>
                              </div>
                              <p className="m-0 mt-1 text-[11.5px] leading-[1.45] text-[#4A4F5A]">
                                {isEn ? af.descriptionEn : af.description}
                              </p>
                            </div>
                          </div>
                        </ArkFrame>
                      );
                    })}
                  </div>
                </section>
              );
            })}
          </div>
        )}

        {tab === 'enemies' && <EnemyCompendiumView compact={compact} />}

        {tab === 'keywords' && (
          <div className="space-y-8 pb-14">
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-4">
              <OwnerFilterStrip
                value={keywordOwnerFilter}
                onChange={setKeywordOwnerFilter}
                playableCharacters={playableCharacters}
                wipCount={wipCount}
                compact={compact}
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
                    <div
                      key={kw.id}
                      className={kw.id === 'element' ? 'md:col-span-3' : undefined}
                    >
                      <ArkFrame
                        chamfer={{ tl: 10, tr: 10, br: 10, bl: 10 }}
                        fill="#FFFDF8"
                        stroke="#181A1F"
                        strokeWidth={1.4}
                        strokeOnTop
                        shadow="drop-shadow(0 4px 12px rgba(24,26,31,0.06))"
                      >
                        <div className="h-full w-full overflow-hidden">
                          <div className="flex items-center justify-between bg-[#1D2026] px-4 py-2.5">
                            <span className="flex items-center gap-2 text-[15px] font-black tracking-[0.06em] text-[#FFFDF8]">
                              <span
                                className="inline-block h-2.5 w-2.5"
                                style={{
                                  backgroundColor:
                                    kw.id === 'element'
                                      ? kw.colorLight
                                      : group.accent === '#475569'
                                        ? '#F0BE00'
                                        : group.accent,
                                }}
                              />
                              {kw.term}
                            </span>
                            <span className="font-mono-ui text-[9.5px] tracking-[0.14em] text-[#FFFDF8]/60">
                              {kw.en}
                            </span>
                          </div>
                          <p className="whitespace-pre-line px-4 py-3.5 text-[12.5px] font-medium leading-relaxed text-[#2B2F38]">
                            {kw.id === 'element'
                              ? ui.knowledge.elementDescription
                              : kw.description}
                          </p>
                        </div>
                      </ArkFrame>
                    </div>
                  ))}
                </div>
              </section>
            ))}
          </div>
        )}
        </div>
      </main>

      {zoomDef && (
        <CardZoomModal
          card={{
            uid: `kb_${zoomDef.id}`,
            defId: zoomDef.id,
            upgraded: previewUpgrade && Boolean(zoomDef.upgrade),
          }}
          onClose={() => setZoomCardId(null)}
        />
      )}
    </div>
  );
}
