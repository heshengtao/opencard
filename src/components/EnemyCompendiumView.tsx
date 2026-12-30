import { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { ChevronLeft, ChevronRight, Search, Shield, X } from 'lucide-react';
import { ACT_DEFS } from '../engine/data/acts';
import { ENEMIES, SUMMON_ENEMIES } from '../engine/data/enemies';
import { formatEnemyIntentSummary, getEnemyTraitMeta } from '../engine/data/enemyTraitMeta';
import type { ElementType, EnemyDef, EnemyIntent } from '../engine/types';
import { useI18n } from '../i18n';
import type { Locale } from '../i18n';
import { assetUrl } from '../ui/assetUrl';
import { ArkFrame } from './ArkShapes';

type ActFilter = 'all' | '1' | '2' | '3' | 'special' | 'summon';
type TierFilter = 'all' | 'boss' | 'elite' | 'normal' | 'summon';

interface CompendiumEntry {
  enemy: EnemyDef;
  isSummon: boolean;
  sectionKey: '1' | '2' | '3' | 'special' | 'summon';
  orderIndex: number;
}

const SLANT_CLIP = 'polygon(7px 0, 100% 0, calc(100% - 7px) 100%, 0 100%)';
const SLANT_SM_CLIP = 'polygon(5px 0, 100% 0, calc(100% - 5px) 100%, 0 100%)';
const TRIANGLE_RIGHT_CLIP = 'polygon(0 0, 100% 50%, 0 100%)';
const HAZARD_STRIPE_BG =
  'repeating-linear-gradient(-45deg, #F0BE00 0px, #F0BE00 6px, #181A1F 6px, #181A1F 12px)';
const BLUEPRINT_GRID_BG =
  'linear-gradient(to right, rgba(240,190,0,0.06) 1px, transparent 1px), linear-gradient(to bottom, rgba(240,190,0,0.06) 1px, transparent 1px)';

const TIER_RANK: Record<EnemyDef['tier'], number> = {
  boss: 0,
  elite: 1,
  normal: 2,
};

const TIER_STYLE: Record<
  'boss' | 'elite' | 'normal' | 'summon',
  { accent: string; stroke: string; badgeBg: string; badgeText: string; tagEn: string }
> = {
  boss: {
    accent: '#BE123C',
    stroke: '#BE123C',
    badgeBg: '#BE123C',
    badgeText: '#FFFDF8',
    tagEn: 'BOSS',
  },
  elite: {
    accent: '#EA580C',
    stroke: '#EA580C',
    badgeBg: '#EA580C',
    badgeText: '#FFFDF8',
    tagEn: 'ELITE',
  },
  normal: {
    accent: '#475569',
    stroke: 'rgba(24,26,31,0.38)',
    badgeBg: '#1D2026',
    badgeText: '#F0BE00',
    tagEn: 'NORMAL',
  },
  summon: {
    accent: '#7C3AED',
    stroke: '#7C3AED',
    badgeBg: '#7C3AED',
    badgeText: '#FFFDF8',
    tagEn: 'SUMMON',
  },
};

const ELEMENT_META: Record<ElementType, { zh: string; en: string; color: string }> = {
  thermal: { zh: '过热', en: 'OVERHEAT', color: '#EA580C' },
  cryo: { zh: '冰冻', en: 'FREEZE', color: '#0284C7' },
  volt: { zh: '触电', en: 'SHOCK', color: '#EAB308' },
  entropy: { zh: '病毒', en: 'VIRUS', color: '#9333EA' },
};

function getVisualTier(entry: CompendiumEntry): 'boss' | 'elite' | 'normal' | 'summon' {
  if (entry.isSummon) return 'summon';
  return entry.enemy.tier;
}

function getActTag(entry: CompendiumEntry): string {
  if (entry.isSummon) return 'SUMMON';
  if (entry.enemy.act === 'special') return 'SPECIAL';
  if (entry.enemy.act === 2) return 'ACT II';
  if (entry.enemy.act === 3) return 'ACT III';
  return 'ACT I';
}

function IntentPhaseList({
  label,
  accent,
  intents,
  locale,
}: {
  label: string;
  accent: string;
  intents: EnemyIntent[];
  locale: Locale;
}) {
  return (
    <div className="space-y-2">
      <div className="flex items-center gap-2">
        <span
          aria-hidden="true"
          className="inline-block h-2.5 w-2 shrink-0"
          style={{ backgroundColor: accent, clipPath: TRIANGLE_RIGHT_CLIP }}
        />
        <span className="font-mono-ui text-[10.5px] font-black tracking-[0.12em] text-[#181A1F]">
          {label}
        </span>
        <span className="h-[1px] flex-1 bg-[#181A1F]/16" />
      </div>
      <div className="space-y-1.5">
        {intents.map((intent, idx) => {
          const info = formatEnemyIntentSummary(intent, locale);
          return (
            <div
              key={`${label}_${idx}`}
              className="flex items-center gap-2.5 border border-[#181A1F]/18 bg-[#FFFDF8] px-2.5 py-2"
              style={{ borderLeft: `3.5px solid ${info.accent}` }}
            >
              <span className="shrink-0 font-mono-ui text-[10px] font-black text-[#5B606B]">
                {String(idx + 1).padStart(2, '0')}
              </span>
              <span
                className="shrink-0 px-2 py-[2px] font-mono-ui text-[9.5px] font-black tracking-[0.06em] text-[#FFFDF8]"
                style={{ backgroundColor: info.accent, clipPath: SLANT_SM_CLIP }}
              >
                {info.tag}
              </span>
              <span className="shrink-0 font-mono-ui text-[11px] font-black text-[#181A1F]">
                {info.valueText}
              </span>
              <span className="min-w-0 flex-1 truncate text-[12px] font-bold text-[#343841]">
                {intent.label}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function EnemyDossierModal({
  entry,
  index,
  total,
  onPrev,
  onNext,
  onClose,
}: {
  entry: CompendiumEntry;
  index: number;
  total: number;
  onPrev: () => void;
  onNext: () => void;
  onClose: () => void;
}) {
  const { locale, ui } = useI18n();
  const isEn = locale === 'en';
  const { enemy } = entry;
  const vTier = getVisualTier(entry);
  const tStyle = TIER_STYLE[vTier];
  const elMeta = enemy.innateElement ? ELEMENT_META[enemy.innateElement] : null;

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      else if (e.key === 'ArrowLeft') onPrev();
      else if (e.key === 'ArrowRight') onNext();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose, onPrev, onNext]);

  if (typeof document === 'undefined') return null;

  return createPortal(
    <div
      className="fixed inset-0 z-[120] flex items-center justify-center bg-[#181A1F]/72 p-3 backdrop-blur-[2px] sm:p-6"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={enemy.name}
    >
      <div
        className="relative w-full max-w-[920px]"
        onClick={(e) => e.stopPropagation()}
      >
        <ArkFrame
          chamfer={{ tl: 0, tr: 18, br: 0, bl: 18 }}
          fill="#FAF6EC"
          stroke="#181A1F"
          strokeWidth={2}
          shadow="drop-shadow(0 18px 40px rgba(0,0,0,0.45))"
          className="max-h-[90vh] w-full overflow-hidden"
        >
          <div className="flex max-h-[90vh] w-full flex-col overflow-hidden text-[#181A1F]">
            {/* Top yellow-black hazard strip */}
            <div className="flex h-[7px] shrink-0">
              <div className="w-36" style={{ backgroundImage: HAZARD_STRIPE_BG }} />
              <div className="w-6 bg-[#F0BE00]" />
              <div className="flex-1 bg-[#181A1F]" />
            </div>

            {/* Modal Header */}
            <div className="flex shrink-0 items-center justify-between gap-2 border-b-[1.5px] border-[#181A1F] bg-[#FFFDF8] px-4 py-2.5 sm:px-5">
              <div className="flex min-w-0 items-center gap-2.5">
                <span
                  aria-hidden="true"
                  className="h-3 w-2.5 shrink-0 bg-[#F0BE00]"
                  style={{ clipPath: TRIANGLE_RIGHT_CLIP }}
                />
                <span
                  className="shrink-0 px-2.5 py-[2px] font-mono-ui text-[10px] font-black tracking-[0.1em]"
                  style={{
                    backgroundColor: tStyle.badgeBg,
                    color: tStyle.badgeText,
                    clipPath: SLANT_CLIP,
                  }}
                >
                  {tStyle.tagEn}
                </span>
                <span className="truncate font-mono-ui text-[11px] font-bold tracking-[0.1em] text-[#5B606B]">
                  {getActTag(entry)} // {String(index + 1).padStart(2, '0')} / {String(total).padStart(2, '0')}
                </span>
              </div>

              <div className="flex shrink-0 items-center gap-1.5">
                <button
                  type="button"
                  onClick={onPrev}
                  aria-label="Previous enemy"
                  className="flex h-8 w-8 cursor-pointer items-center justify-center border border-[#181A1F]/35 bg-[#FAF6EC] text-[#181A1F] transition-colors hover:border-[#181A1F] hover:bg-[#F0BE00]"
                >
                  <ChevronLeft size={16} strokeWidth={2.5} />
                </button>
                <button
                  type="button"
                  onClick={onNext}
                  aria-label="Next enemy"
                  className="flex h-8 w-8 cursor-pointer items-center justify-center border border-[#181A1F]/35 bg-[#FAF6EC] text-[#181A1F] transition-colors hover:border-[#181A1F] hover:bg-[#F0BE00]"
                >
                  <ChevronRight size={16} strokeWidth={2.5} />
                </button>
                <button
                  type="button"
                  onClick={onClose}
                  aria-label={ui.knowledge.enemyCloseDetail}
                  className="ml-1 flex h-8 cursor-pointer items-center gap-1 bg-[#1D2026] px-2.5 text-[11px] font-black tracking-[0.06em] text-[#FFFDF8] transition-colors hover:bg-[#BE123C]"
                  style={{ clipPath: SLANT_SM_CLIP }}
                >
                  <X size={14} strokeWidth={2.6} />
                  <span className="hidden sm:inline">{ui.knowledge.enemyCloseDetail}</span>
                </button>
              </div>
            </div>

            {/* Body: 2-column desktop, stacked mobile */}
            <div className="game-scroll grid min-h-0 flex-1 grid-cols-1 overflow-y-auto md:grid-cols-[330px_1fr]">
              {/* Left Showcase */}
              <div
                className="relative flex flex-col items-center justify-between gap-4 border-b-[1.5px] border-[#181A1F] bg-[#181A1F] p-5 md:border-b-0 md:border-r-[1.5px]"
                style={{ backgroundImage: BLUEPRINT_GRID_BG, backgroundSize: '20px 20px' }}
              >
                {/* Faint geometric triangle watermark */}
                <svg
                  viewBox="0 0 120 120"
                  className="pointer-events-none absolute right-2 top-2 h-28 w-28 opacity-[0.08]"
                  aria-hidden="true"
                >
                  <polygon points="10,10 110,10 110,110" fill="#F0BE00" />
                </svg>
                <span className="pointer-events-none absolute left-2 top-2 h-4 w-4 border-l-2 border-t-2 border-[#F0BE00]" />
                <span className="pointer-events-none absolute bottom-2 right-2 h-4 w-4 border-b-2 border-r-2 border-[#F0BE00]" />

                <div className="relative z-10 flex w-full items-center justify-center py-2">
                  {enemy.sprite && (
                    <img
                      src={assetUrl(enemy.sprite)}
                      alt={enemy.name}
                      draggable={false}
                      className="max-h-[220px] w-full object-contain drop-shadow-[0_12px_24px_rgba(0,0,0,0.65)] md:max-h-[300px]"
                    />
                  )}
                </div>

                {/* Combat Stat Chips */}
                <div className="relative z-10 flex w-full flex-wrap items-center justify-center gap-2 border-t border-[#FFFDF8]/14 pt-3.5">
                  <span
                    className="bg-[#F0BE00] px-2.5 py-1 font-mono-ui text-[11px] font-black text-[#181A1F]"
                    style={{ clipPath: SLANT_SM_CLIP }}
                  >
                    HP {enemy.maxHp}
                  </span>
                  {enemy.hpBars && enemy.hpBars > 1 && (
                    <span
                      className="bg-[#BE123C] px-2.5 py-1 font-mono-ui text-[11px] font-black text-[#FFFDF8]"
                      style={{ clipPath: SLANT_SM_CLIP }}
                    >
                      {ui.knowledge.enemyHpBars(enemy.hpBars)}
                    </span>
                  )}
                  {enemy.startingBlock && enemy.startingBlock > 0 && (
                    <span
                      className="inline-flex items-center gap-1 bg-[#0284C7] px-2.5 py-1 font-mono-ui text-[11px] font-black text-[#FFFDF8]"
                      style={{ clipPath: SLANT_SM_CLIP }}
                    >
                      <Shield size={11} strokeWidth={2.5} />
                      {ui.knowledge.enemyStartBlock(enemy.startingBlock)}
                    </span>
                  )}
                  {enemy.taunt && (
                    <span
                      className="bg-[#0F766E] px-2.5 py-1 font-mono-ui text-[11px] font-black text-[#FFFDF8]"
                      style={{ clipPath: SLANT_SM_CLIP }}
                    >
                      {ui.knowledge.enemyTaunt}
                    </span>
                  )}
                  {elMeta && (
                    <span
                      className="px-2.5 py-1 font-mono-ui text-[11px] font-black text-[#FFFDF8]"
                      style={{ backgroundColor: elMeta.color, clipPath: SLANT_SM_CLIP }}
                    >
                      {isEn ? elMeta.en : elMeta.zh}
                    </span>
                  )}
                </div>
              </div>

              {/* Right Tactical Intel */}
              <div className="space-y-5 p-4 sm:p-6">
                <div>
                  <div className="flex flex-wrap items-baseline gap-2.5">
                    <h2 className="m-0 text-[22px] font-black tracking-[0.04em] text-[#181A1F]">
                      {enemy.name}
                    </h2>
                    <span className="font-mono-ui text-[10.5px] font-bold tracking-[0.12em] text-[#5B606B]">
                      // {enemy.id.toUpperCase()}
                    </span>
                  </div>
                  <p className="m-0 mt-1 text-[13px] font-semibold text-[#4A4F5A]">
                    {enemy.title}
                  </p>
                </div>

                {/* Core Traits */}
                {(enemy.traits?.length ?? 0) > 0 && (
                  <section className="space-y-2.5">
                    <div className="flex items-center gap-2 border-b-[1.5px] border-[#181A1F]/16 pb-1.5">
                      <span
                        aria-hidden="true"
                        className="h-3.5 w-2 bg-[#F0BE00]"
                        style={{ transform: 'skewX(-24deg)' }}
                      />
                      <h3 className="m-0 font-mono-ui text-[11.5px] font-black tracking-[0.1em] text-[#181A1F]">
                        {ui.knowledge.enemyTraitsHeading}
                      </h3>
                    </div>
                    <div className="space-y-2">
                      {(enemy.traits ?? []).map((tr, i) => {
                        const meta = getEnemyTraitMeta(tr, locale);
                        return (
                          <div
                            key={`${tr.id}_${i}`}
                            className="border border-[#181A1F]/22 bg-[#FFFDF8] p-3"
                            style={{ borderLeft: `4px solid ${meta.accent}` }}
                          >
                            <div className="flex items-center gap-2">
                              <span
                                className="px-2 py-[2px] text-[10.5px] font-black tracking-[0.04em] text-[#FFFDF8]"
                                style={{ backgroundColor: meta.accent, clipPath: SLANT_SM_CLIP }}
                              >
                                {meta.name}
                              </span>
                              <span className="font-mono-ui text-[9.5px] font-semibold text-[#64748B]">
                                {tr.id}
                              </span>
                            </div>
                            <p className="m-0 mt-1.5 text-[12px] leading-relaxed text-[#343841]">
                              {meta.description}
                            </p>
                          </div>
                        );
                      })}
                    </div>
                  </section>
                )}

                {/* Intent Cycle (Multi-Phase) */}
                <section className="space-y-3">
                  <div className="flex items-center gap-2 border-b-[1.5px] border-[#181A1F]/16 pb-1.5">
                    <span
                      aria-hidden="true"
                      className="h-3.5 w-2 bg-[#181A1F]"
                      style={{ transform: 'skewX(-24deg)' }}
                    />
                    <h3 className="m-0 font-mono-ui text-[11.5px] font-black tracking-[0.1em] text-[#181A1F]">
                      {ui.knowledge.enemyIntentsHeading}
                    </h3>
                  </div>

                  <IntentPhaseList
                    label={ui.knowledge.enemyPhaseLabels.p1}
                    accent={tStyle.accent}
                    intents={enemy.intents}
                    locale={locale}
                  />
                  {enemy.phase2Intents && enemy.phase2Intents.length > 0 && (
                    <IntentPhaseList
                      label={ui.knowledge.enemyPhaseLabels.p2}
                      accent="#EA580C"
                      intents={enemy.phase2Intents}
                      locale={locale}
                    />
                  )}
                  {enemy.phase3Intents && enemy.phase3Intents.length > 0 && (
                    <IntentPhaseList
                      label={ui.knowledge.enemyPhaseLabels.p3}
                      accent="#BE123C"
                      intents={enemy.phase3Intents}
                      locale={locale}
                    />
                  )}
                </section>
              </div>
            </div>
          </div>
        </ArkFrame>
      </div>
    </div>,
    document.body
  );
}

export function EnemyCompendiumView({ compact }: { compact: boolean }) {
  const { locale, ui, tEnemy } = useI18n();
  const isEn = locale === 'en';

  const [actFilter, setActFilter] = useState<ActFilter>('all');
  const [tierFilter, setTierFilter] = useState<TierFilter>('all');
  const [query, setQuery] = useState('');
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const allEntries = useMemo<CompendiumEntry[]>(() => {
    const main = Object.keys(ENEMIES).map((id, idx) => {
      const e = tEnemy(id) ?? ENEMIES[id];
      const sectionKey: CompendiumEntry['sectionKey'] =
        e.act === 'special' ? 'special' : e.act === 2 ? '2' : e.act === 3 ? '3' : '1';
      return { enemy: e, isSummon: false, sectionKey, orderIndex: idx };
    });
    const summons = Object.keys(SUMMON_ENEMIES).map((id, idx) => {
      const e = tEnemy(id) ?? SUMMON_ENEMIES[id];
      return { enemy: e, isSummon: true, sectionKey: 'summon' as const, orderIndex: idx };
    });
    return [...main, ...summons];
  }, [tEnemy]);

  const filteredEntries = useMemo(() => {
    const q = query.trim().toLowerCase();
    return allEntries.filter((entry) => {
      if (actFilter !== 'all' && entry.sectionKey !== actFilter) return false;
      if (tierFilter !== 'all') {
        if (tierFilter === 'summon') {
          if (!entry.isSummon) return false;
        } else if (entry.isSummon || entry.enemy.tier !== tierFilter) {
          return false;
        }
      }
      if (q) {
        const traitText = (entry.enemy.traits ?? [])
          .map((tr) => {
            const m = getEnemyTraitMeta(tr, locale);
            return `${m.name} ${m.description} ${tr.id}`;
          })
          .join(' ');
        const hay = `${entry.enemy.name} ${entry.enemy.title} ${entry.enemy.id} ${traitText}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [allEntries, actFilter, tierFilter, query, locale]);

  const sections = useMemo(() => {
    const defs: Array<{
      key: CompendiumEntry['sectionKey'];
      title: string;
      subtitle: string;
      accent: string;
    }> = [
      {
        key: '1',
        title: isEn ? ACT_DEFS[1].enName : ACT_DEFS[1].name,
        subtitle: ACT_DEFS[1].enName,
        accent: ACT_DEFS[1].accentColor,
      },
      {
        key: '2',
        title: isEn ? ACT_DEFS[2].enName : ACT_DEFS[2].name,
        subtitle: ACT_DEFS[2].enName,
        accent: ACT_DEFS[2].accentColor,
      },
      {
        key: '3',
        title: isEn ? ACT_DEFS[3].enName : ACT_DEFS[3].name,
        subtitle: ACT_DEFS[3].enName,
        accent: ACT_DEFS[3].accentColor,
      },
      {
        key: 'special',
        title: ui.knowledge.enemySpecialSectionTitle,
        subtitle: 'SPECIAL // MAP ENCOUNTERS',
        accent: '#CA8A04',
      },
      {
        key: 'summon',
        title: ui.knowledge.enemySummonSectionTitle,
        subtitle: 'SUMMON // TOKENS & COMBINERS',
        accent: '#7C3AED',
      },
    ];
    return defs
      .map((d) => ({
        ...d,
        items: filteredEntries
          .filter((e) => e.sectionKey === d.key)
          .sort((a, b) => {
            const tr = TIER_RANK[a.enemy.tier] - TIER_RANK[b.enemy.tier];
            return tr !== 0 ? tr : a.orderIndex - b.orderIndex;
          }),
      }))
      .filter((s) => s.items.length > 0);
  }, [filteredEntries, isEn, ui]);

  const orderedFiltered = useMemo(() => sections.flatMap((s) => s.items), [sections]);
  const selectedIdx = selectedId
    ? orderedFiltered.findIndex((e) => e.enemy.id === selectedId)
    : -1;
  const selectedEntry = selectedIdx >= 0 ? orderedFiltered[selectedIdx] : null;

  const actTabs: Array<{ id: ActFilter; label: string }> = [
    { id: 'all', label: ui.knowledge.enemyActLabels.all },
    { id: '1', label: ui.knowledge.enemyActLabels.act1 },
    { id: '2', label: ui.knowledge.enemyActLabels.act2 },
    { id: '3', label: ui.knowledge.enemyActLabels.act3 },
    { id: 'special', label: ui.knowledge.enemyActLabels.special },
    { id: 'summon', label: ui.knowledge.enemyActLabels.summon },
  ];

  const tierChips: Array<{ id: TierFilter; label: string; dot: string }> = [
    { id: 'boss', label: ui.knowledge.enemyTierLabels.boss, dot: '#BE123C' },
    { id: 'elite', label: ui.knowledge.enemyTierLabels.elite, dot: '#EA580C' },
    { id: 'normal', label: ui.knowledge.enemyTierLabels.normal, dot: '#475569' },
    { id: 'summon', label: ui.knowledge.enemyTierLabels.summon, dot: '#7C3AED' },
  ];

  return (
    <div className="space-y-6 pb-14">
      {/* Tactical Header Banner */}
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
              style={{ clipPath: TRIANGLE_RIGHT_CLIP }}
            />
            <span
              aria-hidden="true"
              className="h-4 w-2 shrink-0 bg-[#F0BE00]/90"
              style={{ transform: 'skewX(-24deg)' }}
            />
            <p className="m-0 text-[12px] font-bold leading-snug text-[#FFFDF8] sm:text-[12.5px]">
              {ui.knowledge.enemyRuleBanner}
            </p>
          </div>
          <span
            className="shrink-0 bg-[#F0BE00] px-3 py-0.5 font-mono-ui text-[10.5px] font-black tracking-[0.12em] text-[#181A1F]"
            style={{ clipPath: SLANT_CLIP }}
          >
            {allEntries.length} HOSTILES
          </span>
        </div>
      </ArkFrame>

      {/* Filter Bar: Act strip + Tier slanted pills + Search */}
      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2.5">
          {/* Act chamfered strip */}
          <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
            {actTabs.map((item) => {
              const active = actFilter === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActFilter(item.id)}
                  className="cursor-pointer transition-transform hover:-translate-y-0.5"
                >
                  <ArkFrame
                    chamfer={{ tl: 8, tr: 8, br: 8, bl: 8 }}
                    fill={active ? '#1D2026' : '#FFFDF8'}
                    stroke={active ? '#1D2026' : 'rgba(24,26,31,0.34)'}
                    strokeWidth={1.3}
                    cornerAccent={active ? 'yellow-bottom' : 'none'}
                    className={compact ? 'h-[34px]' : 'h-[38px]'}
                  >
                    <span
                      className={`whitespace-nowrap font-black tracking-[0.04em] ${
                        compact ? 'px-2.5 text-[11px]' : 'px-3.5 text-[12px]'
                      }`}
                      style={{ color: active ? '#FFFFFF' : '#181A1F' }}
                    >
                      {item.label}
                    </span>
                  </ArkFrame>
                </button>
              );
            })}
          </div>

          {/* Search input */}
          <div className="relative flex w-full items-center sm:w-[270px]">
            <Search
              size={14}
              strokeWidth={2.4}
              className="pointer-events-none absolute left-3 text-[#5B606B]"
            />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={ui.knowledge.enemySearchPlaceholder}
              className="ark-chamfer-sm w-full border-[1.3px] border-[#181A1F]/35 bg-[#FFFDF8] py-1.5 pl-8 pr-8 text-[12px] font-bold text-[#181A1F] placeholder:text-[#7A808D] focus:border-[#181A1F] focus:outline-none focus:ring-2 focus:ring-[#F0BE00]/70"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery('')}
                aria-label="Clear search"
                className="absolute right-2.5 cursor-pointer text-[#5B606B] hover:text-[#181A1F]"
              >
                <X size={13} strokeWidth={2.6} />
              </button>
            )}
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#181A1F]/14 pb-2.5">
          <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
            {tierChips.map((chip) => {
              const active = tierFilter === chip.id;
              return (
                <button
                  key={chip.id}
                  type="button"
                  onClick={() => setTierFilter(active ? 'all' : chip.id)}
                  className="inline-flex cursor-pointer items-center gap-1.5 px-3.5 py-1.5 text-[11.5px] font-black transition-all hover:-translate-y-0.5"
                  style={{
                    backgroundColor: active ? '#1D2026' : '#FFFDF8',
                    color: active ? '#F0BE00' : '#181A1F',
                    clipPath: SLANT_CLIP,
                    boxShadow: active ? 'inset 0 -2px 0 #F0BE00' : 'inset 0 0 0 1.2px rgba(24,26,31,0.28)',
                  }}
                >
                  <span
                    aria-hidden="true"
                    className="inline-block h-2.5 w-2 shrink-0"
                    style={{ backgroundColor: chip.dot, clipPath: TRIANGLE_RIGHT_CLIP }}
                  />
                  <span>{chip.label}</span>
                </button>
              );
            })}
          </div>
          <span className="shrink-0 font-mono-ui text-[10.5px] font-bold tracking-[0.14em] text-[#5B606B]">
            {ui.knowledge.displaying(filteredEntries.length, allEntries.length)}
          </span>
        </div>
      </div>

      {/* Grouped Hostile Sections */}
      {sections.length === 0 ? (
        <div className="py-20 text-center text-sm font-medium text-[#5B606B]">
          {ui.knowledge.emptyEnemies}
        </div>
      ) : (
        sections.map((section) => (
          <section key={section.key} className="space-y-3.5">
            <div className="flex items-center justify-between gap-2 border-b-[1.5px] border-[#181A1F]/18 pb-2">
              <div className="flex min-w-0 items-center gap-2.5">
                <span className="h-5 w-[5px] shrink-0" style={{ backgroundColor: section.accent }} />
                <span
                  aria-hidden="true"
                  className="h-3 w-2 shrink-0 bg-[#F0BE00]"
                  style={{ transform: 'skewX(-24deg)' }}
                />
                <span
                  aria-hidden="true"
                  className="h-2.5 w-2 shrink-0 bg-[#181A1F]"
                  style={{ clipPath: TRIANGLE_RIGHT_CLIP }}
                />
                <h2 className="m-0 truncate text-[15.5px] font-black tracking-[0.06em] text-[#181A1F]">
                  {section.title}
                </h2>
                <span className="hidden font-mono-ui text-[10px] font-semibold tracking-[0.14em] text-[#5B606B] sm:inline">
                  {section.subtitle}
                </span>
              </div>
              <span
                className="shrink-0 bg-[#1D2026] px-2.5 py-0.5 font-mono-ui text-[10px] font-black text-[#F0BE00]"
                style={{ clipPath: SLANT_SM_CLIP }}
              >
                {String(section.items.length).padStart(2, '0')}
              </span>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {section.items.map((entry) => {
                const { enemy } = entry;
                const vTier = getVisualTier(entry);
                const tStyle = TIER_STYLE[vTier];
                const isHighTier = vTier === 'boss' || vTier === 'elite';
                const traits = enemy.traits ?? [];
                const visibleTraits = traits.slice(0, 2);
                const extraTraitCount = Math.max(0, traits.length - visibleTraits.length);
                const elMeta = enemy.innateElement ? ELEMENT_META[enemy.innateElement] : null;

                return (
                  <button
                    key={enemy.id}
                    type="button"
                    onClick={() => setSelectedId(enemy.id)}
                    className="group relative flex h-full w-full cursor-pointer flex-col text-left transition-transform duration-150 hover:z-10 hover:-translate-y-1 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#F0BE00]"
                  >
                    {/* 4-corner yellow viewfinder brackets on hover */}
                    <span className="pointer-events-none absolute -inset-1.5 z-20 opacity-0 transition-opacity duration-100 group-hover:opacity-100">
                      <span className="absolute left-0 top-0 h-4 w-4 border-l-[3px] border-t-[3px] border-[#F0BE00]" />
                      <span className="absolute right-0 top-0 h-4 w-4 border-r-[3px] border-t-[3px] border-[#F0BE00]" />
                      <span className="absolute bottom-0 left-0 h-4 w-4 border-b-[3px] border-l-[3px] border-[#F0BE00]" />
                      <span className="absolute bottom-0 right-0 h-4 w-4 border-b-[3px] border-r-[3px] border-[#F0BE00]" />
                    </span>

                    <ArkFrame
                      chamfer={{ tl: 14, tr: 0, br: 14, bl: 0 }}
                      fill="#FFFDF8"
                      stroke={tStyle.stroke}
                      strokeWidth={vTier === 'boss' ? 2 : vTier === 'elite' ? 1.7 : 1.4}
                      cornerAccent={isHighTier ? 'yellow-br' : 'none'}
                      shadow="drop-shadow(0 4px 12px rgba(24,26,31,0.08))"
                      className="h-full w-full overflow-hidden"
                    >
                      <div className="flex h-full w-full flex-col overflow-hidden">
                        {/* Top stripe: hazard stripes for Boss/Elite, crisp yellow accent for others */}
                        {isHighTier ? (
                          <div className="h-[5px] w-full shrink-0" style={{ backgroundImage: HAZARD_STRIPE_BG }} />
                        ) : (
                          <div className="flex h-[4px] w-full shrink-0">
                            <div className="w-14 bg-[#F0BE00]" />
                            <div className="flex-1 bg-[#181A1F]" />
                          </div>
                        )}

                        {/* Dark Blueprint Artwork Chamber */}
                        <div
                          className="relative flex h-[156px] w-full shrink-0 items-center justify-center overflow-hidden bg-[#181A1F] p-2.5"
                          style={{ backgroundImage: BLUEPRINT_GRID_BG, backgroundSize: '18px 18px' }}
                        >
                          {/* Faint corner triangle watermark */}
                          <svg
                            viewBox="0 0 80 80"
                            className="pointer-events-none absolute right-0 top-0 h-20 w-20 opacity-[0.07]"
                            aria-hidden="true"
                          >
                            <polygon points="0,0 80,0 80,80" fill="#F0BE00" />
                          </svg>

                          {/* Top-left tier ribbon */}
                          <span
                            className="absolute left-2 top-2 z-10 px-2 py-[2px] font-mono-ui text-[9px] font-black tracking-[0.08em]"
                            style={{
                              backgroundColor: tStyle.badgeBg,
                              color: tStyle.badgeText,
                              clipPath: SLANT_SM_CLIP,
                            }}
                          >
                            {tStyle.tagEn}
                          </span>

                          {/* Top-right HP readout */}
                          <span
                            className="absolute right-2 top-2 z-10 bg-[#F0BE00] px-2 py-[2px] font-mono-ui text-[9.5px] font-black text-[#181A1F]"
                            style={{ clipPath: SLANT_SM_CLIP }}
                          >
                            HP {enemy.maxHp}
                            {enemy.hpBars && enemy.hpBars > 1 ? ` ×${enemy.hpBars}` : ''}
                          </span>

                          {enemy.sprite && (
                            <img
                              src={assetUrl(enemy.sprite)}
                              alt={enemy.name}
                              loading="lazy"
                              decoding="async"
                              draggable={false}
                              className="relative z-[1] h-[132px] w-full object-contain drop-shadow-[0_6px_14px_rgba(0,0,0,0.6)] transition-transform duration-200 group-hover:scale-105"
                            />
                          )}

                          {/* Bottom tags */}
                          <div className="pointer-events-none absolute bottom-1.5 left-2 right-2 z-10 flex items-center justify-between gap-1">
                            <span
                              className="bg-[#FFFDF8]/92 px-1.5 py-[1px] font-mono-ui text-[8.5px] font-black tracking-[0.08em] text-[#181A1F]"
                              style={{ clipPath: SLANT_SM_CLIP }}
                            >
                              {getActTag(entry)}
                            </span>
                            <div className="flex items-center gap-1">
                              {enemy.taunt && (
                                <span
                                  className="bg-[#0F766E] px-1.5 py-[1px] font-mono-ui text-[8px] font-black text-[#FFFDF8]"
                                  style={{ clipPath: SLANT_SM_CLIP }}
                                >
                                  TAUNT
                                </span>
                              )}
                              {enemy.startingBlock && enemy.startingBlock > 0 && (
                                <span
                                  className="bg-[#0284C7] px-1.5 py-[1px] font-mono-ui text-[8px] font-black text-[#FFFDF8]"
                                  style={{ clipPath: SLANT_SM_CLIP }}
                                >
                                  +{enemy.startingBlock}
                                </span>
                              )}
                              {elMeta && (
                                <span
                                  className="px-1.5 py-[1px] font-mono-ui text-[8px] font-black text-[#FFFDF8]"
                                  style={{ backgroundColor: elMeta.color, clipPath: SLANT_SM_CLIP }}
                                >
                                  {isEn ? elMeta.en : elMeta.zh}
                                </span>
                              )}
                            </div>
                          </div>
                        </div>

                        {/* Bottom Ivory Dossier Body */}
                        <div className="relative flex flex-1 flex-col justify-between gap-2 py-2.5 pl-3.5 pr-3">
                          <span
                            aria-hidden="true"
                            className="absolute inset-y-2.5 left-0 w-[4px]"
                            style={{ backgroundColor: tStyle.accent }}
                          />
                          <div>
                            <div className="flex items-center gap-1.5">
                              <span
                                aria-hidden="true"
                                className="h-2.5 w-2 shrink-0 bg-[#F0BE00]"
                                style={{ clipPath: TRIANGLE_RIGHT_CLIP }}
                              />
                              <h3 className="m-0 truncate text-[14px] font-black tracking-[0.03em] text-[#181A1F]">
                                {enemy.name}
                              </h3>
                            </div>
                            <p className="m-0 mt-0.5 line-clamp-1 text-[11px] font-medium text-[#5B606B]">
                              {enemy.title}
                            </p>
                          </div>

                          <div className="flex flex-wrap items-center gap-1">
                            {visibleTraits.map((tr, ti) => {
                              const meta = getEnemyTraitMeta(tr, locale);
                              return (
                                <span
                                  key={`${tr.id}_${ti}`}
                                  className="max-w-full truncate px-2 py-[2px] text-[9.5px] font-black text-[#FFFDF8]"
                                  style={{ backgroundColor: meta.accent, clipPath: SLANT_SM_CLIP }}
                                >
                                  {meta.name}
                                </span>
                              );
                            })}
                            {extraTraitCount > 0 && (
                              <span
                                className="bg-[#1D2026] px-1.5 py-[2px] font-mono-ui text-[9px] font-black text-[#F0BE00]"
                                style={{ clipPath: SLANT_SM_CLIP }}
                              >
                                +{extraTraitCount}
                              </span>
                            )}
                          </div>
                        </div>
                      </div>
                    </ArkFrame>
                  </button>
                );
              })}
            </div>
          </section>
        ))
      )}

      {selectedEntry && (
        <EnemyDossierModal
          entry={selectedEntry}
          index={selectedIdx}
          total={orderedFiltered.length}
          onPrev={() =>
            setSelectedId(
              orderedFiltered[(selectedIdx - 1 + orderedFiltered.length) % orderedFiltered.length].enemy.id
            )
          }
          onNext={() =>
            setSelectedId(orderedFiltered[(selectedIdx + 1) % orderedFiltered.length].enemy.id)
          }
          onClose={() => setSelectedId(null)}
        />
      )}
    </div>
  );
}
