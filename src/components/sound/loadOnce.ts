/**
 * Loads into `slot` what a click asks for, once. A load that fails is told to `failed`
 * and leaves the slot empty, so that the next click tries again; whoever waits for it
 * gets null.
 */
export function loadOnce<T>(
  slot: { current: Promise<T | null> | null },
  load: () => Promise<T>,
  failed: (error: unknown) => void,
) {
  slot.current ??= load().catch((error: unknown) => {
    slot.current = null;
    failed(error);
    return null;
  });
}
