// Writes content/lesson-index.json: the few facts about each lesson that Home
// needs (minutes, linked courses, quick-check answer key), so the app doesn't
// have to download whole lessons just to plan your evening.
// Runs automatically before `npm run dev`, `npm run build` and `npm test`.
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

export function buildIndex(dir = 'content/lessons') {
  const out = {};
  for (const f of readdirSync(dir).filter((x) => x.endsWith('.json')).sort()) {
    const l = JSON.parse(readFileSync(join(dir, f), 'utf8'));
    out[l.id] = {
      minutes: l.estimatedMinutes,
      courses: l.courses ?? [],
      quizKey: Object.fromEntries(l.quiz.map((q) => [q.id, q.correctIndex])),
    };
  }
  return out;
}

if (import.meta.url === `file://${process.argv[1]}`) {
  writeFileSync('content/lesson-index.json', JSON.stringify(buildIndex(), null, 1) + '\n');
  console.log('lesson-index.json updated');
}
