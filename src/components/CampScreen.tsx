import { useState } from 'react';
import { createPortal } from 'react-dom';
import {
  ArrowRight,
  CheckCircle2,
  Heart,
  Layers,
  Scissors,
  Sparkles,
  X,
  type LucideIcon,
} from 'lucide-react';
import { getCardDef } from '../engine/data/cards';
import { CAMP_PRUNE_HP_COST, getCampDraftChoices } from '../engine/run';
import type { RunState } from '../engine/types';
import { useI18n } from '../i18n';
import { useViewportSize } from '../ui/useViewportSize';
import { ArkFrame } from './ArkShapes';
import { CardView } from './CardView';
import { DeckModal } from './DeckModal';
import { FitStage } from './FitStage';
import { OrnateHpBar, OrnateModalShell, OrnatePlaqueButton } from './GameArtUI';
import { RunTopBar } from './RunTopBar';

interface CampOptionSpec {
  key: 'rest' | 'upgrade' | 'prune' | 'draft';
  index: string;
  en: string;
  title: string;
  desc: string;
  badge: string;
  art: string;
  icon: LucideIcon;
  accent: string;
  bg: string;
  border: string;
  badgeBg: string;
  badgeText: string;
  disabled: boolean;
  onClick: () => void;
}

export function CampScreen({
  run,
  onRest,
  onUpgrade,
  onPrune,
  onDraft,
  onLeave,
}: {
  run: RunState;
  onRest: () => void;
  onUpgrade: (cardUid: string) => void;
  onPrune: (cardUid: string) => void;
  onDraft: (defId: string) => void;
  onLeave: () => void;
}) {
  const { ui, tCharacter } = useI18n();
  const { width, isCompact, isCompactLandscape } = useViewportSize();
  const [activeModal, setActiveModal] = useState<'upgrade' | 'prune' | 'draft' | null>(null);
  const char = tCharacter(run.characterId);
  const restLocked = run.relics.includes('quant_core');
  const healAmt =
    Math.max(15, Math.round(run.maxHp * 0.3)) +
    (run.relics.includes('salvaged_heatsink') ? 8 : 0);
  const upgradableCount = run.deck.filter((c) => !c.upgraded && getCardDef(c.defId).upgrade).length;
  const hasUpgradable = upgradableCount > 0;
  const pruneAllowed = run.hp > CAMP_PRUNE_HP_COST;

  const options: CampOptionSpec[] = [
    {
      key: 'rest',
      index: '01',
      en: '// FULL FT',
      title: ui.camp.restTitle,
      desc: ui.camp.restDesc,
      badge: restLocked
        ? ui.camp.restLockedByQuant
        : ui.camp.restBadge(healAmt, run.hp, run.maxHp),
      art: '/assets/camp/camp_rest.webp',
      icon: Heart,
      accent: '#E04832',
      bg: '#FFF1F0',
      border: 'rgba(224,72,50,0.3)',
      badgeBg: restLocked ? '#64748B' : '#E04832',
      badgeText: '#FFFDF8',
      disabled: restLocked,
      onClick: () => onRest(),
    },
    {
      key: 'upgrade',
      index: '02',
      en: '// SFT PROMPT',
      title: ui.camp.upgradeTitle,
      desc: ui.camp.upgradeDesc,
      badge: hasUpgradable
        ? ui.camp.upgradeBadgeAvailable(upgradableCount)
        : ui.camp.upgradeBadgeNone,
      art: '/assets/camp/camp_upgrade.webp',
      icon: Sparkles,
      accent: '#D97706',
      bg: '#FEFCE8',
      border: 'rgba(240,190,0,0.55)',
      badgeBg: '#F0BE00',
      badgeText: '#181A1F',
      disabled: !hasUpgradable,
      onClick: () => setActiveModal('upgrade'),
    },
    {
      key: 'prune',
      index: '03',
      en: '// PRUNE',
      title: ui.camp.pruneTitle,
      desc: ui.camp.pruneDesc(CAMP_PRUNE_HP_COST),
      badge: pruneAllowed
        ? ui.camp.pruneBadge(CAMP_PRUNE_HP_COST)
        : ui.camp.pruneLockedBadge(CAMP_PRUNE_HP_COST),
      art: '/assets/camp/camp_prune.webp',
      icon: Scissors,
      accent: '#7C3AED',
      bg: '#F5F3FF',
      border: 'rgba(124,58,237,0.3)',
      badgeBg: pruneAllowed ? '#7C3AED' : '#64748B',
      badgeText: '#FFFDF8',
      disabled: !pruneAllowed,
      onClick: () => setActiveModal('prune'),
    },
    {
      key: 'draft',
      index: '04',
      en: '// LORA DRAFT',
      title: ui.camp.draftTitle,
      desc: ui.camp.draftDesc,
      badge: ui.camp.draftBadge,
      art: '/assets/camp/camp_draft.webp',
      icon: Layers,
      accent: '#2563EB',
      bg: '#EFF6FF',
      border: 'rgba(37,99,235,0.3)',
      badgeBg: '#2563EB',
      badgeText: '#FFFDF8',
      disabled: false,
      onClick: () => setActiveModal('draft'),
    },
  ];

  const renderCompactCard = (opt: CampOptionSpec, landscape: boolean) => {
    const Icon = opt.icon;
    return (
      <button
        key={opt.key}
        type="button"
        data-camp-option={opt.key}
        onClick={() => !opt.disabled && opt.onClick()}
        disabled={opt.disabled}
        className="touch-safe-button group min-h-0 w-full cursor-pointer text-left disabled:cursor-not-allowed disabled:opacity-45"
      >
        <ArkFrame
          chamfer={{ tl: 10, tr: 10, br: 10, bl: 10 }}
          fill="rgba(255,253,248,0.97)"
          stroke="#181A1F"
          strokeWidth={1.6}
          shadow="drop-shadow(0 8px 16px rgba(24,26,31,0.12))"
          className="h-full w-full"
        >
          <div className="relative flex h-full w-full flex-col overflow-hidden">
            {/* Illustrated art banner */}
            <div
              className={`relative w-full overflow-hidden border-b border-[#181A1F]/16 bg-[#EDE7D9] ${
                landscape ? 'min-h-[112px] flex-1' : 'shrink-0 aspect-[16/10]'
              }`}
            >
              <img
                src={opt.art}
                alt={opt.title}
                draggable={false}
                className="h-full w-full object-cover"
              />
              <span
                className="pointer-events-none absolute inset-x-0 bottom-0 h-5"
                style={{
                  background: 'linear-gradient(to top, rgba(24,26,31,0.34) 0%, transparent 100%)',
                }}
              />
              <span
                className="absolute left-1.5 top-1.5 flex items-center gap-1 bg-[#181A1F]/90 px-1.5 py-[1px] font-display text-[10px] font-black leading-tight text-[#FFFDF8]"
                style={{ clipPath: 'polygon(0 0, 100% 0, calc(100% - 4px) 100%, 0 100%)' }}
              >
                <span className="h-2 w-[3px]" style={{ backgroundColor: opt.accent }} />
                <span>{opt.index}</span>
              </span>
              <span
                className="absolute bottom-1 right-1.5 flex h-5 w-5 items-center justify-center rounded-[3px] border border-[#FFFDF8]/70 shadow-xs"
                style={{ backgroundColor: opt.bg, color: opt.accent }}
              >
                <Icon size={12} strokeWidth={2.4} />
              </span>
            </div>

            {landscape ? (
              <div className="flex shrink-0 items-center justify-between gap-1.5 px-2.5 py-2">
                <span className="min-w-0 truncate text-[12px] font-black tracking-[0.01em] text-[#181A1F]">
                  {opt.title}
                </span>
                <span
                  className="shrink-0 whitespace-nowrap px-1.5 py-0.5 text-[9px] font-bold leading-tight"
                  style={{
                    backgroundColor: opt.badgeBg,
                    color: opt.badgeText,
                    clipPath: 'polygon(5px 0, 100% 0, calc(100% - 5px) 100%, 0 100%)',
                  }}
                >
                  {opt.badge}
                </span>
              </div>
            ) : (
              <div className="flex flex-1 flex-col items-center justify-center gap-1 px-2 py-2 text-center">
                <div className="text-[13.5px] font-black leading-tight tracking-[0.02em] text-[#181A1F]">
                  {opt.title}
                </div>
                <span
                  className="inline-block max-w-full shrink-0 whitespace-nowrap px-2 py-0.5 text-[10px] font-bold leading-tight"
                  style={{
                    backgroundColor: opt.badgeBg,
                    color: opt.badgeText,
                    clipPath: 'polygon(6px 0, 100% 0, calc(100% - 6px) 100%, 0 100%)',
                  }}
                >
                  {opt.badge}
                </span>
              </div>
            )}

            <span
              className="pointer-events-none absolute inset-x-0 bottom-0 h-[3px]"
              style={{ backgroundColor: opt.accent, opacity: 0.82 }}
            />
          </div>
        </ArkFrame>
      </button>
    );
  };

  const renderDesktopCard = (opt: CampOptionSpec) => {
    const Icon = opt.icon;
    return (
      <button
        key={opt.key}
        type="button"
        data-camp-option={opt.key}
        onClick={() => !opt.disabled && opt.onClick()}
        disabled={opt.disabled}
        className="group w-full cursor-pointer text-left transition-transform duration-150 hover:-translate-y-1 disabled:cursor-not-allowed disabled:opacity-45 disabled:hover:translate-y-0"
      >
        <ArkFrame
          chamfer={{ tl: 12, tr: 12, br: 12, bl: 12 }}
          fill="rgba(255,253,248,0.97)"
          stroke="#181A1F"
          strokeWidth={1.7}
          shadow="drop-shadow(0 10px 22px rgba(24,26,31,0.12))"
          className="h-full w-full"
        >
          <div className="relative flex h-full w-full flex-col overflow-hidden">
            {/* Illustrated art banner */}
            <div className="relative h-[126px] w-full shrink-0 overflow-hidden border-b-[1.5px] border-[#181A1F]/16 bg-[#EDE7D9] xl:h-[144px]">
              <img
                src={opt.art}
                alt={opt.title}
                draggable={false}
                className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105 group-disabled:scale-100"
              />
              <span
                className="pointer-events-none absolute inset-x-0 bottom-0 h-8"
                style={{
                  background: 'linear-gradient(to top, rgba(24,26,31,0.38) 0%, transparent 100%)',
                }}
              />
              <span
                className="absolute left-2.5 top-2 flex items-center gap-1.5 bg-[#181A1F]/92 px-2 py-0.5 font-display text-[11px] font-black tracking-[0.06em] text-[#FFFDF8]"
                style={{ clipPath: 'polygon(0 0, 100% 0, calc(100% - 6px) 100%, 0 100%)' }}
              >
                <span className="h-2.5 w-[3px]" style={{ backgroundColor: opt.accent }} />
                <span>{opt.index}</span>
              </span>
              <span
                className="absolute bottom-2 right-2.5 flex h-7 w-7 items-center justify-center rounded-[4px] border border-[#FFFDF8]/80 shadow-sm"
                style={{ backgroundColor: opt.bg, color: opt.accent }}
              >
                <Icon size={15} strokeWidth={2.4} />
              </span>
            </div>

            {/* Lower title + effect badge strip */}
            <div className="flex flex-1 items-center justify-between gap-2 px-3.5 py-2.5">
              <div className="min-w-0 flex-1">
                <div className="truncate text-[17px] font-black leading-tight tracking-[0.03em] text-[#181A1F]">
                  {opt.title}
                </div>
                <div className="mt-0.5 truncate font-mono-ui text-[9.5px] font-bold tracking-[0.12em] text-[#5B606B]">
                  {opt.en}
                </div>
              </div>
              <span
                className="inline-block shrink-0 whitespace-nowrap px-3 py-1 text-[11.5px] font-bold leading-tight"
                style={{
                  backgroundColor: opt.badgeBg,
                  color: opt.badgeText,
                  clipPath: 'polygon(7px 0, 100% 0, calc(100% - 7px) 100%, 0 100%)',
                }}
              >
                {opt.badge}
              </span>
            </div>

            <span
              className="pointer-events-none absolute inset-x-0 bottom-0 h-[4px]"
              style={{ backgroundColor: opt.accent, opacity: 0.85 }}
            />
          </div>
        </ArkFrame>
      </button>
    );
  };

  const donePanel = (compact: boolean) => (
    <ArkFrame
      chamfer={{ tl: 14, tr: 14, br: 14, bl: 14 }}
      fill="rgba(255,253,248,0.97)"
      stroke="#181A1F"
      strokeWidth={1.8}
      className="w-full"
    >
      <div
        className={`flex w-full flex-col items-center justify-center gap-3 text-center ${
          compact ? 'p-5' : 'px-8 py-10'
        }`}
      >
        <div className="flex h-14 w-14 items-center justify-center rounded-full bg-[#E8FBF5] text-[#0D9488]">
          <CheckCircle2 size={30} />
        </div>
        <div className="text-base font-black text-[#181A1F]">{ui.camp.doneHeadline}</div>
        
        <OrnatePlaqueButton
          variant="primary"
          onClick={onLeave}
          icon={<ArrowRight size={16} />}
          className="mt-1 h-11 px-8"
          contentClassName="flex h-full w-full items-center justify-center gap-2 whitespace-nowrap px-4 text-sm font-black tracking-[0.06em]"
        >
          {ui.common.returnToRoute}
        </OrnatePlaqueButton>
      </div>
    </ArkFrame>
  );

  const draftChoices = getCampDraftChoices(run);
  const draftScale = Math.min(
    0.68,
    Math.max(0.3, (Math.min(width, 880) - 64) / Math.max(1, draftChoices.length) / 240)
  );

  const draftModal =
    activeModal === 'draft' && typeof document !== 'undefined'
      ? createPortal(
          <div
            data-modal-backdrop="camp-draft"
            className="ark-backdrop-enter fixed inset-0 z-[70] flex items-center justify-center overflow-hidden bg-[#181A1F]/48 p-3 backdrop-blur-xs"
            onClick={() => setActiveModal(null)}
          >
            <div
              className="flex max-h-full w-full max-w-[900px] flex-col"
              onClick={(e) => e.stopPropagation()}
            >
              <OrnateModalShell className="flex max-h-full w-full flex-col p-3.5 sm:p-6">
                <div data-modal="camp-draft" className="flex min-h-0 w-full flex-col">
                  <div className="flex shrink-0 items-start justify-between gap-3 border-b border-[#181A1F]/16 pb-2.5">
                    <div className="min-w-0 flex-1">
                      <h3 className="flex items-center gap-2 text-sm font-black tracking-[0.03em] text-[#181A1F] sm:text-lg">
                        <span className="inline-block h-5 w-[4px] shrink-0 bg-[#2563EB]" />
                        <span className="truncate">{ui.camp.draftModalTitle}</span>
                      </h3>
                      <p className="mt-1 line-clamp-2 pl-3 text-[11px] text-[#5B606B]">
                        {ui.camp.draftModalSub}
                      </p>
                    </div>
                    <button
                      type="button"
                      data-modal-close="true"
                      onClick={() => setActiveModal(null)}
                      aria-label={ui.common.close}
                      className="touch-safe-button ark-chamfer-sm flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center border-[1.5px] border-[#181A1F]/35 bg-[#F5EFE0] text-[#181A1F] hover:bg-[#181A1F] hover:text-[#F0BE00]"
                    >
                      <X size={16} />
                    </button>
                  </div>

                  <div
                    className="mt-4 grid w-full items-start"
                    style={{
                      gridTemplateColumns: `repeat(${Math.max(1, draftChoices.length)}, minmax(0, 1fr))`,
                      gap: '10px',
                    }}
                  >
                    {draftChoices.map((defId) => (
                      <div
                        key={defId}
                        data-camp-draft-card={defId}
                        onClick={() => {
                          onDraft(defId);
                          setActiveModal(null);
                        }}
                        className="flex cursor-pointer justify-center transition-transform hover:-translate-y-1"
                      >
                        <CardView
                          defId={defId}
                          scale={draftScale}
                          playable
                          disabled={false}
                          showKeywords={false}
                          nativeTitle={false}
                        />
                      </div>
                    ))}
                  </div>
                </div>
              </OrnateModalShell>
            </div>
          </div>,
          document.body
        )
      : null;

  const selectionModals = (
    <>
      {activeModal === 'upgrade' && (
        <DeckModal
          title={ui.camp.upgradeModalTitle}
          cards={run.deck}
          filterFn={(c) => !c.upgraded && Boolean(getCardDef(c.defId).upgrade)}
          onSelectCard={(uid) => {
            onUpgrade(uid);
            setActiveModal(null);
          }}
          onClose={() => setActiveModal(null)}
        />
      )}
      {activeModal === 'prune' && (
        <DeckModal
          title={ui.camp.pruneModalTitle(CAMP_PRUNE_HP_COST)}
          subtitle={ui.camp.pruneDesc(CAMP_PRUNE_HP_COST)}
          cards={run.deck}
          onSelectCard={(uid) => {
            onPrune(uid);
            setActiveModal(null);
          }}
          onClose={() => setActiveModal(null)}
        />
      )}
      {draftModal}
    </>
  );

  if (isCompact) {
    return (
      <div
        data-screen="camp"
        className="ark-surface relative flex h-full min-h-0 w-full flex-1 flex-col overflow-hidden select-none"
      >
        <img
          src="/assets/bg/room_hub_corridor.webp"
          alt=""
          draggable={false}
          className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-50"
        />
        <div
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              'linear-gradient(110deg, rgba(245,239,224,0.68) 0%, rgba(250,246,236,0.85) 55%, rgba(245,239,224,0.94) 100%)',
          }}
        />

        <RunTopBar run={run} title={ui.camp.topTitle} enTitle="CHECKPOINT" accentColor="#D97706" />

        <main className="relative z-20 min-h-0 w-full flex-1 overflow-hidden p-2">
          <FitStage enabled maxWidth={860} className="h-full min-h-0">
            {isCompactLandscape ? (
              <div className="flex w-full flex-row items-stretch gap-2.5" style={{ minHeight: 300 }}>
                <ArkFrame
                  chamfer={{ tl: 14, tr: 14, br: 14, bl: 14 }}
                  fill="rgba(255,253,248,0.78)"
                  stroke="#181A1F"
                  strokeWidth={1.5}
                  className="w-[27%] shrink-0"
                >
                  <div className="flex h-full min-h-[280px] w-full flex-col items-center justify-end px-2 pb-3 pt-2">
                    <div className="relative flex min-h-0 w-full flex-1 items-end justify-center">
                      <svg
                        viewBox="0 0 220 64"
                        className="pointer-events-none absolute bottom-0 left-0 w-full opacity-90"
                        fill="none"
                      >
                        <ellipse cx="110" cy="32" rx="100" ry="24" stroke="#2B303A" strokeWidth="2.2" strokeOpacity="0.4" />
                        <ellipse cx="110" cy="32" rx="76" ry="18" stroke="#F0BE00" strokeWidth="4.5" strokeDasharray="30 14" />
                      </svg>
                      <img
                        src={char.sprite}
                        alt={char.name}
                        draggable={false}
                        className="relative z-10 max-h-full w-auto object-contain object-bottom drop-shadow-[0_12px_18px_rgba(24,26,31,0.2)]"
                      />
                    </div>
                    <div className="mt-2 shrink-0">
                      <OrnateHpBar hp={run.hp} maxHp={run.maxHp} width={150} tone="player" />
                    </div>
                  </div>
                </ArkFrame>

                <div className="flex min-w-0 flex-1 flex-col gap-2">
                  <div className="shrink-0">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <h1 className="whitespace-nowrap text-base font-black leading-tight text-[#181A1F]">
                        {ui.camp.topTitle}
                      </h1>
                      
                    </div>
                  </div>
                  {run.campDone ? (
                    donePanel(true)
                  ) : (
                    <div className="grid flex-1 grid-cols-2 grid-rows-2 gap-2">
                      {options.map((opt) => renderCompactCard(opt, true))}
                    </div>
                  )}
                </div>
              </div>
            ) : (
              <div className="flex w-full flex-col">
                <div className="flex h-[136px] w-full shrink-0 items-stretch gap-2.5">
                  <div className="relative flex h-full w-[34%] shrink-0 items-end justify-center overflow-hidden border border-[#181A1F]/25 bg-[#FFFDF8]/55">
                    <svg
                      viewBox="0 0 180 56"
                      className="pointer-events-none absolute bottom-0 left-0 w-full opacity-90"
                      fill="none"
                    >
                      <ellipse cx="90" cy="30" rx="80" ry="20" stroke="#2B303A" strokeWidth="2" strokeOpacity="0.4" />
                      <ellipse cx="90" cy="30" rx="60" ry="14" stroke="#F0BE00" strokeWidth="4" strokeDasharray="26 12" />
                    </svg>
                    <img
                      src={char.sprite}
                      alt={char.name}
                      draggable={false}
                      className="relative z-10 max-h-full w-auto object-contain object-bottom drop-shadow-[0_10px_16px_rgba(24,26,31,0.2)]"
                    />
                  </div>
                  <div className="flex min-h-0 min-w-0 flex-1 flex-col justify-center gap-1.5">
                    <h1 className="text-[20px] font-black leading-tight tracking-[0.04em] text-[#181A1F]">
                      {ui.camp.topTitle}
                    </h1>
                    
                    <OrnateHpBar hp={run.hp} maxHp={run.maxHp} width={150} tone="player" />
                  </div>
                </div>

                <div className="mt-2.5 flex w-full flex-col">
                  {run.campDone ? (
                    donePanel(true)
                  ) : (
                    <div className="grid grid-cols-2 grid-rows-2 gap-2.5">
                      {options.map((opt) => renderCompactCard(opt, false))}
                    </div>
                  )}
                </div>
              </div>
            )}
          </FitStage>
        </main>

        {selectionModals}
      </div>
    );
  }

  return (
    <div
      data-screen="camp"
      className="ark-surface relative flex flex-1 h-full min-h-0 w-full flex-col overflow-hidden select-none"
    >
      <img
        src="/assets/bg/room_hub_corridor.webp"
        alt=""
        draggable={false}
        className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-50"
      />
      <div
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'linear-gradient(110deg, rgba(245,239,224,0.68) 0%, rgba(250,246,236,0.85) 55%, rgba(245,239,224,0.94) 100%)',
        }}
      />

      <RunTopBar run={run} title={ui.camp.topTitle} enTitle="CHECKPOINT" accentColor="#D97706" />

      <main className="relative z-20 mx-auto flex w-full max-w-[1260px] flex-1 min-h-0 overflow-y-auto overscroll-contain items-center px-5 py-5 md:px-8">
        <div className="grid w-full grid-cols-1 items-center gap-8 lg:grid-cols-12">
          <div className="ark-enter-left relative flex flex-col items-center lg:col-span-4 xl:col-span-4">
            <div className="mb-3"></div>
            <div className="relative flex h-[300px] w-full items-end justify-center xl:h-[380px]">
              <svg
                viewBox="0 0 360 112"
                className="pointer-events-none absolute -bottom-3 w-[94%] opacity-95"
                fill="none"
              >
                <ellipse cx="180" cy="58" rx="164" ry="42" stroke="#2B303A" strokeWidth="3.5" strokeOpacity="0.45" />
                <ellipse cx="180" cy="58" rx="134" ry="34" stroke="#F0BE00" strokeWidth="6.5" strokeDasharray="56 22 34 18" />
                <ellipse cx="180" cy="58" rx="92" ry="22" stroke="#181A1F" strokeWidth="1.6" strokeDasharray="6 6" strokeOpacity="0.4" />
              </svg>
              <img
                src={char.sprite}
                alt={char.name}
                draggable={false}
                className="animate-float relative z-10 h-full w-auto object-contain object-bottom drop-shadow-[0_18px_24px_rgba(24,26,31,0.22)]"
              />
            </div>
            <div className="mt-4">
              <OrnateHpBar hp={run.hp} maxHp={run.maxHp} width={240} tone="player" />
            </div>
          </div>

          <div className="ark-enter-right ark-delay-1 flex flex-col gap-4 lg:col-span-8 xl:col-span-8">
            <div>
              <div className="flex items-center gap-3">
                <span className="h-7 w-2 bg-[#F0BE00]" style={{ transform: 'skewX(-20deg)' }} />
                <span className="h-7 w-1.5 bg-[#F0BE00]/65" style={{ transform: 'skewX(-20deg)' }} />
                <h1 className="text-[28px] font-black tracking-[0.05em] text-[#181A1F] xl:text-[34px]">
                  {ui.camp.topTitle}
                </h1>
                <span className="hidden font-mono-ui text-sm font-bold tracking-[0.16em] text-[#5B606B] sm:inline">
                  // FINE-TUNING BAY
                </span>
              </div>
              <div className="mt-2 flex items-center gap-2">
                <span className="h-[4px] flex-1 bg-[#F0BE00]" />
                <span className="h-[4px] w-3 bg-[#181A1F]" style={{ transform: 'skewX(-24deg)' }} />
                <span className="h-[4px] w-3 bg-[#E04832]" style={{ transform: 'skewX(-24deg)' }} />
                <span className="h-[4px] w-3 bg-[#7C3AED]" style={{ transform: 'skewX(-24deg)' }} />
              </div>
              <p className="mt-2.5 text-xs leading-relaxed text-[#4A4F5A] sm:text-sm">{ui.camp.intro}</p>
            </div>

            {run.campDone ? (
              donePanel(false)
            ) : (
              <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                {options.map((opt) => renderDesktopCard(opt))}
              </div>
            )}
          </div>
        </div>
      </main>

      {selectionModals}
    </div>
  );
}
