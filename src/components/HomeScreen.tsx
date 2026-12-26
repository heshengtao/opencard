import { useState } from 'react';
import { ChevronsRight, RotateCcw, Users, X } from 'lucide-react';
import { useI18n } from '../i18n';
import { ArkFrame } from './ArkShapes';
import { CropMarks } from './EditorialDecor';
import { OrnateModalShell, OrnatePlaqueButton } from './GameArtUI';

export function HomeScreen({
  hasSave,
  onStartNew,
  onContinue,
  onOpenKnowledge,
  onOpenSettings,
}: {
  hasSave: boolean;
  onStartNew: () => void;
  onContinue: () => void;
  onOpenKnowledge: () => void;
  onOpenSettings: () => void;
}) {
  const [showCoop, setShowCoop] = useState(false);
  const { ui, tCharacter } = useI18n();
  const deepseek = tCharacter('deepseek');

  return (
    <div className="ark-surface relative flex min-h-screen w-full items-center justify-center overflow-hidden">
      <CropMarks />

      {/* Top-right clean version badge + 3x3 dot matrix */}
      <div className="pointer-events-none fixed right-6 top-5 z-20 flex flex-col items-end gap-4">
        <ArkFrame
          chamfer={{ tl: 0, tr: 0, br: 10, bl: 0 }}
          fill="rgba(255,253,248,0.88)"
          stroke="#181A1F"
          strokeWidth={1.3}
        >
          <span className="px-3.5 py-1.5 font-mono-ui text-[10.5px] font-bold tracking-[0.14em] text-[#181A1F]">
            EVAL ∞ // LOCAL
          </span>
        </ArkFrame>
        <div className="mr-1 grid grid-cols-3 gap-1.5 opacity-35">
          {Array.from({ length: 9 }).map((_, i) => (
            <span key={i} className="h-[3px] w-[3px] rounded-full bg-[#181A1F]" />
          ))}
        </div>
      </div>

      {/* Giant understated warm-taupe watermark behind DeepSeek-chan */}
      <div
        className="pointer-events-none absolute left-[24%] top-[2%] select-none font-display text-[13.5vw] font-bold leading-none tracking-[0.03em]"
        style={{ color: 'rgba(130, 120, 102, 0.22)' }}
      >
        EVAL ∞
      </div>

      {/* Soaring architectural tower blueprint silhouette on bottom-right */}
      <img
        src="/assets/decor/tower_blueprint_v3.png"
        alt=""
        draggable={false}
        className="pointer-events-none fixed bottom-0 right-[1%] z-10 h-[92vh] w-auto select-none object-contain mix-blend-multiply opacity-45"
      />

      {/* Sleek Arknights cobalt-blue geometric vector ribbons & orbital arcs behind DeepSeek */}
      <svg
        viewBox="0 0 900 720"
        className="pointer-events-none absolute right-[4%] top-[7%] z-10 h-[85vh] w-auto opacity-95"
        fill="none"
      >
        <circle cx="480" cy="360" r="245" stroke="#2563EB" strokeWidth="1.2" strokeOpacity="0.34" />
        <circle cx="480" cy="360" r="190" stroke="#181A1F" strokeWidth="0.9" strokeOpacity="0.18" strokeDasharray="6 8" />
        <polygon points="150,620 265,450 296,450 181,620" fill="#2563EB" fillOpacity="0.82" />
        <polygon points="275,372 308,372 302,382 269,382" fill="#2563EB" fillOpacity="0.85" />
        <polygon points="560,310 725,115 768,115 603,310" fill="#2563EB" fillOpacity="0.9" />
        <polygon points="620,468 656,422 666,422 630,468" fill="#2563EB" fillOpacity="0.72" />
        <circle cx="242" cy="312" r="5" fill="#2563EB" />
        <circle cx="716" cy="402" r="4" fill="#F0BE00" />
        <path d="M242 312 L345 312 M560 402 L716 402" stroke="#181A1F" strokeWidth="0.8" strokeOpacity="0.25" />
      </svg>

      {/* Main Layout */}
      <div className="relative z-20 mx-auto grid min-h-screen w-full max-w-[1440px] grid-cols-1 items-center gap-6 px-8 py-8 md:grid-cols-12 md:px-14">
        {/* Left architectural vertical guide rail with + crosshairs */}
        <div className="relative flex flex-col justify-between gap-6 pl-5 md:col-span-5 md:pl-7">
          <div className="pointer-events-none absolute inset-y-4 left-0 w-px bg-[#181A1F]/16" />

          {/* Title Block */}
          <div className="ark-enter-left relative">
            <span className="pointer-events-none absolute -left-[25px] top-1 font-mono-ui text-xs text-[#181A1F]/55 md:-left-[33px]">
              +
            </span>
            <div className="flex items-center gap-3">
              <span className="font-mono-ui text-[11px] font-bold tracking-[0.2em] text-[#181A1F]/80">
                BENCHMARK ARENA // ∞
              </span>
              <span className="ark-bar-reveal h-[1.5px] w-16 bg-[#181A1F]/70" />
            </div>
            <h1 className="mt-2 text-[48px] font-black leading-none tracking-[0.06em] text-[#181A1F] md:text-[62px]">
              {ui.home.title}
            </h1>
            <div className="mt-3 flex items-center gap-5">
              <span className="font-mono-ui text-[13px] font-semibold tracking-[0.32em] text-[#2B2F38]">
                / EVAL ∞
              </span>
              <span
                className="ark-bar-reveal ark-delay-2 inline-block h-[9px] w-28 bg-[#F0BE00]"
                style={{ transform: 'skewX(-30deg)' }}
              />
            </div>
            <p className="mt-2 font-mono-ui text-[11px] font-semibold tracking-[0.08em] text-[#4A4F5A]">
              {ui.home.tagline}
            </p>
          </div>

          {/* Stacked Closed-Outline Arknights Option Cards (01 Solo / 02 Co-op / 03 Compendium / 04 Settings) */}
          <nav className="flex w-full max-w-[440px] flex-col gap-3">
            {/* 01 进入盲测 */}
            <div className="ark-enter-left ark-delay-1 relative pl-3">
              <span className="pointer-events-none absolute -left-[25px] top-1/2 -translate-y-1/2 font-mono-ui text-xs text-[#181A1F]/55 md:-left-[33px]">
                +
              </span>
              <button
                onClick={onStartNew}
                className="group w-full cursor-pointer text-left transition-transform duration-150 hover:translate-x-1.5"
              >
                <ArkFrame
                  shape="bevel-nav"
                  fill="#1D2026"
                  stroke="#1D2026"
                  strokeWidth={1.5}
                  cornerAccent="bevel-nav-yellow"
                  shadow="drop-shadow(0 12px 24px rgba(24,26,31,0.22))"
                  className="h-[80px] w-full"
                >
                  <div className="flex w-full items-center justify-between pl-10 pr-8">
                    <div className="flex items-center gap-5">
                      <span className="font-display text-[30px] font-bold leading-none text-[#F0BE00]">
                        01
                      </span>
                      <span className="h-8 w-[1px] bg-[#FFFDF8]/30" />
                      <div>
                        <div className="text-[22px] font-black leading-tight tracking-[0.08em] text-[#FFFDF8]">
                          {ui.home.navSoloTitle}
                        </div>
                        <div className="font-mono-ui mt-0.5 text-[10px] font-medium tracking-[0.32em] text-[#FFFDF8]/70">
                          {ui.home.navSoloSub}
                        </div>
                      </div>
                    </div>
                    <ChevronsRight
                      size={22}
                      className="text-[#FFFDF8]/85 transition-transform group-hover:translate-x-1 group-hover:text-[#F0BE00]"
                    />
                  </div>
                </ArkFrame>
              </button>

              {hasSave && (
                <button
                  onClick={onContinue}
                  className="group mt-2 w-full cursor-pointer text-left transition-transform duration-150 hover:translate-x-1.5"
                >
                  <ArkFrame
                    chamfer={{ tl: 10, tr: 10, br: 10, bl: 0 }}
                    fill="rgba(255,253,248,0.88)"
                    stroke="#2563EB"
                    strokeWidth={1.4}
                    className="h-[44px] w-full"
                  >
                    <div className="flex w-full items-center justify-between px-6">
                      <div className="flex items-center gap-3">
                        <RotateCcw size={15} className="text-[#2563EB]" />
                        <span className="text-[14px] font-bold tracking-[0.08em] text-[#1D4ED8]">
                          {ui.home.resumeRun}
                        </span>
                        <span className="font-mono-ui text-[9.5px] tracking-[0.18em] text-[#5B606B]">
                          // RESUME
                        </span>
                      </div>
                      <ChevronsRight
                        size={16}
                        className="text-[#2563EB] transition-transform group-hover:translate-x-1"
                      />
                    </div>
                  </ArkFrame>
                </button>
              )}
            </div>

            {/* 02 联合盲测 */}
            <div className="ark-enter-left ark-delay-2 relative pl-3">
              <span className="pointer-events-none absolute -left-[25px] top-1/2 -translate-y-1/2 font-mono-ui text-xs text-[#181A1F]/55 md:-left-[33px]">
                +
              </span>
              <button
                onClick={() => setShowCoop(true)}
                className="group w-full cursor-pointer text-left transition-transform duration-150 hover:translate-x-1.5"
              >
                <ArkFrame
                  chamfer={{ tl: 16, tr: 16, br: 16, bl: 0 }}
                  fill="rgba(255,253,248,0.84)"
                  stroke="#181A1F"
                  strokeWidth={1.5}
                  shadow="drop-shadow(0 4px 10px rgba(24,26,31,0.06))"
                  className="h-[72px] w-full"
                >
                  <div className="flex w-full items-center justify-between pl-8 pr-8">
                    <div className="flex items-center gap-5">
                      <span className="font-display text-[28px] font-bold leading-none text-[#181A1F]">
                        02
                      </span>
                      <span className="h-8 w-[1px] bg-[#181A1F]/28" />
                      <div>
                        <div className="text-[20px] font-black leading-tight tracking-[0.08em] text-[#181A1F]">
                          {ui.home.navCoopTitle}
                        </div>
                        <div className="font-mono-ui mt-0.5 text-[10px] font-medium tracking-[0.26em] text-[#4A4F5A]">
                          {ui.home.navCoopSub}
                        </div>
                      </div>
                    </div>
                    <ChevronsRight
                      size={20}
                      className="text-[#181A1F]/65 transition-transform group-hover:translate-x-1 group-hover:text-[#181A1F]"
                    />
                  </div>
                </ArkFrame>
              </button>
            </div>

            {/* 03 知识库 */}
            <div className="ark-enter-left ark-delay-3 relative pl-3">
              <span className="pointer-events-none absolute -left-[25px] top-1/2 -translate-y-1/2 font-mono-ui text-xs text-[#181A1F]/55 md:-left-[33px]">
                +
              </span>
              <button
                onClick={onOpenKnowledge}
                className="group w-full cursor-pointer text-left transition-transform duration-150 hover:translate-x-1.5"
              >
                <ArkFrame
                  chamfer={{ tl: 16, tr: 16, br: 16, bl: 0 }}
                  fill="rgba(255,253,248,0.84)"
                  stroke="#181A1F"
                  strokeWidth={1.5}
                  shadow="drop-shadow(0 4px 10px rgba(24,26,31,0.06))"
                  className="h-[72px] w-full"
                >
                  <div className="flex w-full items-center justify-between pl-8 pr-8">
                    <div className="flex items-center gap-5">
                      <span className="font-display text-[28px] font-bold leading-none text-[#181A1F]">
                        03
                      </span>
                      <span className="h-8 w-[1px] bg-[#181A1F]/28" />
                      <div>
                        <div className="text-[20px] font-black leading-tight tracking-[0.08em] text-[#181A1F]">
                          {ui.home.navKnowledgeTitle}
                        </div>
                        <div className="font-mono-ui mt-0.5 text-[10px] font-medium tracking-[0.28em] text-[#4A4F5A]">
                          {ui.home.navKnowledgeSub}
                        </div>
                      </div>
                    </div>
                    <ChevronsRight
                      size={20}
                      className="text-[#181A1F]/65 transition-transform group-hover:translate-x-1 group-hover:text-[#181A1F]"
                    />
                  </div>
                </ArkFrame>
              </button>
            </div>

            {/* 04 系统设置 */}
            <div className="ark-enter-left ark-delay-4 relative pl-3">
              <span className="pointer-events-none absolute -left-[25px] top-1/2 -translate-y-1/2 font-mono-ui text-xs text-[#181A1F]/55 md:-left-[33px]">
                +
              </span>
              <button
                onClick={onOpenSettings}
                className="group w-full cursor-pointer text-left transition-transform duration-150 hover:translate-x-1.5"
              >
                <ArkFrame
                  chamfer={{ tl: 16, tr: 16, br: 16, bl: 0 }}
                  fill="rgba(255,253,248,0.84)"
                  stroke="#181A1F"
                  strokeWidth={1.5}
                  shadow="drop-shadow(0 4px 10px rgba(24,26,31,0.06))"
                  className="h-[72px] w-full"
                >
                  <div className="flex w-full items-center justify-between pl-8 pr-8">
                    <div className="flex items-center gap-5">
                      <span className="font-display text-[28px] font-bold leading-none text-[#181A1F]">
                        04
                      </span>
                      <span className="h-8 w-[1px] bg-[#181A1F]/28" />
                      <div>
                        <div className="text-[20px] font-black leading-tight tracking-[0.08em] text-[#181A1F]">
                          {ui.home.navSettingsTitle}
                        </div>
                        <div className="font-mono-ui mt-0.5 text-[10px] font-medium tracking-[0.26em] text-[#4A4F5A]">
                          {ui.home.navSettingsSub}
                        </div>
                      </div>
                    </div>
                    <ChevronsRight
                      size={20}
                      className="text-[#181A1F]/65 transition-transform group-hover:translate-x-1 group-hover:text-[#181A1F]"
                    />
                  </div>
                </ArkFrame>
              </button>
            </div>
          </nav>

          {/* Bottom-left closed chamfered quote card */}
          <div className="ark-enter-up ark-delay-5 w-full max-w-[490px] pl-1">
            <ArkFrame
              chamfer={{ tl: 16, tr: 16, br: 16, bl: 0 }}
              fill="rgba(255,253,248,0.88)"
              stroke="rgba(24,26,31,0.62)"
              strokeWidth={1.3}
              cornerAccent="blue-ticks-br"
              shadow="drop-shadow(0 6px 16px rgba(24,26,31,0.06))"
              className="min-h-[64px] w-full"
            >
              <div className="flex w-full items-center gap-4 px-6 py-3.5">
                <span className="h-3.5 w-3.5 shrink-0 bg-[#F0BE00]" />
                <span className="h-6 w-[1px] shrink-0 bg-[#181A1F]/22" />
                <p className="pr-8 text-[14px] font-medium leading-relaxed text-[#181A1F]">
                  「{deepseek.quote}」
                </p>
              </div>
            </ArkFrame>
          </div>
        </div>

        {/* Right centerpiece character illustration + 4-corner bracketed operator metadata */}
        <div className="ark-enter-right ark-delay-2 relative flex h-[54vh] items-end justify-center md:col-span-7 md:h-[90vh]">
          <div className="pointer-events-none absolute left-[4%] top-[21%] hidden px-4 py-3 font-mono-ui text-[10px] leading-relaxed tracking-[0.12em] text-[#181A1F]/75 lg:block">
            <span className="absolute left-0 top-0 h-2.5 w-2.5 border-l-[1.5px] border-t-[1.5px] border-[#181A1F]/65" />
            <span className="absolute bottom-0 left-0 h-2.5 w-2.5 border-b-[1.5px] border-l-[1.5px] border-[#181A1F]/65" />
            <div className="flex items-center gap-2 font-bold text-[#181A1F]">
              <span className="inline-block h-2.5 w-2.5 bg-[#2563EB]" />
              DEEPSEEK-CHAN
            </div>
            <div className="mt-1 pl-4 text-[#4A4F5A]">// BENCHMARK UNIT</div>
            <div className="pl-4 text-[#4A4F5A]">// EVAL ∞</div>
            <div className="pl-4 text-[#4A4F5A]">// MODEL: DS-01</div>
          </div>

          <img
            src={deepseek.sprite}
            alt={deepseek.name}
            draggable={false}
            className="animate-float relative z-10 max-h-full w-auto select-none object-contain drop-shadow-[0_24px_38px_rgba(24,26,31,0.18)]"
          />
        </div>
      </div>

      {/* Co-op Roadmap Modal */}
      {showCoop && (
        <div
          className="ark-backdrop-enter fixed inset-0 z-50 flex items-center justify-center bg-[#181A1F]/45 p-6 backdrop-blur-xs"
          onClick={() => setShowCoop(false)}
        >
          <div className="animate-fade-in-up w-full max-w-lg" onClick={(e) => e.stopPropagation()}>
            <OrnateModalShell className="p-8 md:p-10">
              <button
                onClick={() => setShowCoop(false)}
                aria-label={ui.common.close}
                className="absolute right-5 top-5 flex h-8 w-8 cursor-pointer items-center justify-center border border-[#181A1F]/30 bg-[#F5EFE0] text-[#181A1F] transition-colors hover:bg-[#181A1F] hover:text-[#FFFDF8]"
              >
                <X size={16} />
              </button>

              <div className="flex items-center gap-2 text-[#2563EB]">
                <Users size={18} />
                <span className="font-mono-ui text-[11px] font-semibold tracking-[0.2em]">
                  MULTIPLAYER // ROADMAP
                </span>
              </div>
              <h2 className="mt-2 text-2xl font-black tracking-[0.06em] text-[#181A1F]">
                {ui.home.coopModalTitle}
              </h2>
              <div className="mt-3 flex items-center gap-1.5">
                <span className="h-[4px] w-12 bg-[#F0BE00]" />
                <span className="h-[1px] flex-1 bg-[#181A1F]/16" />
              </div>
              <p className="mt-4 text-sm leading-relaxed text-[#2B2F38]">
                {ui.home.coopModalBodyBeforeCode}
                <code className="font-mono-ui bg-[#F5EFE0] px-1.5 py-0.5 text-xs font-semibold text-[#181A1F]">
                  players[]
                </code>
                {ui.home.coopModalBodyMid}
                <strong>Cloudflare Workers + Durable Objects</strong>
                {ui.home.coopModalBodyAfterBold}
              </p>
              <div className="mt-7 flex justify-end">
                <OrnatePlaqueButton variant="primary" onClick={() => setShowCoop(false)}>
                  {ui.home.coopModalCta}
                </OrnatePlaqueButton>
              </div>
            </OrnateModalShell>
          </div>
        </div>
      )}
    </div>
  );
}
