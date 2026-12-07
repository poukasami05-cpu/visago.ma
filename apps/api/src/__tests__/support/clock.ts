/** Horloge mutable pour rendre les tests déterministes. */
export interface TestClock {
  (): Date;
  advance(milliseconds: number): void;
  set(iso: string): void;
}

export function createClock(startIso = '2026-01-01T00:00:00.000Z'): TestClock {
  let current = new Date(startIso);
  const clock = (() => new Date(current.getTime())) as TestClock;
  clock.advance = (milliseconds: number) => {
    current = new Date(current.getTime() + milliseconds);
  };
  clock.set = (iso: string) => {
    current = new Date(iso);
  };
  return clock;
}
