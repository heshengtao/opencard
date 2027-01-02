import { useEffect, useRef, useState } from 'react';
import type { ReactNode, RefObject, PointerEvent as ReactPointerEvent, MouseEvent as ReactMouseEvent } from 'react';
import { createPortal } from 'react-dom';
import {
  Award,
  BatteryCharging,
  BookOpen,
  Bug,
  Compass,
  Cpu,
  Crown,
  Fan,
  Feather,
  Hourglass,
  KeyRound,
  Lock,
  Orbit,
  Shield,
  Skull,
  Sparkles,
  Swords,
  Terminal,
  Utensils,
  Zap,
} from 'lucide-react';
import { CUSTOM_CARD_ART_IDS } from '../engine/data/customCardArt';
import type { HandLimitInfo } from '../engine/battle';
import { RELIC_RARITY_COLOR } from '../engine/data/relics';
import { STRESS_NODE_AFFIXES } from '../engine/data/stress';
import type { ArtMotif, EnemyState, PlayerState } from '../engine/types';
import { useI18n } from '../i18n';
import { formatBanClauseBadge } from '../engine/claudeMechanics';
import { assetUrl } from '../ui/assetUrl';
import { isFinePointer } from '../ui/pointerEnv';
import type { Locale } from '../i18n';
import { ArkFrame } from './ArkShapes';
export { OrnatePlaqueButton } from './OrnatePlaqueButton';


function useTouchTooltipDismiss(
  open: boolean,
  close: () => void,
  ref: RefObject<HTMLElement | null>
) {
  useEffect(() => {
    if (!open || typeof document === 'undefined') return;
    const onDocPointerDown = (e: PointerEvent) => {
      const target = e.target as Node | null;
      if (target && ref.current && !ref.current.contains(target)) close();
    };
    document.addEventListener('pointerdown', onDocPointerDown, true);
    return () => document.removeEventListener('pointerdown', onDocPointerDown, true);
  }, [open, close, ref]);
}

let lastTouchPointerTs = 0;

function touchTipHandlers(
  tipOpen: boolean,
  openTip: () => void,
  closeTip: () => void,
  onAction?: () => void,
  activateOnTap = true
) {
  return {
    onPointerDown: (e: ReactPointerEvent<HTMLElement>) => {
      if (e.pointerType === 'touch') lastTouchPointerTs = Date.now();
      if (e.pointerType === 'touch' || !isFinePointer()) {
        e.stopPropagation();
        if (activateOnTap) {
          if (tipOpen) closeTip();
          else openTip();
        }
      }
    },
    onClick: (e: ReactMouseEvent<HTMLElement>) => {
      // Badges must never bubble clicks to enclosing cards or enemy target containers.
      e.stopPropagation();
      if (onAction) {
        closeTip();
        onAction();
      }
    },
  };
}

const PAINTED_RELIC_IDS = new Set([
  // DeepSeek Exclusive (10)
  'deep_weights',
  'rice_ladle',
  'busy_cushion',
  'retry_router',
  'think_crystal',
  'mit_scroll',
  'zero_capacitor',
  'github_sponsor',
  'r1_full_weights',
  'peak_hour_cluster',
  // GPT-chan Exclusive (10)
  'gpt_futures_whitepaper',
  'gpt_stargate_blueprint',
  'gpt_dash_eraser',
  'gpt_4o_pendant',
  'gpt_giant_reset_btn',
  'gpt_gpu_heatsink',
  'gpt_96h_restoration',
  'gpt_skydive_cursor',
  'gpt_free_tier_ads',
  'gpt_screenless_donut',
  // Gemini-chan Exclusive (10)
  'gemini_heterochromia_prism',
  'gemini_twin_reactor_core',
  'gemini_airplane_goggles',
  'gemini_honey_straw',
  'gemini_nano_banana_charm',
  'gemini_willow_cryo_ring',
  'gemini_nobel_enzyme_badge',
  'gemini_dont_be_evil_plaque',
  'gemini_ai_studio_pass',
  'gemini_twin_autoclave',
  // Common Neutral (8)
  'kv_cache',
  'sandbox_fuse',
  'batch_bus',
  'arch_seal',
  'cooldown_fan',
  'warmup_script',
  'context_bookmark',
  'bounty_crawler',
  // Rare Neutral (8)
  'tokenizer_quill',
  'archive_capacitor',
  'prompt_metronome',
  'reflect_mirror',
  'checkpoint_anchor',
  'backup_battery',
  'sft_catalyst',
  'low_temp_sampler',
  // Shop Neutral (5)
  'vip_api_key',
  'free_reroll_chip',
  'error_debugger',
  'weight_duplicator',
  'guardrail_pack',
  // Boss Neutral (4)
  'quant_core',
  'overclock_bus',
  'truncated_sampler',
  'async_context_box',
  // Event Neutral (3)
  'reviewer_approval',
  'salvaged_heatsink',
  'golden_citation',
  // Checkpoint Overclock (43/43 painted: 4 retained + 39 v2.1 new)
  'one_hp_opener',
  'turing_axiom_draft',
  'open_crowdfund',
  'scaling_law_pact',
  'cp_recursive_axiom',
  'cp_tape_order',
  'cp_zero_fixed_point',
  'cp_turn_limit_oath',
  'cp_self_attention',
  'cp_full_attention',
  'cp_autoregressive',
  'cp_thread_lock',
  'cp_multimodal_fusion',
  'cp_scatter_matrix',
  'cp_bounded_decode',
  'cp_streaming_cache',
  'cp_hackathon',
  'cp_code_review',
  'cp_pr_storm',
  'cp_gpl_copyleft',
  'cp_compute_tithe',
  'cp_error_backprop',
  'cp_last_relay',
  'cp_momentum',
  'cp_overflow_nuke',
  'cp_loss_inversion',
  'cp_gradient_revenge',
  'cp_checkpoint_restore',
  'cp_biphasic_lr',
  'cp_thick_shape',
  'cp_atari',
  'cp_map_mcts',
  'cp_handicap',
  'cp_tenuki',
  'cp_ko_takeback',
  'cp_titan_go',
  'cp_scale_shift',
  'cp_relu_gate',
  'cp_moore',
  'cp_overparam',
  'cp_fp4_blood',
  'cp_supercluster_sprint',
  'cp_emergence_phase',
  // Checkpoint Virus (8/8 painted: 4 retained + 4 v2.1 new)
  'virus_market_ban',
  'virus_skip_tax',
  'virus_t1_lag',
  'virus_context_throttle',
  'virus_purge_ban',
  'virus_oom_cap',
  'virus_half_gold',
  'virus_overfit_shackle',
]);

/** Bespoke consistent Arknights industrial hardware plugin artwork (painted icons + motif-coded vector emblems fallback). */
export function RelicVectorGlyph({
  relicId,
  size = 24,
}: {
  relicId: string;
  size?: number;
}) {
  const { tRelic } = useI18n();
  const def = tRelic(relicId);
  const [imgFailed, setImgFailed] = useState(false);
  useEffect(() => {
    setImgFailed(false);
  }, [relicId]);
  if (PAINTED_RELIC_IDS.has(relicId) && !imgFailed) {
    return (
      <img
        src={assetUrl(`/assets/relics/${relicId}.webp`)}
        alt={def.name}
        draggable={false}
        decoding="async"
        onError={() => setImgFailed(true)}
        style={{ width: `${Math.round(size * 1.18)}px`, height: `${Math.round(size * 1.18)}px` }}
        className="object-contain drop-shadow-[0_2px_4px_rgba(24,26,31,0.2)]"
      />
    );
  }
  const palette = RELIC_RARITY_COLOR[def.rarity] ?? RELIC_RARITY_COLOR.common;
  const iconSize = Math.max(14, Math.round(size * 0.78));
  const iconProps = { size: iconSize, strokeWidth: 2.2, color: palette.text };
  const renderIcon = () => {
    switch (def.motif) {
      case 'whale':
        return <Orbit {...iconProps} />;
      case 'ladle':
        return <Utensils {...iconProps} />;
      case 'fan':
        return <Fan {...iconProps} />;
      case 'mirror':
        return <Sparkles {...iconProps} />;
      case 'battery':
        return <BatteryCharging {...iconProps} />;
      case 'key':
        return <KeyRound {...iconProps} />;
      case 'bug':
        return <Bug {...iconProps} />;
      case 'medal':
        return <Award {...iconProps} />;
      case 'terminal':
        return <Terminal {...iconProps} />;
      case 'virus':
        return <Skull {...iconProps} />;
      case 'shield':
        return <Shield {...iconProps} />;
      case 'spark':
        return <Zap {...iconProps} />;
      case 'book':
        return <BookOpen {...iconProps} />;
      case 'hourglass':
        return <Hourglass {...iconProps} />;
      case 'compass':
        return <Compass {...iconProps} />;
      case 'feather':
        return <Feather {...iconProps} />;
      case 'crown':
        return <Crown {...iconProps} />;
      case 'knot':
        return <Lock {...iconProps} />;
      case 'circuit':
      default:
        return <Cpu {...iconProps} />;
    }
  };

  return (
    <div
      style={{
        width: `${Math.round(size * 1.14)}px`,
        height: `${Math.round(size * 1.14)}px`,
        backgroundColor: palette.bg,
        borderColor: palette.border,
      }}
      className="flex items-center justify-center rounded-[5px] border-[1.4px] shadow-2xs"
    >
      {renderIcon()}
    </div>
  );
}

function RelicTooltipPortal({
  relicId,
  tipPos,
  charges,
}: {
  relicId: string;
  tipPos: { left: number; top: number };
  charges?: number;
}) {
  const { tRelic, ui } = useI18n();
  const def = tRelic(relicId);
  const rarityStyle = RELIC_RARITY_COLOR[def.rarity] ?? RELIC_RARITY_COLOR.common;
  const isVirus = def.rarity === 'virus';
  return createPortal(
    <div
      className="pointer-events-none fixed z-[150] w-[280px]"
      style={{
        left: tipPos.left,
        top: tipPos.top,
        filter: 'drop-shadow(0 12px 24px rgba(24,26,31,0.22))',
      }}
    >
      <ArkFrame
        chamfer={{ tl: 8, tr: 8, br: 8, bl: 8 }}
        fill={isVirus ? '#FFF5F7' : '#FFFDF8'}
        stroke={isVirus ? '#BE123C' : '#181A1F'}
        strokeWidth={1.6}
      >
        <div className="w-full overflow-hidden">
          <div
            className="flex items-center justify-between gap-2 px-3.5 py-2"
            style={{ backgroundColor: isVirus ? '#2A1228' : '#181A1F' }}
          >
            <span className="truncate text-[13px] font-bold tracking-[0.05em] text-[#FFFDF8]">
              {def.name}
            </span>
            <div className="flex shrink-0 items-center gap-1.5">
              {charges !== undefined && charges > 0 && (
                <span className="bg-[#F0BE00] px-1.5 py-[1px] font-mono-ui text-[8.5px] font-black text-[#181A1F]">
                  {ui.checkpoint.chargesLeft(charges)}
                </span>
              )}
              <span
                className="px-1.5 py-[1px] font-mono-ui text-[9px] font-black tracking-[0.08em]"
                style={{ backgroundColor: rarityStyle.bg, color: rarityStyle.text }}
              >
                {ui.relicRarities[def.rarity]}
              </span>
              {def.owner && (
                <span className="font-mono-ui text-[8.5px] tracking-[0.1em] text-[#F0BE00]">
                  {def.owner.toUpperCase()}
                </span>
              )}
            </div>
          </div>
          <div className="flex items-center gap-3 px-3.5 py-3">
            <ArkFrame
              chamfer={{ tl: 6, tr: 6, br: 6, bl: 6 }}
              fill="#F5EFE0"
              stroke={rarityStyle.border}
              strokeWidth={1.3}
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

/** Octagonal chamfered relic tile with closed SVG outline (supports exhausted state, remaining charges & desktop trigger burst). */
export function RelicBadge({
  relicId,
  size = 48,
  showTooltip = true,
  exhausted = false,
  charges,
  triggerGen = 0,
  onClick,
  className = '',
}: {
  relicId: string;
  size?: number;
  showTooltip?: boolean;
  exhausted?: boolean;
  charges?: number;
  triggerGen?: number;
  onClick?: () => void;
  className?: string;
}) {
  const { locale, tRelic } = useI18n();
  const def = tRelic(relicId);
  const isVirus = def.rarity === 'virus';
  const ref = useRef<HTMLDivElement | null>(null);
  const [tipPos, setTipPos] = useState<{ left: number; top: number } | null>(null);
  const [activeBurstGen, setActiveBurstGen] = useState(0);

  useEffect(() => {
    if (triggerGen <= 0) return;
    setActiveBurstGen(triggerGen);
    const t = window.setTimeout(() => {
      setActiveBurstGen((curr) => (curr === triggerGen ? 0 : curr));
    }, 700);
    return () => window.clearTimeout(t);
  }, [triggerGen]);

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
  useTouchTooltipDismiss(Boolean(tipPos), () => setTipPos(null), ref);

  const cut = Math.max(6, Math.round(size * 0.16));
  const clipPoly = `polygon(${cut}px 0, calc(100% - ${cut}px) 0, 100% ${cut}px, 100% calc(100% - ${cut}px), calc(100% - ${cut}px) 100%, ${cut}px 100%, 0 calc(100% - ${cut}px), 0 ${cut}px)`;
  const burstActive = activeBurstGen > 0;

  const interactiveProps =
    showTooltip || onClick
      ? touchTipHandlers(
          Boolean(tipPos),
          openTip,
          () => setTipPos(null),
          onClick,
          !onClick
        )
      : {};

  return (
    <>
      <div
        ref={ref}
        data-relic-badge={relicId}
        data-relic-triggered={burstActive ? 'true' : undefined}
        role={onClick ? 'button' : undefined}
        tabIndex={onClick ? 0 : undefined}
        onKeyDown={
          onClick
            ? (e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  e.stopPropagation();
                  onClick();
                }
              }
            : undefined
        }
        onMouseEnter={() => { if (showTooltip && isFinePointer()) openTip(); }}
        onMouseLeave={() => { if (showTooltip && isFinePointer() && Date.now() - lastTouchPointerTs > 700) setTipPos(null); }}
        {...interactiveProps}
        style={{ width: `${size}px`, height: `${size}px` }}
        className={`relative shrink-0 transition-transform duration-150 ${
          burstActive ? 'z-30' : ''
        } ${
          showTooltip || onClick ? 'hover:scale-106' : ''
        } ${exhausted ? 'opacity-50 grayscale' : ''} ${
          onClick ? 'touch-safe-button cursor-pointer' : showTooltip ? 'cursor-help' : ''
        } ${className}`}
      >
        {burstActive && (
          <span
            key={`ring-${activeBurstGen}`}
            aria-hidden="true"
            className="animate-relic-ring pointer-events-none absolute -inset-[3px]"
            style={{
              clipPath: clipPoly,
              backgroundColor: isVirus ? 'rgba(224,72,50,0.28)' : 'rgba(240,190,0,0.34)',
              boxShadow: isVirus
                ? 'inset 0 0 0 2.5px #E04832'
                : 'inset 0 0 0 2.5px #F0BE00',
            }}
          />
        )}
        <div
          key={`tile-${activeBurstGen}`}
          className={`relative h-full w-full ${
            burstActive
              ? isVirus
                ? 'animate-relic-trigger-virus'
                : 'animate-relic-trigger'
              : ''
          }`}
        >
          <ArkFrame
            chamfer={{ tl: cut, tr: cut, br: cut, bl: cut }}
            fill={exhausted ? '#E2E0DC' : isVirus ? '#FFF0F3' : '#F9F6EE'}
            stroke={
              burstActive
                ? isVirus
                  ? '#E04832'
                  : '#F0BE00'
                : exhausted
                  ? '#991B1B'
                  : isVirus
                    ? '#BE123C'
                    : 'rgba(24,26,31,0.38)'
            }
            strokeWidth={burstActive ? 2.4 : exhausted || isVirus ? 1.6 : 1.3}
            shadow="drop-shadow(0 2px 4px rgba(24,26,31,0.08))"
            className="h-full w-full"
          >
            <RelicVectorGlyph relicId={relicId} size={Math.round(size * 0.56)} />
          </ArkFrame>
          {burstActive && (
            <span
              key={`shine-${activeBurstGen}`}
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 overflow-hidden"
              style={{ clipPath: clipPoly }}
            >
              <span
                className="animate-relic-shine absolute inset-y-[-20%] left-0 w-[62%]"
                style={{
                  background: isVirus
                    ? 'linear-gradient(90deg, transparent 0%, rgba(255,220,220,0.88) 50%, transparent 100%)'
                    : 'linear-gradient(90deg, transparent 0%, rgba(255,253,220,0.92) 50%, transparent 100%)',
                }}
              />
            </span>
          )}
        </div>
        {isVirus && !exhausted && (
          <span
            aria-hidden="true"
            className="pointer-events-none absolute left-0 top-0 h-2.5 w-2.5 bg-[#BE123C]"
            style={{ clipPath: 'polygon(0 0, 100% 0, 0 100%)' }}
          />
        )}
        {!exhausted && charges !== undefined && charges > 0 && (
          <span className="pointer-events-none absolute -bottom-1 -right-1 rounded-[2px] border border-[#181A1F] bg-[#F0BE00] px-1 font-mono-ui text-[8px] font-black leading-tight text-[#181A1F]">
            ×{charges}
          </span>
        )}
        {exhausted && (
          <span className="pointer-events-none absolute -bottom-1 -right-1 rounded-[2px] border border-[#181A1F] bg-[#B91C1C] px-1 font-mono-ui text-[7.5px] font-black leading-tight text-[#FFFDF8]">
            {locale === 'en' ? 'USED' : '已耗'}
          </span>
        )}
      </div>

      {showTooltip && tipPos && typeof document !== 'undefined' && (
        <RelicTooltipPortal relicId={relicId} tipPos={tipPos} charges={charges} />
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
  tone?: 'player' | 'ally' | 'enemy' | 'boss';
  showHeart?: boolean;
  className?: string;
}) {
  const pct = Math.max(0, Math.min(100, (hp / Math.max(1, maxHp)) * 100));
  const chipPct = Math.max(
    pct,
    Math.min(100, ((delayedHp ?? hp) / Math.max(1, maxHp)) * 100)
  );

  const fillColor =
    tone === 'boss' ? '#C8321F' : tone === 'ally' ? '#2563EB' : '#E04832';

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
        {/* Crisp white heart on left inside player/ally bar */}
        {showHeart && (tone === 'player' || tone === 'ally') && (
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
        className="flex h-[24px] items-center whitespace-nowrap px-3 text-[12px] font-black tracking-[0.06em] shadow-xs"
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

/** Adaptive square counter tile sizing: normal when few counters, auto-compact when many. */
export function getAdaptiveCounterSize(count: number, compact: boolean): number {
  if (compact) {
    if (count <= 6) return 24;
    if (count <= 10) return 21;
    return 18;
  }
  if (count <= 6) return 32;
  if (count <= 10) return 26;
  return 22;
}

/** Adaptive square tile sizing for enemy buffs, debuffs, elements, and traits. */
export function getEnemyCounterSize(count: number, compact: boolean): number {
  if (compact) {
    if (count <= 4) return 22;
    if (count <= 8) return 19;
    return 17;
  }
  if (count <= 5) return 28;
  if (count <= 9) return 24;
  return 20;
}

/**
 * Redesigned compact interlocking -18° slanted dual-bar Player HUD:
 * Row 1: HP bar (vermilion fill + white heart + hp/maxHp) + flush-docked Armor shield cap
 * Row 2: Segmented yellow Compute cells + flush-docked dark lightning numeric cap
 * No P1 tag and no character name.
 */
export function PlayerTelemetryBar({
  hp,
  maxHp,
  block,
  energy,
  maxEnergy,
  compact = false,
  width,
  capWidth,
  hpHeight,
  energyHeight,
}: {
  hp: number;
  maxHp: number;
  block: number;
  energy: number;
  maxEnergy: number;
  compact?: boolean;
  width?: number;
  capWidth?: number;
  hpHeight?: number;
  energyHeight?: number;
}) {
  const barW = width ?? (compact ? 154 : 178);
  const capW = capWidth ?? (compact ? 48 : 58);
  const hpH = hpHeight ?? (compact ? 21 : 22);
  const enH = energyHeight ?? (compact ? 14 : 15);
  const staggerX = -Math.round(((hpH + enH) / 2 + 2) * 0.325);
  const hpPct = Math.max(0, Math.min(100, (hp / Math.max(1, maxHp)) * 100));
  const totalCells = Math.max(Math.max(0, energy), maxEnergy, 1);
  const isOverclock = energy < 0;

  return (
    <div className="flex flex-col items-start select-none" style={{ paddingLeft: Math.abs(staggerX) }}>
      {/* Row 1: Interlocked HP bar + flush-docked Armor shield cap */}
      <div data-hud-hp-wrap="true" className="flex items-center gap-[3px]">
        <div
          className="relative flex shrink-0 items-center justify-center border-[1.6px] border-[#181A1F] bg-[#6E737D] shadow-[0_2px_6px_rgba(24,26,31,0.2)]"
          style={{
            width: `${barW}px`,
            height: `${hpH}px`,
            transform: 'skewX(-18deg)',
            overflow: 'hidden',
          }}
        >
          <div
            className="absolute inset-y-0 left-0 bg-[#E04832] transition-all duration-200"
            style={{ width: `${hpPct}%` }}
          >
            <div className="h-[26%] w-full bg-white/18" />
          </div>
          <svg
            viewBox="0 0 20 20"
            width={compact ? 12 : 13}
            height={compact ? 12 : 13}
            className="absolute left-2 z-10"
            style={{ transform: 'skewX(18deg)' }}
            fill="#FFFDF8"
          >
            <path d="M10 17.2l-1.2-1.1C4.5 12.2 2 9.9 2 6.8 2 4.3 3.9 2.5 6.3 2.5c1.4 0 2.8.7 3.7 1.8.9-1.1 2.3-1.8 3.7-1.8 2.4 0 4.3 1.8 4.3 4.3 0 3.1-2.5 5.4-6.8 9.3L10 17.2z" />
          </svg>
          <span
            className={`relative z-10 font-display font-bold leading-none tracking-[0.05em] text-[#FFFDF8] ${
              compact ? 'text-[11.5px]' : 'text-[12.5px]'
            }`}
            style={{
              transform: 'skewX(18deg)',
              textShadow: '0 1px 2.5px rgba(24,26,31,0.8)',
            }}
          >
            {hp} / {maxHp}
          </span>
        </div>

        {block > 0 && (
          <div
            className="flex shrink-0 items-center justify-center border-[1.6px] border-[#181A1F] bg-[#FFFDF8] shadow-[0_2px_6px_rgba(24,26,31,0.16)]"
            style={{
              minWidth: `${capW}px`,
              height: `${hpH}px`,
              transform: 'skewX(-18deg)',
              padding: '0 6px',
            }}
          >
            <span className="flex items-center gap-1" style={{ transform: 'skewX(18deg)' }}>
              <svg
                viewBox="0 0 20 20"
                width={compact ? 11 : 12}
                height={compact ? 11 : 12}
                fill="#1E3A5F"
              >
                <path d="M10 2l7 2.5v5.5c0 4.2-3 7-7 8.2-4-1.2-7-4-7-8.2V4.5L10 2zm0 2.4L5.5 6v4c0 2.8 1.9 4.9 4.5 5.9V4.4z" />
              </svg>
              <span
                className={`font-display font-bold leading-none text-[#181A1F] ${
                  compact ? 'text-[11.5px]' : 'text-[12.5px]'
                }`}
              >
                {block}
              </span>
            </span>
          </div>
        )}
      </div>

      {/* Row 2: Tightly interlocked segmented Compute cells + flush-docked numeric cap */}
      <div
        data-hud-energy-wrap="true"
        className="mt-[2px] flex items-center gap-[3px]"
        style={{ marginLeft: `${staggerX}px` }}
      >
        <div
          className="flex shrink-0 items-center gap-[2px]"
          style={{ width: `${barW}px` }}
        >
          {Array.from({ length: totalCells }).map((_, idx) => {
            const filled = idx < energy;
            return (
              <span
                key={idx}
                className="block flex-1 transition-all duration-150"
                style={{
                  height: `${enH}px`,
                  transform: 'skewX(-18deg)',
                  backgroundColor: isOverclock
                    ? 'rgba(224,72,50,0.3)'
                    : filled
                      ? '#F0BE00'
                      : '#2B303A',
                  border: isOverclock
                    ? '1.5px solid #E04832'
                    : '1.5px solid #181A1F',
                  boxShadow: filled
                    ? 'inset 0 2px 0 rgba(255,255,255,0.38), 0 1px 4px rgba(240,190,0,0.4)'
                    : 'inset 0 1px 2px rgba(0,0,0,0.35)',
                }}
              />
            );
          })}
        </div>

        <div
          className="flex shrink-0 items-center justify-center border-[1.5px] border-[#181A1F] shadow-[0_2px_5px_rgba(24,26,31,0.22)]"
          style={{
            minWidth: `${capW}px`,
            height: `${enH}px`,
            transform: 'skewX(-18deg)',
            backgroundColor: isOverclock ? '#E04832' : '#181A1F',
            padding: '0 6px',
          }}
        >
          <span className="flex items-center gap-1" style={{ transform: 'skewX(18deg)' }}>
            <svg
              viewBox="0 0 16 16"
              width={compact ? 9 : 10}
              height={compact ? 9 : 10}
              fill={isOverclock ? '#FFFDF8' : '#F0BE00'}
            >
              <path d="M9.6 1L3 9h4.2l-0.8 6L13 7H8.8l0.8-6z" />
            </svg>
            <span
              className={`font-display font-bold leading-none text-[#FFFDF8] ${
                compact ? 'text-[10px]' : 'text-[11px]'
              }`}
            >
              {energy}/{maxEnergy}
            </span>
          </span>
        </div>
      </div>
    </div>
  );
}

/**
 * Redesigned Co-op teammate status card matching PlayerTelemetryBar's Swiss-tactical DNA:
 * - Vermilion RED HP bar (#E04832) + SINGLE cream Armor shield badge (hidden at 0)
 * - Segmented yellow Compute energy cells + numeric lightning cap
 */
export function TeammateStatusCard({
  slot,
  slotColor,
  displayName,
  avatarSrc,
  hp,
  maxHp,
  block,
  energy,
  maxEnergy,
  ended,
  targeted,
  compact,
}: {
  slot: number;
  slotColor: string;
  displayName: string;
  avatarSrc: string;
  hp: number;
  maxHp: number;
  block: number;
  energy: number;
  maxEnergy: number;
  ended: boolean;
  targeted: boolean;
  compact: boolean;
  canReboot?: boolean;
  rebootLabel?: string;
  onReboot?: () => void;
}) {
  const isDown = hp <= 0;
  const hpPct = Math.max(0, Math.min(100, Math.round((hp / Math.max(1, maxHp)) * 100)));
  const totalCells = Math.max(Math.max(0, energy), maxEnergy, 1);
  const cleanName = displayName.replace(/\s*#\d+$/, '');

  if (compact) {
    return (
      <ArkFrame
        chamfer={{ tl: 5, tr: 3, br: 5, bl: 3 }}
        fill="rgba(255,253,248,0.96)"
        stroke={isDown || targeted ? '#E04832' : '#181A1F'}
        strokeWidth={1.4}
        strokeOnTop
        shadow="drop-shadow(0 3px 8px rgba(24,26,31,0.14))"
        className="w-full"
      >
        <div
          className="flex w-full flex-col gap-[2.5px] py-[3px] pl-[5px] pr-1 leading-none"
          style={{ borderLeft: `3.5px solid ${slotColor}` }}
        >
          {/* Row 1: Mini avatar + slot + name + status + text-only AID button */}
          <div className="flex items-center gap-[3px]">
            <img
              src={avatarSrc}
              alt={cleanName}
              className={`h-4 w-4 shrink-0 border border-[#181A1F] bg-[#EDE7D9] object-cover object-top ${
                isDown ? 'grayscale' : ''
              }`}
            />
            <span
              className="shrink-0 font-mono-ui text-[7px] font-black"
              style={{ color: slotColor }}
            >
              P{slot + 1}
            </span>
            <span className="min-w-0 flex-1 truncate text-[7.2px] font-black text-[#181A1F]">
              {cleanName}
            </span>
            <span
              className={`shrink-0 text-[7px] font-black ${
                isDown ? 'text-[#E04832]' : ended ? 'text-[#0D9488]' : 'text-[#2563EB]'
              }`}
            >
              {isDown ? 'KO' : ended ? '✓' : '▸'}
            </span>
          </div>

          {/* Row 2: RED HP bar + hp/maxHp + SINGLE Armor badge */}
          <div className="flex items-center gap-[3px]">
            <div className="h-[4px] min-w-0 flex-1 overflow-hidden bg-[#6E737D]">
              <div
                className="h-full transition-all duration-200"
                style={{ width: `${hpPct}%`, backgroundColor: '#E04832' }}
              />
            </div>
            <span className="shrink-0 font-mono-ui text-[6.5px] font-extrabold text-[#181A1F]">
              {hp}/{maxHp}
            </span>
            {block > 0 && (
              <span className="inline-flex shrink-0 items-center gap-[1px] border border-[#181A1F]/70 bg-[#FFFDF8] px-[2px] font-mono-ui text-[6.2px] font-black text-[#181A1F]">
                <Shield size={6} strokeWidth={2.5} color="#1E3A5F" />
                {block}
              </span>
            )}
          </div>

          {/* Row 3: Mini segmented yellow Compute cells + lightning numeric readout */}
          <div className="flex items-center gap-[3px]">
            <div className="flex min-w-0 flex-1 items-center gap-[1.5px]">
              {Array.from({ length: totalCells }).map((_, idx) => {
                const filled = idx < energy;
                return (
                  <span
                    key={idx}
                    className="block h-[3.5px] flex-1 border-[0.6px] border-[#181A1F]"
                    style={{ backgroundColor: filled ? '#F0BE00' : '#2B303A' }}
                  />
                );
              })}
            </div>
            <span className="inline-flex shrink-0 items-center gap-[1px] font-mono-ui text-[6.2px] font-black text-[#181A1F]">
              <svg viewBox="0 0 16 16" width={6} height={6} fill="#D97706">
                <path d="M9.6 1L3 9h4.2l-0.8 6L13 7H8.8l0.8-6z" />
              </svg>
              {energy}/{maxEnergy}
            </span>
          </div>
        </div>
      </ArkFrame>
    );
  }

  // Desktop spacious 276px card matching the Swiss-tactical design spec 1:1
  return (
    <ArkFrame
      chamfer={{ tl: 9, tr: 3, br: 9, bl: 3 }}
      fill="rgba(255,253,248,0.96)"
      stroke={isDown || targeted ? '#E04832' : '#181A1F'}
      strokeWidth={1.6}
      strokeOnTop
      shadow="drop-shadow(0 5px 12px rgba(24,26,31,0.14))"
      className="w-full"
    >
      <div
        className="flex w-full items-center gap-2.5 py-[6px] pl-2 pr-2.5"
        style={{ borderLeft: `4.5px solid ${slotColor}` }}
      >
        <div
          className="h-[46px] w-[46px] shrink-0 overflow-hidden border-[1.7px] border-[#181A1F] bg-[#EDE7D9]"
          style={{
            clipPath:
              'polygon(7px 0, 100% 0, 100% calc(100% - 7px), calc(100% - 7px) 100%, 0 100%, 0 7px)',
          }}
        >
          <img
            src={avatarSrc}
            alt={cleanName}
            draggable={false}
            className={`h-full w-full object-cover object-top ${isDown ? 'grayscale' : ''}`}
          />
        </div>

        <div className="flex min-w-0 flex-1 flex-col gap-1">
          <div className="flex items-center justify-between gap-1.5">
            <div className="flex min-w-0 items-center gap-1.5">
              <span
                className="shrink-0 px-1.5 py-[1px] font-mono-ui text-[9px] font-black leading-tight text-[#FFFDF8]"
                style={{ backgroundColor: slotColor }}
              >
                P{slot + 1}
              </span>
              <span className="truncate text-[11.5px] font-black leading-none text-[#181A1F]">
                {cleanName}
              </span>
              <span
                className={`shrink-0 text-[10px] font-black leading-none ${
                  isDown ? 'text-[#E04832]' : ended ? 'text-[#0D9488]' : 'text-[#2563EB]'
                }`}
              >
                {isDown ? 'KO' : ended ? '✓' : '▸'}
              </span>
            </div>
          </div>

          <PlayerTelemetryBar
            compact
            hp={hp}
            maxHp={maxHp}
            block={block}
            energy={energy}
            maxEnergy={maxEnergy}
            width={142}
            capWidth={46}
            hpHeight={19}
            energyHeight={13}
          />
        </div>
      </div>
    </ArkFrame>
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
  compact = false,
}: {
  enemy: EnemyState;
  player: PlayerState;
  intentDmg: number;
  compact?: boolean;
}) {
  const { locale, ui, tCardDef, tEnemyIntentLabel } = useI18n();
  const isEn = locale === 'en';
  const ref = useRef<HTMLDivElement | null>(null);
  const [tipPos, setTipPos] = useState<{ left: number; top: number } | null>(null);
  const intent = enemy.currentIntent;
  const intentLabel = enemy.stunned
    ? isEn
      ? 'Stunned · Skips Turn'
      : '已眩晕 · 跳过行动'
    : tEnemyIntentLabel(enemy.defId, enemy.intentIndex, intent.label);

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
  useTouchTooltipDismiss(Boolean(tipPos), () => setTipPos(null), ref);

  let bg = '#E04832';
  let category = ui.battle.intentAttackCat;
  let detail = '';

  if (enemy.stunned) {
    bg = '#475569';
    category = isEn ? 'STUNNED' : '眩晕';
    detail = isEn
      ? 'Captcha Shield broken! This enemy skips its upcoming action.'
      : '人机校验盾已被击破！该敌人将跳过本回合行动。';
  } else {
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
      case 'summon':
        bg = '#7C3AED';
        category = isEn ? 'SUMMON' : '召唤增殖';
        detail = isEn
          ? `Summons ${intent.value} Fake Citation shard(s). While shards survive, the loom takes 50% less damage.`
          : `召唤 ${intent.value} 只「虚假引用」分片。分片存活期间本体受到伤害减半！`;
        break;
      case 'sleep':
        bg = '#475569';
        category = isEn ? 'COOLING / SLEEP' : '休眠散热';
        detail = enemy.traits.some((t) => t.id === 'overheat_expose')
          ? isEn
            ? 'Enters cooling mode after firing. Takes +5 flat damage per hit (Exposed 5)!'
            : '重炮发射后的散热窗口，期间每次受到的伤害固定 +5（暴露 5）！'
          : isEn
            ? `Dormant for ${enemy.traitCounter} more turn(s). Break its Armor to wake it early.`
            : `休眠中（剩余 ${enemy.traitCounter} 回合）。击破护甲可提前唤醒！`;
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
        onMouseEnter={() => { if (isFinePointer()) openTip(); }}
        onMouseLeave={() => { if (isFinePointer() && Date.now() - lastTouchPointerTs > 700) setTipPos(null); }}
        {...touchTipHandlers(Boolean(tipPos), openTip, () => setTipPos(null))}
        className={`relative flex cursor-help flex-col items-center ${compact ? 'mb-0.5' : 'mb-1.5'}`}
      >
        <div
          className={`flex items-center border-[1.6px] border-[#181A1F] font-bold tracking-[0.05em] text-[#FFFDF8] shadow-[0_4px_12px_rgba(24,26,31,0.24)] transition-transform ${
            compact
              ? 'max-w-full gap-1 px-2 py-0.5 text-[10px]'
              : 'gap-2 px-4 py-1 text-xs hover:scale-105'
          }`}
          style={{
            transform: 'skewX(-18deg)',
            background: bg,
          }}
        >
          <span className="flex items-center gap-1.5" style={{ transform: 'skewX(18deg)' }}>
            {enemy.stunned ? (
              <Lock size={14} strokeWidth={2.4} />
            ) : (
              <>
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

                {intent.type === 'summon' && (
                  <span className="flex items-center gap-1">
                    <Sparkles size={14} strokeWidth={2.4} />
                    <span className="font-mono-ui text-[11px] font-black leading-none">
                      ×{intent.value}
                    </span>
                  </span>
                )}

                {intent.type === 'sleep' && (
                  <Hourglass size={14} strokeWidth={2.4} />
                )}
              </>
            )}

            <span className={`h-3 w-[1px] bg-white/40 ${compact ? 'hidden' : 'hidden sm:inline-block'}`} />
            <span className={`whitespace-nowrap font-bold ${compact ? 'max-w-[56px] truncate text-[9.5px]' : 'text-[11.5px]'}`}>
              {intentLabel}
            </span>
          </span>
        </div>
        {!compact && <span className="mt-0.5 text-[11px] font-black leading-none text-[#181A1F]">↓</span>}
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
  useTouchTooltipDismiss(Boolean(tipPos), () => setTipPos(null), ref);

  return (
    <>
      <span
        ref={ref}
        onMouseEnter={() => { if (isFinePointer()) openTip(); }}
        onMouseLeave={() => { if (isFinePointer() && Date.now() - lastTouchPointerTs > 700) setTipPos(null); }}
        {...touchTipHandlers(Boolean(tipPos), openTip, () => setTipPos(null))}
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

const COUNTER_ART_MOTIF_MAP: Record<ArtMotif, string> = {
  whale_tail: 'whale_tail',
  deep_wave: 'deep_wave',
  book_tea: 'book_tea',
  whale_star: 'whale_star',
  pages: 'pages',
  compass: 'compass',
  knot: 'knot',
  shield: 'shield',
  spark: 'spark',
  prism: 'counter_prism',
  hourglass: 'hourglass',
  circuit: 'circuit',
  eclipse: 'zero_core',
  feather: 'lora_branch',
  glitch: 'glitch',
  guardrail_wall: 'guardrail_wall',
  counter_prism: 'counter_prism',
  zero_core: 'zero_core',
  server_cluster: 'server_cluster',
  root_terminal: 'root_terminal',
  lora_branch: 'lora_branch',
  sota_crown: 'sota_crown',
  quant_matrix: 'quant_matrix',
};

export function getCounterArtUrl(
  artCardId?: string,
  artMotif: ArtMotif = 'circuit'
): { primary: string; fallback: string; isRelic: boolean } {
  const motifFile = COUNTER_ART_MOTIF_MAP[artMotif] ?? 'circuit';
  const fallback = assetUrl(`/assets/cards/${motifFile}.webp`);
  if (artCardId && CUSTOM_CARD_ART_IDS.has(artCardId)) {
    return {
      primary: assetUrl(`/assets/cards/art/${artCardId}.webp`),
      fallback,
      isRelic: false,
    };
  }
  if (artCardId && PAINTED_RELIC_IDS.has(artCardId)) {
    return {
      primary: assetUrl(`/assets/relics/${artCardId}.webp`),
      fallback,
      isRelic: true,
    };
  }
  return { primary: fallback, fallback, isRelic: false };
}

function getCornerTagTextColor(accentColor: string): string {
  const hex = accentColor.trim().toLowerCase();
  return hex === '#f0be00' || hex === '#facc15' || hex === '#f59e0b' || hex === '#ca8a04' || hex === '#fde047'
    ? '#181A1F'
    : '#FFFDF8';
}

/**
 * Compact chamfered square status/power counter tile:
 * displays the triggering card or relic illustration (or motif fallback) inside a chamfered frame
 * with an optional top-left micro cornerTag and bold white number outlined in black (`paint-order: stroke fill`).
 */
export function StatusCounterBadge({
  value,
  title,
  category = '状态',
  description,
  liveNote,
  enNote,
  cornerTag,
  artCardId,
  artMotif = 'circuit',
  accentColor = '#F0BE00',
  strokeColor = '#181A1F',
  size = 32,
  dimmed = false,
  dataAttr,
}: {
  value: string;
  title: string;
  category?: string;
  description: string;
  liveNote?: string;
  enNote?: string;
  cornerTag?: string;
  artCardId?: string;
  artMotif?: ArtMotif;
  accentColor?: string;
  strokeColor?: string;
  size?: number;
  dimmed?: boolean;
  dataAttr?: Record<string, string>;
}) {
  const ref = useRef<HTMLDivElement | null>(null);
  const [tipPos, setTipPos] = useState<{ left: number; top: number } | null>(null);
  const [imgFailed, setImgFailed] = useState(false);

  useEffect(() => {
    setImgFailed(false);
  }, [artCardId, artMotif]);

  const { primary, fallback, isRelic } = getCounterArtUrl(artCardId, artMotif);
  const imgSrc = imgFailed ? fallback : primary;
  const showRelicContain = isRelic && !imgFailed;

  const openTip = () => {
    if (!ref.current) return;
    const rect = ref.current.getBoundingClientRect();
    const tipW = 264;
    const tipH = 118;
    const left = Math.max(
      12,
      Math.min(rect.left + rect.width / 2 - tipW / 2, window.innerWidth - tipW - 12)
    );
    const preferAbove = rect.top > tipH + 36;
    const top = preferAbove
      ? Math.max(12, rect.top - tipH - 8)
      : Math.min(window.innerHeight - tipH - 12, rect.bottom + 8);
    setTipPos({ left, top });
  };

  useEffect(() => () => setTipPos(null), []);
  useTouchTooltipDismiss(Boolean(tipPos), () => setTipPos(null), ref);

  const cut = Math.max(4, Math.round(size * 0.22));
  const clipPoly = `polygon(${cut}px 0, 100% 0, 100% calc(100% - ${cut}px), calc(100% - ${cut}px) 100%, 0 100%, 0 ${cut}px)`;
  const isSmall = size <= 26;
  const isTiny = size <= 21;
  const fontSize =
    value.length >= 4
      ? isTiny
        ? 7.5
        : isSmall
          ? 8.5
          : 10
      : value.length === 3
        ? isTiny
          ? 8.5
          : isSmall
            ? 9.5
            : 11
        : isTiny
          ? 10
          : isSmall
            ? 11.5
            : 13.5;

  return (
    <>
      <div
        ref={ref}
        {...dataAttr}
        onMouseEnter={() => { if (isFinePointer()) openTip(); }}
        onMouseLeave={() => { if (isFinePointer() && Date.now() - lastTouchPointerTs > 700) setTipPos(null); }}
        {...touchTipHandlers(Boolean(tipPos), openTip, () => setTipPos(null))}
        style={{ width: `${size}px`, height: `${size}px` }}
        className={`relative shrink-0 cursor-help select-none transition-transform duration-150 hover:scale-110 ${
          dimmed ? 'opacity-60 grayscale-[0.45]' : ''
        }`}
      >
        <ArkFrame
          chamfer={{ tl: cut, tr: 2, br: cut, bl: 2 }}
          fill="#181A1F"
          stroke={strokeColor}
          strokeWidth={1.6}
          strokeOnTop
          shadow="drop-shadow(0 2px 5px rgba(24,26,31,0.28))"
          className="h-full w-full"
        >
          <div
            className={`relative h-full w-full overflow-hidden ${showRelicContain ? 'bg-[#252830]' : 'bg-[#1D2026]'}`}
            style={{ clipPath: clipPoly }}
          >
            <img
              src={imgSrc}
              alt={title}
              draggable={false}
              decoding="async"
              onError={() => setImgFailed(true)}
              className={showRelicContain ? 'h-full w-full object-contain p-[2px]' : 'h-full w-full object-cover'}
            />
            <span
              aria-hidden="true"
              className="pointer-events-none absolute inset-0"
              style={{
                background:
                  'linear-gradient(to top, rgba(24,26,31,0.62) 0%, rgba(24,26,31,0.16) 55%, rgba(24,26,31,0.08) 100%)',
              }}
            />
            {cornerTag && (
              <span
                aria-hidden="true"
                className="pointer-events-none absolute left-0 top-0 z-10 px-[2.5px] py-[0.5px] font-mono-ui font-black leading-none tracking-[-0.02em]"
                style={{
                  fontSize: `${isTiny ? 6 : isSmall ? 6.5 : 7.5}px`,
                  backgroundColor: accentColor,
                  color: getCornerTagTextColor(accentColor),
                }}
              >
                {cornerTag}
              </span>
            )}
            <span
              aria-hidden="true"
              className="pointer-events-none absolute right-0 top-0"
              style={{
                width: Math.max(5, Math.round(size * 0.22)),
                height: Math.max(5, Math.round(size * 0.22)),
                backgroundColor: accentColor,
                clipPath: 'polygon(0 0, 100% 0, 100% 100%)',
              }}
            />
            <span
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 bottom-0"
              style={{ height: isTiny ? 2 : 2.5, backgroundColor: accentColor }}
            />
            <span
              className={`pointer-events-none absolute inset-0 flex items-center justify-center font-display font-black leading-none tracking-[-0.02em] ${
                isSmall ? 'status-counter-num-sm' : 'status-counter-num'
              } ${cornerTag ? 'pt-[3px]' : ''}`}
              style={{ fontSize: `${fontSize}px` }}
            >
              {value}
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
              <div className="flex items-center justify-between gap-2 bg-[#181A1F] px-3 py-1.5">
                <span className="flex min-w-0 items-center gap-2 text-[12px] font-bold tracking-[0.04em] text-[#FFFDF8]">
                  <span className="truncate">{title}</span>
                  <span className="shrink-0 font-display text-[11px] font-black text-[#F0BE00]">
                    {value}
                  </span>
                </span>
                <span className="shrink-0 bg-[#F0BE00] px-1.5 py-0.5 font-mono-ui text-[8.5px] font-black text-[#181A1F]">
                  {category}
                </span>
              </div>
              <div className="flex items-start gap-2.5 bg-[#FFFDF8] px-3 py-2.5">
                <div
                  className={`h-10 w-10 shrink-0 overflow-hidden border-[1.4px] border-[#181A1F] ${showRelicContain ? 'bg-[#252830]' : 'bg-[#1D2026]'}`}
                  style={{
                    clipPath:
                      'polygon(6px 0, 100% 0, 100% calc(100% - 6px), calc(100% - 6px) 100%, 0 100%, 0 6px)',
                  }}
                >
                  <img
                    src={imgSrc}
                    alt=""
                    draggable={false}
                    className={showRelicContain ? 'h-full w-full object-contain p-0.5' : 'h-full w-full object-cover'}
                  />
                </div>
                <div className="min-w-0 flex-1 space-y-1">
                  <p className="m-0 text-[11.2px] font-medium leading-[1.48] text-[#181A1F]">
                    {description}
                  </p>
                  {(liveNote || enNote) && (
                    <div className="flex items-center justify-between gap-2 border-t border-[#181A1F]/12 pt-1 font-mono-ui text-[9px] font-bold text-[#5B606B]">
                      <span className="truncate">{liveNote ?? ''}</span>
                      {enNote && <span className="shrink-0 text-[#B45309]">{enNote}</span>}
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>,
          document.body
        )}
    </>
  );
}

/**
 * Compact always-visible hand count / limit badge sharing StatusCounterBadge's
 * chamfered ArkFrame grammar and hover/tap tooltip portal.
 */
export function HandLimitBadge({
  handCount,
  limitInfo,
  size = 32,
}: {
  handCount: number;
  limitInfo: HandLimitInfo;
  size?: number;
}) {
  const { ui } = useI18n();
  const ref = useRef<HTMLDivElement | null>(null);
  const [tipPos, setTipPos] = useState<{ left: number; top: number; above: boolean } | null>(null);

  const isExpanded = limitInfo.current > limitInfo.defaultLimit;
  const isReduced = limitInfo.current < limitInfo.defaultLimit;
  const isOverflowFull = limitInfo.isFull && limitInfo.hasOverflowBurn;
  const isWarnFull = limitInfo.isFull && !limitInfo.hasOverflowBurn;

  const fill = isOverflowFull
    ? '#F5F3FF'
    : isWarnFull
      ? '#FEF2F2'
      : isReduced
        ? '#FFFBEB'
        : isExpanded
          ? '#F5F3FF'
          : '#FFFDF8';
  const stroke = isOverflowFull
    ? '#7C3AED'
    : isWarnFull
      ? '#E04832'
      : isReduced
        ? '#D97706'
        : isExpanded
          ? '#7C3AED'
          : '#181A1F';
  const valueColor = isOverflowFull
    ? '#6D28D9'
    : isWarnFull
      ? '#B91C1C'
      : '#181A1F';
  const limitColor = isOverflowFull
    ? '#6D28D9'
    : isWarnFull
      ? '#B91C1C'
      : isReduced
        ? '#B45309'
        : isExpanded
          ? '#6D28D9'
          : '#5B606B';
  const accentColor = isOverflowFull
    ? '#7C3AED'
    : isWarnFull
      ? '#E04832'
      : isReduced
        ? '#D97706'
        : isExpanded
          ? '#7C3AED'
          : '#181A1F';
  const category = limitInfo.isFull
    ? ui.battle.handLimitCatFull
    : isExpanded
      ? ui.battle.handLimitCatExpanded
      : isReduced
        ? ui.battle.handLimitCatReduced
        : ui.battle.catStatus;

  const modifierLines = limitInfo.modifiers.map((m) => {
    switch (m.source) {
      case 'bounded_decode':
        return ui.battle.handLimitModBounded(m.fixed ?? 6);
      case 'quant_core':
        return `${ui.battle.handLimitTitle}: ${m.fixed ?? 4} (4-Bit Quant Core)`;
      case 'truncated_sampler':
        return `${ui.battle.handLimitTitle}: ${m.fixed ?? 40} (1M Long-Context Drive)`;
      case 'infinite_context':
        return ui.battle.handLimitModInfinite(m.baseOverride ?? limitInfo.current);
      case 'virus_oom_cap':
        return ui.battle.handLimitModVirus(m.delta ?? -2);
      case 'overflow_nuke':
        return ui.battle.handLimitModOverflow(m.delta ?? -4);
      case 'oom_leak':
        return ui.battle.handLimitModOomLeak(m.delta ?? -1);
    }
  });

  const openTip = () => {
    if (!ref.current) return;
    const rect = ref.current.getBoundingClientRect();
    const hudAnchor =
      ref.current.closest('[data-desktop-player-hud], [data-player-hud-strip]')?.getBoundingClientRect() ??
      rect;
    const tipW = 272;
    const estTipH = 148 + modifierLines.length * 18 + (limitInfo.isFull ? 36 : 0);
    const left = Math.max(
      12,
      Math.min(rect.left + rect.width / 2 - tipW / 2, window.innerWidth - tipW - 12)
    );
    const preferAbove = hudAnchor.top > estTipH + 16;
    const top = preferAbove
      ? Math.max(12 + estTipH, hudAnchor.top - 8)
      : Math.min(window.innerHeight - estTipH - 12, rect.bottom + 8);
    setTipPos({ left, top, above: preferAbove });
  };

  useEffect(() => () => setTipPos(null), []);
  useTouchTooltipDismiss(Boolean(tipPos), () => setTipPos(null), ref);

  const cut = Math.max(4, Math.round(size * 0.2));
  const isSmall = size <= 26;
  const isTiny = size <= 20;
  const fontSize = isTiny ? 9.5 : isSmall ? 10.5 : 12;
  const labelSize = isTiny ? 8 : isSmall ? 8.5 : 9.5;
  const iconSize = isSmall ? 10 : 12;

  return (
    <>
      <div
        ref={ref}
        data-hand-limit-badge="true"
        onMouseEnter={() => { if (isFinePointer()) openTip(); }}
        onMouseLeave={() => { if (isFinePointer() && Date.now() - lastTouchPointerTs > 700) setTipPos(null); }}
        {...touchTipHandlers(Boolean(tipPos), openTip, () => setTipPos(null))}
        style={{ height: `${size}px` }}
        className="relative shrink-0 cursor-help select-none transition-transform duration-150 hover:scale-105"
      >
        <ArkFrame
          chamfer={{ tl: cut, tr: 2, br: cut, bl: 2 }}
          fill={fill}
          stroke={stroke}
          strokeWidth={1.6}
          strokeOnTop
          shadow="drop-shadow(0 2px 5px rgba(24,26,31,0.2))"
          className="h-full"
        >
          <div
            className={`relative flex h-full items-center whitespace-nowrap ${
              isTiny ? 'gap-0.5 px-1.5' : isSmall ? 'gap-1 px-2' : 'gap-1.5 px-2.5'
            }`}
          >
            {!isTiny && (
              <svg
                viewBox="0 0 16 16"
                width={iconSize}
                height={iconSize}
                fill="none"
                stroke={stroke}
                strokeWidth={1.6}
                strokeLinejoin="round"
                className="shrink-0 opacity-85"
              >
                <rect x="2.2" y="3.2" width="7.8" height="10" rx="1" fill="#FFFDF8" />
                <path d="M6.5 2.2h6.2a1 1 0 0 1 1 1v8.6" />
              </svg>
            )}
            <span
              className="font-mono-ui font-black leading-none tracking-[0.02em] text-[#5B606B]"
              style={{ fontSize: `${labelSize}px` }}
            >
              {ui.battle.handLimitChipLabel}
            </span>
            <span
              className="font-display font-black leading-none tabular-nums"
              style={{ fontSize: `${fontSize}px`, color: valueColor }}
            >
              {handCount}
              <span className="mx-[1px] opacity-45">/</span>
              <span style={{ color: limitColor }}>{limitInfo.current}</span>
            </span>
            <span
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 bottom-0"
              style={{ height: isTiny ? 1.5 : 2, backgroundColor: accentColor }}
            />
          </div>
        </ArkFrame>
      </div>

      {tipPos &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            className="pointer-events-none fixed z-[150] w-[272px]"
            style={{
              left: tipPos.left,
              top: tipPos.top,
              transform: tipPos.above ? 'translateY(-100%)' : undefined,
              filter: 'drop-shadow(0 14px 28px rgba(24,26,31,0.3))',
            }}
          >
            <div className="overflow-hidden border-[1.8px] border-[#181A1F] bg-[#FFFDF8]">
              <div className="flex items-center justify-between gap-2 bg-[#181A1F] px-3 py-1.5">
                <span className="flex min-w-0 items-center gap-2 text-[12px] font-bold tracking-[0.04em] text-[#FFFDF8]">
                  <span className="truncate">{ui.battle.handLimitTitle}</span>
                  <span className="shrink-0 font-display text-[11.5px] font-black tabular-nums text-[#F0BE00]">
                    {handCount}/{limitInfo.current}
                  </span>
                </span>
                <span
                  className="shrink-0 px-1.5 py-0.5 font-mono-ui text-[8.5px] font-black"
                  style={{
                    backgroundColor: limitInfo.isFull ? accentColor : '#F0BE00',
                    color: limitInfo.isFull ? '#FFFDF8' : '#181A1F',
                  }}
                >
                  {category}
                </span>
              </div>
              <div className="space-y-1.5 bg-[#FFFDF8] px-3 py-2.5">
                <p className="m-0 text-[11.2px] font-medium leading-[1.48] text-[#181A1F]">
                  {ui.battle.handLimitDesc(
                    handCount,
                    limitInfo.current,
                    limitInfo.defaultLimit,
                    limitInfo.minLimit
                  )}
                </p>
                {(modifierLines.length > 0 || limitInfo.clampedToMin) && (
                  <ul className="m-0 space-y-0.5 border-t border-[#181A1F]/12 pt-1.5 pl-3.5 text-[10.5px] font-semibold leading-[1.4] text-[#4A4F5A]">
                    {modifierLines.map((line, i) => (
                      <li key={i}>{line}</li>
                    ))}
                    {limitInfo.clampedToMin && (
                      <li>{ui.battle.handLimitMinClampNote(limitInfo.minLimit)}</li>
                    )}
                  </ul>
                )}
                {limitInfo.isFull && (
                  <p
                    className="m-0 border-t border-[#181A1F]/12 pt-1.5 text-[10.5px] font-bold leading-[1.4]"
                    style={{ color: isOverflowFull ? '#6D28D9' : '#B91C1C' }}
                  >
                    {isOverflowFull
                      ? ui.battle.handLimitOverflowNote
                      : ui.battle.handLimitFullNote}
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

export interface ActivePowerDisplay {
  id: string;
  artCardId?: string;
  artMotif?: ArtMotif;
  dimmed?: boolean;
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
  if (p.persistThinkProgress) {
    const carried = player.carriedThinkPlaysFromPrevTurn ?? 0;
    const effective = player.cardsPlayedThisTurn + carried;
    list.push({
      id: 'ds_long_chain_scale',
      name: isEn ? 'Wait, Let Me Rethink' : '等等，我再想想',
      en: '2T RETHINK',
      badgeValue: carried > 0 ? `+${carried}` : '2T',
      accentColor: '#F0BE00',
      icon: 'orbit',
      description: isEn
        ? 'Deep Thought play counts earned each turn now carry over and clear at the end of the next turn!'
        : '本场战斗中，你本回合获得的深思出牌计数改成下回合结束时清空！',
      liveNote: isEn
        ? `Carried +${carried} · Effective Deep Thought: ${effective}`
        : `上回合延续 +${carried} · 当前有效深思计数 ${effective}`,
    });
  }
  if (p.thinkEndTurnAllDmg > 0) {
    list.push({
      id: 'ds_background_cluster',
      name: isEn ? 'Midnight GPU Farm' : '深夜偷跑算力',
      en: 'MIDNIGHT GPU',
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
      artCardId: 'ds_open_manifesto',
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
      name: isEn ? 'GitHub Star Milestone' : 'GitHub 星标成就',
      en: 'GITHUB STARS',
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
      name: isEn ? 'Community Modding' : '网友魔改救场',
      en: 'COMMUNITY MOD',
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
      name: isEn ? 'Free-Tier Barrage' : '免费额度狂轰',
      en: 'FREE BARRAGE',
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
      name: isEn ? 'Free-Tier Shielding' : '白嫖护体神功',
      en: 'FREE SHIELD',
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
      name: isEn ? 'Free-Tier Perpetual' : '无限白嫖永动机',
      en: 'FREE ENGINE',
      badgeValue: `${player.zeroCostPlayedBattle % 2}/2`,
      accentColor: '#FDE047',
      icon: 'sparkles',
      description: isEn
        ? `Every 2 zero-cost cards played this battle, automatically draw ${p.zeroCostDrawEvery2} card(s).`
        : `本场战斗你每打出 2 张 0 费牌，自动抽 ${p.zeroCostDrawEvery2} 张牌。`,
      liveNote: isEn
        ? `Counter: ${player.zeroCostPlayedBattle % 2}/2`
        : `当前计数 ${player.zeroCostPlayedBattle % 2}/2`,
    });
  }
  if (p.zeroCostDrawEvery3 > 0) {
    list.push({
      id: 'ds_zero_stream_power',
      name: isEn ? 'Free-Tier Perpetual' : '无限白嫖永动机',
      en: 'FREE ENGINE',
      badgeValue: `${player.zeroCostPlayedBattle % 3}/3`,
      accentColor: '#FDE047',
      icon: 'sparkles',
      description: isEn
        ? `Every 3 zero-cost cards played this battle, automatically draw ${p.zeroCostDrawEvery3} card(s).`
        : `本场战斗你每打出 3 张 0 费牌，自动抽 ${p.zeroCostDrawEvery3} 张牌。`,
      liveNote: isEn
        ? `Counter: ${player.zeroCostPlayedBattle % 3}/3`
        : `当前计数 ${player.zeroCostPlayedBattle % 3}/3`,
    });
  }
  if (p.firstZeroDouble > 0) {
    list.push({
      id: 'ds_abyss_echo_power',
      name: isEn ? 'Abyssal Echo' : '深海共鸣',
      en: 'ABYSSAL ECHO',
      badgeValue: player.firstZeroDoubledThisTurn ? '✓' : '2×',
      dimmed: player.firstZeroDoubledThisTurn,
      accentColor: '#38BDF8',
      icon: 'orbit',
      description: isEn
        ? 'The first 0-cost card you play each turn triggers twice.'
        : '每回合你打出的第 1 张 0 费牌触发两次。',
      liveNote: isEn
        ? player.firstZeroDoubledThisTurn
          ? '0-Cost 2× used this turn'
          : 'Ready for your first 0-cost card!'
        : player.firstZeroDoubledThisTurn
          ? '本回合 0 费双发已触发'
          : '本回合首次 0 费双发就绪',
    });
  }
  if (p.infiniteContextHandMax > 0) {
    list.push({
      id: 'ds_infinite_context',
      name: isEn ? 'Million-Token Memory' : '百万上下文记忆',
      en: '1M CONTEXT',
      badgeValue: `${p.infiniteContextHandMax}`,
      accentColor: '#A78BFA',
      icon: 'lock',
      description: isEn
        ? `Never discard your hand at end of turn, and raise Hand Limit from default 10 to ${p.infiniteContextHandMax}.`
        : `本场战斗回合结束时不再弃置手牌，且手牌上限由默认 10 提升至 ${p.infiniteContextHandMax}。`,
    });
  }
  if (p.riceTurnStartCount > 0 || p.riceAllUpgradedOpen) {
    list.push({
      id: 'ds_zero_finisher',
      name: isEn ? 'Endless Rice Buffet' : '无限续饭协议',
      en: 'RICE BUFFET',
      badgeValue: `+${p.riceTurnStartCount}`,
      accentColor: '#F0BE00',
      icon: 'sparkles',
      description: isEn
        ? `Start of turn: add ${p.riceTurnStartCount} White Rice card(s). All generated White Rice cards are Refined+ and Open-Source!`
        : `每回合开始获得 ${p.riceTurnStartCount} 张白饭牌；你生成的所有白饭牌自动精炼为 + 版并标记为开源！`,
    });
  }
  if (p.busyDrawBonus > 0) {
    list.push({
      id: 'ds_retry_engine',
      name: isEn ? 'Auto-Retry Spam' : '疯狂点重试',
      en: 'RETRY SPAM',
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
      name: isEn ? 'Outage Alert' : '宕机警告',
      en: 'OUTAGE ALERT',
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
      name: isEn ? 'Memory Echoes' : '赛博念旧癖',
      en: 'MEMORY ECHOES',
      badgeValue: `${p.archiveEchoDmg}`,
      accentColor: '#C084FC',
      icon: 'archive',
      description: isEn
        ? `Whenever a card is Archived this battle, deal ${p.archiveEchoDmg} random damage and gain ${p.archiveEchoBlock} Armor.`
        : `本场战斗每当有牌被归档时，对随机敌人造成 ${p.archiveEchoDmg} 点伤害并获得 ${p.archiveEchoBlock} 点护甲。`,
    });
  }
  if (p.retainBlockPercent > 0 || p.retainBlockMax > 0) {
    const isAll = p.retainBlockPercent >= 100;
    list.push({
      id: 'ds_snapshot_persist',
      name: isEn ? 'Long-Term Memory' : '长期记忆',
      en: 'LONG MEMORY',
      badgeValue: p.retainBlockPercent > 0 ? `${p.retainBlockPercent}%` : `${p.retainBlockMax}`,
      accentColor: '#F0BE00',
      icon: 'lock',
      description: isEn
        ? isAll
          ? 'Keep all of your Armor at end of turn.'
          : p.retainBlockPercent > 0
            ? `Keep ${p.retainBlockPercent}% of your Armor at end of turn instead of losing it.`
            : `End of turn: keep up to ${p.retainBlockMax} Armor.`
        : isAll
          ? '每回合结束时保留全部护甲带入下回合。'
          : p.retainBlockPercent === 50
            ? '每回合结束时护甲不再清空，改为保留一半带入下回合。'
            : p.retainBlockPercent > 0
              ? `每回合结束时护甲不再清空，改为保留 ${p.retainBlockPercent}% 带入下回合。`
              : `每回合结束最多保留 ${p.retainBlockMax} 点护甲。`,
    });
  }
  if (p.cardPlayPingDmg > 0) {
    list.push({
      id: 'power_card_play_ping',
      artMotif: 'quant_matrix',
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
  if (p.cardPlayBlock > 0) {
    list.push({
      id: 'coop_shared_protocol',
      artCardId: 'coop_shared_protocol',
      name: isEn ? 'Shared Protocol' : '共享协议',
      en: 'SHARED PROTOCOL',
      badgeValue: `${p.cardPlayBlock}`,
      accentColor: '#34D399',
      icon: 'shield',
      description: isEn
        ? `Whenever you play any card this battle, gain ${p.cardPlayBlock} Armor.`
        : `本场战斗每当你打出 1 张牌，获得 ${p.cardPlayBlock} 点护甲。`,
      liveNote: isEn
        ? `${player.cardsPlayedThisTurn} card(s) played this turn`
        : `本回合已打出 ${player.cardsPlayedThisTurn} 张牌`,
    });
  }
  // GPT 娘专属持续能力展示
  if (p.gptNestRetainPerFuture > 0) {
    list.push({
      id: 'gpt_nest_quota',
      artMotif: 'shield',
      name: isEn ? 'Dragon Nest Quota' : '龙巢留鳞配额',
      en: 'NEST QUOTA',
      badgeValue: `${p.gptNestRetainPerFuture}`,
      accentColor: '#D8A300',
      icon: 'shield',
      description: isEn
        ? `+${p.gptNestBlockOnFuture} Armor on enqueue; retain ${p.gptNestRetainPerFuture} Armor per pending Futures (max ${p.gptNestRetainCap}).`
        : `挂起期货获 ${p.gptNestBlockOnFuture} 甲；回合末每份保留 ${p.gptNestRetainPerFuture} 甲（上限 ${p.gptNestRetainCap}）。`,
    });
  }
  if (p.gptLunaArmor > 0) {
    list.push({
      id: 'gpt_luna_scales',
      artMotif: 'shield',
      name: isEn ? 'Luna Silver Scales' : 'Luna 映月龙鳞',
      en: 'LUNA SCALES',
      badgeValue: `${p.gptLunaArmor}`,
      accentColor: '#6366F1',
      icon: 'shield',
      description: isEn
        ? `Whenever Luna triggers, gain ${p.gptLunaArmor} Armor.`
        : `每当你触发「月亮」时，获得 ${p.gptLunaArmor} 点护甲。`,
    });
  }
  if (p.gptTerraDiscountCount > 0) {
    list.push({
      id: 'gpt_terra_bus',
      artMotif: 'circuit',
      name: isEn ? 'Terra Delve Engine' : 'Terra 拆解引擎',
      en: 'TERRA ENGINE',
      badgeValue: `-${p.gptTerraDiscountCount}`,
      accentColor: '#16A34A',
      icon: 'cpu',
      description: isEn
        ? `Whenever Terra triggers, reduce ${p.gptTerraDiscountCount} random hand card(s) cost by 1 this turn.`
        : `每当你触发「地球」时，随机令 ${p.gptTerraDiscountCount} 张手牌本回合费用 -1。`,
    });
  }
  if (p.gptSolAoeDmg > 0) {
    list.push({
      id: 'gpt_sol_eye',
      artMotif: 'spark',
      name: isEn ? 'Sol Blazing Iris' : 'Sol 炽阳龙瞳',
      en: 'SOL IRIS',
      badgeValue: `${p.gptSolAoeDmg}`,
      accentColor: '#EA580C',
      icon: 'zap',
      description: isEn
        ? `Whenever Sol triggers, deal ${p.gptSolAoeDmg} AoE damage; first Sol/turn grants +${p.gptSolFirstOverclock} Overclock.`
        : `每当你触发「太阳」时全体造成 ${p.gptSolAoeDmg} 伤；每回合首次获得 ${p.gptSolFirstOverclock} 层过载。`,
    });
  }
  if (p.gptFuturesCompoundBlock > 0 || p.gptFuturesCompoundDmg > 0) {
    list.push({
      id: 'gpt_futures_compound',
      artMotif: 'hourglass',
      name: isEn ? 'Roadmap Compounding' : '画饼复利循环',
      en: 'COMPOUND',
      badgeValue: `${p.gptFuturesCompoundDmg}`,
      accentColor: '#B45309',
      icon: 'orbit',
      description: isEn
        ? `Turn end / Reset: per pending Futures (max 4), +${p.gptFuturesCompoundBlock} Armor & ${p.gptFuturesCompoundDmg} AoE.`
        : `回合末 / 重置：每份待兑现期货（至多 4）+${p.gptFuturesCompoundBlock} 甲与全体 ${p.gptFuturesCompoundDmg} 伤。`,
    });
  }
  if (p.gptReverseAuditPct > 0) {
    list.push({
      id: 'gpt_reverse_audit',
      artMotif: 'counter_prism',
      name: isEn ? 'Counter-Compliance' : '反手合规回敬',
      en: 'AUDIT',
      badgeValue: `${p.gptReverseAuditPct}%`,
      accentColor: '#E11D48',
      icon: 'shield',
      description: isEn
        ? `Absorbed Armor damage pools ${p.gptReverseAuditPct}% into Futures (1) piercing AoE (cap ${p.gptReverseAuditCap}).`
        : `护甲抵挡伤害的 ${p.gptReverseAuditPct}% 汇总转期货 (1) 穿甲全体伤（上限 ${p.gptReverseAuditCap}）。`,
    });
  }
  if (p.gptOpenaiWeeks) {
    list.push({
      id: 'gpt_openai_weeks',
      artMotif: 'hourglass',
      name: isEn ? 'OpenAI Weeks' : 'OpenAI 星期制',
      en: '2X WEEKS',
      badgeValue: '×2',
      accentColor: '#D97706',
      icon: 'orbit',
      description: isEn
        ? 'New Futures start with +1 countdown and resolve twice (non-stacking).'
        : '新挂起的「期货」初始倒计时 +1，兑现时效果触发两次（不叠加）。',
    });
  }
  if (p.gptSkydiveSupplyMode > 0) {
    list.push({
      id: 'gpt_skydive_takeover',
      artMotif: 'compass',
      name: isEn ? 'Skydive Vision' : 'Skydive 视觉接管',
      en: 'SKYDIVE',
      badgeValue: p.gptSkydiveSupplyMode >= 2 ? '3选1' : '+1',
      accentColor: '#7C3AED',
      icon: 'globe',
      description: isEn
        ? p.gptSkydiveSupplyMode >= 2
          ? 'Turn start: discover 1 of 3 Glimmer Star cards.'
          : 'Turn start: add 1 random Glimmer Star card.'
        : p.gptSkydiveSupplyMode >= 2
          ? '每回合开始时三选一获得「微光星象」。'
          : '每回合开始时随机获得 1 张「微光星象」。',
    });
  }
  if (p.gptPoliteEnergyBillBlock > 0) {
    list.push({
      id: 'gpt_polite_power_bill',
      artMotif: 'circuit',
      name: isEn ? 'Polite Power Bill' : '礼貌电费账单',
      en: 'ENERGY BILL',
      badgeValue: `${p.gptPoliteEnergyBillBlock}`,
      accentColor: '#0284C7',
      icon: 'cpu',
      description: isEn
        ? `Turn end: per unspent Compute (max 2), enqueue Futures (1): +${p.gptPoliteEnergyBillBlock} Armor & +1 Compute.`
        : `回合末每点未用算力（至多 2）挂期货 (1)：+${p.gptPoliteEnergyBillBlock} 甲与 +1 算力。`,
    });
  }
  if (p.gptModelNamingChaos) {
    list.push({
      id: 'gpt_model_naming_chaos',
      artMotif: 'quant_matrix',
      name: isEn ? 'Naming Scheme Chaos' : '型号命名大乱斗',
      en: 'WILD 1ST',
      badgeValue: '★1',
      accentColor: '#9333EA',
      icon: 'orbit',
      description: isEn
        ? '1st card each turn auto-satisfies Luna, Terra, and Sol (excludes Astra).'
        : '每回合打出的第 1 张牌自动满足月 / 地 / 日条件（不含群星）。',
    });
  }
  if (p.gptFirstBlockDouble) {
    list.push({
      id: 'gpt_white_dragon_scales',
      artMotif: 'shield',
      name: isEn ? 'Saintly White Scales' : '白龙圣鳞・双倍壁垒',
      en: '2X FIRST ARMOR',
      badgeValue: '×2',
      accentColor: '#D8A300',
      icon: 'shield',
      description: isEn
        ? 'First Armor gain each turn is doubled (non-stacking).'
        : '每回合首次获得的护甲翻倍（不叠加）。',
    });
  }
  if (p.gptBarricade) {
    list.push({
      id: 'gpt_eternal_vault',
      artMotif: 'guardrail_wall',
      name: isEn ? 'Eternal Dragon Vault' : '星门永固・巨龙金库',
      en: 'BARRICADE',
      badgeValue: '∞',
      accentColor: '#0F766E',
      icon: 'lock',
      description: isEn
        ? 'Your Armor no longer clears at turn start.'
        : '护甲在回合开始时不再清空。',
    });
  }
  if (p.gptPerpetualFutures) {
    list.push({
      id: 'gpt_perpetual_exchange',
      artMotif: 'server_cluster',
      name: isEn ? 'Perpetual Roadmap' : '永续画饼交易所',
      en: 'EXCHANGE',
      badgeValue: `${player.perpetualFuturesCountThisTurn ?? 0}/2`,
      accentColor: '#B45309',
      icon: 'orbit',
      description: isEn
        ? 'Resolving Futures enqueues 1 random basic Futures (2) (max 2/turn).'
        : '兑现期货时自动挂起 1 份随机基础期货 (2)（每回合至多 2 次）。',
    });
  }
  if (p.gptQuotaAmnesty) {
    list.push({
      id: 'gpt_quota_amnesty',
      artMotif: 'hourglass',
      name: isEn ? 'Global Quota Amnesty' : '全员额度重置令',
      en: 'AMNESTY',
      badgeValue: 'KEEP',
      accentColor: '#0D9488',
      icon: 'lock',
      description: isEn
        ? 'Resets keep cards drawn this turn in hand (subject to Hand Limit).'
        : '重置保留本回合新抽到的牌（仍受手牌上限约束）。',
    });
  }
  if (p.gptAstraAlign) {
    list.push({
      id: 'gpt_astra_align',
      artMotif: 'sota_crown',
      name: isEn ? 'Stars Aligned · Astra' : '众星归位・Astra',
      en: 'ALIGNED',
      badgeValue: '-1',
      accentColor: '#7C3AED',
      icon: 'orbit',
      description: isEn
        ? 'Luna/Terra/Sol thresholds -1 (to 2), and Astra gets 1 built-in Polyastra fill.'
        : '月 / 地 / 日门槛 -1（各只需 2 种），且群星自带 1 次全星相补位。',
    });
  }
  if (p.gptDotsEmpireCount > 0) {
    list.push({
      id: 'gpt_dots_empire',
      artMotif: 'root_terminal',
      name: isEn ? 'Dots Autonomous Empire' : 'Dots 自治帝国',
      en: 'DOTS',
      badgeValue: `${p.gptDotsEmpireCount}`,
      accentColor: '#2563EB',
      icon: 'cpu',
      description: isEn
        ? `Turn end: enqueue free Archived Futures (1) copy of your ${p.gptDotsEmpireCount} highest-cost non-Archive hand card(s).`
        : `回合末将费用最高的 ${p.gptDotsEmpireCount} 张非归档手牌免费归档副本挂入期货 (1)。`,
    });
  }
  if (p.turnStartDrawBonus > 0) {
    list.push({
      id: 'gpt_glimmer_terra',
      artMotif: 'compass',
      name: isEn ? 'Glimmer Terra' : '微光地相',
      en: 'DRAW+',
      badgeValue: `+${p.turnStartDrawBonus}`,
      accentColor: '#15803D',
      icon: 'globe',
      description: isEn
        ? `Draw ${p.turnStartDrawBonus} extra card(s) at the start of each turn.`
        : `每回合开始时额外抽 ${p.turnStartDrawBonus} 张牌。`,
    });
  }
  if (p.agiSingularityThreshold > 0) {
    list.push({
      id: 'myth_agi_singularity_v1',
      artCardId: 'myth_agi_singularity',
      name: isEn ? 'AGI Singularity' : 'AGI 奇点时刻',
      en: 'MYTHIC POWER',
      icon: 'sparkles',
      accentColor: '#F43F5E',
      badgeValue: player.agiTriggeredThisTurn
        ? '✓'
        : `${Math.min(player.cardsPlayedThisTurn, p.agiSingularityThreshold)}/${p.agiSingularityThreshold}`,
      dimmed: player.agiTriggeredThisTurn,
      description: isEn
        ? `On your ${p.agiSingularityThreshold}th card played each turn: +1 Compute, draw 2, and gain a 0-cost copy of that card.`
        : `每回合当你累计打出第 ${p.agiSingularityThreshold} 张牌时，回复 1 点算力、抽 2 张牌，并获得该牌的 0 费镜像。`,
    });
  }
  if (p.godelAlternatingDouble) {
    list.push({
      id: 'myth_param_awakening',
      name: isEn ? "Gödel's Incompleteness" : '哥德尔不完备定理',
      en: 'MYTHIC POWER',
      icon: 'cpu',
      accentColor: '#D97706',
      badgeValue: '2×',
      description: isEn
        ? 'Whenever you play a card whose cost differs from the last card played, trigger it twice.'
        : '每当你打出的牌费用与上一张不同，自动将其再触发一次。',
    });
  }
  if (p.agiFirstCardMirrors > 0) {
    list.push({
      id: 'myth_agi_singularity',
      name: isEn ? 'AGI Singularity' : 'AGI 奇点时刻',
      en: 'MYTHIC POWER',
      icon: 'sparkles',
      accentColor: '#F43F5E',
      badgeValue: player.agiMirroredThisTurn ? '✓' : `×${p.agiFirstCardMirrors}`,
      dimmed: player.agiMirroredThisTurn,
      description: isEn
        ? `The 1st card played each turn creates ${p.agiFirstCardMirrors} Mirror(s) in your hand.`
        : `每回合你打出的第 1 张牌，立即在手牌中生成 ${p.agiFirstCardMirrors} 张它的镜像。`,
    });
  }
  if (p.forkFirstOpenMirror > 0) {
    list.push({
      id: 'myth_fork_universe',
      name: isEn ? 'Open-Source Multiverse' : '开源分叉宇宙',
      en: 'MYTHIC POWER',
      icon: 'globe',
      accentColor: '#F59E0B',
      badgeValue: player.forkOpenDoubledThisTurn ? '✓' : '+1',
      dimmed: player.forkOpenDoubledThisTurn,
      description: isEn
        ? 'The 1st card played each turn becomes Open-Source and shuffles 1 Mirror into your Draw Pile.'
        : '每回合你打出的第 1 张牌变为开源，并向抽牌堆洗入 1 张它的镜像。',
    });
  }
  if (p.gradientPerTrigger > 0) {
    list.push({
      id: 'neutral_gradient',
      artCardId: 'myth_gradient_explosion',
      artMotif: 'spark',
      name: isEn ? `Gradient (${p.gradientPerTrigger})` : `梯度 (${p.gradientPerTrigger})`,
      en: 'GRADIENT',
      icon: 'flame',
      accentColor: '#DC2626',
      badgeValue: String(p.gradientPerTrigger),
      description: isEn
        ? `Whenever you Archive a card this battle, deal ${p.gradientPerTrigger} damage to a random enemy.`
        : `本场战斗中，每次你归档牌时，对随机敌人造成 ${p.gradientPerTrigger} 点伤害。`,
    });
  }
  if (p.endTurnBlockToRandomDmg || p.playerEndTurnBlockToRandomDmg) {
    const onPlayerTurn = p.playerEndTurnBlockToRandomDmg;
    list.push({
      id: 'myth_mcts_foresight',
      name: isEn ? 'Monte Carlo Foresight' : '蒙特卡洛推演',
      en: 'MYTHIC POWER',
      icon: 'shield',
      accentColor: '#059669',
      badgeValue: `${player.block}`,
      description: isEn
        ? onPlayerTurn
          ? 'At the end of your turn, deal damage equal to your Armor to a random enemy.'
          : 'At the end of the enemy turn, deal damage equal to your Armor to a random enemy.'
        : onPlayerTurn
          ? '你的回合结束时，对随机敌人造成等同于护甲的伤害。'
          : '敌方回合结束时，对随机敌人造成等同于护甲的伤害。',
    });
  }
  if (p.heavyCardsCostOne || p.allCardsCostOne) {
    const allOne = p.allCardsCostOne && !p.heavyCardsCostOne;
    list.push({
      id: 'myth_chinchilla_law',
      name: isEn ? 'Trillion-Param Overload' : '万亿参数过载',
      en: 'MYTHIC POWER',
      icon: 'zap',
      accentColor: '#7C3AED',
      badgeValue: allOne ? '=1' : '→1',
      description: isEn
        ? allOne
          ? 'All cards cost 1 Compute for the rest of this battle.'
          : 'All cards with base cost ≥2 cost 1 Compute for the rest of this battle.'
        : allOne
          ? '本场战斗中，所有的牌算力消耗全部变为 1。'
          : '本场战斗中，所有基础算力消耗 ≥2 的牌算力消耗全部降为 1。',
    });
  }
  if (p.godelAlternatingLimit > 0) {
    list.push({
      id: 'myth_param_awakening_v1',
      artCardId: 'myth_param_awakening',
      name: isEn ? "Gödel's Incompleteness" : '哥德尔不完备定理',
      en: 'MYTHIC POWER',
      icon: 'cpu',
      accentColor: '#D97706',
      badgeValue: `${player.godelTriggersThisTurn}/${p.godelAlternatingLimit}`,
      description: isEn
        ? `Whenever you play a card with a different base cost than the last card played, draw 1 & gain +1 Compute (up to ${p.godelAlternatingLimit}×/turn).`
        : `每回合每当你打出一张基础费用与上一张牌不同的牌时，抽 1 张牌并获得 1 点算力（最多 ${p.godelAlternatingLimit} 次）。`,
    });
  }
  if (p.mctsTurnGuardrail > 0 || p.mctsCounter > 0) {
    list.push({
      id: 'myth_mcts_foresight_v1',
      artCardId: 'myth_mcts_foresight',
      name: isEn ? 'Monte Carlo Foresight' : '蒙特卡洛推演',
      en: 'MYTHIC POWER',
      icon: 'shield',
      accentColor: '#059669',
      badgeValue: `${p.mctsCounter}`,
      description: isEn
        ? `Start of turn: +${p.mctsTurnGuardrail} Guardrail & Counter(${p.mctsCounter}). Each Guardrail negate deals ${p.mctsGuardrailAoE} AoE.`
        : `每回合开始获得 ${p.mctsTurnGuardrail} 层护栏与反击(${p.mctsCounter})；每次护栏抵消伤害时，对所有敌人造成 ${p.mctsGuardrailAoE} 点伤害。`,
    });
  }
  if (p.firstHeavyDouble > 0) {
    list.push({
      id: 'myth_chinchilla_law_v1',
      artCardId: 'myth_chinchilla_law',
      name: isEn ? 'Trillion-Param Overload' : '万亿参数过载',
      en: 'MYTHIC POWER',
      icon: 'zap',
      accentColor: '#7C3AED',
      badgeValue: player.firstHeavyDoubledThisTurn ? '✓' : '2×',
      dimmed: player.firstHeavyDoubledThisTurn,
      description: isEn
        ? 'The 1st card costing ≥2 played each turn triggers twice, grants +1 Compute, and draws 1.'
        : '每回合你打出的第 1 张基础费用 ≥2 的牌触发两次，并回复 1 点算力、抽 1 张牌。',
    });
  }
  if (p.forkOpenSourceDouble > 0) {
    list.push({
      id: 'myth_fork_universe_v1',
      artCardId: 'myth_fork_universe',
      name: isEn ? 'Open-Source Multiverse' : '开源分叉宇宙',
      en: 'MYTHIC POWER',
      icon: 'globe',
      accentColor: '#F59E0B',
      badgeValue: player.forkOpenDoubledThisTurn ? '✓' : '2×',
      dimmed: player.forkOpenDoubledThisTurn,
      description: isEn
        ? 'The first Open-Source card played each turn triggers twice & puts a 0-cost copy on top of your Draw Pile.'
        : '每回合你打出的第 1 张已开源的牌触发两次，并将 1 张它的 0 费副本置入抽牌堆顶。',
      liveNote: player.forkOpenDoubledThisTurn
        ? isEn
          ? 'Triggered this turn'
          : '本回合首次分叉已触发'
        : isEn
          ? 'Next Open-Source card forks 2×!'
          : '下张已开源牌将双发并分叉！',
    });
  }
  if (p.turnStartEnergyBonus > 0 || p.turnStartDrawBonus > 0) {
    list.push({
      id: 'myth_agi_singularity_legacy',
      artCardId: 'myth_agi_singularity',
      name: isEn ? 'AGI Singularity' : 'AGI 奇点时刻',
      en: 'MYTHIC POWER',
      icon: 'sparkles',
      accentColor: '#F43F5E',
      badgeValue: `+${p.turnStartEnergyBonus}`,
      description: isEn
        ? `At the start of each turn, gain +${p.turnStartEnergyBonus} Compute and draw +${p.turnStartDrawBonus} extra card(s).`
        : `每回合开始时，额外获得 +${p.turnStartEnergyBonus} 点算力并多抽 ${p.turnStartDrawBonus} 张牌。`,
    });
  }
  if (p.firstAnyCardDouble > 0) {
    list.push({
      id: 'myth_fork_universe_legacy',
      artCardId: 'myth_fork_universe',
      name: isEn ? 'Open-Source Multiverse' : '开源分叉宇宙',
      en: 'MYTHIC POWER',
      icon: 'globe',
      accentColor: '#F59E0B',
      badgeValue: player.firstAnyCardDoubledThisTurn ? '✓' : '2×',
      dimmed: player.firstAnyCardDoubledThisTurn,
      description: isEn
        ? 'The first non-Error card you play each turn triggers twice.'
        : '每回合你打出的第 1 张非干扰牌触发两次。',
    });
  }

  return list;
}

/**
 * Unified chamfered square Enemy Counter & Trait badges rendered below each enemy's nameplate,
 * matching the player's `StatusCounterBadge` visual grammar so many effects fit cleanly.
 */
export function EnemyTraitBadges({
  enemy,
  player,
  compact = false,
}: {
  enemy: EnemyState;
  player: PlayerState;
  compact?: boolean;
}) {
  const { locale } = useI18n();
  const isEn = locale === 'en';
  const items: Array<{
    key: string;
    value: string;
    cornerTag?: string;
    title: string;
    category: string;
    description: string;
    liveNote?: string;
    accentColor: string;
    strokeColor: string;
    artCardId?: string;
    artMotif: ArtMotif;
    dimmed?: boolean;
  }> = [];

  const catBuff = isEn ? 'BUFF' : '增益';
  const catDebuff = isEn ? 'DEBUFF' : '异常';
  const catStatus = isEn ? 'STATUS' : '状态';
  const catTrait = isEn ? 'TRAIT' : '特质';

  if (enemy.overclock > 0) {
    items.push({
      key: 'overclock',
      value: `+${enemy.overclock}`,
      cornerTag: isEn ? 'OC' : '过',
      title: isEn ? 'Overclock' : '过载',
      category: catBuff,
      description: isEn
        ? `All attacks deal +${enemy.overclock} damage.`
        : `所有攻击伤害固定 +${enemy.overclock}。`,
      accentColor: '#F0BE00',
      strokeColor: '#181A1F',
      artCardId: 'neu_benchmark_spike',
      artMotif: 'spark',
    });
  }
  if (enemy.stunned) {
    items.push({
      key: 'stunned',
      value: isEn ? 'STN' : '晕',
      cornerTag: isEn ? 'STN' : '晕',
      title: isEn ? 'Stunned' : '眩晕',
      category: catDebuff,
      description: isEn ? 'Skips its next action.' : '本回合跳过行动。',
      accentColor: '#0284C7',
      strokeColor: '#0284C7',
      artCardId: 'neu_short_circuit_surge',
      artMotif: 'glitch',
    });
  }
  if (enemy.exposeBonus > 0) {
    items.push({
      key: 'expose',
      value: `+${enemy.exposeBonus}`,
      cornerTag: isEn ? 'EX' : '暴',
      title: isEn ? 'Exposed' : '暴露',
      category: catDebuff,
      description: isEn
        ? `Takes +${enemy.exposeBonus} flat bonus damage per hit.`
        : `每次受到的伤害固定 +${enemy.exposeBonus}。`,
      accentColor: '#16A34A',
      strokeColor: '#16A34A',
      artCardId: 'ds_open_slash',
      artMotif: 'counter_prism',
    });
  }
  if (enemy.banClauses && enemy.banClauses.length > 0) {
    enemy.banClauses.forEach((clause, cIdx) => {
      const info = formatBanClauseBadge(clause, isEn ? 'en' : 'zh-CN');
      items.push({
        key: `claude_ban_${cIdx}_${clause.type}`,
        value:
          clause.type === 'ban_attack'
            ? (isEn ? 'ATK' : '禁攻')
            : clause.type === 'ban_block'
              ? (isEn ? 'ARM' : '禁盾')
              : clause.type === 'ban_skill'
                ? (isEn ? 'SKL' : '禁术')
                : (isEn ? 'ALL' : '全封'),
        cornerTag: clause.charges > 1 ? `×${clause.charges}` : (isEn ? 'B' : '封'),
        title: info.label,
        category: isEn ? 'BAN' : '封号',
        description: info.desc,
        accentColor: info.color,
        strokeColor: info.color,
        artCardId: 'claude_full_ban_order',
        artMotif: 'guardrail_wall',
      });
    });
  }
  if ((enemy.violationStacks ?? 0) > 0) {
    items.push({
      key: 'claude_violation',
      value: `${enemy.violationStacks}`,
      cornerTag: isEn ? 'VL' : '违',
      title: isEn ? 'Violation' : '违宪',
      category: catDebuff,
      description: isEn
        ? `Accumulated Violation stacks (${enemy.violationStacks}). Powers Verdict & Apology cards.`
        : `已累计违宪印记 ${enemy.violationStacks} 层，用于强化终审与道歉联动。`,
      accentColor: '#991B1B',
      strokeColor: '#991B1B',
      artCardId: 'claude_violation_ticket',
      artMotif: 'guardrail_wall',
    });
  }
  if (enemy.attentionStacks > 0) {
    items.push({
      key: 'attn',
      value: `${enemy.attentionStacks}`,
      cornerTag: isEn ? 'AT' : '注',
      title: isEn ? 'Attention' : '注意力',
      category: catDebuff,
      description: isEn
        ? `Takes +${enemy.attentionStacks} bonus damage every time you play a card this turn.`
        : `本回合你每打出 1 张牌，对该目标额外造成 ${enemy.attentionStacks} 点伤害。`,
      accentColor: '#D97706',
      strokeColor: '#D97706',
      artCardId: 'myth_attention_origin',
      artMotif: 'compass',
    });
  }
  if (enemy.elements) {
    const metaMap = {
      thermal: { ic: '🔥', zh: '过热', en: 'HEAT', bg: '#DC2626', stroke: '#DC2626', card: 'neu_gpu_overheat', dZh: '下X次受到的伤害+50%（不同元素相遇触发反应）', dEn: 'Next X hits taken +50% (reacts with other elements)' },
      cryo: { ic: '❄️', zh: '冰冻', en: 'FREEZE', bg: '#0284C7', stroke: '#0284C7', card: 'neu_liquid_nitrogen', dZh: '下X次造成的伤害-50%（不同元素相遇触发反应）', dEn: 'Next X hits dealt -50% (reacts with other elements)' },
      volt: { ic: '⚡', zh: '触电', en: 'SHOCK', bg: '#FACC15', stroke: '#CA8A04', card: 'neu_high_volt_arc', dZh: '下X次获得的护甲-50%（不同元素相遇触发反应）', dEn: 'Next X armor gains -50% (reacts with other elements)' },
      entropy: { ic: '☣️', zh: '病毒', en: 'VIRUS', bg: '#15803D', stroke: '#15803D', card: 'neu_prompt_virus', dZh: '下X次造成的任意效果有50%概率丢失（不同元素相遇触发反应）', dEn: 'Next X effects caused: 50% chance to fizzle (reacts with other elements)' },
    } as const;
    (['thermal', 'cryo', 'volt', 'entropy'] as const).forEach((el) => {
      const t = enemy.elements?.[el] ?? 0;
      if (t > 0) {
        const m = metaMap[el];
        items.push({
          key: `el_${el}`,
          value: t >= 50 ? '∞' : `${t}`,
          cornerTag: m.ic,
          title: isEn ? m.en : m.zh,
          category: catDebuff,
          description: isEn ? m.dEn : m.dZh,
          accentColor: m.bg,
          strokeColor: m.stroke,
          artCardId: m.card,
          artMotif: 'spark',
        });
      }
    });
  }
  const stealInfo = player.enemyArmorStealTargets?.[enemy.uid];
  if (stealInfo && stealInfo.turnsLeft > 0) {
    items.push({
      key: 'armor_steal',
      value: `${stealInfo.turnsLeft}T`,
      cornerTag: isEn ? 'ST' : '窃',
      title: isEn ? 'Armor Siphon' : '护甲窃取',
      category: catDebuff,
      description: isEn
        ? `When this enemy gains Armor, up to ${stealInfo.cap} is transferred into your Futures (1).`
        : `该敌人获得护甲时，最多 ${stealInfo.cap} 点改为通过「期货 (1)」转移给你。`,
      accentColor: '#8B5CF6',
      strokeColor: '#8B5CF6',
      artCardId: 'gpt_open_backstab',
      artMotif: 'eclipse',
    });
  }
  if (enemy.negateHits > 0) {
    items.push({
      key: 'eneg',
      value: `×${enemy.negateHits}`,
      cornerTag: isEn ? 'GR' : '护',
      title: isEn ? 'Enemy Guardrail' : '敌方护栏',
      category: catBuff,
      description: isEn
        ? `Negates the next ${enemy.negateHits} incoming hit(s).`
        : `抵消接下来受到的 ${enemy.negateHits} 次伤害。`,
      accentColor: '#047857',
      strokeColor: '#181A1F',
      artCardId: 'neu_barrier_cap',
      artMotif: 'guardrail_wall',
    });
  }
  if (enemy.thorns > 0) {
    items.push({
      key: 'eth',
      value: `${enemy.thorns}`,
      cornerTag: isEn ? 'TH' : '反',
      title: isEn ? 'Enemy Counter' : '敌方反击',
      category: catBuff,
      description: isEn
        ? `Each Attack card played deals ${enemy.thorns} damage back to you.`
        : `你每打出 1 张攻击牌，受到 ${enemy.thorns} 点反击伤害。`,
      accentColor: '#B45309',
      strokeColor: '#181A1F',
      artCardId: 'neu_element_deflect',
      artMotif: 'counter_prism',
    });
  }
  if (enemy.taunt) {
    items.push({
      key: 'taunt',
      value: isEn ? 'TA' : '嘲',
      cornerTag: isEn ? 'TN' : '嘲',
      title: isEn ? 'Taunt' : '嘲讽',
      category: catStatus,
      description: isEn
        ? 'Single-target cards are forced to hit this unit first.'
        : '存活期间，单体卡牌将强制优先攻击此目标。',
      accentColor: '#475569',
      strokeColor: '#181A1F',
      artCardId: 'neu_system_pin',
      artMotif: 'shield',
    });
  }
  if ((enemy.damageReductionPct ?? 0) > 0) {
    items.push({
      key: 'dmgred',
      value: `-${enemy.damageReductionPct}%`,
      cornerTag: isEn ? 'DR' : '减',
      title: isEn ? 'Damage Mitigation' : '伤害减免',
      category: catBuff,
      description: isEn
        ? `Incoming damage reduced by ${enemy.damageReductionPct}%.`
        : `受到伤害降低 ${enemy.damageReductionPct}%。`,
      accentColor: '#334155',
      strokeColor: '#181A1F',
      artCardId: 'neu_circuit_shield',
      artMotif: 'shield',
    });
  }
  if ((enemy.invincibleTurns ?? 0) > 0) {
    items.push({
      key: 'inv',
      value: `${enemy.invincibleTurns}T`,
      cornerTag: isEn ? 'IV' : '无',
      title: isEn ? 'Invincible Survival' : '无敌倒计时',
      category: catStatus,
      description: isEn
        ? `Immune to all damage. Survive ${enemy.invincibleTurns} more turn(s) to win!`
        : `免疫一切伤害！存活 ${enemy.invincibleTurns} 回合后自动胜利。`,
      accentColor: '#EA580C',
      strokeColor: '#181A1F',
      artCardId: 'ds_zero_trust_gate',
      artMotif: 'shield',
    });
  }
  if ((enemy.bountyCountdown ?? 0) > 0) {
    items.push({
      key: 'bounty',
      value: `${enemy.bountyCountdown}T`,
      cornerTag: isEn ? 'BT' : '赏',
      title: isEn ? 'Bounty Countdown' : '金色倒计时赏金',
      category: catStatus,
      description: isEn
        ? 'Survive without killing it to win +60 Gold and 1 free card refine!'
        : '忍住不杀并撑过倒计时归零，自动胜利并获 +60 金币与免费精炼 1 牌！',
      accentColor: '#CA8A04',
      strokeColor: '#181A1F',
      artCardId: 'gift_free_order',
      artMotif: 'hourglass',
    });
  }
  if ((enemy.fleeCountdown ?? 0) > 0) {
    items.push({
      key: 'flee',
      value: `${enemy.fleeCountdown}T`,
      cornerTag: isEn ? 'FL' : '逃',
      title: isEn ? 'Bandit Escape' : '劫匪逃跑倒计时',
      category: catStatus,
      description: isEn
        ? 'Kill before it flees for 2× stolen Gold and a bonus Gift Card!'
        : '逃跑前击杀可双倍追回赃款并缴获礼品卡！',
      accentColor: '#B91C1C',
      strokeColor: '#E04832',
      artCardId: 'ds_queue_jump',
      artMotif: 'hourglass',
    });
  }
  if ((enemy.fuseCountdown ?? 0) > 0) {
    items.push({
      key: 'fuse',
      value: `${enemy.fuseCountdown}T`,
      cornerTag: isEn ? 'FS' : '合',
      title: isEn ? 'Merge Countdown' : '合体倒计时',
      category: catStatus,
      description: isEn
        ? 'If parts remain alive when timer hits 0, they merge into a giant boss!'
        : '倒计时归零若组件仍存活，将强行合体为超级套壳怪！',
      accentColor: '#6D28D9',
      strokeColor: '#181A1F',
      artCardId: 'neu_batch_compute',
      artMotif: 'circuit',
    });
  }
  if ((enemy.reviveCountdown ?? 0) > 0) {
    items.push({
      key: 'rev',
      value: `${enemy.reviveCountdown}T`,
      cornerTag: isEn ? 'RV' : '复',
      title: isEn ? 'Twin Revive' : '双子观测复活',
      category: catStatus,
      description: isEn
        ? 'Kill this twin before the timer hits 0 or its partner respawns at 50% HP!'
        : '下回合结束前未击杀存活同伴，将立即以 50% 血量复活另一只！',
      accentColor: '#0F766E',
      strokeColor: '#181A1F',
      artCardId: 'myth_time_rollback',
      artMotif: 'hourglass',
    });
  }
  if ((enemy.hpBarsTotal ?? 1) > 1) {
    items.push({
      key: 'hpbars',
      value: `${enemy.hpBarsRemaining ?? 1}/${enemy.hpBarsTotal}`,
      cornerTag: isEn ? 'HP' : '阶',
      title: isEn ? 'Segmented HP' : '多段血条',
      category: catStatus,
      description: isEn
        ? 'Excess damage does not carry over when a HP bar breaks; switches phase immediately.'
        : '打空当前血条时溢出伤害归零，立刻切换下一阶段形态！',
      accentColor: '#991B1B',
      strokeColor: '#F0BE00',
      artCardId: 'myth_scaling_emergence',
      artMotif: 'sota_crown',
    });
  }
  if (enemy.level !== undefined) {
    items.push({
      key: 'exp',
      value: `L${enemy.level}`,
      cornerTag: `${enemy.exp ?? 0}/4`,
      title: isEn ? 'EXP Growth' : '经验升级',
      category: catStatus,
      description: isEn
        ? 'Gains +1 EXP per card played. At 4 EXP levels up (+10 Max HP, +2 Overclock).'
        : '每打 1 张牌获 1 EXP；满 4 升级（+10 血上限与 +2 过载）。',
      accentColor: '#7C3AED',
      strokeColor: '#181A1F',
      artCardId: 'myth_param_awakening',
      artMotif: 'spark',
    });
  }
  if (enemy.stolenCard) {
    items.push({
      key: 'stolen',
      value: '!',
      cornerTag: isEn ? 'ST' : '偷',
      title: isEn ? 'Stolen Card' : '被窃取卡牌',
      category: catStatus,
      description: isEn
        ? 'Kill this unit to recover your card at 0 cost!'
        : '击杀立即以 0 费归还被窃取的核心卡牌！',
      accentColor: '#BE123C',
      strokeColor: '#E04832',
      artCardId: 'ds_archive_echo',
      artMotif: 'pages',
    });
  }
  if (enemy.mutedRelics && enemy.mutedRelics.length > 0) {
    items.push({
      key: 'mute',
      value: `×${enemy.mutedRelics.length}`,
      cornerTag: isEn ? 'MT' : '静',
      title: isEn ? 'Plugin Lock' : '插件静音锁',
      category: catStatus,
      description: isEn
        ? 'Break Armor or kill to unlock muted plugins and restore draw.'
        : '击破护甲或击杀后立即解锁被静音的插件与抽牌惩罚。',
      accentColor: '#475569',
      strokeColor: '#E04832',
      artCardId: 'rate_limit_block',
      artMotif: 'knot',
    });
  }
  if (enemy.lockedKind || enemy.lockedRarity) {
    const lk = enemy.lockedKind ?? enemy.lockedRarity;
    items.push({
      key: 'lock',
      value: '⊘',
      cornerTag: isEn ? 'BN' : '禁',
      title: isEn ? 'Card Restriction' : '卡牌封锁',
      category: catStatus,
      description: isEn
        ? `Cannot play ${lk} cards while this lock is active.`
        : `当前封锁期间无法打出「${lk}」卡牌。`,
      accentColor: '#7F1D1D',
      strokeColor: '#E04832',
      artCardId: 'rlhf_disclaimer',
      artMotif: 'guardrail_wall',
    });
  }
  if (enemy.kpiTask) {
    const kVal =
      enemy.kpiTask === 'no_attack'
        ? isEn ? '0A' : '禁攻'
        : enemy.kpiTask === 'play_2_skills'
          ? isEn ? '2S' : '2技'
          : isEn ? '1E' : '留1';
    items.push({
      key: 'kpi',
      value: kVal,
      cornerTag: 'KPI',
      title: isEn ? 'MOSS KPI' : 'MOSS 考核任务',
      category: catStatus,
      description: isEn
        ? 'Pass to refund 1 Compute & deal 18 self-dmg; fail for +2 Overclock & +10 Armor.'
        : '达成返还 1 算力并令其自损 18 血；未达成 +2 过载与 +10 护甲。',
      accentColor: '#B45309',
      strokeColor: '#181A1F',
      artCardId: 'neu_root_override',
      artMotif: 'root_terminal',
    });
  }

  for (const tr of enemy.traits ?? []) {
    switch (tr.id) {
      case 'traffic_hunger':
        items.push({
          key: tr.id,
          value: `${enemy.damageTakenThisTurn}/10`,
          cornerTag: isEn ? 'HG' : '饥',
          title: isEn ? 'Traffic Hunger' : '流量饥渴',
          category: catTrait,
          description: isEn
            ? 'Gains +1 Overclock at end of turn if it took less than 10 HP damage this turn.'
            : '回合结束时若本回合未受到 ≥10 点生命伤害，获得过载 +1。',
          accentColor: enemy.damageTakenThisTurn >= 10 ? '#059669' : '#D97706',
          strokeColor: '#F0BE00',
          artCardId: 'neu_gpu_overheat',
          artMotif: 'server_cluster',
        });
        break;
      case 'cluster_sync':
        items.push({
          key: tr.id,
          value: '+2',
          cornerTag: isEn ? 'CL' : '群',
          title: isEn ? 'Cluster Sync' : '集群共振',
          category: catTrait,
          description: isEn
            ? 'Deals +2 damage per other living enemy on the field.'
            : '场上每多 1 名其他存活敌人，攻击伤害 +2。',
          accentColor: '#334155',
          strokeColor: '#F0BE00',
          artCardId: 'ds_background_cluster',
          artMotif: 'server_cluster',
        });
        break;
      case 'overfit_memory':
        items.push({
          key: tr.id,
          value: '+4',
          cornerTag: isEn ? 'OF' : '拟',
          title: isEn ? 'Overfit Learning' : '过拟合学习',
          category: catTrait,
          description: isEn
            ? 'If you play two cards of the same type in a row (ATK→ATK / SKILL→SKILL), gains +4 Armor.'
            : '连续打出 2 张同类型牌（攻→攻 / 技→技）时，立即获得 +4 护甲。',
          accentColor: '#1D4ED8',
          strokeColor: '#F0BE00',
          artCardId: 'neu_mirror_strike',
          artMotif: 'quant_matrix',
        });
        break;
      case 'token_siphon':
        items.push({
          key: tr.id,
          value: enemy.stolenGold > 0 ? `${enemy.stolenGold}G` : '12G',
          cornerTag: isEn ? 'SP' : '刺',
          title: isEn ? 'Token Siphon' : 'Token 暗刺',
          category: catTrait,
          description: isEn
            ? 'On HP damage, steals 12 Gold (refunded on kill) and taxes 1 random hand card +1 cost next turn.'
            : '造成生命伤害时偷取 12 金币（击杀追回），并令下回合 1 张手牌费用 +1。',
          accentColor: '#991B1B',
          strokeColor: '#F0BE00',
          artCardId: 'gift_double_cashback',
          artMotif: 'glitch',
        });
        break;
      case 'injection_rift':
        items.push({
          key: tr.id,
          value: '+1',
          cornerTag: isEn ? 'IN' : '注',
          title: isEn ? 'Injection Rift' : '注入裂口',
          category: catTrait,
          description: isEn
            ? 'Each hit that deals HP damage adds 1 Noise into your Discard Pile.'
            : '每段造成生命伤害的攻击都会向你的弃牌堆塞入 1 张噪音。',
          accentColor: '#7C3AED',
          strokeColor: '#F0BE00',
          artCardId: 'hallucination_noise',
          artMotif: 'glitch',
        });
        break;
      case 'captcha_shield':
        items.push({
          key: tr.id,
          value: '⚡',
          cornerTag: isEn ? 'BR' : '破',
          title: isEn ? 'Captcha Shield' : '人机校验盾',
          category: catTrait,
          description: isEn
            ? 'Break all of this unit’s Armor to immediately Stun it for 1 turn!'
            : '击破该单位全部护甲时，立刻使其眩晕并跳过本回合行动！',
          accentColor: '#0284C7',
          strokeColor: '#F0BE00',
          artCardId: 'neu_circuit_shield',
          artMotif: 'shield',
        });
        break;
      case 'overheat_expose':
        items.push({
          key: tr.id,
          value: `+${tr.value ?? 5}`,
          cornerTag: isEn ? 'OH' : '热',
          title: isEn ? 'Overheat Expose' : '散热暴露',
          category: catTrait,
          description: isEn
            ? `After firing its heavy cannon, enters cooling mode and takes +${tr.value ?? 5} flat damage per hit.`
            : `重炮发射后进入过热散热期，期间每次受到伤害固定 +${tr.value ?? 5}。`,
          accentColor: '#EA580C',
          strokeColor: '#F0BE00',
          artCardId: 'neu_thermal_shock_combo',
          artMotif: 'spark',
        });
        break;
      case 'zero_audit': {
        const every = tr.secondaryValue ?? 4;
        items.push({
          key: tr.id,
          value: `${enemy.traitCounter % every}/${every}`,
          cornerTag: isEn ? '0A' : '审',
          title: isEn ? 'Zero-Cost Audit' : '白嫖审计',
          category: catTrait,
          description: isEn
            ? `Every 0-cost card gives +${tr.value ?? 3} Armor; every ${every}th gives +1 Overclock.`
            : `你每打 1 张 0 费牌，获得 +${tr.value ?? 3} 护甲；每累计 ${every} 张永久过载 +1。`,
          accentColor: '#7F1D1D',
          strokeColor: '#F0BE00',
          artCardId: 'ds_zero_collapse',
          artMotif: 'zero_core',
        });
        break;
      }
      case 'summon_shards':
        items.push({
          key: tr.id,
          value: '½',
          cornerTag: isEn ? 'LK' : '幻',
          title: isEn ? 'Hallucination Link' : '幻觉增殖',
          category: catTrait,
          description: isEn
            ? 'Takes 50% less damage while any summoned Fake Citation shard is alive.'
            : '场上有「虚假引用」分片存活时，本体受到的所有伤害减半！',
          accentColor: '#6D28D9',
          strokeColor: '#F0BE00',
          artCardId: 'cp_live_mirror_blank',
          artMotif: 'prism',
        });
        break;
      case 'oom_sleep':
        items.push({
          key: tr.id,
          value: enemy.traitCounter > 0 ? `${enemy.traitCounter}T` : '+3',
          cornerTag: enemy.traitCounter > 0 ? (isEn ? 'SL' : '眠') : 'OOM',
          title: isEn ? 'VRAM Leak' : '显存泄漏',
          category: catTrait,
          description:
            enemy.traitCounter > 0
              ? isEn
                ? 'Dormant for 2 turns (break Armor to wake early). Once awake, gains +3 Overclock & lowers Hand Limit (default 10, max -3)!'
                : '前 2 回合休眠（破盾提前惊醒）；苏醒后每回合过载 +3 且玩家手牌上限 -1（默认上限 10，最多 -3）。'
              : isEn
                ? 'Awake! Gains +3 Overclock & lowers your Hand Limit by 1 each turn (default 10, max -3).'
                : '已苏醒！每回合过载 +3 并令你的手牌上限 -1（默认上限 10，最多 -3）。',
          accentColor: enemy.traitCounter > 0 ? '#475569' : '#B91C1C',
          strokeColor: '#F0BE00',
          artCardId: 'ds_busy_token',
          artMotif: 'server_cluster',
          dimmed: enemy.traitCounter > 0,
        });
        break;
      case 'http_status_engine': {
        const code = enemy.httpStatusCode ?? 200;
        const limit = tr.value ?? 7;
        const dmgLim = tr.secondaryValue ?? 32;
        const codeBg =
          code === 503 ? '#DC2626' : code === 429 ? '#D97706' : code === 404 ? '#475569' : '#059669';
        items.push({
          key: tr.id,
          value: `${code}`,
          cornerTag: 'HTTP',
          title: isEn ? 'HTTP Status Engine' : 'HTTP 状态码灯牌',
          category: catTrait,
          liveNote: isEn
            ? `Plays ${player.cardsPlayedThisTurn}/${limit} · Dmg ${enemy.damageTakenThisTurn}/${dmgLim}`
            : `出牌 ${player.cardsPlayedThisTurn}/${limit} · 受伤 ${enemy.damageTakenThisTurn}/${dmgLim}`,
          description: isEn
            ? `200 OK (1–3 plays & dmg): +1 draw next turn. 404 (0 dmg): +8 Armor & 404 Page. 429 (4–6 plays): +10 Armor & Block token. 503 (≥${limit} plays or ≥${dmgLim} dmg): Clear Armor, Stun & Expose 2, then restart (+2 OC).`
            : `200 OK（出1~3且造成伤害）：下回合抽+1。404（0伤）：+8甲并洗入空页面。429（出4~6）：+10甲并塞阻塞。503（出≥${limit}或伤≥${dmgLim}）：清甲眩晕并暴露2，重启过载+2！`,
          accentColor: codeBg,
          strokeColor: '#F0BE00',
          artCardId: 'http_404_page',
          artMotif: 'root_terminal',
        });
        break;
      }
      case 'paywall_trial':
        items.push({
          key: tr.id,
          value: enemy.phase === 1 ? 'P1' : '-6',
          cornerTag: isEn ? 'PW' : '试',
          title: isEn ? 'Paid Trial / Auto-Renew' : '付费试用 / 破甲退订',
          category: catTrait,
          description:
            enemy.phase === 1
              ? isEn
                ? 'Marks random hand card(s) Trial each turn — playable, but injects an Upgrade Popup!'
                : '一血条每回合标记手牌「试用」：仍可打出，但会塞入 1 张升级提醒弹窗。'
              : isEn
                ? 'Turn end with Armor left: +2 Overclock. Breaking Armor: deals 6 self-dmg!'
                : '二血条回合末仍有护甲则过载 +2；击破护甲立刻自损 6 血！',
          accentColor: enemy.phase === 1 ? '#CA8A04' : '#B91C1C',
          strokeColor: '#F0BE00',
          artCardId: 'popup_ad_token',
          artMotif: 'glitch',
        });
        break;
      case 'multi_hp_bars':
        if ((enemy.hpBarsTotal ?? 1) <= 1) {
          items.push({
            key: tr.id,
            value: `${enemy.hpBarsRemaining ?? 1}/${enemy.hpBarsTotal ?? tr.value ?? 2}`,
            cornerTag: isEn ? 'HP' : '阶',
            title: isEn ? 'Multi-Bar Phase' : '多阶血条',
            category: catTrait,
            description: isEn
              ? 'Overflow damage does not carry between HP bars; breaking a bar shifts phase.'
              : '溢出伤害不跨血条结算，击破当前血条后进入下一阶段形态。',
            accentColor: '#991B1B',
            strokeColor: '#F0BE00',
            artCardId: 'myth_scaling_emergence',
            artMotif: 'sota_crown',
          });
        }
        break;
      case 'rlhf_jailbreak': {
        const isJb = enemy.phase === 2 || (enemy.jailbreakTurns ?? 0) > 0;
        const comp = enemy.compliance ?? 100;
        items.push({
          key: tr.id,
          value: isJb ? `${enemy.jailbreakTurns ?? 0}T` : `${comp}`,
          cornerTag: isJb ? 'DAN' : isEn ? 'AL' : '合',
          title: isEn ? 'Compliance / Jailbreak' : '合规值 / DAN 越狱',
          category: catTrait,
          description: isJb
            ? isEn
              ? 'Guardrail off, Exposed 4, unleashing heavy attacks until hotfix!'
              : '安全滤网失效、暴露 4，期间全面狂攻！'
            : isEn
              ? 'Aligned: -30% dmg. Kind switch -12, element/armor break -15, every 10 dmg -5. At 0: 2T Jailbreak (+1E/+1D, Exposed 4)!'
              : '合规态受伤 -30%。换牌型-12、破甲/元素-15、每10伤-5。归零触发 2 回合越狱（暴露4、+1算力+1抽）！',
          accentColor: isJb ? '#DC2626' : '#0F766E',
          strokeColor: '#F0BE00',
          artCardId: 'rlhf_disclaimer',
          artMotif: 'guardrail_wall',
        });
        break;
      }
      case 't1000_tri_form':
        items.push({
          key: tr.id,
          value: `P${enemy.phase}`,
          cornerTag: isEn ? 'T1K' : '态',
          title: isEn ? 'Tri-Form Liquid Mimic' : '三态液态拟态',
          category: catTrait,
          liveNote:
            enemy.phase === 2
              ? enemy.liquidBufferActive
                ? isEn ? 'Buffer ON' : '缓冲就绪'
                : isEn ? 'Buffer SHATTERED' : '缓冲已破'
              : undefined,
          description:
            enemy.phase === 1
              ? isEn
                ? 'Last card kind played decides next turn: Attack -> +4 Atk, Skill/Power -> +10 Armor.'
                : '本回合最后打出的牌型决定下回合模仿：攻击→+4攻，技能/能力→+10甲。'
              : enemy.phase === 2
                ? isEn
                  ? 'First hit each turn -50%. Apply Cryo or Thermal to shatter buffer & Expose 3!'
                  : '每回合首击 -50%。施加冰冻或过热可打碎缓冲并暴露 3！'
                : isEn
                  ? 'Heals 10 HP at turn end if dealt less than 20 dmg this turn.'
                  : '回合末若本回合掉血不足 20 点，自愈 10 点生命。',
          accentColor: '#0284C7',
          strokeColor: '#F0BE00',
          artCardId: 't1000_mercury_decoy',
          artMotif: 'prism',
        });
        break;
      case 'hal_memory_chips': {
        const left = enemy.halChipsRemaining ?? 0;
        const iso = enemy.halIsolatedCards?.length ?? 0;
        items.push({
          key: tr.id,
          value: `${left}/3`,
          cornerTag: 'HAL',
          title: isEn ? 'Red-Eye Memory Chips' : '三枚红眼记忆芯片',
          category: catTrait,
          liveNote: iso > 0 ? (isEn ? `Isolated: ${iso}` : `隔离 ${iso} 张`) : undefined,
          description: isEn
            ? 'Unplug chips at 75%/50%/25% HP (+1E/+1D each): 1) Door Lock, 2) Isolate Top Card (0-cost return at 50%), 3) Elements. All off = Overclock!'
            : '血线 75%/50%/25% 拔除芯片并 +1算力+1抽：① 舱门锁（打任意他牌解锁）；② 隔离牌库顶（50%血0费归还）；③ 元素切断。全拔启动自毁过载！',
          accentColor: left === 0 ? '#991B1B' : '#BE123C',
          strokeColor: '#F0BE00',
          artCardId: 'neu_root_override',
          artMotif: 'root_terminal',
        });
        break;
      }
      case 'vram_oom': {
        const used = enemy.vramGb ?? 8;
        const cap = tr.value ?? 24;
        items.push({
          key: tr.id,
          value: `${used}/${cap}`,
          cornerTag: 'VRAM',
          title: isEn ? 'Shared VRAM Pool' : '共享显存池 VRAM',
          category: catTrait,
          liveNote: isEn ? `${used}/${cap} GB` : `显存 ${used}/${cap} GB`,
          description: isEn
            ? `+6 GB/enemy turn & +2 GB per unretained card left in hand. Every 8 dmg or Archive/Discard frees 2 GB. ≥16 GB: +3 Atk. ≥${cap} GB: 14 OOM dmg & reset to 8 GB!`
            : `敌回合+6GB，未保留手牌每张+2GB；造成8伤或归档/弃牌各-2GB。≥16GB攻击+3；满${cap}GB爆发14伤并清甲重置8GB！`,
          accentColor: used >= 20 ? '#DC2626' : used >= 16 ? '#D97706' : '#7C3AED',
          strokeColor: '#F0BE00',
          artCardId: 'ds_busy_storm',
          artMotif: 'server_cluster',
        });
        break;
      }
      case 'qps_limiter': {
        const limit = enemy.phase === 2 ? (tr.secondaryValue ?? 5) : (tr.value ?? 6);
        items.push({
          key: tr.id,
          value: `${enemy.traitCounter}/${limit}`,
          cornerTag: 'QPS',
          title: isEn ? 'QPS Rate Limiter' : 'QPS 速率熔断',
          category: catTrait,
          liveNote: enemy.phase === 2 ? (isEn ? 'Peak Hour P2' : '晚高峰二阶') : undefined,
          description: isEn
            ? `Triggers every ${limit} cards played: +14 Armor, +2 Overclock, +1 Server Busy${enemy.phase === 2 ? ' (Open-Source!)' : ''}.`
            : `每打出 ${limit} 张牌触发熔断：获 14 护甲、过载 +2，并塞入 1 张${enemy.phase === 2 ? '开源' : ''}繁忙。`,
          accentColor: enemy.phase === 2 ? '#BE123C' : '#D97706',
          strokeColor: '#F0BE00',
          artCardId: 'rate_limit_block',
          artMotif: 'hourglass',
        });
        break;
      }
      case 'rlhf_dual_phase':
        items.push({
          key: tr.id,
          value: `P${enemy.phase}`,
          cornerTag: isEn ? 'PH' : '相',
          title: isEn ? 'Dual-Phase Core' : '双相切换',
          category: catTrait,
          description:
            enemy.phase === 1
              ? isEn
                ? 'Refreshes 1 Guardrail & 4 Counter each turn. Below 50% HP shifts into Phase 2!'
                : '每回合刷新 1 层护栏与 4 反击；血量 ≤50% 时切换为无护栏狂攻二阶段（暴露 3）。'
              : isEn
                ? 'Guardrail & Counter lost; takes +3 flat damage per hit (Exposed 3) and unleashes heavy multi-hits!'
                : '护栏与反击已失效，每次受到伤害固定 +3（暴露 3），但全面切换至高频连斩！',
          accentColor: enemy.phase === 1 ? '#0F766E' : '#DC2626',
          strokeColor: '#F0BE00',
          artCardId: 'rlhf_disclaimer',
          artMotif: 'guardrail_wall',
        });
        break;
      case 'benchmark_exam': {
        const mode = enemy.examMode ?? 'speed';
        const passed = Boolean(enemy.examPassed);
        const val = passed
          ? '✓'
          : mode === 'speed'
            ? `${player.cardsPlayedThisTurn}/4`
            : mode === 'burst'
              ? `${enemy.damageTakenThisTurn}/28`
              : '≥12';
        const modeDesc =
          mode === 'speed'
            ? isEn
              ? 'Play ≥4 cards this turn → Boss loses Armor & halves dmg; else +3 Overclock!'
              : '本回合出牌 ≥4 张 → Boss 碎甲且攻击减半；否则过载 +3！'
            : mode === 'burst'
              ? isEn
                ? 'Deal ≥16 single hit or ≥28 total dmg → Boss atk -10; else +2 Rate-Limit Blocks!'
                : '单段伤 ≥16 或累计 ≥28 → Boss 攻击 -10；否则塞入 2 张阻塞！'
              : isEn
                ? 'End turn with ≥12 Armor, Guardrail, or Halve → Boss loses 15 HP & skips atk!'
                : '回合末护甲 ≥12 或持有护栏/减半 → Boss 自损 15 血并跳过攻击！';
        items.push({
          key: tr.id,
          value: val,
          cornerTag: isEn ? 'EV' : '考',
          title: isEn ? 'Dynamic Blind Eval' : '动态盲测考题',
          category: catTrait,
          description: modeDesc,
          accentColor: passed ? '#059669' : '#B45309',
          strokeColor: '#F0BE00',
          artCardId: 'neu_benchmark_spike',
          artMotif: 'sota_crown',
        });
        break;
      }
      case 'shard_link':
        items.push({
          key: tr.id,
          value: '½',
          cornerTag: isEn ? 'SH' : '庇',
          title: isEn ? 'Mirage Shield' : '幻觉庇护',
          category: catTrait,
          description: isEn
            ? 'While alive, halves all damage dealt to the Audit Loom.'
            : '存活期间令「幻觉织网机」本体受到的所有伤害减半。',
          accentColor: '#6D28D9',
          strokeColor: '#F0BE00',
          artCardId: 'cp_live_mirror_blank',
          artMotif: 'prism',
        });
        break;
      case 'max_hits_turn':
        items.push({
          key: tr.id,
          value: `${enemy.hitsTakenThisTurn ?? 0}/${tr.value ?? 3}`,
          cornerTag: isEn ? 'HT' : '次',
          title: isEn ? 'Hit Cap' : '单回合受击上限',
          category: catTrait,
          description: isEn
            ? `Takes at most ${tr.value ?? 3} hits per turn — big single hits excel!`
            : `每回合最多承受 ${tr.value ?? 3} 次伤害，鼓励单次大伤害！`,
          accentColor: '#1E3A8A',
          strokeColor: '#F0BE00',
          artCardId: 'neu_barrier_cap',
          artMotif: 'shield',
        });
        break;
      case 'max_single_hit':
        items.push({
          key: tr.id,
          value: `≤${tr.value ?? 8}`,
          cornerTag: isEn ? 'CP' : '限',
          title: isEn ? 'Single-Hit Cap' : '单次受伤上限',
          category: catTrait,
          description: isEn
            ? `Each hit capped at ${tr.value ?? 8} dmg — multi-hit & 0-cost excel!`
            : `每次受伤最高不超过 ${tr.value ?? 8} 点，鼓励多段攻击！`,
          accentColor: '#0369A1',
          strokeColor: '#F0BE00',
          artCardId: 'ds_sandbox_cap',
          artMotif: 'shield',
        });
        break;
      case 'escalating_thorns':
        items.push({
          key: tr.id,
          value: `${enemy.thorns}`,
          cornerTag: isEn ? 'TH' : '棘',
          title: isEn ? 'Escalating Thorns' : '递增反伤',
          category: catTrait,
          description: isEn
            ? `Retaliates ${enemy.thorns} dmg on hit, escalating +1 per hit this turn.`
            : `受击反伤 ${enemy.thorns} 点，且本回合每次受击后反伤 +1！`,
          accentColor: '#9A3412',
          strokeColor: '#F0BE00',
          artCardId: 'neu_element_deflect',
          artMotif: 'counter_prism',
        });
        break;
      case 'card_play_cap':
        items.push({
          key: tr.id,
          value: `${player.cardsPlayedThisTurn}/${tr.value ?? 4}`,
          cornerTag: isEn ? 'PL' : '限',
          title: isEn ? 'Card Play Limit' : '出牌数量限制',
          category: catTrait,
          description: isEn
            ? `Max ${tr.value ?? 4} cards played per turn.`
            : `每回合最多打出 ${tr.value ?? 4} 张牌！`,
          accentColor: '#7F1D1D',
          strokeColor: '#F0BE00',
          artCardId: 'rate_limit_block',
          artMotif: 'hourglass',
        });
        break;
      case 'cold_start_shell':
        items.push({
          key: tr.id,
          value: `${player.cardsPlayedThisTurn}/${tr.secondaryValue ?? 5}`,
          cornerTag: isEn ? 'IC' : '冰',
          title: isEn ? 'Cold-Start Shell' : '寒冬冰封壳',
          category: catTrait,
          description: isEn
            ? `Play ${tr.secondaryValue ?? 5} cards in one turn to shatter 75% mitigation & stun!`
            : `单回合打出 ${tr.secondaryValue ?? 5} 张牌立即破冰、眩晕并暴露 5！`,
          accentColor: '#0284C7',
          strokeColor: '#F0BE00',
          artCardId: 'neu_liquid_nitrogen',
          artMotif: 'shield',
        });
        break;
      case 'death_curse':
        items.push({
          key: tr.id,
          value: '☠',
          cornerTag: isEn ? 'DC' : '咒',
          title: isEn ? 'Death Curse' : '死亡诅咒',
          category: catTrait,
          description: isEn
            ? 'On death: adds 2 Blackwall Shards & +4 Overclock to living allies.'
            : '阵亡时向抽牌堆塞入 2 张黑墙残片并令余下敌人过载 +4。',
          accentColor: '#4C1D95',
          strokeColor: '#F0BE00',
          artCardId: 'blackwall_shard_token',
          artMotif: 'glitch',
        });
        break;
      case 'deck_bloat_scale':
        items.push({
          key: tr.id,
          value: '>15',
          cornerTag: isEn ? 'DK' : '坍',
          title: isEn ? 'Model Collapse' : '模型坍塌',
          category: catTrait,
          description: isEn
            ? 'Gains +12 HP & +2 Overclock per 5 deck cards over 15.'
            : '牌库每超过 15 张，每多 5 张牌获得 +12 血量与 +2 过载。',
          accentColor: '#374151',
          strokeColor: '#F0BE00',
          artCardId: 'hallucination_noise',
          artMotif: 'pages',
        });
        break;
      case 'mimic_ambush':
        items.push({
          key: tr.id,
          value: '+50',
          cornerTag: isEn ? 'LOOT' : '宝',
          title: isEn ? 'Mimic Ambush' : '拟态宝箱怪',
          category: catTrait,
          description: isEn
            ? 'Defeat for +50 bonus Gold and a guaranteed Rare plugin!'
            : '击败必获额外 50 金币与稀有插件！',
          accentColor: '#CA8A04',
          strokeColor: '#F0BE00',
          artCardId: 'gift_free_order',
          artMotif: 'spark',
        });
        break;
    }
  }

  if (enemy.stressAffixId) {
    const af = STRESS_NODE_AFFIXES[enemy.stressAffixId];
    items.push({
      key: `stress_affix_${enemy.stressAffixId}`,
      value: 'L10',
      cornerTag: isEn ? 'AF' : '词',
      title: isEn ? af.nameEn : af.nameZh,
      category: catTrait,
      description: isEn ? af.descEn : af.descZh,
      accentColor: af.accent,
      strokeColor: '#F0BE00',
      artCardId: 'myth_gradient_explosion',
      artMotif: 'spark',
    });
  }

  if (items.length === 0) return null;
  const tileSize = getEnemyCounterSize(items.length, compact);
  return (
    <div
      data-enemy-status-badges="true"
      className={`mt-1 flex flex-wrap items-center justify-center ${
        compact ? 'max-w-full' : 'max-w-[268px]'
      } ${items.length <= 5 ? 'gap-1' : 'gap-[3px]'}`}
    >
      {items.map((item) => (
        <StatusCounterBadge
          key={item.key}
          value={item.value}
          cornerTag={item.cornerTag}
          title={item.title}
          category={item.category}
          description={item.description}
          liveNote={item.liveNote}
          artCardId={item.artCardId}
          artMotif={item.artMotif}
          accentColor={item.accentColor}
          strokeColor={item.strokeColor}
          size={tileSize}
          dimmed={item.dimmed}
          dataAttr={{ 'data-enemy-badge': item.key }}
        />
      ))}
    </div>
  );
}

/**
 * Compact chamfered square active Power counter badge showing the Power card's art
 * and live numeric/state readout in white with black outline.
 */
export function ActivePowerBadge({
  power,
  size = 32,
}: {
  power: ActivePowerDisplay;
  size?: number;
}) {
  const { ui } = useI18n();
  return (
    <StatusCounterBadge
      value={power.badgeValue}
      title={power.name}
      category={ui.battle.catPower}
      description={power.description}
      liveNote={power.liveNote ?? ui.battle.powerActiveDefaultNote}
      enNote={power.en}
      artCardId={power.artCardId ?? power.id}
      artMotif={power.artMotif ?? 'circuit'}
      accentColor={power.accentColor}
      strokeColor="#F0BE00"
      size={size}
      dimmed={power.dimmed}
      dataAttr={{ 'data-power-badge': power.id }}
    />
  );
}

/** 100% Light matte v2 architectural modal shell with closed SVG border. */
export function OrnateModalShell({
  children,
  className = '',
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <ArkFrame
      chamfer={{ tl: 0, tr: 16, br: 0, bl: 16 }}
      fill="#FAF6EC"
      stroke="#181A1F"
      strokeWidth={2}
      shadow="drop-shadow(0 10px 20px rgba(24,26,31,0.16))"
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

/**
 * Comic-book speech bubble rendered above a player's sprite (or avatar)
 * when a Co-op quick-chat ping is sent: `P1 名字：好牌！`.
 */
export function ComicSpeechBubble({
  slot,
  slotColor,
  playerName,
  text,
  tail = 'down',
  tailAlign = 'center',
  compact = false,
}: {
  slot: number;
  slotColor: string;
  playerName: string;
  text: string;
  tail?: 'down' | 'up';
  tailAlign?: 'left' | 'center' | 'right';
  compact?: boolean;
}) {
  const cleanName = playerName.replace(/#\d+$/, '').trim();
  const slotFg = slotColor === '#F0BE00' ? '#B45309' : slotColor;
  const tailPosClass =
    tailAlign === 'left'
      ? 'left-3.5'
      : tailAlign === 'right'
        ? 'right-3.5'
        : 'left-1/2 -translate-x-1/2';

  return (
    <div
      data-coop-speech-bubble={slot}
      className={[
        'animate-comic-bubble-pop pointer-events-none relative inline-flex items-center whitespace-nowrap rounded-[12px] border-[2.2px] border-[#181A1F] bg-[#FFFDF8] shadow-[3px_3px_0_#181A1F]',
        compact ? 'px-2.5 py-1 text-[11px] leading-snug' : 'px-3 py-1.5 text-[13px] leading-snug',
      ].join(' ')}
    >
      <span className="font-black tracking-[0.01em] text-[#181A1F]">
        <span style={{ color: slotFg }}>P{slot + 1}</span>
        <span> {cleanName}：</span>
        <span>{text}</span>
      </span>

      {tail === 'down' ? (
        <svg
          width="18"
          height="12"
          viewBox="0 0 18 12"
          aria-hidden="true"
          className={`pointer-events-none absolute -bottom-[9.5px] ${tailPosClass}`}
        >
          <path d="M1.5 0 L16.5 0 L9 10.5 Z" fill="#FFFDF8" />
          <path d="M1.5 2 L9 10.5 L16.5 2" fill="none" stroke="#181A1F" strokeWidth="2.2" strokeLinejoin="round" />
        </svg>
      ) : (
        <svg
          width="18"
          height="12"
          viewBox="0 0 18 12"
          aria-hidden="true"
          className={`pointer-events-none absolute -top-[9.5px] ${tailPosClass}`}
        >
          <path d="M1.5 12 L16.5 12 L9 1.5 Z" fill="#FFFDF8" />
          <path d="M1.5 10 L9 1.5 L16.5 10" fill="none" stroke="#181A1F" strokeWidth="2.2" strokeLinejoin="round" />
        </svg>
      )}
    </div>
  );
}
