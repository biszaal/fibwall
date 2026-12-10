import type { ClockSetting } from './types';

export interface Clock {
  running: boolean;
  remainingMs: number;
  durationMs: number;
}

export function startClock(seconds: Exclude<ClockSetting, 'off'>): Clock {
  const durationMs = seconds * 1000;
  return { running: true, remainingMs: durationMs, durationMs };
}

export function tickClock(clock: Clock, deltaMs: number): Clock {
  if (!clock.running || deltaMs <= 0) {
    return clock;
  }
  const remainingMs = Math.max(0, clock.remainingMs - deltaMs);
  return { ...clock, remainingMs, running: remainingMs > 0 };
}

export function pauseClock(clock: Clock): Clock {
  return clock.running ? { ...clock, running: false } : clock;
}

export function resumeClock(clock: Clock): Clock {
  if (clock.remainingMs <= 0) {
    return { ...clock, running: false };
  }
  return { ...clock, running: true };
}

/** Ceil to the next second so the clock shows 1:30 at the start and 0:00 only at zero. */
export function formatClock(ms: number): string {
  const total = Math.ceil(Math.max(0, ms) / 1000);
  const minutes = Math.floor(total / 60);
  const seconds = total % 60;
  return `${minutes}:${seconds.toString().padStart(2, '0')}`;
}

/** The displayed second that was just entered, if the countdown crossed a boundary. */
export function crossedSecond(previousMs: number, nextMs: number): number | null {
  const previous = Math.ceil(Math.max(0, previousMs) / 1000);
  const next = Math.ceil(Math.max(0, nextMs) / 1000);
  return next < previous ? next : null;
}

export function shouldHapticSecond(second: number): boolean {
  return second > 0 && second <= 10;
}

export const HOLD_MS = 700;

export function holdCompleted(elapsedMs: number, holdMs = HOLD_MS): boolean {
  return elapsedMs >= holdMs;
}

/** App switcher and background both count. A notification shade re-locks a secret, on purpose. */
export function shouldHideSecret(appState: string): boolean {
  return appState !== 'active';
}
