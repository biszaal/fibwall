import {
  BREAKPOINTS,
  MIN_TOUCH,
  TIKTOK_OVERLAY,
  columnCountFor,
  contentMaxWidth,
  deviceIsTablet,
  filmingFrame,
  filmingTypeScale,
  letterbox9x16,
  orientationLockName,
  sizeClassForWidth,
  tiktokInsets,
  touchTargetFor,
  typeScaleFor,
} from '../src/ui/layout';
import { CHALLENGE_HOOK } from '../src/ui/copy';
import { gameShareText, roundShareText } from '../src/share/text';

describe('tablet layout', () => {
  test('width maps to compact, regular and expanded', () => {
    expect(sizeClassForWidth(BREAKPOINTS.regular - 1)).toBe('compact');
    expect(sizeClassForWidth(390)).toBe('compact');
    expect(sizeClassForWidth(BREAKPOINTS.regular)).toBe('regular');
    expect(sizeClassForWidth(BREAKPOINTS.expanded - 1)).toBe('regular');
    expect(sizeClassForWidth(BREAKPOINTS.expanded)).toBe('expanded');
    expect(sizeClassForWidth(1366)).toBe('expanded');
  });

  test('the column stays centred with a maximum width and grows on a tablet', () => {
    expect(contentMaxWidth('compact')).toBe(520);
    expect(contentMaxWidth('regular')).toBeGreaterThan(520);
    expect(contentMaxWidth('expanded')).toBeGreaterThan(contentMaxWidth('regular'));
  });

  test('two columns appear only when there is room and the screen is not secret', () => {
    expect(columnCountFor('compact', false)).toBe(1);
    expect(columnCountFor('regular', false)).toBe(2);
    expect(columnCountFor('expanded', false)).toBe(2);
    expect(columnCountFor('expanded', true)).toBe(1);
  });

  test('type grows on a tablet and every target is at least 44 points', () => {
    expect(typeScaleFor('compact')).toBe(1);
    expect(typeScaleFor('regular')).toBeGreaterThan(1);
    expect(typeScaleFor('expanded')).toBeGreaterThan(typeScaleFor('regular'));
    expect(filmingTypeScale(1)).toBeGreaterThan(1);
    expect(touchTargetFor('compact')).toBe(MIN_TOUCH);
    expect(touchTargetFor('regular')).toBeGreaterThanOrEqual(MIN_TOUCH);
    expect(touchTargetFor('expanded')).toBeGreaterThan(touchTargetFor('regular'));
    for (const size of ['compact', 'regular', 'expanded'] as const) {
      expect(touchTargetFor(size)).toBeGreaterThanOrEqual(44);
    }
  });

  test('a wide but short window keeps phone-size type, so the reveal fits', () => {
    // A 7-inch Android tablet held landscape is about 1097 x 617 dp.
    expect(typeScaleFor('expanded', 617)).toBe(1);
    expect(typeScaleFor('regular', 650)).toBe(1);
    // A 10-inch Android tablet in landscape (1280 x 720) and an iPad keep the larger type.
    expect(typeScaleFor('expanded', 720)).toBe(typeScaleFor('expanded'));
    expect(typeScaleFor('expanded', 834)).toBe(typeScaleFor('expanded'));
    expect(typeScaleFor('regular', 1024)).toBe(typeScaleFor('regular'));
    expect(typeScaleFor('compact', 600)).toBe(1);
  });

  test('an iPad stays a tablet in a narrow Split View, and a phone does not', () => {
    expect(deviceIsTablet({ shortSide: 390, isPad: true })).toBe(true);
    expect(deviceIsTablet({ shortSide: 744, isPad: false })).toBe(true);
    expect(deviceIsTablet({ shortSide: 390, isPad: false })).toBe(false);
    expect(orientationLockName(true)).toBe('ALL');
    expect(orientationLockName(false)).toBe('PORTRAIT_UP');
  });

  test('filming letterboxes to 9:16 inside the TikTok overlay zones', () => {
    const phone = letterbox9x16(390, 844);
    expect(phone.width / phone.height).toBeCloseTo(9 / 16, 2);
    const wide = letterbox9x16(1366, 1024);
    expect(wide.width / wide.height).toBeCloseTo(9 / 16, 2);
    expect(wide.width).toBeLessThan(1366);

    const insets = tiktokInsets(1000, 2000);
    expect(insets.top).toBe(Math.round(2000 * TIKTOK_OVERLAY.top));
    expect(insets.right).toBe(Math.round(1000 * TIKTOK_OVERLAY.right));
    expect(insets.bottom).toBe(Math.round(2000 * TIKTOK_OVERLAY.bottom));
    expect(TIKTOK_OVERLAY).toEqual({ top: 0.08, right: 0.15, bottom: 0.2 });

    const frame = filmingFrame(1366, 1024);
    expect(frame.top).toBeGreaterThanOrEqual(Math.round(1024 * 0.08) - 1);
    expect(frame.left + frame.width).toBeLessThanOrEqual(1366 * (1 - 0.15) + 1);
    expect(frame.top + frame.height).toBeLessThanOrEqual(1024 * (1 - 0.2) + 1);
    expect(frame.width / frame.height).toBeCloseTo(9 / 16, 2);
  });
});

describe('challenge copy and text share', () => {
  test('the home hook is one plain line', () => {
    expect(CHALLENGE_HOOK).toBe('Can you catch the lie before the wall comes down?');
    expect(CHALLENGE_HOOK).not.toMatch(/\n/);
  });

  test('the text fallback names the result and nothing else', () => {
    expect(
      roundShareText('Round 1', [
        { name: 'Ava', headline: 'Ava got away with it', role: 'fib', typedClaim: 'a pebble' },
      ]),
    ).toBe('Fibwall\nRound 1\nAva got away with it\nFIB\na pebble');
    expect(gameShareText('Duel', [{ place: 1, name: 'Ava', score: 4 }])).toBe('Fibwall\nFinal scores\nDuel\n1. Ava 4');
  });
});
