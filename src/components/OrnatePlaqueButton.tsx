import type { ReactNode } from 'react';
import { ArkFrame } from './ArkShapes';

/**
 * Closed-outline chamfered Arknights button backed by ArkFrame (zero clipped borders!).
 *
 * Lives in its own module (instead of GameArtUI) so the home screen can use it
 * without pulling in the full in-game art library.
 */
export function OrnatePlaqueButton({
  iconSrc,
  icon,
  children,
  onClick,
  active = false,
  variant = 'secondary',
  className = '',
  contentClassName,
  disabled = false,
}: {
  iconSrc?: string;
  icon?: ReactNode;
  children: ReactNode;
  onClick?: () => void;
  active?: boolean;
  variant?: 'primary' | 'secondary' | 'dark' | 'danger';
  className?: string;
  contentClassName?: string;
  disabled?: boolean;
}) {
  const isDark = active || variant === 'dark' || variant === 'primary';
  const fill = disabled
    ? '#E5DFD0'
    : variant === 'danger'
      ? '#E04832'
      : isDark
        ? '#181A1F'
        : '#FFFDF8';
  const stroke = disabled
    ? 'rgba(24,26,31,0.22)'
    : variant === 'danger'
      ? '#181A1F'
      : isDark
        ? '#181A1F'
        : 'rgba(24,26,31,0.42)';
  const textColor = disabled
    ? '#7D828C'
    : variant === 'danger' || isDark
      ? '#FFFDF8'
      : '#181A1F';

  return (
    <button
      onClick={onClick}
      disabled={disabled}
      className={`touch-safe-button group inline-flex min-w-0 max-w-full cursor-pointer items-center justify-center transition-transform duration-150 hover:-translate-y-0.5 disabled:cursor-not-allowed disabled:opacity-60 disabled:hover:translate-y-0 ${className}`}
    >
      <ArkFrame
        chamfer={{ tl: 8, tr: 8, br: 8, bl: 8 }}
        fill={fill}
        stroke={stroke}
        strokeWidth={1.5}
        cornerAccent={isDark && !disabled ? 'yellow-br' : 'none'}
        shadow="drop-shadow(0 2px 6px rgba(24,26,31,0.09))"
        className="h-full w-full"
      >
        <span
          className={
            contentClassName ??
            'flex items-center justify-center gap-2 whitespace-nowrap px-5 py-2 text-xs font-bold tracking-[0.08em]'
          }
          style={{ color: textColor }}
        >
          {icon}
          {!icon && iconSrc && (
            <img src={iconSrc} alt="" draggable={false} className="h-[15px] w-[15px] object-contain" />
          )}
          {children}
        </span>
      </ArkFrame>
    </button>
  );
}
