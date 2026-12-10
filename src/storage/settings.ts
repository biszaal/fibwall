import AsyncStorage from '@react-native-async-storage/async-storage';

import type { ClockSetting, FibChance, GameMode, RoundLength } from '../game/types';

const KEY = 'fibwall.settings.v1';

export interface StoredSettings {
  haptics: boolean;
  filmingMode: boolean;
  mode: GameMode;
  rounds: RoundLength;
  clockSeconds: ClockSetting;
  fibChance: FibChance;
  fetchCards: boolean;
}

export const defaultSettings: StoredSettings = {
  haptics: true,
  filmingMode: false,
  mode: 'duel',
  rounds: 5,
  clockSeconds: 90,
  fibChance: 50,
  fetchCards: true,
};

function isClock(value: unknown): value is ClockSetting {
  return value === 30 || value === 60 || value === 90 || value === 120 || value === 'off';
}

/** Keeps known fields only. Names and typed claims are not settings. */
export function mergeSettings(stored: unknown): StoredSettings {
  if (!stored || typeof stored !== 'object') {
    return { ...defaultSettings };
  }
  const record = stored as Record<string, unknown>;
  const rounds = record.rounds;
  const fibChance = record.fibChance;
  return {
    haptics: typeof record.haptics === 'boolean' ? record.haptics : defaultSettings.haptics,
    filmingMode: typeof record.filmingMode === 'boolean' ? record.filmingMode : defaultSettings.filmingMode,
    mode: record.mode === 'hotSeat' ? 'hotSeat' : 'duel',
    rounds: rounds === 3 || rounds === 5 || rounds === 7 || rounds === 'endless' ? rounds : defaultSettings.rounds,
    clockSeconds: isClock(record.clockSeconds) ? record.clockSeconds : defaultSettings.clockSeconds,
    fibChance: fibChance === 25 || fibChance === 50 || fibChance === 75 ? fibChance : defaultSettings.fibChance,
    fetchCards: typeof record.fetchCards === 'boolean' ? record.fetchCards : defaultSettings.fetchCards,
  };
}

export async function loadSettings(): Promise<StoredSettings> {
  const raw = await AsyncStorage.getItem(KEY);
  if (!raw) return { ...defaultSettings };
  try {
    return mergeSettings(JSON.parse(raw));
  } catch {
    return { ...defaultSettings };
  }
}

export async function saveSettings(settings: StoredSettings): Promise<void> {
  await AsyncStorage.setItem(KEY, JSON.stringify(mergeSettings(settings)));
}
