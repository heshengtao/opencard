import { useState } from 'react';
import { createPortal } from 'react-dom';
import { Copyright, FileText, ShieldCheck, X } from 'lucide-react';
import { useI18n } from '../i18n';
import { ArkFrame } from './ArkShapes';

export type LegalTab = 'terms' | 'privacy' | 'copyright';

export function LegalModal({
  initialTab = 'terms',
  onClose,
}: {
  initialTab?: LegalTab;
  onClose: () => void;
}) {
  const { ui } = useI18n();
  const [tab, setTab] = useState<LegalTab>(initialTab);

  if (typeof document === 'undefined') return null;

  const tabs: Array<{ id: LegalTab; label: string; icon: typeof FileText }> = [
    { id: 'terms', label: ui.legal.tabTerms, icon: FileText },
    { id: 'privacy', label: ui.legal.tabPrivacy, icon: ShieldCheck },
    { id: 'copyright', label: ui.legal.tabCopyright, icon: Copyright },
  ];

  const sections =
    tab === 'terms'
      ? ui.legal.termsSections
      : tab === 'privacy'
        ? ui.legal.privacySections
        : ui.legal.copyrightSections;

  return createPortal(
    <div
      data-modal-backdrop="legal"
      style={{ height: '100dvh' }}
      className="ark-backdrop-enter fixed inset-0 z-[98] flex items-center justify-center overflow-hidden bg-[#181A1F]/55 p-3 backdrop-blur-xs"
      onClick={(e) => {
        e.stopPropagation();
        onClose();
      }}
    >
      <div
        data-modal="legal"
        style={{ maxHeight: 'calc(100dvh - 24px)' }}
        className="flex w-full max-w-[660px] flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        <ArkFrame
          chamfer={{ tl: 0, tr: 14, br: 0, bl: 14 }}
          fill="#FFFDF8"
          stroke="#181A1F"
          strokeWidth={2}
          shadow="drop-shadow(0 20px 44px rgba(24,26,31,0.3))"
          className="w-full"
        >
          <div
            className="flex w-full flex-col text-[#181A1F]"
            style={{ maxHeight: 'calc(100dvh - 24px)' }}
          >
            <div className="flex h-[4px] w-full shrink-0">
              <div className="w-24 bg-[#F0BE00]" />
              <div className="flex-1 bg-[#181A1F]" />
            </div>

            <div className="flex shrink-0 items-center justify-between border-b border-[#181A1F]/14 px-4 py-3">
              <div>
                <h3 className="m-0 text-[16px] font-black tracking-[0.04em]">
                  {ui.legal.modalTitle}
                </h3>
                <p className="m-0 mt-0.5 font-mono-ui text-[9px] font-bold tracking-[0.12em] text-[#5B606B]">
                  {ui.legal.modalSubtitle}
                </p>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label={ui.common.close}
                className="touch-safe-button flex h-8 w-8 cursor-pointer items-center justify-center border border-[#181A1F]/35 bg-[#F5EFE0] text-[#181A1F]"
              >
                <X size={15} strokeWidth={2.4} />
              </button>
            </div>

            <div className="flex shrink-0 gap-1.5 border-b border-[#181A1F]/12 bg-[#F5EFE0]/70 px-4 py-2">
              {tabs.map((item) => {
                const Icon = item.icon;
                const active = tab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    data-legal-tab={item.id}
                    onClick={() => setTab(item.id)}
                    className={`touch-safe-button flex flex-1 cursor-pointer items-center justify-center gap-1.5 border px-2 py-1.5 text-[11px] font-black transition-colors ${
                      active
                        ? 'border-[#181A1F] bg-[#1D2026] text-[#F0BE00]'
                        : 'border-[#181A1F]/25 bg-[#FFFDF8] text-[#181A1F] hover:border-[#181A1F]'
                    }`}
                  >
                    <Icon size={12} strokeWidth={2.3} />
                    <span className="truncate">{item.label}</span>
                  </button>
                );
              })}
            </div>

            <div className="min-h-0 flex-1 space-y-3 overflow-y-auto px-4 py-3.5 text-left">
              {sections.map((sec, idx) => (
                <section
                  key={idx}
                  className="border-l-[3px] border-[#181A1F]/25 bg-[#F5EFE0]/60 px-3 py-2.5"
                >
                  <h4 className="m-0 text-[12px] font-black text-[#181A1F]">{sec.heading}</h4>
                  <p className="m-0 mt-1 whitespace-pre-line text-[11.5px] leading-relaxed text-[#3F444D]">
                    {sec.body}
                  </p>
                </section>
              ))}
            </div>

            <div className="flex shrink-0 items-center justify-end border-t border-[#181A1F]/14 px-4 py-2.5">
              <button
                type="button"
                onClick={onClose}
                className="touch-safe-button cursor-pointer bg-[#181A1F] px-5 py-1.5 text-[12px] font-black text-[#F0BE00]"
              >
                {ui.common.close}
              </button>
            </div>
          </div>
        </ArkFrame>
      </div>
    </div>,
    document.body
  );
}
