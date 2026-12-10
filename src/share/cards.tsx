import { StyleSheet, Text, View } from 'react-native';

import type { Role } from '../game/types';
import { STORE_URL } from './links';

export const CARD_WIDTH = 1080;
export const CARD_HEIGHT = 1920;

export interface RoundStoryCard {
  name: string;
  headline: string;
  role: Role;
  typedClaim: string | null;
}

export interface ScoreRow {
  place: number;
  name: string;
  score: number;
}

const card = {
  width: CARD_WIDTH,
  height: CARD_HEIGHT,
  backgroundColor: '#23483C',
  paddingHorizontal: 96,
  paddingTop: 140,
  paddingBottom: 120,
  justifyContent: 'space-between' as const,
};

export function RoundCard({
  stories,
  roundLabel,
  storeUrl = STORE_URL,
}: {
  stories: RoundStoryCard[];
  roundLabel: string;
  storeUrl?: string;
}) {
  return (
    <View testID="round-card" style={card} collapsable={false}>
      <View>
        <Text allowFontScaling={false} style={styles.brand}>
          Fibwall
        </Text>
        <Text allowFontScaling={false} style={styles.round}>
          {roundLabel}
        </Text>
      </View>
      <View style={styles.stories}>
        {stories.map((story) => (
          <View key={`${story.name}-${story.headline}`} style={styles.story}>
            <Text allowFontScaling={false} style={styles.kicker}>
              {story.role === 'fib' ? 'FIB' : 'TRUTH'}
            </Text>
            <Text allowFontScaling={false} style={styles.headline}>
              {story.headline}
            </Text>
            {story.typedClaim ? (
              <Text allowFontScaling={false} style={styles.claim}>
                {`“${story.typedClaim}”`}
              </Text>
            ) : null}
          </View>
        ))}
      </View>
      <View>
        <Text allowFontScaling={false} style={styles.footer}>
          Pass the phone. Hide an object.
        </Text>
        {storeUrl ? (
          <Text allowFontScaling={false} style={styles.link}>
            {storeUrl}
          </Text>
        ) : null}
      </View>
    </View>
  );
}

export function GameCard({
  rows,
  modeLabel,
  storeUrl = STORE_URL,
}: {
  rows: ScoreRow[];
  modeLabel: string;
  storeUrl?: string;
}) {
  const top = rows[0]?.score;
  const tied = rows.filter((row) => row.score === top).length > 1;
  return (
    <View testID="game-card" style={card} collapsable={false}>
      <View>
        <Text allowFontScaling={false} style={styles.brand}>
          Fibwall
        </Text>
        <Text allowFontScaling={false} style={styles.headline}>
          Final scores
        </Text>
        <Text allowFontScaling={false} style={styles.round}>
          {modeLabel}
        </Text>
      </View>
      <View style={styles.stories}>
        {rows.map((row) => (
          <Text allowFontScaling={false} key={`${row.place}-${row.name}`} style={styles.scoreRow}>
            {`${row.place}. ${row.name}  ${row.score}`}
          </Text>
        ))}
        {tied ? (
          <Text allowFontScaling={false} style={styles.claim}>
            Level at the top.
          </Text>
        ) : null}
      </View>
      <View>
        <Text allowFontScaling={false} style={styles.footer}>
          Pass the phone. Hide an object.
        </Text>
        {storeUrl ? (
          <Text allowFontScaling={false} style={styles.link}>
            {storeUrl}
          </Text>
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  brand: {
    color: '#F6F0E6',
    fontSize: 42,
    letterSpacing: 8,
    fontWeight: '700',
    textTransform: 'uppercase',
  },
  round: {
    color: '#D5E4DC',
    fontSize: 36,
    marginTop: 18,
  },
  stories: {
    gap: 48,
  },
  story: {
    gap: 12,
  },
  kicker: {
    color: '#E7B089',
    fontSize: 36,
    letterSpacing: 6,
    fontWeight: '700',
  },
  headline: {
    color: '#F6F0E6',
    fontSize: 84,
    lineHeight: 96,
    fontWeight: '700',
  },
  claim: {
    color: '#F8E2D2',
    fontSize: 40,
    lineHeight: 52,
    fontStyle: 'italic',
  },
  scoreRow: {
    color: '#F6F0E6',
    fontSize: 64,
    lineHeight: 84,
    fontWeight: '700',
  },
  footer: {
    color: '#D5E4DC',
    fontSize: 34,
  },
  link: {
    color: '#F6F0E6',
    fontSize: 30,
    marginTop: 12,
  },
});
