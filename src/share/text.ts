export interface ShareStory {
  name: string;
  headline: string;
  role: 'truth' | 'fib';
  typedClaim: string | null;
}

export interface ShareScore {
  place: number;
  name: string;
  score: number;
}

/** Plain-text fallback when the image share sheet is unavailable. Names appear only because the player chose to share. */
export function roundShareText(roundLabel: string, stories: readonly ShareStory[]): string {
  const lines = ['Fibwall', roundLabel];
  for (const story of stories) {
    lines.push(story.headline, story.role === 'fib' ? 'FIB' : 'TRUTH');
    if (story.typedClaim) lines.push(story.typedClaim);
  }
  return lines.join('\n');
}

export function gameShareText(modeLabel: string, rows: readonly ShareScore[]): string {
  const lines = ['Fibwall', 'Final scores', modeLabel];
  for (const row of rows) lines.push(`${row.place}. ${row.name} ${row.score}`);
  return lines.join('\n');
}
