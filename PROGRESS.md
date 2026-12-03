# Progress

## Phase plan

| Phase | Scope | Status |
| --- | --- | --- |
| 0 | Setup: stack, folders, content schema, persistence, PWA, quality modes, themes, docs, deploy | ✅ Done (merged) |
| 1a | Lesson Player, explainer player (narration + offline FAQs), auto-checked problems, Skill Map, FK + IK lessons with draggable 2-link arm | ✅ Done (merged) |
| 1b | 4 more Term-1 lessons, placement check, spaced review, schedule (3 styles), Math Studio 2D, gamification core, design pass | ✅ Done — awaiting review |
| 2 | Workshop foundations + P1 two-link arm end to end | Next |
| 3 | P5 self-balancing robot (flagship) | |
| 4 | AI tutor (Claude + Gemini), notebook portfolio export | |
| 5+ | Remaining lessons/projects, PCB Studio, thermal/fluids, community mode | |

## Phase 0 — what exists

- Vite + React 19 + TypeScript; Vitest; PWA (installable, offline after first load, "update available" prompt).
- Content schema with validators (`src/content/schema.ts`) + tests that check every content file.
- Starter content: 7 tracks, 21 Term-1 concepts with prerequisites, 6 semester courses, 3 schedule styles + 4 quick questions, 7 badges.
- Autosave to IndexedDB (debounced 400 ms, flushes when the tab hides/closes), "Saved" indicator, persistent-storage request, localStorage fallback.
- Backup export/import (versioned, migrates old data, never includes API keys) + reset.
- Multi-learner data model (`AppData.learners`).
- 5 themes × light/dark + 3 independent toggles (Gamification, Sidekick, Celebrations).
- Volta sidekick (SVG). Onboarding: name → look → extras → schedule quiz → courses.
- Settings: theme, toggles, narration, 3D quality, schedule, courses editor, AI provider (Off/Claude/Gemini) + key storage, backup/reset.
- 3D: `LabCanvas` with quality profiles and render-on-demand; lazy-loaded arm preview with live FK readout.
- Own RK4 solver with tests; unit/₦ formatting with tests.
- GitHub Actions: typecheck + tests + build on every push; deploy `main` to GitHub Pages.

## Phase 1b — what exists

- **Feedback fixes:** narration is opt-in (voice picker, speed, test button in Settings); explainer scenes play 1.5× slower
  and wait for "Next scene" (auto-advance optional). Data v3 turns narration off for existing users.
- **4 new lessons** (with explainers and widgets): Trigonometry & rotation (`unit-circle`), Torque incl. servo holding
  torque in kg·cm (`lever`), Ohm's law & power incl. I²R cable heating (`circuit`, real E12 resistor values),
  Batteries: Ah/Wh/C-rate/DoD/efficiency incl. powerbank and inverter runtime (`battery`, simulate a power cut).
  Answers accept mA, kWh, J, h, min, hr.
- **Spaced review** (`src/review/srs.ts`): Leitner boxes 0–5 (1, 2, 4, 8, 16, 32 days); every quiz question and problem
  of a finished lesson becomes a card; sessions of ≤10 mixed across lessons; problems get fresh numbers and only count as
  remembered if solved first try. Older finished lessons are back-filled with cards.
- **Placement check** (`#/placement`): per track, the lessons' quick-check questions + "I don't know yet"; all correct
  → lesson marked known (placedOut), its cards start in box 2.
- **Schedule planner** (`src/schedule/plan.ts`): Tonight's Plan (1–3 blocks; 2 for short focus), Steady Week (3 lessons
  from 3 tracks + project session + mixed review, ticks done ones), Class-First (course-linked lessons first). Due
  reviews first; started tracks idle ≥10 days get nudged back.
- **Gamification** (`src/gamification/`): XP derived from progress (solved problems, correct quiz answers, finished
  lessons, reviewed cards × box), 6 levels, 13 badges (7 still need later stations), gentle streak (gaps ≤2 days
  forgiven), Volta reactions in problems, resistor confetti + chime (Celebrations toggle), Hall of Engineers
  (8 sourced cards, unlock by level) on the Badges page.
- **Math Studio** (`#/studio`): one equation per line; `y = …` plots (with symbolic dy/dx), `… = …` solves; other letters
  become sliders; save/overlay/load scenarios; exact steps for linear and quadratic, bisection otherwise (says so);
  "Your turn" with hints then steps.
- **Design pass** (after "the UI is giving vibe coded"): type-led layout, hairline sections instead of boxes, Home with
  plan list + side rail, Lucide icons instead of emoji, underline nav, compact notices that fade, lesson progress bar.
- **Bug fixes found by testing:** maths templates could overwrite KaTeX braces (`\text{Wh}` → number) — now `{name}`
  only fills plain text and equations use `[[name]]` (guard test); effects returning a value (Chrome's `scrollTo` now
  returns a Promise) crashed pages; placement no longer grants review XP/badges before any review.
- Data version 6 (review, placementDone, levelSeen, studio).

## Phase 1a — what exists

- **Lesson Player** (`src/pages/LessonPlayer.tsx`, lazy): 9 sections — Hook, Big picture (explainer), Analogy, Play & the maths
  (widget + live step-by-step maths), Worked example, Your turn, Real world, Go deeper (videos), Quick check. Place, answers
  and random numbers are saved; "Finish lesson" marks it done.
  - Note: the plan lists the explainer as part 8 but also says "each lesson opens with an explainer"; we open with it
    (part 2) and keep videos in "Go deeper".
- **Answer checking** (`src/lessons/check.ts`): seeded random numbers per problem (saved), mathjs unit parsing
  (15 cm = 0.15 m, °, rad, N·m), relative + absolute tolerance, diagnosis of common mistakes (author-listed, sign,
  ×10/100/1000 unit slips, radians vs degrees). Hint ladder; full solution after 3 wrong or "Show me" (with a nudge).
  "Try with new numbers" for practice.
- **Templates** in content: `{param}` and `[[mathjs expr:dp]]` in prompts, hints, solutions and live maths steps.
- **Explainer player** (`src/explainers/`): code-drawn scenes (`title`, `arm` with many animations), captions, browser TTS
  narration (prefers en-NG/en-GB voices), pause/scene skip, "Ask about this" with offline FAQs.
- **Widget** `two-link-arm` (`src/widgets/`): FK mode (sliders + drag joints) and IK mode (drag target, reach ring,
  elbow up/down, ghost of other solution, editable link lengths). Reports live values to the maths steps.
- **Kinematics** (`src/lib/kinematics/twoLink.ts`): FK, IK, reach limits — tested against hand calculations and round trips.
- **Skill Map** (`src/skillmap/`): SVG graph by track, prerequisite arrows, statuses (ready / in progress / mastered /
  locked / coming soon), click to open; Home shows "Up next / Continue".
- **Lessons**: `k-fk` (Forward kinematics) and `k-ik` (Inverse kinematics), each with explainer, 3 randomised problems,
  4-question quick check, videos as YouTube searches (paste-your-own-link supported).
- **Saving**: data version 2 (lesson problems/quiz, pasted video links) with migration + test. Emergency synchronous
  localStorage copy on page close so the last change survives an instant reload/power cut.

## Known issues / notes

- Math Studio is 2D only. 3D surfaces, ODEs, transfer functions and matrices come with Phase 2/3; photo-to-equation
  with the AI tutor in Phase 4. Plots are own SVG (uPlot is kept for fast time-series in the Test Arena).
- "Open in Math Studio" buttons on lesson equations aren't added yet (lesson maths is KaTeX, not mathjs syntax).
- Badges for soldering, tuning, faults, Kirchhoff and Project 1 need stations/lessons that don't exist yet.
- Design: first pass done; waiting for her colour palettes / reference apps to tune the themes further.

- GitHub Pages on a **private** repo needs GitHub Pro (free with the GitHub Student Developer Pack). Otherwise make the repo public or deploy elsewhere.
- `npm audit` shows 4 moderate warnings in `workbox-build` (build-time tool only; not shipped to the browser).
- The 3D chunk is ~240 KB gzipped (three.js + drei). Loaded only on 3D pages. Could slim by importing OrbitControls from three directly.
- Placement check, spaced review, schedule planner, Math Studio and gamification logic: Phase 1b.
- Gamification/Celebrations toggles are saved but have nothing to switch on until Phase 1b.
- Lesson chunk is ~265 KB gzipped (mathjs ≈ 180 KB + KaTeX). Could be trimmed later with a custom mathjs build.
- Narration voice depends on the voices installed in Windows; captions always show.
- Skill Map arrows can pass behind boxes in long columns (boxes are opaque so it stays readable).

## Test results (end of Phase 1b)

- 95 unit tests (adds spaced review, planner, XP/badges/streak, Math Studio solving incl. cos x = x and tan jumps,
  practice problems with integer roots, units mA/kWh/J/h/min, template brace guard, lesson-index sync).
- Browser: lesson flow regression (FK end to end + IK), onboarding → Class-First plan → placement (Electrical, 2 lessons
  known) → badge notice + confetti → review 9 days later → Math Studio (quadratic steps, sliders, scenario overlay)
  → Badges/Hall; Home in all themes; no console errors.
- Bundle: initial ≈ 98 KB gzipped; lesson page ≈ 265 KB (mathjs + KaTeX, lazy, shared with Math Studio/Review).

## Test results (end of Phase 1a)

- 60 unit tests passing (adds FK/IK incl. hand-calculated worked examples and 400 round trips, answer checker, skill map,
  content checks: every problem gives a finite answer for 300 random seeds, templates fill cleanly, mistakes never equal the answer).
- Browser check: full FK lesson end to end (explainer, FAQ, widget drag, wrong ×3 → hints → solution, correct answer in cm,
  quiz, finish, reload keeps it), IK widget incl. out-of-reach, all themes; JS heap ≈ 14 MB; no console errors.
- Bundle: initial ≈ 85 KB gzipped; lesson ≈ 265 KB + ~5 KB per lesson (lazy); 3D ≈ 240 KB (lazy).

## Test results (end of Phase 0)

- 30 unit tests passing (RK4, formatting, schedule recommender, backup/migrate, schema validators, all content files, quality profiles).
- Browser check (headless Chrome): onboarding → home → reload keeps data; all 5 themes render; 3D idle = no extra frames; JS heap ≈ 14 MB; no console errors.
- Bundle: initial ≈ 81 KB gzipped; 3D chunk ≈ 240 KB gzipped (lazy).
