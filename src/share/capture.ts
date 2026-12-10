import { File } from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import type { RefObject } from 'react';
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
