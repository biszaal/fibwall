import { render, screen } from '@testing-library/react-native';
import { Dimensions, StyleSheet, View } from 'react-native';

import type { GameState } from '../src/game/types';
import { Frame } from '../src/ui/frame';
import { sizeClassForWidth, typeScaleFor } from '../src/ui/layout';
import { RevealPhase } from '../src/ui/phases';

/** Status bar and a three-button navigation bar on an Android tablet. */
const mockInsets = { top: 24, right: 0, bottom: 48, left: 0 };

jest.mock('react-native-safe-area-context', () => ({
  useSafeAreaInsets: () => mockInsets,
}));

/** Checked against the real game state, so the test fails to compile if the shape changes. */
const mockState = {
  config: {
    mode: 'duel',
    players: [
      { id: 'ava', name: 'Ava' },
      { id: 'noor', name: 'Noor' },
    ],
    rounds: 5,
    clockSeconds: 'off',
    fibChance: 50,
    fetchCards: false,
    cardsPerPlayer: 3,
  },
  phase: 'reveal',
  roundIndex: 0,
  scores: {},
  interrogationDeck: { draw: [], discard: [] },
  fetchDeck: { draw: [], discard: [] },
  summary: null,
  round: {
    hiderIds: ['ava', 'noor'],
    askerIds: ['ava', 'noor'],
    roles: { ava: 'fib', noor: 'truth' },
    realObjectId: {},
    coverIds: {},
    coverChoice: {},
    chosenCoverId: {},
    typedClaim: {},
    fetchCardId: {},
    verdicts: {},
    bonuses: {},
    cardsDrawn: {},
    currentCardId: null,
    secretQueue: [],
  },
} satisfies GameState;

jest.mock('../src/session/Session', () => ({
  useSession: () => ({ state: mockState }),
}));

const WINDOW = { width: 1097, height: 617, scale: 1, fontScale: 1 };

/** Frame adds 12 points inside the safe area. The round header is 44, then a 16 point gap. */
function revealBudget(windowHeight: number): number {
  return windowHeight - mockInsets.top - mockInsets.bottom - 12 - 12 - 44 - 16;
}

function flatStyle(label: string) {
  return StyleSheet.flatten(screen.getByText(label).props.style);
}

/** Line height when set, otherwise 1.4 times the font size for Android font padding. */
function textHeight(style: { lineHeight?: unknown; fontSize?: unknown }): number {
  if (typeof style.lineHeight === 'number') return style.lineHeight;
  if (typeof style.fontSize === 'number') return Math.ceil(style.fontSize * 1.4);
  throw new Error('Text has no size');
}

function cardStyle() {
  let node = screen.getByText('Wall down!').parent;
  while (node) {
    const style = StyleSheet.flatten(node.props.style);
    if (style && typeof style.padding === 'number' && typeof style.gap === 'number') return style;
    node = node.parent;
  }
  throw new Error('Reveal card not found');
}

describe('reveal card on a 7-inch tablet in landscape', () => {
  const previous = {
    window: Dimensions.get('window'),
    screen: Dimensions.get('screen'),
  };

  beforeEach(() => {
    Dimensions.set({ window: WINDOW, screen: WINDOW });
  });

  afterAll(() => {
    Dimensions.set(previous);
  });

  test('1097 by 617 uses a smaller scale and the duel card fits', async () => {
    const size = sizeClassForWidth(WINDOW.width);
    const fitted = typeScaleFor(size, WINDOW.height);
    const widthOnly = typeScaleFor(size);
    expect(widthOnly).toBe(1.35);
    expect(fitted).toBe(1);
    expect(fitted).toBeLessThan(widthOnly);

    await render(
      <Frame>
        <View style={{ minHeight: 44, marginBottom: 16 }} />
        <View style={{ flex: 1 }}>
          <RevealPhase />
        </View>
      </Frame>,
    );

    const labels = ['Ava', 'Noor', 'FIB', 'TRUTH', 'Wall down!', 'Tap to go on'] as const;
    const card = cardStyle();
    const padding = card.padding as number;
    const gap = card.gap as number;
    expect(padding).toBe(28);
    expect(gap).toBe(12);
    expect(flatStyle('Ava').fontSize).toBe(Math.round(22 * fitted));
    expect(flatStyle('FIB').fontSize).toBe(Math.round(84 * fitted));
    expect(flatStyle('FIB').lineHeight).toBe(Math.round(92 * fitted));
    expect(flatStyle('Wall down!').fontSize).toBe(Math.round(36 * fitted));
    expect(flatStyle('Tap to go on').fontSize).toBe(Math.round(18 * fitted));

    // Two hider blocks, then the wall line and the tap line: three gaps.
    const content =
      padding * 2 +
      gap * 3 +
      labels.reduce((sum, label) => sum + textHeight(flatStyle(label)), 0);
    const budget = revealBudget(WINDOW.height);
    expect(content).toBeLessThanOrEqual(budget);

    const widthOnlyContent =
      28 * 2 +
      12 * 3 +
      2 * (Math.ceil(Math.round(22 * widthOnly) * 1.4) + Math.round(92 * widthOnly)) +
      Math.ceil(Math.round(36 * widthOnly) * 1.4) +
      Math.ceil(Math.round(18 * widthOnly) * 1.4);
    expect(widthOnlyContent).toBeGreaterThan(budget);
  });
});
