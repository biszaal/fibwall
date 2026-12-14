import { useRouter } from 'expo-router';
import { useKeepAwake } from 'expo-keep-awake';
import { useEffect, useState } from 'react';
import { AppState, BackHandler, Pressable, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { shouldHideSecret } from '../src/game/clock';
import { playerName } from '../src/game/machine';
import { toSharedState } from '../src/game/public';
import { useSession } from '../src/session/Session';
import { Button, Stack } from '../src/ui/components';
import { Frame } from '../src/ui/frame';
import { HoldToReveal } from '../src/ui/HoldToReveal';
import { PLAY_HEADER } from '../src/ui/layout';
import {
  ClaimsPhase,
  FetchPhase,
  FinalPhase,
  QuestionsPhase,
  ReadyToReveal,
  RevealPhase,
  RolePhase,
  ScorePhase,
  VerdictPhase,
} from '../src/ui/phases';
import { theme, ui } from '../src/ui/theme';

export default function PlayScreen() {
  useKeepAwake();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const session = useSession();
  const state = session.state;
  const shared = state ? toSharedState(state, session.catalog) : null;
  const [leaveAsk, setLeaveAsk] = useState(false);
  const [covered, setCovered] = useState(0);

  const needsPass = Boolean(
    shared &&
      (shared.phase === 'fetch' || shared.phase === 'roles' || shared.phase === 'verdicts') &&
      shared.secretTurnId,
  );

  useEffect(() => {
    if (state) return undefined;
    const id = setTimeout(() => {
      router.replace('/');
    }, 400);
    return () => clearTimeout(id);
  }, [state, router]);

  useEffect(() => {
    const subscription = AppState.addEventListener('change', (next) => {
      if (shouldHideSecret(next)) setCovered((count) => count + 1);
    });
    return () => subscription.remove();
  }, []);

  useEffect(() => {
    const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
      if (needsPass) {
        setCovered((count) => count + 1);
        return true;
      }
      setLeaveAsk(true);
      return true;
    });
    return () => subscription.remove();
  }, [needsPass]);

  if (!state || !shared) {
    return <View style={ui.screen} />;
  }

  const turnName = shared.secretTurnId ? playerName(state, shared.secretTurnId) : '';
  const roundNumber = shared.roundIndex + 1;
  const roundText =
    shared.rounds === 'endless' ? `Round ${roundNumber}` : `Round ${roundNumber} of ${shared.rounds}`;
  const filming = session.settings.filmingMode;
  const moment = shared.phase === 'reveal' || shared.phase === 'finished';

  let body = null;
  if (needsPass && shared.secretTurnId) {
    body = (
      <SecretStep
        key={`${shared.phase}:${shared.secretTurnId}:${covered}`}
        phase={shared.phase}
        playerId={shared.secretTurnId}
        turnName={turnName}
        haptics={session.settings.haptics}
      />
    );
  } else if (shared.phase === 'claims') {
    body = <ClaimsPhase />;
  } else if (shared.phase === 'interrogation') {
    body = <QuestionsPhase />;
  } else if (shared.phase === 'verdicts') {
    body = <ReadyToReveal />;
  } else if (shared.phase === 'reveal') {
    body = <RevealPhase />;
  } else if (shared.phase === 'score') {
    body = <ScorePhase />;
  } else if (shared.phase === 'finished') {
    body = (
      <FinalPhase
        onHome={() => {
          session.leave();
          router.replace('/');
        }}
        onAgain={() => session.start(state.config)}
      />
    );
  }

  return (
    <View style={{ flex: 1 }}>
      <Frame filming={filming}>
        {filming && moment ? null : (
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: PLAY_HEADER.marginBottom, minHeight: PLAY_HEADER.minHeight }}>
            <Text style={ui.soft}>{shared.phase === 'finished' ? 'Done' : roundText}</Text>
            <Pressable accessibilityRole="button" accessibilityLabel="Leave the game" onPress={() => setLeaveAsk(true)} style={{ minHeight: 44, justifyContent: 'center' }}>
              <Text style={ui.soft}>Leave</Text>
            </Pressable>
          </View>
        )}
        {session.message ? (
          <Text style={[ui.body, { color: theme.danger, marginBottom: 12 }]}>{session.message}</Text>
        ) : null}
        <View style={{ flex: 1 }}>{body}</View>
      </Frame>
      {leaveAsk ? (
        <View
          style={{
            position: 'absolute',
            left: 0,
            right: 0,
            top: 0,
            bottom: 0,
            backgroundColor: 'rgba(28, 25, 21, 0.45)',
            justifyContent: 'flex-end',
            padding: 22,
            paddingBottom: insets.bottom + 22,
          }}
        >
          <View style={{ backgroundColor: theme.paper, borderRadius: 20, padding: 18, gap: 12 }}>
            <Text style={ui.title}>Leave this game?</Text>
            <Text style={ui.body}>The names and the score stay only until you leave. Then they are gone.</Text>
            <Button label="Keep playing" onPress={() => setLeaveAsk(false)} />
            <Button
              kind="secondary"
              label="Leave"
              onPress={() => {
                session.leave();
                router.replace('/');
              }}
            />
          </View>
        </View>
      ) : null}
    </View>
  );
}

function SecretStep({
  phase,
  playerId,
  turnName,
  haptics,
}: {
  phase: string;
  playerId: string;
  turnName: string;
  haptics: boolean;
}) {
  const [passed, setPassed] = useState(false);
  const [revealed, setRevealed] = useState(false);
  if (!passed) {
    return (
      <Stack gap={16}>
        <Text style={ui.soft}>Pass the phone.</Text>
        <Text style={ui.title}>{`Only ${turnName} looks.`}</Text>
        <Button label={`I’m ${turnName}`} onPress={() => setPassed(true)} />
      </Stack>
    );
  }
  if (!revealed) {
    const holdLabel =
      phase === 'fetch'
        ? 'Hold to see what to fetch'
        : phase === 'roles'
          ? 'Hold to see your role'
          : 'Hold to lock your call';
    return <HoldToReveal enabled={haptics} label={holdLabel} onRevealed={() => setRevealed(true)} />;
  }
  return (
    <View style={{ flex: 1, gap: 12 }}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Hide this screen"
        onPress={() => {
          setPassed(false);
          setRevealed(false);
        }}
        style={{ minHeight: 44, justifyContent: 'center' }}
      >
        <Text style={[ui.body, { fontWeight: '700' }]}>Hide</Text>
      </Pressable>
      {phase === 'fetch' ? <FetchPhase playerId={playerId} /> : null}
      {phase === 'roles' ? <RolePhase playerId={playerId} /> : null}
      {phase === 'verdicts' ? <VerdictPhase playerId={playerId} /> : null}
    </View>
  );
}
