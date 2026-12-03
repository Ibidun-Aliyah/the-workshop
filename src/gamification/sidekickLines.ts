/** What Volta says after an answer. Short, warm, never sarcastic. */
const pick = <T,>(list: T[], seed: number) => list[Math.abs(seed) % list.length];

export function sidekickLine(kind: 'correct' | 'wrong' | 'revealed', seed: number): string {
  if (kind === 'correct')
    return pick(['Yes! That one is yours now.', 'Clean work. Try it with new numbers to lock it in?', 'Correct — and the units are right too.', 'Nice. That’s real engineering maths.'], seed);
  if (kind === 'wrong')
    return pick(['Good try — check the hint, it points at the exact step.', 'Close calls are how this sticks. Have another go.', 'Wrong answers are data. What does the hint say?'], seed);
  return pick(['Read the steps slowly, then try fresh numbers on your own.', 'Now cover the solution and try new numbers — that’s where it sticks.'], seed);
}
