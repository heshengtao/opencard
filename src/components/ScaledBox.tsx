import type { ReactNode } from 'react';

/**
 * Renders desktop-native JSX at its canonical pixel dimensions and scales it uniformly.
 * The outer layout box matches the scaled visual size, so surrounding flex/absolute layout
 * and pointer hit-testing stay accurate while inner SVG borders/fonts keep exact ratios.
 */
export function ScaledBox({
  width,
  height,
  scale = 1,
  origin = 'top left',
  className = '',
  children,
}: {
  width: number;
  height: number;
  scale?: number;
  origin?: string;
  className?: string;
  children: ReactNode;
}) {
  return (
    <div
      className={`relative shrink-0 ${className}`}
      style={{ width: `${width * scale}px`, height: `${height * scale}px` }}
    >
      <div
        style={{
          position: 'absolute',
          left: 0,
          top: 0,
          width: `${width}px`,
          height: `${height}px`,
          transformOrigin: origin,
          transform: scale === 1 ? undefined : `scale(${scale})`,
        }}
      >
        {children}
      </div>
    </div>
  );
}
