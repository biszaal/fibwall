import AsyncStorage from '@react-native-async-storage/async-storage';
import { execFileSync } from 'node:child_process';

import { ANALYTICS_ENABLED, AUTOCAPTURE_ENABLED, SESSION_REPLAY_ENABLED, track } from '../src/analytics';
import { loadCatalog } from '../src/content/load';
import { suggestCovers } from '../src/game/covers';
import { mulberry32 } from '../src/game/rng';
import { defaultSettings, loadSettings, mergeSettings, saveSettings } from '../src/storage/settings';

describe('content pack', () => {
  test('the validation script passes', () => {
    const output = execFileSync(process.execPath, ['scripts/validate-content.mjs'], { encoding: 'utf8' });
    expect(output).toContain('Content checks passed');
  });

  test('the dependency script passes', () => {
    const output = execFileSync(process.execPath, ['scripts/check-forbidden-deps.mjs'], { encoding: 'utf8' });
    expect(output).toContain('Dependency and config checks passed');
  });

  test('every object can offer three covers from its own family', () => {
    const catalog = loadCatalog();
    const rng = mulberry32(7);
    expect(catalog.objects.length).toBeGreaterThanOrEqual(300);
    for (const item of catalog.objects) {
      const covers = suggestCovers(catalog.objects, item.id, rng, 3);
      expect(covers).toHaveLength(3);
      for (const cover of covers) {
        expect(cover.familyId).toBe(item.familyId);
        expect(cover.id).not.toBe(item.id);
      }
    }
  });
});

describe('analytics stub', () => {
  test('calls are no-ops and reject names or unknown props', () => {
    expect(ANALYTICS_ENABLED).toBe(false);
    expect(SESSION_REPLAY_ENABLED).toBe(false);
    expect(AUTOCAPTURE_ENABLED).toBe(false);
    expect(() => track('result_shared', { card: 'round', method: 'text' })).not.toThrow();
    expect(() => track('filming_mode_toggled', { enabled: true })).not.toThrow();
    expect(() => track('result_shared', { name: 'Ava' } as never)).toThrow(/not allowed/);
    expect(() =>
      track('game_started', { mode: 'duel', player_count: 2, fib_chance: 50, fetch_cards: true }),
    ).not.toThrow();
    expect(() => track('app_opened')).not.toThrow();
    expect(() => track('game_started', { name: 'Ava' } as never)).toThrow(/not allowed/);
    expect(() => track('share_opened', { card: 'round', claim: 'pebble' } as never)).toThrow(/not allowed/);
  });
});

describe('settings', () => {
  beforeEach(async () => {
    await AsyncStorage.clear();
  });

  test('drops anything that is not a setting', () => {
    const merged = mergeSettings({ name: 'Ava', typedClaim: 'pebble', haptics: false, fibChance: 25 });
    expect(merged).toEqual({ ...defaultSettings, haptics: false, fibChance: 25 });
    expect(JSON.stringify(merged)).not.toContain('Ava');
    expect(Object.keys(merged).sort()).toEqual(
      ['clockSeconds', 'fetchCards', 'fibChance', 'filmingMode', 'haptics', 'mode', 'rounds'].sort(),
    );
    expect(merged.filmingMode).toBe(false);
  });

  test('round-trips on the device store', async () => {
    await saveSettings({ ...defaultSettings, clockSeconds: 30, fetchCards: false, rounds: 'endless' });
    await expect(loadSettings()).resolves.toMatchObject({
      clockSeconds: 30,
      fetchCards: false,
      rounds: 'endless',
    });
  });
});
