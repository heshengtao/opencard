import { useEffect, useMemo, useState } from 'react';
import { ArrowLeft, Infinity as InfinityIcon, Trophy } from 'lucide-react';
import { CHARACTER_ORDER } from '../engine/data/characters';
import { getUnlockedStressLevel } from '../services/identity';
import {
  formatCountdown,
  getDailyChallengeConfig,
  getDailyDateString,
  getMsUntilNextDailyReset,
} from '../engine/modes';
import type { CardInstance } from '../engine/types';
import { useI18n } from '../i18n';
import type { IdentityState } from '../services/identity';
import {
  fetchLeaderboardSummary,
  type AuthUser,
  type LeaderboardSummaryResponse,
} from '../services/leaderboardApi';
import { getGuestIdentityKey } from '../services/identity';
import { assetUrl } from '../ui/assetUrl';
import { useViewportSize } from '../ui/useViewportSize';
import { ArkFrame } from './ArkShapes';
import { DeckModal } from './DeckModal';
import { FitStage } from './FitStage';
import { IdentityBar } from './IdentityBar';
import { SettingsButton } from './SettingsButton';

export function ModeSelectScreen({
  identity,
  authUser,
  githubOAuthEnabled,
  googleOAuthEnabled,
  onBack,
  onSelectStandard,
  onStartDaily,
  onSelectEndless,
  onOpenLeaderboard,
  onRerollGuest,
  onSelectHistoryCodename,
  onDeleteHistoryCodename,
  onLinkGithub,
  onLinkGoogle,
  onLogout,
}: {
  identity: IdentityState;
  authUser: AuthUser | null;
  githubOAuthEnabled: boolean;
  googleOAuthEnabled: boolean;
  onBack: () => void;
  onSelectStandard: () => void;
  onStartDaily: (dateStr: string) => void;
  onSelectEndless: () => void;
  onOpenLeaderboard: (mode: 'daily' | 'endless', date?: string) => void;
  onRerollGuest: () => void;
  onSelectHistoryCodename: (name: string) => void;
  onDeleteHistoryCodename?: (name: string) => void;
  onLinkGithub: () => void;
  onLinkGoogle: () => void;
  onLogout: () => void;
}) {
  const { ui, tCharacter, tRelic } = useI18n();
  const { isCompact, isCompactLandscape } = useViewportSize();
  const [todayDate, setTodayDate] = useState(() => getDailyDateString());
  const [resetMs, setResetMs] = useState(() => getMsUntilNextDailyReset());
  const [summary, setSummary] = useState<LeaderboardSummaryResponse | null>(null);
  const [showDailyDeck, setShowDailyDeck] = useState(false);

  const dailyCfg = useMemo(() => getDailyChallengeConfig(todayDate), [todayDate]);
  const dailyChar = tCharacter(dailyCfg.characterId);
  const dailyRelic = tRelic(dailyCfg.startingRelicId);
  const deepseekChar = tCharacter('deepseek');

  const playableCount = CHARACTER_ORDER.filter((id) => tCharacter(id).playable).length;
  const totalRoster = CHARACTER_ORDER.length;

  useEffect(() => {
    const timer = window.setInterval(() => {
      const nextDate = getDailyDateString();
      if (nextDate !== todayDate) setTodayDate(nextDate);
      setResetMs(getMsUntilNextDailyReset());
    }, 1000);
    return () => window.clearInterval(timer);
  }, [todayDate]);

  useEffect(() => {
    let active = true;
    fetchLeaderboardSummary(todayDate, authUser ? undefined : getGuestIdentityKey(identity)).then(
      (res) => {
        if (active && res) setSummary(res);
      }
    );
    return () => {
      active = false;
    };
  }, [todayDate, authUser, identity.guestToken, identity.activeCodename]);

  const dailyDeckInstances: CardInstance[] = useMemo(
    () =>
      dailyCfg.startingDeckIds.map((defId, i) => ({
        uid: `daily_preview_${i}`,
        defId,
        upgraded: false,
      })),
    [dailyCfg.startingDeckIds]
  );

  const localDailyBest = identity.localStats.dailyBests[todayDate];
  const myDailyScore = Math.max(summary?.myDailyBest?.score ?? 0, localDailyBest?.score ?? 0);
  const dailyTotal = summary?.dailyTotal ?? 0;
  const dailyClears = summary?.dailyClears ?? 0;
  const dailyClearRate = dailyTotal > 0 ? Math.round((dailyClears / dailyTotal) * 100) : 0;

  const endlessRemote = summary?.myEndlessBest;
  const endlessLocal = identity.localStats.endlessBest;
  const bestEndless =
    endlessRemote && endlessLocal
      ? endlessRemote.score >= endlessLocal.score
        ? endlessRemote
        : endlessLocal
      : endlessRemote ?? endlessLocal ?? null;

  const portraitMode = isCompact && !isCompactLandscape;

  return (
    <div
      data-screen="mode-select"
      className="relative flex h-full min-h-0 w-full flex-1 flex-col overflow-hidden bg-[#F5EFE0] text-[#181A1F] select-none"
      style={{
        backgroundImage:
          'linear-gradient(to right, rgba(24,26,31,0.055) 1px, transparent 1px), linear-gradient(to bottom, rgba(24,26,31,0.055) 1px, transparent 1px)',
        backgroundSize: '32px 32px',
      }}
    >
      {/* Arknights corner planes */}
      <div
        aria-hidden="true"
        className={`pointer-events-none absolute left-0 bg-[#383C45] ${
          portraitMode ? 'top-[48px] h-[26px] w-[26px]' : 'top-[56px] h-[96px] w-[96px]'
        }`}
        style={{ clipPath: 'polygon(0 0, 100% 0, 0 100%)' }}
      />
      {!portraitMode && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute left-0 top-[152px] h-[18px] w-[42px] bg-[#F0BE00]"
          style={{ clipPath: 'polygon(0 0, 100% 0, 0 100%)' }}
        />
      )}
      <div
        aria-hidden="true"
        className={`pointer-events-none absolute bottom-0 right-0 bg-[#F0BE00] ${
          portraitMode ? 'h-[64px] w-[64px]' : 'h-[144px] w-[144px]'
        }`}
        style={{ clipPath: 'polygon(100% 0, 100% 100%, 0 100%)' }}
      />

      {!portraitMode && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute right-9 top-[72px] select-none font-display text-[120px] font-bold leading-none tracking-[0.04em] text-transparent"
          style={{ WebkitTextStroke: '2px rgba(24,26,31,0.08)' }}
        >
          MODE // 03
        </div>
      )}

      {/* Top Bar */}
      <header
        className={`relative z-30 flex shrink-0 items-center justify-between border-b-[1.5px] border-[#181A1F] bg-[#F5EFE0]/92 ${
          portraitMode ? 'h-[48px] px-3' : 'h-[56px] px-7'
        }`}
      >
        <div className="flex items-center gap-3 sm:gap-4">
          <button
            type="button"
            onClick={onBack}
            className="touch-safe-button cursor-pointer transition-transform duration-150 hover:-translate-x-0.5"
          >
            <ArkFrame
              chamfer={{ tl: 7, tr: 3, br: 7, bl: 3 }}
              fill="#1D2026"
              stroke="#181A1F"
              strokeWidth={1.3}
              className={portraitMode ? 'h-[30px]' : 'h-[36px]'}
            >
              <span
                className={`flex items-center gap-1.5 font-extrabold tracking-[0.08em] text-[#FFFDF8] ${
                  portraitMode ? 'px-2.5 text-[11px]' : 'px-4 text-[12px]'
                }`}
              >
                <ArrowLeft size={portraitMode ? 12 : 14} className="text-[#F0BE00]" />
                <span>{ui.common.back}</span>
              </span>
            </ArkFrame>
          </button>

          {!portraitMode && (
            <div className="flex items-center gap-2.5">
              <span className="inline-block h-5 w-1 bg-[#F0BE00]" />
              <span className="font-mono-ui text-[12px] font-bold tracking-[0.18em] text-[#475569]">
                MODE SELECT
              </span>
              <span className="font-bold text-[#94A3B8]">//</span>
              <span className="text-[15px] font-black tracking-[0.08em] text-[#181A1F]">
                {ui.modeSelect.topTitle}
              </span>
            </div>
          )}
        </div>

        <div className="flex shrink-0 items-center gap-2">
          <IdentityBar
            identity={identity}
            authUser={authUser}
            githubOAuthEnabled={githubOAuthEnabled}
            googleOAuthEnabled={googleOAuthEnabled}
            compact={portraitMode}
            onRerollGuest={onRerollGuest}
            onSelectHistoryCodename={onSelectHistoryCodename}
            onDeleteHistoryCodename={onDeleteHistoryCodename}
            onLinkGithub={onLinkGithub}
            onLinkGoogle={onLinkGoogle}
            onLogout={onLogout}
          />
          <SettingsButton
            className={portraitMode ? 'h-[30px] w-[30px]' : 'h-[32px] w-[32px]'}
          />
        </div>
      </header>

      {/* Main Content */}
      {portraitMode ? (
        <main className="relative z-10 flex min-h-0 flex-1 flex-col overflow-y-auto px-3.5 py-3">
          <div className="mx-auto flex w-full max-w-[420px] flex-1 flex-col justify-center gap-3">
            <div className="flex items-center justify-between px-0.5">
              <div className="flex items-center gap-1.5">
                <svg width="8" height="8" viewBox="0 0 10 10" aria-hidden="true">
                  <polygon points="0,0 10,5 0,10" fill="#F0BE00" />
                </svg>
                <span className="text-[14px] font-black tracking-[0.06em] text-[#181A1F]">
                  {ui.modeSelect.topTitle}
                </span>
              </div>
              <span className="font-mono-ui text-[9.5px] font-bold text-[#64748B]">
                MODE // 03
              </span>
            </div>

            {/* 01 STANDARD */}
            <ArkFrame
              chamfer={{ tl: 12, tr: 4, br: 16, bl: 4 }}
              fill="#FFFDF8"
              stroke="#181A1F"
              strokeWidth={1.8}
              strokeOnTop
              className="w-full"
            >
              <div className="flex h-full w-full flex-col">
              <div className="relative h-1 w-full bg-[#1D2026]">
                <span className="absolute left-0 top-0 h-1 w-16 bg-[#F0BE00]" />
              </div>
              <div className="p-3">
                <div className="mb-2 flex items-center justify-between">
                  <div className="flex items-center gap-2.5">
                    <div
                      className="h-11 w-11 shrink-0 overflow-hidden bg-[#1D2026]"
                      style={{
                        clipPath:
                          'polygon(6px 0,100% 0,100% calc(100% - 6px),calc(100% - 6px) 100%,0 100%,0 6px)',
                      }}
                    >
                      <img
                        src={assetUrl(deepseekChar.sprites?.portrait ?? deepseekChar.sprite)}
                        alt={deepseekChar.name}
                        className="h-full w-full object-cover object-[50%_12%]"
                      />
                    </div>
                    <div>
                      <div className="font-mono-ui text-[9px] font-bold text-[#64748B]">
                        01 // STANDARD
                      </div>
                      <div className="text-[19px] font-black leading-tight text-[#181A1F]">
                        {ui.modeSelect.stdTitle}
                      </div>
                    </div>
                  </div>
                  <span className="font-mono-ui bg-[#1D2026] px-1.5 py-0.5 text-[9px] font-bold text-[#F0BE00]">
                    3 ACT
                  </span>
                </div>
                <div className="mb-2.5 flex flex-wrap gap-1.5 text-[10px] font-bold text-[#181A1F]">
                  <span className="border border-[#CBD5E1] bg-[#F5EFE0] px-1.5 py-0.5">15 F/ACT</span>
                  <span className="border border-[#CBD5E1] bg-[#F5EFE0] px-1.5 py-0.5">
                    {ui.modeSelect.stdUnlocked} {playableCount}/{totalRoster}
                  </span>
                  <span className="border border-[#CBD5E1] bg-[#F5EFE0] px-1.5 py-0.5">
                    {ui.modeSelect.stdCleared} {identity.localStats.standardClears}
                  </span>
                  <span className="border border-[#181A1F] bg-[#181A1F] px-1.5 py-0.5 font-mono-ui text-[#F0BE00]">
                    压测 Lv.0~{getUnlockedStressLevel(identity)}
                  </span>
                </div>
                <button
                  type="button"
                  data-mode-standard=""
                  onClick={onSelectStandard}
                  className="touch-safe-button w-full cursor-pointer"
                >
                  <ArkFrame
                    chamfer={{ tl: 6, tr: 3, br: 10, bl: 3 }}
                    fill="#1D2026"
                    stroke="#181A1F"
                    strokeWidth={1.4}
                    cornerAccent="yellow-br"
                    className="h-[38px] w-full"
                  >
                    <span className="flex items-center justify-center gap-2 text-[12.5px] font-black tracking-[0.08em] text-[#FFFDF8]">
                      <span>{ui.modeSelect.stdCta}</span>
                      <span className="text-[#F0BE00]">→</span>
                    </span>
                  </ArkFrame>
                </button>
              </div>
              </div>
            </ArkFrame>

            {/* 02 DAILY */}
            <ArkFrame
              chamfer={{ tl: 14, tr: 5, br: 18, bl: 5 }}
              fill="#FFFDF8"
              stroke="#181A1F"
              strokeWidth={2}
              strokeOnTop
              shadow="drop-shadow(0 10px 20px rgba(37,99,235,0.18))"
              className="w-full"
            >
              <div className="flex h-full w-full flex-col">
              <div className="flex items-center justify-between bg-[#2563EB] px-3.5 py-1.5 text-[#FFFDF8]">
                <span className="font-mono-ui text-[9.5px] font-bold">◆ {todayDate} (UTC+8)</span>
                <span className="font-mono-ui bg-[#1D2026] px-1.5 py-0.5 text-[9.5px] font-bold text-[#F0BE00]">
                  {ui.modeSelect.dailyResetPrefix} {formatCountdown(resetMs)}
                </span>
              </div>
              <div className="p-3">
                <div className="mb-2 flex items-baseline justify-between">
                  <div>
                    <div className="font-mono-ui text-[9px] font-bold text-[#2563EB]">
                      02 // DAILY BENCHMARK
                    </div>
                    <div className="text-[21px] font-black leading-tight text-[#181A1F]">
                      {ui.modeSelect.dailyTitle}
                    </div>
                  </div>
                  <span className="font-mono-ui text-[9.5px] font-bold text-[#64748B]">
                    {dailyCfg.seedLabel}
                  </span>
                </div>

                <div className="mb-2.5 grid grid-cols-3 gap-2 border border-[#2563EB] bg-[#F5EFE0] p-2">
                  <div className="flex items-center gap-1.5 min-w-0">
                    <img
                      src={assetUrl(dailyChar.sprites?.portrait ?? dailyChar.sprite)}
                      alt={dailyChar.name}
                      className="h-7 w-7 shrink-0 bg-[#1D2026] object-cover object-[50%_10%]"
                    />
                    <div className="min-w-0">
                      <div className="text-[8.5px] font-bold text-[#64748B]">
                        {ui.modeSelect.dailyCharLabel}
                      </div>
                      <div className="truncate text-[9.5px] font-black text-[#181A1F]">
                        {dailyChar.name.replace(' 娘', '')}
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5 border-l border-[#CBD5E1] pl-1.5 min-w-0">
                    <img
                      src={assetUrl(`/assets/relics/${dailyCfg.startingRelicId}.webp`)}
                      alt={dailyRelic.name}
                      className="h-7 w-7 shrink-0 object-contain"
                    />
                    <div className="min-w-0">
                      <div className="text-[8.5px] font-bold text-[#64748B]">
                        {ui.modeSelect.dailyRelicLabel}
                      </div>
                      <div className="truncate text-[9.5px] font-black text-[#181A1F]">
                        {dailyRelic.name}
                      </div>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setShowDailyDeck(true)}
                    className="flex cursor-pointer items-center gap-1.5 border-l border-[#CBD5E1] pl-1.5 text-left min-w-0"
                  >
                    <img
                      src={assetUrl('/assets/cards/art/ds_chain_epiphany.webp')}
                      alt="deck"
                      className="h-7 w-7 shrink-0 object-cover"
                    />
                    <div className="min-w-0">
                      <div className="text-[8.5px] font-bold text-[#64748B]">
                        {ui.modeSelect.dailyDeckLabel}
                      </div>
                      <div className="truncate text-[9.5px] font-black text-[#2563EB] underline">
                        {dailyCfg.startingDeckIds.length} 张
                      </div>
                    </div>
                  </button>
                </div>

                <div className="mb-2.5 flex items-center justify-between text-[10.5px] font-bold text-[#475569]">
                  <span>
                    {ui.modeSelect.dailyParticipants}{' '}
                    <strong className="font-mono-ui text-[#181A1F]">{dailyTotal}</strong>
                  </span>
                  <span>
                    {ui.modeSelect.dailyClearRate}{' '}
                    <strong className="font-mono-ui text-[#0D9488]">{dailyClearRate}%</strong>
                  </span>
                  <span>
                    {ui.modeSelect.dailyMyBest}{' '}
                    <strong className="font-mono-ui text-[#2563EB]">
                      {myDailyScore > 0 ? myDailyScore.toLocaleString() : '—'}
                    </strong>
                  </span>
                </div>

                <div className="grid grid-cols-[1fr_1.35fr] gap-2">
                  <button
                    type="button"
                    data-mode-daily-rank=""
                    onClick={() => onOpenLeaderboard('daily', todayDate)}
                    className="touch-safe-button cursor-pointer"
                  >
                    <ArkFrame
                      chamfer={{ tl: 4, tr: 6, br: 4, bl: 8 }}
                      fill="#FFFDF8"
                      stroke="#181A1F"
                      strokeWidth={1.4}
                      className="h-[40px] w-full"
                    >
                      <span className="flex items-center justify-center gap-1.5 whitespace-nowrap text-[12px] font-black text-[#181A1F]">
                        <Trophy size={13} className="shrink-0 text-[#2563EB]" />
                        <span>{ui.modeSelect.dailyBoardCta}</span>
                      </span>
                    </ArkFrame>
                  </button>
                  <button
                    type="button"
                    data-mode-daily-start=""
                    onClick={() => onStartDaily(todayDate)}
                    className="touch-safe-button cursor-pointer"
                  >
                    <ArkFrame
                      chamfer={{ tl: 6, tr: 3, br: 10, bl: 3 }}
                      fill="#1D2026"
                      stroke="#181A1F"
                      strokeWidth={1.4}
                      cornerAccent="yellow-br"
                      className="h-[40px] w-full"
                    >
                      <span className="flex items-center justify-center gap-1.5 whitespace-nowrap text-[12.5px] font-black tracking-[0.06em] text-[#FFFDF8]">
                        <span>{ui.modeSelect.dailyStartCta}</span>
                        <span className="text-[#F0BE00]">→</span>
                      </span>
                    </ArkFrame>
                  </button>
                </div>
              </div>
              </div>
            </ArkFrame>

            {/* 03 ENDLESS */}
            <ArkFrame
              chamfer={{ tl: 12, tr: 4, br: 16, bl: 4 }}
              fill="#FFFDF8"
              stroke="#181A1F"
              strokeWidth={1.8}
              strokeOnTop
              className="w-full"
            >
              <div className="flex h-full w-full flex-col">
              <div className="relative h-1 w-full bg-[#1D2026]">
                <span className="absolute left-0 top-0 h-1 w-20 bg-[#E04832]" />
              </div>
              <div className="p-3">
                <div className="mb-2 flex items-center justify-between">
                  <div>
                    <div className="font-mono-ui text-[9px] font-bold text-[#E04832]">
                      03 // ENDLESS STRESS
                    </div>
                    <div className="text-[19px] font-black leading-tight text-[#181A1F]">
                      {ui.modeSelect.endlessTitle}
                    </div>
                  </div>
                  <span className="font-mono-ui flex items-center gap-1 bg-[#E04832] px-1.5 py-0.5 text-[9px] font-bold text-[#FFFDF8]">
                    <InfinityIcon size={11} /> LOOP ∞
                  </span>
                </div>
                <div className="mb-2 flex items-center justify-between border border-[#FCA5A5] bg-[#FEF2F2] px-2.5 py-1.5 text-[10px] font-extrabold">
                  <span className="text-[#181A1F]">ACT 4+ LOOP</span>
                  <span className="font-mono-ui text-[#E04832]">HP +40% · ATK +20%</span>
                </div>
                <div className="mb-2.5 flex items-center justify-between text-[10.5px] font-bold text-[#475569]">
                  <span>
                    {ui.modeSelect.endlessBestLabel}{' '}
                    <strong className="font-mono-ui text-[#181A1F]">
                      {bestEndless
                        ? `L${bestEndless.loopNum}·A${bestEndless.actNum}·F${bestEndless.floorNum}`
                        : '—'}
                    </strong>
                  </span>
                  <span className="font-mono-ui font-extrabold text-[#E04832]">
                    {bestEndless ? bestEndless.score.toLocaleString() : '—'}
                  </span>
                </div>
                <div className="grid grid-cols-[1fr_1.35fr] gap-2">
                  <button
                    type="button"
                    data-mode-endless-rank=""
                    onClick={() => onOpenLeaderboard('endless')}
                    className="touch-safe-button cursor-pointer"
                  >
                    <ArkFrame
                      chamfer={{ tl: 4, tr: 6, br: 4, bl: 8 }}
                      fill="#FFFDF8"
                      stroke="#181A1F"
                      strokeWidth={1.4}
                      className="h-[38px] w-full"
                    >
                      <span className="flex items-center justify-center gap-1.5 whitespace-nowrap text-[12px] font-black text-[#181A1F]">
                        <Trophy size={13} className="shrink-0 text-[#E04832]" />
                        <span>{ui.modeSelect.endlessBoardCta}</span>
                      </span>
                    </ArkFrame>
                  </button>
                  <button
                    type="button"
                    data-mode-endless-start=""
                    onClick={onSelectEndless}
                    className="touch-safe-button cursor-pointer"
                  >
                    <ArkFrame
                      chamfer={{ tl: 6, tr: 3, br: 10, bl: 3 }}
                      fill="#1D2026"
                      stroke="#181A1F"
                      strokeWidth={1.4}
                      className="h-[38px] w-full"
                    >
                      <span className="relative flex h-full w-full items-center justify-center gap-1.5 whitespace-nowrap text-[12px] font-black text-[#FFFDF8]">
                        <span>{ui.modeSelect.endlessStartCta}</span>
                        <span className="text-[#E04832]">→</span>
                        <span
                          aria-hidden="true"
                          className="absolute bottom-0 right-0 h-2.5 w-2.5 bg-[#E04832]"
                          style={{ clipPath: 'polygon(100% 0, 100% 100%, 0 100%)' }}
                        />
                      </span>
                    </ArkFrame>
                  </button>
                </div>
              </div>
              </div>
            </ArkFrame>

            <div className="font-mono-ui pt-1 text-[9px] font-bold text-[#475569]">
              {ui.modeSelect.protocolFooter}
            </div>
          </div>
        </main>
      ) : (
        <main className="relative z-10 min-h-0 flex-1 overflow-hidden">
          <FitStage enabled minWidth={1120} maxWidth={1280} className="h-full min-h-0 w-full">
            <div className="flex w-full flex-col px-10 py-5">
              {/* Subheader cue */}
              <div className="mb-5 flex w-full items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <svg width="10" height="10" viewBox="0 0 10 10" aria-hidden="true">
                    <polygon points="0,0 10,5 0,10" fill="#F0BE00" />
                  </svg>
                  <span className="text-[13px] font-extrabold tracking-[0.06em] text-[#181A1F]">
                    {ui.modeSelect.subHeader}
                  </span>
                  <span className="font-mono-ui text-[11px] font-semibold tracking-[0.14em] text-[#64748B]">
                    {ui.modeSelect.subHeaderEn}
                  </span>
                </div>
                <div className="flex items-center gap-1.5">
                  <span className="h-1 w-5 bg-[#181A1F]" />
                  <span className="h-1 w-5 bg-[#2563EB]" />
                  <span className="h-1 w-5 bg-[#E04832]" />
                  <span className="h-1 w-2.5 bg-[#F0BE00]" />
                </div>
              </div>

              {/* 3-Column Grid */}
              <div className="grid w-full grid-cols-[1fr_1.08fr_1fr] items-end gap-6">
                {/* CARD 01: STANDARD EVAL */}
                <ArkFrame
                  chamfer={{ tl: 16, tr: 6, br: 24, bl: 6 }}
                  fill="#FFFDF8"
                  stroke="#181A1F"
                  strokeWidth={2}
                  strokeOnTop
                  shadow="drop-shadow(0 12px 24px rgba(24,26,31,0.12))"
                  className="min-h-[472px] w-full"
                >
                  <div className="flex h-full w-full flex-col">
                  <div className="relative h-1.5 w-full bg-[#1D2026]">
                    <span className="absolute left-0 top-0 h-1.5 w-[88px] bg-[#F0BE00]" />
                  </div>
                  <div className="flex flex-1 flex-col p-6">
                    <div className="mb-3.5 flex items-start justify-between">
                      <div>
                        <div className="font-mono-ui mb-1 text-[11px] font-bold tracking-[0.16em] text-[#64748B]">
                          01 // STANDARD EVAL
                        </div>
                        <div className="text-[28px] font-black leading-[1.1] tracking-[0.06em] text-[#181A1F]">
                          {ui.modeSelect.stdTitle}
                        </div>
                      </div>
                      <span className="font-mono-ui bg-[#1D2026] px-2.5 py-1 text-[10px] font-bold text-[#F0BE00]">
                        {ui.modeSelect.stdTag}
                      </span>
                    </div>

                    <p className="mb-4 text-[13px] font-medium leading-[1.6] text-[#334155]">
                      {ui.modeSelect.stdDesc}
                    </p>

                    <ArkFrame
                      chamfer={{ tl: 8, tr: 4, br: 12, bl: 4 }}
                      fill="#F5EFE0"
                      stroke="#CBD5E1"
                      strokeWidth={1.2}
                      className="mb-4 w-full"
                    >
                      <div className="flex w-full items-center gap-3.5 p-3">
                        <div
                          className="h-[68px] w-[68px] shrink-0 overflow-hidden bg-[#1D2026]"
                          style={{
                            clipPath:
                              'polygon(10px 0,100% 0,100% calc(100% - 10px),calc(100% - 10px) 100%,0 100%,0 10px)',
                          }}
                        >
                          <img
                            src={assetUrl(deepseekChar.sprites?.portrait ?? deepseekChar.sprite)}
                            alt={deepseekChar.name}
                            className="h-full w-full object-cover object-[50%_12%]"
                          />
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="font-mono-ui mb-1.5 text-[10px] font-bold text-[#64748B]">
                            DEFAULT PROTOCOL
                          </div>
                          <div className="flex flex-wrap gap-1.5 text-[11px] font-bold text-[#181A1F]">
                            <span className="border border-[#94A3B8] bg-[#FFFDF8] px-1.5 py-0.5">
                              3 ACT · 15 F
                            </span>
                            <span className="border border-[#94A3B8] bg-[#FFFDF8] px-1.5 py-0.5">
                              FREE MODEL
                            </span>
                            <span className="border border-[#94A3B8] bg-[#FFFDF8] px-1.5 py-0.5">
                              FREE BUILD
                            </span>
                            <span className="border border-[#181A1F] bg-[#181A1F] px-1.5 py-0.5 font-mono-ui text-[#F0BE00]">
                              压测 Lv.0~{getUnlockedStressLevel(identity)}
                            </span>
                          </div>
                        </div>
                      </div>
                    </ArkFrame>

                    <div className="mb-5 grid grid-cols-2 gap-2 border-y border-dashed border-[#CBD5E1] py-3">
                      <div>
                        <div className="font-mono-ui text-[10px] font-bold text-[#64748B]">
                          {ui.modeSelect.stdCleared}
                        </div>
                        <div className="font-mono-ui mt-0.5 text-[18px] font-bold text-[#181A1F]">
                          {identity.localStats.standardClears}
                        </div>
                      </div>
                      <div className="border-l border-[#CBD5E1] pl-3">
                        <div className="font-mono-ui text-[10px] font-bold text-[#64748B]">
                          {ui.modeSelect.stdUnlocked}
                        </div>
                        <div className="font-mono-ui mt-0.5 text-[18px] font-bold text-[#181A1F]">
                          {String(playableCount).padStart(2, '0')}{' '}
                          <span className="text-[11px] text-[#64748B]">/ {totalRoster}</span>
                        </div>
                      </div>
                    </div>

                    <button
                      type="button"
                      data-mode-standard=""
                      onClick={onSelectStandard}
                      className="group mt-auto w-full cursor-pointer transition-transform duration-150 hover:-translate-y-0.5"
                    >
                      <ArkFrame
                        chamfer={{ tl: 8, tr: 4, br: 14, bl: 4 }}
                        fill="#1D2026"
                        stroke="#181A1F"
                        strokeWidth={1.6}
                        cornerAccent="yellow-br"
                        className="h-[48px] w-full"
                      >
                        <span className="flex items-center justify-center gap-2.5 text-[14px] font-black tracking-[0.1em] text-[#FFFDF8]">
                          <span>{ui.modeSelect.stdCta}</span>
                          <span className="text-[#F0BE00] transition-transform group-hover:translate-x-1">
                            →
                          </span>
                        </span>
                      </ArkFrame>
                    </button>
                  </div>
                  </div>
                </ArkFrame>

                {/* CARD 02: DAILY BENCHMARK (FEATURED CENTER) */}
                <ArkFrame
                  chamfer={{ tl: 18, tr: 6, br: 26, bl: 6 }}
                  fill="#FFFDF8"
                  stroke="#181A1F"
                  strokeWidth={2.4}
                  strokeOnTop
                  shadow="drop-shadow(0 18px 34px rgba(37,99,235,0.22))"
                  className="min-h-[500px] w-full"
                >
                  <div className="flex h-full w-full flex-col">
                  <div className="flex items-center justify-between bg-[#2563EB] px-6 py-3 text-[#FFFDF8]">
                    <div className="flex items-center gap-2">
                      <span className="inline-block h-1.5 w-1.5 rotate-45 bg-[#F0BE00]" />
                      <span className="font-mono-ui text-[11px] font-bold tracking-[0.14em]">
                        TODAY · {todayDate} (UTC+8)
                      </span>
                    </div>
                    <span className="font-mono-ui bg-[#1D2026] px-2.5 py-0.5 text-[11px] font-bold text-[#F0BE00]">
                      {ui.modeSelect.dailyResetPrefix} {formatCountdown(resetMs)}
                    </span>
                  </div>

                  <div className="flex flex-1 flex-col p-6 pt-5">
                    <div className="mb-2.5 flex items-start justify-between">
                      <div>
                        <div className="font-mono-ui mb-1 text-[11px] font-bold tracking-[0.16em] text-[#2563EB]">
                          02 // DAILY BENCHMARK
                        </div>
                        <div className="text-[31px] font-black leading-[1.1] tracking-[0.06em] text-[#181A1F]">
                          {ui.modeSelect.dailyTitle}
                        </div>
                      </div>
                      <div className="text-right">
                        <span className="font-mono-ui mb-1 inline-block bg-[#F0BE00] px-2 py-0.5 text-[10px] font-black text-[#181A1F]">
                          GLOBAL RANK
                        </span>
                        <div className="font-mono-ui text-[11px] font-bold text-[#64748B]">
                          SEED {dailyCfg.seedLabel}
                        </div>
                      </div>
                    </div>

                    <p className="mb-3.5 text-[13px] font-medium leading-[1.55] text-[#334155]">
                      {ui.modeSelect.dailyDesc}
                    </p>

                    {/* Fixed Seeded Loadout */}
                    <ArkFrame
                      chamfer={{ tl: 10, tr: 4, br: 14, bl: 4 }}
                      fill="#F5EFE0"
                      stroke="#2563EB"
                      strokeWidth={1.4}
                      className="mb-3.5 w-full"
                    >
                      <div className="w-full p-3">
                        <div className="mb-2.5 flex items-center justify-between">
                          <span className="font-mono-ui text-[10px] font-extrabold tracking-[0.12em] text-[#2563EB]">
                            {ui.modeSelect.dailyLoadoutLabel}
                          </span>
                          <span className="font-mono-ui text-[10px] font-bold text-[#64748B]">
                            SAME SEED
                          </span>
                        </div>
                        <div className="grid grid-cols-3 gap-2">
                          <div className="flex min-w-0 flex-col items-center gap-1.5 border border-[#CBD5E1] bg-[#FFFDF8] p-2">
                            <div
                              className="h-[46px] w-[46px] overflow-hidden bg-[#1D2026]"
                              style={{
                                clipPath:
                                  'polygon(6px 0,100% 0,100% calc(100% - 6px),calc(100% - 6px) 100%,0 100%,0 6px)',
                              }}
                            >
                              <img
                                src={assetUrl(dailyChar.sprites?.portrait ?? dailyChar.sprite)}
                                alt={dailyChar.name}
                                className="h-full w-full object-cover object-[50%_12%]"
                              />
                            </div>
                            <span className="text-[10px] font-bold text-[#64748B]">
                              {ui.modeSelect.dailyCharLabel}
                            </span>
                            <span className="w-full truncate text-center text-[11px] font-black text-[#181A1F]">
                              {dailyChar.name}
                            </span>
                          </div>
                          <div className="flex min-w-0 flex-col items-center gap-1.5 border border-[#CBD5E1] bg-[#FFFDF8] p-2">
                            <div
                              className="flex h-[46px] w-[46px] items-center justify-center border border-[#94A3B8] bg-[#F5EFE0]"
                              style={{
                                clipPath:
                                  'polygon(6px 0,100% 0,100% calc(100% - 6px),calc(100% - 6px) 100%,0 100%,0 6px)',
                              }}
                              title={dailyRelic.description}
                            >
                              <img
                                src={assetUrl(`/assets/relics/${dailyCfg.startingRelicId}.webp`)}
                                alt={dailyRelic.name}
                                className="h-[40px] w-[40px] object-contain"
                              />
                            </div>
                            <span className="text-[10px] font-bold text-[#64748B]">
                              {ui.modeSelect.dailyRelicLabel}
                            </span>
                            <span
                              title={dailyRelic.name}
                              className="w-full truncate text-center text-[11px] font-black text-[#181A1F]"
                            >
                              {dailyRelic.name}
                            </span>
                          </div>
                          <button
                            type="button"
                            onClick={() => setShowDailyDeck(true)}
                            className="flex min-w-0 cursor-pointer flex-col items-center gap-1.5 border border-[#CBD5E1] bg-[#FFFDF8] p-2 transition-colors hover:border-[#2563EB]"
                          >
                            <div
                              className="relative h-[46px] w-[46px] overflow-hidden bg-[#1D2026]"
                              style={{
                                clipPath:
                                  'polygon(6px 0,100% 0,100% calc(100% - 6px),calc(100% - 6px) 100%,0 100%,0 6px)',
                              }}
                            >
                              <img
                                src={assetUrl('/assets/cards/art/ds_chain_epiphany.webp')}
                                alt="deck"
                                className="h-full w-full object-cover"
                              />
                              <span className="font-mono-ui absolute bottom-0.5 right-0.5 bg-[#F0BE00] px-1 text-[9px] font-black text-[#181A1F]">
                                {dailyCfg.startingDeckIds.length}
                              </span>
                            </div>
                            <span className="text-[10px] font-bold text-[#64748B]">
                              {ui.modeSelect.dailyDeckLabel}
                            </span>
                            <span className="w-full truncate text-center text-[11px] font-black text-[#2563EB] underline decoration-dotted">
                              {ui.modeSelect.dailyDeckValue(dailyCfg.startingDeckIds.length)}
                            </span>
                          </button>
                        </div>
                      </div>
                    </ArkFrame>

                    <div className="mb-5 grid grid-cols-[1fr_1fr_1.2fr] gap-2 border-y border-dashed border-[#CBD5E1] py-2.5">
                      <div>
                        <div className="font-mono-ui text-[10px] font-bold text-[#64748B]">
                          {ui.modeSelect.dailyParticipants}
                        </div>
                        <div className="font-mono-ui mt-0.5 text-[17px] font-bold text-[#181A1F]">
                          {dailyTotal}
                        </div>
                      </div>
                      <div className="border-l border-[#CBD5E1] pl-2.5">
                        <div className="font-mono-ui text-[10px] font-bold text-[#64748B]">
                          {ui.modeSelect.dailyClearRate}
                        </div>
                        <div className="font-mono-ui mt-0.5 text-[17px] font-bold text-[#0D9488]">
                          {dailyClearRate}%
                        </div>
                      </div>
                      <div className="border-l border-[#CBD5E1] pl-2.5">
                        <div className="font-mono-ui text-[10px] font-bold text-[#2563EB]">
                          {ui.modeSelect.dailyMyBest}
                        </div>
                        <div className="font-mono-ui mt-0.5 text-[17px] font-extrabold text-[#181A1F]">
                          {myDailyScore > 0 ? myDailyScore.toLocaleString() : '—'}
                        </div>
                      </div>
                    </div>

                    <div className="mt-auto grid grid-cols-[1.55fr_1fr] gap-2.5">
                      <button
                        type="button"
                        data-mode-daily-start=""
                        onClick={() => onStartDaily(todayDate)}
                        className="group cursor-pointer transition-transform duration-150 hover:-translate-y-0.5"
                      >
                        <ArkFrame
                          chamfer={{ tl: 8, tr: 4, br: 14, bl: 4 }}
                          fill="#1D2026"
                          stroke="#181A1F"
                          strokeWidth={1.6}
                          cornerAccent="yellow-br"
                          className="h-[48px] w-full"
                        >
                          <span className="flex items-center justify-center gap-2 whitespace-nowrap text-[14px] font-black tracking-[0.08em] text-[#FFFDF8]">
                            <span>{ui.modeSelect.dailyStartCta}</span>
                            <span className="text-[#F0BE00] transition-transform group-hover:translate-x-1">
                              →
                            </span>
                          </span>
                        </ArkFrame>
                      </button>
                      <button
                        type="button"
                        data-mode-daily-rank=""
                        onClick={() => onOpenLeaderboard('daily', todayDate)}
                        className="cursor-pointer transition-transform duration-150 hover:-translate-y-0.5"
                      >
                        <ArkFrame
                          chamfer={{ tl: 4, tr: 8, br: 4, bl: 10 }}
                          fill="#FFFDF8"
                          stroke="#181A1F"
                          strokeWidth={1.5}
                          className="h-[48px] w-full"
                        >
                          <span className="flex items-center justify-center gap-1.5 whitespace-nowrap text-[13px] font-black text-[#181A1F]">
                            <Trophy size={14} className="shrink-0 text-[#2563EB]" />
                            <span>{ui.modeSelect.dailyBoardCta}</span>
                          </span>
                        </ArkFrame>
                      </button>
                    </div>
                  </div>
                  </div>
                </ArkFrame>

                {/* CARD 03: ENDLESS STRESS */}
                <ArkFrame
                  chamfer={{ tl: 16, tr: 6, br: 24, bl: 6 }}
                  fill="#FFFDF8"
                  stroke="#181A1F"
                  strokeWidth={2}
                  strokeOnTop
                  shadow="drop-shadow(0 12px 24px rgba(24,26,31,0.12))"
                  className="min-h-[472px] w-full"
                >
                  <div className="flex h-full w-full flex-col">
                  <div className="relative h-1.5 w-full bg-[#1D2026]">
                    <span className="absolute left-0 top-0 h-1.5 w-[110px] bg-[#E04832]" />
                  </div>
                  <div className="flex flex-1 flex-col p-6">
                    <div className="mb-3.5 flex items-start justify-between">
                      <div>
                        <div className="font-mono-ui mb-1 text-[11px] font-bold tracking-[0.16em] text-[#E04832]">
                          03 // ENDLESS STRESS
                        </div>
                        <div className="text-[28px] font-black leading-[1.1] tracking-[0.06em] text-[#181A1F]">
                          {ui.modeSelect.endlessTitle}
                        </div>
                      </div>
                      <span className="font-mono-ui flex items-center gap-1 bg-[#E04832] px-2.5 py-1 text-[10px] font-extrabold text-[#FFFDF8]">
                        <InfinityIcon size={12} /> LOOP ∞
                      </span>
                    </div>

                    <p className="mb-4 text-[13px] font-medium leading-[1.6] text-[#334155]">
                      {ui.modeSelect.endlessDesc}
                    </p>

                    <ArkFrame
                      chamfer={{ tl: 8, tr: 4, br: 12, bl: 4 }}
                      fill="#FEF2F2"
                      stroke="#FCA5A5"
                      strokeWidth={1.2}
                      className="mb-4 w-full"
                    >
                      <div className="w-full p-3">
                        <div className="mb-2.5 flex items-center justify-between">
                          <span className="font-mono-ui bg-[#1D2026] px-1.5 py-0.5 text-[10px] font-bold text-[#FFFDF8]">
                            ACT 1–3
                          </span>
                          <span className="text-[12px] font-black text-[#E04832]">▸▸</span>
                          <span className="font-mono-ui bg-[#E04832] px-1.5 py-0.5 text-[10px] font-bold text-[#FFFDF8]">
                            ACT 4–6
                          </span>
                          <span className="text-[12px] font-black text-[#E04832]">▸▸</span>
                          <span className="font-mono-ui border-[1.5px] border-[#E04832] bg-[#FFFDF8] px-1.5 py-0.5 text-[10px] font-extrabold text-[#E04832]">
                            LOOP ∞
                          </span>
                        </div>
                        <div className="flex flex-col gap-1.5 text-[11.5px] font-bold">
                          <div className="flex items-center justify-between">
                            <span className="text-[#181A1F]">▲ LOOP 2+</span>
                            <span className="font-mono-ui font-extrabold text-[#E04832]">
                              HP +40% · ATK +20%
                            </span>
                          </div>
                          <div className="flex items-center justify-between">
                            <span className="text-[#181A1F]">▲ LOOP OVERCLOCK</span>
                            <span className="font-mono-ui text-[#64748B]">STACKING</span>
                          </div>
                        </div>
                      </div>
                    </ArkFrame>

                    <div className="mb-5 grid grid-cols-[1.35fr_1fr] gap-2 border-y border-dashed border-[#CBD5E1] py-3">
                      <div>
                        <div className="font-mono-ui text-[10px] font-bold text-[#E04832]">
                          {ui.modeSelect.endlessBestLabel}
                        </div>
                        <div className="font-mono-ui mt-1 text-[15px] font-extrabold text-[#181A1F]">
                          {bestEndless
                            ? `LOOP ${bestEndless.loopNum} · A${bestEndless.actNum} · F${String(
                                bestEndless.floorNum
                              ).padStart(2, '0')}`
                            : '—'}
                        </div>
                      </div>
                      <div className="border-l border-[#CBD5E1] pl-3">
                        <div className="font-mono-ui text-[10px] font-bold text-[#64748B]">
                          {ui.modeSelect.endlessBestScore}
                        </div>
                        <div className="font-mono-ui mt-0.5 text-[16px] font-extrabold text-[#181A1F]">
                          {bestEndless ? bestEndless.score.toLocaleString() : '—'}
                        </div>
                      </div>
                    </div>

                    <div className="mt-auto grid grid-cols-[1.55fr_1fr] gap-2.5">
                      <button
                        type="button"
                        data-mode-endless-start=""
                        onClick={onSelectEndless}
                        className="group cursor-pointer transition-transform duration-150 hover:-translate-y-0.5"
                      >
                        <ArkFrame
                          chamfer={{ tl: 8, tr: 4, br: 14, bl: 4 }}
                          fill="#1D2026"
                          stroke="#181A1F"
                          strokeWidth={1.6}
                          className="h-[48px] w-full"
                        >
                          <span className="relative flex h-full w-full items-center justify-center gap-2 whitespace-nowrap text-[14px] font-black tracking-[0.06em] text-[#FFFDF8]">
                            <span>{ui.modeSelect.endlessStartCta}</span>
                            <span className="text-[#E04832] transition-transform group-hover:translate-x-1">
                              →
                            </span>
                            <span
                              aria-hidden="true"
                              className="absolute bottom-0 right-0 h-3 w-3 bg-[#E04832]"
                              style={{ clipPath: 'polygon(100% 0, 100% 100%, 0 100%)' }}
                            />
                          </span>
                        </ArkFrame>
                      </button>
                      <button
                        type="button"
                        data-mode-endless-rank=""
                        onClick={() => onOpenLeaderboard('endless')}
                        className="cursor-pointer transition-transform duration-150 hover:-translate-y-0.5"
                      >
                        <ArkFrame
                          chamfer={{ tl: 4, tr: 8, br: 4, bl: 10 }}
                          fill="#FFFDF8"
                          stroke="#181A1F"
                          strokeWidth={1.5}
                          className="h-[48px] w-full"
                        >
                          <span className="flex items-center justify-center gap-1.5 whitespace-nowrap text-[13px] font-black text-[#181A1F]">
                            <Trophy size={14} className="shrink-0 text-[#E04832]" />
                            <span>{ui.modeSelect.endlessBoardCta}</span>
                          </span>
                        </ArkFrame>
                      </button>
                    </div>
                  </div>
                  </div>
                </ArkFrame>
              </div>

              {/* Footer protocol bar */}
              <div className="mt-6 flex w-full items-center justify-between border-t border-[#181A1F]/18 pt-3">
                <div className="font-mono-ui text-[10.5px] font-bold tracking-[0.1em] text-[#475569]">
                  {ui.modeSelect.protocolFooter}
                </div>
                <div className="font-mono-ui border border-[#181A1F] bg-[#FFFDF8]/85 px-2.5 py-0.5 text-[10.5px] font-bold text-[#181A1F]">
                  EVAL ∞ // v2.0
                </div>
              </div>
            </div>
          </FitStage>
        </main>
      )}

      {showDailyDeck && (
        <DeckModal
          title={ui.modeSelect.inspectDailyDeckTitle}
          cards={dailyDeckInstances}
          onClose={() => setShowDailyDeck(false)}
        />
      )}
    </div>
  );
}
