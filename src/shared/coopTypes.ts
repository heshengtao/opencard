import type {
  ActNumber,
  BattleState,
  CharacterId,
  MapNode,
  PlayableCharacterId,
  RunState,
} from '../engine/types';

export const COOP_MAX_PLAYERS = 4;

export const COOP_SLOT_COLORS = ['#2563EB', '#F0BE00', '#0D9488', '#E04832'] as const;
export const COOP_SLOT_TITLES_ZH = ['蓝鲸', '金鲸', '青鲸', '红鲸'] as const;
export const COOP_SLOT_TITLES_EN = ['BLUE', 'GOLD', 'TEAL', 'RED'] as const;

export const COOP_QUICK_PINGS = [
  { id: 'protect', zh: '保我一下', en: 'Need Shield!' },
  { id: 'break', zh: '我来破甲', en: 'Breaking Armor' },
  { id: 'element', zh: '接元素', en: 'Trigger Element!' },
  { id: 'nice', zh: '好牌!', en: 'Nice Play!' },
] as const;

export type CoopQuickPingId = (typeof COOP_QUICK_PINGS)[number]['id'];

export interface CoopPlayerProfile {
  playerId: string;
  displayName: string;
  authType: 'guest' | 'github';
  avatarUrl?: string | null;
}

export interface CoopMemberState {
  slot: number; // 0..3
  playerId: string;
  displayName: string;
  authType: 'guest' | 'github';
  avatarUrl?: string | null;
  selectedCharacterId: CharacterId;
  characterId: PlayableCharacterId;
  ready: boolean;
  connected: boolean;
  nodeReady: boolean;
}

export interface CoopQueueEntry {
  seq: number;
  slot: number;
  playerName: string;
  defId: string;
  cardName: string;
  cost: number;
  upgraded: boolean;
  summary: string;
  timestamp: number;
}

export interface CoopPingEvent {
  id: number;
  slot: number;
  playerName: string;
  pingId: CoopQuickPingId;
  timestamp: number;
}

export type CoopRoomPhase = 'staging' | 'map' | 'battle' | 'node' | 'victory' | 'defeat';

export interface CoopRoomState {
  version: 1;
  roomCode: string;
  isPublic: boolean;
  maxPlayers: number;
  seed: number;
  rngState: number;
  hostPlayerId: string;
  phase: CoopRoomPhase;
  act: ActNumber;
  floor: number;
  map: MapNode[];
  currentNodeId: string | null;
  visitedNodeIds: string[];
  mapVotes: Record<string, string>; // playerId -> nodeId
  members: CoopMemberState[];
  playerRuns: Record<string, RunState>;
  battle: BattleState | null;
  cardQueue: CoopQueueEntry[];
  nextQueueSeq: number;
  pings: CoopPingEvent[];
  nextPingId: number;
  createdAt: number;
  updatedAt: number;
}

export interface CoopPublicRoomSummary {
  roomCode: string;
  hostName: string;
  playerCount: number;
  maxPlayers: number;
  phase: CoopRoomPhase;
  updatedAt: number;
}

export type CoopClientAction =
  | { type: 'select_char'; characterId: CharacterId }
  | { type: 'toggle_ready' }
  | { type: 'start_run' }
  | { type: 'vote_node'; nodeId: string }
  | { type: 'confirm_node'; nodeId?: string }
  | { type: 'play_card'; cardUid: string; targetEnemyUid?: string }
  | { type: 'resolve_hand_choice'; selectedUids: string[] }
  | { type: 'assist_ally'; targetSlot: number }
  | { type: 'reboot_ally'; targetSlot: number }
  | { type: 'toggle_end_turn' }
  | { type: 'send_ping'; pingId: CoopQuickPingId }
  | { type: 'update_node_run'; run: RunState }
  | { type: 'finish_node' }
  | { type: 'return_to_staging' };
