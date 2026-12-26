import { ArrowRight, PackageOpen, Sparkles } from 'lucide-react';
import type { RunState } from '../engine/types';
import { useI18n } from '../i18n';
import { ArkFrame } from './ArkShapes';
import { CardView } from './CardView';
import { ShardIcon } from './EditorialDecor';
import { RelicBadge } from './GameArtUI';
import { RunTopBar } from './RunTopBar';

/**
 * Redesigned Sunlit Arknights Tactical Supply Cache Screen matching v4_03_treasure_screen.png:
 * - Unified frosted warm-cream top HUD bar.
 * - Elevated sunlit hexagonal airdrop dais with bespoke Supply Crate artwork + teal/gold telemetry rings.
 * - Crisp chamfered "补给获得 // SUPPLY REWARD" showcase plaque + bold obsidian-yellow action controls.
 */
export function TreasureScreen({
  run,
  onOpenChest,
  onLeave,
}: {
  run: RunState;
  onOpenChest: () => void;
  onLeave: () => void;
}) {
  const { ui, tRelic } = useI18n();
  if (!run.treasure) return null;
  const { opened, relicId, gold, bonusCardDefId } = run.treasure;
  const relic = relicId ? tRelic(relicId) : null;

  return (
    <div className="ark-surface relative flex min-h-screen w-full flex-col overflow-hidden select-none">
      {/* Sunlit architectural airdrop bay backdrop */}
      <img
        src="/assets/bg/arena_sky_atrium.webp"
        alt=""
        draggable={false}
        className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-55"
      />
      <div
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'radial-gradient(circle at 50% 42%, rgba(250,246,236,0.55) 0%, rgba(245,239,224,0.88) 76%)',
        }}
      />

      <RunTopBar run={run} title={ui.treasure.topTitle} enTitle="SUPPLY CACHE" accentColor="#0D9488" />

      <main className="relative z-20 mx-auto flex w-full max-w-[1180px] flex-1 flex-col items-center justify-center px-5 py-6">
        {/* Top-left editorial stencil mark */}
        <div className="pointer-events-none absolute left-6 top-6 hidden lg:block">
          <div className="flex items-center gap-1.5">
            <span className="h-[5px] w-11 bg-[#F0BE00]" style={{ transform: 'skewX(-24deg)' }} />
            <span className="h-[5px] w-4 bg-[#0D9488]" style={{ transform: 'skewX(-24deg)' }} />
          </div>
          <div className="mt-2 text-[28px] font-black tracking-[0.06em] text-[#181A1F]">
            {ui.treasure.topTitle} //
          </div>
          <div className="font-mono-ui text-[11px] font-bold tracking-[0.22em] text-[#5B606B]">
            AIRDROP SUPPLY CACHE
          </div>
          <div className="mt-2 font-mono-ui text-[9.5px] font-semibold leading-relaxed text-[#5B606B]/80">
            // ENCRYPTED PLUGIN MODULE
            <br />
            // ROUND {String(run.floor).padStart(2, '0')} CHECKPOINT
          </div>
        </div>

        {/* Center Stage: Sculptural Supply Crate on Elevated Hexagonal Dais */}
        <div className="ark-enter-up relative flex flex-col items-center">
          <div className="relative flex h-[230px] w-[340px] items-center justify-center md:h-[260px] md:w-[420px]">
            {/* Hexagonal tactical dais + teal/gold telemetry rings */}
            <svg
              viewBox="0 0 420 150"
              className="pointer-events-none absolute -bottom-3 w-full"
              fill="none"
            >
              <polygon
                points="90,26 330,26 400,82 330,136 90,136 20,82"
                fill="#FAF6EC"
                fillOpacity="0.92"
                stroke="#181A1F"
                strokeWidth="2.4"
              />
              <polygon
                points="108,38 312,38 368,82 312,124 108,124 52,82"
                fill="#EDE7D9"
                stroke="#0D9488"
                strokeWidth="2"
                strokeDasharray="16 8"
              />
              <ellipse
                cx="210"
                cy="80"
                rx="116"
                ry="30"
                stroke="#F0BE00"
                strokeWidth="4.5"
                strokeDasharray="44 18 28 16"
              />
            </svg>

            {/* Luminous aura when unlocked */}
            {opened && (
              <div
                className="pointer-events-none absolute inset-x-14 top-4 h-36 rounded-full blur-2xl"
                style={{
                  background:
                    'radial-gradient(circle, rgba(240,190,0,0.48) 0%, rgba(13,148,136,0.28) 55%, transparent 75%)',
                }}
              />
            )}

            {/* Bespoke Supply Crate artwork (clickable to open!) */}
            <button
              onClick={() => !opened && onOpenChest()}
              disabled={opened}
              className={`group relative z-10 flex items-center justify-center ${
                opened ? 'cursor-default' : 'cursor-pointer transition-transform duration-200 hover:scale-106'
              }`}
            >
              <img
                src="/assets/decor/supply_crate.png"
                alt={ui.treasure.topTitle}
                draggable={false}
                className={`h-[190px] w-auto object-contain drop-shadow-[0_18px_28px_rgba(24,26,31,0.24)] md:h-[225px] ${
                  opened ? 'brightness-110' : 'animate-float'
                }`}
              />
            </button>
          </div>
        </div>

        {/* Reward Showcase Plaque */}
        <div className="ark-enter-up ark-delay-2 mt-6 w-full max-w-[700px]">
          <div className="mb-2 flex items-center justify-center gap-2">
            <span className="h-[4px] w-8 bg-[#F0BE00]" style={{ transform: 'skewX(-22deg)' }} />
            <span className="text-sm font-black tracking-[0.08em] text-[#181A1F]">
              {opened ? ui.treasure.unlockedLabel : ui.treasure.sealedLabel}
            </span>
            <span className="font-mono-ui text-[10px] font-bold tracking-[0.18em] text-[#0D9488]">
              // SUPPLY REWARD
            </span>
          </div>

          <ArkFrame
            chamfer={{ tl: 14, tr: 14, br: 14, bl: 14 }}
            fill="rgba(255,253,248,0.96)"
            stroke="#181A1F"
            strokeWidth={1.8}
            shadow="drop-shadow(0 16px 32px rgba(24,26,31,0.16))"
            className="w-full"
          >
            {!opened ? (
              <div className="flex flex-col items-center justify-between gap-4 px-6 py-5 sm:flex-row">
                <div className="flex items-center gap-3.5 text-left">
                  <div className="flex h-12 w-12 shrink-0 items-center justify-center border-[1.6px] border-[#181A1F] bg-[#0D9488] text-[#FFFDF8]">
                    <Sparkles size={22} />
                  </div>
                  <div>
                    <div className="text-base font-black text-[#181A1F]">
                      {ui.treasure.sealedHeadline}
                    </div>
                    <p className="mt-0.5 text-xs text-[#4A4F5A]">{ui.treasure.sealedDesc}</p>
                  </div>
                </div>
                <div className="inline-flex shrink-0 items-center gap-1.5 border border-[#181A1F]/24 bg-[#FAF6EC] px-3.5 py-2 font-display text-base font-bold text-[#181A1F]">
                  <ShardIcon size={17} />
                  <span>{ui.treasure.goldBonus(gold)}</span>
                </div>
              </div>
            ) : (
              <div className="flex w-full flex-col gap-4 px-6 py-5">
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#181A1F]/14 pb-3">
                  <span className="inline-flex items-center gap-2 bg-[#E8FBF5] border border-[#0D9488] px-3 py-1 text-xs font-black text-[#0F766E]">
                    <PackageOpen size={14} />
                    <span>{ui.treasure.openedBanner}</span>
                  </span>
                  <span className="inline-flex items-center gap-1.5 border border-[#D97706] bg-[#FEF9C3] px-3.5 py-1 font-display text-base font-bold text-[#92400E]">
                    <ShardIcon size={16} />
                    <span>{ui.treasure.goldBonus(gold)}</span>
                  </span>
                </div>

                {relic && (
                  <div className="flex items-center gap-4 text-left">
                    <RelicBadge relicId={relic.id} size={64} showTooltip={false} />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <span className="text-lg font-black tracking-[0.04em] text-[#181A1F]">
                          {relic.name}
                        </span>
                        <span className="bg-[#0D9488] px-2 py-0.5 font-mono-ui text-[9.5px] font-bold text-[#FFFFFF]">
                          {ui.treasure.freePluginBadge}
                        </span>
                      </div>
                      <p className="mt-1 text-xs leading-relaxed text-[#4A4F5A]">
                        {relic.description}
                      </p>
                    </div>
                  </div>
                )}

                {bonusCardDefId && (
                  <div className="flex flex-col items-center gap-2 border-t border-[#181A1F]/12 pt-3">
                    <span className="font-mono-ui text-[11px] font-bold text-[#5B606B]">
                      {ui.treasure.allPluginsOwnedNote}
                    </span>
                    <CardView defId={bonusCardDefId} scale={0.68} playable={false} />
                  </div>
                )}
              </div>
            )}
          </ArkFrame>
        </div>

        {/* Bottom Action Row */}
        <div className="mt-6 flex flex-wrap items-center justify-center gap-4">
          {!opened ? (
            <button
              onClick={onOpenChest}
              className="cursor-pointer transition-transform duration-150 hover:-translate-y-0.5"
            >
              <ArkFrame
                chamfer={{ tl: 12, tr: 6, br: 12, bl: 6 }}
                fill="#181A1F"
                stroke="#181A1F"
                strokeWidth={1.8}
                cornerAccent="yellow-tl-stripes"
                shadow="drop-shadow(0 12px 24px rgba(24,26,31,0.25))"
                className="h-[54px] min-w-[260px]"
              >
                <div className="flex items-center justify-between gap-4 pl-6 pr-3">
                  <div className="text-left">
                    <div className="text-[17px] font-black leading-tight tracking-[0.08em] text-[#F0BE00]">
                      {ui.treasure.openBtnTitle}
                    </div>
                    <div className="font-mono-ui text-[9px] font-bold tracking-[0.18em] text-[#FFFDF8]/75">
                      {ui.treasure.openBtnSub}
                    </div>
                  </div>
                  <span className="flex h-9 w-9 items-center justify-center bg-[#F0BE00] font-black text-[#181A1F]">
                    <ArrowRight size={18} strokeWidth={2.6} />
                  </span>
                </div>
              </ArkFrame>
            </button>
          ) : (
            <button
              onClick={onLeave}
              className="cursor-pointer transition-transform duration-150 hover:-translate-y-0.5"
            >
              <ArkFrame
                chamfer={{ tl: 12, tr: 6, br: 12, bl: 6 }}
                fill="#181A1F"
                stroke="#181A1F"
                strokeWidth={1.8}
                cornerAccent="yellow-tl-stripes"
                shadow="drop-shadow(0 12px 24px rgba(24,26,31,0.25))"
                className="h-[54px] min-w-[260px]"
              >
                <div className="flex items-center justify-between gap-4 pl-6 pr-3">
                  <div className="text-left">
                    <div className="text-[17px] font-black leading-tight tracking-[0.08em] text-[#F0BE00]">
                      {ui.common.returnToRoute}
                    </div>
                    <div className="font-mono-ui text-[9px] font-bold tracking-[0.18em] text-[#FFFDF8]/75">
                      {ui.treasure.returnBtnSub}
                    </div>
                  </div>
                  <span className="flex h-9 w-9 items-center justify-center bg-[#F0BE00] font-black text-[#181A1F]">
                    <ArrowRight size={18} strokeWidth={2.6} />
                  </span>
                </div>
              </ArkFrame>
            </button>
          )}
        </div>
      </main>
    </div>
  );
}
