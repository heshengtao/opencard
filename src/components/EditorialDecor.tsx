import type { ReactNode } from 'react';
import type { MapNodeType, RelicDef } from '../engine/types';

export function CropMarks({
  showSlashes = true,
  className = '',
}: {
  dark?: boolean;
  showSlashes?: boolean;
  className?: string;
}) {
  return (
    <div className={`pointer-events-none fixed inset-0 z-10 overflow-hidden ${className}`}>
      {/* Subtle architectural registration crosshairs */}
      {[
        'left-5 top-5',
        'right-5 top-5',
        'left-5 bottom-5',
        'right-5 bottom-5',
      ].map((pos, i) => (
        <svg
          key={i}
          viewBox="0 0 16 16"
          className={`absolute h-3.5 w-3.5 ${pos}`}
          fill="none"
          stroke="rgba(24,26,31,0.28)"
          strokeWidth="1.1"
        >
          <path d="M8 1v14M1 8h14" />
        </svg>
      ))}

      {/* Arknights-style black & mustard-yellow diagonal corner slashes */}
      {showSlashes && (
        <>
          <svg
            viewBox="0 0 160 36"
            className="absolute left-0 top-0 h-[34px] w-[150px]"
            fill="none"
          >
            <polygon points="0,0 40,0 14,36 -26,36" fill="#181A1F" />
            <polygon points="48,0 64,0 38,36 22,36" fill="#181A1F" />
            <polygon points="74,0 112,0 86,36 48,36" fill="#F0BE00" />
          </svg>
          <svg
            viewBox="0 0 180 48"
            className="absolute bottom-0 right-0 h-[44px] w-[166px]"
            fill="none"
          >
            <polygon points="40,48 92,0 118,0 66,48" fill="#181A1F" />
            <polygon points="82,48 134,0 156,0 104,48" fill="#181A1F" />
            <polygon points="122,48 174,0 198,0 146,48" fill="#F0BE00" />
          </svg>
        </>
      )}
    </div>
  );
}

/** Crisp yellow geometric shard crystal (replaces old brass coin PNG). */
export function ShardIcon({ size = 18, className = '' }: { size?: number; className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      width={size}
      height={size}
      className={className}
      fill="none"
    >
      <polygon points="12,2 20,9 16,22 8,22 4,9" fill="#F0BE00" stroke="#181A1F" strokeWidth="1.6" strokeLinejoin="round" />
      <polygon points="12,2 20,9 12,11" fill="#FFE266" />
      <polygon points="12,11 16,22 8,22" fill="#D49E00" />
      <path d="M12 2v20M4 9l8 2 8-2" stroke="#181A1F" strokeWidth="1" strokeOpacity="0.45" />
    </svg>
  );
}

/** Crisp flat geometric vector glyph for Tower Map nodes (matches v3_03_tower_map.png). */
export function MapNodeIcon({
  type,
  size = 18,
  color = 'currentColor',
}: {
  type: MapNodeType;
  size?: number;
  color?: string;
}) {
  return (
    <svg
      viewBox="0 0 24 24"
      width={size}
      height={size}
      fill="none"
      stroke={color}
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {type === 'battle' && (
        <>
          <path d="M4 20l13-13M14 4h6v6M4 4l13 13" />
          <path d="M7 17l-3-3M17 17l3-3" />
        </>
      )}
      {type === 'elite' && (
        <>
          <polygon points="12,3 21,19 3,19" fill={color} fillOpacity="0.18" />
          <path d="M12 9v5M12 16.5v.1" strokeWidth="2.2" />
        </>
      )}
      {type === 'event' && (
        <>
          <path d="M9.5 9a2.5 2.5 0 015 0c0 2-2.5 2-2.5 4.2" strokeWidth="2.2" />
          <circle cx="12" cy="17.5" r="1.2" fill={color} stroke="none" />
        </>
      )}
      {type === 'shop' && (
        <>
          <path d="M4 6h2l2 10h9l2-7H7" />
          <circle cx="9.5" cy="19" r="1.3" fill={color} stroke="none" />
          <circle cx="16" cy="19" r="1.3" fill={color} stroke="none" />
        </>
      )}
      {type === 'camp' && (
        <>
          <path d="M4 19L12 5l8 14H4z" fill={color} fillOpacity="0.16" />
          <path d="M12 12v7M9.5 19l2.5-4 2.5 4" />
        </>
      )}
      {type === 'treasure' && (
        <>
          <rect x="4" y="8" width="16" height="12" rx="1.5" fill={color} fillOpacity="0.18" />
          <path d="M4 12h16M12 8v12M8 8c0-2 2-3 4-1 2-2 4-1 4 1" />
        </>
      )}
      {type === 'boss' && (
        <>
          <path d="M4 8l4 3 4-5 4 5 4-3-2 10H6L4 8z" fill={color} fillOpacity="0.24" />
          <circle cx="9.5" cy="14" r="1" fill={color} stroke="none" />
          <circle cx="14.5" cy="14" r="1" fill={color} stroke="none" />
        </>
      )}
    </svg>
  );
}

export function RelicIcon({ motif, size = 18 }: { motif: RelicDef['motif']; size?: number }) {
  const paths: Record<RelicDef['motif'], ReactNode> = {
    whale: (
      <>
        <path d="M4 13c2-5 9-6 14-3 1 .6 2 1.8 2 3-1 3-5 5-9 5-4 0-6-2-7-5Z" />
        <path d="M19 10c1-2 2-3 3-3-.5 2 0 4 1 5-2 0-3-.5-4-2Z" />
        <circle cx="8" cy="12" r="0.8" fill="currentColor" />
      </>
    ),
    knot: (
      <>
        <circle cx="12" cy="7.5" r="3" />
        <circle cx="15.8" cy="14" r="3" />
        <circle cx="8.2" cy="14" r="3" />
        <circle cx="12" cy="12" r="1.4" fill="currentColor" />
      </>
    ),
    spark: <path d="M12 2l2.2 7.8L22 12l-7.8 2.2L12 22l-2.2-7.8L2 12l7.8-2.2L12 2Z" />,
    hourglass: (
      <path d="M6 4h12M6 20h12M7.5 4c0 4 4.5 5 4.5 8s-4.5 4-4.5 8M16.5 4c0 4-4.5 5-4.5 8s4.5 4 4.5 8" />
    ),
    book: (
      <>
        <path d="M4 6.5C6.5 5 9.5 5 12 6.5c2.5-1.5 5.5-1.5 8 0v12c-2.5-1.5-5.5-1.5-8 0-2.5-1.5-5.5-1.5-8 0v-12Z" />
        <path d="M12 6.5v12" />
      </>
    ),
    shield: <path d="M12 3l8 3v6c0 4.5-3.5 7.8-8 9-4.5-1.2-8-4.5-8-9V6l8-3Z" />,
    compass: (
      <>
        <circle cx="12" cy="12" r="8" />
        <path d="M12 6l2.5 6L12 18l-2.5-6L12 6Z" />
      </>
    ),
    feather: (
      <>
        <path d="M19 5c-4.5 0-9.5 4.5-12 11l-2 4 4-2c6.5-2.5 11-7.5 11-12 0-.6-.4-1-1-1Z" />
        <path d="M7 16L17 6" />
      </>
    ),
    circuit: (
      <>
        <rect x="7" y="7" width="10" height="10" rx="1.5" />
        <path d="M10 3v4M14 3v4M10 17v4M14 17v4M3 10h4M3 14h4M17 10h4M17 14h4" />
      </>
    ),
    crown: <path d="M4 17l2-9 4 4 2-6 2 6 4-4 2 9H4Z" />,
  };
  return (
    <svg
      viewBox="0 0 24 24"
      width={size}
      height={size}
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {paths[motif]}
    </svg>
  );
}
