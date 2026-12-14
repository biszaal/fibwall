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
  revealHoldSpace,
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
    expect(typeScaleFor('regular')).toBe(1.2);
    expect(typeScaleFor('expanded')).toBe(1.35);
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

  test('phones, iPads and 10-inch tablets keep the width-only scale', () => {
    const sizes: ReadonlyArray<readonly [string, number, number, number]> = [
      ['iPhone SE portrait', 375, 667, 1],
      ['iPhone SE landscape', 667, 375, 1],
      ['iPhone portrait', 390, 844, 1],
      ['iPhone landscape', 844, 390, 1.2],
      ['large phone portrait', 430, 932, 1],
      ['large phone landscape', 932, 430, 1.2],
      ['Android phone portrait', 360, 800, 1],
      ['Android phone landscape', 800, 360, 1.2],
      ['iPad mini portrait', 744, 1133, 1],
      ['iPad mini landscape', 1133, 744, 1.35],
      ['iPad 10.2 portrait', 810, 1080, 1.2],
      ['iPad 10.2 landscape', 1080, 810, 1.35],
      ['iPad Pro 11 portrait', 834, 1194, 1.2],
      ['iPad Pro 11 landscape', 1194, 834, 1.35],
      ['iPad Pro 12.9 portrait', 1024, 1366, 1.35],
      ['iPad Pro 12.9 landscape', 1366, 1024, 1.35],
      ['10-inch tablet portrait', 800, 1280, 1.2],
      ['10-inch tablet landscape', 1280, 800, 1.35],
      ['7-inch tablet portrait', 617, 1097, 1],
    ];
    for (const [name, width, height, scale] of sizes) {
      const size = sizeClassForWidth(width);
      expect({ name, scale: typeScaleFor(size, height) }).toEqual({ name, scale });
      expect({ name, scale: typeScaleFor(size, height) }).toEqual({ name, scale: typeScaleFor(size) });
    }
  });

  test('a short wide window uses a smaller scale than width alone', () => {
    const size = sizeClassForWidth(1097);
    expect(typeScaleFor(size)).toBe(1.35);
    expect(typeScaleFor(size, 617)).toBe(1.2);
    expect(typeScaleFor(size, 617)).toBeLessThan(typeScaleFor(size));
    expect(typeScaleFor('expanded', 743)).toBe(1.2);
    expect(typeScaleFor('expanded', 744)).toBe(1.35);
    expect(revealHoldSpace(1097, 617)).toEqual({ padding: 20, gap: 10 });
    expect(revealHoldSpace(390, 844)).toEqual({ padding: 28, gap: 12 });
    expect(revealHoldSpace(375, 667)).toEqual({ padding: 28, gap: 12 });
    expect(revealHoldSpace(844, 390)).toEqual({ padding: 28, gap: 12 });
    expect(revealHoldSpace(1194, 834)).toEqual({ padding: 28, gap: 12 });
    expect(revealHoldSpace(1280, 800)).toEqual({ padding: 28, gap: 12 });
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
