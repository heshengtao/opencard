import { useEffect } from 'react';
import { createPortal } from 'react-dom';
import { X } from 'lucide-react';
import type { CardInstance } from '../engine/types';
import { useI18n } from '../i18n';
import { useViewportSize } from '../ui/useViewportSize';
import { ArkFrame } from './ArkShapes';
import { CardView } from './CardView';

export function CardZoomModal({
  card,
  onClose,
}: {
  card: CardInstance;
  onClose: () => void;
}) {
  const { ui } = useI18n();
  const { width: viewportW, height: viewportH } = useViewportSize();

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown, true);
    return () => window.removeEventListener('keydown', onKeyDown, true);
  }, [onClose]);

  if (typeof document === 'undefined') return null;

  const scale = Math.min(
    0.96,
    (viewportW * 0.64) / 240,
    (viewportH * 0.54) / 356
  );

  return createPortal(
    <div
      data-card-zoom-modal="true"
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-[80] flex touch-none flex-col items-center justify-center overflow-hidden overscroll-contain bg-[#181A1F]/62 px-4 backdrop-blur-xs"
      onClick={(e) => {
        e.stopPropagation();
        onClose();
      }}
    >
      <div
        className="flex max-w-full flex-col items-center"
        onClick={(e) => e.stopPropagation()}
      >
        <CardView
          instance={card}
          scale={scale}
          playable
          showKeywords
          nativeTitle={false}
        />
        <button
          type="button"
          data-card-zoom-close="true"
          aria-label={ui.common.close}
          onClick={(e) => {
            e.stopPropagation();
            onClose();
          }}
          className="touch-safe-button mt-4 shrink-0 cursor-pointer transition-transform hover:-translate-y-0.5"
        >
          <ArkFrame
            chamfer={{ tl: 8, tr: 8, br: 8, bl: 8 }}
            fill="#181A1F"
            stroke="#F0BE00"
            strokeWidth={1.6}
            cornerAccent="yellow-br"
            shadow="drop-shadow(0 8px 20px rgba(0,0,0,0.32))"
            className="h-[44px]"
          >
            <span className="flex items-center justify-center gap-2 whitespace-nowrap px-6 text-xs font-black tracking-[0.1em] text-[#FFFDF8]">
              <X size={14} strokeWidth={2.6} />
              <span>{ui.common.close}</span>
            </span>
          </ArkFrame>
        </button>
      </div>
    </div>,
    document.body
  );
}
