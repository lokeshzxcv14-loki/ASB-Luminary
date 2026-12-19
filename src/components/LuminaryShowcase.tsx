import { useEffect, useRef } from 'react';
import { ArrowLeft, ArrowRight, Palette } from 'lucide-react';
import {
  EVENING_PROGRAMME,
  GALA_THEMES,
  LUMINARY_TITLES,
  PHASE_LABELS,
} from '../constants/editorialData';
import type {
  Candidate,
  GalaThemeId,
  LuminarySubSection,
  NavSection,
  SiteConfig,
  StudyDestination,
} from '../types';
import { CandidateDirectory } from './CandidateDirectory';
import { ClassKeepsakeHub } from './ClassKeepsakeHub';
import type { SubNavigationTarget } from './Navbar';

interface LuminaryShowcaseProps {
  siteConfig: SiteConfig;
  theme: GalaThemeId;
  onChangeTheme: (nextTheme: GalaThemeId) => void;
  candidates: Candidate[];
  studyDestinations: StudyDestination[];
  requestedPanel?: LuminarySubSection | null;
  onNavigate: (section: NavSection, subTarget?: SubNavigationTarget) => void;
  onReplayLaunch: () => void;
}

export function LuminaryShowcase({
  siteConfig,
  theme,
  onChangeTheme,
  candidates,
  studyDestinations,
  requestedPanel,
  onNavigate,
  onReplayLaunch,
}: LuminaryShowcaseProps) {
  const detailSectionRef = useRef<HTMLElement | null>(null);

  const activeSubView =
    requestedPanel && requestedPanel !== 'overview' ? requestedPanel : null;

  useEffect(() => {
    if (!activeSubView) return;
    window.setTimeout(() => {
      detailSectionRef.current?.scrollIntoView({
        behavior: 'smooth',
        block: 'start',
      });
    }, 60);
  }, [activeSubView]);

  const winners = candidates.filter((c) => c.isWinner);
  const activePhase = PHASE_LABELS[siteConfig.phase] ?? PHASE_LABELS[2];

  return (
    <div className="max-w-7xl mx-auto px-6 py-12 lg:py-16 space-y-14">
      {/* 1. Clean Hero Section over Full-Screen Background */}
      <section className="max-w-3xl space-y-8 py-2">
        <div className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <p className="text-xs font-medium tracking-widest text-[var(--gala-accent)]">
              Class of 2026 · {siteConfig.eventDate}
            </p>

            {/* Compact Theme Palette Selector */}
            <div className="inline-flex items-center gap-2">
              <Palette
                className="w-3.5 h-3.5 text-[var(--gala-muted)]"
                aria-hidden="true"
              />
              <select
                value={theme}
                onChange={(e) => onChangeTheme(e.target.value as GalaThemeId)}
                aria-label="Choose gala colour theme"
                className="bg-[var(--gala-surface)]/90 backdrop-blur-sm border border-[var(--gala-border)] rounded-lg px-2.5 py-1 text-xs text-[var(--gala-text)] focus:outline-none focus:border-[var(--gala-accent)]"
              >
                {GALA_THEMES.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <h1 className="font-display text-5xl sm:text-6xl lg:text-[4.5rem] font-semibold tracking-tight leading-[1.02] text-[var(--gala-text)] drop-shadow-[0_4px_24px_rgba(0,0,0,0.55)]">
            {siteConfig.eventTitle}
          </h1>

          <p className="text-base sm:text-lg text-[var(--gala-text)]/80 leading-relaxed max-w-2xl">
            {siteConfig.subtitle}
          </p>
        </div>

        <div className="space-y-6">
          <div className="flex flex-wrap items-center gap-5">
            <button
              type="button"
              onClick={() => onNavigate('voting', { voting: 'luminary' })}
              className="group inline-flex items-center gap-2.5 px-6 py-3 rounded-lg bg-[var(--gala-accent)] text-[var(--gala-accent-ink)] text-sm font-semibold hover:bg-[var(--gala-accent-hover)] transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--gala-text)]"
            >
              <span>Open Voting Booth</span>
              <ArrowRight
                className="w-4 h-4 transition-transform duration-200 group-hover:translate-x-0.5"
                aria-hidden="true"
              />
            </button>
            <button
              type="button"
              onClick={() => onNavigate('memories', { memories: 'wall' })}
              className="text-sm font-medium text-[var(--gala-text)] hover:text-[var(--gala-accent)] underline underline-offset-4 decoration-white/25 hover:decoration-[var(--gala-accent)] transition-colors whitespace-nowrap shrink-0 py-2"
            >
              Memories &amp; Yearbook
            </button>
          </div>

          {siteConfig.phase >= 4 && winners.length > 0 && (
            <div className="rounded-xl border border-[var(--gala-accent)]/50 bg-[var(--gala-surface)]/85 backdrop-blur-md p-4 flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="text-xs font-mono text-[var(--gala-accent)]">
                  Official Class of 2026 Laureates
                </p>
                <p className="font-display text-xl font-semibold text-[var(--gala-text)]">
                  {winners.map((w) => w.name).join(' & ')}
                </p>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('voting', { voting: 'luminary' })}
                className="text-xs font-medium text-[var(--gala-accent)] hover:underline"
              >
                View Honours →
              </button>
            </div>
          )}
        </div>
      </section>

      {/* 2. Clean Schedule & Venue Strip */}
      <section
        aria-label="Event schedule and venue"
        className="grid grid-cols-1 sm:grid-cols-3 border-y border-[var(--gala-border)] divide-y sm:divide-y-0 sm:divide-x divide-[var(--gala-border)]"
      >
        <div className="py-5 sm:pr-6 space-y-1">
          <p className="text-xs text-[var(--gala-muted)]">Voting Date</p>
          <p className="text-sm sm:text-base font-medium text-[var(--gala-text)]">
            Friday, January 1, 2027
          </p>
        </div>
        <div className="py-5 sm:px-6 space-y-1">
          <p className="text-xs text-[var(--gala-muted)]">Farewell Date &amp; Time</p>
          <p className="text-sm sm:text-base font-medium text-[var(--gala-text)]">
            {siteConfig.eventDate}
          </p>
        </div>
        <div className="py-5 sm:pl-6 space-y-1">
          <p className="text-xs text-[var(--gala-muted)]">Venue</p>
          <p className="text-sm sm:text-base font-medium text-[var(--gala-text)]">
            {siteConfig.venue}
          </p>
        </div>
      </section>

      {/* 3. Luminary 2026 Honours & Titles */}
      <section aria-label="Luminary 2026 titles" className="space-y-6">
        <div className="space-y-1.5">
          <p className="text-xs font-mono uppercase tracking-[0.22em] text-[var(--gala-accent)]">
            Class of 2026 Honours
          </p>
          <h2 className="font-display text-3xl sm:text-4xl font-semibold tracking-tight text-[var(--gala-text)]">
            Luminary 2026 Titles
          </h2>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {LUMINARY_TITLES.map((item) => (
            <div
              key={item.title}
              className="rounded-xl border border-[var(--gala-border)] bg-[var(--gala-surface)]/80 backdrop-blur-sm p-5 space-y-2 hover:border-[var(--gala-accent)]/55 transition-colors"
            >
              <span className="font-mono text-xs text-[var(--gala-accent)] tabular-nums">
                {item.index}.
              </span>
              <h3 className="font-display text-2xl font-semibold text-[var(--gala-text)]">
                {item.title}
              </h3>
              <p className="text-xs text-[var(--gala-muted)] leading-relaxed">
                {item.description}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* 3. Focused Sub-View ONLY when chosen from the Navigation Menu Drawer */}
      {activeSubView && (
        <section
          ref={detailSectionRef}
          aria-label="Selected Luminary section"
          className="rounded-2xl border border-[var(--gala-border)] bg-[var(--gala-surface)] p-6 sm:p-8 space-y-6"
        >
          <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-[var(--gala-border)]">
            <div>
              <h2 className="font-display text-3xl font-semibold text-[var(--gala-text)]">
                {activeSubView === 'roadmap' && 'Ceremony Roadmap'}
                {activeSubView === 'candidates' && 'Luminary Candidate Directory'}
                {activeSubView === 'programme' && 'Ceremony Programme'}
                {activeSubView === 'keepsakes' &&
                  'Destinations, Then & Now & Certificate'}
              </h2>
              <p className="text-xs text-[var(--gala-muted)] mt-1">
                {activeSubView === 'roadmap' &&
                  `Active: Stage ${siteConfig.phase} · ${activePhase.name}`}
                {activeSubView === 'candidates' &&
                  `${candidates.length || 12} Candidates · Spotlight, Watchlist & Compare`}
                {activeSubView === 'programme' && '8:00 AM – 1:00 PM · 5 Chapters'}
                {activeSubView === 'keepsakes' && 'Interactive Class Keepsake Tools'}
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('luminary', { luminary: 'overview' })}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--gala-accent)] hover:underline whitespace-nowrap"
            >
              <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Back to Overview</span>
            </button>
          </div>

          {activeSubView === 'roadmap' && (
            <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
              {[1, 2, 3, 4, 5].map((stageNum) => {
                const info = PHASE_LABELS[stageNum];
                const isCurrent = siteConfig.phase === stageNum;
                const isPast = siteConfig.phase > stageNum;
                return (
                  <div
                    key={stageNum}
                    className={`rounded-xl border p-4 space-y-2 ${
                      isCurrent
                        ? 'border-[var(--gala-accent)] bg-[var(--gala-surface-elevated)]'
                        : 'border-[var(--gala-border)] bg-[var(--gala-bg)]'
                    }`}
                  >
                    <div className="flex items-center justify-between text-xs font-mono tabular-nums">
                      <span className="text-[var(--gala-accent)]">0{stageNum}.</span>
                      <span className="text-[var(--gala-muted)]">
                        {isCurrent ? 'Active' : isPast ? 'Done' : 'Upcoming'}
                      </span>
                    </div>
                    <h3 className="text-sm font-semibold text-[var(--gala-text)]">
                      {info.name}
                    </h3>
                    <p className="text-xs text-[var(--gala-muted)] leading-relaxed">
                      {info.summary}
                    </p>
                  </div>
                );
              })}
            </div>
          )}

          {activeSubView === 'candidates' && (
            <CandidateDirectory
              candidates={candidates}
              phase={siteConfig.phase}
              onNavigate={(sec) => onNavigate(sec)}
            />
          )}

          {activeSubView === 'programme' && (
            <div className="divide-y divide-[var(--gala-border)]">
              {EVENING_PROGRAMME.map((item) => (
                <div
                  key={item.index}
                  className="py-5 grid grid-cols-1 sm:grid-cols-12 gap-3 sm:gap-6 items-baseline"
                >
                  <div className="sm:col-span-3 flex items-baseline gap-3">
                    <span className="font-mono text-xs text-[var(--gala-accent)] tabular-nums">
                      {item.index}
                    </span>
                    <span className="font-mono text-sm text-[var(--gala-text)] tabular-nums">
                      {item.time}
                    </span>
                  </div>
                  <div className="sm:col-span-9 space-y-1">
                    <h3 className="text-base font-semibold text-[var(--gala-text)]">
                      {item.title}
                    </h3>
                    <p className="text-sm text-[var(--gala-muted)] leading-relaxed">
                      {item.detail}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}

          {activeSubView === 'keepsakes' && (
            <ClassKeepsakeHub
              siteConfig={siteConfig}
              studyDestinations={studyDestinations}
            />
          )}
        </section>
      )}

      {/* Quiet Editorial Footer */}
      <footer className="pt-8 border-t border-[var(--gala-border)] flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-[var(--gala-muted)]">
        <div className="flex items-center gap-3">
          <span className="font-display text-base text-[var(--gala-text)]">
            Luminary 2026
          </span>
          <span aria-hidden="true">·</span>
          <span>Asian School Class of 2026</span>
        </div>
        <div className="flex items-center gap-6">
          <button
            type="button"
            onClick={onReplayLaunch}
            className="hover:text-[var(--gala-text)] transition-colors whitespace-nowrap"
          >
            View Pre-Launch Screen
          </button>
        </div>
      </footer>
    </div>
  );
}
