export const MOBILE_ASSET_PREFIXES = [
  '/assets/bg/',
  '/assets/decor/',
  '/assets/characters/',
  '/assets/enemies/',
  '/assets/cards/art/',
  '/assets/camp/',
  '/assets/checkpoint/',
  '/assets/options/',
  '/assets/relics/',
] as const;

const preloadedUrls = new Set<string>();

/**
 * Use lightweight mobile WebP variants on all phones (both portrait and landscape),
 * while keeping full-resolution artwork on tablets and desktops.
 */
export function shouldUseMobileAssets(): boolean {
  if (typeof window === 'undefined') return false;
  return Math.min(window.innerWidth, window.innerHeight) <= 560;
}

export function assetUrl(src: string | undefined): string {
  if (!src) return '';
  if (shouldUseMobileAssets()) {
    for (const prefix of MOBILE_ASSET_PREFIXES) {
      if (src.startsWith(prefix)) {
        return `/assets-m/${src.slice('/assets/'.length)}`;
      }
    }
  }
  return src;
}

export function preloadAsset(src: string | undefined): void {
  if (typeof window === 'undefined' || !src) return;
  const url = assetUrl(src);
  if (!url || preloadedUrls.has(url)) return;
  preloadedUrls.add(url);
  const img = new Image();
  img.decoding = 'async';
  img.src = url;
}
