/**
 * Single on-demand bundle for everything the player needs once they leave the
 * home screen: all in-run screens plus the run / battle / co-op engines.
 *
 * Why one bundle instead of one chunk per screen:
 * - On slow cross-border links every extra dynamic import costs a full
 *   request round-trip, which showed up as a "LOADING..." flash on every
 *   screen transition.
 * - The whole bundle is prefetched right after the home screen paints, so
 *   map → battle → reward → shop → event switches happen with zero network
 *   wait and zero Suspense fallback.
 */
import '../i18n/content';

export * as run from '../engine/run';
export * as battle from '../engine/battle';
export * as coop from '../engine/coop';

export { BattleScreen } from '../components/BattleScreen';
export { CampScreen } from '../components/CampScreen';
export { CardSelectView } from '../components/CardSelectView';
export { CharacterSelectScreen } from '../components/CharacterSelectScreen';
export { CheckpointScreen } from '../components/CheckpointScreen';
export { DeckModal } from '../components/DeckModal';
export { EventScreen } from '../components/EventScreen';
export { MapScreen } from '../components/MapScreen';
export { ModeSelectScreen } from '../components/ModeSelectScreen';
export { RewardModal } from '../components/RewardModal';
export { RunEndScreen } from '../components/RunEndScreen';
export { ShopScreen } from '../components/ShopScreen';
export { TreasureScreen } from '../components/TreasureScreen';
export { ResourceFxOverlay, RunChangeToastOverlay } from '../components/RunChangeToastOverlay';
