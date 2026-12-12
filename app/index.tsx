import { useRouter } from 'expo-router';
import { ScrollView, Text } from 'react-native';

import { CHALLENGE_HOOK } from '../src/ui/copy';
import { Button, Stack, WallMark } from '../src/ui/components';
import { Frame, useScale } from '../src/ui/frame';
import { useLayout } from '../src/ui/layout';
import { useSession } from '../src/session/Session';
import { theme, ui } from '../src/ui/theme';

export default function HomeScreen() {
  const session = useSession();
  return (
    <Frame filming={session.settings.filmingMode}>
      <HomeBody />
    </Frame>
  );
}

function HomeBody() {
  const router = useRouter();
  const session = useSession();
  const layout = useLayout();
  const scale = useScale();
  const two = layout.columns === 2 && !session.settings.filmingMode;
  // In one column each block takes its natural height and the page scrolls if it does not fit.
  // Equal flex halves let a tall intro spill under the status bar and the buttons.
  const half = two ? { flex: 1, justifyContent: 'center' as const } : undefined;
  return (
    <ScrollView
      style={{ flex: 1 }}
      contentContainerStyle={{ flexGrow: 1, justifyContent: 'space-between', flexDirection: two ? 'row' : 'column', gap: 28 }}
      showsVerticalScrollIndicator={false}
    >
      <Stack gap={18} style={half}>
        <WallMark height={Math.round(84 * scale)} />
        <Text accessibilityRole="header" style={[ui.wordmark, { fontSize: Math.round(42 * scale) }]}>
          FIBWALL
        </Text>
        <Text style={[ui.title, { fontSize: Math.round(34 * scale), lineHeight: Math.round(40 * scale) }]}>
          {CHALLENGE_HOOK}
        </Text>
        <Text style={ui.soft}>
          The phone deals the truth and the fib, times the questions, and keeps the score. You bring the wall.
        </Text>
      </Stack>
      <Stack gap={12} style={half}>
        <Button label="Duel" onPress={() => router.push({ pathname: '/setup', params: { mode: 'duel' } })} />
        <Button
          kind="secondary"
          label="Hot seat"
          onPress={() => router.push({ pathname: '/setup', params: { mode: 'hotSeat' } })}
        />
        <Button kind="ghost" label="How to play" onPress={() => router.push('/how-to')} />
        <Button kind="ghost" label="Settings" onPress={() => router.push('/settings')} />
        <Text style={[ui.soft, { textAlign: 'center', color: theme.inkSoft }]}>Pass the phone. Hide an object.</Text>
      </Stack>
    </ScrollView>
  );
}
