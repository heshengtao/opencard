import { useCallback, useEffect, useMemo, useState } from 'react';
import { ArrowLeft, ChevronDown, Dices, Infinity as InfinityIcon, X } from 'lucide-react';
import {
  getDailyChallengeConfig,
  getDailyDateString,
  getOffsetDailyDateString,
  getRecentDailyDates,
  type RunLeaderboardPayload,
} from '../engine/modes';
import type { CharacterId } from '../engine/types';
import { useI18n } from '../i18n';
import {
  getGuestIdentityKey,
  stashPendingSubmission,
  type IdentityState,
} from '../services/identity';
import {
  fetchLeaderboard,
  submitLeaderboardScore,
  type AuthProvider,
  type AuthUser,
  type LeaderboardEntry,
  type LeaderboardResponse,
} from '../services/leaderboardApi';
import { splitGuestCodename } from '../shared/codenames';
import { assetUrl } from '../ui/assetUrl';
import { useViewportSize } from '../ui/useViewportSize';
import { ArkFrame } from './ArkShapes';
import { GithubGlyph, GoogleGlyph, IdentityBar } from './IdentityBar';
import { SettingsButton } from './SettingsButton';

function formatDuration(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export function LeaderboardScreen({
  initialMode,
  initialDate,
  pendingSubmission,
  identity,
  authUser,
  githubOAuthEnabled,
  googleOAuthEnabled,
  onBack,
  onClearPendingSubmission,
  onRerollGuest,
  onSelectHistoryCodename,
  onDeleteHistoryCodename,
  onRecordCodenameUse,
  onLinkGithub,
  onLinkGoogle,
  onLogout,
}: {
  initialMode: 'daily' | 'endless';
  initialDate?: string;
  pendingSubmission: RunLeaderboardPayload | null;
  identity: IdentityState;
  authUser: AuthUser | null;
  githubOAuthEnabled: boolean;
  googleOAuthEnabled: boolean;
  onBack: () => void;
  onClearPendingSubmission: () => void;
  onRerollGuest: () => void;
  onSelectHistoryCodename: (name: string) => void;
  onDeleteHistoryCodename?: (name: string) => void;
  onRecordCodenameUse: (name: string) => void;
  onLinkGithub: () => void;
  onLinkGoogle: () => void;
  onLogout: () => void;
}) {
  const { ui, tCharacter, tRelic, tCardDef } = useI18n();
  const { isCompact, isCompactLandscape } = useViewportSize();
  const portraitMode = isCompact && !isCompactLandscape;

  const today = useMemo(() => getDailyDateString(), []);
  const yesterday = useMemo(() => getOffsetDailyDateString(1), []);
  const recentDates = useMemo(() => getRecentDailyDates(14), []);

  const [mode, setMode] = useState<'daily' | 'endless'>(
    pendingSubmission?.mode ?? initialMode
  );
  const [selectedDate, setSelectedDate] = useState<string>(
    pendingSubmission?.dailyDate ?? initialDate ?? today
  );
  const [showHistoryDropdown, setShowHistoryDropdown] = useState(false);
  const [showMobileHistory, setShowMobileHistory] = useState(false);
  const [board, setBoard] = useState<LeaderboardResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [expandedKey, setExpandedKey] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [submitMessage, setSubmitMessage] = useState<{
    kind: 'ok' | 'err';
    text: string;
  } | null>(null);

  const loadBoard = useCallback(async () => {
    setLoading(true);
    const res = await fetchLeaderboard(
      { mode, date: mode === 'daily' ? selectedDate : undefined, limit: 50 },
      authUser ? undefined : getGuestIdentityKey(identity)
    );
    setBoard(res);
    setLoading(false);
    const mine = res.entries.find((e) => e.isMe);
    if (mine) {
      setExpandedKey(`${mine.boardKey}:${mine.rank}:${mine.displayName}`);
    }
  }, [mode, selectedDate, authUser, identity.guestToken, identity.activeCodename]);

  useEffect(() => {
    loadBoard();
  }, [loadBoard]);

  const dailyCfg = useMemo(() => getDailyChallengeConfig(selectedDate), [selectedDate]);
  const dailyChar = tCharacter(dailyCfg.characterId);
  const dailyRelic = tRelic(dailyCfg.startingRelicId);

  const entries = board?.entries ?? [];
  const totalEntries = board?.totalEntries ?? 0;
  const clearCount = board?.clearCount ?? 0;
  const clearRate = totalEntries > 0 ? Math.round((clearCount / totalEntries) * 100) : 0;

  const { label: activeLabel, tag: activeTag } = splitGuestCodename(identity.activeCodename);

  const handleSubmitGuest = async () => {
    if (!pendingSubmission || submitting) return;
    setSubmitting(true);
    setSubmitMessage(null);
    const res = await submitLeaderboardScore(pendingSubmission, {
      authType: 'guest',
      guestToken: identity.guestToken,
      displayName: identity.activeCodename,
    });
    setSubmitting(false);
    if (res.ok) {
      onRecordCodenameUse(identity.activeCodename);
      const rank = res.rank ?? 1;
      const attempts = res.attempts ?? 1;
      setSubmitMessage({
        kind: 'ok',
        text: res.improved
          ? ui.leaderboard.submittedImproved(rank, attempts)
          : ui.leaderboard.submittedKeptBest(rank, attempts),
      });
      setMode(pendingSubmission.mode);
      if (pendingSubmission.mode === 'daily' && pendingSubmission.dailyDate) {
        setSelectedDate(pendingSubmission.dailyDate);
      }
      onClearPendingSubmission();
      await loadBoard();
      if (res.entry) {
        setExpandedKey(`${res.entry.boardKey}:${res.entry.rank}:${res.entry.displayName}`);
      }
    } else {
      setSubmitMessage({
        kind: 'err',
        text: ui.leaderboard.submittedError(res.error || 'unknown'),
      });
    }
  };

  const handleSubmitOAuth = async (provider: AuthProvider) => {
    if (!pendingSubmission) return;
    if (!authUser) {
      const enabled = provider === 'google' ? googleOAuthEnabled : githubOAuthEnabled;
      if (!enabled) {
        setSubmitMessage({
          kind: 'err',
          text:
            provider === 'google'
              ? ui.identity.googleNotConfigured
              : ui.identity.githubNotConfigured,
        });
        return;
      }
      stashPendingSubmission(pendingSubmission);
      if (provider === 'google') onLinkGoogle();
      else onLinkGithub();
      return;
    }
    if (submitting) return;
    setSubmitting(true);
    setSubmitMessage(null);
    const res = await submitLeaderboardScore(pendingSubmission, { authType: authUser.provider });
    setSubmitting(false);
    if (res.ok) {
      const rank = res.rank ?? 1;
      const attempts = res.attempts ?? 1;
      setSubmitMessage({
        kind: 'ok',
        text: res.improved
          ? ui.leaderboard.submittedImproved(rank, attempts)
          : ui.leaderboard.submittedKeptBest(rank, attempts),
      });
      setMode(pendingSubmission.mode);
      if (pendingSubmission.mode === 'daily' && pendingSubmission.dailyDate) {
        setSelectedDate(pendingSubmission.dailyDate);
      }
      onClearPendingSubmission();
      await loadBoard();
    } else {
      setSubmitMessage({
        kind: 'err',
        text: ui.leaderboard.submittedError(res.error || 'unknown'),
      });
    }
  };

  const renderEntryRow = (entry: LeaderboardEntry, compactRow: boolean) => {
    const key = `${entry.boardKey}:${entry.rank}:${entry.displayName}`;
    const isExpanded = expandedKey === key;
    const isGuest = entry.authType === 'guest';
    const isGoogle = entry.authType === 'google';
    const guestParts = isGuest ? splitGuestCodename(entry.displayName) : null;
    const entryChar = tCharacter((entry.characterId as CharacterId) || 'deepseek');
    const rankColor =
      entry.rank === 1
        ? '#B45309'
        : entry.rank === 2
          ? '#181A1F'
          : entry.rank === 3
            ? '#475569'
            : '#64748B';
    const extraCards = Math.max(0, entry.deckSummary.total - entry.deckSummary.topCards.length);

    return (
      <ArkFrame
        key={key}
        chamfer={{ tl: 8, tr: 4, br: 12, bl: 4 }}
        fill={isExpanded ? '#FFFBEF' : '#FFFDF8'}
        stroke="#181A1F"
        strokeWidth={isExpanded ? 2 : 1.4}
        strokeOnTop
        shadow={isExpanded ? 'drop-shadow(0 8px 18px rgba(24,26,31,0.12))' : undefined}
        className="relative w-full"
      >
        <div className="relative flex w-full flex-col">
        {(isExpanded || entry.isMe) && (
          <div className="pointer-events-none absolute bottom-0 left-0 top-0 z-10 w-[5px] bg-[#F0BE00]" />
        )}
        <button
          type="button"
          onClick={() => setExpandedKey(isExpanded ? null : key)}
          className={`w-full cursor-pointer text-left transition-colors hover:bg-[#FFFBEF] ${
            compactRow
              ? 'flex items-center justify-between gap-2 px-3 py-2.5'
              : 'grid grid-cols-[62px_1fr_112px_138px_100px] items-center px-4 py-3'
          } ${isExpanded || entry.isMe ? 'pl-5' : ''}`}
        >
          {compactRow ? (
            <>
              <div className="flex min-w-0 items-center gap-2">
                <span
                  className="font-mono-ui w-7 shrink-0 text-[13.5px] font-extrabold"
                  style={{ color: rankColor }}
                >
                  #{String(entry.rank).padStart(2, '0')}
                </span>
                <div
                  className={`flex h-6 w-6 shrink-0 items-center justify-center overflow-hidden ${
                    isGuest
                      ? entry.isMe
                        ? 'bg-[#F0BE00] text-[#181A1F]'
                        : 'bg-[#E2E8F0] text-[#475569]'
                      : isGoogle
                        ? 'border border-[#BFDBFE] bg-[#EFF6FF] text-[#1D4ED8]'
                        : 'bg-[#1D2026] text-[#FFFDF8]'
                  }`}
                >
                  {isGuest ? (
                    <Dices size={12} />
                  ) : entry.avatarUrl ? (
                    <img
                      src={entry.avatarUrl}
                      alt={entry.displayName}
                      className="h-full w-full object-cover"
                    />
                  ) : isGoogle ? (
                    <GoogleGlyph size={12} />
                  ) : (
                    <GithubGlyph size={12} />
                  )}
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-1">
                    <span className="truncate text-[12px] font-black text-[#181A1F]">
                      {guestParts ? guestParts.label : entry.displayName}
                    </span>
                    {!isGuest && (
                      <span
                        className={`font-mono-ui shrink-0 px-1 text-[8px] font-bold ${
                          isGoogle
                            ? 'bg-[#DBEAFE] text-[#1D4ED8]'
                            : 'bg-[#CCFBF1] text-[#0F766E]'
                        }`}
                      >
                        {isGoogle ? 'G' : 'GH'}
                      </span>
                    )}
                    {entry.isMe && (
                      <span className="shrink-0 bg-[#F0BE00] px-1 text-[8px] font-black text-[#181A1F]">
                        {ui.leaderboard.meTag}
                      </span>
                    )}
                  </div>
                  <div className="font-mono-ui text-[9.5px] font-semibold text-[#64748B]">
                    {entry.mode === 'endless'
                      ? `L${entry.loopNum}·A${entry.actNum}·F${entry.floorNum}`
                      : entry.victory
                        ? ui.leaderboard.statusClear
                        : ui.leaderboard.statusFailed(entry.actNum, entry.floorNum)}{' '}
                    · {entry.turnsPlayed}T · {formatDuration(entry.durationSec)}
                  </div>
                </div>
              </div>
              <span className="font-mono-ui shrink-0 text-[15px] font-extrabold text-[#181A1F]">
                {entry.score.toLocaleString()}
              </span>
            </>
          ) : (
            <>
              <span
                className="font-mono-ui text-[18px] font-extrabold"
                style={{ color: rankColor }}
              >
                #{String(entry.rank).padStart(2, '0')}
              </span>
              <div className="flex min-w-0 items-center gap-2.5 pr-2">
                <div
                  className={`flex h-[30px] w-[30px] shrink-0 items-center justify-center overflow-hidden ${
                    isGuest
                      ? entry.isMe
                        ? 'bg-[#F0BE00] text-[#181A1F]'
                        : 'bg-[#E2E8F0] text-[#475569]'
                      : isGoogle
                        ? 'border border-[#BFDBFE] bg-[#EFF6FF] text-[#1D4ED8]'
                        : 'bg-[#1D2026] text-[#FFFDF8]'
                  }`}
                >
                  {isGuest ? (
                    <Dices size={14} />
                  ) : entry.avatarUrl ? (
                    <img
                      src={entry.avatarUrl}
                      alt={entry.displayName}
                      className="h-full w-full object-cover"
                    />
                  ) : isGoogle ? (
                    <GoogleGlyph size={15} />
                  ) : (
                    <GithubGlyph size={15} />
                  )}
                </div>
                <span className="truncate text-[14px] font-black text-[#181A1F]">
                  {guestParts ? guestParts.label : entry.displayName}
                </span>
                {guestParts?.tag && (
                  <span className="font-mono-ui shrink-0 text-[12px] font-bold text-[#64748B]">
                    {guestParts.tag}
                  </span>
                )}
                {isGuest ? (
                  <span className="shrink-0 border border-[#94A3B8] bg-[#F1F5F9] px-1.5 py-0.5 text-[9.5px] font-bold text-[#475569]">
                    {ui.identity.guestBadge}
                  </span>
                ) : isGoogle ? (
                  <span className="font-mono-ui shrink-0 border border-[#2563EB] bg-[#DBEAFE] px-1.5 py-0.5 text-[9.5px] font-bold text-[#1D4ED8]">
                    {ui.identity.googleBadge}
                  </span>
                ) : (
                  <span className="font-mono-ui shrink-0 border border-[#0D9488] bg-[#CCFBF1] px-1.5 py-0.5 text-[9.5px] font-bold text-[#0F766E]">
                    {ui.identity.githubBadge}
                  </span>
                )}
                {entry.isMe && (
                  <span className="shrink-0 bg-[#F0BE00] px-1.5 py-0.5 text-[9.5px] font-black text-[#181A1F]">
                    {ui.leaderboard.meTag}
                  </span>
                )}
              </div>
              <div>
                {entry.mode === 'endless' ? (
                  <span className="font-mono-ui border border-[#E04832] bg-[#FEF2F2] px-2 py-0.5 text-[10.5px] font-bold text-[#B91C1C]">
                    L{entry.loopNum}·A{entry.actNum}·F{entry.floorNum}
                  </span>
                ) : entry.victory ? (
                  <span className="bg-[#0D9488] px-2 py-0.5 text-[11px] font-bold text-[#FFFDF8]">
                    {ui.leaderboard.statusClear}
                  </span>
                ) : (
                  <span className="font-mono-ui border border-[#E04832] bg-[#FEE2E2] px-2 py-0.5 text-[10.5px] font-bold text-[#B91C1C]">
                    {ui.leaderboard.statusFailed(entry.actNum, entry.floorNum)}
                  </span>
                )}
              </div>
              <div className="font-mono-ui text-[12px] font-bold text-[#475569]">
                {entry.turnsPlayed}T · {formatDuration(entry.durationSec)}
              </div>
              <div className="font-mono-ui text-right text-[18px] font-extrabold text-[#181A1F]">
                {entry.score.toLocaleString()}
              </div>
            </>
          )}
        </button>

        {/* Expanded Loadout Drawer */}
        {isExpanded && (
          <div
            className={`border-t border-[#E2E8F0] bg-[#F5EFE0] ${
              compactRow ? 'px-3 py-2.5 pl-4' : 'px-5 py-3.5'
            }`}
          >
            <div className={compactRow ? 'flex flex-col gap-2' : 'flex items-center justify-between gap-4'}>
              <div className="flex flex-wrap items-center gap-2">
                {!compactRow && (
                  <span className="font-mono-ui text-[10px] font-bold text-[#64748B]">
                    PLUGINS ({entry.relics.length})
                  </span>
                )}
                {entry.relics.slice(0, compactRow ? 6 : 8).map((rid) => {
                  const r = tRelic(rid);
                  return (
                    <div
                      key={rid}
                      className="flex flex-col items-center gap-0.5"
                      title={`${r.name}: ${r.description}`}
                    >
                      <div className="flex h-8 w-8 items-center justify-center border border-[#181A1F] bg-[#FFFDF8] sm:h-9 sm:w-9">
                        <img
                          src={assetUrl(`/assets/relics/${rid}.webp`)}
                          alt={r.name}
                          className="h-6 w-6 object-contain sm:h-7 sm:w-7"
                        />
                      </div>
                      <span className="max-w-[52px] truncate text-[8px] font-bold text-[#475569]">
                        {r.name}
                      </span>
                    </div>
                  );
                })}
              </div>
              <div className={compactRow ? 'flex flex-wrap items-center justify-between text-[10px] font-bold text-[#475569]' : 'text-right'}>
                <div className="text-[11px] font-extrabold text-[#181A1F]">
                  {entryChar.name} · {ui.leaderboard.elitesLabel(entry.elitesDefeated)} ·{' '}
                  {ui.leaderboard.hpLeftLabel(entry.hp, entry.maxHp)}
                </div>
                <div className="font-mono-ui mt-0.5 text-[10px] font-bold text-[#64748B]">
                  {ui.leaderboard.attemptsLabel(entry.attempts)} ·{' '}
                  {new Date(entry.updatedAt).toLocaleTimeString([], {
                    hour: '2-digit',
                    minute: '2-digit',
                  })}
                </div>
              </div>
            </div>
            <div className="mt-2.5 flex flex-wrap items-center gap-1.5 border-t border-dashed border-[#CBD5E1] pt-2">
              <span className="font-mono-ui mr-1 text-[10px] font-bold text-[#64748B]">
                {ui.leaderboard.deckHeader(entry.deckSummary.total, entry.deckSummary.upgraded)}
              </span>
              {entry.deckSummary.topCards.slice(0, compactRow ? 4 : 6).map((c, idx) => {
                const def = tCardDef(c.defId);
                return (
                  <span
                    key={`${c.defId}_${idx}`}
                    className="border border-[#94A3B8] bg-[#FFFDF8] px-2 py-0.5 text-[10.5px] font-bold text-[#181A1F]"
                  >
                    {def.name}
                    {c.upgraded ? '+' : ''}
                  </span>
                );
              })}
              {extraCards > 0 && (
                <span className="font-mono-ui text-[10px] font-bold text-[#64748B]">
                  +{extraCards}
                </span>
              )}
            </div>
          </div>
        )}
        </div>
      </ArkFrame>
    );
  };

  const renderSubmitPanel = (mobileSheet: boolean) => {
    const scoreVal = pendingSubmission?.score ?? 0;
    const bd = pendingSubmission?.scoreBreakdown;

    return (
      <ArkFrame
        chamfer={mobileSheet ? { tl: 14, tr: 14, br: 10, bl: 10 } : { tl: 16, tr: 6, br: 24, bl: 6 }}
        fill="#FFFDF8"
        stroke="#181A1F"
        strokeWidth={2}
        strokeOnTop
        shadow={
          mobileSheet
            ? 'drop-shadow(0 -6px 18px rgba(24,26,31,0.18))'
            : 'drop-shadow(0 14px 28px rgba(24,26,31,0.16))'
        }
        className="w-full"
      >
        <div className="flex w-full flex-col">
        <div className="bg-[#1D2026] px-4 py-3 text-[#FFFDF8] sm:px-5 sm:py-4">
          <div className="flex items-center justify-between">
            <span className="font-mono-ui text-[10px] font-bold tracking-[0.14em] text-[#F0BE00]">
              {ui.leaderboard.submitHeader}
            </span>
            {pendingSubmission && (
              <span className="font-mono-ui bg-[#F0BE00] px-1.5 py-0.5 text-[9px] font-black text-[#181A1F]">
                {pendingSubmission.mode === 'endless'
                  ? `ENDLESS L${pendingSubmission.loopNum}`
                  : ui.leaderboard.newBestTag}
              </span>
            )}
          </div>
          {pendingSubmission ? (
            <>
              <div className="mt-1.5 flex items-baseline justify-between">
                <span className="text-[12px] font-bold text-[#CBD5E1]">
                  {ui.leaderboard.submitScoreLabel}
                </span>
                <span className="font-mono-ui text-[26px] font-extrabold leading-none sm:text-[32px]">
                  {scoreVal.toLocaleString()}{' '}
                  <span className="text-[12px] text-[#F0BE00]">PTS</span>
                </span>
              </div>
              {!mobileSheet && bd && (
                <div className="font-mono-ui mt-2 border-t border-white/12 pt-2 text-[10px] text-[#94A3B8]">
                  {bd.clearBonus > 0 ? `通关 +${bd.clearBonus} · ` : ''}层数 +{bd.floorScore} · 回合 +
                  {bd.turnBonus} · 精英 +{bd.eliteBonus}
                  {bd.loopBonus > 0 ? ` · 循环 +${bd.loopBonus}` : ''}
                </div>
              )}
            </>
          ) : (
            <div className="mt-1.5 text-[12px] font-medium text-[#CBD5E1]">
              {authUser
                ? `${authUser.displayName} · ${
                    authUser.provider === 'google'
                      ? ui.identity.googleBadge
                      : ui.identity.githubBadge
                  }`
                : `${activeLabel} ${activeTag}`}
            </div>
          )}
        </div>

        <div className={`flex flex-col ${mobileSheet ? 'gap-2.5 p-3' : 'gap-3.5 p-5'}`}>
          {submitMessage && (
            <div
              className={`border px-3 py-2 text-[11px] font-bold ${
                submitMessage.kind === 'ok'
                  ? 'border-[#0D9488] bg-[#CCFBF1] text-[#0F766E]'
                  : 'border-[#E04832] bg-[#FEF2F2] text-[#B91C1C]'
              }`}
            >
              {submitMessage.text}
            </div>
          )}

          {/* Section A: Guest Dice-Roll */}
          <div>
            {!mobileSheet && (
              <div className="mb-2 flex items-center justify-between">
                <span className="text-[12.5px] font-black text-[#181A1F]">
                  {ui.leaderboard.guestSectionTitle}
                </span>
                <span className="font-mono-ui bg-[#CCFBF1] px-1.5 py-0.5 text-[9.5px] font-bold text-[#0D9488]">
                  {ui.leaderboard.guestZeroRiskBadge}
                </span>
              </div>
            )}

            <div className="flex items-center gap-1.5">
              <div className="flex h-10 min-w-0 flex-1 items-center justify-between border-[1.3px] border-[#181A1F] bg-[#F5EFE0] px-3">
                <span className="truncate text-[13px] font-black text-[#181A1F]">{activeLabel}</span>
                <span className="font-mono-ui ml-1 shrink-0 text-[11px] font-bold text-[#64748B]">
                  {activeTag}
                </span>
              </div>
              <button
                type="button"
                onClick={onRerollGuest}
                className="flex h-10 shrink-0 cursor-pointer items-center gap-1 border-[1.3px] border-[#181A1F] bg-[#F0BE00] px-2.5 text-[11.5px] font-black text-[#181A1F] hover:brightness-95"
              >
                <Dices size={14} />
                {!mobileSheet && <span>{ui.identity.rerollBtn}</span>}
              </button>
              {mobileSheet && (
                <button
                  type="button"
                  onClick={() => setShowMobileHistory((v) => !v)}
                  className="flex h-10 shrink-0 cursor-pointer items-center border-[1.3px] border-[#181A1F] bg-[#FFFDF8] px-2 text-[10px] font-black text-[#181A1F]"
                >
                  {showMobileHistory
                    ? ui.leaderboard.closeHistory
                    : `${identity.historyCodenames.length} ▾`}
                </button>
              )}
            </div>

            {(!mobileSheet || showMobileHistory) && (
              <div className="mt-2.5">
                <div className="mb-1.5 text-[10.5px] font-bold text-[#64748B]">
                  {ui.leaderboard.guestHistoryHint}
                </div>
                <div className="flex max-h-[128px] flex-col gap-1 overflow-y-auto">
                  {identity.historyCodenames.slice(0, 5).map((item) => {
                    const active = item.codename === identity.activeCodename;
                    const p = splitGuestCodename(item.codename);
                    return (
                      <div key={item.codename} className="flex items-stretch gap-1">
                        <button
                          type="button"
                          onClick={() => {
                            onSelectHistoryCodename(item.codename);
                            if (mobileSheet) setShowMobileHistory(false);
                          }}
                          className={`flex min-w-0 flex-1 cursor-pointer items-center justify-between px-2.5 py-1.5 text-[11.5px] ${
                            active
                              ? 'border-[1.5px] border-[#181A1F] bg-[#FFFBEF] font-black text-[#181A1F]'
                              : 'border border-[#CBD5E1] bg-[#F8FAFC] font-bold text-[#334155] hover:border-[#181A1F]'
                          }`}
                        >
                          <span className="truncate">
                            {p.label}{' '}
                            <span className="font-mono-ui text-[10px] text-[#64748B]">{p.tag}</span>
                          </span>
                          {active ? (
                            <span className="font-mono-ui shrink-0 bg-[#F0BE00] px-1.5 py-0.5 text-[9px] font-black text-[#181A1F]">
                              {ui.identity.currentTag}
                            </span>
                          ) : (
                            <span className="font-mono-ui shrink-0 text-[9.5px] text-[#64748B]">
                              {ui.identity.usedTimes(item.uses)}
                            </span>
                          )}
                        </button>
                        {onDeleteHistoryCodename && (
                          <button
                            type="button"
                            data-delete-codename={item.codename}
                            title={ui.identity.deleteCodenameTitle}
                            aria-label={ui.identity.deleteCodenameTitle}
                            onClick={(e) => {
                              e.stopPropagation();
                              onDeleteHistoryCodename(item.codename);
                            }}
                            className="flex w-7 shrink-0 cursor-pointer items-center justify-center border border-[#CBD5E1] bg-[#F8FAFC] text-[#64748B] transition-colors hover:border-[#E04832] hover:bg-[#FEF2F2] hover:text-[#B91C1C]"
                          >
                            <X size={12} strokeWidth={2.4} />
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {pendingSubmission && (
              <button
                type="button"
                data-submit-guest=""
                disabled={submitting}
                onClick={handleSubmitGuest}
                className="mt-2.5 w-full cursor-pointer disabled:opacity-60"
              >
                <ArkFrame
                  chamfer={{ tl: 7, tr: 4, br: 12, bl: 4 }}
                  fill="#F0BE00"
                  stroke="#181A1F"
                  strokeWidth={1.5}
                  className={mobileSheet ? 'h-[38px] w-full' : 'h-[44px] w-full'}
                >
                  <span className="flex items-center justify-center gap-2 text-[13px] font-black text-[#181A1F]">
                    <span>{submitting ? '...' : ui.leaderboard.submitGuestCta}</span>
                    <span>→</span>
                  </span>
                </ArkFrame>
              </button>
            )}
          </div>

          {/* Divider */}
          <div className="flex items-center gap-2">
            <span className="h-[1px] flex-1 bg-[#CBD5E1]" />
            <span className="font-mono-ui text-[9px] font-bold text-[#64748B]">
              {ui.leaderboard.orDivider}
            </span>
            <span className="h-[1px] flex-1 bg-[#CBD5E1]" />
          </div>

          {/* Section B: GitHub / Google OAuth */}
          <div>
            {!mobileSheet && (
              <div className="mb-2 text-[12.5px] font-black text-[#181A1F]">
                {ui.leaderboard.githubSectionTitle}
              </div>
            )}
            {authUser ? (
              <button
                type="button"
                disabled={submitting}
                onClick={
                  pendingSubmission
                    ? () => handleSubmitOAuth(authUser.provider)
                    : undefined
                }
                className="w-full cursor-pointer disabled:opacity-60"
              >
                <ArkFrame
                  chamfer={{ tl: 7, tr: 4, br: 12, bl: 4 }}
                  fill={authUser.provider === 'google' ? '#FFFDF8' : '#1D2026'}
                  stroke="#181A1F"
                  strokeWidth={1.5}
                  className={mobileSheet ? 'h-[38px] w-full' : 'h-[46px] w-full'}
                >
                  <span
                    className={`relative flex h-full w-full items-center justify-center gap-2 text-[12.5px] font-black ${
                      authUser.provider === 'google' ? 'text-[#181A1F]' : 'text-[#FFFDF8]'
                    }`}
                  >
                    {authUser.provider === 'google' ? (
                      <GoogleGlyph size={mobileSheet ? 14 : 16} />
                    ) : (
                      <GithubGlyph size={mobileSheet ? 14 : 16} />
                    )}
                    <span className="truncate px-2">
                      {pendingSubmission
                        ? ui.leaderboard.submitAccountCta(authUser.displayName)
                        : `${authUser.displayName} · ${
                            authUser.provider === 'google'
                              ? ui.identity.googleBadge
                              : ui.identity.githubBadge
                          }`}
                    </span>
                    <span
                      aria-hidden="true"
                      className={`absolute bottom-0 right-0 h-2.5 w-2.5 ${
                        authUser.provider === 'google' ? 'bg-[#2563EB]' : 'bg-[#0D9488]'
                      }`}
                      style={{ clipPath: 'polygon(100% 0, 100% 100%, 0 100%)' }}
                    />
                  </span>
                </ArkFrame>
              </button>
            ) : (
              <div className="flex flex-col gap-2">
                <button
                  type="button"
                  disabled={submitting}
                  onClick={
                    pendingSubmission
                      ? () => handleSubmitOAuth('github')
                      : () => {
                          if (!githubOAuthEnabled) {
                            setSubmitMessage({
                              kind: 'err',
                              text: ui.identity.githubNotConfigured,
                            });
                            return;
                          }
                          onLinkGithub();
                        }
                  }
                  className="w-full cursor-pointer disabled:opacity-60"
                >
                  <ArkFrame
                    chamfer={{ tl: 7, tr: 4, br: 12, bl: 4 }}
                    fill="#1D2026"
                    stroke="#181A1F"
                    strokeWidth={1.5}
                    className={mobileSheet ? 'h-[36px] w-full' : 'h-[42px] w-full'}
                  >
                    <span className="relative flex h-full w-full items-center justify-center gap-2 text-[12px] font-black text-[#FFFDF8]">
                      <GithubGlyph size={mobileSheet ? 14 : 16} />
                      <span>{ui.leaderboard.linkGithubSubmitCta}</span>
                      <span
                        aria-hidden="true"
                        className="absolute bottom-0 right-0 h-2.5 w-2.5 bg-[#0D9488]"
                        style={{ clipPath: 'polygon(100% 0, 100% 100%, 0 100%)' }}
                      />
                    </span>
                  </ArkFrame>
                </button>
                <button
                  type="button"
                  disabled={submitting}
                  onClick={
                    pendingSubmission
                      ? () => handleSubmitOAuth('google')
                      : () => {
                          if (!googleOAuthEnabled) {
                            setSubmitMessage({
                              kind: 'err',
                              text: ui.identity.googleNotConfigured,
                            });
                            return;
                          }
                          onLinkGoogle();
                        }
                  }
                  className="w-full cursor-pointer disabled:opacity-60"
                >
                  <ArkFrame
                    chamfer={{ tl: 7, tr: 4, br: 12, bl: 4 }}
                    fill="#FFFDF8"
                    stroke="#181A1F"
                    strokeWidth={1.5}
                    className={mobileSheet ? 'h-[36px] w-full' : 'h-[42px] w-full'}
                  >
                    <span className="relative flex h-full w-full items-center justify-center gap-2 text-[12px] font-black text-[#181A1F]">
                      <GoogleGlyph size={mobileSheet ? 14 : 16} />
                      <span>{ui.leaderboard.linkGoogleSubmitCta}</span>
                      <span
                        aria-hidden="true"
                        className="absolute bottom-0 right-0 h-2.5 w-2.5 bg-[#2563EB]"
                        style={{ clipPath: 'polygon(100% 0, 100% 100%, 0 100%)' }}
                      />
                    </span>
                  </ArkFrame>
                </button>
              </div>
            )}
            {!mobileSheet && (
              <ul className="mt-2.5 flex flex-col gap-0.5 text-[11px] leading-relaxed text-[#475569]">
                {ui.leaderboard.githubPerks.map((perk) => (
                  <li key={perk}>· {perk}</li>
                ))}
              </ul>
            )}
          </div>
        </div>
        </div>
      </ArkFrame>
    );
  };

  return (
    <div
      data-screen="leaderboard"
      className="relative flex h-full min-h-0 w-full flex-1 flex-col overflow-hidden bg-[#F5EFE0] text-[#181A1F] select-none"
      style={{
        backgroundImage:
          'linear-gradient(to right, rgba(24,26,31,0.055) 1px, transparent 1px), linear-gradient(to bottom, rgba(24,26,31,0.055) 1px, transparent 1px)',
        backgroundSize: '32px 32px',
      }}
    >
      <div
        aria-hidden="true"
        className={`pointer-events-none absolute left-0 bg-[#383C45] ${
          portraitMode ? 'top-[48px] h-[26px] w-[26px]' : 'top-[56px] h-[96px] w-[96px]'
        }`}
        style={{ clipPath: 'polygon(0 0, 100% 0, 0 100%)' }}
      />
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
          className="pointer-events-none absolute right-10 top-[70px] select-none font-display text-[122px] font-bold leading-none tracking-[0.04em] text-transparent"
          style={{ WebkitTextStroke: '2px rgba(24,26,31,0.08)' }}
        >
          RANK // ∞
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

          <div className="flex items-center gap-2">
            <span className={`inline-block bg-[#2563EB] ${portraitMode ? 'h-3.5 w-[3px]' : 'h-5 w-1'}`} />
            {!portraitMode && (
              <>
                <span className="font-mono-ui text-[12px] font-bold tracking-[0.18em] text-[#475569]">
                  EVAL LEADERBOARD
                </span>
                <span className="font-bold text-[#94A3B8]">//</span>
              </>
            )}
            <span className={`font-black tracking-[0.06em] text-[#181A1F] ${portraitMode ? 'text-[13px]' : 'text-[15px]'}`}>
              {ui.leaderboard.topTitle}
            </span>
          </div>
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

      {/* Body */}
      <main className={`relative z-10 flex min-h-0 flex-1 flex-col overflow-hidden ${portraitMode ? '' : 'items-center px-8 py-5'}`}>
        <div
          className={`flex min-h-0 w-full flex-1 ${
            portraitMode
              ? 'flex-col overflow-y-auto px-3 pb-3 pt-2.5 gap-2'
              : 'max-w-[1320px] grid grid-cols-[1.85fr_1fr] items-start gap-6 overflow-hidden'
          }`}
        >
          {/* LEFT: Tabs + Seed Bar + List */}
          <div className={`flex min-h-0 flex-col gap-2.5 ${portraitMode ? '' : 'h-full overflow-hidden'}`}>
            {/* Tabs */}
            <div className={`flex flex-wrap items-center gap-2 ${portraitMode ? 'grid grid-cols-3 gap-1.5' : ''}`}>
              <button
                type="button"
                onClick={() => {
                  setMode('daily');
                  setSelectedDate(today);
                  setShowHistoryDropdown(false);
                }}
                className="cursor-pointer"
              >
                <ArkFrame
                  chamfer={{ tl: 6, tr: 6, br: 10, bl: 0 }}
                  fill={mode === 'daily' && selectedDate === today ? '#1D2026' : '#FFFDF8'}
                  stroke="#181A1F"
                  strokeWidth={1.4}
                  className={portraitMode ? 'h-[32px] w-full' : 'h-[36px]'}
                >
                  <span
                    className={`flex items-center justify-center gap-1.5 font-black ${
                      portraitMode ? 'text-[10.5px]' : 'px-4 text-[12px]'
                    } ${mode === 'daily' && selectedDate === today ? 'text-[#FFFDF8]' : 'text-[#181A1F]'}`}
                  >
                    {mode === 'daily' && selectedDate === today && (
                      <span className="h-1.5 w-1.5 bg-[#F0BE00]" />
                    )}
                    <span>{ui.leaderboard.tabToday(today.slice(5))}</span>
                  </span>
                </ArkFrame>
              </button>

              <button
                type="button"
                onClick={() => {
                  setMode('daily');
                  setSelectedDate(yesterday);
                  setShowHistoryDropdown(false);
                }}
                className="cursor-pointer"
              >
                <ArkFrame
                  chamfer={{ tl: 6, tr: 6, br: 6, bl: 0 }}
                  fill={mode === 'daily' && selectedDate === yesterday ? '#1D2026' : '#FFFDF8'}
                  stroke="#181A1F"
                  strokeWidth={1.3}
                  className={portraitMode ? 'h-[32px] w-full' : 'h-[36px]'}
                >
                  <span
                    className={`flex items-center justify-center font-extrabold ${
                      portraitMode ? 'text-[10.5px]' : 'px-4 text-[12px]'
                    } ${
                      mode === 'daily' && selectedDate === yesterday
                        ? 'text-[#FFFDF8]'
                        : 'text-[#181A1F]'
                    }`}
                  >
                    {ui.leaderboard.tabYesterday}
                  </span>
                </ArkFrame>
              </button>

              {!portraitMode && (
                <div className="relative">
                  <button
                    type="button"
                    onClick={() => setShowHistoryDropdown((v) => !v)}
                    className="cursor-pointer"
                  >
                    <ArkFrame
                      chamfer={{ tl: 6, tr: 6, br: 6, bl: 0 }}
                      fill={
                        mode === 'daily' && selectedDate !== today && selectedDate !== yesterday
                          ? '#1D2026'
                          : '#FFFDF8'
                      }
                      stroke="#181A1F"
                      strokeWidth={1.3}
                      className="h-[36px]"
                    >
                      <span
                        className={`flex items-center gap-1 px-4 text-[12px] font-extrabold ${
                          mode === 'daily' && selectedDate !== today && selectedDate !== yesterday
                            ? 'text-[#FFFDF8]'
                            : 'text-[#475569]'
                        }`}
                      >
                        <span>
                          {mode === 'daily' && selectedDate !== today && selectedDate !== yesterday
                            ? selectedDate.slice(5)
                            : ui.leaderboard.tabHistory}
                        </span>
                        <ChevronDown size={13} />
                      </span>
                    </ArkFrame>
                  </button>
                  {showHistoryDropdown && (
                    <div className="absolute left-0 top-[calc(100%+4px)] z-40 max-h-[240px] w-[148px] overflow-y-auto border-[1.5px] border-[#181A1F] bg-[#FFFDF8] p-1 shadow-lg">
                      {recentDates.map((d) => (
                        <button
                          key={d}
                          type="button"
                          onClick={() => {
                            setMode('daily');
                            setSelectedDate(d);
                            setShowHistoryDropdown(false);
                          }}
                          className={`block w-full cursor-pointer px-2.5 py-1.5 text-left font-mono-ui text-[11.5px] font-bold ${
                            mode === 'daily' && selectedDate === d
                              ? 'bg-[#1D2026] text-[#F0BE00]'
                              : 'text-[#181A1F] hover:bg-[#F5EFE0]'
                          }`}
                        >
                          {d}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              )}

              <button
                type="button"
                data-tab-endless=""
                onClick={() => {
                  setMode('endless');
                  setShowHistoryDropdown(false);
                }}
                className="cursor-pointer"
              >
                <ArkFrame
                  chamfer={{ tl: 6, tr: 6, br: 6, bl: 0 }}
                  fill={mode === 'endless' ? '#E04832' : '#FFFDF8'}
                  stroke="#E04832"
                  strokeWidth={1.3}
                  className={portraitMode ? 'h-[32px] w-full' : 'h-[36px]'}
                >
                  <span
                    className={`flex items-center justify-center gap-1 font-black ${
                      portraitMode ? 'text-[10.5px]' : 'px-4 text-[12px]'
                    } ${mode === 'endless' ? 'text-[#FFFDF8]' : 'text-[#E04832]'}`}
                  >
                    <InfinityIcon size={portraitMode ? 12 : 13} />
                    <span>{ui.leaderboard.tabEndless}</span>
                  </span>
                </ArkFrame>
              </button>
            </div>

            {/* Seed / Endless Info Strip */}
            <ArkFrame
              chamfer={{ tl: 8, tr: 4, br: 12, bl: 4 }}
              fill="#FFFDF8"
              stroke="#181A1F"
              strokeWidth={1.4}
              className="w-full shrink-0"
            >
              <div
                className={`flex w-full items-center justify-between ${
                  portraitMode ? 'px-2.5 py-1.5 text-[10px]' : 'px-4 py-2.5 text-[12px]'
                }`}
              >
                {mode === 'daily' ? (
                  <>
                    <div className="flex items-center gap-2 sm:gap-3">
                      <span className="font-mono-ui bg-[#2563EB] px-2 py-0.5 text-[10px] font-bold text-[#FFFDF8]">
                        {dailyCfg.seedLabel}
                      </span>
                      <div className="flex items-center gap-1.5 font-extrabold">
                        <img
                          src={assetUrl(dailyChar.sprites?.portrait ?? dailyChar.sprite)}
                          alt={dailyChar.name}
                          className="h-5 w-5 bg-[#1D2026] object-cover object-[50%_10%]"
                        />
                        <span>{dailyChar.name}</span>
                      </div>
                      {!portraitMode && (
                        <div className="flex items-center gap-1.5 border-l border-[#CBD5E1] pl-3 font-extrabold">
                          <img
                            src={assetUrl(`/assets/relics/${dailyCfg.startingRelicId}.webp`)}
                            alt={dailyRelic.name}
                            className="h-5 w-5 object-contain"
                          />
                          <span>{dailyRelic.name}</span>
                        </div>
                      )}
                    </div>
                    <span className="font-mono-ui text-[10px] font-bold text-[#475569] sm:text-[11.5px]">
                      {portraitMode
                        ? `${totalEntries} 人`
                        : ui.leaderboard.recordsSuffix(totalEntries, clearCount, clearRate)}
                    </span>
                  </>
                ) : (
                  <>
                    <div className="flex items-center gap-2">
                      <span className="font-mono-ui flex items-center gap-1 bg-[#E04832] px-2 py-0.5 text-[10px] font-bold text-[#FFFDF8]">
                        <InfinityIcon size={11} /> LOOP ∞
                      </span>
                      <span className="font-extrabold text-[#181A1F]">
                        {ui.modeSelect.endlessTitle}
                      </span>
                    </div>
                    <span className="font-mono-ui text-[10.5px] font-bold text-[#475569]">
                      {ui.leaderboard.endlessSummary(totalEntries)}
                    </span>
                  </>
                )}
              </div>
            </ArkFrame>

            {/* Desktop Column Header */}
            {!portraitMode && (
              <div className="font-mono-ui grid shrink-0 grid-cols-[62px_1fr_112px_138px_100px] px-4 py-1 text-[10px] font-extrabold tracking-[0.14em] text-[#64748B]">
                <span>{ui.leaderboard.colRank}</span>
                <span>{ui.leaderboard.colPlayer}</span>
                <span>{ui.leaderboard.colStatus}</span>
                <span>{ui.leaderboard.colTurnsTime}</span>
                <span className="text-right">{ui.leaderboard.colScore}</span>
              </div>
            )}

            {/* Rows List */}
            <div className={`flex flex-col gap-2 ${portraitMode ? '' : 'min-h-0 flex-1 overflow-y-auto pr-1 pb-4'}`}>
              {loading ? (
                <div className="font-mono-ui py-10 text-center text-[12px] font-bold text-[#64748B]">
                  LOADING RANKINGS...
                </div>
              ) : entries.length === 0 ? (
                <ArkFrame
                  chamfer={{ tl: 8, tr: 4, br: 12, bl: 4 }}
                  fill="#FFFDF8"
                  stroke="#CBD5E1"
                  strokeWidth={1.4}
                  className="w-full"
                >
                  <div className="py-10 text-center text-[13px] font-bold text-[#64748B]">
                    {ui.leaderboard.emptyState}
                  </div>
                </ArkFrame>
              ) : (
                entries.map((e) => renderEntryRow(e, portraitMode))
              )}
            </div>
          </div>

          {/* RIGHT (Desktop): Submit / Identity Panel */}
          {!portraitMode && <div className="sticky top-0">{renderSubmitPanel(false)}</div>}
        </div>

        {/* Mobile Bottom Anchored Submit Sheet */}
        {portraitMode && (
          <div className="relative z-20 shrink-0 bg-gradient-to-t from-[#F5EFE0] via-[#F5EFE0]/95 to-transparent px-2.5 pb-2.5 pt-2">
            {renderSubmitPanel(true)}
          </div>
        )}
      </main>
    </div>
  );
}
