import { useState } from 'react';
import { ArrowRight, CheckCircle2, Heart, Sparkles } from 'lucide-react';
import { getCardDef } from '../engine/data/cards';
import type { RunState } from '../engine/types';
import { useI18n } from '../i18n';
import { ArkFrame } from './ArkShapes';
import { DeckModal } from './DeckModal';
import { OrnateHpBar, OrnatePlaqueButton } from './GameArtUI';
import { RunTopBar } from './RunTopBar';

/**
 * Redesigned Sunlit Arknights Fine-Tuning Camp Screen matching v4_04_camp_screen.png:
 * - Left column: DeepSeek 娘 standing on sunlit calibration reticle with holographic telemetry stats + HP bar.
 * - Right column: Editorial title + TWO oversized architectural numbered action plaques (01 休整校准 / 02 精炼提示词).
 */
export function CampScreen({
  run,
  onRest,
  onUpgrade,
  onLeave,
}: {
  run: RunState;
  onRest: () => void;
  onUpgrade: (cardUid: string) => void;
  onLeave: () => void;
}) {
  const { ui, tCharacter } = useI18n();
  const [pickingUpgrade, setPickingUpgrade] = useState(false);
  const char = tCharacter(run.characterId);
  const restLocked = run.relics.includes('quant_core');
  const healAmt =
    Math.max(15, Math.round(run.maxHp * 0.3)) +
    (run.relics.includes('salvaged_heatsink') ? 8 : 0);
  const upgradableCount = run.deck.filter((c) => !c.upgraded && getCardDef(c.defId).upgrade).length;
  const hasUpgradable = upgradableCount > 0;
  const hpPct = Math.round((run.hp / Math.max(1, run.maxHp)) * 100);

  return (
    <div className="ark-surface relative flex min-h-screen w-full flex-col overflow-hidden select-none">
      {/* Sunlit fine-tuning bay corridor backdrop */}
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

      <main className="relative z-20 mx-auto flex w-full max-w-[1260px] flex-1 items-center px-5 py-6 md:px-8">
        <div className="grid w-full grid-cols-1 items-center gap-8 lg:grid-cols-12">
          {/* LEFT 5 COLS: Operator Sprite + Holographic Calibration Telemetry + HP Bar */}
          <div className="ark-enter-left relative flex flex-col items-center lg:col-span-5">
            {/* Floating telemetry diagnostic chips */}
            <div className="mb-3 flex flex-wrap justify-center gap-2">
              <div className="flex items-center gap-2 border border-[#181A1F]/28 bg-[#FFFDF8]/92 px-3 py-1 text-[11px] font-bold text-[#181A1F] shadow-xs">
                <span className="h-2 w-2 bg-[#F0BE00]" />
                <span>{ui.camp.stabilityChip}</span>
                <span className="font-display text-[13px] font-bold text-[#D97706]">{hpPct}%</span>
              </div>
              <div className="flex items-center gap-2 border border-[#181A1F]/28 bg-[#FFFDF8]/92 px-3 py-1 text-[11px] font-bold text-[#181A1F] shadow-xs">
                <span className="h-2 w-2 bg-[#2563EB]" />
                <span>{ui.camp.upgradableChip}</span>
                <span className="font-display text-[13px] font-bold text-[#2563EB]">
                  {upgradableCount}
                </span>
              </div>
            </div>

            <div className="relative flex h-[340px] w-full items-end justify-center lg:h-[440px]">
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

          {/* RIGHT 7 COLS: Editorial Title + Two Oversized Numbered Action Plaques (01 / 02) */}
          <div className="ark-enter-right ark-delay-1 flex flex-col gap-5 lg:col-span-7">
            <div>
              <div className="flex items-center gap-3">
                <span className="h-7 w-2 bg-[#F0BE00]" style={{ transform: 'skewX(-20deg)' }} />
                <span className="h-7 w-1.5 bg-[#F0BE00]/65" style={{ transform: 'skewX(-20deg)' }} />
                <h1 className="text-[32px] font-black tracking-[0.06em] text-[#181A1F] md:text-[38px]">
                  {ui.camp.topTitle}
                </h1>
                <span className="hidden font-mono-ui text-sm font-bold tracking-[0.16em] text-[#5B606B] sm:inline">
                  // FINE-TUNING BAY
                </span>
              </div>
              <div className="mt-2.5 flex items-center gap-2">
                <span className="h-[5px] flex-1 bg-[#F0BE00]" />
                <span className="h-[5px] w-3 bg-[#181A1F]" style={{ transform: 'skewX(-24deg)' }} />
                <span className="h-[5px] w-3 bg-[#181A1F]" style={{ transform: 'skewX(-24deg)' }} />
                <span className="h-[5px] w-3 bg-[#E04832]" style={{ transform: 'skewX(-24deg)' }} />
              </div>
              <p className="mt-3 text-sm leading-relaxed text-[#4A4F5A]">{ui.camp.intro}</p>
            </div>

            {!run.campDone ? (
              <div className="flex flex-col gap-4">
                {/* 01 | RESTORE */}
                <button
                  onClick={() => !restLocked && onRest()}
                  disabled={restLocked}
                  className="group w-full cursor-pointer text-left transition-transform duration-150 hover:translate-x-1.5 disabled:cursor-not-allowed disabled:opacity-45 disabled:hover:translate-x-0"
                >
                  <ArkFrame
                    chamfer={{ tl: 16, tr: 16, br: 16, bl: 16 }}
                    fill="rgba(255,253,248,0.96)"
                    stroke="#181A1F"
                    strokeWidth={1.8}
                    shadow="drop-shadow(0 12px 24px rgba(24,26,31,0.12))"
                    className="w-full"
                  >
                    <div className="relative flex w-full items-center justify-between gap-4 overflow-hidden px-6 py-5">
                      <span className="pointer-events-none absolute inset-x-0 bottom-0 h-[4px] bg-gradient-to-r from-transparent via-[#E04832]/35 to-[#E04832]" />
                      <div className="flex items-start gap-5">
                        <div className="border-r-[1.5px] border-[#181A1F]/18 pr-5 font-display text-[36px] font-black leading-none text-[#181A1F]">
                          01
                        </div>
                        <div>
                          <div className="flex flex-wrap items-baseline gap-2">
                            <span className="text-[22px] font-black tracking-[0.04em] text-[#181A1F] group-hover:text-[#E04832]">
                              {ui.camp.restTitle}
                            </span>
                            <span className="font-mono-ui text-[12px] font-bold tracking-[0.14em] text-[#E04832]">
                              // RESTORE
                            </span>
                          </div>
                          <p className="mt-1 text-xs leading-relaxed text-[#4A4F5A]">
                            {ui.camp.restDesc}
                            {run.relics.includes('sft_catalyst') && hasUpgradable
                              ? ' （自动微调脚本：额外随机精炼 1 张牌！）'
                              : ''}
                          </p>
                          <div className="mt-3">
                            <span
                              className="inline-flex items-center px-4 py-1 font-display text-[15px] font-bold text-[#FFFDF8]"
                              style={{
                                backgroundColor: restLocked ? '#475569' : '#E04832',
                                clipPath: 'polygon(8px 0, 100% 0, calc(100% - 8px) 100%, 0 100%)',
                              }}
                            >
                              {restLocked
                                ? ui.camp.restLockedByQuant
                                : ui.camp.restBadge(healAmt, run.hp, run.maxHp)}
                            </span>
                          </div>
                        </div>
                      </div>

                      <div className="hidden h-20 w-20 shrink-0 items-center justify-center rounded-full border-2 border-[#E04832]/30 bg-[#FFF1F0] text-[#E04832] transition-transform group-hover:scale-110 sm:flex">
                        <Heart size={38} className="fill-[#E04832]" />
                      </div>
                    </div>
                  </ArkFrame>
                </button>

                {/* 02 | SFT UPGRADE */}
                <button
                  onClick={() => hasUpgradable && setPickingUpgrade(true)}
                  disabled={!hasUpgradable}
                  className="group w-full cursor-pointer text-left transition-transform duration-150 hover:translate-x-1.5 disabled:cursor-not-allowed disabled:opacity-45 disabled:hover:translate-x-0"
                >
                  <ArkFrame
                    chamfer={{ tl: 16, tr: 16, br: 16, bl: 16 }}
                    fill="rgba(255,253,248,0.96)"
                    stroke="#181A1F"
                    strokeWidth={1.8}
                    shadow="drop-shadow(0 12px 24px rgba(24,26,31,0.12))"
                    className="w-full"
                  >
                    <div className="relative flex w-full items-center justify-between gap-4 overflow-hidden px-6 py-5">
                      <span className="pointer-events-none absolute inset-x-0 bottom-0 h-[4px] bg-gradient-to-r from-transparent via-[#F0BE00]/55 to-[#F0BE00]" />
                      <div className="flex items-start gap-5">
                        <div className="border-r-[1.5px] border-[#181A1F]/18 pr-5 font-display text-[36px] font-black leading-none text-[#181A1F]">
                          02
                        </div>
                        <div>
                          <div className="flex flex-wrap items-baseline gap-2">
                            <span className="text-[22px] font-black tracking-[0.04em] text-[#181A1F] group-hover:text-[#B45309]">
                              {ui.camp.upgradeTitle}
                            </span>
                            <span className="font-mono-ui text-[12px] font-bold tracking-[0.14em] text-[#B45309]">
                              // SFT UPGRADE
                            </span>
                          </div>
                          <p className="mt-1 text-xs leading-relaxed text-[#4A4F5A]">
                            {ui.camp.upgradeDesc}
                          </p>
                          <div className="mt-3">
                            <span
                              className="inline-flex items-center px-4 py-1 text-[13.5px] font-black text-[#181A1F]"
                              style={{
                                backgroundColor: '#F0BE00',
                                clipPath: 'polygon(8px 0, 100% 0, calc(100% - 8px) 100%, 0 100%)',
                              }}
                            >
                              {hasUpgradable
                                ? ui.camp.upgradeBadgeAvailable(upgradableCount)
                                : ui.camp.upgradeBadgeNone}
                            </span>
                          </div>
                        </div>
                      </div>

                      <div className="hidden h-20 w-20 shrink-0 items-center justify-center rounded-full border-2 border-[#F0BE00]/55 bg-[#FEFCE8] text-[#D97706] transition-transform group-hover:scale-110 sm:flex">
                        <Sparkles size={38} className="fill-[#F0BE00] text-[#D97706]" />
                      </div>
                    </div>
                  </ArkFrame>
                </button>
              </div>
            ) : (
              <ArkFrame
                chamfer={{ tl: 14, tr: 14, br: 14, bl: 14 }}
                fill="#FFFDF8"
                stroke="#181A1F"
                strokeWidth={1.8}
                className="w-full"
              >
                <div className="flex flex-col items-center justify-between gap-4 px-6 py-6 sm:flex-row">
                  <div className="flex items-center gap-3">
                    <CheckCircle2 size={24} className="text-[#0D9488]" />
                    <div>
                      <div className="text-base font-black text-[#181A1F]">
                        {ui.camp.doneHeadline}
                      </div>
                      <div className="text-xs text-[#4A4F5A]">{ui.camp.doneSub}</div>
                    </div>
                  </div>
                  <OrnatePlaqueButton
                    variant="primary"
                    onClick={onLeave}
                    className="h-[46px] shrink-0 px-8"
                    icon={<ArrowRight size={16} />}
                  >
                    {ui.common.returnToRoute}
                  </OrnatePlaqueButton>
                </div>
              </ArkFrame>
            )}
          </div>
        </div>
      </main>

      {pickingUpgrade && (
        <DeckModal
          title={ui.camp.upgradeModalTitle}
          cards={run.deck}
          filterFn={(c) => !c.upgraded && Boolean(getCardDef(c.defId).upgrade)}
          onSelectCard={(uid) => {
            onUpgrade(uid);
            setPickingUpgrade(false);
          }}
          onClose={() => setPickingUpgrade(false)}
        />
      )}
    </div>
  );
}
