import { useEffect, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import { createPortal } from 'react-dom';
import {
  Archive,
  Bug,
  Cpu,
  Flame,
  Globe,
  Hourglass,
  Lock,
  Orbit,
  RefreshCw,
  Shield,
  Sparkles,
  Swords,
  Zap,
} from 'lucide-react';
import type { EnemyState, PlayerState } from '../engine/types';
import { useI18n } from '../i18n';
import type { Locale } from '../i18n';
import { ArkFrame } from './ArkShapes';

const PAINTED_RELIC_IDS = new Set([
  'deep_weights',
  'retry_router',
  'think_crystal',
  'mit_scroll',
  'zero_capacitor',
  'kv_cache',
  'sandbox_fuse',
  'tokenizer_quill',
  'quant_core',
  'batch_bus',
  'arch_seal',
]);

/** Bespoke consistent Arknights industrial hardware plugin artwork (with clean geometric fallback for custom drafts). */
export function RelicVectorGlyph({
  relicId,
  size = 24,
}: {
  relicId: string;
  size?: number;
}) {
  const { tRelic } = useI18n();
  if (PAINTED_RELIC_IDS.has(relicId)) {
    return (
      <img
        src={`/assets/relics/${relicId}.png`}
        alt={tRelic(relicId).name}
        draggable={false}
        style={{ width: `${Math.round(size * 1.18)}px`, height: `${Math.round(size * 1.18)}px` }}
        className="object-contain drop-shadow-[0_2px_4px_rgba(24,26,31,0.2)]"
      />
    );
  }
  const s = size;
  return (
    <svg viewBox="0 0 28 28" width={s} height={s} fill="none">
      <polygon points="14,4 24,14 14,24 4,14" fill="#F0BE00" fillOpacity="0.32" stroke="#181A1F" strokeWidth="1.8" />
      <circle cx="14" cy="14" r="3" fill="#181A1F" />
    </svg>
  );
}

function RelicTooltipPortal({
  relicId,
  tipPos,
}: {
  relicId: string;
  tipPos: { left: number; top: number };
}) {
  const { tRelic, ui } = useI18n();
  const def = tRelic(relicId);
  return createPortal(
    <div
      className="pointer-events-none fixed z-[150] w-[264px]"
      style={{
        left: tipPos.left,
        top: tipPos.top,
        filter: 'drop-shadow(0 12px 24px rgba(24,26,31,0.22))',
      }}
    >
      <ArkFrame
        chamfer={{ tl: 8, tr: 8, br: 8, bl: 8 }}
        fill="#FFFDF8"
        stroke="#181A1F"
        strokeWidth={1.6}
      >
        <div className="w-full overflow-hidden">
          <div className="flex items-center justify-between gap-2 bg-[#181A1F] px-3.5 py-2">
            <span className="text-[13px] font-bold tracking-[0.06em] text-[#FFFDF8]">
              {def.name}
            </span>
            <span className="font-mono-ui text-[9px] tracking-[0.12em] text-[#F0BE00]">
              {def.owner ? `${def.owner.toUpperCase()} // ${ui.common.exclusive}` : ui.common.plugin}
            </span>
          </div>
          <div className="flex items-center gap-3 px-3.5 py-3">
            <ArkFrame
              chamfer={{ tl: 6, tr: 6, br: 6, bl: 6 }}
              fill="#F5EFE0"
              stroke="rgba(24,26,31,0.28)"
              strokeWidth={1.2}
              className="h-10 w-10 shrink-0"
            >
              <RelicVectorGlyph relicId={relicId} size={26} />
            </ArkFrame>
            <p className="text-[11.5px] leading-[1.48] text-[#2B2F38]">{def.description}</p>
          </div>
        </div>
      </ArkFrame>
    </div>,
    document.body
  );
}

/** Octagonal chamfered relic tile with closed SVG outline (matches v3_03_tower_map.png). */
export function RelicBadge({
  relicId,
  size = 48,
  showTooltip = true,
  onClick,
  className = '',
}: {
  relicId: string;
  size?: number;
  showTooltip?: boolean;
  onClick?: () => void;
  className?: string;
}) {
  const ref = useRef<HTMLDivElement | null>(null);
  const [tipPos, setTipPos] = useState<{ left: number; top: number } | null>(null);

  const openTip = () => {
    if (!showTooltip || !ref.current) return;
    const rect = ref.current.getBoundingClientRect();
    const tipW = 264;
    const tipH = 118;
    const left = Math.max(
      12,
      Math.min(rect.left + rect.width / 2 - tipW / 2, window.innerWidth - tipW - 12)
    );
    const preferBelow = rect.bottom + tipH + 16 < window.innerHeight;
    const top = preferBelow ? rect.bottom + 10 : Math.max(12, rect.top - tipH - 10);
    setTipPos({ left, top });
  };

  useEffect(() => () => setTipPos(null), []);

  const cut = Math.max(6, Math.round(size * 0.16));

  return (
    <>
      <div
        ref={ref}
        onMouseEnter={openTip}
        onMouseLeave={() => setTipPos(null)}
        onClick={onClick}
        style={{ width: `${size}px`, height: `${size}px` }}
        className={`shrink-0 transition-transform duration-150 hover:scale-106 ${
          onClick ? 'cursor-pointer' : 'cursor-help'
        } ${className}`}
      >
        <ArkFrame
          chamfer={{ tl: cut, tr: cut, br: cut, bl: cut }}
          fill="#F9F6EE"
          stroke="rgba(24,26,31,0.38)"
          strokeWidth={1.3}
          shadow="drop-shadow(0 2px 4px rgba(24,26,31,0.08))"
          className="h-full w-full"
        >
          <RelicVectorGlyph relicId={relicId} size={Math.round(size * 0.56)} />
        </ArkFrame>
      </div>

      {showTooltip && tipPos && typeof document !== 'undefined' && (
        <RelicTooltipPortal relicId={relicId} tipPos={tipPos} />
      )}
    </>
  );
}

/** Compact top-bar relic icon tile (details appear on hover via RelicTooltipPortal). */
export function BattleRelicChip({
  relicId,
  onClick,
}: {
  relicId: string;
  compact?: boolean;
  onClick?: () => void;
}) {
  return <RelicBadge relicId={relicId} size={38} onClick={onClick} />;
}

/** Crisp Arknights slanted HP bar matching v3_02_battle_hud.png (with white Heart inside player bar + slanted Shield badge). */
export function OrnateHpBar({
  hp,
  maxHp,
  delayedHp,
  block = 0,
  width = 230,
  tone = 'player',
  showHeart = true,
  className = '',
}: {
  hp: number;
  maxHp: number;
  delayedHp?: number;
  block?: number;
  width?: number;
  tone?: 'player' | 'enemy' | 'boss';
  showHeart?: boolean;
  className?: string;
}) {
  const pct = Math.max(0, Math.min(100, (hp / Math.max(1, maxHp)) * 100));
  const chipPct = Math.max(
    pct,
    Math.min(100, ((delayedHp ?? hp) / Math.max(1, maxHp)) * 100)
  );

  const fillColor =
    tone === 'boss' ? '#C8321F' : '#E04832';

  return (
    <div className={`flex items-center gap-2.5 select-none ${className}`}>
      {/* Slanted parallelogram HP bar with continuous dark outline */}
      <div
        className="relative flex items-center justify-center border-[1.6px] border-[#181A1F] bg-[#787B82] shadow-[0_3px_10px_rgba(24,26,31,0.16)]"
        style={{
          width: `${width}px`,
          height: '25px',
          transform: 'skewX(-18deg)',
          overflow: 'hidden',
        }}
      >
        {/* Delayed white/pale damage chip bar */}
        <div
          className="absolute inset-y-0 left-0 bg-[#FFFDF8]/75 transition-all duration-700"
          style={{ width: `${chipPct}%` }}
        />
        {/* Active vermilion HP fill */}
        <div
          className="absolute inset-y-0 left-0 transition-all duration-200"
          style={{ width: `${pct}%`, backgroundColor: fillColor }}
        >
          <div className="h-[28%] w-full bg-white/18" />
        </div>
        {/* Crisp white heart on left inside player bar */}
        {showHeart && tone === 'player' && (
          <svg
            viewBox="0 0 20 20"
            width={15}
            height={15}
            className="absolute left-2.5 z-10"
            style={{ transform: 'skewX(18deg)' }}
            fill="#FFFDF8"
          >
            <path d="M10 17.2l-1.2-1.1C4.5 12.2 2 9.9 2 6.8 2 4.3 3.9 2.5 6.3 2.5c1.4 0 2.8.7 3.7 1.8.9-1.1 2.3-1.8 3.7-1.8 2.4 0 4.3 1.8 4.3 4.3 0 3.1-2.5 5.4-6.8 9.3L10 17.2z" />
          </svg>
        )}
        {/* Unskewed bold numeric readout */}
        <span
          className="relative z-10 font-display text-[13.5px] font-bold tracking-[0.06em] text-[#FFFDF8]"
          style={{
            transform: 'skewX(18deg)',
            textShadow: '0 1px 3px rgba(24,26,31,0.75)',
          }}
        >
          {hp} / {maxHp}
        </span>
      </div>

      {/* Slanted light-cream shield badge matching v3_02_battle_hud.png */}
      {block > 0 && (
        <div
          className="flex h-[25px] items-center gap-1.5 border-[1.6px] border-[#181A1F] bg-[#FFFDF8] px-2.5 shadow-[0_2px_6px_rgba(24,26,31,0.12)]"
          style={{ transform: 'skewX(-18deg)' }}
        >
          <span className="flex items-center gap-1" style={{ transform: 'skewX(18deg)' }}>
            <svg viewBox="0 0 20 20" width={14} height={14} fill="#181A1F">
              <path d="M10 2l7 2.5v5.5c0 4.2-3 7-7 8.2-4-1.2-7-4-7-8.2V4.5L10 2zm0 2.4L5.5 6v4c0 2.8 1.9 4.9 4.5 5.9V4.4z" />
            </svg>
            <span className="font-display text-[13.5px] font-bold text-[#181A1F]">{block}</span>
          </span>
        </div>
      )}
    </div>
  );
}

/** Slanted glowing mustard-yellow compute energy cells + yellow 算力 badge (exact v3_02_battle_hud.png). */
export function EnergyDisplay({
  energy,
  maxEnergy,
}: {
  energy: number;
  maxEnergy: number;
}) {
  const { ui } = useI18n();
  const total = Math.max(Math.max(0, energy), maxEnergy);
  const isOverclock = energy < 0;
  return (
    <div className="flex items-center gap-2.5 select-none">
      <div className="flex items-center gap-1.5">
        {Array.from({ length: total }).map((_, idx) => {
          const filled = idx < energy;
          return (
            <span
              key={idx}
              className="block h-[20px] w-[14px] transition-all duration-200"
              style={{
                transform: 'skewX(-18deg)',
                backgroundColor: isOverclock
                  ? 'rgba(224,72,50,0.22)'
                  : filled
                    ? '#F0BE00'
                    : 'rgba(255,253,248,0.72)',
                border: isOverclock
                  ? '1.5px solid #E04832'
                  : filled
                    ? '1.5px solid #D4A100'
                    : '1.5px solid rgba(24,26,31,0.35)',
                boxShadow: filled ? '0 2px 8px rgba(240,190,0,0.45)' : 'none',
              }}
            />
          );
        })}
      </div>
      <div
        className="flex h-[24px] items-center px-3 text-[12px] font-black tracking-[0.06em] shadow-xs"
        style={{
          transform: 'skewX(-18deg)',
          backgroundColor: isOverclock ? '#E04832' : '#F0BE00',
          color: isOverclock ? '#FFFDF8' : '#181A1F',
          border: `1.5px solid ${isOverclock ? '#181A1F' : '#D4A100'}`,
        }}
      >
        <span style={{ transform: 'skewX(18deg)' }}>
          {isOverclock ? ui.battle.overclockEnergy : ui.common.compute}{' '}
          <span className="font-display text-[13px] font-bold">
            {energy}/{maxEnergy}
          </span>
        </span>
      </div>
    </div>
  );
}

/** Closed-outline chamfered Arknights button backed by ArkFrame (zero clipped borders!). */
export function OrnatePlaqueButton({
  iconSrc,
  icon,
  children,
  onClick,
  active = false,
  variant = 'secondary',
  className = '',
  disabled = false,
}: {
  iconSrc?: string;
  icon?: ReactNode;
  children: ReactNode;
  onClick?: () => void;
  active?: boolean;
  variant?: 'primary' | 'secondary' | 'dark' | 'danger';
  className?: string;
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
      className={`group inline-flex cursor-pointer items-center justify-center transition-transform duration-150 hover:-translate-y-0.5 disabled:cursor-not-allowed disabled:opacity-60 disabled:hover:translate-y-0 ${className}`}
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
          className="flex items-center justify-center gap-2 whitespace-nowrap px-5 py-2 text-xs font-bold tracking-[0.08em]"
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

/**
 * High-contrast, instantly distinguishable Enemy Intent badge with distinct icon + color per intent type
 * AND instant 100% opaque hover tooltip detailing exact effects (buffs, busy injection, status cards, damage).
 */
export function EnemyIntentBadge({
  enemy,
  player,
  intentDmg,
}: {
  enemy: EnemyState;
  player: PlayerState;
  intentDmg: number;
}) {
  const { ui, tCardDef, tEnemyIntentLabel } = useI18n();
  const ref = useRef<HTMLDivElement | null>(null);
  const [tipPos, setTipPos] = useState<{ left: number; top: number } | null>(null);
  const intent = enemy.currentIntent;
  const intentLabel = tEnemyIntentLabel(enemy.defId, enemy.intentIndex, intent.label);

  const openTip = () => {
    if (!ref.current) return;
    const rect = ref.current.getBoundingClientRect();
    const tipW = 258;
    const left = Math.max(
      12,
      Math.min(rect.left + rect.width / 2 - tipW / 2, window.innerWidth - tipW - 12)
    );
    const top = Math.min(window.innerHeight - 140, rect.bottom + 10);
    setTipPos({ left, top });
  };

  useEffect(() => () => setTipPos(null), []);

  let bg = '#E04832';
  let category = ui.battle.intentAttackCat;
  let detail = '';

  switch (intent.type) {
    case 'attack':
      bg = '#E04832';
      category = ui.battle.intentAttackCat;
      detail = ui.battle.intentAttackDesc(intentDmg);
      break;
    case 'multi_attack':
      bg = '#DC2626';
      category = ui.battle.intentMultiCat;
      detail = ui.battle.intentMultiDesc(intent.times ?? 2, intentDmg);
      break;
    case 'defend':
      bg = '#2563EB';
      category = ui.battle.intentDefendCat;
      detail = ui.battle.intentDefendDesc(intent.value);
      break;
    case 'attack_defend':
      bg = 'linear-gradient(115deg, #E04832 0%, #E04832 54%, #2563EB 54%, #2563EB 100%)';
      category = ui.battle.intentAttackDefendCat;
      detail = ui.battle.intentAttackDefendDesc(intentDmg, intent.secondaryValue ?? 0);
      break;
    case 'overclock':
      bg = '#D97706';
      category = ui.battle.intentOverclockCat;
      detail = ui.battle.intentOverclockDesc(intent.value, intent.secondaryValue ?? 0);
      break;
    case 'throttle':
      bg =
        intentDmg > 0
          ? 'linear-gradient(115deg, #E04832 0%, #E04832 48%, #B45309 48%, #B45309 100%)'
          : '#B45309';
      category = ui.battle.intentThrottleCat;
      detail = ui.battle.intentThrottleDesc(intent.value, intentDmg);
      break;
    case 'inject_status': {
      const st = tCardDef(intent.statusCardId ?? 'hallucination_noise');
      bg = 'linear-gradient(115deg, #E04832 0%, #E04832 48%, #7C3AED 48%, #7C3AED 100%)';
      category = ui.battle.intentInjectCat;
      detail = ui.battle.intentInjectDesc(intentDmg, st.name, st.description);
      break;
    }
  }

  const modNotes: string[] = [];
  if (enemy.overclock > 0 && intentDmg > 0) {
    modNotes.push(ui.battle.intentNoteOverclock(enemy.overclock));
  }
  if (player.halveDamageTurns > 0 && intentDmg > 0) {
    modNotes.push(ui.battle.intentNoteHalved);
  }
  if (player.damageCapThisTurn !== null && intentDmg > 0) {
    modNotes.push(ui.battle.intentNoteCap(player.damageCapThisTurn));
  }
  if (player.negateHits > 0 && intentDmg > 0) {
    modNotes.push(ui.battle.intentNoteGuardrail(player.negateHits));
  }

  return (
    <>
      <div
        ref={ref}
        onMouseEnter={openTip}
        onMouseLeave={() => setTipPos(null)}
        className="relative mb-1.5 flex cursor-help flex-col items-center"
      >
        <div
          className="flex items-center gap-2 border-[1.6px] border-[#181A1F] px-4 py-1 text-xs font-bold tracking-[0.05em] text-[#FFFDF8] shadow-[0_4px_12px_rgba(24,26,31,0.24)] transition-transform hover:scale-105"
          style={{
            transform: 'skewX(-18deg)',
            background: bg,
          }}
        >
          <span className="flex items-center gap-1.5" style={{ transform: 'skewX(18deg)' }}>
            {(intent.type === 'attack' ||
              intent.type === 'multi_attack' ||
              intent.type === 'attack_defend' ||
              intent.type === 'inject_status' ||
              (intent.type === 'throttle' && intentDmg > 0)) && (
              <span className="flex items-center gap-1">
                <Swords size={15} strokeWidth={2.5} />
                <span className="font-display text-[16px] font-bold leading-none">
                  {intentDmg}
                  {intent.type === 'multi_attack' ? `×${intent.times ?? 2}` : ''}
                </span>
              </span>
            )}

            {(intent.type === 'defend' ||
              (intent.type === 'attack_defend' && (intent.secondaryValue ?? 0) > 0) ||
              (intent.type === 'overclock' && (intent.secondaryValue ?? 0) > 0)) && (
              <span className="flex items-center gap-1">
                <Shield size={14} strokeWidth={2.5} />
                <span className="font-display text-[15px] font-bold leading-none">
                  {intent.type === 'defend' ? intent.value : intent.secondaryValue}
                </span>
              </span>
            )}

            {intent.type === 'overclock' && (
              <span className="flex items-center gap-1">
                <Zap size={15} strokeWidth={2.5} className="fill-[#FFFDF8]" />
                <span className="font-display text-[14px] font-bold leading-none">
                  +{intent.value}
                </span>
              </span>
            )}

            {intent.type === 'throttle' && (
              <span className="flex items-center gap-1">
                <Hourglass size={14} strokeWidth={2.5} />
                <span className="font-mono-ui text-[11px] font-black leading-none">
                  {ui.battle.intentBusyTag(intent.value)}
                </span>
              </span>
            )}

            {intent.type === 'inject_status' && (
              <span className="flex items-center gap-1">
                <Bug size={14} strokeWidth={2.4} />
                <span className="font-mono-ui text-[11px] font-black leading-none">
                  {ui.battle.intentErrorTag}
                </span>
              </span>
            )}

            <span className="hidden h-3 w-[1px] bg-white/40 sm:inline-block" />
            <span className="whitespace-nowrap text-[11.5px] font-bold">{intentLabel}</span>
          </span>
        </div>
        <span className="mt-0.5 text-[11px] font-black leading-none text-[#181A1F]">↓</span>
      </div>

      {tipPos &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            className="pointer-events-none fixed z-[150] w-[258px]"
            style={{
              left: tipPos.left,
              top: tipPos.top,
              filter: 'drop-shadow(0 12px 24px rgba(24,26,31,0.26))',
            }}
          >
            <div className="overflow-hidden border-[1.6px] border-[#181A1F] bg-[#FFFDF8]">
              <div className="flex items-center justify-between gap-2 bg-[#181A1F] px-3.5 py-2">
                <span className="text-[12.5px] font-bold tracking-[0.04em] text-[#FFFDF8]">
                  {intentLabel}
                </span>
                <span className="bg-[#F0BE00] px-1.5 py-0.5 font-mono-ui text-[9px] font-black text-[#181A1F]">
                  {category}
                </span>
              </div>
              <div className="space-y-1.5 bg-[#FFFDF8] px-3.5 py-2.5 text-[11.5px] leading-[1.5] text-[#181A1F]">
                <p className="m-0 font-medium">{detail}</p>
                {modNotes.length > 0 && (
                  <p className="m-0 border-t border-[#181A1F]/12 pt-1.5 font-mono-ui text-[10px] font-bold text-[#2563EB]">
                    {modNotes.join(' · ')}
                  </p>
                )}
              </div>
            </div>
          </div>,
          document.body
        )}
    </>
  );
}

/** Hoverable compact turn/defense status chip near ally status bar. */
export function AllyStatusChip({
  label,
  title,
  category = '状态',
  description,
  bg,
  color,
}: {
  label: string;
  title: string;
  category?: string;
  description: string;
  bg: string;
  color: string;
}) {
  const ref = useRef<HTMLSpanElement | null>(null);
  const [tipPos, setTipPos] = useState<{ left: number; top: number } | null>(null);

  const openTip = () => {
    if (!ref.current) return;
    const rect = ref.current.getBoundingClientRect();
    const tipW = 248;
    const left = Math.max(
      12,
      Math.min(rect.left + rect.width / 2 - tipW / 2, window.innerWidth - tipW - 12)
    );
    const preferAbove = rect.top > 140;
    const top = preferAbove ? Math.max(12, rect.top - 96) : Math.min(window.innerHeight - 120, rect.bottom + 8);
    setTipPos({ left, top });
  };

  useEffect(() => () => setTipPos(null), []);

  return (
    <>
      <span
        ref={ref}
        onMouseEnter={openTip}
        onMouseLeave={() => setTipPos(null)}
        className="inline-flex cursor-help items-center px-2 py-0.5 font-mono-ui text-[10px] font-bold shadow-xs transition-transform hover:scale-105"
        style={{ backgroundColor: bg, color }}
      >
        {label}
      </span>

      {tipPos &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            className="pointer-events-none fixed z-[150] w-[248px]"
            style={{
              left: tipPos.left,
              top: tipPos.top,
              filter: 'drop-shadow(0 12px 24px rgba(24,26,31,0.26))',
            }}
          >
            <div className="overflow-hidden border-[1.6px] border-[#181A1F] bg-[#FFFDF8]">
              <div className="flex items-center justify-between gap-2 bg-[#181A1F] px-3 py-1.5">
                <span className="text-[12px] font-bold tracking-[0.04em] text-[#FFFDF8]">
                  {title}
                </span>
                <span className="bg-[#F0BE00] px-1.5 py-0.5 font-mono-ui text-[8.5px] font-black text-[#181A1F]">
                  {category}
                </span>
              </div>
              <p className="m-0 bg-[#FFFDF8] px-3 py-2 text-[11px] font-medium leading-[1.48] text-[#181A1F]">
                {description}
              </p>
            </div>
          </div>,
          document.body
        )}
    </>
  );
}

export interface ActivePowerDisplay {
  id: string;
  name: string;
  en: string;
  badgeValue: string;
  accentColor: string;
  icon:
    | 'orbit'
    | 'cpu'
    | 'zap'
    | 'shield'
    | 'sparkles'
    | 'refresh'
    | 'flame'
    | 'archive'
    | 'lock'
    | 'globe';
  description: string;
  liveNote?: string;
}

/** Collects EVERY active Power card effect currently running on the player for live HUD display. */
export function getActivePlayerPowers(
  player: PlayerState,
  locale: Locale = 'zh-CN'
): ActivePowerDisplay[] {
  const p = player.powers;
  const isEn = locale === 'en';
  const list: ActivePowerDisplay[] = [];

  if (p.thinkThresholdReduce > 0 || p.thinkTriggerBonusDmg > 0 || p.thinkTriggerBonusBlock > 0) {
    const hasBonus = p.thinkTriggerBonusDmg > 0 || p.thinkTriggerBonusBlock > 0;
    list.push({
      id: 'ds_r1_zero_mode',
      name: isEn ? 'R1-Zero Emergent' : 'R1-Zero 涌现态',
      en: 'R1-ZERO EMERGENT',
      badgeValue: `-${p.thinkThresholdReduce}`,
      accentColor: '#F0BE00',
      icon: 'orbit',
      description: isEn
        ? hasBonus
          ? `All Deep Thought(X) thresholds -${p.thinkThresholdReduce}. Each trigger grants ${p.thinkTriggerBonusBlock} Armor and ${p.thinkTriggerBonusDmg} random damage.`
          : `All Deep Thought(X) thresholds -${p.thinkThresholdReduce}.`
        : hasBonus
          ? `所有深思(X)所需出牌数 -${p.thinkThresholdReduce}；每次触发深思获得 ${p.thinkTriggerBonusBlock} 点护甲并对随机敌人造成 ${p.thinkTriggerBonusDmg} 点伤害。`
          : `所有深思(X)所需出牌数 -${p.thinkThresholdReduce}。`,
      liveNote: isEn
        ? `Triggered ${player.thinkTriggersTurn}× this turn`
        : `本回合已触发深思 ${player.thinkTriggersTurn} 次`,
    });
  }
  if (p.thinkEndTurnAllDmg > 0) {
    list.push({
      id: 'ds_background_cluster',
      name: isEn ? 'BG Inference Farm' : '后台推理集群',
      en: 'BG CLUSTER',
      badgeValue: `${p.thinkEndTurnAllDmg}`,
      accentColor: '#60A5FA',
      icon: 'cpu',
      description: isEn
        ? `End of turn: deal ${p.thinkEndTurnAllDmg} AoE damage per Deep Thought triggered this turn.`
        : `每回合结束时，本回合每触发过 1 次深思，对所有敌人造成 ${p.thinkEndTurnAllDmg} 点伤害。`,
      liveNote: isEn
        ? `Projected end-of-turn AoE: ${player.thinkTriggersTurn * p.thinkEndTurnAllDmg}`
        : `预计本回合末造成 ${player.thinkTriggersTurn * p.thinkEndTurnAllDmg} 点全体伤害`,
    });
  }
  if (p.allStatusCardsOpenSourced) {
    list.push({
      id: 'ds_open_manifesto_status',
      name: isEn ? 'Open Manifesto' : '开源宣言',
      en: 'OPEN ERRORS ∞',
      badgeValue: '∞',
      accentColor: '#38BDF8',
      icon: 'globe',
      description: isEn
        ? 'All Error cards stay permanently Open-Source for this battle (including newly added ones).'
        : '本场战斗中所有干扰牌（含新生成的干扰牌）始终处于开源状态。',
      liveNote: isEn
        ? `Open-Sourced ${player.openSourceCount}× this battle`
        : `本场已累计开源 ${player.openSourceCount} 次`,
    });
  }
  if (p.allCardsOpenSourced) {
    list.push({
      id: 'ds_open_manifesto',
      name: isEn ? 'Open Manifesto+' : '开源宣言+',
      en: 'OPEN MANIFESTO',
      badgeValue: '∞',
      accentColor: '#38BDF8',
      icon: 'globe',
      description: isEn
        ? 'All non-Error cards stay permanently Open-Source for this battle.'
        : '本场战斗中所有非干扰牌始终处于开源状态。',
      liveNote: isEn
        ? `Open-Sourced ${player.openSourceCount}× this battle`
        : `本场已累计开源 ${player.openSourceCount} 次`,
    });
  }
  if (p.openSourceAllDmg > 0 || p.turnStartOpenSource > 0) {
    list.push({
      id: 'ds_open_ecosystem',
      name: isEn ? 'Open Ecosystem' : '开源社区生态',
      en: 'OPEN ECOSYSTEM',
      badgeValue: `${p.openSourceAllDmg}`,
      accentColor: '#38BDF8',
      icon: 'globe',
      description: isEn
        ? `Turn start: Open-Source ${p.turnStartOpenSource} card(s). Each Open-Source card played deals ${p.openSourceAllDmg} AoE damage.`
        : `每回合开始时开源 ${p.turnStartOpenSource} 张手牌；你每打出一张开源牌对所有敌人造成 ${p.openSourceAllDmg} 点伤害。`,
    });
  }
  if (p.openSourceBlock > 0) {
    list.push({
      id: 'ds_community_guard',
      name: isEn ? 'Community Fork' : '社区魔改回潮',
      en: 'COMMUNITY GUARD',
      badgeValue: `${p.openSourceBlock}`,
      accentColor: '#7DD3FC',
      icon: 'shield',
      description: isEn
        ? `Whenever you play an Open-Source card this battle, gain ${p.openSourceBlock} Armor.`
        : `本场战斗每当你打出一张已开源的牌，获得 ${p.openSourceBlock} 点护甲。`,
    });
  }
  if (p.zeroCostDmg > 0) {
    list.push({
      id: 'ds_zero_ping_power',
      name: isEn ? 'Zero-Cost Compute' : '零成本推理',
      en: 'ZERO-COST PING',
      badgeValue: `${p.zeroCostDmg}`,
      accentColor: '#FBBF24',
      icon: 'zap',
      description: isEn
        ? `Whenever you play a 0-cost card this battle, deal ${p.zeroCostDmg} damage to a random enemy.`
        : `本场战斗每当你打出 1 张 0 费牌，对随机敌人造成 ${p.zeroCostDmg} 点伤害。`,
      liveNote: isEn
        ? `${player.zeroCostPlayedThisTurn} zero-cost played this turn`
        : `本回合已打出 ${player.zeroCostPlayedThisTurn} 张 0 费牌`,
    });
  }
  if (p.zeroCostBlock > 0) {
    list.push({
      id: 'ds_zero_shield_power',
      name: isEn ? 'Free-Tier Bastion' : '免费额度壁垒',
      en: 'FREE TIER WALL',
      badgeValue: `${p.zeroCostBlock}`,
      accentColor: '#34D399',
      icon: 'shield',
      description: isEn
        ? `Whenever you play a 0-cost card this battle, gain ${p.zeroCostBlock} Armor.`
        : `本场战斗每当你打出 1 张 0 费牌，获得 ${p.zeroCostBlock} 点护甲。`,
      liveNote: isEn
        ? `${player.zeroCostPlayedThisTurn} zero-cost played this turn`
        : `本回合已打出 ${player.zeroCostPlayedThisTurn} 张 0 费牌`,
    });
  }
  if (p.zeroCostDrawEvery2 > 0) {
    list.push({
      id: 'ds_zero_stream_power',
      name: isEn ? 'Zero-Cost Surge' : '极速零费流',
      en: 'ZERO STREAM',
      badgeValue: `${player.zeroCostPlayedThisTurn % 2}/2`,
      accentColor: '#FDE047',
      icon: 'sparkles',
      description: isEn
        ? `Every 2 zero-cost cards played this battle, automatically draw ${p.zeroCostDrawEvery2} card(s).`
        : `本场战斗你每打出 2 张 0 费牌，自动抽 ${p.zeroCostDrawEvery2} 张牌。`,
      liveNote: isEn
        ? `Counter: ${player.zeroCostPlayedThisTurn % 2}/2`
        : `当前计数 ${player.zeroCostPlayedThisTurn % 2}/2`,
    });
  }
  if (p.busyDrawBonus > 0) {
    list.push({
      id: 'ds_retry_engine',
      name: isEn ? 'Auto-Retry Engine' : '自动重试引擎',
      en: 'AUTO RETRY',
      badgeValue: `+${p.busyDrawBonus}`,
      accentColor: '#FB923C',
      icon: 'refresh',
      description: isEn
        ? `Whenever you draw "Server Busy" this battle, draw ${p.busyDrawBonus} extra card(s).`
        : `本场战斗每当你抽到「服务器繁忙」时，自动额外抽 ${p.busyDrawBonus} 张牌。`,
    });
  }
  if (p.busyStormBlock > 0 || p.busyStormDmg > 0) {
    list.push({
      id: 'ds_busy_storm',
      name: isEn ? 'Traffic Storm' : '高并发风暴',
      en: 'BUSY STORM',
      badgeValue: `${p.busyStormDmg}`,
      accentColor: '#F87171',
      icon: 'flame',
      description: isEn
        ? `Whenever you play "Server Busy" this battle, gain ${p.busyStormBlock} Armor and deal ${p.busyStormDmg} random damage.`
        : `本场战斗每当你打出「服务器繁忙」时，获得 ${p.busyStormBlock} 点护甲并对随机敌人造成 ${p.busyStormDmg} 点伤害。`,
    });
  }
  if (p.busyPingTargets > 0 && p.busyPingDmg > 0) {
    list.push({
      id: 'neu_system_pin',
      name: isEn ? 'Pinned System Prompt' : '系统提示常驻',
      en: 'SYSTEM PIN',
      badgeValue: `${p.busyPingTargets}×${p.busyPingDmg}`,
      accentColor: '#38BDF8',
      icon: 'zap',
      description: isEn
        ? `Whenever you play "Server Busy", deal ${p.busyPingDmg} damage to ${p.busyPingTargets} random enemy(ies).`
        : `每当你使用「服务器繁忙」时，还会对随机 ${p.busyPingTargets} 名敌人各造成 ${p.busyPingDmg} 点伤害。`,
    });
  }
  if (p.archiveEchoDmg > 0 || p.archiveEchoBlock > 0) {
    list.push({
      id: 'ds_archive_echo',
      name: isEn ? 'Cold Archive Echo' : '冷存归档回响',
      en: 'ARCHIVE ECHO',
      badgeValue: `${p.archiveEchoDmg}`,
      accentColor: '#C084FC',
      icon: 'archive',
      description: isEn
        ? `Whenever a card is Archived this battle, deal ${p.archiveEchoDmg} random damage and gain ${p.archiveEchoBlock} Armor.`
        : `本场战斗每当有牌被归档时，对随机敌人造成 ${p.archiveEchoDmg} 点伤害并获得 ${p.archiveEchoBlock} 点护甲。`,
    });
  }
  if (p.retainBlockMax > 0) {
    list.push({
      id: 'ds_snapshot_persist',
      name: isEn ? 'Persist Snapshot' : '持久化快照',
      en: 'SNAPSHOT PERSIST',
      badgeValue: `${p.retainBlockMax}`,
      accentColor: '#F0BE00',
      icon: 'lock',
      description: isEn
        ? `End of turn: keep up to ${p.retainBlockMax} Armor into your next turn.`
        : `每回合结束时，你的护甲不会全部清空，最多保留 ${p.retainBlockMax} 点带入下回合。`,
    });
  }
  if (p.cardPlayPingDmg > 0) {
    list.push({
      id: 'power_card_play_ping',
      name: isEn ? 'HF Market Engine' : '高频做市引擎',
      en: 'HF ENGINE',
      badgeValue: `${p.cardPlayPingDmg}`,
      accentColor: '#FB7185',
      icon: 'zap',
      description: isEn
        ? `Whenever you play any card this battle, deal ${p.cardPlayPingDmg} random damage.`
        : `本场战斗每当你打出 1 张牌，对随机敌人造成 ${p.cardPlayPingDmg} 点伤害。`,
    });
  }

  return list;
}

function PowerGlyph({ icon, color }: { icon: ActivePowerDisplay['icon']; color: string }) {
  const props = { size: 15, strokeWidth: 2.3, color };
  switch (icon) {
    case 'orbit':
      return <Orbit {...props} />;
    case 'cpu':
      return <Cpu {...props} />;
    case 'zap':
      return <Zap {...props} />;
    case 'shield':
      return <Shield {...props} />;
    case 'sparkles':
      return <Sparkles {...props} />;
    case 'refresh':
      return <RefreshCw {...props} />;
    case 'flame':
      return <Flame {...props} />;
    case 'archive':
      return <Archive {...props} />;
    case 'lock':
      return <Lock {...props} />;
    case 'globe':
      return <Globe {...props} />;
  }
}

/**
 * Iconic matte-black & gold Arknights active Power badge shown beside the ally status bar
 * once a Power card is played, with an instant 100% opaque hover tooltip detailing live effects.
 */
export function ActivePowerBadge({ power }: { power: ActivePowerDisplay }) {
  const { ui } = useI18n();
  const ref = useRef<HTMLDivElement | null>(null);
  const [tipPos, setTipPos] = useState<{ left: number; top: number } | null>(null);

  const openTip = () => {
    if (!ref.current) return;
    const rect = ref.current.getBoundingClientRect();
    const containerRight = ref.current.parentElement?.getBoundingClientRect().right ?? rect.right;
    const anchorRight = Math.max(rect.right, containerRight);
    const tipW = 264;
    const rightFits = anchorRight + tipW + 20 < window.innerWidth;
    const left = rightFits
      ? anchorRight + 12
      : Math.max(12, rect.left - tipW - 12);
    const top = Math.max(66, Math.min(rect.top - 8, window.innerHeight - 148));
    setTipPos({ left, top });
  };

  useEffect(() => () => setTipPos(null), []);

  return (
    <>
      <div
        ref={ref}
        data-power-badge={power.id}
        onMouseEnter={openTip}
        onMouseLeave={() => setTipPos(null)}
        className="relative flex h-[28px] cursor-help items-center transition-transform duration-150 hover:scale-106"
      >
        <ArkFrame
          chamfer={{ tl: 5, tr: 5, br: 5, bl: 5 }}
          fill="#181A1F"
          stroke="#F0BE00"
          strokeWidth={1.5}
          shadow="drop-shadow(0 3px 8px rgba(24,26,31,0.26))"
          className="h-full"
        >
          <div className="flex items-center gap-1.5 px-2">
            <PowerGlyph icon={power.icon} color={power.accentColor} />
            <span className="whitespace-nowrap text-[10px] font-bold tracking-[0.02em] text-[#FFFDF8]">
              {power.name}
            </span>
            <span className="bg-[#F0BE00] px-1 py-[0.5px] font-mono-ui text-[9px] font-black leading-none text-[#181A1F]">
              {power.badgeValue}
            </span>
          </div>
        </ArkFrame>
      </div>

      {tipPos &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            className="pointer-events-none fixed z-[150] w-[264px]"
            style={{
              left: tipPos.left,
              top: tipPos.top,
              filter: 'drop-shadow(0 14px 28px rgba(24,26,31,0.3))',
            }}
          >
            <div className="overflow-hidden border-[1.8px] border-[#181A1F] bg-[#FFFDF8]">
              <div className="flex items-center justify-between gap-2 bg-[#181A1F] px-3.5 py-2">
                <span className="flex items-center gap-2 text-[12.5px] font-bold tracking-[0.04em] text-[#FFFDF8]">
                  <PowerGlyph icon={power.icon} color={power.accentColor} />
                  {power.name}
                </span>
                <span className="bg-[#F0BE00] px-1.5 py-0.5 font-mono-ui text-[8.5px] font-black text-[#181A1F]">
                  {ui.battle.catPower}
                </span>
              </div>
              <div className="space-y-1.5 bg-[#FFFDF8] px-3.5 py-2.5">
                <p className="m-0 text-[11.5px] font-medium leading-[1.5] text-[#181A1F]">
                  {power.description}
                </p>
                <div className="flex items-center justify-between border-t border-[#181A1F]/12 pt-1.5 font-mono-ui text-[9.5px] font-bold text-[#5B606B]">
                  <span>{power.liveNote ?? ui.battle.powerActiveDefaultNote}</span>
                  <span className="text-[#B45309]">{power.en}</span>
                </div>
              </div>
            </div>
          </div>,
          document.body
        )}
    </>
  );
}

/** 100% Light warm-cream Arknights chamfered architectural modal shell with closed SVG border. */
export function OrnateModalShell({
  children,
  className = '',
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <ArkFrame
      chamfer={{ tl: 0, tr: 18, br: 0, bl: 18 }}
      fill="#FFFDF8"
      stroke="#181A1F"
      strokeWidth={2}
      shadow="drop-shadow(0 24px 48px rgba(24,26,31,0.22))"
      className={`w-full ${className}`}
    >
      <div className="relative flex h-full w-full flex-col overflow-hidden text-[#181A1F]">
        {/* Crisp mustard-yellow & charcoal top industrial stripe */}
        <div className="pointer-events-none absolute inset-x-0 top-0 flex h-[5px]">
          <div className="w-28 bg-[#F0BE00]" />
          <div className="flex-1 bg-[#181A1F]" />
        </div>
        <div className="relative z-10 flex min-h-0 flex-1 flex-col">{children}</div>
      </div>
    </ArkFrame>
  );
}
