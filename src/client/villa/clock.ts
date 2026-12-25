const MS = 1000;

export type Clock = {
  /** Ticks at once, then at most this often in a second. Returns what stops it. */
  start(onTick: (seconds: number) => void, ticksPerSecond: number): () => void;
};

/** The villa's own time. It rests while the tab is hidden, and goes on where it stopped. */
export function createClock(): Clock {
  let elapsed = 0;

  return {
    start(onTick, ticksPerSecond) {
      const gap = MS / ticksPerSecond;
      let frame = 0;
      let before: number | null = null;
      let sinceTick = 0;

      const run = (now: number) => {
        const passed = before === null ? 0 : now - before;
        before = now;
        elapsed += passed;
        sinceTick += passed;
        if (sinceTick >= gap) {
          sinceTick %= gap;
          onTick(elapsed / MS);
        }
        frame = requestAnimationFrame(run);
      };
      const rest = () => {
        cancelAnimationFrame(frame);
        before = null;
      };
      const restOrRun = () => {
        rest();
        if (!document.hidden) frame = requestAnimationFrame(run);
      };

      onTick(elapsed / MS);
      restOrRun();
      document.addEventListener('visibilitychange', restOrRun);
      return () => {
        rest();
        document.removeEventListener('visibilitychange', restOrRun);
      };
    },
  };
}
