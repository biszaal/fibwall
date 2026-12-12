import { render, screen } from '@testing-library/react-native';
import { StyleSheet, Text } from 'react-native';

import { Frame } from '../src/ui/frame';

jest.mock('react-native-safe-area-context', () => ({
  useSafeAreaInsets: () => ({ top: 62, right: 0, bottom: 34, left: 0 }),
}));

/** The style of the nearest ancestor of the child that sets padding: the Frame's outer view. */
function outerPadding() {
  let node = screen.getByText('child').parent;
  while (node) {
    const style = StyleSheet.flatten(node.props.style);
    if (style && style.paddingTop !== undefined) return style;
    node = node.parent;
  }
  throw new Error('No padded ancestor found');
}

describe('Frame', () => {
  test('pads both sides of a portrait phone evenly', async () => {
    await render(
      <Frame>
        <Text>child</Text>
      </Frame>,
    );
    const style = outerPadding();
    expect(style.paddingLeft).toBe(16);
    expect(style.paddingRight).toBe(16);
  });

  test('outside Filming mode, it keeps to the safe area and does not reserve TikTok space', async () => {
    await render(
      <Frame>
        <Text>child</Text>
      </Frame>,
    );
    const style = outerPadding();
    expect(style.paddingTop).toBe(62 + 12);
    expect(style.paddingBottom).toBe(34 + 12);
  });
});
