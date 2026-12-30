import { useEffect, useState } from 'react';
import { Cookie } from 'lucide-react';
import { useI18n } from '../i18n';
import { ArkFrame } from './ArkShapes';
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
      <ArkFrame
        chamfer={{ tl: 14, tr: 0, br: 14, bl: 0 }}
        fill="rgba(255,253,248,0.97)"
        stroke="#181A1F"
        strokeWidth={1.8}
        cornerAccent="yellow-tl-stripes"
        shadow="drop-shadow(0 12px 28px rgba(24,26,31,0.24))"
        className="pointer-events-auto w-full max-w-[940px]"
      >
        <div className="flex w-full flex-col overflow-hidden text-[#181A1F]">
          <div className="flex h-[3px] w-full shrink-0">
            <div className="w-20 bg-[#F0BE00]" />
            <div className="flex-1 bg-[#181A1F]" />
          </div>
          <div className="flex w-full flex-col gap-2.5 px-4 py-2.5 sm:flex-row sm:items-center sm:justify-between sm:gap-4">
            <div className="flex min-w-0 items-start gap-2.5 pl-1">
              <ArkFrame
                chamfer={{ tl: 5, tr: 2, br: 5, bl: 2 }}
                fill="#1D2026"
                stroke="#181A1F"
                strokeWidth={1.1}
                className="mt-0.5 h-7 w-7 shrink-0"
              >
                <Cookie size={14} strokeWidth={2.3} className="text-[#F0BE00]" />
              </ArkFrame>
              <p className="m-0 text-left text-[11px] leading-relaxed text-[#2B2F38] sm:text-[11.5px]">
                <span className="mr-1.5 inline-flex items-center gap-1 font-black text-[#181A1F]">
                  <span
                    aria-hidden="true"
                    className="inline-block h-2.5 w-1.5 bg-[#F0BE00]"
                    style={{ transform: 'skewX(-24deg)' }}
                  />
                  {ui.legal.cookieTitle}
                </span>
                <span>{ui.legal.cookieBody}</span>{' '}
                <button
                  type="button"
                  onClick={() => onOpenLegal('privacy')}
                  className="cursor-pointer font-black text-[#2563EB] underline underline-offset-2 hover:text-[#1D4ED8]"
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
                className="touch-safe-button cursor-pointer transition-transform hover:-translate-y-0.5"
              >
                <ArkFrame
                  chamfer={{ tl: 8, tr: 3, br: 8, bl: 3 }}
                  fill="#F5EFE0"
                  stroke="rgba(24,26,31,0.45)"
                  strokeWidth={1.3}
                  className="h-[34px]"
                >
                  <span className="whitespace-nowrap px-3 text-[11px] font-black text-[#181A1F]">
                    {ui.legal.cookieEssentialBtn}
                  </span>
                </ArkFrame>
              </button>
              <button
                type="button"
                data-cookie-accept="true"
                onClick={() => choose('accepted')}
                className="touch-safe-button cursor-pointer transition-transform hover:-translate-y-0.5"
              >
                <ArkFrame
                  chamfer={{ tl: 8, tr: 3, br: 8, bl: 3 }}
                  fill="#1D2026"
                  stroke="#181A1F"
                  strokeWidth={1.4}
                  cornerAccent="yellow-br"
                  className="h-[34px]"
                >
                  <span className="whitespace-nowrap px-4 text-[11px] font-black tracking-[0.04em] text-[#F0BE00]">
                    {ui.legal.cookieAcceptBtn}
                  </span>
                </ArkFrame>
              </button>
            </div>
          </div>
        </div>
      </ArkFrame>
    </div>
  );
}
