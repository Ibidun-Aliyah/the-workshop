/**
 * ANIMATED EXPLAINER PLAYER
 * Plays code-drawn scenes with captions and optional narration.
 * Pause any time and tap "Ask about this" for answers about the current scene
 * (pre-written offline answers now; the AI tutor joins in Phase 4).
 */
import { useEffect, useRef, useState } from 'react';
import { MessageCircleQuestion, Pause, Play, RotateCcw, SkipBack, SkipForward, Volume2, VolumeX } from 'lucide-react';
import type { Explainer } from '@/content/schema';
import { useSettings, useStore } from '@/state/store';
import { scenes } from './scenes';
import { speak, speechAvailable, stopSpeaking } from './narration';
import { RichText } from '@/lessons/Tex';

/** Scenes play this much slower than their scripted length (she found 1× too fast). */
export const PACE = 1.5;

export function ExplainerPlayer({ explainer, onFinished }: { explainer: Explainer; onFinished?: () => void }) {
  const { narration, voiceName, speechRate, autoAdvance } = useSettings();
  const updateSettings = useStore((s) => s.updateSettings);
  const [index, setIndex] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [elapsed, setElapsed] = useState(0);
  const [asking, setAsking] = useState(false);
  const [openFaq, setOpenFaq] = useState<number | null>(null);
  const speechDone = useRef(true);

  const scene = explainer.scenes[index];
  const Scene = scenes[scene.visual] ?? scenes.title;
  const duration = scene.durationSec * PACE;
  const t = Math.min(1, elapsed / duration);
  const isLast = index === explainer.scenes.length - 1;

  // Start narration when a scene starts playing.
  useEffect(() => {
    if (!playing) return;
    if (narration && speechAvailable()) {
      speechDone.current = false;
      speak(scene.narration ?? scene.caption, () => (speechDone.current = true), { voiceName, rate: speechRate });
    } else speechDone.current = true;
    return () => stopSpeaking();
    // Restart narration only when the scene or play state changes.
  }, [index, playing, narration]); // voice/rate changes apply from the next scene

  // Animation clock: ~30 updates per second, only while playing.
  useEffect(() => {
    if (!playing) return;
    let last = performance.now();
    let raf = 0;
    let acc = 0;
    const tick = (now: number) => {
      const dt = (now - last) / 1000;
      last = now;
      acc += dt;
      if (acc >= 1 / 30) {
        const step = acc;
        acc = 0;
        setElapsed((e) => e + step);
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [playing]);

  // Move to the next scene when the time is up AND the narration has finished.
  useEffect(() => {
    if (!playing || elapsed < duration || !speechDone.current) return;
    if (isLast) {
      setPlaying(false);
      onFinished?.();
    } else if (autoAdvance) {
      setIndex((i) => i + 1);
      setElapsed(0);
    } else {
      // Wait for her: stop at the end of the scene until she presses Next.
      setPlaying(false);
    }
  }, [elapsed, duration, playing, isLast, onFinished, autoAdvance]);

  const sceneEnded = elapsed >= duration;

  const go = (i: number) => {
    stopSpeaking();
    setIndex(Math.max(0, Math.min(explainer.scenes.length - 1, i)));
    setElapsed(0);
    setAsking(false);
    setOpenFaq(null);
  };

  const togglePlay = () => {
    if (playing) {
      setPlaying(false);
      stopSpeaking();
    } else {
      if (elapsed >= duration) setElapsed(0); // replay this scene
      setAsking(false);
      setPlaying(true);
    }
  };

  return (
    <div className="explainer card">
      <div className="explainer-stage" aria-live="off">
        <Scene t={t} props={scene.props} />
      </div>
      <div className="caption" aria-live="polite">
        <RichText text={scene.caption} />
      </div>

      <div className="scene-progress" aria-hidden>
        {explainer.scenes.map((s, i) => (
          <span key={s.id} className={i < index ? 'done' : i === index ? 'now' : ''}>
            {i === index && <span className="fill" style={{ width: `${t * 100}%` }} />}
          </span>
        ))}
      </div>

      <div className="row">
        <button onClick={() => go(index - 1)} disabled={index === 0} aria-label="Previous scene">
          <SkipBack className="icon" aria-hidden />
        </button>
        <button className={sceneEnded && !isLast ? '' : 'primary'} onClick={togglePlay}>
          {playing ? (
            <>
              <Pause className="icon" aria-hidden /> Pause
            </>
          ) : sceneEnded ? (
            <>
              <RotateCcw className="icon" aria-hidden /> Replay scene
            </>
          ) : (
            <>
              <Play className="icon" aria-hidden /> {index === 0 && elapsed === 0 ? 'Play' : 'Resume'}
            </>
          )}
        </button>
        <button
          onClick={() => {
            go(index + 1);
            if (sceneEnded) setPlaying(true);
          }}
          disabled={isLast}
          aria-label="Next scene"
          className={sceneEnded && !isLast && !playing ? 'primary' : ''}
        >
          {sceneEnded && !isLast && !playing ? 'Next scene' : null}
          <SkipForward className="icon" aria-hidden />
        </button>
        <span className="muted small">
          Scene {index + 1} of {explainer.scenes.length}
        </span>
        <span className="spacer" />
        {speechAvailable() && (
          <button onClick={() => updateSettings({ narration: !narration })} aria-pressed={narration} title="Narration">
            {narration ? <Volume2 className="icon" aria-hidden /> : <VolumeX className="icon" aria-hidden />}
            {narration ? 'Voice on' : 'Voice off'}
          </button>
        )}
        <button
          onClick={() => {
            setPlaying(false);
            stopSpeaking();
            setAsking((a) => !a);
          }}
          aria-expanded={asking}
        >
          <MessageCircleQuestion className="icon" aria-hidden /> Ask about this
        </button>
      </div>

      {asking && (
        <div className="faq">
          <p className="small muted" style={{ margin: 0 }}>
            Questions people often have about this scene:
          </p>
          {scene.faq.map((f, i) => (
            <div key={i} className="faq-item">
              <button className="faq-q" aria-expanded={openFaq === i} onClick={() => setOpenFaq(openFaq === i ? null : i)}>
                {openFaq === i ? '▾' : '▸'} {f.q}
              </button>
              {openFaq === i && (
                <div className="faq-a">
                  <RichText text={f.a} />
                </div>
              )}
            </div>
          ))}
          <p className="small muted" style={{ margin: 0 }}>
            Your own question? The AI tutor can answer it once it's switched on (Phase 4).
          </p>
        </div>
      )}
    </div>
  );
}
