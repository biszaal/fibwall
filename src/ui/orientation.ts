import * as ScreenOrientation from 'expo-screen-orientation';
import { useEffect } from 'react';
import { Dimensions, Platform, useWindowDimensions } from 'react-native';

import { deviceIsTablet, orientationLockName } from './layout';

export async function applyDeviceOrientation(): Promise<void> {
  const screen = Dimensions.get('screen');
  const tablet = deviceIsTablet({
    shortSide: Math.min(screen.width, screen.height),
    isPad: Platform.OS === 'ios' && Platform.isPad === true,
  });
  const lock = orientationLockName(tablet);
  try {
    await ScreenOrientation.lockAsync(
      lock === 'ALL' ? ScreenOrientation.OrientationLock.ALL : ScreenOrientation.OrientationLock.PORTRAIT_UP,
    );
  } catch {
    if (lock === 'ALL') {
      await ScreenOrientation.unlockAsync().catch(() => undefined);
    }
  }
}

/** Re-apply when the window changes so a phone cannot stay in landscape, and Split View does not lock an iPad. */
export function OrientationGate() {
  const { width, height } = useWindowDimensions();
  useEffect(() => {
    applyDeviceOrientation().catch(() => undefined);
  }, [width, height]);
  return null;
}
