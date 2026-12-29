import { useCallback, useEffect, useState } from 'react';
import { ArrowLeft, Lock, RefreshCw } from 'lucide-react';
import { useI18n } from '../i18n';
import {
  checkCoopRoomExists,
  createCoopRoom,
  listPublicCoopRooms,
} from '../services/coopClient';
import type { IdentityState } from '../services/identity';
import type { AuthUser } from '../services/leaderboardApi';
import type { CoopPlayerProfile, CoopPublicRoomSummary } from '../shared/coopTypes';
import { useViewportSize } from '../ui/useViewportSize';
import { ArkFrame } from './ArkShapes';
import { IdentityBar } from './IdentityBar';
import { SettingsButton } from './SettingsButton';

export function CoopLobbyScreen({
  identity,
  authUser,
  githubOAuthEnabled,
  onBack,
  onEnterRoom,
  onRerollGuest,
  onSelectHistoryCodename,
  onDeleteHistoryCodename,
  onLinkGithub,
  onLogoutGithub,
}: {
  identity: IdentityState;
  authUser: AuthUser | null;
  githubOAuthEnabled: boolean;
  onBack: () => void;
  onEnterRoom: (roomCode: string) => void;
  onRerollGuest: () => void;
  onSelectHistoryCodename: (name: string) => void;
  onDeleteHistoryCodename?: (name: string) => void;
  onLinkGithub: () => void;
  onLogoutGithub: () => void;
}) {
  const { ui } = useI18n();
  const { isCompact, isCompactLandscape } = useViewportSize();
  const portraitMode = isCompact && !isCompactLandscape;

  const [joinCode, setJoinCode] = useState('');
  const [isPublic, setIsPublic] = useState(true);
  const [rooms, setRooms] = useState<CoopPublicRoomSummary[]>([]);
  const [loadingRooms, setLoadingRooms] = useState(true);
  const [busy, setBusy] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const loadRooms = useCallback(async () => {
    setLoadingRooms(true);
    const list = await listPublicCoopRooms();
    setRooms(list);
    setLoadingRooms(false);
  }, []);

  useEffect(() => {
    loadRooms();
    const t = window.setInterval(loadRooms, 8000);
    return () => window.clearInterval(t);
  }, [loadRooms]);

  const myProfile: CoopPlayerProfile = authUser
    ? {
        playerId: `gh_${authUser.id}`,
        displayName: `@${authUser.login}`,
        authType: 'github',
        avatarUrl: authUser.avatarUrl,
      }
    : {
        playerId: identity.guestToken,
        displayName: identity.activeCodename,
        authType: 'guest',
      };

  const handleJoin = async () => {
    const cleaned = joinCode.replace(/[^a-zA-Z0-9]/g, '').toUpperCase();
    if (cleaned.length < 4) {
      setErrorMsg(ui.coop.joinInvalid);
      return;
    }
    setErrorMsg(null);
    setBusy(true);
    const info = await checkCoopRoomExists(cleaned);
    setBusy(false);
    if (!info.exists) {
      setErrorMsg(ui.coop.joinNotFound);
      return;
    }
    onEnterRoom(cleaned);
  };

  const handleCreate = async () => {
    if (busy) return;
    setErrorMsg(null);
    setBusy(true);
    const res = await createCoopRoom(myProfile, isPublic);
    setBusy(false);
    if (!res.ok || !res.roomCode) {
      setErrorMsg(res.error || 'create_failed');
      return;
    }
    onEnterRoom(res.roomCode);
  };

  return (
    <div
      data-screen="coop-lobby"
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
          portraitMode ? 'top-[48px] h-[26px] w-[26px]' : 'top-[56px] h-[92px] w-[92px]'
        }`}
        style={{ clipPath: 'polygon(0 0, 100% 0, 0 100%)' }}
      />
      <div
        aria-hidden="true"
        className={`pointer-events-none absolute bottom-0 right-0 bg-[#F0BE00] ${
          portraitMode ? 'h-[56px] w-[56px]' : 'h-[138px] w-[138px]'
        }`}
        style={{ clipPath: 'polygon(100% 0, 100% 100%, 0 100%)' }}
      />
      {!portraitMode && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute right-10 top-[72px] select-none font-display text-[122px] font-bold leading-none tracking-[0.04em] text-transparent"
          style={{ WebkitTextStroke: '2px rgba(24,26,31,0.08)' }}
        >
          LOBBY // 4P
        </div>
      )}

      {/* Top Bar */}
      <header
        className={`relative z-30 flex shrink-0 items-center justify-between border-b-[1.5px] border-[#181A1F] bg-[#F5EFE0]/94 ${
          portraitMode ? 'h-[48px] px-3' : 'h-[56px] px-7'
        }`}
      >
        <div className="flex items-center gap-3">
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
                <span className="font-mono-ui text-[12px] font-bold tracking-[0.16em] text-[#475569]">
                  CO-OP LOBBY
                </span>
                <span className="font-bold text-[#94A3B8]">//</span>
              </>
            )}
            <span className={`font-black tracking-[0.06em] text-[#181A1F] ${portraitMode ? 'text-[13px]' : 'text-[15px]'}`}>
              {ui.coop.lobbyTitle}
            </span>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-2">
          <IdentityBar
            identity={identity}
            authUser={authUser}
            githubOAuthEnabled={githubOAuthEnabled}
            compact={portraitMode}
            onRerollGuest={onRerollGuest}
            onSelectHistoryCodename={onSelectHistoryCodename}
            onDeleteHistoryCodename={onDeleteHistoryCodename}
            onLinkGithub={onLinkGithub}
            onLogoutGithub={onLogoutGithub}
          />
          <SettingsButton
            className={portraitMode ? 'h-[30px] w-[30px]' : 'h-[32px] w-[32px]'}
          />
        </div>
      </header>

      {/* Main Content (Pure Lobby — NO teammate slots, NO player cap selector) */}
      <main className="relative z-10 flex min-h-0 flex-1 items-center justify-center overflow-y-auto px-3.5 py-4 sm:px-8">
        <div
          className={`w-full ${
            portraitMode
              ? 'flex max-w-[420px] flex-col gap-3'
              : 'grid max-w-[1180px] grid-cols-[1fr_1.48fr] items-stretch gap-6'
          }`}
        >
          {/* Left column: Join by code + Create Room */}
          <div className="flex flex-col gap-4">
            <ArkFrame
              chamfer={{ tl: 14, tr: 6, br: 20, bl: 6 }}
              fill="#FFFDF8"
              stroke="#181A1F"
              strokeWidth={2}
              strokeOnTop
              shadow="drop-shadow(0 12px 24px rgba(24,26,31,0.12))"
              className="w-full"
            >
              <div className="flex w-full flex-col">
                <div className="relative h-1.5 w-full bg-[#1D2026]">
                  <span className="absolute left-0 top-0 h-1.5 w-24 bg-[#F0BE00]" />
                </div>
                <div className="flex flex-col gap-3 p-4 sm:p-5">
                  <div>
                    <div className="font-mono-ui text-[10px] font-bold tracking-[0.14em] text-[#64748B]">
                      {ui.coop.joinSub}
                    </div>
                    <div className="mt-0.5 text-[20px] font-black text-[#181A1F] sm:text-[22px]">
                      {ui.coop.joinTitle}
                    </div>
                  </div>
                  <div className="flex gap-2">
                    <input
                      data-coop-code-input=""
                      type="text"
                      value={joinCode}
                      onChange={(e) => {
                        setJoinCode(e.target.value.toUpperCase());
                        setErrorMsg(null);
                      }}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') handleJoin();
                      }}
                      placeholder="EV4092"
                      maxLength={8}
                      className="font-mono-ui h-[44px] min-w-0 flex-1 border-[1.5px] border-[#181A1F] bg-[#F5EFE0] px-3.5 text-[15px] font-bold tracking-[0.14em] text-[#181A1F] placeholder:text-[#94A3B8] focus:border-[#2563EB] focus:outline-none"
                    />
                    <button
                      type="button"
                      data-coop-join-btn=""
                      disabled={busy}
                      onClick={handleJoin}
                      className="cursor-pointer disabled:opacity-60"
                    >
                      <ArkFrame
                        chamfer={{ tl: 4, tr: 6, br: 4, bl: 6 }}
                        fill="#F0BE00"
                        stroke="#181A1F"
                        strokeWidth={1.5}
                        className="h-[44px]"
                      >
                        <span className="whitespace-nowrap px-5 text-[13.5px] font-black text-[#181A1F]">
                          {ui.coop.joinBtn}
                        </span>
                      </ArkFrame>
                    </button>
                  </div>
                  {errorMsg && (
                    <div className="border border-[#E04832] bg-[#FEF2F2] px-3 py-1.5 text-[11.5px] font-bold text-[#B91C1C]">
                      {errorMsg}
                    </div>
                  )}
                </div>
              </div>
            </ArkFrame>

            <ArkFrame
              chamfer={{ tl: 14, tr: 6, br: 20, bl: 6 }}
              fill="#FFFDF8"
              stroke="#181A1F"
              strokeWidth={2}
              strokeOnTop
              shadow="drop-shadow(0 12px 24px rgba(24,26,31,0.12))"
              className="w-full flex-1"
            >
              <div className="flex h-full w-full flex-col">
                <div className="h-1.5 w-full bg-[#2563EB]" />
                <div className="flex flex-1 flex-col gap-3.5 p-4 sm:p-5">
                  <div>
                    <div className="font-mono-ui text-[10px] font-bold tracking-[0.14em] text-[#2563EB]">
                      CREATE ROOM // 1–4P AUTO
                    </div>
                    <div className="mt-0.5 text-[20px] font-black text-[#181A1F] sm:text-[22px]">
                      {ui.coop.createTitle}
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => setIsPublic(true)}
                      className={`cursor-pointer border-[1.8px] py-2.5 text-[12px] font-black transition-colors ${
                        isPublic
                          ? 'border-[#2563EB] bg-[#EFF6FF] text-[#1D4ED8]'
                          : 'border-[#CBD5E1] bg-[#F8FAFC] text-[#64748B]'
                      }`}
                    >
                      {ui.coop.visibilityPublic}
                    </button>
                    <button
                      type="button"
                      onClick={() => setIsPublic(false)}
                      className={`flex cursor-pointer items-center justify-center gap-1.5 border-[1.8px] py-2.5 text-[12px] font-black transition-colors ${
                        !isPublic
                          ? 'border-[#181A1F] bg-[#1D2026] text-[#F0BE00]'
                          : 'border-[#CBD5E1] bg-[#F8FAFC] text-[#64748B]'
                      }`}
                    >
                      <Lock size={12} />
                      <span>{ui.coop.visibilityPrivate}</span>
                    </button>
                  </div>

                  <button
                    type="button"
                    data-coop-create-btn=""
                    disabled={busy}
                    onClick={handleCreate}
                    className="mt-auto w-full cursor-pointer transition-transform duration-150 hover:-translate-y-0.5 disabled:opacity-60"
                  >
                    <ArkFrame
                      chamfer={{ tl: 8, tr: 4, br: 14, bl: 4 }}
                      fill="#1D2026"
                      stroke="#181A1F"
                      strokeWidth={1.6}
                      cornerAccent="yellow-br"
                      className="h-[48px] w-full"
                    >
                      <span className="flex items-center justify-center gap-2 text-[14px] font-black tracking-[0.06em] text-[#FFFDF8]">
                        <span>{busy ? '...' : ui.coop.createBtn}</span>
                      </span>
                    </ArkFrame>
                  </button>
                </div>
              </div>
            </ArkFrame>
          </div>

          {/* Right column: Public Room List */}
          <ArkFrame
            chamfer={{ tl: 16, tr: 6, br: 24, bl: 6 }}
            fill="#FFFDF8"
            stroke="#181A1F"
            strokeWidth={2}
            strokeOnTop
            shadow="drop-shadow(0 14px 28px rgba(24,26,31,0.14))"
            className="w-full"
          >
            <div className="flex h-full w-full flex-col">
              <div className="flex items-center justify-between bg-[#1D2026] px-4 py-3 text-[#FFFDF8] sm:px-6 sm:py-3.5">
                <div className="flex items-center gap-2">
                  <span className="inline-block h-2 w-2 bg-[#0D9488]" />
                  <span className="font-mono-ui text-[11px] font-bold tracking-[0.12em] sm:text-[12px]">
                    {ui.coop.publicRoomsTitle}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={loadRooms}
                  className="flex cursor-pointer items-center gap-1.5 border border-white/25 px-2.5 py-1 text-[11px] font-bold text-[#FFFDF8] hover:border-[#F0BE00] hover:text-[#F0BE00]"
                >
                  <RefreshCw size={11} className={loadingRooms ? 'animate-spin' : ''} />
                  <span>{ui.coop.refreshBtn}</span>
                </button>
              </div>

              <div className="flex flex-1 flex-col gap-2.5 p-4 sm:p-5">
                {rooms.length === 0 ? (
                  <div className="flex flex-1 flex-col items-center justify-center py-10 text-center text-[13px] font-bold text-[#64748B]">
                    {ui.coop.emptyRooms}
                  </div>
                ) : (
                  rooms.map((r) => (
                    <div
                      key={r.roomCode}
                      className="flex items-center justify-between gap-2 border-[1.4px] border-[#181A1F] bg-[#F5EFE0] px-3.5 py-3 sm:px-4"
                    >
                      <div className="flex min-w-0 flex-wrap items-center gap-2 sm:gap-3">
                        <span className="font-mono-ui text-[14px] font-extrabold text-[#2563EB] sm:text-[15px]">
                          #{r.roomCode}
                        </span>
                        <span className="truncate text-[12.5px] font-black text-[#181A1F] sm:text-[13.5px]">
                          {r.hostName}
                        </span>
                        <span className="font-mono-ui bg-[#1D2026] px-2 py-0.5 text-[10.5px] font-bold text-[#F0BE00]">
                          {r.playerCount}P
                        </span>
                        <span className="text-[11px] font-bold text-[#0D9488]">
                          {r.phase === 'staging' ? ui.coop.statusStaging : ui.coop.statusWaiting}
                        </span>
                      </div>
                      <button
                        type="button"
                        data-coop-enter-room={r.roomCode}
                        onClick={() => onEnterRoom(r.roomCode)}
                        className="shrink-0 cursor-pointer bg-[#1D2026] px-3.5 py-1.5 text-[12px] font-black text-[#FFFDF8] transition-colors hover:bg-[#2563EB]"
                      >
                        {ui.coop.enterRoomBtn}
                      </button>
                    </div>
                  ))
                )}
              </div>
            </div>
          </ArkFrame>
        </div>
      </main>
    </div>
  );
}
