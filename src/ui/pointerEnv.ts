export function isFinePointer(): boolean {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return true;
  return window.matchMedia('(hover: hover) and (pointer: fine)').matches;
}

export function isTouchPointerEvent(e?: { pointerType?: string }): boolean {
  return e?.pointerType === 'touch' || (!e?.pointerType && !isFinePointer());
}
