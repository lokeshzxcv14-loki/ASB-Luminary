import { useMemo, useState } from 'react';
import {
  Bookmark,
  GitCompareArrows,
  Search,
  Shuffle,
  Sparkles,
  X,
} from 'lucide-react';
import { STARTER_CANDIDATES_SEED } from '../constants/editorialData';
import type { Candidate, Division, NavSection } from '../types';

interface CandidateDirectoryProps {
  candidates: Candidate[];
  phase: number;
  onNavigate: (section: NavSection) => void;
}

const WATCHLIST_KEY = 'luminary_2026_watchlist';

function loadWatchlist(): string[] {
  try {
    const raw = window.localStorage.getItem(WATCHLIST_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    return Array.isArray(parsed) ? (parsed as string[]) : [];
  } catch {
    return [];
  }
}

export function CandidateDirectory({
  candidates,
  phase,
  onNavigate,
}: CandidateDirectoryProps) {
  const [divisionFilter, setDivisionFilter] = useState<'all' | Division>('all');
  const [sectionFilter, setSectionFilter] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [sortMode, setSortMode] = useState<'shuffled' | 'az'>('shuffled');
  const [shuffleSeed, setShuffleSeed] = useState(1);
  const [watchlistOnly, setWatchlistOnly] = useState(false);
  const [watchlist, setWatchlist] = useState<string[]>(() => loadWatchlist());
  const [spotlight, setSpotlight] = useState<Candidate | null>(null);
  const [compareIds, setCompareIds] = useState<string[]>([]);
  const [compareOpen, setCompareOpen] = useState(false);

  const isPreviewMode = candidates.length === 0;

  const normalizedCandidates: Candidate[] = useMemo(() => {
    if (candidates.length > 0) {
      return candidates.filter((c) => c.approved);
    }
    return STARTER_CANDIDATES_SEED.map((s) => ({
      ...s,
      approved: true,
      isWinner: false,
      studentVotesR1: 0,
      teacherVotesR1: 0,
      studentVotesFinal: 0,
      teacherVotesFinal: 0,
    }));
  }, [candidates]);

  const sectionsList = useMemo(() => {
    const unique = new Set(normalizedCandidates.map((c) => c.section));
    return Array.from(unique).sort();
  }, [normalizedCandidates]);

  const filteredCandidates = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = normalizedCandidates.filter((c) => {
      if (divisionFilter !== 'all' && c.division !== divisionFilter) return false;
      if (sectionFilter !== 'all' && c.section !== sectionFilter) return false;
      if (watchlistOnly && !watchlist.includes(c.id)) return false;
      if (!q) return true;
      return (
        c.name.toLowerCase().includes(q) ||
        c.club.toLowerCase().includes(q) ||
        c.tagline.toLowerCase().includes(q) ||
        c.section.toLowerCase().includes(q)
      );
    });

    if (sortMode === 'az') {
      return [...list].sort((a, b) => a.name.localeCompare(b.name));
    }
    return [...list].sort((a, b) => {
      const hash = (str: string) => {
        let h = shuffleSeed * 31;
        for (let i = 0; i < str.length; i += 1) {
          h = (h * 33 + str.charCodeAt(i)) % 99991;
        }
        return h;
      };
      return hash(a.id) - hash(b.id);
    });
  }, [
    normalizedCandidates,
    divisionFilter,
    sectionFilter,
    watchlistOnly,
    watchlist,
    searchQuery,
    sortMode,
    shuffleSeed,
  ]);

  const toggleWatchlist = (id: string) => {
    const next = watchlist.includes(id)
      ? watchlist.filter((item) => item !== id)
      : [...watchlist, id];
    setWatchlist(next);
    try {
      window.localStorage.setItem(WATCHLIST_KEY, JSON.stringify(next));
    } catch {
      // Ignore storage quota errors
    }
  };

  const toggleCompare = (id: string) => {
    setCompareIds((prev) => {
      if (prev.includes(id)) return prev.filter((item) => item !== id);
      if (prev.length >= 2) return [prev[1], id];
      return [...prev, id];
    });
  };

  const comparedCandidates = useMemo(
    () =>
      compareIds
        .map((id) => normalizedCandidates.find((c) => c.id === id))
        .filter((c): c is Candidate => Boolean(c)),
    [compareIds, normalizedCandidates]
  );

  return (
    <section className="space-y-8" aria-label="Luminary 2026 Candidate Directory">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div className="space-y-2 max-w-2xl">
          <p className="text-xs font-medium tracking-widest text-[var(--gala-accent)]">
            Class of 2026 Showcase{isPreviewMode ? ' · Preview Slate' : ''}
          </p>
          <h2 className="font-display text-3xl sm:text-4xl font-semibold text-[var(--gala-text)]">
            Luminary Award Candidates
          </h2>
          <p className="text-sm text-[var(--gala-muted)] leading-relaxed">
            Explore senior introductions, save favourites to your private watchlist, or compare any two classmates side by side.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => setWatchlistOnly((prev) => !prev)}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border text-xs font-medium transition-colors whitespace-nowrap ${
              watchlistOnly
                ? 'border-[var(--gala-accent)] bg-[var(--gala-accent)] text-[var(--gala-accent-ink)]'
                : 'border-[var(--gala-border)] bg-[var(--gala-surface)] text-[var(--gala-text)] hover:border-[var(--gala-accent)]'
            }`}
          >
            <Bookmark className="w-3.5 h-3.5" aria-hidden="true" />
            <span className="tabular-nums">Watchlist ({watchlist.length})</span>
          </button>

          {compareIds.length > 0 && (
            <button
              type="button"
              onClick={() => setCompareOpen((prev) => !prev)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[var(--gala-accent)] text-[var(--gala-accent-ink)] text-xs font-semibold hover:bg-[var(--gala-accent-hover)] transition-colors whitespace-nowrap"
            >
              <GitCompareArrows className="w-3.5 h-3.5" aria-hidden="true" />
              <span className="tabular-nums">
                Compare ({compareIds.length}/2)
              </span>
            </button>
          )}

          <button
            type="button"
            onClick={() => onNavigate('voting')}
            className="px-4 py-2 rounded-lg border border-[var(--gala-accent)]/60 text-xs font-semibold text-[var(--gala-accent)] hover:bg-[var(--gala-accent)] hover:text-[var(--gala-accent-ink)] transition-colors whitespace-nowrap"
          >
            Open Voting Booth →
          </button>
        </div>
      </div>

      {/* Filters & Sort Toolbar */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-2 border-b border-[var(--gala-border)]">
        <div className="flex flex-wrap items-center gap-2">
          {(
            [
              { id: 'all', label: `All (${normalizedCandidates.length})` },
              { id: 'female', label: 'Female Division' },
              { id: 'male', label: 'Male Division' },
            ] as { id: 'all' | Division; label: string }[]
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setDivisionFilter(tab.id)}
              className={`px-3.5 py-2 text-xs font-medium rounded-lg transition-colors whitespace-nowrap ${
                divisionFilter === tab.id
                  ? 'bg-[var(--gala-accent)] text-[var(--gala-accent-ink)]'
                  : 'bg-[var(--gala-surface)] text-[var(--gala-muted)] hover:text-[var(--gala-text)] border border-[var(--gala-border)]'
              }`}
            >
              {tab.label}
            </button>
          ))}

          <select
            value={sectionFilter}
            onChange={(e) => setSectionFilter(e.target.value)}
            aria-label="Filter by section"
            className="px-3 py-2 rounded-lg bg-[var(--gala-surface)] border border-[var(--gala-border)] text-xs text-[var(--gala-text)] focus:outline-none focus:border-[var(--gala-accent)]"
          >
            <option value="all">All Sections</option>
            {sectionsList.map((sec) => (
              <option key={sec} value={sec}>
                {sec}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={() => {
              if (sortMode === 'shuffled') {
                setShuffleSeed((s) => s + 1);
              } else {
                setSortMode('shuffled');
              }
            }}
            className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border text-xs transition-colors whitespace-nowrap ${
              sortMode === 'shuffled'
                ? 'border-[var(--gala-accent)]/60 text-[var(--gala-accent)] bg-[var(--gala-surface)]'
                : 'border-[var(--gala-border)] text-[var(--gala-muted)] bg-[var(--gala-surface)] hover:text-[var(--gala-text)]'
            }`}
          >
            <Shuffle className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Shuffled</span>
          </button>

          <button
            type="button"
            onClick={() => setSortMode('az')}
            className={`px-3 py-2 rounded-lg border text-xs transition-colors whitespace-nowrap ${
              sortMode === 'az'
                ? 'border-[var(--gala-accent)]/60 text-[var(--gala-accent)] bg-[var(--gala-surface)]'
                : 'border-[var(--gala-border)] text-[var(--gala-muted)] bg-[var(--gala-surface)] hover:text-[var(--gala-text)]'
            }`}
          >
            Name A–Z
          </button>
        </div>

        <div className="relative w-full lg:w-64 shrink-0">
          <Search
            className="w-4 h-4 text-[var(--gala-muted)] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
            aria-hidden="true"
          />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search candidate or club..."
            aria-label="Search candidates"
            className="w-full pl-9 pr-3 py-2 rounded-lg bg-[var(--gala-surface)] border border-[var(--gala-border)] text-xs sm:text-sm text-[var(--gala-text)] placeholder:text-[var(--gala-muted)]/60 focus:outline-none focus:border-[var(--gala-accent)]"
          />
        </div>
      </div>

      {/* Compare Two Panel */}
      {compareOpen && comparedCandidates.length > 0 && (
        <div className="rounded-2xl border border-[var(--gala-accent)]/40 bg-[var(--gala-surface)] p-6 space-y-5">
          <div className="flex items-center justify-between gap-4 border-b border-[var(--gala-border)] pb-3">
            <div className="flex items-center gap-2 text-sm font-semibold text-[var(--gala-text)]">
              <GitCompareArrows className="w-4 h-4 text-[var(--gala-accent)]" aria-hidden="true" />
              <span>Side-by-Side Candidate Comparison</span>
            </div>
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => {
                  setCompareIds([]);
                  setCompareOpen(false);
                }}
                className="text-xs text-[var(--gala-muted)] hover:text-[var(--gala-text)]"
              >
                Clear
              </button>
              <button
                type="button"
                onClick={() => setCompareOpen(false)}
                className="p-1 text-[var(--gala-muted)] hover:text-[var(--gala-text)]"
                aria-label="Close comparison drawer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {comparedCandidates.map((cand) => (
              <div
                key={cand.id}
                className="rounded-xl border border-[var(--gala-border)] bg-[var(--gala-bg)] p-5 space-y-3"
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h3 className="font-display text-2xl font-semibold text-[var(--gala-text)]">
                      {cand.name}
                    </h3>
                    <p className="text-xs text-[var(--gala-accent)]">
                      {cand.section} ·{' '}
                      {cand.division === 'female' ? 'Female Division' : 'Male Division'} ·{' '}
                      {cand.club}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => toggleCompare(cand.id)}
                    className="text-xs text-[var(--gala-muted)] hover:text-[var(--gala-text)]"
                  >
                    Remove
                  </button>
                </div>
                <p className="text-sm font-medium text-[var(--gala-text)]">
                  “{cand.tagline}”
                </p>
                <p className="text-xs sm:text-sm text-[var(--gala-muted)] leading-relaxed">
                  {cand.bio}
                </p>
              </div>
            ))}
            {comparedCandidates.length === 1 && (
              <div className="rounded-xl border border-dashed border-[var(--gala-border)] p-5 flex items-center justify-center text-xs text-[var(--gala-muted)]">
                Select a second candidate below to compare side by side.
              </div>
            )}
          </div>
        </div>
      )}

      {/* Candidate Grid */}
      {filteredCandidates.length === 0 ? (
        <div className="rounded-2xl border border-[var(--gala-border)] bg-[var(--gala-surface)] p-10 text-center space-y-2">
          <p className="font-display text-2xl text-[var(--gala-text)]">
            No candidates match these filters
          </p>
          <p className="text-sm text-[var(--gala-muted)]">
            Reset search or division filters to view the full Class of 2026 roster.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {filteredCandidates.map((cand) => {
            const isSaved = watchlist.includes(cand.id);
            const isCompared = compareIds.includes(cand.id);

            return (
              <article
                key={cand.id}
                className="rounded-2xl border border-[var(--gala-border)] bg-[var(--gala-surface)] p-6 flex flex-col justify-between gap-5 hover:border-[var(--gala-accent)]/50 transition-colors"
              >
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <div className="flex flex-wrap items-center gap-1.5 text-xs text-[var(--gala-accent)]">
                        <span>{cand.section}</span>
                        <span aria-hidden="true">·</span>
                        <span>
                          {cand.division === 'female' ? 'Female' : 'Male'}
                        </span>
                        {phase >= 3 && cand.isFinalist && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span>Finalist</span>
                          </>
                        )}
                        {cand.isWinner && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="font-semibold">Laureate</span>
                          </>
                        )}
                      </div>
                      <button
                        type="button"
                        onClick={() => setSpotlight(cand)}
                        className="text-left mt-1 block focus-visible:outline-none group"
                      >
                        <h3 className="font-display text-2xl font-semibold text-[var(--gala-text)] group-hover:text-[var(--gala-accent)] transition-colors">
                          {cand.name}
                        </h3>
                      </button>
                      <p className="text-xs text-[var(--gala-muted)] mt-0.5">
                        {cand.club}
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() => toggleWatchlist(cand.id)}
                      aria-label={
                        isSaved
                          ? `Remove ${cand.name} from watchlist`
                          : `Save ${cand.name} to watchlist`
                      }
                      className={`p-2 rounded-lg border transition-colors shrink-0 ${
                        isSaved
                          ? 'border-[var(--gala-accent)] bg-[var(--gala-accent)]/15 text-[var(--gala-accent)]'
                          : 'border-[var(--gala-border)] text-[var(--gala-muted)] hover:text-[var(--gala-text)]'
                      }`}
                    >
                      <Bookmark
                        className={`w-3.5 h-3.5 ${isSaved ? 'fill-current' : ''}`}
                        aria-hidden="true"
                      />
                    </button>
                  </div>

                  <p className="text-sm font-medium text-[var(--gala-text)]/90">
                    “{cand.tagline}”
                  </p>
                  <p className="text-xs sm:text-sm text-[var(--gala-muted)] line-clamp-3 leading-relaxed">
                    {cand.bio}
                  </p>
                </div>

                <div className="pt-3 border-t border-[var(--gala-border)] flex items-center justify-between gap-3">
                  <button
                    type="button"
                    onClick={() => setSpotlight(cand)}
                    className="text-xs font-medium text-[var(--gala-accent)] hover:underline underline-offset-4"
                  >
                    Read Full Intro
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      toggleCompare(cand.id);
                      if (!isCompared && compareIds.length >= 1) {
                        setCompareOpen(true);
                      }
                    }}
                    className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs transition-colors ${
                      isCompared
                        ? 'bg-[var(--gala-accent)] text-[var(--gala-accent-ink)] font-semibold'
                        : 'border border-[var(--gala-border)] text-[var(--gala-muted)] hover:text-[var(--gala-text)]'
                    }`}
                  >
                    <GitCompareArrows className="w-3 h-3" aria-hidden="true" />
                    <span>{isCompared ? 'Selected' : 'Compare'}</span>
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Candidate Spotlight Modal */}
      {spotlight && (
        <div
          className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4 sm:p-6"
          role="dialog"
          aria-modal="true"
          aria-label={spotlight.name}
          onClick={() => setSpotlight(null)}
        >
          <div
            className="max-w-xl w-full rounded-2xl border border-[var(--gala-border)] bg-[var(--gala-surface)] p-6 sm:p-8 space-y-5"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4 border-b border-[var(--gala-border)] pb-4">
              <div>
                <p className="text-xs text-[var(--gala-accent)]">
                  {spotlight.section} ·{' '}
                  {spotlight.division === 'female' ? 'Female Division' : 'Male Division'} ·{' '}
                  {spotlight.club}
                </p>
                <h3 className="font-display text-3xl sm:text-4xl font-semibold text-[var(--gala-text)] mt-1">
                  {spotlight.name}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setSpotlight(null)}
                className="p-2 rounded-lg text-[var(--gala-muted)] hover:text-[var(--gala-text)]"
                aria-label="Close candidate spotlight"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <blockquote className="font-display text-xl italic text-[var(--gala-accent)]">
              “{spotlight.tagline}”
            </blockquote>

            <p className="text-sm sm:text-base text-[var(--gala-text)]/90 leading-relaxed">
              {spotlight.bio}
            </p>

            <div className="pt-3 border-t border-[var(--gala-border)] flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => toggleWatchlist(spotlight.id)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-[var(--gala-border)] text-xs font-medium text-[var(--gala-text)] hover:border-[var(--gala-accent)]"
                >
                  <Bookmark className="w-3.5 h-3.5 text-[var(--gala-accent)]" aria-hidden="true" />
                  <span>
                    {watchlist.includes(spotlight.id) ? 'Saved in Watchlist' : 'Save to Watchlist'}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    toggleCompare(spotlight.id);
                    setCompareOpen(true);
                    setSpotlight(null);
                  }}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-[var(--gala-border)] text-xs font-medium text-[var(--gala-muted)] hover:text-[var(--gala-text)]"
                >
                  <GitCompareArrows className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Compare</span>
                </button>
              </div>
              <button
                type="button"
                onClick={() => {
                  setSpotlight(null);
                  onNavigate('voting');
                }}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[var(--gala-accent)] text-[var(--gala-accent-ink)] text-xs font-semibold hover:bg-[var(--gala-accent-hover)]"
              >
                <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Vote in Ballot Booth</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
