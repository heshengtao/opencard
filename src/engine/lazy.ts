/**
 * Lazy handles for the heavy game-engine modules.
 *
 * The home screen only needs the shell + i18n UI strings, so `run.ts` / `battle.ts`
 * / `coop.ts` are loaded as separate chunks after first paint (or when the player
 * actually starts / resumes a run).
 */
export type RunEngine = typeof import('./run');
export type CoopEngine = typeof import('./coop');

let runModule: RunEngine | null = null;
let runPromise: Promise<RunEngine> | null = null;

export function loadRunEngine(): Promise<RunEngine> {
  if (runModule) return Promise.resolve(runModule);
  if (!runPromise) {
    runPromise = import('./run').then((mod) => {
      runModule = mod;
      return mod;
    });
  }
  return runPromise;
}

/** Synchronous accessor for call sites that are guaranteed to run after the engine loaded. */
export function getLoadedRunEngine(): RunEngine | null {
  return runModule;
}

let coopModule: CoopEngine | null = null;
let coopPromise: Promise<CoopEngine> | null = null;

export function loadCoopEngine(): Promise<CoopEngine> {
  if (coopModule) return Promise.resolve(coopModule);
  if (!coopPromise) {
    coopPromise = import('./coop').then((mod) => {
      coopModule = mod;
      return mod;
    });
  }
  return coopPromise;
}
