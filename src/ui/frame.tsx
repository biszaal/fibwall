import { createContext, useContext, type ReactNode } from 'react';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { View } from 'react-native';

import { filmingFrame, filmingTypeScale, useLayout } from './layout';
import { theme } from './theme';

const ScaleContext = createContext(1);

export function useScale(): number {
  return useContext(ScaleContext);
}

/**
 * Centres a column, grows it on a tablet, and can letterbox to a 9:16 filming frame.
 * `moment` keeps the key line out of the TikTok overlay zones.
 */
export function Frame({
  children,
  filming = false,
  moment = false,
}: {
  children: ReactNode;
  filming?: boolean;
  moment?: boolean;
}) {
  const layout = useLayout();
  const insets = useSafeAreaInsets();
  const scale = filming ? filmingTypeScale(layout.typeScale) : layout.typeScale;

  if (filming) {
    const frame = filmingFrame(layout.width, layout.height);
    return (
      <ScaleContext.Provider value={scale}>
        <View style={{ flex: 1, backgroundColor: '#141210' }}>
          <View
            style={{
              position: 'absolute',
              top: frame.top,
              left: frame.left,
              width: frame.width,
              height: frame.height,
              backgroundColor: theme.paper,
              paddingHorizontal: 22,
              paddingVertical: 16,
            }}
          >
            {children}
          </View>
        </View>
      </ScaleContext.Provider>
    );
  }

  const overlayTop = moment ? Math.round(layout.height * 0.08) : 0;
  const overlayBottom = moment ? Math.round(layout.height * 0.2) : 0;
  const overlayRight = moment ? Math.round(layout.width * 0.15) : 0;

  return (
    <ScaleContext.Provider value={scale}>
      <View
        style={{
          flex: 1,
          backgroundColor: theme.paper,
          paddingTop: Math.max(insets.top, overlayTop) + (moment ? 0 : 12),
          paddingBottom: Math.max(insets.bottom, overlayBottom) + (moment ? 0 : 12),
          paddingRight: Math.max(insets.right, overlayRight),
          paddingLeft: Math.max(insets.left, 16),
        }}
      >
        <View style={{ width: '100%', maxWidth: layout.maxWidth, alignSelf: 'center', flex: 1 }}>
          {children}
        </View>
      </View>
    </ScaleContext.Provider>
  );
}
