import { sceneShows } from "./loading";
import { session, type Store } from "./motion";

// Um quadro longo (aba que volta, máquina lenta) não gasta a espera de uma vez.
const LONGEST_FRAME = 0.1;

/**
 * A cue the scene gives by itself, at most once per visit: after `wait` seconds on end
 * of being ready, with the scene in the visitor's sight, it shows for `length` seconds.
 * It never comes, or stops, once the visitor has done what it is about (`end`).
 */
export function createCue(
  key: string,
  { wait, length }: { wait: number; length: number },
  storage: () => Store | null = session,
) {
  let waited = 0;
  let left = 0;
  let over: boolean | undefined;

  const isOver = () => {
    if (over === undefined) {
      try {
        over = storage()?.getItem(key) != null;
      } catch {
        over = false;
      }
    }
    return over;
  };
  const end = () => {
    left = 0;
    if (isOver()) return;
    over = true;
    try {
      storage()?.setItem(key, "1");
    } catch {}
  };

  return {
    end,
    /** Once per frame, with its seconds: whether the cue shows now. */
    step(ready: boolean, seconds: number) {
      const seen = ready && sceneShows();
      const frame = Math.min(seconds, LONGEST_FRAME);
      if (left > 0) {
        left = seen ? left - frame : 0;
        return left > 0;
      }
      if (isOver()) return false;
      waited = seen ? waited + frame : 0;
      if (waited < wait) return false;
      end();
      left = length;
      return true;
    },
  };
}
