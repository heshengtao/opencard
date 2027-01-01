/**
 * Loader / prefetcher for the single on-demand game bundle.
 */
export type GameBundle = typeof import('./bundle');

let loadedBundle: GameBundle | null = null;
let pendingLoad: Promise<GameBundle> | null = null;

export function loadGameBundle(): Promise<GameBundle> {
  if (loadedBundle) return Promise.resolve(loadedBundle);
  if (!pendingLoad) {
    pendingLoad = import('./bundle')
      .then((mod) => {
        loadedBundle = mod;
        return mod;
      })
      .catch((err) => {
        // Allow a retry after a transient network failure.
        pendingLoad = null;
        throw err;
      });
  }
  return pendingLoad;
}

export function getLoadedGameBundle(): GameBundle | null {
  return loadedBundle;
}

/** Fire-and-forget warm-up; never throws. */
export function prefetchGameBundle(): void {
  void loadGameBundle().catch(() => {
    // Ignore: the next explicit call will retry.
  });
}
