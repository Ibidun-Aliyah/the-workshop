# Progress

## Phase plan

| Phase | Scope | Status |
| --- | --- | --- |
| 0 | Setup: stack, folders, content schema, persistence, PWA, quality modes, themes, docs, deploy | ✅ Done — awaiting review |
| 1a | Lesson Player, explainer player (narration + offline FAQs), auto-checked problems, Skill Map, FK + IK lessons with draggable 2-link arm | Next |
| 1b | 4 more Term-1 lessons, placement check, spaced review, schedule (3 styles), Math Studio 2D, gamification core | |
| 2 | Workshop foundations + P1 two-link arm end to end | |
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

## Known issues / notes

- GitHub Pages on a **private** repo needs GitHub Pro (free with the GitHub Student Developer Pack). Otherwise make the repo public or deploy elsewhere.
- `npm audit` shows 4 moderate warnings in `workbox-build` (build-time tool only; not shipped to the browser).
- The 3D chunk is ~240 KB gzipped (three.js + drei). Loaded only on 3D pages. Could slim by importing OrbitControls from three directly.
- Placement check, Skill Map and gamification logic are not built yet (Phase 1).
- Gamification/Celebrations toggles are saved but have nothing to switch on until Phase 1.

## Test results (end of Phase 0)

- 30 unit tests passing (RK4, formatting, schedule recommender, backup/migrate, schema validators, all content files, quality profiles).
- Browser check (headless Chrome): onboarding → home → reload keeps data; all 5 themes render; 3D idle = no extra frames; JS heap ≈ 14 MB; no console errors.
- Bundle: initial ≈ 81 KB gzipped; 3D chunk ≈ 240 KB gzipped (lazy).
