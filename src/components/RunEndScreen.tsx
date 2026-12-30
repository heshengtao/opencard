import { useEffect, useMemo, useRef } from 'react';
import { Infinity as InfinityIcon, Trophy } from 'lucide-react';
import { getActDef, getGlobalActNumber, TOTAL_ACTS } from '../engine/data/acts';
import { clampStressLevel, getStressTierDef, MAX_STRESS_LEVEL } from '../engine/data/stress';
import { buildRunLeaderboardPayload, computeRunScore, type RunLeaderboardPayload } from '../engine/modes';
import { TOTAL_FLOORS } from '../engine/map';
import type { RunState } from '../engine/types';
import { useI18n } from '../i18n';
import { assetUrl } from '../ui/assetUrl';
import { useViewportSize } from '../ui/useViewportSize';
import { ArkFrame } from './ArkShapes';
import { FitStage } from './FitStage';
import { RelicBadge } from './GameArtUI';
import { SettingsButton } from './SettingsButton';

export function RunEndScreen({
  run,
  onRestart,
  onHome,
  onRecordLocalStats,
  onOpenSubmitLeaderboard,
  onContinueEndless,
}: {
  run: RunState;
  onRestart: () => void;
  onHome: () => void;
  onRecordLocalStats?: (run: RunState, score: number) => void;
  onOpenSubmitLeaderboard?: (payload: RunLeaderboardPayload) => void;
  onContinueEndless?: () => void;
}) {
  const { ui, tCharacter } = useI18n();
  const { isCompact, isCompactLandscape } = useViewportSize();
  const victory = run.phase === 'victory';
  const char = tCharacter(run.characterId);
  const floorStr = String(run.floor).padStart(2, '0');
  const actNum = run.act ?? 1;
  const actDef = getActDef(actNum);
  const mode = run.mode ?? 'standard';
  const loopNum = Math.max(1, run.loop ?? 1);
  const scoreBreakdown = useMemo(() => computeRunScore(run), [run]);
  const recordedRef = useRef(false);

  useEffect(() => {
    if (!recordedRef.current && onRecordLocalStats) {
      recordedRef.current = true;
      onRecordLocalStats(run, scoreBreakdown.total);
    }
  }, [onRecordLocalStats, run, scoreBreakdown.total]);

  const accent = victory ? '#F0BE00' : '#E04832';
  const watermarkText = mode === 'endless' ? `L${loopNum}` : victory ? '01' : `A${actNum}`;
  const visibleRelics = run.relics.slice(0, isCompact ? 6 : 7);
  const extraRelics = Math.max(0, run.relics.length - visibleRelics.length);
  const isRankedMode = mode === 'daily' || mode === 'endless';
  const canContinueEndless = mode === 'standard' && victory && Boolean(onContinueEndless);
  const clearedStress = clampStressLevel(run.stressLevel);
  const nextStressUnlock =
    mode === 'standard' && victory && clearedStress < MAX_STRESS_LEVEL
      ? clearedStress + 1
      : null;

  const backgroundDecor = (
    <div aria-hidden="true" className="pointer-events-none fixed inset-0 z-0 overflow-hidden">
      {/* Bold diagonal obsidian triangle + parallel tactical yellow/vermilion sash */}
      <svg
        viewBox="0 0 100 100"
        preserveAspectRatio="none"
        className="absolute inset-0 h-full w-full"
      >
        <polygon points="0,0 32,0 0,56" fill="#181A1F" />
        <polygon points="32,0 47,0 0,82 0,56" fill={accent} />
      </svg>

      {/* Massive crisp hollow outline watermark numeral in top-right */}
      <svg
        viewBox="0 0 280 200"
        className="absolute right-4 top-2 h-[140px] w-auto select-none sm:h-[180px] lg:right-8 lg:top-4 lg:h-[220px]"
        fill="none"
      >
        <text
          x="270"
          y="165"
          textAnchor="end"
          fontSize="185"
          fontWeight="900"
          fontFamily="Chakra Petch, sans-serif"
          letterSpacing="-4"
          fill="none"
          stroke="#181A1F"
          strokeOpacity="0.18"
          strokeWidth="2.2"
        >
          {watermarkText}
        </text>
      </svg>
    </div>
  );

  const renderCharacterStage = (imgClass: string, ringClass: string) => (
    <div className="relative flex flex-col items-center justify-end">
      <img
        src={assetUrl(victory ? (char.sprites?.victory ?? char.sprite) : (char.sprites?.defeat ?? char.sprite))}
        alt={char.name}
        draggable={false}
        decoding="async"
        className={`relative z-10 w-auto object-contain ${imgClass}`}
      />
      {/* Flat concentric monochrome floor rings + solid centered triangle */}
      <svg
        viewBox="0 0 320 96"
        className={`relative z-0 shrink-0 ${ringClass}`}
        fill="none"
      >
        <ellipse cx="160" cy="48" rx="148" ry="38" stroke="#181A1F" strokeWidth="1.6" />
        <ellipse cx="160" cy="48" rx="108" ry="26" stroke="#181A1F" strokeWidth="1.4" />
        <polygon points="160,24 206,68 114,68" fill={accent} />
      </svg>
    </div>
  );

  const renderRankBanner = (compactSize = false) => (
    <div className="inline-flex max-w-full items-stretch">
      <div
        className={`flex min-w-0 items-center gap-1.5 font-mono-ui font-black ${
          compactSize
            ? 'px-2.5 py-1 text-[8.5px] tracking-[0.06em]'
            : 'px-4 py-1.5 text-[13px] tracking-[0.14em]'
        }`}
        style={{
          backgroundColor: accent,
          color: victory ? '#181A1F' : '#FFFDF8',
          clipPath: 'polygon(10px 0, 100% 0, calc(100% - 8px) 100%, 0 100%)',
        }}
      >
        <svg viewBox="0 0 12 10" width={compactSize ? 8 : 12} height={compactSize ? 7 : 10} className="shrink-0">
          <polygon points="6,1 11,9 1,9" fill={victory ? '#181A1F' : '#FFFDF8'} />
        </svg>
        <span className="truncate whitespace-nowrap">
          {victory ? ui.runEnd.victoryBanner : ui.runEnd.defeatBanner}
        </span>
      </div>
      <span
        aria-hidden="true"
        className={`-ml-1.5 shrink-0 bg-[#181A1F] ${compactSize ? 'w-3' : 'w-6'}`}
        style={{ clipPath: 'polygon(8px 0, 100% 0, calc(100% - 8px) 100%, 0 100%)' }}
      />
    </div>
  );

  const renderStatGrid = (compactMode = false) => (
    <div className="grid w-full grid-cols-2 border-y-[1.5px] border-[#181A1F]">
      <div
        className={`border-b-[1.5px] border-r-[1.5px] border-[#181A1F] ${
          compactMode ? 'py-2 pr-2' : 'py-3.5 pr-4'
        }`}
      >
        <div
          className={`font-display font-black leading-none tracking-[0.02em] text-[#181A1F] ${
            compactMode ? 'text-[19px]' : 'text-[30px]'
          }`}
        >
          A{actNum}/{TOTAL_ACTS} {run.floor}/{TOTAL_FLOORS}
        </div>
        <div className="mt-1 flex items-center gap-1.5 font-mono-ui text-[10px] font-bold tracking-[0.12em] text-[#4A4F5A]">
          <span>{ui.runEnd.statRounds}</span>
          <span style={{ color: actDef.accentColor }}>· {actDef.shortLabel}</span>
        </div>
      </div>

      <div
        className={`border-b-[1.5px] border-[#181A1F] ${
          compactMode ? 'py-2 pl-3' : 'py-3.5 pl-5'
        }`}
      >
        <div
          className={`font-display font-black leading-none text-[#181A1F] ${
            compactMode ? 'text-[19px]' : 'text-[30px]'
          }`}
        >
          {run.stats.cardsPlayed}
        </div>
        <div className="mt-1 font-mono-ui text-[10px] font-bold tracking-[0.12em] text-[#4A4F5A]">
          {ui.runEnd.statCardsPlayed}
        </div>
      </div>

      <div
        className={`border-r-[1.5px] border-[#181A1F] ${
          compactMode ? 'py-2 pr-2' : 'py-3.5 pr-4'
        }`}
      >
        <div
          className={`font-display font-black leading-none text-[#181A1F] ${
            compactMode ? 'text-[19px]' : 'text-[30px]'
          }`}
        >
          {run.stats.enemiesDefeated}
        </div>
        <div className="mt-1 font-mono-ui text-[10px] font-bold tracking-[0.12em] text-[#4A4F5A]">
          {ui.runEnd.statEnemies}
        </div>
      </div>

      <div className={compactMode ? 'py-2 pl-3' : 'py-3.5 pl-5'}>
        <div
          className={`font-display font-black leading-none text-[#181A1F] ${
            compactMode ? 'text-[19px]' : 'text-[30px]'
          }`}
        >
          {run.stats.damageDealt}
        </div>
        <div className="mt-1 font-mono-ui text-[10px] font-bold tracking-[0.12em] text-[#4A4F5A]">
          {ui.runEnd.statDamage}
        </div>
      </div>
    </div>
  );

  const renderPluginsRow = (badgeSize: number) => (
    <div className="w-full">
      <div className="mb-2 flex items-center gap-3">
        <span className="font-mono-ui text-[11px] font-black tracking-[0.14em] text-[#181A1F]">
          {ui.common.plugins.toUpperCase()}
        </span>
        <span className="h-[1.5px] flex-1 bg-[#181A1F]/40" />
        <span className="font-mono-ui text-[10px] font-bold text-[#5B606B]">
          [{run.relics.length}]
        </span>
      </div>
      {visibleRelics.length > 0 ? (
        <div className="flex flex-wrap items-center gap-2">
          {visibleRelics.map((rid) => (
            <RelicBadge key={rid} relicId={rid} size={badgeSize} />
          ))}
          {extraRelics > 0 && (
            <span
              className="flex items-center justify-center border-[1.5px] border-[#181A1F] bg-[#5C6D82] font-display text-[12px] font-black text-[#FFFDF8]"
              style={{ width: `${badgeSize}px`, height: `${badgeSize}px` }}
            >
              +{extraRelics}
            </span>
          )}
        </div>
      ) : (
        <span className="inline-block border border-[#181A1F]/30 bg-[#FAF6EC] px-2.5 py-1 font-mono-ui text-[10px] font-bold tracking-[0.12em] text-[#5B606B]">
          NONE
        </span>
      )}
    </div>
  );

  const renderButtons = (btnHeight: string) => (
    <div className="flex w-full flex-col gap-2.5 border-t-[1.5px] border-[#181A1F] pt-4">
      {nextStressUnlock !== null && (
        <div
          data-stress-unlock-banner="true"
          className="flex items-center justify-between border-[1.8px] border-[#181A1F] bg-[#181A1F] px-3 py-2 text-[#FFFDF8]"
        >
          <span className="font-mono-ui text-[11px] font-black tracking-[0.08em] text-[#F0BE00]">
            解锁下一层压测难度 · Lv.{nextStressUnlock}
          </span>
          <span className="text-[11px] font-bold text-[#FFFDF8]">
            {getStressTierDef(nextStressUnlock).nameZh}
          </span>
        </div>
      )}
      {isRankedMode && onOpenSubmitLeaderboard && (
        <button
          type="button"
          data-runend-submit=""
          onClick={() => onOpenSubmitLeaderboard(buildRunLeaderboardPayload(run))}
          className={`touch-safe-button w-full cursor-pointer transition-transform duration-150 hover:-translate-y-0.5 ${btnHeight}`}
        >
          <ArkFrame
            chamfer={{ tl: 8, tr: 4, br: 14, bl: 4 }}
            fill="#F0BE00"
            stroke="#181A1F"
            strokeWidth={1.8}
            className="h-full w-full"
          >
            <span className="flex h-full w-full items-center justify-center gap-2 whitespace-nowrap px-4 text-[13px] font-black tracking-[0.08em] text-[#181A1F]">
              <Trophy size={15} />
              <span>{ui.runEnd.submitScoreBtn}</span>
              <span className="font-mono-ui bg-[#181A1F] px-1.5 py-0.5 text-[10.5px] font-bold text-[#F0BE00]">
                {scoreBreakdown.total.toLocaleString()} PTS
              </span>
            </span>
          </ArkFrame>
        </button>
      )}

      {canContinueEndless && onContinueEndless && (
        <button
          type="button"
          data-runend-endless=""
          onClick={onContinueEndless}
          className={`touch-safe-button w-full cursor-pointer transition-transform duration-150 hover:-translate-y-0.5 ${btnHeight}`}
        >
          <ArkFrame
            chamfer={{ tl: 8, tr: 4, br: 14, bl: 4 }}
            fill="#E04832"
            stroke="#181A1F"
            strokeWidth={1.8}
            className="h-full w-full"
          >
            <span className="flex h-full w-full items-center justify-center gap-2 whitespace-nowrap px-4 text-[13px] font-black tracking-[0.08em] text-[#FFFDF8]">
              <InfinityIcon size={16} />
              <span>{ui.runEnd.continueEndlessBtn}</span>
            </span>
          </ArkFrame>
        </button>
      )}

      <div className="flex w-full items-center gap-3">
        <button
          type="button"
          onClick={onRestart}
          className={`touch-safe-button flex-1 cursor-pointer transition-transform duration-150 hover:-translate-y-0.5 ${btnHeight}`}
        >
          <ArkFrame
            chamfer={{ tl: 8, tr: 4, br: 14, bl: 4 }}
            fill="#181A1F"
            stroke="#181A1F"
            strokeWidth={1.8}
            className="h-full w-full"
          >
            <span className="relative flex h-full w-full items-center justify-center whitespace-nowrap px-4 text-[13px] font-black tracking-[0.1em] text-[#FFFDF8]">
              {ui.runEnd.restartBtn}
              <span
                aria-hidden="true"
                className="pointer-events-none absolute bottom-0 right-0 h-3.5 w-3.5"
                style={{
                  backgroundColor: accent,
                  clipPath: 'polygon(100% 0, 100% 100%, 0 100%)',
                }}
              />
            </span>
          </ArkFrame>
        </button>

        <button
          type="button"
          onClick={onHome}
          className={`touch-safe-button flex-1 cursor-pointer transition-transform duration-150 hover:-translate-y-0.5 ${btnHeight}`}
        >
          <ArkFrame
            chamfer={{ tl: 8, tr: 4, br: 14, bl: 4 }}
            fill="#FAF6EC"
            stroke="#181A1F"
            strokeWidth={1.8}
            className="h-full w-full"
          >
            <span className="flex h-full w-full items-center justify-center whitespace-nowrap px-4 text-[13px] font-black tracking-[0.1em] text-[#181A1F]">
              {ui.common.returnHome}
            </span>
          </ArkFrame>
        </button>
      </div>
    </div>
  );

  // Desktop 1:1 split layout (matching proto_v2_runend_desktop.png)
  if (!isCompact) {
    return (
      <div
        data-screen="run-end"
        className="relative flex h-full min-h-0 w-full flex-1 items-center justify-center overflow-hidden bg-[#F5EFE0] text-[#181A1F]"
        style={{
          backgroundImage:
            'linear-gradient(to right, rgba(24,26,31,0.04) 1px, transparent 1px), linear-gradient(to bottom, rgba(24,26,31,0.04) 1px, transparent 1px)',
          backgroundSize: '36px 36px',
        }}
      >
        {backgroundDecor}
        <SettingsButton className="absolute right-3 top-3 z-30 h-8 w-8" iconSize={15} />

        <FitStage enabled minWidth={1080} maxWidth={1160} className="z-10 h-full min-h-0 w-full">
        <div className="animate-fade-in-up grid w-full grid-cols-12 items-center gap-8 px-10 py-6">
          {/* Left 42%: Full-body character on concentric rings + solid triangle floor graphic */}
          <div className="col-span-5 flex items-center justify-center">
            {renderCharacterStage('max-h-[460px]', '-mt-7 w-[300px] max-w-full')}
          </div>

          {/* Right 58%: Open Swiss editorial report sheet */}
          <div className="col-span-7 flex flex-col gap-5">
            <div>
              <div className="flex flex-wrap items-center gap-2.5">
                <span className="font-mono-ui text-[11px] font-bold tracking-[0.18em] text-[#181A1F]">
                  EVAL ∞ // OPENCARD REPORT
                </span>
                {mode === 'daily' && (
                  <span className="font-mono-ui bg-[#2563EB] px-2 py-0.5 text-[10px] font-bold text-[#FFFDF8]">
                    DAILY {run.dailySeedLabel ?? ''}
                  </span>
                )}
                {mode === 'endless' && (
                  <span className="font-mono-ui bg-[#E04832] px-2 py-0.5 text-[10px] font-bold text-[#FFFDF8]">
                    LOOP {loopNum} · ACT {getGlobalActNumber(actNum, loopNum)}
                  </span>
                )}
                <span className="h-[1.5px] flex-1 bg-[#181A1F]" />
                <span className="font-mono-ui text-[12px] font-black text-[#181A1F]">
                  {scoreBreakdown.total.toLocaleString()} PTS
                </span>
              </div>

              <h2 className="mt-3 text-[44px] font-black leading-[1.04] tracking-[0.04em] text-[#181A1F] xl:text-[52px]">
                {victory ? ui.runEnd.victoryTitle : ui.runEnd.defeatTitle}
              </h2>

              <div className="mt-3.5">{renderRankBanner(false)}</div>

              <p className="mt-3 text-[13.5px] font-semibold text-[#4A4F5A]">
                {victory
                  ? ui.runEnd.victoryBody(char.name)
                  : ui.runEnd.defeatBody(char.name, floorStr)}
              </p>
            </div>

            {renderStatGrid(false)}
            {renderPluginsRow(46)}
            {renderButtons('h-[50px]')}
          </div>
        </div>
        </FitStage>
      </div>
    );
  }

  // Mobile Portrait & Landscape
  return (
    <div
      data-screen="run-end"
      className="relative flex h-full min-h-0 w-full flex-1 flex-col overflow-hidden bg-[#F5EFE0] text-[#181A1F] select-none"
      style={{
        backgroundImage:
          'linear-gradient(to right, rgba(24,26,31,0.045) 1px, transparent 1px), linear-gradient(to bottom, rgba(24,26,31,0.045) 1px, transparent 1px)',
        backgroundSize: '32px 32px',
      }}
    >
      {backgroundDecor}
      <SettingsButton className="absolute right-3 top-3 z-30 h-8 w-8" iconSize={15} />

      <main className="relative z-10 min-h-0 w-full flex-1 overflow-hidden p-3">
        <FitStage
          enabled
          maxWidth={isCompactLandscape ? 820 : 420}
          className="min-h-0 flex-1"
        >
          {isCompactLandscape ? (
            <div className="flex w-full items-center gap-4 px-2">
              <div className="flex w-[34%] shrink-0 items-center justify-center">
                {renderCharacterStage('max-h-[260px]', '-mt-5 w-[180px]')}
              </div>
              <div className="flex min-w-0 flex-1 flex-col gap-2.5">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-mono-ui text-[9px] font-bold tracking-[0.14em] text-[#181A1F]">
                      EVAL ∞ // REPORT
                    </span>
                    <span className="h-[1px] flex-1 bg-[#181A1F]" />
                  </div>
                  <h2 className="mt-1 text-[24px] font-black leading-tight tracking-[0.04em] text-[#181A1F]">
                    {victory ? ui.runEnd.victoryTitle : ui.runEnd.defeatTitle}
                  </h2>
                  <div className="mt-1.5">{renderRankBanner(true)}</div>
                </div>
                {renderStatGrid(true)}
                {renderPluginsRow(34)}
                {renderButtons('h-10')}
              </div>
            </div>
          ) : (
            <div className="flex w-full flex-col gap-3.5 px-1">
              <div className="flex items-center gap-3">
                <div className="flex w-[118px] shrink-0 items-center justify-center">
                  {renderCharacterStage('max-h-[168px]', '-mt-4 w-[116px]')}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="font-mono-ui text-[9px] font-bold tracking-[0.14em] text-[#181A1F]">
                    EVAL ∞ // REPORT
                  </div>
                  <h2 className="mt-1 text-[24px] font-black leading-[1.08] tracking-[0.03em] text-[#181A1F]">
                    {victory ? ui.runEnd.victoryTitle : ui.runEnd.defeatTitle}
                  </h2>
                  <div className="mt-2">{renderRankBanner(true)}</div>
                  <p className="mt-2 text-[11px] font-semibold leading-snug text-[#4A4F5A]">
                    {victory
                      ? ui.runEnd.victoryBody(char.name)
                      : ui.runEnd.defeatBody(char.name, floorStr)}
                  </p>
                </div>
              </div>
              {renderStatGrid(true)}
              {renderPluginsRow(36)}
              {renderButtons('h-11')}
            </div>
          )}
        </FitStage>
      </main>
    </div>
  );
}
