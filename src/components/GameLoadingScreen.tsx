/**
 * Full-screen loader shown only if the player enters a run before the
 * background prefetch of the game bundle has finished. Once the bundle is
 * loaded, screen transitions never show a loading state again.
 */
export function GameLoadingScreen() {
  return (
    <div className="ark-surface flex min-h-screen flex-col items-center justify-center gap-3 font-mono-ui text-sm font-bold text-[#181A1F]">
      <div className="h-7 w-7 animate-spin rounded-full border-2 border-[#181A1F]/15 border-t-[#181A1F]" />
      <span className="tracking-[0.22em]">LOADING...</span>
    </div>
  );
}
