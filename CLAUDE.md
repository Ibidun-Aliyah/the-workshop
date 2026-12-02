# The Workshop — notes for future sessions

A browser-based, offline-first, 3D engineering learning lab for one learner
(designed for many later). Read this file and `PROGRESS.md` before working.

## How to run

```bash
npm install        # once, or after package.json changes
npm run dev        # dev server at http://localhost:5173
npm test           # all unit tests (physics/maths models MUST have tests)
npm run typecheck  # TypeScript check
npm run build      # production build into dist/
npm run size       # bundle sizes after a build (report at each phase stop)
npm run preview    # serve the built app at http://localhost:4173/the-workshop/
npm run check      # typecheck + test + build in one go
```

Deploys: GitHub Actions (`.github/workflows/deploy.yml`) runs checks on every
push and publishes `main` to GitHub Pages at `/the-workshop/`.

## Working agreement

- Build in the phases in `PROGRESS.md`. **Stop after each phase**, summarise,
  give exact test steps, wait for go-ahead.
- Commit at the end of every working step. Update `PROGRESS.md` as you go.
- Learner is a coding beginner: explain every command; keep code simple and
  well-commented; when firmware is shown, show the Arduino C equivalent.

## Architecture

| Path | What |
| --- | --- |
| `content/` | All learning content as JSON (lessons, explainers, concepts, courses, schedule, badges). Shape: `src/content/schema.ts`. Validated by `content/content.test.ts`. |
| `src/content/` | Schema types + validators, and the loader (`index.ts`; lessons/explainers lazy via `import.meta.glob`). |
| `src/state/` | Zustand store (`store.ts`), saved shape (`types.ts`), defaults, backup/migrate (`backup.ts`), debounced IndexedDB autosave (`storage.ts`). |
| `src/themes/` | `themes.css` (CSS variables per theme × light/dark) and theme metadata/hook. |
| `src/three/` | `LabCanvas` (the only way to make a 3D view: applies quality, render-on-demand), `quality.ts` (Low/Medium/High profiles). |
| `src/lib/math/` | Own numerical code (RK4). Every model gets hand-calculated tests. |
| `src/lib/format/` | Units, SI prefixes, ₦ formatting. |
| `src/schedule/` | Schedule-style recommender. |
| `src/lessons/` | Answer checking (`check.ts`: params, templates, units, diagnosis), KaTeX (`Tex.tsx`), step list, problem card, quiz. Imports mathjs — only lesson pages may import it. |
| `src/pages/LessonPlayer.tsx` | The 9-part lesson page (lazy). |
| `src/widgets/` | Interactive widgets, registered by name in `registry.ts` (lesson JSON `widget.component`). `ArmSvg` is shared drawing. |
| `src/explainers/` | Explainer player, scene registry (`scenes.tsx`, referenced by `visual` in JSON), TTS narration. |
| `src/lib/kinematics/` | Two-link FK/IK. |
| `src/skillmap/` | Skill Map layout/status (pure, tested) and SVG component. |
| `src/ai/` | API keys (localStorage only). Tutor providers (Claude, Gemini) arrive in Phase 4. |
| `src/components/`, `src/pages/` | UI. Hash router in `src/router.ts`. |

### Conventions

- **Colours only via theme CSS variables** (`var(--accent)` etc.). All five
  themes must stay equally polished; check each one in light and dark.
- Fonts: system fonts only (Segoe UI, Bahnschrift, Consolas on Windows). No CDNs; everything offline.
- **Saved data:** all of it hangs off a `Learner` (multi-learner ready). If you
  change the saved shape, bump `DATA_VERSION` in `src/state/types.ts` and add a
  step in `migrate()` in `src/state/backup.ts`, with a test.
- **API keys never** go in the store, backups, logs or git. Only `src/ai/keys.ts`.
- **Performance (4 GB RAM laptop):** lazy-load every station/page that is
  heavy; 3D via `LabCanvas` with `frameloop="demand"`; Low quality = DPR 1, no
  AA, no shadows; physics only runs while a sim is active. Prefer own RK4
  models over Rapier; add Rapier only where truly needed (rover terrain, P7).
  Keep the initial download small (Phase 0: ~81 KB gzipped).
- **Firmware sandbox (Phase 2):** run learner code in a Web Worker with a time
  limit; `delay()`/`millis()` follow simulated time.

## Writing a lesson (checklist)

1. Add `content/lessons/<id>.json` (shape: `Lesson` in schema.ts) and `content/explainers/<id>.json`.
2. Set `lessonId` on its concept in `content/concepts.json`.
3. Templates: `{param}` and `[[mathjs expression:decimals]]` (angles in degrees → use `*pi/180` inside trig).
4. Problems: ≥3 hints (vague → specific), solution steps with principles, `tolerance` (+ `absTolerance` near zero /
   for angles), `commonMistakes` as mathjs expressions. Pick parameter ranges where the answer is never ~0 and always valid.
5. `npm test` — content tests run every problem for 300 random seeds.

## Content rules (pedagogy)

- Learner: 400-level Mechatronics student, Lagos. Capable adult with gaps in
  fundamentals; never condescending, never skip steps. Coding beginner. No
  physical hardware — the simulations ARE the lab.
- Every calculation step: maths + the principle in brackets, e.g.
  `cos θ2 = 0 (law of cosines)`.
- After each worked example, a similar "your turn" problem. Problems use
  randomised numbers, unit-aware answers, tolerance. Hints get more specific
  with each wrong attempt; full solution only after 3 wrong attempts or "Show me".
- Analogies: everyday and physical (body, kitchen, buildings,
  generators/inverters, market, sport, phones). **No car analogies** (tests
  reject common car words). Motorsport only as an application, explained from scratch.
- Connect to her real projects where natural: smart solar powerbank, home
  inverter + solar backup, battery monitor. Career goal: motorsport power/energy.
- SI units always; money in ₦; Lagos context (power cuts, Lagos sun).
- Videos: `{channel, topic, searchQuery}` only; never invent URLs.
- Hall of Engineers: only sourced facts; if unsure, leave it out.
- Mistakes are data, not failure. Rewards are for understanding, not clicking.
- Current-semester courses are tagged on lessons (`courses`) so Class-First
  scheduling can prioritise them.
