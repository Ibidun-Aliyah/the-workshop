import { useState } from 'react';
import { FunToggles, ThemePicker } from '@/components/ThemePicker';
import { ScheduleQuiz } from '@/components/ScheduleQuiz';
import { CoursesEditor } from '@/components/CoursesEditor';
import { SidekickSays } from '@/components/Volta';
import { useLearner, useStore } from '@/state/store';
import { requestPersistentStorage } from '@/state/storage';
import { navigate } from '@/router';

/** First launch: name → look → fun toggles → schedule → courses. Placement check arrives in Phase 1. */
export function Onboarding() {
  const learner = useLearner();
  const updateLearner = useStore((s) => s.updateLearner);
  const [step, setStep] = useState(0);
  const [name, setName] = useState(learner.displayName === 'Learner' ? '' : learner.displayName);

  const steps = [
    {
      title: 'Welcome to The Workshop',
      body: (
        <div className="stack">
          <p>
            A virtual engineering lab: learn the maths and physics behind robots and power systems by building things — no hardware
            needed. Everything saves automatically on this laptop, even if the power goes.
          </p>
          <label className="field">
            What should the Workshop call you?
            <input type="text" value={name} onChange={(e) => setName(e.target.value)} placeholder="Your name" autoFocus />
          </label>
        </div>
      ),
    },
    { title: 'Pick your look', body: <ThemePicker /> },
    {
      title: 'Extras (all optional)',
      body: (
        <div className="stack">
          <FunToggles />
          {learner.settings.sidekick && <SidekickSays mood="cheer">Hi! I'm Volta. I'll pop up with hints — mute me any time in Settings.</SidekickSays>}
          <p className="muted small">You can change any of these later in Settings.</p>
        </div>
      ),
    },
    {
      title: 'How do you like to study?',
      body: (
        <div className="stack">
          <p>Four quick questions, and the Workshop suggests a schedule style. Pick whichever feels right.</p>
          <ScheduleQuiz />
        </div>
      ),
    },
    {
      title: 'This semester',
      body: (
        <div className="stack">
          <p>
            Lessons that help your current courses get moved up. Check the list, rename or add courses. You have more courses than
            listed here, so add the missing ones.
          </p>
          <CoursesEditor />
        </div>
      ),
    },
  ];

  const last = step === steps.length - 1;
  const finish = () => {
    updateLearner({ onboarded: true, displayName: name.trim() || 'Learner' });
    void requestPersistentStorage();
    navigate('/');
  };

  return (
    <div className="stack">
      <p className="muted small">
        Step {step + 1} of {steps.length}
      </p>
      <div className="card stack">
        <h1>{steps[step].title}</h1>
        {steps[step].body}
      </div>
      <div className="row">
        {step > 0 && <button onClick={() => setStep(step - 1)}>Back</button>}
        <span className="spacer" />
        {!last && step > 0 && (
          <button onClick={() => setStep(step + 1)} className="muted">
            Skip for now
          </button>
        )}
        <button
          className="primary"
          onClick={() => {
            if (step === 0) updateLearner({ displayName: name.trim() || 'Learner' });
            if (last) finish();
            else setStep(step + 1);
          }}
        >
          {last ? 'Enter the Workshop' : 'Next'}
        </button>
      </div>
    </div>
  );
}
