import { useEffect, useState } from 'react';
import { ArrowRight } from 'lucide-react';
import type { SiteConfig } from '../types';
import { SchoolBackgroundSlideshow } from './SchoolBackgroundSlideshow';

interface LaunchScreenProps {
  siteConfig: SiteConfig;
  onLaunch: () => void;
}

interface CountdownParts {
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
  reached: boolean;
}

function computeCountdown(isoString: string): CountdownParts {
  const target = new Date(isoString).getTime();
  if (!Number.isFinite(target)) {
    return { days: 0, hours: 0, minutes: 0, seconds: 0, reached: false };
  }
  const diff = target - Date.now();
  if (diff <= 0) {
    return { days: 0, hours: 0, minutes: 0, seconds: 0, reached: true };
  }
  const days = Math.floor(diff / 86400000);
  const hours = Math.floor((diff % 86400000) / 3600000);
  const minutes = Math.floor((diff % 3600000) / 60000);
  const seconds = Math.floor((diff % 60000) / 1000);
  return { days, hours, minutes, seconds, reached: false };
}

export function LaunchScreen({ siteConfig, onLaunch }: LaunchScreenProps) {
  const [isLaunching, setIsLaunching] = useState(false);
  const [countdown, setCountdown] = useState<CountdownParts>(() =>
    computeCountdown(siteConfig.ceremonyDateIso)
  );

  useEffect(() => {
    setCountdown(computeCountdown(siteConfig.ceremonyDateIso));
    const timer = window.setInterval(() => {
      setCountdown(computeCountdown(siteConfig.ceremonyDateIso));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [siteConfig.ceremonyDateIso]);

  const handleLaunchClick = () => {
    setIsLaunching(true);
    window.setTimeout(() => {
      onLaunch();
    }, 180);
  };

  return (
    <div
      className={`fixed inset-0 z-50 bg-[var(--gala-bg)] text-[var(--gala-text)] flex flex-col justify-between overflow-y-auto transition-all duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] ${
        isLaunching ? 'opacity-0 scale-[1.015]' : 'opacity-100 scale-100'
      }`}
    >
      {/* Switching School Background Slideshow (5s crossfade) */}
      <SchoolBackgroundSlideshow
        intervalMs={5000}
        imageOpacityClass="opacity-50"
        scrimClassName="bg-gradient-to-t from-[var(--gala-bg)] via-[var(--gala-bg)]/75 to-[var(--gala-bg)]/65"
      />

      {/* Top Pre-Launch Header Line */}
      <header className="relative z-10 max-w-6xl w-full mx-auto px-6 sm:px-10 pt-8 flex items-center justify-between gap-6">
        <span className="font-display text-xl sm:text-2xl font-semibold tracking-tight text-[var(--gala-text)] whitespace-nowrap">
          {siteConfig.eventTitle}
        </span>
      </header>

      {/* Center Editorial Focal Anchor */}
      <main className="relative z-10 max-w-4xl w-full mx-auto px-6 sm:px-10 py-10 text-center flex flex-col items-center">
        <h1 className="font-display text-5xl sm:text-7xl lg:text-[5.5rem] font-semibold tracking-tight leading-[0.98] text-[var(--gala-text)] max-w-3xl mb-5">
          {siteConfig.eventTitle}
        </h1>

        <p className="text-base sm:text-lg text-[var(--gala-text)]/85 max-w-2xl leading-relaxed mb-8">
          {siteConfig.launchScreenMessage}
        </p>

        {/* Live Ceremony Countdown */}
        {!countdown.reached && (
          <div
            aria-label="Ceremony countdown"
            className="mb-8 flex items-center justify-center gap-6 sm:gap-10 py-3.5 px-6 rounded-2xl border border-[var(--gala-border)] bg-[var(--gala-surface)]/75 backdrop-blur-sm"
          >
            {[
              { value: countdown.days, label: 'Days' },
              { value: countdown.hours, label: 'Hours' },
              { value: countdown.minutes, label: 'Minutes' },
              { value: countdown.seconds, label: 'Seconds' },
            ].map((unit) => (
              <div key={unit.label} className="text-center min-w-[44px]">
                <p className="font-display text-2xl sm:text-3xl font-semibold tabular-nums text-[var(--gala-accent)]">
                  {String(unit.value).padStart(2, '0')}
                </p>
                <p className="text-[11px] text-[var(--gala-muted)] mt-0.5">
                  {unit.label}
                </p>
              </div>
            ))}
          </div>
        )}

        <button
          type="button"
          onClick={handleLaunchClick}
          disabled={isLaunching}
          className="group inline-flex items-center justify-center gap-3 px-8 py-4 rounded-xl bg-[var(--gala-accent)] text-[var(--gala-accent-ink)] font-semibold text-base tracking-tight hover:bg-[var(--gala-accent-hover)] active:scale-[0.99] transition-all duration-200 shadow-[0_12px_40px_rgba(212,168,83,0.22)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--gala-text)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--gala-bg)] whitespace-nowrap"
        >
          <span>Launch Farewell 2026</span>
          <ArrowRight
            className="w-4 h-4 transition-transform duration-200 group-hover:translate-x-1"
            aria-hidden="true"
          />
        </button>
      </main>

      {/* Bottom Event Details Strip (Unboxed Metadata) */}
      <footer className="relative z-10 max-w-6xl w-full mx-auto px-6 sm:px-10 pb-8 pt-6 border-t border-[var(--gala-border)] flex flex-col sm:flex-row items-center justify-between gap-3 text-xs sm:text-sm text-[var(--gala-muted)]">
        <div className="flex flex-wrap items-center justify-center gap-x-3 gap-y-1">
          <span>Farewell: {siteConfig.eventDate}</span>
          <span aria-hidden="true">·</span>
          <span>{siteConfig.venue}</span>
        </div>
        <div className="flex items-center gap-3">
          <span>Voting: Jan 1, 2027</span>
          <span aria-hidden="true">·</span>
          <span>Memories &amp; Keepsakes</span>
        </div>
      </footer>
    </div>
  );
}
