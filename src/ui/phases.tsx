import { useEffect, useRef, useState, type ElementRef } from 'react';
import { AppState, Pressable, ScrollView, Text, TextInput, View } from 'react-native';

import { track } from '../analytics';
import { contentFamilies, objectsInFamily } from '../content/load';
import {
  crossedSecond,
  formatClock,
  pauseClock,
  resumeClock,
  shouldHapticSecond,
  shouldHideSecret,
  startClock,
  tickClock,
  type Clock,
} from '../game/clock';
import { hiderBeingJudged, pairsOf, playerName } from '../game/machine';
import { rankScores, roundHeadline } from '../game/scoring';
import type { GameState } from '../game/types';
import { useSession } from '../session/Session';
import { GameCard, RoundCard } from '../share/cards';
import { shareResult } from '../share/capture';
import { gameShareText, roundShareText } from '../share/text';
import { Button, Chip, Stack } from './components';
import { useScale } from './frame';
import { buzz } from './haptics';
import { revealHoldSpace, revealHoldText, useLayout } from './layout';
import { theme, ui } from './theme';

function roundLabel(state: GameState): string {
  const number = state.roundIndex + 1;
  return state.config.rounds === 'endless' ? `Round ${number}` : `Round ${number} of ${state.config.rounds}`;
}

function awardLine(state: GameState, askerId: string, hiderId: string, reason: string): string {
  const asker = playerName(state, askerId);
  const hider = playerName(state, hiderId);
  if (reason === 'correct') return `${asker} called it`;
  if (reason === 'fooled') return `${hider} got away with it`;
  return `${asker} named the real object`;
}

export function FetchPhase({ playerId }: { playerId: string }) {
  const session = useSession();
  const state = session.state;
  if (!state?.round) return null;
  const cardId = state.round.fetchCardId[playerId];
  const card = session.catalog.fetch.find((item) => item.id === cardId);
  return (
    <Stack gap={18}>
      <Text style={ui.soft}>Fetch this. Keep it hidden.</Text>
      <Text style={ui.title}>{card?.text ?? 'Draw a card'}</Text>
      <Button
        kind="secondary"
        label="Can’t find one, draw again"
        onPress={() => session.redrawFetch(playerId)}
      />
      <Button label="I’ve got one" onPress={() => session.acknowledgeFetch(playerId)} />
    </Stack>
  );
}

export function RolePhase({ playerId }: { playerId: string }) {
  const session = useSession();
  const state = session.state;
  const [familyId, setFamilyId] = useState(contentFamilies()[0]?.id ?? '');
  const [filter, setFilter] = useState('');
  const storedClaim = state?.round?.typedClaim?.[playerId] ?? '';
  const [draft, setDraft] = useState(storedClaim);
  if (!state?.round) return null;
  const role = state.round.roles[playerId];
  const realId = state.round.realObjectId[playerId];
  const choice = state.round.coverChoice[playerId];
  const coverIds = state.round.coverIds[playerId] ?? [];
  const covers = coverIds
    .map((id) => session.catalog.objects.find((item) => item.id === id))
    .filter((item) => item !== undefined);
  const chosen = session.catalog.objects.find((item) => item.id === state.round?.chosenCoverId[playerId]);
  const real = session.catalog.objects.find((item) => item.id === realId);
  const needle = filter.trim().toLocaleLowerCase('en-GB');
  const choices = objectsInFamily(familyId).filter((item) => item.name.includes(needle));

  return (
    <ScrollView contentContainerStyle={{ gap: 16, paddingBottom: 24 }}>
      <Text style={[ui.wordmark, { color: role === 'fib' ? theme.fib : theme.truth, fontSize: 48 }]}>
        {role === 'fib' ? 'FIB' : 'TRUTH'}
      </Text>
      <Text style={ui.body}>
        {role === 'fib'
          ? 'You are fibbing. The phone will suggest a cover that could pass for the real thing.'
          : 'Tell the truth about what you brought.'}
      </Text>
      {real ? <Text style={ui.soft}>{`You brought ${real.name}.`}</Text> : null}
      {!realId ? (
        <Stack gap={12}>
          <Text style={ui.body}>What did you actually bring?</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
            {contentFamilies().map((family) => (
              <Chip
                key={family.id}
                label={family.label}
                selected={family.id === familyId}
                onPress={() => setFamilyId(family.id)}
              />
            ))}
          </ScrollView>
          <TextInput
            value={filter}
            onChangeText={setFilter}
            placeholder="Filter the list"
            placeholderTextColor={theme.inkSoft}
            autoCorrect={false}
            accessibilityLabel="Filter the object list"
            style={inputStyle}
          />
          {choices.map((item) => (
            <Button
              key={item.id}
              kind="secondary"
              label={item.name}
              onPress={() => session.chooseObject(playerId, item.id)}
            />
          ))}
        </Stack>
      ) : null}
      {realId && role === 'fib' && !choice ? (
        <Stack gap={10}>
          <Text style={ui.body}>Say one of these, or make up your own.</Text>
          {covers.map((cover) => (
            <Button
              key={cover.id}
              kind="secondary"
              label={cover.name}
              onPress={() => session.chooseCover(playerId, cover.id)}
            />
          ))}
          <Button label="I’ll make up my own" onPress={() => session.makeOwn(playerId, draft)} />
        </Stack>
      ) : null}
      {realId && (role === 'truth' || choice) ? (
        <Stack gap={10}>
          {chosen ? <Text style={ui.body}>{`You could say: ${chosen.name}.`}</Text> : null}
          <TextInput
            value={draft}
            onChangeText={(text) => {
              setDraft(text);
              session.setClaim(playerId, text);
            }}
            placeholder="Optional. It stays on this phone for this round."
            placeholderTextColor={theme.inkSoft}
            maxLength={80}
            accessibilityLabel="Jot the claim you will say"
            style={inputStyle}
          />
          <Button label="Hide this and pass on" onPress={() => session.confirmRole(playerId)} />
        </Stack>
      ) : null}
    </ScrollView>
  );
}

export function ClaimsPhase() {
  const session = useSession();
  const state = session.state;
  if (!state?.round) return null;
  const names = state.round.hiderIds.map((id) => playerName(state, id));
  const line =
    state.config.mode === 'duel'
      ? `${names.join(' and ')}, say what you’ve got.`
      : `${names[0]}, say what you’ve got. Everyone else, listen.`;
  return (
    <Stack gap={18}>
      <Text style={ui.title}>Say what you’ve got</Text>
      <Text style={ui.body}>{line}</Text>
      <Text style={ui.soft}>The phone does not need to hear it. When the claims are out, start the questions.</Text>
      <Button label="Start the questions" onPress={session.confirmClaims} />
    </Stack>
  );
}

export function QuestionsPhase() {
  const session = useSession();
  const state = session.state;
  const seconds = state?.config.clockSeconds ?? 'off';
  const [clock, setClock] = useState<Clock | null>(() => (seconds === 'off' ? null : startClock(seconds)));
  const haptics = session.settings.haptics;

  useEffect(() => {
    if (!clock?.running) return undefined;
    let previous = performance.now();
    const id = setInterval(() => {
      const now = performance.now();
      const delta = now - previous;
      previous = now;
      setClock((current) => {
        if (!current?.running) return current;
        const next = tickClock(current, delta);
        const second = crossedSecond(current.remainingMs, next.remainingMs);
        if (second !== null && shouldHapticSecond(second)) void buzz('light', haptics);
        if (current.remainingMs > 0 && next.remainingMs === 0) void buzz('success', haptics);
        return next;
      });
    }, 100);
    return () => clearInterval(id);
  }, [clock?.running, haptics]);

  useEffect(() => {
    const subscription = AppState.addEventListener('change', (next) => {
      setClock((current) => {
        if (!current) return current;
        return shouldHideSecret(next) ? pauseClock(current) : resumeClock(current);
      });
    });
    return () => subscription.remove();
  }, []);

  if (!state?.round) return null;
  const expired = clock !== null && clock.remainingMs <= 0;
  const urgent = clock !== null && clock.remainingMs <= 10000 && clock.remainingMs > 0;
  return (
    <Stack gap={16}>
      {clock ? (
        <Text
          accessibilityLabel={`Time left ${formatClock(clock.remainingMs)}`}
          maxFontSizeMultiplier={1.2}
          adjustsFontSizeToFit
          numberOfLines={1}
          style={[ui.wordmark, { fontSize: 64, color: urgent || expired ? theme.fib : theme.ink }]}
        >
          {expired ? 'Time' : formatClock(clock.remainingMs)}
        </Text>
      ) : (
        <Text style={ui.title}>Questions</Text>
      )}
      <Text style={ui.body}>
        {state.round.currentCardId
          ? (session.catalog.interrogation.find((card) => card.id === state.round?.currentCardId)?.text ??
            'Draw a card')
          : 'Either side can draw a question card.'}
      </Text>
      {state.config.players.map((player) => {
        const used = state.round?.cardsDrawn[player.id] ?? 0;
        const limit = state.config.cardsPerPlayer;
        return (
          <Button
            key={player.id}
            kind="secondary"
            disabled={expired || used >= limit}
            label={`${player.name} draws a card (${used}/${limit})`}
            onPress={() => {
              void buzz('selection', haptics);
              session.drawCard(player.id);
            }}
          />
        );
      })}
      <Button label={expired ? 'Lock the calls' : 'End the questions'} onPress={session.endQuestions} />
    </Stack>
  );
}

export function VerdictPhase({ playerId }: { playerId: string }) {
  const session = useSession();
  const state = session.state;
  if (!state?.round) return null;
  const hiderId = hiderBeingJudged(state.round, playerId);
  const name = playerName(state, hiderId);
  return (
    <Stack gap={16}>
      <Text style={ui.title}>{`Is ${name}’s claim the truth, or a fib?`}</Text>
      <Text style={ui.soft}>This stays hidden until everyone has locked a call.</Text>
      <Button
        label="Truth"
        onPress={() => {
          void buzz('selection', session.settings.haptics);
          session.lockCall(playerId, hiderId, 'truth');
        }}
      />
      <Button
        kind="secondary"
        label="Fib"
        onPress={() => {
          void buzz('selection', session.settings.haptics);
          session.lockCall(playerId, hiderId, 'fib');
        }}
      />
    </Stack>
  );
}

export function ReadyToReveal() {
  const session = useSession();
  return (
    <Stack gap={16}>
      <Text style={ui.title}>Everyone has locked a call</Text>
      <Text style={ui.body}>When you are all looking, show the roles. Then the wall comes down.</Text>
      <Button
        label="Show the roles"
        onPress={() => {
          void buzz('success', session.settings.haptics);
          session.reveal();
        }}
      />
    </Stack>
  );
}

export function RevealPhase() {
  const session = useSession();
  const state = session.state;
  const scale = useScale();
  const { width, height } = useLayout();
  const space = revealHoldSpace(width, height);
  const [held, setHeld] = useState(true);
  if (!state?.round) return null;
  const round = state.round;
  const nameType = revealHoldText(scale, 'name');
  const roleType = revealHoldText(scale, 'role');
  const wallType = revealHoldText(scale, 'wall');
  const tapType = revealHoldText(scale, 'tap');
  if (held) {
    return (
      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={{ flexGrow: 1 }}
        bounces={false}
        showsVerticalScrollIndicator={false}
      >
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Tap to go on"
          onPress={() => setHeld(false)}
          style={{
            flexGrow: 1,
            justifyContent: 'center',
            backgroundColor: theme.wall,
            borderRadius: 28,
            padding: space.padding,
            gap: space.gap,
          }}
        >
          {round.hiderIds.map((hiderId) => (
            <View key={hiderId}>
              <Text style={{ color: theme.truthSoft, fontWeight: '700', ...nameType }}>
                {playerName(state, hiderId)}
              </Text>
              <Text
                style={{
                  color: round.roles[hiderId] === 'fib' ? theme.fibSoft : theme.card,
                  fontWeight: '700',
                  ...roleType,
                }}
              >
                {round.roles[hiderId] === 'fib' ? 'FIB' : 'TRUTH'}
              </Text>
            </View>
          ))}
          <Text style={{ color: theme.card, fontWeight: '700', ...wallType }}>Wall down!</Text>
          <Text style={{ color: theme.truthSoft, ...tapType }}>Tap to go on</Text>
        </Pressable>
      </ScrollView>
    );
  }
  return (
    <ScrollView contentContainerStyle={{ gap: 16, paddingBottom: 28 }}>
      {round.hiderIds.map((hiderId) => (
        <View key={hiderId} style={{ gap: 4 }}>
          <Text style={ui.soft}>{playerName(state, hiderId)}</Text>
          <Text style={[ui.wordmark, { color: round.roles[hiderId] === 'fib' ? theme.fib : theme.truth, fontSize: Math.round(42 * scale) }]}>
            {round.roles[hiderId] === 'fib' ? 'FIB' : 'TRUTH'}
          </Text>
        </View>
      ))}
      <Text style={ui.title}>Wall down!</Text>
      <Text style={ui.body}>Show the objects. Then say if anyone named the real thing. That is worth a bonus point.</Text>
      {pairsOf(round).map((pair) => {
        const on = round.bonuses[`${pair.askerId}>${pair.hiderId}`] === true;
        const asker = playerName(state, pair.askerId);
        const hider = playerName(state, pair.hiderId);
        const label =
          state.config.mode === 'duel'
            ? `Did ${asker} name the real object?`
            : `Did ${asker} name what ${hider} brought?`;
        return (
          <Stack key={`${pair.askerId}-${pair.hiderId}`} gap={8}>
            <Text style={ui.body}>{label}</Text>
            <View style={{ flexDirection: 'row', gap: 8 }}>
              <View style={{ flex: 1 }}>
                <Button
                  kind={on ? 'primary' : 'secondary'}
                  label="Yes"
                  onPress={() => session.markBonus(pair.hiderId, pair.askerId, true)}
                />
              </View>
              <View style={{ flex: 1 }}>
                <Button
                  kind={!on ? 'primary' : 'secondary'}
                  label="No"
                  onPress={() => session.markBonus(pair.hiderId, pair.askerId, false)}
                />
              </View>
            </View>
          </Stack>
        );
      })}
      <Button label="Score this round" onPress={session.score} />
    </ScrollView>
  );
}

export function ScorePhase() {
  const session = useSession();
  const state = session.state;
  const card = useRef<ElementRef<typeof View>>(null);
  const [note, setNote] = useState<string | null>(null);
  if (!state?.summary) return null;
  const last = state.config.rounds !== 'endless' && state.roundIndex + 1 >= state.config.rounds;
  const stories = state.summary.stories.map((story) => ({
    name: playerName(state, story.hiderId),
    headline: roundHeadline(playerName(state, story.hiderId), story.role, story.fooledCount),
    role: story.role,
    typedClaim: story.typedClaim,
  }));
  return (
    <Stack gap={14}>
      <Text style={ui.soft}>{roundLabel(state)}</Text>
      {state.summary.awards.length === 0 ? <Text style={ui.body}>No points that round.</Text> : null}
      {state.summary.awards.map((award, index) => (
        <Text key={`${award.reason}-${award.askerId}-${award.hiderId}-${index}`} style={ui.body}>
          {`${awardLine(state, award.askerId, award.hiderId, award.reason)} +${award.points}`}
        </Text>
      ))}
      {state.config.players.map((player) => (
        <Text key={player.id} style={ui.title}>
          {`${player.name}  ${state.scores[player.id] ?? 0}`}
        </Text>
      ))}
      {note ? <Text style={ui.soft}>{note}</Text> : null}
      <Button
        kind="secondary"
        label="Share result"
        onPress={() => {
          track('share_opened', { card: 'round' });
          void shareResult(card, 'Share Fibwall', roundShareText(roundLabel(state), stories)).then((result) => {
            if (result === 'image' || result === 'text') {
              track('result_shared', { card: 'round', method: result });
            }
            if (result === 'text') setNote('Shared as text.');
          });
        }}
      />
      <Button label={last ? 'Final scores' : 'Next round'} onPress={session.next} />
      {last ? null : (
        <Button kind="secondary" label="End the game" onPress={session.finish} />
      )}
      <View pointerEvents="none" style={{ position: 'absolute', left: -4000, top: 0 }}>
        <View ref={card} collapsable={false}>
          <RoundCard stories={stories} roundLabel={roundLabel(state)} />
        </View>
      </View>
    </Stack>
  );
}

export function FinalPhase({ onHome, onAgain }: { onHome: () => void; onAgain: () => void }) {
  const session = useSession();
  const state = session.state;
  const scale = useScale();
  const card = useRef<ElementRef<typeof View>>(null);
  const [note, setNote] = useState<string | null>(null);
  const [held, setHeld] = useState(true);
  if (!state) return null;
  const rows = rankScores(state.config.players, state.scores);
  const modeLabel = state.config.mode === 'duel' ? 'Duel' : 'Hot seat';
  if (held) {
    return (
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Tap to go on"
        onPress={() => setHeld(false)}
        style={{ flex: 1, justifyContent: 'center', backgroundColor: theme.wall, borderRadius: 28, padding: 28, gap: 8 }}
      >
        <Text style={{ color: theme.truthSoft, fontSize: Math.round(22 * scale), fontWeight: '700' }}>Final scores</Text>
        {rows.map((row) => (
          <Text key={row.id} style={{ color: theme.card, fontSize: Math.round(48 * scale), lineHeight: Math.round(56 * scale), fontWeight: '700' }}>
            {`${row.name}  ${row.score}`}
          </Text>
        ))}
        <Text style={{ color: theme.truthSoft, fontSize: Math.round(18 * scale), marginTop: 12 }}>Tap to go on</Text>
      </Pressable>
    );
  }
  return (
    <Stack gap={14}>
      <Text style={[ui.title, { fontSize: Math.round(34 * scale) }]}>Final scores</Text>
      {rows.map((row) => (
        <Text key={row.id} style={ui.title}>
          {`${row.place}. ${row.name}  ${row.score}`}
        </Text>
      ))}
      {rows.filter((row) => row.place === 1).length > 1 ? <Text style={ui.soft}>Level at the top.</Text> : null}
      {note ? <Text style={ui.soft}>{note}</Text> : null}
      <Button
        kind="secondary"
        label="Share result"
        onPress={() => {
          track('share_opened', { card: 'game' });
          void shareResult(card, 'Share Fibwall', gameShareText(modeLabel, rows)).then((result) => {
            if (result === 'image' || result === 'text') {
              track('result_shared', { card: 'game', method: result });
            }
            if (result === 'text') setNote('Shared as text.');
          });
        }}
      />
      <Button label="Play again" onPress={onAgain} />
      <Button kind="secondary" label="Home" onPress={onHome} />
      <View pointerEvents="none" style={{ position: 'absolute', left: -4000, top: 0 }}>
        <View ref={card} collapsable={false}>
          <GameCard rows={rows} modeLabel={modeLabel} />
        </View>
      </View>
    </Stack>
  );
}

const inputStyle = {
  minHeight: 52,
  borderRadius: 14,
  borderWidth: 1,
  borderColor: theme.line,
  backgroundColor: theme.card,
  paddingHorizontal: 14,
  color: theme.ink,
  fontSize: 16,
};
