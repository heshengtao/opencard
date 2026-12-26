import { RefreshCw, Sparkles } from 'lucide-react';
import { getActDef, TOTAL_ACTS } from '../engine/data/acts';
import { RELIC_RARITY_COLOR } from '../engine/data/relics';
import type { RewardState } from '../engine/types';
import { useI18n } from '../i18n';
import { CardView } from './CardView';
import { CropMarks, ShardIcon } from './EditorialDecor';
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
  const isEn = locale === 'en';
  const relic = reward.relicId ? tRelic(reward.relicId) : null;
  const relicPal = relic ? RELIC_RARITY_COLOR[relic.rarity] : null;
  const rerollsLeft = reward.rerollsRemaining ?? (reward.rerollUsed ? 0 : 1);
  const isBoss = Boolean(reward.isBossReward);
  const bossChoices = reward.bossRelicChoices ?? [];
  const nextAct = reward.nextActNumber ?? 2;
  const nextActDef = getActDef(nextAct);
  const healPreview = reward.nextActHealPreview ?? 0;

  return (
    <div className="ark-surface relative flex min-h-screen w-full items-center justify-center p-6">
      <CropMarks />

      <div className="animate-fade-in-up relative z-20 w-full max-w-5xl">
        <OrnateModalShell className="items-center p-8 md:p-10">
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
                  className="px-7 py-2.5"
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
                  className="px-7 py-2.5"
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
              <OrnatePlaqueButton variant="primary" onClick={onContinue} className="px-10 py-3">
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
              onClick={onContinue}
              className="mt-5 cursor-pointer font-mono-ui text-[11px] font-semibold tracking-[0.16em] text-[#5B606B] hover:text-[#181A1F]"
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
  );
}
