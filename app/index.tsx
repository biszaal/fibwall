import { useRouter } from 'expo-router';
import { Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Button, Stack, WallMark } from '../src/ui/components';
import { theme, ui } from '../src/ui/theme';

export default function HomeScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  return (
    <View style={[ui.screen, { paddingTop: insets.top + 28, paddingBottom: insets.bottom + 20 }]}>
      <View style={[ui.column, { justifyContent: 'space-between' }]}>
        <Stack gap={18}>
          <WallMark />
          <Text accessibilityRole="header" style={ui.wordmark}>
            FIBWALL
          </Text>
          <Text style={ui.title}>A wall. Two objects. One of you is fibbing.</Text>
          <Text style={ui.soft}>
            The phone deals the truth and the fib, times the questions, and keeps the score. You bring the wall.
          </Text>
        </Stack>
        <Stack gap={12}>
          <Button label="Duel" onPress={() => router.push({ pathname: '/setup', params: { mode: 'duel' } })} />
          <Button
            kind="secondary"
            label="Hot seat"
            onPress={() => router.push({ pathname: '/setup', params: { mode: 'hotSeat' } })}
          />
          <Button kind="ghost" label="How to play" onPress={() => router.push('/how-to')} />
          <Button kind="ghost" label="Settings" onPress={() => router.push('/settings')} />
        </Stack>
        <Text style={[ui.soft, { textAlign: 'center', color: theme.inkSoft }]}>Pass the phone. Hide an object.</Text>
      </View>
    </View>
  );
}
