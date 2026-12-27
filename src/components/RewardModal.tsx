import { RefreshCw, Sparkles } from 'lucide-react';
import { getActDef, TOTAL_ACTS } from '../engine/data/acts';
import { RELIC_RARITY_COLOR } from '../engine/data/relics';
import type { RewardState } from '../engine/types';
import { useI18n } from '../i18n';
import { useViewportSize } from '../ui/useViewportSize';
import { CardView } from './CardView';
import { CropMarks, ShardIcon } from './EditorialDecor';
import { FitStage } from './FitStage';
import { OrnateModalShell, OrnatePlaqueButton, RelicBadge } from './GameArtUI';

export function RewardModal({
  reward,
  gold,
  freeReroll = false,
  noSkipGold = false,
  onPickCard,
  onSkipCards,
  onReroll,
  onClaimRelic,
  onPickBossRelic,
  onContinue,
}: {
  reward: RewardState;
  gold: number;
  freeReroll?: boolean;
  noSkipGold?: boolean;
  onPickCard: (defId: string) => void;
  onSkipCards: () => void;
  onReroll: () => void;
  onClaimRelic: () => void;
  onPickBossRelic?: (relicId: string) => void;
  onContinue: () => void;
}) {
  const { locale, ui, tRelic } = useI18n();
  const { isCompact, isCompactLandscape, height } = useViewportSize();
  const isEn = locale === 'en';
  const relic = reward.relicId ? tRelic(reward.relicId) : null;
  const relicPal = relic ? RELIC_RARITY_COLOR[relic.rarity] : null;
  const rerollsLeft = reward.rerollsRemaining ?? (reward.rerollUsed ? 0 : 1);
  const isBoss = Boolean(reward.isBossReward);
  const bossChoices = reward.bossRelicChoices ?? [];
  const nextAct = reward.nextActNumber ?? 2;
  const nextActDef = getActDef(nextAct);
  const healPreview = reward.nextActHealPreview ?? 0;

  const compactTitle = isBoss
    ? isEn
      ? `Act ${Math.max(1, nextAct - 1)} Boss Spoils`
      : `第 ${Math.max(1, nextAct - 1)} 章首领战利品`
    : ui.reward.title;
  const compactSubTitle = isBoss
    ? 'BOSS SPOILS // SELECT OVERCLOCK & ADVANCE'
    : 'CHOOSE ONE PROMPT // REWARD';
  const bossBadgeText = isEn
    ? `ACT ${Math.max(1, nextAct - 1)} / ${TOTAL_ACTS} CLEARED`
    : `第 ${Math.max(1, nextAct - 1)} / ${TOTAL_ACTS} 章首领已击败`;
  const bossLabelText = reward.relicClaimed
    ? isEn
      ? 'OVERCLOCK PLUGIN CLAIMED'
      : '已装配过载插件'
    : isEn
      ? 'OPTIONAL: PICK 1 OVERCLOCK PLUGIN'
      : '自愿三选一 · 过载插件（可跳过）';
  const continueLabel = isBoss
    ? isEn
      ? `Advance to Act ${nextAct} (+${healPreview} HP) →`
      : `进入${nextActDef.name}（回复 +${healPreview} HP）→`
    : `${ui.common.returnToRoute} →`;
  const directReturnLabel = isBoss
    ? isEn
      ? `Skip cards & enter Act ${nextAct} (+${healPreview} HP) →`
      : `直接进入${nextActDef.name}（回复 +${healPreview} HP）→`
    : ui.reward.returnDirect;

  const renderLootItems = (itemHeight: string) => (
    <>
      <div
        className={`ark-chamfer-sm flex ${itemHeight} shrink-0 items-center gap-1.5 border border-[#181A1F]/22 bg-[#F5EFE0] px-2.5 text-[11px] font-bold whitespace-nowrap text-[#181A1F]`}
      >
        <ShardIcon size={14} />
        <span>{ui.reward.goldLoot(reward.gold)}</span>
        {reward.goldClaimed && (
          <span className="text-[9px] font-medium text-[#5B606B]">{ui.reward.claimedTag}</span>
        )}
      </div>
      {relic && relicPal && !isBoss && (
        <button
          type="button"
          onClick={onClaimRelic}
          disabled={reward.relicClaimed}
          style={{ borderColor: relicPal.border }}
          className={`ark-chamfer-sm flex ${itemHeight} min-w-0 flex-1 cursor-pointer items-center gap-1.5 overflow-hidden border-[1.5px] bg-[#FFFDF8] px-2 text-left transition-colors hover:bg-[#FEF9C3] disabled:cursor-default disabled:opacity-65`}
        >
          <span className="pointer-events-none shrink-0">
            <RelicBadge relicId={relic.id} size={28} showTooltip={false} />
          </span>
          <span className="flex min-w-0 flex-1 items-center gap-1 whitespace-nowrap">
            <span className="min-w-0 shrink truncate text-[11px] font-bold text-[#181A1F]">
              {relic.name}
            </span>
            <span className="shrink-0 text-[10px] font-semibold text-[#5B606B]">
              {reward.relicClaimed ? ui.reward.claimedTag : ui.reward.clickToClaim}
            </span>
          </span>
        </button>
      )}
    </>
  );

  const renderRewardGrid = (extraClass = '') => (
    <div
      data-reward-card-row
      className={`grid items-stretch ${extraClass}`}
      style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(' + reward.cardChoices.length + ', minmax(0, 1fr))',
        gap: '6px',
        gridAutoRows: '1fr',
      }}
    >
      {reward.cardChoices.map((defId) => (
        <div key={defId} data-reward-card className="flex min-w-0 w-full">
          <CardView
            instance={{
              uid: 'rew_' + defId,
              defId,
              upgraded: Boolean(reward.upgradedChoiceIds?.includes(defId)),
            }}
            compact
            nativeTitle={false}
            playable
            className="h-full [&>div]:h-full [&>div>div]:h-full"
            onClick={() => onPickCard(defId)}
          />
        </div>
      ))}
    </div>
  );

  const renderSkipRerollRow = () => (
    <div className="flex flex-nowrap gap-2">
      <OrnatePlaqueButton
        variant="secondary"
        icon={<ShardIcon size={14} />}
        onClick={onSkipCards}
        className="h-10 flex-1 px-0 py-0"
        contentClassName="flex h-full w-full items-center justify-center gap-1 whitespace-nowrap px-2 text-[11px] font-black tracking-[0.03em]"
      >
        {noSkipGold
          ? locale === 'en'
            ? 'Skip (+0 Gold)'
            : '跳过 (+0 金币)'
          : ui.reward.skipBtn}
      </OrnatePlaqueButton>
      <OrnatePlaqueButton
        variant="secondary"
        icon={<RefreshCw size={13} />}
        onClick={onReroll}
        disabled={rerollsLeft <= 0 || (!freeReroll && gold < 20)}
        className="h-10 flex-1 px-0 py-0"
        contentClassName="flex h-full w-full items-center justify-center gap-1 whitespace-nowrap px-2 text-[11px] font-black tracking-[0.03em]"
      >
        {freeReroll
          ? `${ui.reward.rerollFreeBtn}${rerollsLeft > 1 ? ` (${rerollsLeft})` : ''}`
          : ui.reward.rerollBtn}
      </OrnatePlaqueButton>
    </div>
  );

  const renderDoneHint = (inline = false) => (
    <div
      className={`flex min-w-0 items-center justify-center gap-1.5 ${
        inline ? 'flex-1 px-1' : 'w-full px-1 py-0.5'
      }`}
    >
      <Sparkles size={14} className="shrink-0 text-[#D8A300]" />
      <p
        className={`m-0 font-semibold text-[#2B2F38] ${
          inline
            ? 'truncate text-[10.5px] leading-tight'
            : 'line-clamp-2 text-center text-[11.5px] leading-snug'
        }`}
      >
        {ui.reward.doneText}
      </p>
    </div>
  );

  if (!isCompact) {
    return (
      <div
        data-screen="reward"
        className="ark-surface relative flex h-full min-h-0 w-full flex-1 items-center justify-center p-6"
      >
        <CropMarks />

        <div className="flex h-full w-full items-center justify-center">
          <div className="animate-fade-in-up flex max-h-full w-full max-w-5xl flex-col justify-center">
            <OrnateModalShell className="shrink-0 items-center p-8 md:p-10">
              {isBoss && (
                <div
                  className="mb-2 px-3 py-0.5 font-mono-ui text-[10px] font-black tracking-[0.2em] text-[#FFFFFF]"
                  style={{ backgroundColor: getActDef(Math.max(1, nextAct - 1)).accentColor }}
                >
                  {isEn
                    ? `ACT ${Math.max(1, nextAct - 1)} / ${TOTAL_ACTS} CLEARED`
                    : `第 ${Math.max(1, nextAct - 1)} / ${TOTAL_ACTS} 章首领已击败`}
                </div>
              )}
              <div className="flex w-full items-center justify-center gap-4 pt-1">
                <span className="h-[2px] flex-1 bg-[#181A1F]/16" />
                <h2 className="text-[28px] font-black tracking-[0.08em] text-[#181A1F] md:text-[34px]">
                  {isBoss
                    ? isEn
                      ? `Act ${Math.max(1, nextAct - 1)} Boss Spoils`
                      : `第 ${Math.max(1, nextAct - 1)} 章首领战利品`
                    : ui.reward.title}
                </h2>
                <span className="h-[2px] flex-1 bg-[#181A1F]/16" />
              </div>
              <p className="mt-1 text-center font-mono-ui text-[10px] font-semibold tracking-[0.26em] text-[#D8A300]">
                {isBoss ? 'BOSS SPOILS // SELECT OVERCLOCK & ADVANCE' : 'CHOOSE ONE PROMPT // REWARD'}
              </p>

              {/* Boss 3-Choice Voluntary Overclock Plugin Selector */}
              {isBoss && bossChoices.length > 0 && (
                <div className="mt-5 w-full">
                  <div className="mb-2.5 flex items-center justify-center gap-2 font-mono-ui text-[10.5px] font-black tracking-[0.14em] text-[#B91C1C]">
                    <span>
                      {reward.relicClaimed
                        ? isEn
                          ? 'OVERCLOCK PLUGIN CLAIMED'
                          : '已装配过载插件'
                        : isEn
                          ? 'OPTIONAL: PICK 1 OVERCLOCK PLUGIN'
                          : '自愿三选一 · 过载插件（可跳过）'}
                    </span>
                  </div>
                  <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
                    {bossChoices.map((rid) => {
                      const br = tRelic(rid);
                      const bp = RELIC_RARITY_COLOR[br.rarity];
                      const picked = reward.relicClaimed && reward.relicId === rid;
                      return (
                        <button
                          key={rid}
                          type="button"
                          disabled={reward.relicClaimed}
                          onClick={() => onPickBossRelic?.(rid)}
                          className={`ark-chamfer-sm flex cursor-pointer items-start gap-3 border-[1.6px] p-3 text-left transition-all ${
                            picked
                              ? 'border-[#181A1F] bg-[#FEF9C3] shadow-md'
                              : reward.relicClaimed
                                ? 'border-[#181A1F]/16 bg-[#F5EFE0]/60 opacity-45 cursor-default'
                                : 'border-[#E04832]/55 bg-[#FFFDF8] hover:-translate-y-0.5 hover:border-[#E04832] hover:bg-[#FEF2F2]'
                          }`}
                        >
                          <RelicBadge relicId={br.id} size={42} showTooltip={false} />
                          <div className="min-w-0 flex-1">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <span className="text-[13px] font-black text-[#181A1F]">{br.name}</span>
                              <span
                                className="border px-1.5 py-[0.5px] font-mono-ui text-[8.5px] font-black"
                                style={{ backgroundColor: bp.bg, color: bp.text, borderColor: bp.border }}
                              >
                                {picked
                                  ? isEn
                                    ? 'PICKED'
                                    : '已选'
                                  : ui.relicRarities[br.rarity]}
                              </span>
                            </div>
                            <p className="mt-1 text-[11px] leading-snug text-[#4A4F5A]">
                              {br.description}
                            </p>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Gold & Relic row */}
              <div className="mt-5 flex flex-wrap items-center justify-center gap-4">
                <div className="ark-chamfer-sm flex items-center gap-2 border border-[#181A1F]/22 bg-[#F5EFE0] px-4 py-2 text-sm font-bold text-[#181A1F]">
                  <ShardIcon size={18} />
                  <span>{ui.reward.goldLoot(reward.gold)}</span>
                  {reward.goldClaimed && (
                    <span className="text-xs font-medium text-[#5B606B]">{ui.reward.claimedTag}</span>
                  )}
                </div>
                {relic && relicPal && !isBoss && (
                  <button
                    onClick={onClaimRelic}
                    disabled={reward.relicClaimed}
                    className={`ark-chamfer-sm flex cursor-pointer items-center gap-2.5 border-[1.5px] bg-[#FFFDF8] px-4 py-1.5 text-sm font-bold text-[#181A1F] transition-all hover:bg-[#FEF9C3] disabled:cursor-default disabled:opacity-65 ${
                      relic.rarity === 'boss'
                        ? 'border-[#E04832] hover:border-[#E04832]'
                        : 'border-[#181A1F]/35 hover:border-[#F0BE00]'
                    }`}
                  >
                    <RelicBadge relicId={relic.id} size={38} />
                    <div className="flex flex-col items-start">
                      <div className="flex items-center gap-1.5">
                        <span>
                          {relic.name}
                          {reward.relicClaimed ? ui.reward.claimedTag : ui.reward.clickToClaim}
                        </span>
                        <span
                          className="border px-1.5 py-[0.5px] font-mono-ui text-[9px] font-black"
                          style={{
                            backgroundColor: relicPal.bg,
                            color: relicPal.text,
                            borderColor: relicPal.border,
                          }}
                        >
                          {relic.rarity === 'boss' ? ui.reward.bossRelicWarning : ui.relicRarities[relic.rarity]}
                        </span>
                      </div>
                    </div>
                  </button>
                )}
              </div>

              {!reward.cardClaimed ? (
                <>
                  <div className="mt-8 flex flex-wrap items-center justify-center gap-7">
                    {reward.cardChoices.map((defId) => (
                      <div
                        key={defId}
                        className="group relative transition-transform duration-150 hover:-translate-y-2"
                      >
                        <span className="pointer-events-none absolute -inset-2 opacity-0 transition-opacity duration-150 group-hover:opacity-100">
                          <span className="absolute left-0 top-0 h-4 w-4 border-l-[3px] border-t-[3px] border-[#F0BE00]" />
                          <span className="absolute right-0 top-0 h-4 w-4 border-r-[3px] border-t-[3px] border-[#F0BE00]" />
                          <span className="absolute bottom-0 left-0 h-4 w-4 border-b-[3px] border-l-[3px] border-[#F0BE00]" />
                          <span className="absolute bottom-0 right-0 h-4 w-4 border-b-[3px] border-r-[3px] border-[#F0BE00]" />
                        </span>
                        <CardView
                          instance={{
                            uid: `rew_${defId}`,
                            defId,
                            upgraded: Boolean(reward.upgradedChoiceIds?.includes(defId)),
                          }}
                          size="lg"
                          playable
                          onClick={() => onPickCard(defId)}
                        />
                      </div>
                    ))}
                  </div>

                  <div className="mt-9 flex flex-wrap items-center justify-center gap-4">
                    <OrnatePlaqueButton
                      variant="secondary"
                      icon={<ShardIcon size={15} />}
                      onClick={onSkipCards}
                      className="h-11 min-w-[172px]"
                      contentClassName="flex h-full w-full items-center justify-center gap-2 whitespace-nowrap px-6 text-[12.5px] font-black tracking-[0.06em]"
                    >
                      {noSkipGold
                        ? locale === 'en'
                          ? 'Skip (+0 Gold)'
                          : '跳过 (+0 金币)'
                        : ui.reward.skipBtn}
                    </OrnatePlaqueButton>
                    <OrnatePlaqueButton
                      variant="secondary"
                      icon={<RefreshCw size={14} />}
                      onClick={onReroll}
                      disabled={rerollsLeft <= 0 || (!freeReroll && gold < 20)}
                      className="h-11 min-w-[172px]"
                      contentClassName="flex h-full w-full items-center justify-center gap-2 whitespace-nowrap px-6 text-[12.5px] font-black tracking-[0.06em]"
                    >
                      {freeReroll
                        ? `${ui.reward.rerollFreeBtn}${rerollsLeft > 1 ? ` (${rerollsLeft})` : ''}`
                        : ui.reward.rerollBtn}
                    </OrnatePlaqueButton>
                  </div>
                </>
              ) : (
                <div className="my-10 flex flex-col items-center gap-5 text-center">
                  <div className="ark-chamfer-sm flex h-12 w-12 items-center justify-center bg-[#181A1F] text-[#F0BE00]">
                    <Sparkles size={22} />
                  </div>
                  <p className="text-base font-medium tracking-wider text-[#2B2F38]">
                    {ui.reward.doneText}
                  </p>
                  <OrnatePlaqueButton
                    variant="primary"
                    onClick={onContinue}
                    className="h-11 min-w-[200px]"
                    contentClassName="flex h-full w-full items-center justify-center gap-2 whitespace-nowrap px-8 text-[13px] font-black tracking-[0.06em]"
                  >
                    {isBoss
                      ? isEn
                        ? `Advance to Act ${nextAct} (+${healPreview} HP) →`
                        : `进入${nextActDef.name}（回复 +${healPreview} HP）→`
                      : `${ui.common.returnToRoute} →`}
                  </OrnatePlaqueButton>
                </div>
              )}

              {!reward.cardClaimed && (
                <button
                  type="button"
                  onClick={onContinue}
                  className="touch-safe-button ark-chamfer-sm mt-5 inline-flex h-9 w-fit self-center cursor-pointer items-center justify-center border border-[#181A1F]/30 bg-[#FFFDF8] px-6 font-mono-ui text-[11px] font-bold tracking-[0.12em] text-[#181A1F] shadow-2xs transition-colors hover:border-[#181A1F] hover:bg-[#181A1F] hover:text-[#F0BE00]"
                >
                  {isBoss
                    ? isEn
                      ? `Skip cards & enter Act ${nextAct} (+${healPreview} HP) →`
                      : `直接进入${nextActDef.name}（回复 +${healPreview} HP）→`
                    : ui.reward.returnDirect}
                </button>
              )}
            </OrnateModalShell>
          </div>
        </div>
      </div>
    );
  }

  const backgroundDecor = (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
      <img
        src="/assets/bg/arena_sky_atrium.webp"
        alt=""
        draggable={false}
        className="absolute inset-0 h-full w-full object-cover opacity-[0.13]"
      />
      <div
        className="absolute inset-0"
        style={{
          background:
            'radial-gradient(circle at 50% 45%, rgba(250,246,236,0.78) 0%, rgba(250,246,236,0.94) 72%)',
        }}
      />
      <div className="absolute -right-12 top-24 h-44 w-44 rotate-45 border-[8px] border-[#F0BE00]/12" />
      <div className="absolute -left-16 bottom-32 h-36 w-36 rotate-12 border border-[#181A1F]/10" />
      <div className="absolute left-0 top-1/3 h-[2px] w-20 bg-[#F0BE00]/40" />
      <div className="absolute right-0 bottom-1/3 h-[2px] w-20 bg-[#E04832]/25" />
    </div>
  );

  if (isCompactLandscape) {
    const landscapeHeight = Math.max(380, height - 10);
    const hasBossPanel = isBoss && bossChoices.length > 0;

    return (
      <div
        data-screen="reward"
        className="ark-surface relative flex h-full min-h-0 w-full flex-1 flex-col overflow-hidden select-none"
      >
        {backgroundDecor}
        <CropMarks showSlashes={false} />

        <main className="relative z-20 min-h-0 w-full flex-1 overflow-hidden p-2 sm:p-3">
          <FitStage enabled maxWidth={920} className="min-h-0 flex-1">
            <div
              className="flex w-full flex-col"
              style={{ height: `${landscapeHeight}px` }}
            >
              <div className="flex h-10 w-full shrink-0 flex-nowrap items-center justify-between gap-3 pl-4">
                <div className="min-w-0 shrink-0">
                  <div className="flex items-center gap-2">
                    {isBoss && (
                      <span
                        className="shrink-0 px-1.5 py-[1px] font-mono-ui text-[8px] font-black leading-[13px] tracking-wider text-white"
                        style={{ backgroundColor: getActDef(Math.max(1, nextAct - 1)).accentColor }}
                      >
                        {bossBadgeText}
                      </span>
                    )}
                    <h2 className="truncate text-[20px] font-black leading-tight tracking-[0.05em] text-[#181A1F]">
                      {compactTitle}
                    </h2>
                  </div>
                  <p className="mt-0.5 truncate font-mono-ui text-[9px] font-semibold leading-tight tracking-wider text-[#D8A300]">
                    {compactSubTitle}
                  </p>
                </div>
                <div className="ml-auto flex min-w-0 max-w-[520px] flex-1 flex-nowrap items-center justify-end gap-2">
                  {renderLootItems('h-9')}
                </div>
              </div>

              {hasBossPanel ? (
                <div className="mt-1.5 flex min-h-0 w-full flex-1 flex-nowrap items-stretch gap-2">
                  <div className="flex w-[42%] shrink-0 flex-col justify-center">
                    {!reward.relicClaimed ? (
                      <>
                        <div className="mb-1 flex h-4 shrink-0 items-center font-mono-ui text-[9.5px] font-black leading-4 tracking-[0.1em] text-[#B91C1C]">
                          <span className="truncate">{bossLabelText}</span>
                        </div>
                        <div className="flex min-h-0 flex-1 flex-col gap-1.5">
                          {bossChoices.map((rid) => {
                            const br = tRelic(rid);
                            const bp = RELIC_RARITY_COLOR[br.rarity];
                            const picked = reward.relicClaimed && reward.relicId === rid;
                            return (
                              <button
                                key={rid}
                                type="button"
                                disabled={reward.relicClaimed}
                                onClick={() => onPickBossRelic?.(rid)}
                                className={`ark-chamfer-sm flex min-h-0 flex-1 items-center gap-2 overflow-hidden border-[1.5px] px-2 py-1 text-left transition-all ${
                                  picked
                                    ? 'border-[#181A1F] bg-[#FEF9C3]'
                                    : reward.relicClaimed
                                      ? 'cursor-default border-[#181A1F]/16 bg-[#F5EFE0]/60 opacity-45'
                                      : 'cursor-pointer border-[#E04832]/55 bg-[#FFFDF8] active:bg-[#FEF2F2]'
                                }`}
                              >
                                <span className="pointer-events-none shrink-0">
                                  <RelicBadge relicId={br.id} size={30} showTooltip={false} />
                                </span>
                                <span className="flex min-w-0 flex-1 flex-col justify-center">
                                  <span className="flex min-w-0 items-center justify-between gap-1.5">
                                    <span className="min-w-0 truncate text-[11px] font-black leading-tight text-[#181A1F]">
                                      {br.name}
                                    </span>
                                    <span
                                      className="inline-block shrink-0 border px-1 font-mono-ui text-[7.5px] font-black leading-tight tracking-tight"
                                      style={{ backgroundColor: bp.bg, color: bp.text, borderColor: bp.border }}
                                    >
                                      {picked
                                        ? isEn
                                          ? 'PICKED'
                                          : '已选'
                                        : ui.relicRarities[br.rarity]}
                                    </span>
                                  </span>
                                  <span className="mt-0.5 line-clamp-2 text-[9px] leading-tight text-[#4A4F5A]">
                                    {br.description}
                                  </span>
                                </span>
                              </button>
                            );
                          })}
                        </div>
                      </>
                    ) : (
                      <div className="flex h-7 w-full shrink-0 items-center gap-1.5 overflow-hidden border border-[#E04832]/35 bg-[#FEF2F2]/80 px-2 text-[10px]">
                        <span className="shrink-0 font-black text-[#B91C1C]">
                          {bossLabelText}
                        </span>
                        <span className="text-[#181A1F]/35">·</span>
                        <span className="min-w-0 truncate font-bold text-[#181A1F]">
                          {reward.relicId ? tRelic(reward.relicId).name : ''}
                        </span>
                      </div>
                    )}
                  </div>
                  <div className="flex min-w-0 flex-1 items-center justify-center">
                    {!reward.cardClaimed ? (
                      renderRewardGrid('w-full')
                    ) : (
                      <div className="ark-chamfer-sm flex h-14 w-14 items-center justify-center bg-[#181A1F] text-[#F0BE00]">
                        <Sparkles size={24} />
                      </div>
                    )}
                  </div>
                </div>
              ) : (
                <div className="mt-1.5 flex min-h-0 w-full flex-1 items-center justify-center">
                  {!reward.cardClaimed ? (
                    renderRewardGrid('mx-auto w-full max-w-[660px]')
                  ) : (
                    <div className="ark-chamfer-sm flex h-14 w-14 items-center justify-center bg-[#181A1F] text-[#F0BE00]">
                      <Sparkles size={24} />
                    </div>
                  )}
                </div>
              )}

              <div className="mt-1.5 w-full shrink-0">
                {!reward.cardClaimed ? (
                  <div className="flex h-10 flex-nowrap items-center gap-2">
                    <div className="flex h-10 min-w-0 flex-1">
                      <OrnatePlaqueButton
                        variant="secondary"
                        icon={<ShardIcon size={13} />}
                        onClick={onSkipCards}
                        className="h-10 flex-1 px-0 py-0"
                        contentClassName="flex h-full w-full items-center justify-center gap-1 whitespace-nowrap px-2 text-[11px] font-black tracking-[0.03em]"
                      >
                        {noSkipGold
                          ? locale === 'en'
                            ? 'Skip (+0 Gold)'
                            : '跳过 (+0 金币)'
                          : ui.reward.skipBtn}
                      </OrnatePlaqueButton>
                    </div>
                    <div className="flex h-10 min-w-0 flex-1">
                      <OrnatePlaqueButton
                        variant="secondary"
                        icon={<RefreshCw size={13} />}
                        onClick={onReroll}
                        disabled={rerollsLeft <= 0 || (!freeReroll && gold < 20)}
                        className="h-10 flex-1 px-0 py-0"
                        contentClassName="flex h-full w-full items-center justify-center gap-1 whitespace-nowrap px-2 text-[11px] font-black tracking-[0.03em]"
                      >
                        {freeReroll
                          ? `${ui.reward.rerollFreeBtn}${rerollsLeft > 1 ? ` (${rerollsLeft})` : ''}`
                          : ui.reward.rerollBtn}
                      </OrnatePlaqueButton>
                    </div>
                    <button
                      type="button"
                      onClick={onContinue}
                      className="touch-safe-button ark-chamfer-sm h-10 min-w-0 flex-1 cursor-pointer truncate border border-[#181A1F]/30 bg-[#FFFDF8] px-3 font-mono-ui text-[11px] font-bold text-[#181A1F] transition-colors hover:border-[#181A1F] hover:bg-[#181A1F] hover:text-[#F0BE00]"
                    >
                      {directReturnLabel}
                    </button>
                  </div>
                ) : (
                  <div className="flex h-11 flex-nowrap items-center gap-2">
                    {renderDoneHint(true)}
                    <div data-primary-cta className="flex min-w-0 max-w-[60%] shrink-0 justify-center">
                      <OrnatePlaqueButton
                        variant="primary"
                        onClick={onContinue}
                        className="min-h-[44px] h-11 px-0 py-0"
                        contentClassName="flex h-full w-full items-center justify-center whitespace-normal px-3 text-center text-xs font-black leading-tight"
                      >
                        {continueLabel}
                      </OrnatePlaqueButton>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </FitStage>
        </main>
      </div>
    );
  }

  return (
    <div
      data-screen="reward"
      className="ark-surface relative flex h-full min-h-0 w-full flex-1 flex-col overflow-hidden select-none"
    >
      {backgroundDecor}
      <CropMarks showSlashes={false} />

      <main className="relative z-20 min-h-0 w-full flex-1 overflow-hidden p-2 sm:p-3">
        <FitStage enabled maxWidth={520} className="min-h-0 flex-1">
          <div className="flex w-full flex-col gap-2.5">
            <header className="shrink-0 text-center">
              {isBoss && (
                <div
                  className="mx-auto mb-1 inline-block px-2 py-[1px] font-mono-ui text-[9px] font-black leading-[14px] tracking-[0.16em] text-[#FFFFFF]"
                  style={{ backgroundColor: getActDef(Math.max(1, nextAct - 1)).accentColor }}
                >
                  {bossBadgeText}
                </div>
              )}
              <h2 className="text-[22px] font-black leading-tight tracking-[0.06em] text-[#181A1F]">
                {compactTitle}
              </h2>
              <p className="mt-0.5 truncate font-mono-ui text-[9px] font-semibold leading-tight tracking-wider text-[#D8A300]">
                {compactSubTitle}
              </p>
            </header>

            <div data-reward-loot-row className="flex h-10 w-full shrink-0 flex-nowrap items-center justify-center gap-2">
              {renderLootItems('h-10')}
            </div>

            {isBoss && bossChoices.length > 0 && (
              <div className="w-full shrink-0">
                {!reward.relicClaimed ? (
                  <>
                    <div className="mb-1.5 flex h-4 items-center justify-center gap-2 font-mono-ui text-[10px] font-black leading-4 tracking-[0.1em] text-[#B91C1C]">
                      <span>{bossLabelText}</span>
                    </div>
                    <div className="grid grid-cols-3 items-stretch gap-1.5">
                      {bossChoices.map((rid) => {
                        const br = tRelic(rid);
                        const bp = RELIC_RARITY_COLOR[br.rarity];
                        const picked = reward.relicClaimed && reward.relicId === rid;
                        return (
                          <button
                            key={rid}
                            type="button"
                            data-boss-relic-option={rid}
                            disabled={reward.relicClaimed}
                            onClick={() => onPickBossRelic?.(rid)}
                            className={`ark-chamfer-sm flex min-h-[122px] min-w-0 flex-col items-start border-[1.5px] p-1.5 text-left transition-all ${
                              picked
                                ? 'border-[#181A1F] bg-[#FEF9C3] shadow-sm'
                                : reward.relicClaimed
                                  ? 'cursor-default border-[#181A1F]/16 bg-[#F5EFE0]/60 opacity-45'
                                  : 'cursor-pointer border-[#E04832]/55 bg-[#FFFDF8] hover:border-[#E04832] hover:bg-[#FEF2F2]'
                            }`}
                          >
                            <div className="flex w-full shrink-0 items-center justify-between gap-1.5">
                              <span className="pointer-events-none shrink-0">
                                <RelicBadge relicId={br.id} size={24} showTooltip={false} />
                              </span>
                              <span
                                className="inline-block shrink-0 border px-1 font-mono-ui text-[7px] font-black leading-tight tracking-tight"
                                style={{ backgroundColor: bp.bg, color: bp.text, borderColor: bp.border }}
                              >
                                {picked
                                  ? isEn
                                    ? 'PICKED'
                                    : '已选'
                                  : ui.relicRarities[br.rarity]}
                              </span>
                            </div>
                            <div className="mt-1 w-full text-[11px] font-black leading-[1.15] text-balance break-words text-[#181A1F]">
                              {br.name}
                            </div>
                            <p className="m-0 mt-1 w-full text-[10px] leading-[1.3] text-[#4A4F5A]">
                              {br.description}
                            </p>
                          </button>
                        );
                      })}
                    </div>
                  </>
                ) : (
                  <div className="flex h-7 w-full items-center justify-center gap-1.5 overflow-hidden border border-[#E04832]/35 bg-[#FEF2F2]/80 px-2 text-[10.5px]">
                    <span className="shrink-0 font-black text-[#B91C1C]">{bossLabelText}</span>
                    <span className="text-[#181A1F]/35">·</span>
                    <span className="min-w-0 truncate font-bold text-[#181A1F]">
                      {reward.relicId ? tRelic(reward.relicId).name : ''}
                    </span>
                  </div>
                )}
              </div>
            )}

            {!reward.cardClaimed ? (
              <div className="w-full shrink-0">{renderRewardGrid('w-full')}</div>
            ) : (
              <div className="flex w-full shrink-0 items-center justify-center py-2">
                <div className="ark-chamfer-sm flex h-16 w-16 items-center justify-center bg-[#181A1F] text-[#F0BE00]">
                  <Sparkles size={26} />
                </div>
              </div>
            )}

            <div data-reward-actions className="w-full shrink-0">
              {!reward.cardClaimed ? (
                <div className="w-full">
                  {renderSkipRerollRow()}
                  <button
                    type="button"
                    onClick={onContinue}
                    className="touch-safe-button ark-chamfer-sm mt-2 flex h-9 w-full max-w-full cursor-pointer items-center justify-center truncate border border-[#181A1F]/30 bg-[#FFFDF8] px-3 text-center font-mono-ui text-[11px] font-bold tracking-[0.06em] text-[#181A1F] transition-colors hover:border-[#181A1F] hover:bg-[#181A1F] hover:text-[#F0BE00]"
                  >
                    {directReturnLabel}
                  </button>
                </div>
              ) : (
                <div className="flex w-full flex-col items-center">
                  {renderDoneHint()}
                  <div data-primary-cta className="mt-2 flex w-full justify-center">
                    <OrnatePlaqueButton
                      variant="primary"
                      onClick={onContinue}
                      className="min-h-[44px] w-full px-0 py-0"
                      contentClassName="flex h-full w-full items-center justify-center whitespace-normal px-3 py-2 text-center text-xs font-black leading-tight tracking-[0.06em]"
                    >
                      {continueLabel}
                    </OrnatePlaqueButton>
                  </div>
                </div>
              )}
            </div>
          </div>
        </FitStage>
      </main>
    </div>
  );
}
