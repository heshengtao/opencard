import { useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { computeFitScale } from '../ui/mobileLayout';

/**
 * Non-scrolling stage fitter: lays out content at the available width, measures its
 * natural height, and scales uniformly (never stretching or scrolling) only when
 * needed to fit extreme short viewports.
 */
export function FitStage({
  enabled = true,
  minWidth = 0,
  maxWidth = 720,
  className = '',
  contentClassName = '',
  children,
}: {
  enabled?: boolean;
  minWidth?: number;
  maxWidth?: number;
  className?: string;
  contentClassName?: string;
  children: ReactNode;
}) {
  const outerRef = useRef<HTMLDivElement | null>(null);
  const contentRef = useRef<HTMLDivElement | null>(null);
  const [box, setBox] = useState({ width: 0, height: 0 });
  const [natural, setNatural] = useState({ width: 0, height: 0 });

  useLayoutEffect(() => {
    if (!enabled) return;
    const outer = outerRef.current;
    if (!outer) return;
    const measureOuter = () => {
      setBox({ width: outer.clientWidth, height: outer.clientHeight });
    };
    measureOuter();
    const ro = new ResizeObserver(measureOuter);
    ro.observe(outer);
    return () => ro.disconnect();
  }, [enabled]);

  const layoutWidth = box.width > 0 ? Math.max(minWidth, Math.min(box.width, maxWidth)) : 0;

  useLayoutEffect(() => {
    if (!enabled || layoutWidth <= 0) return;
    const content = contentRef.current;
    if (!content) return;
    const measureContent = () => {
      setNatural((prev) => {
        const w = content.offsetWidth;
        const h = content.offsetHeight;
        return prev.width === w && prev.height === h ? prev : { width: w, height: h };
      });
    };
    measureContent();
    const ro = new ResizeObserver(measureContent);
    ro.observe(content);
    return () => ro.disconnect();
  }, [enabled, layoutWidth]);

  if (!enabled) {
    return <div className={`h-full min-h-0 w-full ${className}`}>{children}</div>;
  }

  const scale =
    layoutWidth > 0 && natural.height > 0
      ? computeFitScale(box.width, box.height, layoutWidth, natural.height)
      : 1;

  return (
    <div
      ref={outerRef}
      className={`relative h-full min-h-0 w-full overflow-hidden ${className}`}
      data-fit-stage="true"
      data-fit-scale={scale.toFixed(4)}
    >
      {layoutWidth > 0 && (
        <div
          ref={contentRef}
          data-fit-content="true"
          className={contentClassName}
          style={{
            position: 'absolute',
            left: '50%',
            top: '50%',
            width: `${layoutWidth}px`,
            transform: `translate(-50%, -50%) scale(${scale})`,
            transformOrigin: '50% 50%',
          }}
        >
          {children}
        </div>
      )}
    </div>
  );
}
