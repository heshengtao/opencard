import { useEffect, useState } from 'react';
import { Cookie } from 'lucide-react';
import { useI18n } from '../i18n';
import type { LegalTab } from './LegalModal';

export const COOKIE_CONSENT_KEY = 'opencard_cookie_consent_v1';
export type CookieConsentChoice = 'accepted' | 'essential_only';

function readConsent(): CookieConsentChoice | null {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return 'accepted';
    const raw = window.localStorage.getItem(COOKIE_CONSENT_KEY);
    return raw === 'accepted' || raw === 'essential_only' ? raw : null;
  } catch {
    return 'accepted';
  }
}

function saveConsent(choice: CookieConsentChoice): void {
  try {
    window.localStorage.setItem(COOKIE_CONSENT_KEY, choice);
  } catch {
    // Ignore storage quota / private mode failures
  }
}

export function CookieConsentBanner({
  onOpenLegal,
}: {
  onOpenLegal: (tab?: LegalTab) => void;
}) {
  const { ui } = useI18n();
  const [choice, setChoice] = useState<CookieConsentChoice | null>(() => readConsent());

  useEffect(() => {
    setChoice(readConsent());
  }, []);

  if (choice !== null) return null;

  const choose = (next: CookieConsentChoice) => {
    saveConsent(next);
    setChoice(next);
  };

  return (
    <div
      role="dialog"
      aria-live="polite"
      aria-label={ui.legal.cookieTitle}
      data-cookie-banner="true"
      className="pointer-events-none fixed inset-x-0 bottom-0 z-[85] flex justify-center px-3"
      style={{ paddingBottom: 'calc(0.65rem + env(safe-area-inset-bottom, 0px))' }}
    >
      <div className="pointer-events-auto flex w-full max-w-[920px] flex-col gap-2 border-2 border-[#181A1F] bg-[#FFFDF8]/97 px-3.5 py-2.5 text-[#181A1F] shadow-[0_10px_30px_rgba(24,26,31,0.22)] sm:flex-row sm:items-center sm:justify-between sm:gap-4">
        <div className="flex min-w-0 items-start gap-2.5">
          <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center bg-[#181A1F] text-[#F0BE00]">
            <Cookie size={14} strokeWidth={2.3} />
          </span>
          <p className="m-0 text-[11px] leading-relaxed text-[#2B2F38] sm:text-[11.5px]">
            <strong className="mr-1.5 font-black text-[#181A1F]">{ui.legal.cookieTitle}</strong>
            <span>{ui.legal.cookieBody}</span>{' '}
            <button
              type="button"
              onClick={() => onOpenLegal('privacy')}
              className="cursor-pointer font-bold text-[#2563EB] underline underline-offset-2 hover:text-[#1D4ED8]"
            >
              {ui.legal.cookiePolicyLink}
            </button>
          </p>
        </div>
        <div className="flex shrink-0 items-center justify-end gap-2">
          <button
            type="button"
            data-cookie-essential="true"
            onClick={() => choose('essential_only')}
            className="touch-safe-button cursor-pointer whitespace-nowrap border border-[#181A1F]/40 bg-[#F5EFE0] px-3 py-1.5 text-[11px] font-bold text-[#181A1F] transition-colors hover:border-[#181A1F]"
          >
            {ui.legal.cookieEssentialBtn}
          </button>
          <button
            type="button"
            data-cookie-accept="true"
            onClick={() => choose('accepted')}
            className="touch-safe-button cursor-pointer whitespace-nowrap bg-[#181A1F] px-3.5 py-1.5 text-[11px] font-black text-[#F0BE00] transition-opacity hover:opacity-90"
          >
            {ui.legal.cookieAcceptBtn}
          </button>
        </div>
      </div>
    </div>
  );
}
