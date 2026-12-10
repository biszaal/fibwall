import { useLocalSearchParams, useRouter } from 'expo-router';
import { useState, type ReactNode } from 'react';
import { ScrollView, Text, TextInput, View } from 'react-native';

import type { ClockSetting, FibChance, GameMode, RoundLength } from '../src/game/types';
import { useSession } from '../src/session/Session';
import { Button, Chip, Stack } from '../src/ui/components';
import { Frame } from '../src/ui/frame';
import { useLayout } from '../src/ui/layout';
import { theme, ui } from '../src/ui/theme';

const ROUND_OPTIONS: RoundLength[] = [3, 5, 7, 'endless'];
const CLOCK_OPTIONS: ClockSetting[] = [30, 60, 90, 120, 'off'];
const FIB_OPTIONS: FibChance[] = [25, 50, 75];

export default function SetupScreen() {
  const params = useLocalSearchParams<{ mode?: string }>();
  const session = useSession();
  const initialMode: GameMode = params.mode === 'hotSeat' ? 'hotSeat' : 'duel';
  if (!session.ready) return <View style={ui.screen} />;
  return <SetupForm mode={initialMode} />;
}

function SetupForm({ mode }: { mode: GameMode }) {
  const router = useRouter();
  const session = useSession();
  const layout = useLayout();
  const two = layout.columns === 2;
  const [names, setNames] = useState<string[]>(mode === 'hotSeat' ? ['', '', ''] : ['', '']);
  const [rounds, setRounds] = useState<RoundLength>(session.settings.rounds);
  const [clock, setClock] = useState<ClockSetting>(session.settings.clockSeconds);
  const [fib, setFib] = useState<FibChance>(session.settings.fibChance);
  const [fetchCards, setFetchCards] = useState(session.settings.fetchCards);
  const [error, setError] = useState<string | null>(null);

  function setCount(count: number) {
    setNames((current) => Array.from({ length: count }, (_, index) => current[index] ?? ''));
  }

  function start() {
    const players = names.map((name, index) => ({
      id: `p${index + 1}`,
      name: name.trim() || `Player ${index + 1}`,
    }));
    try {
      session.start({
        mode,
        players,
        rounds,
        clockSeconds: clock,
        fibChance: fib,
        fetchCards,
      });
      setError(null);
      router.push('/play');
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Check the names and try again');
    }
  }

  return (
    <Frame>
      <ScrollView contentContainerStyle={{ gap: 18, paddingBottom: 24 }}>
        <Text accessibilityRole="header" style={ui.title}>
          {mode === 'duel' ? 'Duel' : 'Hot seat'}
        </Text>
        <Text style={ui.soft}>
          {mode === 'duel'
            ? 'Two players. Both hide an object, both make a claim, both call it.'
            : 'Three to six players. One hides an object. The rest call it. The seat moves on. On a tablet, turn it toward whoever is looking.'}
        </Text>
        <View style={{ flexDirection: two ? 'row' : 'column', gap: 24 }}>
        <Stack gap={8} style={{ flex: 1 }}>
          {names.map((name, index) => (
            <TextInput
              key={`player-${index + 1}`}
              value={name}
              onChangeText={(text) =>
                setNames((current) => current.map((item, itemIndex) => (itemIndex === index ? text : item)))
              }
              placeholder={`Player ${index + 1}`}
              placeholderTextColor={theme.inkSoft}
              maxLength={16}
              accessibilityLabel={`Name for player ${index + 1}`}
              style={[field, { minHeight: Math.max(52, layout.minTouch) }]}
            />
          ))}
          {mode === 'hotSeat' ? (
            <View style={{ flexDirection: 'row', gap: 8 }}>
              <View style={{ flex: 1 }}>
                <Button
                  kind="secondary"
                  label="Remove"
                  disabled={names.length <= 3}
                  onPress={() => setCount(names.length - 1)}
                />
              </View>
              <View style={{ flex: 1 }}>
                <Button
                  kind="secondary"
                  label="Add player"
                  disabled={names.length >= 6}
                  onPress={() => setCount(names.length + 1)}
                />
              </View>
            </View>
          ) : null}
        </Stack>
        <Stack gap={16} style={{ flex: 1 }}>
        <OptionRow label="Rounds">
          {ROUND_OPTIONS.map((option) => (
            <Chip
              key={String(option)}
              label={option === 'endless' ? 'Endless' : String(option)}
              selected={rounds === option}
              onPress={() => setRounds(option)}
            />
          ))}
        </OptionRow>
        <OptionRow label="Clock">
          {CLOCK_OPTIONS.map((option) => (
            <Chip
              key={String(option)}
              label={option === 'off' ? 'Off' : `${option}s`}
              selected={clock === option}
              onPress={() => setClock(option)}
            />
          ))}
        </OptionRow>
        <OptionRow label="Fib chance">
          {FIB_OPTIONS.map((option) => (
            <Chip
              key={option}
              label={`${option}%`}
              selected={fib === option}
              onPress={() => setFib(option)}
            />
          ))}
        </OptionRow>
        <OptionRow label="Fetch cards">
          <Chip label="On" selected={fetchCards} onPress={() => setFetchCards(true)} />
          <Chip label="Off" selected={!fetchCards} onPress={() => setFetchCards(false)} />
        </OptionRow>
        {error ? <Text style={[ui.body, { color: theme.danger }]}>{error}</Text> : null}
        <Button label="Start" onPress={start} />
        <Button kind="ghost" label="Back" onPress={() => router.back()} />
        </Stack>
        </View>
      </ScrollView>
    </Frame>
  );
}

function OptionRow({ label, children }: { label: string; children: ReactNode }) {
  return (
    <Stack gap={8}>
      <Text style={ui.body}>{label}</Text>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>{children}</View>
    </Stack>
  );
}

const field = {
  minHeight: 52,
  borderRadius: 14,
  borderWidth: 1,
  borderColor: theme.line,
  backgroundColor: theme.card,
  paddingHorizontal: 14,
  color: theme.ink,
  fontSize: 17,
};
