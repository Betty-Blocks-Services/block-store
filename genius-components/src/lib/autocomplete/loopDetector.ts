export interface LoopDetector {
  check(pos: number, char: string): void;
}

const DEFAULT_THRESHOLD = 50;

export const createLoopDetector = (
  threshold: number = DEFAULT_THRESHOLD,
): LoopDetector => {
  let previousPosition = -1;
  let stallCount = 0;

  return {
    check(pos: number, char: string): void {
      if (pos === previousPosition) {
        stallCount += 1;
      } else {
        previousPosition = pos;
        stallCount = 0;
      }

      if (stallCount > threshold) {
        const message = `[ERROR] Infinite loop detected (char: ${JSON.stringify(char)}, pos: ${pos})`;
        console.error(message);
        throw new Error(message);
      }
    },
  };
};
