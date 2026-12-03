import { lazy, Suspense, useEffect } from 'react';
import { routeParts, useRoute } from './router';
import { useLearner, useSettings, useStore } from './state/store';
import { useApplyTheme } from './themes/themes';
import { SaveIndicator } from './components/SaveIndicator';
import { UpdatePrompt } from './components/UpdatePrompt';
import { Volta } from './components/Volta';
import { Home } from './pages/Home';
import { Onboarding } from './pages/Onboarding';
import { Settings } from './pages/Settings';
import { WorkshopPreview } from './pages/WorkshopPreview';
import { useBackfillReviewCards } from './review/useBackfill';
import { Celebrations } from './gamification/Celebrations';
import { Hall } from './pages/Hall';

// Lesson pages pull in KaTeX and mathjs, so they load only when a lesson opens.
const LessonPlayer = lazy(() => import('./pages/LessonPlayer'));
const Review = lazy(() => import('./pages/Review'));
const Placement = lazy(() => import('./pages/Placement'));
const MathStudio = lazy(() => import('./pages/MathStudio'));

const NAV = [
  { path: '/', label: 'Home' },
  { path: '/review', label: 'Review' },
  { path: '/studio', label: 'Math Studio' },
  { path: '/workshop', label: 'Workshop' },
  { path: '/settings', label: 'Settings' },
];

export function App() {
  const hydrated = useStore((s) => s.hydrated);
  const settings = useSettings();
  const learner = useLearner();
  const route = useRoute();
  useApplyTheme(settings.theme, settings.colorMode);
  useBackfillReviewCards();
  // Start every page at the top.
  useEffect(() => {
    window.scrollTo({ top: 0 });
  }, [route]);

  // Wait until saved data has loaded, so we never show (or save over) a blank state.
  if (!hydrated) return <main className="muted">Loading your workshop…</main>;

  const parts = routeParts(route);
  const page = !learner.onboarded ? (
    <Onboarding />
  ) : parts[0] === 'lesson' && parts[1] ? (
    <Suspense fallback={<p className="muted">Loading lesson…</p>}>
      <LessonPlayer key={parts[1]} lessonId={parts[1]} />
    </Suspense>
  ) : route === '/review' ? (
    <Suspense fallback={<p className="muted">Loading…</p>}>
      <Review />
    </Suspense>
  ) : route === '/placement' ? (
    <Suspense fallback={<p className="muted">Loading…</p>}>
      <Placement />
    </Suspense>
  ) : route === '/studio' ? (
    <Suspense fallback={<p className="muted">Loading…</p>}>
      <MathStudio />
    </Suspense>
  ) : route === '/hall' ? (
    <Hall />
  ) : route === '/settings' ? (
    <Settings />
  ) : route === '/workshop' ? (
    <WorkshopPreview />
  ) : (
    <Home />
  );

  return (
    <>
      <a className="skip-link" href="#main">
        Skip to content
      </a>
      <header className="topbar">
        <a className="brand" href="#/">
          {settings.sidekick ? <Volta size={30} /> : <Logo />}
          The Workshop
        </a>
        {learner.onboarded && (
          <nav className="nav" aria-label="Main">
            {[...NAV.slice(0, 3), ...(settings.gamification ? [{ path: '/hall', label: 'Badges' }] : []), ...NAV.slice(3)].map((n) => (
              <a
                key={n.path}
                href={`#${n.path}`}
                aria-current={route === n.path || (n.path === '/' && parts[0] === 'lesson') ? 'page' : undefined}
              >
                {n.label}
              </a>
            ))}
          </nav>
        )}
        {!learner.onboarded && <span className="spacer" />}
        <SaveIndicator />
      </header>
      <UpdatePrompt />
      {learner.onboarded && <Celebrations />}
      <main id="main">{page}</main>
    </>
  );
}

function Logo() {
  // A simple gear-and-bolt mark in the theme's accent colour.
  return (
    <svg width="26" height="26" viewBox="0 0 32 32" aria-hidden>
      <circle cx="16" cy="16" r="11" fill="none" stroke="var(--accent)" strokeWidth="4" strokeDasharray="5 3.6" />
      <circle cx="16" cy="16" r="7" fill="var(--accent)" />
      <path d="M17 10 L13 17 H16 L15 22 L19 15 H16 Z" fill="var(--accent-text)" />
    </svg>
  );
}
