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
        className="flex w-full max-w-[680px] flex-col"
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
              <div className="flex items-center gap-2.5">
                <ArkFrame
                  chamfer={{ tl: 5, tr: 2, br: 5, bl: 2 }}
                  fill="#1D2026"
                  stroke="#181A1F"
                  strokeWidth={1.2}
                  className="h-9 w-9 shrink-0"
                >
                  <ShieldCheck size={16} strokeWidth={2.3} className="text-[#F0BE00]" />
                </ArkFrame>
                <div className="text-left">
                  <div className="flex items-center gap-1.5">
                    <span
                      aria-hidden="true"
                      className="h-2.5 w-2 shrink-0 bg-[#F0BE00]"
                      style={{ clipPath: 'polygon(0 0, 100% 50%, 0 100%)' }}
                    />
                    <h3 className="m-0 text-[16px] font-black leading-none tracking-[0.04em]">
                      {ui.legal.modalTitle}
                    </h3>
                  </div>
                  <p className="m-0 mt-1 font-mono-ui text-[9px] font-bold tracking-[0.14em] text-[#5B606B]">
                    {ui.legal.modalSubtitle}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label={ui.common.close}
                className="touch-safe-button cursor-pointer transition-transform hover:-translate-y-0.5"
              >
                <ArkFrame
                  chamfer={{ tl: 6, tr: 2, br: 6, bl: 2 }}
                  fill="#F5EFE0"
                  stroke="rgba(24,26,31,0.38)"
                  strokeWidth={1.3}
                  className="h-8 w-8"
                >
                  <X size={15} strokeWidth={2.4} className="text-[#181A1F]" />
                </ArkFrame>
              </button>
            </div>

            <div className="flex shrink-0 gap-2 border-b border-[#181A1F]/14 bg-[#F5EFE0]/70 px-4 py-2.5">
              {tabs.map((item) => {
                const Icon = item.icon;
                const active = tab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    data-legal-tab={item.id}
                    onClick={() => setTab(item.id)}
                    className="touch-safe-button min-w-0 flex-1 cursor-pointer transition-transform hover:-translate-y-0.5"
                  >
                    <ArkFrame
                      shape="bevel-tab"
                      fill={active ? '#1D2026' : 'rgba(255,253,248,0.9)'}
                      stroke={active ? '#1D2026' : 'rgba(24,26,31,0.34)'}
                      strokeWidth={1.3}
                      cornerAccent={active ? 'yellow-bottom' : 'none'}
                      className="h-[34px] w-full"
                    >
                      <span
                        className="flex items-center justify-center gap-1.5 px-2 text-[11px] font-black tracking-[0.04em]"
                        style={{ color: active ? '#FFFFFF' : '#181A1F' }}
                      >
                        <Icon
                          size={12}
                          strokeWidth={2.3}
                          style={{ color: active ? '#F0BE00' : '#4A4F5A' }}
                        />
                        <span className="truncate">{item.label}</span>
                      </span>
                    </ArkFrame>
                  </button>
                );
              })}
            </div>

            <div className="min-h-0 flex-1 space-y-2.5 overflow-y-auto px-4 py-3.5 text-left">
              {sections.map((sec, idx) => (
                <ArkFrame
                  key={idx}
                  chamfer={{ tl: 10, tr: 0, br: 10, bl: 0 }}
                  fill="#F5EFE0"
                  stroke="rgba(24,26,31,0.28)"
                  strokeWidth={1.2}
                  className="w-full"
                >
                  <section className="relative w-full py-2.5 pl-4 pr-3.5 text-left">
                    <span
                      aria-hidden="true"
                      className="absolute inset-y-2.5 left-0 flex w-[4px] flex-col"
                    >
                      <span className="h-3 w-full bg-[#F0BE00]" />
                      <span className="flex-1 bg-[#1D2026]" />
                    </span>
                    <div className="flex items-center gap-2">
                      <span
                        className="shrink-0 bg-[#1D2026] px-2 py-0.5 font-mono-ui text-[9px] font-black text-[#F0BE00]"
                        style={{ clipPath: 'polygon(5px 0, 100% 0, calc(100% - 5px) 100%, 0 100%)' }}
                      >
                        {String(idx + 1).padStart(2, '0')}
                      </span>
                      <h4 className="m-0 text-[12px] font-black tracking-[0.02em] text-[#181A1F]">
                        {sec.heading.replace(/^\d+\.\s*/, '')}
                      </h4>
                    </div>
                    <p className="m-0 mt-1.5 whitespace-pre-line text-[11.5px] leading-relaxed text-[#3F444D]">
                      {sec.body}
                    </p>
                  </section>
                </ArkFrame>
              ))}
            </div>

            <div className="flex shrink-0 items-center justify-end border-t border-[#181A1F]/14 px-4 py-2.5">
              <button
                type="button"
                onClick={onClose}
                className="touch-safe-button cursor-pointer transition-transform hover:-translate-y-0.5"
              >
                <ArkFrame
                  chamfer={{ tl: 9, tr: 4, br: 9, bl: 4 }}
                  fill="#1D2026"
                  stroke="#181A1F"
                  strokeWidth={1.5}
                  cornerAccent="yellow-br"
                  className="h-[36px]"
                >
                  <span className="px-6 text-[12px] font-black tracking-[0.06em] text-[#F0BE00]">
                    {ui.common.close}
                  </span>
                </ArkFrame>
              </button>
            </div>
          </div>
        </ArkFrame>
      </div>
    </div>,
    document.body
  );
}
