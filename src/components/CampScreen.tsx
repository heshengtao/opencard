import { useState } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  Heart,
  Layers,
  Scissors,
  Sparkles,
  type LucideIcon,
} from 'lucide-react';
import { getCardDef } from '../engine/data/cards';
import { CAMP_PRUNE_HP_COST, getCampDraftChoices } from '../engine/run';
import type { RunState } from '../engine/types';
import { useI18n } from '../i18n';
import { assetUrl } from '../ui/assetUrl';
import { useViewportSize } from '../ui/useViewportSize';
import { ArkFrame } from './ArkShapes';
import { CardSelectView } from './CardSelectView';
import { V2FloorRings, V2GeometricBackdrop } from './EditorialDecor';
import { FitStage } from './FitStage';
import { OrnateHpBar, OrnatePlaqueButton } from './GameArtUI';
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
  const { isCompact, isCompactLandscape } = useViewportSize();
  const [activePicker, setActivePicker] = useState<'upgrade' | 'prune' | 'draft' | null>(null);
  const char = tCharacter(run.characterId);
  const restLocked = run.relics.includes('quant_core');
  const healAmt =
    Math.max(15, Math.round(run.maxHp * 0.3)) +
    (run.relics.includes('salvaged_heatsink') ? 8 : 0);
  const upgradableCount = run.deck.filter((c) => !c.upgraded && getCardDef(c.defId).upgrade).length;
  const hasUpgradable = upgradableCount > 0;
  const pruneLockedByVirus = run.relics.includes('virus_purge_ban');
  const pruneAllowed = run.hp > CAMP_PRUNE_HP_COST && !pruneLockedByVirus;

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
      onClick: () => setActivePicker('upgrade'),
    },
    {
      key: 'prune',
      index: '03',
      en: '// PRUNE',
      title: ui.camp.pruneTitle,
      desc: ui.camp.pruneDesc(CAMP_PRUNE_HP_COST),
      badge: pruneLockedByVirus
        ? ui.camp.pruneLockedByVirus
        : pruneAllowed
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
      onClick: () => setActivePicker('prune'),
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
      onClick: () => setActivePicker('draft'),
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
          shadow="drop-shadow(0 4px 10px rgba(24,26,31,0.1))"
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
                src={assetUrl(opt.art)}
                alt={opt.title}
                draggable={false}
                decoding="async"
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
          shadow="drop-shadow(0 4px 10px rgba(24,26,31,0.1))"
          className="h-full w-full"
        >
          <div className="relative flex h-full w-full flex-col overflow-hidden">
            {/* Illustrated art banner */}
            <div className="relative h-[126px] w-full shrink-0 overflow-hidden border-b-[1.5px] border-[#181A1F]/16 bg-[#EDE7D9] xl:h-[144px]">
              <img
                src={assetUrl(opt.art)}
                alt={opt.title}
                draggable={false}
                decoding="async"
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

  // Full-screen Reward-styled card selection: swap the whole page while `run` stays untouched.
  // Confirm calls the original engine callback exactly once; Cancel returns with zero side effects.
  if (activePicker) {
    const closePicker = () => setActivePicker(null);

    if (activePicker === 'upgrade') {
      const items = run.deck
        .filter((c) => !c.upgraded && Boolean(getCardDef(c.defId).upgrade))
        .map((c) => ({ id: c.uid, card: c }));
      return (
        <CardSelectView
          variant="page"
          title={ui.camp.upgradeModalTitle}
          enTag="// SFT PROMPT"
          subtitle={ui.camp.upgradeDesc}
          items={items}
          min={1}
          max={1}
          onCancel={closePicker}
          onConfirm={(ids) => {
            const uid = ids[0];
            if (uid) onUpgrade(uid);
            setActivePicker(null);
          }}
        />
      );
    }

    if (activePicker === 'prune') {
      return (
        <CardSelectView
          variant="page"
          title={ui.camp.pruneModalTitle(CAMP_PRUNE_HP_COST)}
          enTag="// PRUNE"
          subtitle={ui.camp.pruneDesc(CAMP_PRUNE_HP_COST)}
          items={run.deck.map((c) => ({ id: c.uid, card: c }))}
          min={1}
          max={1}
          onCancel={closePicker}
          onConfirm={(ids) => {
            const uid = ids[0];
            if (uid) onPrune(uid);
            setActivePicker(null);
          }}
        />
      );
    }

    const choices = getCampDraftChoices(run);
    return (
      <CardSelectView
        variant="page"
        title={ui.camp.draftModalTitle}
        enTag="// LORA DRAFT"
        subtitle={ui.camp.draftModalSub}
        items={choices.map((defId, idx) => ({
          id: `draft_${idx}`,
          card: { uid: `draft_${idx}`, defId, upgraded: false },
        }))}
        min={1}
        max={1}
        onCancel={closePicker}
        onConfirm={(ids) => {
          const raw = ids[0] ?? '';
          const idx = raw.startsWith('draft_') ? Number(raw.slice(6)) : NaN;
          const defId = Number.isInteger(idx) ? choices[idx] : undefined;
          if (defId) onDraft(defId);
          setActivePicker(null);
        }}
      />
    );
  }

  if (isCompact) {
    return (
      <div
        data-screen="camp"
        className="ark-surface relative flex h-full min-h-0 w-full flex-1 flex-col overflow-hidden select-none"
      >
        <V2GeometricBackdrop topLeftColor="#F0BE00" bottomRightColor="#0D9488" />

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
                    <div className="relative flex min-h-0 w-full flex-1 flex-col items-center justify-end">
                      <img
                        src={assetUrl(char.sprites?.camp ?? char.sprite)}
                        alt={char.name}
                        draggable={false}
                        decoding="async"
                        className="relative z-10 max-h-[88%] w-auto object-contain object-bottom"
                      />
                      <V2FloorRings accent="#F0BE00" className="relative z-0 -mt-5 w-full max-w-[180px]" />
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
                  <div className="relative flex h-full w-[34%] shrink-0 flex-col items-center justify-end overflow-hidden border-[1.5px] border-[#181A1F] bg-[#FAF6EC] pb-1">
                    <img
                      src={assetUrl(char.sprites?.camp ?? char.sprite)}
                      alt={char.name}
                      draggable={false}
                      decoding="async"
                      className="relative z-10 max-h-[86%] w-auto object-contain object-bottom"
                    />
                    <V2FloorRings accent="#F0BE00" className="relative z-0 -mt-4 w-[108px]" />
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

      </div>
    );
  }

  return (
    <div
      data-screen="camp"
      className="ark-surface relative flex flex-1 h-full min-h-0 w-full flex-col overflow-hidden select-none"
    >
      <V2GeometricBackdrop topLeftColor="#F0BE00" bottomRightColor="#0D9488" />

      <RunTopBar run={run} title={ui.camp.topTitle} enTitle="CHECKPOINT" accentColor="#D97706" />

      <main className="relative z-20 min-h-0 w-full flex-1 overflow-hidden px-4 py-3 md:px-8">
        <FitStage enabled minWidth={1120} maxWidth={1260} className="h-full min-h-0 w-full">
        <div className="grid w-full grid-cols-12 items-center gap-8 px-2 py-2">
          <div className="ark-enter-left relative col-span-4 flex flex-col items-center">
            <div className="relative flex h-[390px] w-full flex-col items-center justify-end">
              <img
                src={assetUrl(char.sprites?.camp ?? char.sprite)}
                alt={char.name}
                draggable={false}
                decoding="async"
                className="animate-float relative z-10 max-h-[86%] w-auto object-contain object-bottom"
              />
              <V2FloorRings accent="#F0BE00" className="relative z-0 -mt-7 w-[270px] max-w-[90%]" />
            </div>
            <div className="mt-4">
              <OrnateHpBar hp={run.hp} maxHp={run.maxHp} width={240} tone="player" />
            </div>
          </div>

          <div className="ark-enter-right ark-delay-1 col-span-8 flex flex-col gap-4">
            <div>
              <div className="flex items-center gap-3">
                <svg viewBox="0 0 16 18" width={14} height={16} className="shrink-0">
                  <polygon points="1,1 15,9 1,17" fill="#F0BE00" />
                </svg>
                <h1 className="text-[32px] font-black tracking-[0.05em] text-[#181A1F]">
                  {ui.camp.topTitle}
                </h1>
                <span className="font-mono-ui text-sm font-bold tracking-[0.16em] text-[#5B606B]">
                  // FINE-TUNING BAY
                </span>
              </div>
              <div className="mt-2 flex items-center gap-2 border-b-[1.5px] border-[#181A1F] pb-2">
                <span className="h-[4px] w-16 bg-[#F0BE00]" />
                <span className="h-[4px] w-3 bg-[#181A1F]" style={{ transform: 'skewX(-24deg)' }} />
                <span className="h-[4px] w-3 bg-[#E04832]" style={{ transform: 'skewX(-24deg)' }} />
                <span className="h-[4px] w-3 bg-[#7C3AED]" style={{ transform: 'skewX(-24deg)' }} />
              </div>
              <p className="mt-2.5 text-sm leading-relaxed text-[#4A4F5A]">{ui.camp.intro}</p>
            </div>

            {run.campDone ? (
              donePanel(false)
            ) : (
              <div className="grid grid-cols-2 gap-3.5 px-1 py-2">
                {options.map((opt) => renderDesktopCard(opt))}
              </div>
            )}
          </div>
        </div>
        </FitStage>
      </main>

    </div>
  );
}
