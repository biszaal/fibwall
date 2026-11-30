export type GameMode = 'duel' | 'hotSeat';
export type RoundLength = 3 | 5 | 7 | 'endless';
export type ClockSetting = 30 | 60 | 90 | 120 | 'off';
export type FibChance = 25 | 50 | 75;
export type Phase =
  | 'setup'
  | 'fetch'
  | 'roles'
  | 'claims'
  | 'interrogation'
  | 'verdicts'
  | 'reveal'
  | 'score'
  | 'finished';
export type Role = 'truth' | 'fib';
export type Verdict = 'truth' | 'fib';
export type CoverChoice = 'suggestion' | 'own';
export type AwardReason = 'correct' | 'fooled' | 'bonus';

export interface Player {
  id: string;
  name: string;
}

export interface GameConfig {
  mode: GameMode;
  players: Player[];
  rounds: RoundLength;
  clockSeconds: ClockSetting;
  fibChance: FibChance;
  fetchCards: boolean;
  /** Question cards each player may draw in one round. Defaults to 3. */
  cardsPerPlayer?: number;
}

export interface ResolvedConfig extends GameConfig {
  cardsPerPlayer: number;
}

export interface ObjectItem {
  id: string;
  name: string;
  familyId: string;
}

export interface PromptCard {
  id: string;
  text: string;
  type?: string;
}

export interface Catalog {
  objects: ObjectItem[];
  interrogation: PromptCard[];
  fetch: PromptCard[];
}

export interface DeckState {
  draw: string[];
  discard: string[];
}

export interface RoundState {
  hiderIds: string[];
  askerIds: string[];
  roles: Record<string, Role>;
  realObjectId: Record<string, string | null>;
  coverIds: Record<string, string[]>;
  coverChoice: Record<string, CoverChoice | null>;
  chosenCoverId: Record<string, string | null>;
  typedClaim: Record<string, string | null>;
  fetchCardId: Record<string, string | null>;
  verdicts: Record<string, Verdict>;
  bonuses: Record<string, boolean>;
  cardsDrawn: Record<string, number>;
  currentCardId: string | null;
  secretQueue: string[];
}

export interface Award {
  playerId: string;
  points: number;
  reason: AwardReason;
  askerId: string;
  hiderId: string;
}

export interface HiderStory {
  hiderId: string;
  role: Role;
  typedClaim: string | null;
  fooledCount: number;
  caughtCount: number;
}

export interface RoundSummary {
  roundIndex: number;
  stories: HiderStory[];
  awards: Award[];
}

export interface GameState {
  config: ResolvedConfig;
  phase: Phase;
  roundIndex: number;
  scores: Record<string, number>;
  interrogationDeck: DeckState;
  fetchDeck: DeckState;
  round: RoundState | null;
  summary: RoundSummary | null;
}

export interface FetchSecret {
  playerId: string;
  card: PromptCard;
}

export interface RoleSecret {
  playerId: string;
  role: Role;
  realObjectId: string | null;
  covers: ObjectItem[];
  coverChoice: CoverChoice | null;
  chosenCoverId: string | null;
  typedClaim: string | null;
}

export class GameError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'GameError';
  }
}
