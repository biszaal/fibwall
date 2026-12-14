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

/** Width steps. Height may only choose a lower one. */
const TYPE_SCALE = { compact: 1, regular: 1.2, expanded: 1.35 } as const;

/**
 * Height from which type may use the expanded step.
 * 744 points is an iPad mini in landscape. A 10-inch tablet is taller than that
 * on its side (about 800). A 7-inch tablet on its side is about 617, so it stays below.
 */
export const TYPE_HEIGHT = { expanded: 744 } as const;

/**
 * Type scale from the width class, capped by window height when height is passed.
 * The height step is 1.2 below 744 points and 1.35 from there. It does not drop to 1:
 * a phone in landscape is shorter than a 7-inch tablet, and its width scale is already
 * 1 or 1.2, so the lower height step leaves phones, iPads, and 10-inch tablets unchanged.
 * Omit height to get the width scale on its own.
 */
export function typeScaleFor(size: SizeClass, height?: number): number {
  const byWidth = TYPE_SCALE[size];
  if (typeof height !== 'number' || !(height > 0)) return byWidth;
  const byHeight = height >= TYPE_HEIGHT.expanded ? TYPE_SCALE.expanded : TYPE_SCALE.regular;
  return Math.min(byWidth, byHeight);
}

/** Line sizes for the reveal card, before scale. Role already used a 92-point line. */
export const REVEAL_HOLD_TYPE = {
  name: { size: 22, line: 26 },
  role: { size: 84, line: 92 },
  wall: { size: 36, line: 42 },
  tap: { size: 18, line: 22 },
} as const;

export function revealHoldText(
  scale: number,
  part: keyof typeof REVEAL_HOLD_TYPE,
): { fontSize: number; lineHeight: number; includeFontPadding: false } {
  const base = REVEAL_HOLD_TYPE[part];
  return {
    fontSize: Math.round(base.size * scale),
    lineHeight: Math.round(base.line * scale),
    includeFontPadding: false,
  };
}

/**
 * Tighter card spacing only when height has pulled the scale below the width step.
 * A short phone keeps the original padding, because its width scale was already small.
 */
export function revealHoldSpace(width: number, height: number): { padding: number; gap: number } {
  const size = sizeClassForWidth(width);
  if (height > 0 && typeScaleFor(size, height) < typeScaleFor(size)) return { padding: 20, gap: 10 };
  return { padding: 28, gap: 12 };
}

/** Extra inset Frame adds inside the safe area during normal play. */
export const FRAME_PADDING = { vertical: 12, horizontal: 16 } as const;

/** Round header on the play screen. Filming mode hides it on the reveal and the final score. */
export const PLAY_HEADER = { minHeight: 44, marginBottom: 16 } as const;

/** Vertical room left for the reveal card after the safe area, the frame padding, and the round header. */
export function revealCardBudget(windowHeight: number, insets: { top: number; bottom: number }): number {
  return (
    windowHeight -
    insets.top -
    insets.bottom -
    FRAME_PADDING.vertical * 2 -
    PLAY_HEADER.minHeight -
    PLAY_HEADER.marginBottom
  );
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
