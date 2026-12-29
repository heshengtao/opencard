import { useCallback, useEffect, useRef, useState } from 'react';
import type { RunState } from '../engine/types';
import type { ResourceFxEvent, RunChangeBatch } from '../ui/runChanges';
import { computeRunChangeDiff } from '../ui/runChanges';

/**
 * Shared run-level card / plugin / resource change FX driver.
 * Used by single-player App, Co-op session view, and Studio live sandbox so every
 * checkpoint / event / shop / camp outcome triggers the same animations (including card_transform).
 */
export function useRunChangeEffects(run: RunState | null | undefined) {
  const prevRunRef = useRef<RunState | null>(null);
  const seqRef = useRef(1);
  const [toastBatch, setToastBatch] = useState<RunChangeBatch | null>(null);
  const [resourceFxList, setResourceFxList] = useState<ResourceFxEvent[]>([]);

  useEffect(() => {
    const prev = prevRunRef.current;
    prevRunRef.current = run ?? null;
    const nextId = () => seqRef.current++;
    const { runItems, resourceItems } = computeRunChangeDiff(prev, run ?? null, nextId);
    if (runItems.length > 0) {
      setToastBatch({ id: nextId(), items: runItems });
    }
    if (resourceItems.length > 0) {
      setResourceFxList((list) => [...list, ...resourceItems]);
    }
  }, [run]);

  const dismissToastBatch = useCallback(() => setToastBatch(null), []);
  const removeResourceFx = useCallback((id: number) => {
    setResourceFxList((list) => list.filter((e) => e.id !== id));
  }, []);

  return { toastBatch, dismissToastBatch, resourceFxList, removeResourceFx };
}
