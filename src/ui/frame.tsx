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
 * Only Filming mode keeps clear of the TikTok overlay zones; normal play uses the whole screen.
 */
export function Frame({ children, filming = false }: { children: ReactNode; filming?: boolean }) {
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

  return (
    <ScaleContext.Provider value={scale}>
      <View
        style={{
          flex: 1,
          backgroundColor: theme.paper,
          paddingTop: insets.top + 12,
          paddingBottom: insets.bottom + 12,
          paddingRight: Math.max(insets.right, 16),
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
