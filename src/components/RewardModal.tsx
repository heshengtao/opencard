import { RefreshCw, Sparkles } from 'lucide-react';
import type { RewardState } from '../engine/types';
import { useI18n } from '../i18n';
import { CardView } from './CardView';
import { CropMarks, ShardIcon } from './EditorialDecor';
import { OrnateModalShell, OrnatePlaqueButton, RelicBadge } from './GameArtUI';

export function RewardModal({
  reward,
  gold,
  onPickCard,
  onSkipCards,
  onReroll,
  onClaimRelic,
  onContinue,
}: {
  reward: RewardState;
  gold: number;
  onPickCard: (defId: string) => void;
  onSkipCards: () => void;
  onReroll: () => void;
  onClaimRelic: () => void;
  onContinue: () => void;
}) {
  const { ui, tRelic } = useI18n();
  const relic = reward.relicId ? tRelic(reward.relicId) : null;

  return (
    <div className="ark-surface relative flex min-h-screen w-full items-center justify-center p-6">
      <CropMarks />

      <div className="animate-fade-in-up relative z-20 w-full max-w-4xl">
        <OrnateModalShell className="items-center p-8 md:p-12">
          <div className="flex w-full items-center justify-center gap-4 pt-1">
            <span className="h-[2px] flex-1 bg-[#181A1F]/16" />
            <h2 className="text-[28px] font-black tracking-[0.08em] text-[#181A1F] md:text-[34px]">
              {ui.reward.title}
            </h2>
            <span className="h-[2px] flex-1 bg-[#181A1F]/16" />
          </div>
          <p className="mt-1 text-center font-mono-ui text-[10px] font-semibold tracking-[0.26em] text-[#D8A300]">
            CHOOSE ONE PROMPT // REWARD
          </p>

          {/* Gold & Relic row */}
          <div className="mt-5 flex flex-wrap items-center justify-center gap-4">
            <div className="ark-chamfer-sm flex items-center gap-2 border border-[#181A1F]/22 bg-[#F5EFE0] px-4 py-2 text-sm font-bold text-[#181A1F]">
              <ShardIcon size={18} />
              <span>{ui.reward.goldLoot(reward.gold)}</span>
              {reward.goldClaimed && (
                <span className="text-xs font-medium text-[#5B606B]">{ui.reward.claimedTag}</span>
              )}
            </div>
            {relic && (
              <button
                onClick={onClaimRelic}
                disabled={reward.relicClaimed}
                className="ark-chamfer-sm flex cursor-pointer items-center gap-2.5 border-[1.5px] border-[#181A1F]/35 bg-[#FFFDF8] px-4 py-1.5 text-sm font-bold text-[#181A1F] transition-all hover:border-[#F0BE00] hover:bg-[#FEF9C3] disabled:cursor-default disabled:opacity-65"
              >
                <RelicBadge relicId={relic.id} size={38} />
                <span>
                  {relic.name}
                  {reward.relicClaimed ? ui.reward.claimedTag : ui.reward.clickToClaim}
                </span>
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
                      defId={defId}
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
                  {ui.reward.skipBtn}
                </OrnatePlaqueButton>
                <OrnatePlaqueButton
                  variant="secondary"
                  icon={<RefreshCw size={14} />}
                  onClick={onReroll}
                  disabled={reward.rerollUsed || gold < 20}
                  className="px-7 py-2.5"
                >
                  {ui.reward.rerollBtn}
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
                {ui.common.returnToRoute} →
              </OrnatePlaqueButton>
            </div>
          )}

          {!reward.cardClaimed && (
            <button
              onClick={onContinue}
              className="mt-5 cursor-pointer font-mono-ui text-[11px] font-semibold tracking-[0.16em] text-[#5B606B] hover:text-[#181A1F]"
            >
              {ui.reward.returnDirect}
            </button>
          )}
        </OrnateModalShell>
      </div>
    </div>
  );
}
