import { useEffect, useState } from 'react';
import type { NavSection, SiteConfig } from '../types';

export type LoadingTarget = 'launch' | NavSection;

interface LaunchLoadingScreenProps {
  siteConfig: SiteConfig;
  target: LoadingTarget;
  durationMs?: number;
  onComplete: () => void;
}

const FADE_DURATION_MS = 400;

function getLoadingCopy(target: LoadingTarget, eventTitle: string): {
  headline: string;
  steps: [string, string, string];
  badge: string;
} {
  switch (target) {
    case 'launch':
      return {
        headline: `${eventTitle} is Loading`,
        badge: '2026',
        steps: [
          `Preparing ${eventTitle}...`,
          'Loading ballots, honours & memories...',
          'Opening Class of 2026 Portal...',
        ],
      };
    case 'voting':
      return {
        headline: 'Voting is Loading',
        badge: 'VOTE',
        steps: [
          'Loading Luminary 2026 ballot...',
          'Preparing candidate divisions...',
          'Opening Voting Booth...',
        ],
      };
    case 'luminary':
      return {
        headline: 'Luminary 2026 is Loading',
        badge: '2026',
        steps: [
          'Preparing Luminary 2026 showcase...',
          'Loading 12 candidate profiles & roadmap...',
          'Opening Luminary Showcase...',
        ],
      };
    case 'memories':
      return {
        headline: 'Memories is Loading',
        badge: '2026',
        steps: [
          'Loading senior memory wall...',
          'Preparing autographs & yearbook builder...',
          'Opening Memories & Keepsakes...',
        ],
      };
    case 'hub':
    default:
      return {
        headline: 'Home is Loading',
        badge: '2026',
        steps: [
          'Preparing Class of 2026 Home...',
          'Syncing farewell overview...',
          'Opening Home...',
        ],
      };
  }
}

export function LaunchLoadingScreen({
  siteConfig,
  target,
  durationMs = 3000,
  onComplete,
}: LaunchLoadingScreenProps) {
  const [progress, setProgress] = useState(0);
  const [fadingOut, setFadingOut] = useState(false);

  useEffect(() => {
    setProgress(0);
    setFadingOut(false);

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (prefersReduced) {
      setProgress(100);
      const fadeTimer = window.setTimeout(() => setFadingOut(true), 220);
      const doneTimer = window.setTimeout(onComplete, 480);
      return () => {
        window.clearTimeout(fadeTimer);
        window.clearTimeout(doneTimer);
      };
    }

    let rafId = 0;
    const start = performance.now();

    const step = (now: number) => {
      const elapsed = now - start;
      const t = Math.min(1, elapsed / durationMs);
      // Smooth cubic ease-out curve
      const eased = 1 - Math.pow(1 - t, 3);
      setProgress(Math.round(eased * 100));

      if (t < 1) {
        rafId = window.requestAnimationFrame(step);
      } else {
        setFadingOut(true);
      }
    };

    rafId = window.requestAnimationFrame(step);

    const completeTimer = window.setTimeout(() => {
      onComplete();
    }, durationMs + FADE_DURATION_MS);

    return () => {
      window.cancelAnimationFrame(rafId);
      window.clearTimeout(completeTimer);
    };
  }, [durationMs, onComplete, target]);

  const copy = getLoadingCopy(target, siteConfig.eventTitle);
  const stageLabel =
    progress < 38
      ? copy.steps[0]
      : progress < 78
        ? copy.steps[1]
        : copy.steps[2];

  return (
    <div
      role="status"
      aria-live="polite"
      aria-label={copy.headline}
      className={`fixed inset-0 z-50 bg-[var(--gala-bg)] text-[var(--gala-text)] flex flex-col justify-between overflow-hidden transition-opacity duration-[400ms] ease-[cubic-bezier(0.16,1,0.3,1)] ${
        fadingOut ? 'opacity-0 pointer-events-none' : 'opacity-100'
      }`}
    >
      {/* Static Asian School Exterior Background for All Loading Screens */}
      <div className="absolute inset-0 pointer-events-none overflow-hidden bg-[var(--gala-bg)]">
        <img
          src="/assets/aistudio/image_0bfc2cde.png"
          alt="The Asian School, Bahrain campus exterior"
          referrerPolicy="no-referrer"
          className="w-full h-full object-cover opacity-45"
        />
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_45%,rgba(212,168,83,0.12),rgba(9,9,11,0.92)_72%)]" />
      </div>

      {/* Top Spacer */}
      <div className="relative z-10 h-14" aria-hidden="true" />

      {/* Centered Emblem, Title & Progress */}
      <main className="relative z-10 max-w-lg w-full mx-auto px-6 flex flex-col items-center text-center space-y-8">
        {/* Rotating Geometric Gold Seal */}
        <div className="relative w-24 h-24 flex items-center justify-center">
          <svg
            viewBox="0 0 100 100"
            className="w-full h-full animate-[spin_9s_linear_infinite]"
            aria-hidden="true"
          >
            <circle
              cx="50"
              cy="50"
              r="45"
              fill="none"
              stroke="var(--gala-border)"
              strokeWidth="1"
            />
            <circle
              cx="50"
              cy="50"
              r="45"
              fill="none"
              stroke="var(--gala-accent)"
              strokeWidth="1.5"
              strokeDasharray="72 210"
              strokeLinecap="round"
            />
            <circle
              cx="50"
              cy="50"
              r="34"
              fill="none"
              stroke="var(--gala-accent)"
              strokeOpacity="0.35"
              strokeWidth="1"
              strokeDasharray="4 6"
            />
          </svg>
          <span className="absolute font-display text-lg font-semibold tracking-wider text-[var(--gala-accent)] tabular-nums">
            {copy.badge}
          </span>
        </div>

        {/* Dynamic Section / Launch Title */}
        <div className="space-y-3">
          <h1 className="font-display text-4xl sm:text-5xl font-semibold tracking-tight text-[var(--gala-text)]">
            {copy.headline}
          </h1>
          <p className="text-xs sm:text-sm text-[var(--gala-muted)] min-h-[1.25rem]">
            {stageLabel}
          </p>
        </div>

        {/* Smooth Gold Hairline Progress Track */}
        <div className="w-full max-w-xs space-y-2.5">
          <div className="h-[2px] w-full rounded-full bg-[var(--gala-border)] overflow-hidden">
            <div
              className="h-full w-full origin-left bg-[var(--gala-accent)] transition-transform duration-100 ease-out"
              style={{ transform: `scaleX(${progress / 100})` }}
            />
          </div>
          <div className="flex items-center justify-between text-[11px] font-mono tabular-nums text-[var(--gala-muted)]">
            <span>Class of 2026</span>
            <span className="text-[var(--gala-accent)]">{progress}%</span>
          </div>
        </div>
      </main>

      {/* Bottom Footer Note */}
      <footer className="relative z-10 pb-8 px-6 text-center text-xs text-[var(--gala-muted)]">
        <span>Asian School · 12th Grade Farewell</span>
        <span aria-hidden="true" className="mx-2">·</span>
        <span>{siteConfig.eventDate}</span>
      </footer>
    </div>
  );
}
