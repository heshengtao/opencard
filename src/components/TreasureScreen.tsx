import { useEffect } from 'react';
import { ArrowRight, PackageOpen, Sparkles } from 'lucide-react';
import type { RunState } from '../engine/types';
import { useI18n } from '../i18n';
import { useViewportSize } from '../ui/useViewportSize';
import { ArkFrame } from './ArkShapes';
import { CardView } from './CardView';
import { ShardIcon } from './EditorialDecor';
import { FitStage } from './FitStage';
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
  const { width, height, isCompact, isCompactLandscape } = useViewportSize();
  useEffect(() => {
    const img = new Image();
    img.src = '/assets/decor/supply_crate_open.webp';
  }, []);
  if (!run.treasure) return null;
  const { opened, relicId, gold, bonusCardDefId } = run.treasure;
  const relic = relicId ? tRelic(relicId) : null;

  if (isCompact) {
    const crateCap = isCompactLandscape ? 110 : width >= 640 ? 200 : 170;
    const cratePx = isCompactLandscape
      ? Math.max(84, Math.min(crateCap, Math.round(height * 0.22)))
      : Math.max(96, Math.min(crateCap, Math.round(height * 0.21)));

    return (
      <div
        data-screen="treasure"
        className="ark-surface relative flex h-full min-h-0 w-full flex-1 flex-col overflow-hidden select-none"
      >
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

        <main className="relative z-20 min-h-0 w-full flex-1 flex flex-col overflow-hidden px-3 pb-2 pt-2">
          <FitStage enabled maxWidth={820} className="h-full min-h-0">
            <div className="w-full flex flex-col">
              <div
                data-treasure-stage
                className="relative flex min-w-0 w-full shrink-0 items-center justify-center"
              >
                <div
                  className="relative flex w-[min(86vw,340px)] max-h-full items-end justify-center pb-6"
                  style={{ height: `${cratePx + 56}px` }}
                >
                  {opened && (
                    <div
                      className="pointer-events-none absolute inset-x-8 top-2 h-28 rounded-full blur-2xl"
                      style={{
                        background:
                          'radial-gradient(circle, rgba(240,190,0,0.48) 0%, rgba(13,148,136,0.28) 55%, transparent 75%)',
                      }}
                    />
                  )}
                  <svg
                    viewBox="0 0 420 150"
                    className="pointer-events-none absolute bottom-0 left-0 h-auto max-h-full w-full"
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
                  <button
                    type="button"
                    onClick={() => !opened && onOpenChest()}
                    disabled={opened}
                    aria-label={ui.treasure.topTitle}
                    className={`touch-safe-button group relative z-10 flex items-center justify-center ${
                      opened ? 'cursor-default' : 'cursor-pointer'
                    }`}
                  >
                    <img
                      src={opened ? '/assets/decor/supply_crate_open.webp' : '/assets/decor/supply_crate.webp'}
                      alt={ui.treasure.topTitle}
                      data-treasure-crate-state={opened ? 'open' : 'closed'}
                      draggable={false}
                      style={{ height: `${cratePx}px` }}
                      className={`max-h-[170px] w-auto max-w-[78vw] object-contain drop-shadow-[0_18px_28px_rgba(24,26,31,0.24)] transition-all duration-300 sm:max-h-[200px] ${
                        opened ? 'scale-105 brightness-105' : 'animate-float'
                      }`}
                    />
                  </button>
                </div>
              </div>

              <div
                data-treasure-panel
                className={`${
                  isCompactLandscape ? 'mt-1' : 'mt-1.5'
                } shrink-0 w-full max-w-[560px] mx-auto`}
              >
                <div className="mb-1 flex items-center justify-center gap-2">
                  <span className="h-[4px] w-7 bg-[#F0BE00]" style={{ transform: 'skewX(-22deg)' }} />
                  <span className="whitespace-nowrap text-xs font-black tracking-[0.06em] text-[#181A1F]">
                    {opened ? ui.treasure.unlockedLabel : ui.treasure.sealedLabel}
                  </span>
                  <span className="font-mono-ui hidden text-[9px] font-bold tracking-[0.16em] text-[#0D9488] min-[380px]:inline">
                    // SUPPLY REWARD
                  </span>
                </div>

                <ArkFrame
                  chamfer={{ tl: 12, tr: 12, br: 12, bl: 12 }}
                  fill="rgba(255,253,248,0.97)"
                  stroke="#181A1F"
                  strokeWidth={1.7}
                  shadow="drop-shadow(0 10px 24px rgba(24,26,31,0.14))"
                  className="w-full"
                >
                  {!opened ? (
                    <div className="flex w-full items-center justify-between gap-2 px-3 py-2.5">
                      <div className="flex min-w-0 flex-1 items-center gap-2.5 text-left">
                        <div className="flex h-10 w-10 shrink-0 items-center justify-center border-[1.6px] border-[#181A1F] bg-[#0D9488] text-[#FFFDF8]">
                          <Sparkles size={20} />
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="text-xs font-black line-clamp-1 text-[#181A1F]">
                            {ui.treasure.sealedHeadline}
                          </div>
                          <p className="mt-0.5 text-xs leading-tight line-clamp-2 text-[#4A4F5A]">
                            {ui.treasure.sealedDesc}
                          </p>
                        </div>
                      </div>
                      <div className="inline-flex shrink-0 items-center gap-1 border border-[#181A1F]/24 bg-[#FAF6EC] px-2 py-1.5 font-display text-xs font-bold text-[#181A1F]">
                        <ShardIcon size={14} />
                        <span className="whitespace-nowrap">{ui.treasure.goldBonus(gold)}</span>
                      </div>
                    </div>
                  ) : (
                    <div
                      className={`flex w-full flex-col ${
                        isCompactLandscape ? 'px-2.5 py-1' : 'px-3 py-2'
                      }`}
                    >
                      <div className="flex flex-nowrap items-center justify-between gap-2 border-b border-[#181A1F]/14 pb-1">
                        <span className="inline-flex min-w-0 items-center gap-1 border border-[#0D9488] bg-[#E8FBF5] px-1.5 py-0.5 text-[10.5px] font-black text-[#0F766E]">
                          <PackageOpen size={12} className="shrink-0" />
                          <span className="truncate">{ui.treasure.openedBanner}</span>
                        </span>
                        <span className="inline-flex shrink-0 items-center gap-1 border border-[#D97706] bg-[#FEF9C3] px-2 py-0.5 font-display text-xs font-bold text-[#92400E]">
                          <ShardIcon size={13} />
                          <span className="whitespace-nowrap">{ui.treasure.goldBonus(gold)}</span>
                        </span>
                      </div>

                      <div
                        className={`mt-1 flex items-center ${
                          isCompactLandscape ? 'gap-2' : 'flex-col gap-2'
                        }`}
                      >
                        {relic && (
                          <div
                            className={`flex items-center gap-2.5 text-left ${
                              isCompactLandscape && bonusCardDefId
                                ? 'min-w-0 flex-1'
                                : isCompactLandscape
                                  ? 'w-full'
                                  : 'w-full'
                            }`}
                          >
                            <RelicBadge relicId={relic.id} size={44} showTooltip={false} />
                            <div className="min-w-0 flex-1">
                              <div className="flex flex-wrap items-center gap-1.5">
                                <span className="text-[13px] font-black tracking-[0.03em] text-[#181A1F]">
                                  {relic.name}
                                </span>
                                <span className="bg-[#0D9488] px-1.5 py-0.5 font-mono-ui text-[8.5px] font-bold text-[#FFFFFF]">
                                  {ui.treasure.freePluginBadge}
                                </span>
                              </div>
                              <p className="mt-0.5 text-[11px] leading-snug line-clamp-2 text-[#4A4F5A]">
                                {relic.description}
                              </p>
                            </div>
                          </div>
                        )}

                        {bonusCardDefId && (
                          <div
                            className={`flex items-center gap-2.5 ${
                              isCompactLandscape
                                ? 'shrink-0 border-l border-[#181A1F]/12 pl-2'
                                : 'w-full justify-center border-t border-[#181A1F]/12 pt-2'
                            }`}
                          >
                            <div className="shrink-0">
                              <CardView
                                defId={bonusCardDefId}
                                scale={isCompactLandscape ? 0.23 : 0.36}
                                playable={false}
                                showKeywords={false}
                                nativeTitle={false}
                              />
                            </div>
                            <span
                              className={`${
                                isCompactLandscape
                                  ? 'max-w-[86px] text-[9.5px] line-clamp-3'
                                  : 'max-w-[170px] text-[11px]'
                              } font-mono-ui leading-snug font-bold text-[#5B606B]`}
                            >
                              {ui.treasure.allPluginsOwnedNote}
                            </span>
                          </div>
                        )}
                      </div>
                    </div>
                  )}
                </ArkFrame>
              </div>

              <div className="mt-2 flex shrink-0 justify-center pb-[env(safe-area-inset-bottom,0px)]">
                {!opened ? (
                  <button
                    type="button"
                    onClick={onOpenChest}
                    className="touch-safe-button w-full max-w-[320px] min-w-0 cursor-pointer"
                  >
                    <ArkFrame
                      chamfer={{ tl: 12, tr: 6, br: 12, bl: 6 }}
                      fill="#181A1F"
                      stroke="#181A1F"
                      strokeWidth={1.8}
                      cornerAccent="yellow-tl-stripes"
                      shadow="drop-shadow(0 10px 20px rgba(24,26,31,0.24))"
                      className="h-12 w-full min-w-0 max-w-[320px]"
                    >
                      <div className="flex w-full items-center justify-between gap-3 pl-10 pr-3">
                        <div className="min-w-0 text-left">
                          <div className="truncate text-[16px] font-black leading-tight tracking-[0.08em] text-[#F0BE00]">
                            {ui.treasure.openBtnTitle}
                          </div>
                          <div className="font-mono-ui mt-0.5 truncate text-[9px] font-bold tracking-[0.16em] text-[#FFFDF8]/75">
                            {ui.treasure.openBtnSub}
                          </div>
                        </div>
                        <span className="flex h-8 w-8 shrink-0 items-center justify-center bg-[#F0BE00] font-black text-[#181A1F]">
                          <ArrowRight size={17} strokeWidth={2.6} />
                        </span>
                      </div>
                    </ArkFrame>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={onLeave}
                    className="touch-safe-button w-full max-w-[320px] min-w-0 cursor-pointer"
                  >
                    <ArkFrame
                      chamfer={{ tl: 12, tr: 6, br: 12, bl: 6 }}
                      fill="#181A1F"
                      stroke="#181A1F"
                      strokeWidth={1.8}
                      cornerAccent="yellow-tl-stripes"
                      shadow="drop-shadow(0 10px 20px rgba(24,26,31,0.24))"
                      className="h-12 w-full min-w-0 max-w-[320px]"
                    >
                      <div className="flex w-full items-center justify-between gap-3 pl-10 pr-3">
                        <div className="min-w-0 text-left">
                          <div className="truncate text-[16px] font-black leading-tight tracking-[0.08em] text-[#F0BE00]">
                            {ui.common.returnToRoute}
                          </div>
                          <div className="font-mono-ui mt-0.5 truncate text-[9px] font-bold tracking-[0.16em] text-[#FFFDF8]/75">
                            {ui.treasure.returnBtnSub}
                          </div>
                        </div>
                        <span className="flex h-8 w-8 shrink-0 items-center justify-center bg-[#F0BE00] font-black text-[#181A1F]">
                          <ArrowRight size={17} strokeWidth={2.6} />
                        </span>
                      </div>
                    </ArkFrame>
                  </button>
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
      data-screen="treasure"
      className="ark-surface relative flex flex-1 h-full min-h-0 w-full flex-col overflow-hidden select-none"
    >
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

      <main className="relative z-20 mx-auto flex w-full max-w-[1180px] flex-1 min-h-0 overflow-hidden flex-col items-center justify-center px-5 py-3">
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

        <FitStage enabled maxWidth={760} className="h-full min-h-0 w-full">
        <div className="flex w-full flex-col items-center">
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
                src={opened ? '/assets/decor/supply_crate_open.webp' : '/assets/decor/supply_crate.webp'}
                alt={ui.treasure.topTitle}
                data-treasure-crate-state={opened ? 'open' : 'closed'}
                draggable={false}
                className={`h-[190px] w-auto object-contain drop-shadow-[0_18px_28px_rgba(24,26,31,0.24)] transition-all duration-300 md:h-[225px] ${
                  opened ? 'scale-105 brightness-105' : 'animate-float'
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
        </div>
        </FitStage>
      </main>
    </div>
  );
}
