import { Dimensions, Platform, useWindowDimensions } from 'react-native';

/** Width breakpoints, in points. Compact is a phone or a narrow Split View. */
export const BREAKPOINTS = { regular: 768, expanded: 1024 } as const;

/** Every control is at least this tall and wide. */
export const MIN_TOUCH = 44;

/**
 * TikTok covers the top 8% (account), the right 15% (actions) and the bottom 20% (caption).
 * The left edge is not an overlay. Callers add the device safe area there.
 */
export const TIKTOK_OVERLAY = { top: 0.08, right: 0.15, bottom: 0.2 } as const;

export type SizeClass = 'compact' | 'regular' | 'expanded';

export function sizeClassForWidth(width: number): SizeClass {
  if (width >= BREAKPOINTS.expanded) return 'expanded';
  if (width >= BREAKPOINTS.regular) return 'regular';
  return 'compact';
}

export function contentMaxWidth(size: SizeClass): number {
  if (size === 'expanded') return 960;
  if (size === 'regular') return 720;
  return 520;
}

/**
 * Below this window height, in points, type stays phone size even on a wide window.
 * A 7-inch Android tablet held landscape is about 1097 x 617: wide enough for the largest
 * type, but then the reveal card overflows. A 10-inch tablet (720 tall) and every iPad clear it.
 */
export const SHORT_WINDOW_HEIGHT = 700;

export function typeScaleFor(size: SizeClass, height: number = Infinity): number {
  if (height < SHORT_WINDOW_HEIGHT) return 1;
  if (size === 'expanded') return 1.35;
  if (size === 'regular') return 1.2;
  return 1;
}

/** Filming mode enlarges the key line so a second phone can read it. */
export function filmingTypeScale(scale: number): number {
  return Math.max(scale, 1.45);
}

export function touchTargetFor(size: SizeClass): number {
  if (size === 'expanded') return 64;
  if (size === 'regular') return 52;
  return MIN_TOUCH;
}

/** Secret screens stay one column. Shared screens use two when there is room. */
export function columnCountFor(size: SizeClass, secret: boolean): 1 | 2 {
  if (secret || size === 'compact') return 1;
  return 2;
}

/**
 * A tablet is an iPad, or any device whose shorter screen side is at least 600pt.
 * Window size is not used: Split View must not turn an iPad into a phone.
 */
export function deviceIsTablet(input: { shortSide: number; isPad: boolean }): boolean {
  return input.isPad || input.shortSide >= 600;
}

/** Phones lock portrait. Tablets may rotate, including upside down, so the iPad can face either player. */
export function orientationLockName(tablet: boolean): 'ALL' | 'PORTRAIT_UP' {
  return tablet ? 'ALL' : 'PORTRAIT_UP';
}

export function letterbox9x16(width: number, height: number): { width: number; height: number } {
  if (!(width > 0) || !(height > 0)) return { width: 0, height: 0 };
  const ratio = 9 / 16;
  if (width / height > ratio) {
    return { width: Math.round(height * ratio), height: Math.round(height) };
  }
  return { width: Math.round(width), height: Math.round(width / ratio) };
}

export function tiktokInsets(width: number, height: number): { top: number; right: number; bottom: number } {
  return {
    top: Math.round(height * TIKTOK_OVERLAY.top),
    right: Math.round(width * TIKTOK_OVERLAY.right),
    bottom: Math.round(height * TIKTOK_OVERLAY.bottom),
  };
}

/**
 * A 9:16 frame that already sits inside the TikTok overlay zones of the full window.
 * `top` and `left` are the frame's origin in the window.
 */
export function filmingFrame(
  width: number,
  height: number,
): { width: number; height: number; top: number; left: number } {
  const overlay = tiktokInsets(width, height);
  const safeWidth = Math.max(0, width - overlay.right);
  const safeHeight = Math.max(0, height - overlay.top - overlay.bottom);
  const box = letterbox9x16(safeWidth, safeHeight);
  return {
    width: box.width,
    height: box.height,
    top: overlay.top + Math.max(0, (safeHeight - box.height) / 2),
    left: Math.max(0, (safeWidth - box.width) / 2),
  };
}

export function useLayout() {
  const window = useWindowDimensions();
  const screen = Dimensions.get('screen');
  const isPad = Platform.OS === 'ios' && Platform.isPad === true;
  const sizeClass = sizeClassForWidth(window.width);
  const tablet = deviceIsTablet({
    shortSide: Math.min(screen.width, screen.height),
    isPad,
  });
  return {
    width: window.width,
    height: window.height,
    sizeClass,
    tablet,
    maxWidth: contentMaxWidth(sizeClass),
    typeScale: typeScaleFor(sizeClass, window.height),
    minTouch: touchTargetFor(sizeClass),
    columns: columnCountFor(sizeClass, false),
  };
}
