import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import * as SystemUI from 'expo-system-ui';
import { useEffect, type ReactNode } from 'react';
import { GestureHandlerRootView } from 'react-native-gesture-handler';

import { SessionProvider, useSession } from '../src/session/Session';
import { OrientationGate } from '../src/ui/orientation';
import { theme } from '../src/ui/theme';

SplashScreen.preventAutoHideAsync().catch(() => undefined);
void SystemUI.setBackgroundColorAsync(theme.paper);

function SplashGate({ children }: { children: ReactNode }) {
  const session = useSession();
  useEffect(() => {
    if (session.ready) void SplashScreen.hideAsync();
  }, [session.ready]);
  return children;
}

export default function RootLayout() {
  return (
    <GestureHandlerRootView style={{ flex: 1, backgroundColor: theme.paper }}>
      <OrientationGate />
      <SessionProvider>
        <SplashGate>
          <StatusBar style="dark" />
          <Stack
            screenOptions={{
              headerShown: false,
              animation: 'fade',
              contentStyle: { backgroundColor: theme.paper },
            }}
          />
        </SplashGate>
      </SessionProvider>
    </GestureHandlerRootView>
  );
}
