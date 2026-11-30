import { Platform, StyleSheet } from 'react-native';

export const theme = {
  paper: '#F6F0E6',
  paperDeep: '#E7DCCB',
  ink: '#1C1915',
  inkSoft: '#5E574C',
  wall: '#23483C',
  truth: '#1F6F62',
  truthSoft: '#D7EFE8',
  fib: '#C4622D',
  fibSoft: '#F8E2D2',
  card: '#FFFCF7',
  line: '#E4D9C8',
  danger: '#8C2F2F',
};

export const displayFont = Platform.select({
  ios: 'Georgia',
  android: 'serif',
  default: 'serif',
});

export const ui = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: theme.paper,
  },
  column: {
    width: '100%',
    maxWidth: 520,
    alignSelf: 'center',
    flex: 1,
    paddingHorizontal: 22,
  },
  wordmark: {
    fontSize: 42,
    letterSpacing: 6,
    fontWeight: '700',
    color: theme.ink,
  },
  title: {
    fontFamily: displayFont,
    fontSize: 34,
    lineHeight: 40,
    color: theme.ink,
  },
  body: {
    fontSize: 17,
    lineHeight: 24,
    color: theme.ink,
  },
  soft: {
    fontSize: 16,
    lineHeight: 22,
    color: theme.inkSoft,
  },
  button: {
    minHeight: 56,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 18,
    paddingVertical: 14,
  },
  buttonPrimary: {
    backgroundColor: theme.wall,
  },
  buttonSecondary: {
    backgroundColor: theme.card,
    borderWidth: 1,
    borderColor: theme.line,
  },
  buttonLabel: {
    fontSize: 17,
    fontWeight: '700',
    textAlign: 'center',
  },
  chip: {
    borderRadius: 999,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderWidth: 1,
    borderColor: theme.line,
    backgroundColor: theme.card,
  },
  chipOn: {
    backgroundColor: theme.wall,
    borderColor: theme.wall,
  },
});
