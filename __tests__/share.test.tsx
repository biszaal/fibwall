import { render, screen } from '@testing-library/react-native';
import { File } from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import { Share, StyleSheet } from 'react-native';
import { captureRef } from 'react-native-view-shot';

import { CARD_HEIGHT, CARD_WIDTH, GameCard, RoundCard } from '../src/share/cards';
import { captureAndShare, shareResult } from '../src/share/capture';

jest.mock('expo-file-system', () => ({
  File: jest.fn().mockImplementation((uri: string) => ({
    uri,
    exists: true,
    delete: jest.fn(),
  })),
}));

describe('share cards', () => {
  test('a round card is 1080 by 1920 and shows the call, the claim, and the name', async () => {
    await render(
      <RoundCard
        roundLabel="Round 2"
        storeUrl="https://example.com/fibwall"
        stories={[
          {
            name: 'Ava',
            headline: 'Ava got away with it',
            role: 'fib',
            typedClaim: 'a pebble',
          },
          {
            name: 'Noor',
            headline: 'Noor told the truth',
            role: 'truth',
            typedClaim: null,
          },
        ]}
      />,
    );
    const card = screen.getByTestId('round-card');
    const style = StyleSheet.flatten(card.props.style);
    expect(style).toMatchObject({ width: CARD_WIDTH, height: CARD_HEIGHT });
    expect(CARD_WIDTH).toBe(1080);
    expect(CARD_HEIGHT).toBe(1920);
    expect(screen.getByText('Fibwall')).toBeTruthy();
    expect(screen.getByText('Ava got away with it')).toBeTruthy();
    expect(screen.getByText('Noor told the truth')).toBeTruthy();
    expect(screen.getByText('FIB')).toBeTruthy();
    expect(screen.getByText('TRUTH')).toBeTruthy();
    expect(screen.getByText('“a pebble”')).toBeTruthy();
    expect(screen.getByText('https://example.com/fibwall')).toBeTruthy();
  });

  test('a game card lists the final scores', async () => {
    await render(
      <GameCard
        modeLabel="Duel"
        rows={[
          { place: 1, name: 'Ava', score: 4 },
          { place: 1, name: 'Noor', score: 4 },
        ]}
      />,
    );
    const card = screen.getByTestId('game-card');
    const style = StyleSheet.flatten(card.props.style);
    expect(style).toMatchObject({ width: 1080, height: 1920 });
    expect(screen.getByText('Final scores')).toBeTruthy();
    expect(screen.getByText('1. Ava  4')).toBeTruthy();
    expect(screen.getByText('1. Noor  4')).toBeTruthy();
    expect(screen.getByText('Level at the top.')).toBeTruthy();
    expect(screen.queryByText('https://example.com/fibwall')).toBeNull();
  });
});

describe('capture', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  test('shares a 9:16 png and deletes it', async () => {
    const result = await captureAndShare({ current: null }, 'Share Fibwall');
    expect(result).toBe('shared');
    expect(captureRef).toHaveBeenCalledWith(
      { current: null },
      expect.objectContaining({ format: 'png', width: 1080, height: 1920 }),
    );
    const file = (File as unknown as jest.Mock).mock.results.at(-1)?.value as { delete: jest.Mock };
    expect(file.delete).toHaveBeenCalled();
  });

  test('still deletes the png when the sheet is cancelled or unavailable', async () => {
    (Sharing.shareAsync as jest.Mock).mockRejectedValueOnce(new Error('dismissed'));
    await expect(captureAndShare({ current: null }, 'Share Fibwall')).resolves.toBe('cancelled');
    (Sharing.isAvailableAsync as jest.Mock).mockResolvedValueOnce(false);
    await expect(captureAndShare({ current: null }, 'Share Fibwall')).resolves.toBe('unavailable');
    const files = (File as unknown as jest.Mock).mock.results.map(
      (entry) => entry.value as { delete: jest.Mock },
    );
    expect(files.length).toBeGreaterThanOrEqual(2);
    for (const file of files) expect(file.delete).toHaveBeenCalled();
  });

  test('falls back to plain text when the image sheet is unavailable', async () => {
    (Sharing.isAvailableAsync as jest.Mock).mockResolvedValueOnce(false);
    const shareText = jest.spyOn(Share, 'share').mockResolvedValue({ action: Share.sharedAction, activityType: undefined });
    await expect(shareResult({ current: null }, 'Share Fibwall', 'Fibwall\nAva got caught')).resolves.toBe('text');
    expect(shareText).toHaveBeenCalledWith({ message: 'Fibwall\nAva got caught' });
    shareText.mockRestore();
  });

  test('does not fall back to text when the image sheet is cancelled', async () => {
    (Sharing.shareAsync as jest.Mock).mockRejectedValueOnce(new Error('dismissed'));
    const shareText = jest.spyOn(Share, 'share').mockResolvedValue({ action: Share.sharedAction, activityType: undefined });
    await expect(shareResult({ current: null }, 'Share Fibwall', 'Fibwall')).resolves.toBe('cancelled');
    expect(shareText).not.toHaveBeenCalled();
    shareText.mockRestore();
  });
});
