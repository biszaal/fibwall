import { useRouter } from 'expo-router';
import { ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Button, Stack } from '../src/ui/components';
import { ui } from '../src/ui/theme';

const steps = [
  'Sit either side of a wall: a book, a box, a cushion. In a hot seat, one person hides an object and the others ask.',
  'If fetch cards are on, the phone tells each hider what to go and get. Pass the phone. Only that person looks.',
  'Hold to see your role. TRUTH means you describe the real object. FIB means the phone suggests a cover, or you make one up.',
  'Say the claim out loud. The phone does not need to hear it.',
  'Ask questions until the clock ends. Either side can draw a card. Three cards each is the usual limit.',
  'Pass the phone again. Each person locks Truth or Fib in private. Nobody sees the calls yet.',
  'The phone shows the roles, then says wall down. Show the objects. A correct call scores 1. A fib that is believed scores 1 for the fibber. Naming the real object is a bonus.',
];

export default function HowToScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  return (
    <View style={[ui.screen, { paddingTop: insets.top + 16, paddingBottom: insets.bottom + 16 }]}>
      <ScrollView contentContainerStyle={[ui.column, { gap: 16 }]}>
        <Text accessibilityRole="header" style={ui.title}>
          How a round works
        </Text>
        <Text style={ui.body}>
          Fibwall is the referee. The game is still the one you play across a wall, with real objects and your own voices.
        </Text>
        <Stack gap={12}>
          {steps.map((step, index) => (
            <Text key={step} style={ui.body}>{`${index + 1}. ${step}`}</Text>
          ))}
        </Stack>
        <Text style={ui.soft}>
          Cover the screen before you hand the phone over. If the app leaves the foreground on a secret screen, it hides
          the role and asks you to hold again.
        </Text>
        <Button label="Back" onPress={() => router.back()} />
      </ScrollView>
    </View>
  );
}
