import { render, screen } from '@testing-library/react-native';
import { Dimensions, StyleSheet, View } from 'react-native';

import { Frame } from '../src/ui/frame';
import {
  PLAY_HEADER,
  revealCardBudget,
  revealHoldText,
  sizeClassForWidth,
  typeScaleFor,
} from '../src/ui/layout';
import { RevealPhase } from '../src/ui/phases';

/** Status bar and a three-button navigation bar on an Android tablet. */
const mockInsets = { top: 24, right: 0, bottom: 48, left: 0 };

jest.mock('react-native-safe-area-context', () => ({
  useSafeAreaInsets: () => mockInsets,
}));

jest.mock('../src/session/Session', () => ({
  useSession: () => ({
    state: {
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
    },
  }),
}));

const WINDOW = { width: 1097, height: 617, scale: 1, fontScale: 1 };

function flatStyle(label: string) {
  return StyleSheet.flatten(screen.getByText(label).props.style);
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

/** Stacked height of a duel reveal card. Name and role share a block, so there are three gaps. */
function cardHeight(scale: number, space: { padding: number; gap: number }): number {
  const line = (part: 'name' | 'role' | 'wall' | 'tap') => revealHoldText(scale, part).lineHeight;
  return space.padding * 2 + space.gap * 3 + 2 * (line('name') + line('role')) + line('wall') + line('tap');
}

describe('reveal card on a short landscape tablet', () => {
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

  test('1097 by 617 scales type down and the duel card fits', async () => {
    const size = sizeClassForWidth(WINDOW.width);
    const fitted = typeScaleFor(size, WINDOW.height);
    const widthOnly = typeScaleFor(size);
    expect(widthOnly).toBe(1.35);
    expect(fitted).toBe(1.2);
    expect(fitted).toBeLessThan(widthOnly);

    await render(
      <Frame>
        <View style={{ minHeight: PLAY_HEADER.minHeight, marginBottom: PLAY_HEADER.marginBottom }} />
        <View style={{ flex: 1 }}>
          <RevealPhase />
        </View>
      </Frame>,
    );

    const hostTypes: string[] = [];
    const walk = (node: { type?: unknown; children?: unknown[] } | null | undefined) => {
      if (!node || typeof node !== 'object') return;
      if (node.type !== undefined) hostTypes.push(String(node.type));
      const children = node.children;
      if (Array.isArray(children)) {
        for (const child of children) {
          if (child && typeof child === 'object') walk(child as { type?: unknown; children?: unknown[] });
        }
      }
    };
    walk(screen.toJSON() as { type?: unknown; children?: unknown[] });
    expect(hostTypes).toContain('RCTScrollView');
    for (const label of ['Ava', 'Noor', 'FIB', 'TRUTH', 'Wall down!', 'Tap to go on']) {
      expect(flatStyle(label).includeFontPadding).toBe(false);
    }
    expect(flatStyle('Ava').fontSize).toBe(revealHoldText(fitted, 'name').fontSize);
    expect(flatStyle('Ava').lineHeight).toBe(revealHoldText(fitted, 'name').lineHeight);
    expect(flatStyle('FIB').fontSize).toBe(revealHoldText(fitted, 'role').fontSize);
    expect(flatStyle('TRUTH').lineHeight).toBe(revealHoldText(fitted, 'role').lineHeight);
    expect(flatStyle('Wall down!').lineHeight).toBe(revealHoldText(fitted, 'wall').lineHeight);
    expect(flatStyle('Tap to go on').lineHeight).toBe(revealHoldText(fitted, 'tap').lineHeight);

    const space = cardStyle();
    const content = cardHeight(fitted, { padding: space.padding as number, gap: space.gap as number });
    const budget = revealCardBudget(WINDOW.height, mockInsets);
    expect(content).toBeLessThanOrEqual(budget);
    expect(budget - content).toBeGreaterThanOrEqual(16);

    const atWidthScale = cardHeight(widthOnly, { padding: 28, gap: 12 });
    expect(atWidthScale).toBeGreaterThan(budget);
  });
});
