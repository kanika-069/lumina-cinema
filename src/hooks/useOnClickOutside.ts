import { useEffect, useRef, type RefObject } from 'react';

/** Calls `handler` when a pointer press lands outside every provided element. */
export function useOnClickOutside(
  refs: Array<RefObject<HTMLElement | null>>,
  handler: (event: PointerEvent) => void,
  enabled = true,
): void {
  const handlerRef = useRef(handler);

  useEffect(() => {
    handlerRef.current = handler;
  }, [handler]);

  useEffect(() => {
    if (!enabled) return;
    function onPointerDown(event: PointerEvent) {
      const target = event.target as Node | null;
      if (!target) return;
      const inside = refs.some((ref) => ref.current?.contains(target));
      if (!inside) handlerRef.current(event);
    }
    document.addEventListener('pointerdown', onPointerDown);
    return () => document.removeEventListener('pointerdown', onPointerDown);
    // `refs` is a caller-owned array of stable ref objects; its identity is not significant.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [enabled, ...refs]);
}
