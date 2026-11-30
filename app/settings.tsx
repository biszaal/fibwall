import Constants from 'expo-constants';
import { useRouter } from 'expo-router';
import { Linking, Pressable, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { PRIVACY_POLICY_URL } from '../src/share/links';
import { useSession } from '../src/session/Session';
import { Button, Stack } from '../src/ui/components';
import { theme, ui } from '../src/ui/theme';

export default function SettingsScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const session = useSession();
  const version = Constants.expoConfig?.version ?? '1.0.0';
  const haptics = session.settings.haptics;
  return (
    <View style={[ui.screen, { paddingTop: insets.top + 16, paddingBottom: insets.bottom + 16 }]}>
      <View style={[ui.column, { gap: 18 }]}>
        <Text accessibilityRole="header" style={ui.title}>
          Settings
        </Text>
        <Pressable
          accessibilityRole="switch"
          accessibilityState={{ checked: haptics }}
          accessibilityLabel="Haptics"
          onPress={() => session.updateSettings({ ...session.settings, haptics: !haptics }, 'haptics')}
          style={{
            minHeight: 56,
            borderRadius: 16,
            backgroundColor: theme.card,
            borderWidth: 1,
            borderColor: theme.line,
            paddingHorizontal: 16,
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'space-between',
          }}
        >
          <Text style={ui.body}>Haptics</Text>
          <Text style={[ui.body, { fontWeight: '700' }]}>{haptics ? 'On' : 'Off'}</Text>
        </Pressable>
        <Stack gap={8}>
          <Text style={ui.body}>
            Fibwall has no account and does not send names, claims, or scores. They stay on this phone for the game,
            then they go. A share card leaves the phone only if you tap share. Analytics are switched off in this
            version.
          </Text>
          {PRIVACY_POLICY_URL ? (
            <Button
              kind="secondary"
              label="Privacy policy"
              onPress={() => void Linking.openURL(PRIVACY_POLICY_URL)}
            />
          ) : (
            <Text style={ui.soft}>A hosted privacy page is not linked yet.</Text>
          )}
        </Stack>
        <Text style={ui.soft}>{`Version ${version}`}</Text>
        <Button label="Back" onPress={() => router.back()} />
      </View>
    </View>
  );
}
