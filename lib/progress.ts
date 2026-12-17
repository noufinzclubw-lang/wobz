/**
 * A tiny store for the story's scroll progress (0..1).
 * ScrollStory writes it; the canvas and the text scenes subscribe and update
 * the DOM directly. Keeping it out of React state means scrolling causes no
 * React re-renders.
 */
type Listener = (p: number) => void;

let value = 0;
const listeners = new Set<Listener>();

export const progress = {
  get: () => value,
  set(p: number) {
    if (p === value) return;
    value = p;
    listeners.forEach((l) => l(p));
  },
  /** Calls `l` now with the current value, and on every change. Returns an unsubscribe. */
  subscribe(l: Listener) {
    listeners.add(l);
    l(value);
    return () => {
      listeners.delete(l);
    };
  },
};
