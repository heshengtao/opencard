import { ArrowLeft, ArrowRight, Construction, Sparkles } from 'lucide-react';
import { CHARACTER_ORDER } from '../engine/data/characters';
import type { CharacterId, PlayableCharacterId } from '../engine/types';
import { useI18n } from '../i18n';
import { ArkFrame, PORTRAIT_CROP } from './ArkShapes';
import { CardView } from './CardView';
import { CropMarks } from './EditorialDecor';
import { RelicBadge } from './GameArtUI';

export function CharacterSelectScreen({
  selectedId,
  onSelect,
  onBack,
  onStartRun,
}: {
  selectedId: CharacterId;
  onSelect: (id: CharacterId) => void;
  onBack: () => void;
  onStartRun: (id: PlayableCharacterId) => void;
}) {
  const { ui, tCharacter, tRelic } = useI18n();
  const char = tCharacter(selectedId);
  const relic = tRelic(char.startingRelicId);
  const idx = CHARACTER_ORDER.indexOf(selectedId) + 1;
  const previewCardIds = Array.from(new Set(char.startingDeck)).slice(0, 4);

  return (
    <div className="ark-surface relative flex min-h-screen w-full flex-col overflow-hidden">
      <CropMarks showSlashes={false} />

      <img
        src="/assets/decor/tower_blueprint_v3.png"
        alt=""
        draggable={false}
        className="pointer-events-none fixed bottom-0 right-[3%] z-0 h-[86vh] w-auto select-none object-contain mix-blend-multiply opacity-22"
      />

      {/* Top Arknights bar */}
      <header className="ark-enter-top relative z-20 flex items-center justify-between border-b-[1.5px] border-[#181A1F]/16 bg-[#FAF6EC]/92 px-6 py-3.5 backdrop-blur-xs md:px-12">
        <button
          onClick={onBack}
          className="cursor-pointer transition-transform hover:-translate-x-0.5"
        >
          <ArkFrame
            shape="bevel-tab"
            fill="#1D2026"
            stroke="#1D2026"
            strokeWidth={1.2}
            className="h-[34px]"
          >
            <span className="flex items-center gap-1.5 px-5 text-xs font-bold tracking-[0.08em] text-[#FFFFFF]">
              <ArrowLeft size={14} strokeWidth={2.5} />
              <span>{ui.common.back}</span>
            </span>
          </ArkFrame>
        </button>

        <div className="flex items-center gap-3 font-mono-ui text-xs font-bold tracking-[0.18em] text-[#181A1F]">
          <span className="inline-block h-3.5 w-[5px] bg-[#F0BE00]" />
          <span>
            AI GIJINKA ARCHIVE // {String(idx).padStart(2, '0')} / {String(CHARACTER_ORDER.length).padStart(2, '0')}
          </span>
          <span className="hidden bg-[#2563EB] px-2 py-0.5 text-[10px] tracking-[0.1em] text-[#FFFFFF] sm:inline">
            {ui.select.readyBadge(CHARACTER_ORDER.length - 1)}
          </span>
        </div>
      </header>

      {/* Main spread: 14-character selector rail | Full-body splash | Dossier */}
      <main className="relative z-20 mx-auto grid w-full max-w-[1440px] flex-1 grid-cols-1 items-center gap-4 px-5 py-3 md:grid-cols-12 md:px-10">
        {/* Left Character Selector Grid */}
        <aside className="ark-enter-left z-20 md:col-span-3 md:border-r md:border-[#181A1F]/14 md:pr-3.5 lg:col-span-2">
          <div className="mb-2 hidden items-center justify-between gap-1 whitespace-nowrap font-mono-ui text-[9.5px] font-bold tracking-[0.1em] text-[#5B606B] md:flex">
            <span>{ui.select.rosterHeader(CHARACTER_ORDER.length)}</span>
            <span className="text-[#2563EB]">{ui.select.rosterPlayableLegend}</span>
          </div>
          <div className="flex flex-row gap-2 overflow-x-auto pb-2 md:grid md:max-h-[calc(100vh-120px)] md:grid-cols-2 md:gap-2 md:overflow-y-auto md:overflow-x-hidden md:pr-1">
            {CHARACTER_ORDER.map((id) => {
              const c = tCharacter(id);
              const crop = PORTRAIT_CROP[id];
              const active = id === selectedId;
              return (
                <button
                  key={id}
                  onClick={() => onSelect(id)}
                  title={`${c.name}${c.playable ? ui.select.tooltipPlayable : ui.select.tooltipWip}`}
                  className={`shrink-0 cursor-pointer overflow-hidden transition-transform duration-150 ${
                    active ? 'scale-[1.04]' : 'opacity-82 hover:opacity-100'
                  }`}
                >
                  <ArkFrame
                    chamfer={{ tl: 7, tr: 7, br: 7, bl: 7 }}
                    fill={c.playable ? '#EFE9DA' : '#E7E1D3'}
                    stroke={active ? '#181A1F' : 'rgba(24,26,31,0.28)'}
                    strokeWidth={active ? 2 : 1.15}
                    shadow={active ? 'drop-shadow(0 5px 10px rgba(24,26,31,0.2))' : undefined}
                    className="h-[68px] w-[72px] overflow-hidden md:h-[70px] md:w-full"
                  >
                    <div className="relative h-full w-full overflow-hidden">
                      <img
                        src={c.sprite}
                        alt={c.name}
                        draggable={false}
                        className={`pointer-events-none h-full w-full object-cover ${c.playable ? '' : 'saturate-[0.72]'}`}
                        style={{
                          objectPosition: crop.chipOrigin,
                          transform: `scale(${crop.chipScale})`,
                          transformOrigin: crop.chipOrigin,
                        }}
                      />
                      {/* Status corner badge */}
                      {c.playable ? (
                        <span className="absolute right-1 top-1 h-2.5 w-2.5 border border-[#FFFDF8] bg-[#2563EB] shadow-xs" />
                      ) : (
                        <span className="absolute right-0 top-0 bg-[#181A1F]/80 px-1 py-[1px] font-mono-ui text-[7.5px] font-bold text-[#F0BE00]">
                          {ui.common.wip}
                        </span>
                      )}
                      {/* Crisp bottom nameplate */}
                      <div className="absolute inset-x-0 bottom-0 flex items-center justify-center gap-1 bg-[#FFFDF8]/94 px-1 py-[2px]">
                        <span
                          className="inline-block h-[3px] w-1.5 shrink-0"
                          style={{ backgroundColor: c.accentColor }}
                        />
                        <span className="truncate font-mono-ui text-[9px] font-bold text-[#181A1F]">
                          {c.watermark}
                        </span>
                      </div>
                    </div>
                  </ArkFrame>
                </button>
              );
            })}
          </div>
        </aside>

        {/* Center Full-body Splash */}
        <section className="relative flex h-[40vh] items-end justify-center overflow-hidden md:col-span-3 lg:col-span-4 md:h-[calc(100vh-96px)] md:max-h-[680px]">
          <svg
            viewBox="0 0 420 420"
            className="pointer-events-none absolute left-1/2 top-1/2 w-[92%] max-w-[400px] -translate-x-1/2 -translate-y-1/2 opacity-55"
            fill="none"
          >
            <circle cx="210" cy="210" r="175" stroke="#181A1F" strokeWidth="1" strokeOpacity="0.22" />
            <circle
              cx="210"
              cy="210"
              r="132"
              stroke={char.playable ? '#F0BE00' : '#94A3B8'}
              strokeWidth="2.4"
              strokeDasharray="36 16"
            />
            <path d="M210 18v384M18 210h384" stroke="#181A1F" strokeWidth="0.7" strokeOpacity="0.18" />
          </svg>

          <div
            className="pointer-events-none absolute left-1 top-[8%] select-none font-display text-[64px] font-bold leading-none tracking-[0.04em] md:text-[86px]"
            style={{ color: 'rgba(130, 120, 102, 0.2)' }}
          >
            {char.watermark}
          </div>

          <img
            key={char.id}
            src={char.sprite}
            alt={char.name}
            draggable={false}
            className="animate-fade-in-up relative z-10 max-h-full w-auto select-none object-contain drop-shadow-[0_20px_32px_rgba(24,26,31,0.2)]"
          />
        </section>

        {/* Right Closed-Outline Architectural Dossier */}
        <section className="md:col-span-6">
          <ArkFrame
            chamfer={{ tl: 0, tr: 18, br: 0, bl: 18 }}
            fill="rgba(255,253,248,0.94)"
            stroke="#181A1F"
            strokeWidth={1.6}
            shadow="drop-shadow(0 12px 28px rgba(24,26,31,0.08))"
          >
            <div className="flex w-full flex-col gap-2.5 p-5 md:p-6">
              <div>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-3">
                    <span
                      className="inline-block h-7 w-[5px]"
                      style={{ backgroundColor: char.accentColor }}
                    />
                    <h2 className="text-[26px] font-black leading-tight tracking-[0.04em] text-[#181A1F] md:text-[32px] xl:text-[36px]">
                      {char.name}
                    </h2>
                  </div>

                  {char.playable ? (
                    <span className="flex items-center gap-1.5 bg-[#2563EB] px-3 py-1 font-mono-ui text-[11px] font-bold tracking-[0.12em] text-[#FFFFFF]">
                      <Sparkles size={13} />
                      {ui.select.statusPlayable}
                    </span>
                  ) : (
                    <span className="flex items-center gap-1.5 border border-[#181A1F] bg-[#F0BE00] px-3 py-1 font-mono-ui text-[11px] font-black tracking-[0.12em] text-[#181A1F]">
                      <Construction size={13} />
                      {ui.select.statusWip}
                    </span>
                  )}
                </div>

                <p className="mt-1 font-mono-ui text-[11px] font-semibold tracking-[0.18em] text-[#5B606B]">
                  {char.enName} // {char.roleTitle} · {char.appearanceTag}
                </p>
                <div className="mt-3 flex items-center gap-1.5">
                  <span
                    className="h-[4px] w-16"
                    style={{ backgroundColor: char.playable ? '#F0BE00' : '#94A3B8' }}
                  />
                  <span className="h-[1px] flex-1 bg-[#181A1F]/16" />
                </div>
              </div>

              <div className="space-y-0.5 text-[13.5px] leading-relaxed text-[#2B2F38]">
                {char.bio.map((line, i) => (
                  <p key={i}>{line}</p>
                ))}
              </div>

              <div className="grid grid-cols-[72px_1fr] gap-y-2 border-y border-[#181A1F]/14 py-3 text-[13px]">
                <span className="font-bold text-[#5B606B]">{ui.select.labelPositioning}</span>
                <span className="font-medium text-[#181A1F]">{char.positioning}</span>
                <span className="font-bold text-[#5B606B]">{ui.select.labelArchetypes}</span>
                <div className="flex flex-wrap items-center gap-1.5">
                  {char.archetypes.map((kw) => {
                    const isWipTag = kw === '施工中' || kw === 'WIP';
                    return (
                      <span
                        key={kw}
                        className="px-2 py-0.5 text-[11.5px] font-black tracking-[0.04em]"
                        style={{
                          backgroundColor: isWipTag ? '#E5DFD0' : char.accentColor,
                          color: isWipTag ? '#4A4F5A' : '#FFFFFF',
                        }}
                      >
                        {kw}
                      </span>
                    );
                  })}
                </div>
                <span className="font-bold text-[#5B606B]">{ui.select.labelStats}</span>
                <span className="font-display font-bold text-[#181A1F]">
                  {ui.select.statsFormat(char.maxHp, char.baseEnergy)}
                </span>
                <span className="font-bold text-[#5B606B]">{ui.select.labelSymbol}</span>
                <span className="font-medium text-[#181A1F]">{char.symbolName}</span>
              </div>

              {char.playable ? (
                <>
                  <ArkFrame
                    chamfer={{ tl: 8, tr: 8, br: 8, bl: 8 }}
                    fill="rgba(245,239,224,0.8)"
                    stroke="rgba(24,26,31,0.24)"
                    strokeWidth={1.2}
                  >
                    <div className="flex w-full items-center gap-3 p-2.5">
                      <RelicBadge relicId={relic.id} size={42} showTooltip={false} />
                      <div className="text-left">
                        <div className="flex items-center gap-2">
                          <span className="text-sm font-black tracking-wider text-[#181A1F]">
                            {relic.name}
                          </span>
                          <span className="bg-[#181A1F] px-1.5 py-0.5 font-mono-ui text-[9px] font-bold tracking-[0.12em] text-[#F0BE00]">
                            {ui.select.startingPluginBadge}
                          </span>
                        </div>
                        <p className="mt-0.5 text-xs leading-relaxed text-[#4A4F5A]">
                          {relic.description}
                        </p>
                      </div>
                    </div>
                  </ArkFrame>

                  {previewCardIds.length > 0 && (
                    <div>
                      <div className="mb-1.5 font-mono-ui text-[10px] font-bold tracking-[0.16em] text-[#5B606B]">
                        {ui.select.startingDeckHeader(char.startingDeck.length)}
                      </div>
                      <div className="flex flex-nowrap gap-2.5 overflow-x-auto pb-1 pt-0.5">
                        {previewCardIds.map((defId) => (
                          <div key={defId} className="shrink-0">
                            <CardView defId={defId} scale={0.39} playable={false} />
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  <div className="mt-1 flex items-center justify-end">
                    <button
                      onClick={() => onStartRun(char.id as PlayableCharacterId)}
                      className="group cursor-pointer transition-transform duration-150 hover:-translate-y-0.5"
                    >
                      <ArkFrame
                        chamfer={{ tl: 12, tr: 6, br: 18, bl: 6 }}
                        fill="#1D2026"
                        stroke="#1D2026"
                        strokeWidth={1.5}
                        cornerAccent="yellow-br"
                        shadow="drop-shadow(0 8px 18px rgba(24,26,31,0.24))"
                        className="h-[50px]"
                      >
                        <span className="flex items-center gap-3 px-8 text-sm font-black tracking-[0.12em] text-[#FFFFFF]">
                          <span>{ui.select.startRunCta}</span>
                          <ArrowRight
                            size={16}
                            className="text-[#F0BE00] transition-transform group-hover:translate-x-1"
                          />
                        </span>
                      </ArkFrame>
                    </button>
                  </div>
                </>
              ) : (
                <>
                  {/* Under Construction Architectural Notice */}
                  <ArkFrame
                    chamfer={{ tl: 10, tr: 10, br: 10, bl: 10 }}
                    fill="#F7F1E2"
                    stroke="#181A1F"
                    strokeWidth={1.4}
                    cornerAccent="hazard-boss"
                  >
                    <div className="flex w-full flex-col gap-2 px-5 py-5">
                      <div className="flex items-center gap-2 text-sm font-black tracking-[0.08em] text-[#181A1F]">
                        <Construction size={17} className="text-[#D97706]" />
                        <span>{ui.select.wipNoticeTitle}</span>
                      </div>
                      <p className="text-xs leading-relaxed text-[#4A4F5A]">
                        「{char.quote}」
                      </p>
                      <p className="font-mono-ui text-[10.5px] font-semibold tracking-[0.06em] text-[#5B606B]">
                        {ui.select.wipNoticeBody(CHARACTER_ORDER.length - 1)}
                      </p>
                    </div>
                  </ArkFrame>

                  <div className="mt-1 flex flex-wrap items-center justify-end gap-3">
                    <button
                      onClick={() => onSelect('deepseek')}
                      className="cursor-pointer transition-transform hover:-translate-y-0.5"
                    >
                      <ArkFrame
                        chamfer={{ tl: 10, tr: 6, br: 14, bl: 6 }}
                        fill="#1D2026"
                        stroke="#1D2026"
                        strokeWidth={1.4}
                        cornerAccent="yellow-br"
                        className="h-[46px]"
                      >
                        <span className="flex items-center gap-2 px-6 text-xs font-black tracking-[0.1em] text-[#FFFFFF]">
                          <span>{ui.select.switchToDeepSeekCta}</span>
                          <ArrowRight size={15} className="text-[#F0BE00]" />
                        </span>
                      </ArkFrame>
                    </button>
                  </div>
                </>
              )}
            </div>
          </ArkFrame>
        </section>
      </main>
    </div>
  );
}
