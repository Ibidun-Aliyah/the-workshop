# Content

Everything the learner reads or solves lives here as JSON, so new lessons
can be added without touching app code. The exact shape of each file is in
`src/content/schema.ts`, and `npm test` checks every file against it.

| Folder / file | What it holds |
| --- | --- |
| `tracks.json` | The seven parallel tracks (M, K, E, C, S, F, T) |
| `concepts.json` | Skill Map nodes and their prerequisites |
| `courses/semester.json` | Default current-semester courses (editable in Settings) |
| `schedule/styles.json` | Schedule styles + the quick questions that recommend one |
| `gamification/` | Badges, and (Phase 1) Hall of Engineers cards |
| `lessons/` | One JSON file per lesson (Phase 1 onward) |
| `explainers/` | Animated explainer scripts (Phase 1 onward) |
| `projects/` | Project briefs, reasoning questions, rubrics (Phase 2 onward) |

## Writing rules (also in CLAUDE.md)

- Every maths step has its principle in brackets: `math` + `principle` fields.
- Problems have at least 3 hints, from vague to specific. Full solution only after 3 wrong tries.
- Analogies: everyday and physical (body, kitchen, buildings, generators, market, sport, phones). **No car analogies** — the tests reject common car words in `analogy`.
- SI units always; money in ₦.
- Videos are stored as `{channel, topic, searchQuery}` — never invent URLs.
- Hall of Engineers cards: only facts you can source; list the sources.
