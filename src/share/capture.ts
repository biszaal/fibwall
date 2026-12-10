import { File } from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import type { RefObject } from 'react';
import { Share } from 'react-native';
import { captureRef } from 'react-native-view-shot';

import { CARD_HEIGHT, CARD_WIDTH } from './cards';

export type ShareResult = 'shared' | 'unavailable' | 'cancelled';

function deleteQuietly(uri: string): void {
  try {
    const file = new File(uri);
    if (file.exists) file.delete();
  } catch {
    // The temp image may already be gone.
  }
}

export type ResultShare = 'image' | 'text' | 'cancelled';

/**
 * Share the 1080×1920 card. If the image sheet is unavailable, fall back to plain text.
 * Cancel does not fall through to text. The temp PNG is always deleted.
 */
export async function shareResult(
  ref: RefObject<unknown>,
  dialogTitle: string,
  message: string,
): Promise<ResultShare> {
  try {
    const image = await captureAndShare(ref, dialogTitle);
    if (image === 'shared') return 'image';
    if (image === 'cancelled') return 'cancelled';
  } catch {
    // The capture failed. Offer the text instead.
  }
  try {
    const text = await Share.share({ message });
    if (text.action === Share.dismissedAction) return 'cancelled';
    return 'text';
  } catch {
    return 'cancelled';
  }
}

/** Capture a 9:16 card and open the system share sheet. The temp PNG is always deleted. */
export async function captureAndShare(
  ref: RefObject<unknown>,
  dialogTitle: string,
): Promise<ShareResult> {
  const uri = await captureRef(ref as never, {
    format: 'png',
    quality: 1,
    width: CARD_WIDTH,
    height: CARD_HEIGHT,
  });
  try {
    const available = await Sharing.isAvailableAsync();
    if (!available) return 'unavailable';
    await Sharing.shareAsync(uri, {
      mimeType: 'image/png',
      UTI: 'public.png',
      dialogTitle,
    });
    return 'shared';
  } catch {
    return 'cancelled';
  } finally {
    deleteQuietly(uri);
  }
}
