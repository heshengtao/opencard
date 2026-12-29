import { useEffect, useRef, useState } from 'react';
import { ChevronDown, Dices, LogIn, LogOut, X } from 'lucide-react';
import { useI18n } from '../i18n';
import type { IdentityState } from '../services/identity';
import type { AuthUser } from '../services/leaderboardApi';
import { splitGuestCodename } from '../shared/codenames';
import { ArkFrame } from './ArkShapes';

export function GithubGlyph({ size = 14, className = '' }: { size?: number; className?: string }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="currentColor"
      className={`shrink-0 ${className}`}
      aria-hidden="true"
    >
      <path d="M12 0C5.37 0 0 5.37 0 12c0 5.31 3.435 9.795 8.205 11.385.6.105.825-.255.825-.57 0-.285-.015-1.23-.015-2.235-3.015.555-3.795-.735-4.035-1.41-.135-.345-.72-1.41-1.23-1.695-.42-.225-1.02-.78-.015-.795.945-.015 1.62.87 1.845 1.23 1.08 1.815 2.805 1.305 3.495.99.105-.78.42-1.305.765-1.605-2.67-.3-5.46-1.335-5.46-5.925 0-1.305.465-2.385 1.23-3.225-.12-.3-.54-1.53.12-3.18 0 0 1.005-.315 3.3 1.23.96-.27 1.98-.405 3-.405s2.04.135 3 .405c2.295-1.56 3.3-1.23 3.3-1.23.66 1.65.24 2.88.12 3.18.765.84 1.23 1.905 1.23 3.225 0 4.605-2.805 5.625-5.475 5.925.435.375.81 1.095.81 2.22 0 1.605-.015 2.895-.015 3.3 0 .315.225.69.825.57A12.02 12.02 0 0 0 24 12c0-6.63-5.37-12-12-12z" />
    </svg>
  );
}

export function GoogleGlyph({ size = 14, className = '' }: { size?: number; className?: string }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      className={`shrink-0 ${className}`}
      aria-hidden="true"
    >
      <path
        fill="#4285F4"
        d="M23.745 12.27c0-.79-.07-1.54-.19-2.27h-11.3v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z"
      />
      <path
        fill="#34A853"
        d="M12.255 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96h-3.98v3.09C3.515 21.3 7.615 24 12.255 24z"
      />
      <path
        fill="#FBBC05"
        d="M5.525 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62h-3.98a11.86 11.86 0 0 0 0 10.76l3.98-3.09z"
      />
      <path
        fill="#EA4335"
        d="M12.255 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C18.205 1.19 15.495 0 12.255 0c-4.64 0-8.74 2.7-10.71 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z"
      />
    </svg>
  );
}

export function IdentityBar({
  identity,
  authUser,
  githubOAuthEnabled,
  googleOAuthEnabled,
  compact = false,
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
  compact?: boolean;
  onRerollGuest: () => void;
  onSelectHistoryCodename: (name: string) => void;
  onDeleteHistoryCodename?: (name: string) => void;
  onLinkGithub: () => void;
  onLinkGoogle: () => void;
  onLogout: () => void;
}) {
  const { ui } = useI18n();
  const [open, setOpen] = useState(false);
  const [loginOpen, setLoginOpen] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const wrapRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open && !loginOpen && !notice) return;
    const onDown = (e: MouseEvent) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) {
        setOpen(false);
        setLoginOpen(false);
        setNotice(null);
      }
    };
    window.addEventListener('mousedown', onDown);
    return () => window.removeEventListener('mousedown', onDown);
  }, [open, loginOpen, notice]);

  const { label, tag } = splitGuestCodename(identity.activeCodename);

  const handleGithubClick = () => {
    if (!githubOAuthEnabled) {
      setNotice(ui.identity.githubNotConfigured);
      return;
    }
    setLoginOpen(false);
    setNotice(null);
    onLinkGithub();
  };

  const handleGoogleClick = () => {
    if (!googleOAuthEnabled) {
      setNotice(ui.identity.googleNotConfigured);
      return;
    }
    setLoginOpen(false);
    setNotice(null);
    onLinkGoogle();
  };

  if (authUser) {
    const isGoogle = authUser.provider === 'google';
    const badgeLabel = isGoogle ? ui.identity.googleBadge : ui.identity.githubBadge;
    return (
      <div ref={wrapRef} className="relative z-40">
        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          className="touch-safe-button cursor-pointer"
        >
          <ArkFrame
            chamfer={{ tl: 6, tr: 6, br: 10, bl: 6 }}
            fill={isGoogle ? '#FFFDF8' : '#1D2026'}
            stroke="#181A1F"
            strokeWidth={1.4}
            className={compact ? 'h-[30px]' : 'h-[36px]'}
          >
            <span className={`flex items-center gap-2 ${compact ? 'px-2' : 'px-3'}`}>
              {authUser.avatarUrl ? (
                <img
                  src={authUser.avatarUrl}
                  alt={authUser.displayName}
                  className={compact ? 'h-4 w-4 rounded-sm object-cover' : 'h-5 w-5 rounded-sm object-cover'}
                />
              ) : isGoogle ? (
                <GoogleGlyph size={compact ? 12 : 14} />
              ) : (
                <GithubGlyph size={compact ? 12 : 14} className="text-[#FFFDF8]" />
              )}
              <span
                className={`font-mono-ui font-bold ${isGoogle ? 'text-[#181A1F]' : 'text-[#FFFDF8]'} ${
                  compact ? 'max-w-[82px] truncate text-[10px]' : 'max-w-[140px] truncate text-[12px]'
                }`}
              >
                {authUser.displayName}
              </span>
              {!compact && (
                <span
                  className={`font-mono-ui px-1.5 py-0.5 text-[9.5px] font-bold text-[#FFFDF8] ${
                    isGoogle ? 'bg-[#2563EB]' : 'bg-[#0D9488]'
                  }`}
                >
                  {badgeLabel}
                </span>
              )}
              <ChevronDown size={compact ? 11 : 13} className={isGoogle ? 'text-[#64748B]' : 'text-[#94A3B8]'} />
            </span>
          </ArkFrame>
        </button>

        {open && (
          <div className="absolute right-0 top-[calc(100%+6px)] z-50 w-[232px]">
            <ArkFrame
              chamfer={{ tl: 8, tr: 4, br: 12, bl: 4 }}
              fill="#FFFDF8"
              stroke="#181A1F"
              strokeWidth={1.6}
              shadow="drop-shadow(0 10px 24px rgba(24,26,31,0.22))"
            >
              <div className="flex flex-col gap-2 p-3">
                <div className="flex items-center justify-between gap-2 border-b border-[#CBD5E1] pb-2">
                  <span className="font-mono-ui truncate text-[11px] font-bold text-[#181A1F]">
                    {authUser.displayName}
                  </span>
                  <span
                    className={`font-mono-ui shrink-0 px-1.5 py-0.5 text-[9px] font-bold ${
                      isGoogle
                        ? 'bg-[#DBEAFE] text-[#1D4ED8]'
                        : 'bg-[#CCFBF1] text-[#0F766E]'
                    }`}
                  >
                    {badgeLabel}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setOpen(false);
                    onLogout();
                  }}
                  className="flex cursor-pointer items-center justify-center gap-1.5 border border-[#E04832] bg-[#FEF2F2] px-3 py-1.5 text-[11px] font-black text-[#B91C1C] transition-colors hover:bg-[#FEE2E2]"
                >
                  <LogOut size={12} />
                  <span>{ui.identity.logoutBtn}</span>
                </button>
              </div>
            </ArkFrame>
          </div>
        )}
      </div>
    );
  }

  return (
    <div ref={wrapRef} className="relative z-40 flex items-center gap-1.5 sm:gap-2.5">
      <button
        type="button"
        onClick={() => {
          setLoginOpen(false);
          setNotice(null);
          setOpen((v) => !v);
        }}
        className="touch-safe-button cursor-pointer"
        title={identity.activeCodename}
      >
        <ArkFrame
          chamfer={{ tl: 5, tr: 5, br: 8, bl: 5 }}
          fill="#FFFDF8"
          stroke="#181A1F"
          strokeWidth={compact ? 1.2 : 1.5}
          className={compact ? 'h-[30px]' : 'h-[36px]'}
        >
          <span className={`flex items-center ${compact ? 'gap-1.5 px-2' : 'gap-2 px-3'}`}>
            <span
              className={`flex shrink-0 items-center justify-center bg-[#F0BE00] text-[#181A1F] ${
                compact ? 'h-4 w-4' : 'h-5 w-5'
              }`}
            >
              <Dices size={compact ? 10 : 12} strokeWidth={2.4} />
            </span>
            <span
              className={`font-black text-[#181A1F] whitespace-nowrap ${
                compact ? 'max-w-[92px] truncate text-[10.5px]' : 'text-[12px]'
              }`}
            >
              {label}
            </span>
            {!compact && tag && (
              <span className="font-mono-ui text-[11px] font-bold text-[#64748B]">{tag}</span>
            )}
            <ChevronDown size={compact ? 10 : 12} className="text-[#64748B]" />
          </span>
        </ArkFrame>
      </button>

      <button
        type="button"
        onClick={() => {
          setOpen(false);
          setNotice(null);
          setLoginOpen((v) => !v);
        }}
        className="touch-safe-button cursor-pointer transition-transform duration-150 hover:-translate-y-0.5"
        aria-label={ui.identity.linkAccount}
        title={ui.identity.linkAccount}
      >
        <ArkFrame
          chamfer={{ tl: 5, tr: 5, br: 8, bl: 5 }}
          fill="#1D2026"
          stroke="#181A1F"
          strokeWidth={compact ? 1.2 : 1.5}
          cornerAccent={compact ? undefined : 'yellow-br'}
          className={compact ? 'h-[30px] w-[30px]' : 'h-[36px]'}
        >
          <span className={`flex items-center justify-center text-[#FFFDF8] ${compact ? '' : 'gap-1.5 px-3.5'}`}>
            {compact ? (
              <LogIn size={13} />
            ) : (
              <>
                <span className="flex items-center -space-x-1">
                  <GithubGlyph size={13} className="text-[#FFFDF8]" />
                  <span className="flex h-[15px] w-[15px] items-center justify-center rounded-full bg-[#FFFDF8] ring-1 ring-[#1D2026]">
                    <GoogleGlyph size={10} />
                  </span>
                </span>
                <span className="whitespace-nowrap text-[12px] font-extrabold tracking-[0.04em]">
                  {ui.identity.linkAccount}
                </span>
                <ChevronDown size={12} className="text-[#94A3B8]" />
              </>
            )}
          </span>
        </ArkFrame>
      </button>

      {loginOpen && (
        <div className="absolute right-0 top-[calc(100%+6px)] z-50 w-[256px]">
          <ArkFrame
            chamfer={{ tl: 10, tr: 4, br: 14, bl: 4 }}
            fill="#FFFDF8"
            stroke="#181A1F"
            strokeWidth={1.6}
            shadow="drop-shadow(0 12px 26px rgba(24,26,31,0.22))"
          >
            <div className="flex flex-col gap-2 p-3">
              <div className="text-[10px] font-bold text-[#64748B]">
                {ui.identity.chooseProviderHint}
              </div>
              <button
                type="button"
                onClick={handleGithubClick}
                className="flex h-9 w-full cursor-pointer items-center justify-center gap-2 border-[1.4px] border-[#181A1F] bg-[#1D2026] px-3 text-[11.5px] font-black text-[#FFFDF8] transition-colors hover:bg-[#2B303A]"
              >
                <GithubGlyph size={14} />
                <span>{ui.identity.linkGithub}</span>
              </button>
              <button
                type="button"
                onClick={handleGoogleClick}
                className="flex h-9 w-full cursor-pointer items-center justify-center gap-2 border-[1.4px] border-[#181A1F] bg-[#FFFDF8] px-3 text-[11.5px] font-black text-[#181A1F] transition-colors hover:bg-[#F1F5F9]"
              >
                <GoogleGlyph size={14} />
                <span>{ui.identity.linkGoogle}</span>
              </button>
              {notice && (
                <div className="border border-[#F0BE00] bg-[#1D2026] p-2 text-[10.5px] font-medium leading-relaxed text-[#FFFDF8]">
                  {notice}
                </div>
              )}
            </div>
          </ArkFrame>
        </div>
      )}

      {open && (
        <div className="absolute right-0 top-[calc(100%+6px)] z-50 w-[268px]">
          <ArkFrame
            chamfer={{ tl: 10, tr: 4, br: 14, bl: 4 }}
            fill="#FFFDF8"
            stroke="#181A1F"
            strokeWidth={1.6}
            shadow="drop-shadow(0 12px 26px rgba(24,26,31,0.22))"
          >
            <div className="flex flex-col gap-2.5 p-3">
              <div className="flex items-center gap-2">
                <div className="flex h-9 min-w-0 flex-1 items-center justify-between border border-[#181A1F] bg-[#F5EFE0] px-2.5">
                  <span className="truncate text-[12px] font-black text-[#181A1F]">{label}</span>
                  <span className="font-mono-ui ml-1 shrink-0 text-[10.5px] font-bold text-[#64748B]">
                    {tag}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={onRerollGuest}
                  className="flex h-9 shrink-0 cursor-pointer items-center gap-1 border border-[#181A1F] bg-[#F0BE00] px-2.5 text-[11px] font-black text-[#181A1F] hover:brightness-95"
                >
                  <Dices size={13} />
                  <span>{ui.identity.rerollBtn}</span>
                </button>
              </div>
              <div className="text-[10px] font-bold text-[#64748B]">{ui.identity.historyTitle}</div>
              <div className="flex max-h-[168px] flex-col gap-1 overflow-y-auto pr-0.5">
                {identity.historyCodenames.length === 0 ? (
                  <div className="py-2 text-center text-[11px] text-[#94A3B8]">
                    {ui.identity.historyEmpty}
                  </div>
                ) : (
                  identity.historyCodenames.map((item) => {
                    const active = item.codename === identity.activeCodename;
                    const parts = splitGuestCodename(item.codename);
                    return (
                      <div key={item.codename} className="flex items-stretch gap-1">
                        <button
                          type="button"
                          onClick={() => {
                            onSelectHistoryCodename(item.codename);
                            setOpen(false);
                          }}
                          className={`flex min-w-0 flex-1 cursor-pointer items-center justify-between px-2.5 py-1.5 text-left text-[11px] transition-colors ${
                            active
                              ? 'border-[1.5px] border-[#181A1F] bg-[#FFFBEF] font-black text-[#181A1F]'
                              : 'border border-[#CBD5E1] bg-[#F8FAFC] font-bold text-[#334155] hover:border-[#181A1F]'
                          }`}
                        >
                          <span className="truncate">
                            {parts.label}{' '}
                            <span className="font-mono-ui text-[10px] font-bold text-[#64748B]">
                              {parts.tag}
                            </span>
                          </span>
                          {active ? (
                            <span className="font-mono-ui ml-2 shrink-0 bg-[#F0BE00] px-1.5 py-0.5 text-[9px] font-black text-[#181A1F]">
                              {ui.identity.currentTag}
                            </span>
                          ) : (
                            <span className="font-mono-ui ml-2 shrink-0 text-[9.5px] text-[#64748B]">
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
                  })
                )}
              </div>
            </div>
          </ArkFrame>
        </div>
      )}

      {notice && !loginOpen && (
        <div className="absolute right-0 top-[calc(100%+6px)] z-50 w-[280px]">
          <ArkFrame
            chamfer={{ tl: 8, tr: 4, br: 12, bl: 4 }}
            fill="#1D2026"
            stroke="#F0BE00"
            strokeWidth={1.6}
            shadow="drop-shadow(0 12px 24px rgba(24,26,31,0.28))"
          >
            <div className="p-3 text-[11px] font-medium leading-relaxed text-[#FFFDF8]">
              {notice}
            </div>
          </ArkFrame>
        </div>
      )}
    </div>
  );
}
