import { useState } from 'react';
import { tracks } from '@/content';
import type { Course, TrackId } from '@/content/schema';
import { newId } from '@/state/defaults';
import { useLearner, useStore } from '@/state/store';

/** Edit the current-semester course list. Lessons linked to these courses get moved up. */
export function CoursesEditor() {
  const courses = useLearner().courses;
  const updateLearner = useStore((s) => s.updateLearner);
  const [title, setTitle] = useState('');
  const save = (next: Course[]) => updateLearner({ courses: next });

  const toggleTrack = (c: Course, t: TrackId) =>
    save(courses.map((x) => (x.id !== c.id ? x : { ...x, tracks: x.tracks.includes(t) ? x.tracks.filter((y) => y !== t) : [...x.tracks, t] })));

  return (
    <div className="stack">
      {courses.length === 0 && <p className="muted">No courses yet. Add your current semester's courses below.</p>}
      {courses.map((c) => (
        <div key={c.id} className="row" style={{ alignItems: 'flex-start' }}>
          <input
            type="text"
            aria-label="Course name"
            value={c.title}
            onChange={(e) => save(courses.map((x) => (x.id === c.id ? { ...x, title: e.target.value } : x)))}
            style={{ flex: '1 1 240px' }}
          />
          <div className="row" style={{ gap: 4 }} role="group" aria-label={`Tracks for ${c.title}`}>
            {tracks.map((t) => (
              <button
                key={t.id}
                title={t.name}
                aria-pressed={c.tracks.includes(t.id)}
                onClick={() => toggleTrack(c, t.id)}
                style={{
                  padding: '4px 9px',
                  background: c.tracks.includes(t.id) ? t.color : undefined,
                  color: c.tracks.includes(t.id) ? '#111' : undefined,
                }}
              >
                {t.id}
              </button>
            ))}
          </div>
          <button className="danger" onClick={() => save(courses.filter((x) => x.id !== c.id))} aria-label={`Remove ${c.title}`}>
            Remove
          </button>
        </div>
      ))}
      <form
        className="row"
        onSubmit={(e) => {
          e.preventDefault();
          if (!title.trim()) return;
          save([...courses, { id: newId(), title: title.trim(), tracks: [], concepts: [] }]);
          setTitle('');
        }}
      >
        <input type="text" placeholder="Add a course, e.g. Engineering Mathematics III" value={title} onChange={(e) => setTitle(e.target.value)} style={{ flex: 1 }} />
        <button type="submit">Add course</button>
      </form>
      <p className="muted small">
        Track letters: {tracks.map((t) => `${t.id} = ${t.short}`).join(' · ')}. Tag a course with the tracks it overlaps so related lessons get
        moved up.
      </p>
    </div>
  );
}
