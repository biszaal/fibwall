/**
 * PostHog stays off in this version. Do not install posthog-react-native yet.
 * If it is switched on later, session replay and autocapture stay off.
 * Names and typed claims are not event properties.
 */
export const ANALYTICS_ENABLED = false;
export const SESSION_REPLAY_ENABLED = false;
export const AUTOCAPTURE_ENABLED = false;

export const ALLOWED_EVENTS = {
  app_opened: [],
  game_started: ['mode', 'player_count', 'fib_chance', 'fetch_cards'],
  round_finished: ['mode', 'fooled_count', 'correct_count'],
  game_finished: ['mode', 'rounds'],
  share_opened: ['card'],
  result_shared: ['card', 'method'],
  filming_mode_toggled: ['enabled'],
  settings_changed: ['setting'],
} as const;

export type AnalyticsEvent = keyof typeof ALLOWED_EVENTS;
export type AnalyticsValue = string | number | boolean;

export function track(event: AnalyticsEvent, props?: Record<string, AnalyticsValue>): void {
  const allowed = new Set<string>(ALLOWED_EVENTS[event]);
  for (const [key, value] of Object.entries(props ?? {})) {
    if (!allowed.has(key)) {
      throw new Error(`Analytics prop not allowed: ${key}`);
    }
    if (typeof value !== 'string' && typeof value !== 'number' && typeof value !== 'boolean') {
      throw new Error(`Analytics prop has a bad type: ${key}`);
    }
  }
  if (!ANALYTICS_ENABLED) {
    return;
  }
}
