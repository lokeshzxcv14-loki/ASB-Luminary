import { useEffect, useState } from 'react';
import { ChevronDown, ChevronRight, Palette, X } from 'lucide-react';
import { GALA_THEMES } from '../constants/editorialData';
import type {
  GalaThemeId,
  LuminarySubSection,
  MemoriesSubSection,
  NavSection,
  VotingSubSection,
} from '../types';

export interface SubNavigationTarget {
  luminary?: LuminarySubSection;
  voting?: VotingSubSection;
  memories?: MemoriesSubSection;
}

interface NavbarProps {
  activeSection: NavSection;
  onNavigate: (section: NavSection, subTarget?: SubNavigationTarget) => void;
  theme: GalaThemeId;
  onChangeTheme: (nextTheme: GalaThemeId) => void;
  onReplayLaunch: () => void;
}

interface DropdownOption {
  label: string;
  subTarget: SubNavigationTarget;
}

interface DrawerModuleConfig {
  id: Exclude<NavSection, 'hub'>;
  number: string;
  label: string;
  borderTint: string;
  options: DropdownOption[];
}

const DRAWER_MODULES: DrawerModuleConfig[] = [
  {
    id: 'luminary',
    number: '1.',
    label: 'Luminary 2026',
    borderTint: 'hover:border-[var(--gala-accent)]/60',
    options: [
      { label: 'Overview & Schedule', subTarget: { luminary: 'overview' } },
      { label: 'Ceremony Roadmap (5 Stages)', subTarget: { luminary: 'roadmap' } },
      { label: 'Candidates Directory', subTarget: { luminary: 'candidates' } },
      { label: 'Ceremony Programme', subTarget: { luminary: 'programme' } },
      { label: 'Destinations & Keepsakes', subTarget: { luminary: 'keepsakes' } },
    ],
  },
  {
    id: 'voting',
    number: '2.',
    label: 'Voting Booth',
    borderTint: 'hover:border-[var(--gala-accent)]/60',
    options: [],
  },
  {
    id: 'memories',
    number: '3.',
    label: 'Memories & Yearbook',
    borderTint: 'hover:border-[var(--gala-accent)]/60',
    options: [
      { label: 'Class Memory Wall', subTarget: { memories: 'wall' } },
      { label: 'Handwritten Autographs', subTarget: { memories: 'autographs' } },
      { label: 'Letter to 2032', subTarget: { memories: 'capsule' } },
      { label: 'Personal Yearbook Builder', subTarget: { memories: 'yearbook' } },
    ],
  },
];

export function Navbar({
  activeSection,
  onNavigate,
  theme,
  onChangeTheme,
  onReplayLaunch,
}: NavbarProps) {
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [expandedGroup, setExpandedGroup] = useState<
    Exclude<NavSection, 'hub'> | null
  >('luminary');

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setDrawerOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const handleSelect = (
    section: NavSection,
    subTarget?: SubNavigationTarget
  ) => {
    onNavigate(section, subTarget);
    setDrawerOpen(false);
  };

  const toggleGroup = (id: Exclude<NavSection, 'hub'>) => {
    setExpandedGroup((prev) => (prev === id ? null : id));
  };

  const activeThemeMeta =
    GALA_THEMES.find((t) => t.id === theme) ?? GALA_THEMES[0];

  const cycleTheme = () => {
    const idx = GALA_THEMES.findIndex((t) => t.id === theme);
    const next = GALA_THEMES[(idx + 1) % GALA_THEMES.length];
    onChangeTheme(next.id);
  };

  return (
    <>
      {/* Left-Edge Docked Vertical MENU Tab (visible on Hub and sub-pages when drawer closed) */}
      {!drawerOpen && (
        <button
          type="button"
          onClick={() => setDrawerOpen(true)}
          aria-label="Open navigation menu"
          aria-expanded={drawerOpen}
          className="fixed left-0 top-1/2 -translate-y-1/2 z-40 flex flex-col items-center gap-1.5 px-2 py-4 rounded-r-xl border border-l-0 border-[var(--gala-accent)]/45 bg-[var(--gala-surface)]/85 backdrop-blur-md text-[var(--gala-text)] hover:border-[var(--gala-accent)] hover:text-[var(--gala-accent)] shadow-[0_10px_30px_rgba(0,0,0,0.45)] transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--gala-accent)]"
        >
          <span
            className="text-[11px] font-semibold tracking-[0.22em] uppercase"
            style={{ writingMode: 'vertical-rl', transform: 'rotate(180deg)' }}
          >
            Menu
          </span>
          <ChevronRight className="w-3.5 h-3.5 text-[var(--gala-accent)]" aria-hidden="true" />
        </button>
      )}

      {/* Clean Single-Line Top Bar ONLY inside inner sections (keeps Hub ultra-clean) */}
      {activeSection !== 'hub' && (
        <header className="sticky top-0 z-30 bg-[var(--gala-bg)]/90 backdrop-blur-md border-b border-[var(--gala-border)]">
          <div className="max-w-7xl mx-auto px-6 h-14 flex items-center justify-between gap-8">
            {/* Zone 1: Brand Wordmark returning to Hub */}
            <button
              type="button"
              onClick={() => handleSelect('hub')}
              className="font-display text-2xl font-semibold tracking-tight text-[var(--gala-text)] hover:text-[var(--gala-accent)] transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--gala-accent)] rounded"
            >
              Luminary 2026
            </button>

            {/* Zone 2: Clean 4 Single-Line Text Nav Links */}
            <nav
              className="hidden md:flex items-center gap-7 text-sm font-medium"
              aria-label="Primary navigation"
            >
              {(
                [
                  { id: 'hub', label: 'Home' },
                  { id: 'luminary', label: 'Luminary 2026' },
                  { id: 'voting', label: 'Voting' },
                  { id: 'memories', label: 'Memories' },
                ] as const
              ).map((item) => {
                const isActive = activeSection === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleSelect(item.id)}
                    className={`relative py-1 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--gala-accent)] rounded ${
                      isActive
                        ? 'text-[var(--gala-text)]'
                        : 'text-[var(--gala-muted)] hover:text-[var(--gala-text)]'
                    }`}
                  >
                    {item.label}
                    <span
                      className={`absolute left-0 right-0 -bottom-0.5 h-px bg-[var(--gala-accent)] transition-opacity duration-200 ${
                        isActive ? 'opacity-100' : 'opacity-0'
                      }`}
                    />
                  </button>
                );
              })}
            </nav>

          </div>
        </header>
      )}

      {/* Slide-Out Frosted Left Drawer with Expandable Dropdown Menu Sections */}
      {drawerOpen && (
        <div
          className="fixed inset-0 z-50 flex"
          role="dialog"
          aria-modal="true"
          aria-label="Luminary 2026 navigation drawer"
        >
          {/* Blurred Frosted Backdrop */}
          <div
            onClick={() => setDrawerOpen(false)}
            className="fixed inset-0 bg-black/55 backdrop-blur-md transition-opacity"
          />

          {/* Sidebar Drawer Panel */}
          <aside className="relative z-10 w-[290px] sm:w-[310px] h-full bg-gradient-to-b from-[var(--gala-bg)] via-[var(--gala-surface)] to-[var(--gala-surface-elevated)] border-r border-[var(--gala-border)] flex flex-col justify-between p-4 overflow-y-auto shadow-[24px_0_70px_rgba(0,0,0,0.7)]">
            <div className="space-y-4">
              {/* Top Row: Brand + Close */}
              <div className="flex items-center justify-between gap-3 px-1 pb-2">
                <div>
                  <p className="font-display text-2xl font-semibold leading-none text-[var(--gala-text)]">
                    Luminary 2026
                  </p>
                  <p className="text-[10px] tracking-[0.2em] uppercase text-[var(--gala-muted)] mt-1">
                    Asian School · Class of 2026
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => setDrawerOpen(false)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[var(--gala-border)] bg-[var(--gala-surface-elevated)] text-xs font-medium text-[var(--gala-text)] hover:border-[var(--gala-accent)] hover:text-[var(--gala-accent)] transition-colors whitespace-nowrap shrink-0"
                >
                  <X className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Close</span>
                </button>
              </div>

              {/* Primary Home Item */}
              <button
                type="button"
                onClick={() => handleSelect('hub')}
                className={`w-full text-left px-4 py-3 rounded-xl border text-xs sm:text-sm font-semibold transition-all ${
                  activeSection === 'hub'
                    ? 'border-[var(--gala-accent)] bg-[var(--gala-accent)]/12 text-[var(--gala-text)] shadow-[0_0_0_1px_rgba(212,168,83,0.2)]'
                    : 'border-[var(--gala-border)] bg-[var(--gala-bg)]/60 text-[var(--gala-text)]/90 hover:border-[var(--gala-accent)]/60'
                }`}
              >
                Home
              </button>

              {/* Numbered Module Cards with Expandable Dropdown Sub-Menus */}
              <div className="space-y-2">
                {DRAWER_MODULES.map((mod) => {
                  const isActive = activeSection === mod.id;
                  const isExpanded = expandedGroup === mod.id;
                  return (
                    <div
                      key={mod.id}
                      className={`rounded-xl border transition-colors overflow-hidden ${
                        isActive
                          ? 'border-[var(--gala-accent)]/70 bg-[var(--gala-bg)]/85'
                          : `border-[var(--gala-border)] bg-[var(--gala-bg)]/55 ${mod.borderTint}`
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <button
                          type="button"
                          onClick={() => handleSelect(mod.id)}
                          className="flex-1 text-left px-4 py-2.5 text-xs sm:text-sm font-medium text-[var(--gala-text)] hover:text-[var(--gala-accent)] transition-colors flex items-center gap-2"
                        >
                          <span className="font-mono text-xs text-[var(--gala-accent)]">
                            {mod.number}
                          </span>
                          <span>{mod.label}</span>
                        </button>
                        {mod.options.length > 0 && (
                          <button
                            type="button"
                            onClick={() => toggleGroup(mod.id)}
                            aria-expanded={isExpanded}
                            aria-label={`Toggle ${mod.label} submenu`}
                            className="px-3 py-2.5 text-[var(--gala-muted)] hover:text-[var(--gala-accent)] transition-colors"
                          >
                            <ChevronDown
                              className={`w-3.5 h-3.5 transition-transform duration-200 ${
                                isExpanded ? 'rotate-180 text-[var(--gala-accent)]' : ''
                              }`}
                              aria-hidden="true"
                            />
                          </button>
                        )}
                      </div>

                      {mod.options.length > 0 && isExpanded && (
                        <div className="px-3 pb-2.5 pt-1 border-t border-[var(--gala-border)]/70 space-y-0.5 bg-[var(--gala-surface)]/50">
                          {mod.options.map((opt) => (
                            <button
                              key={opt.label}
                              type="button"
                              onClick={() => handleSelect(mod.id, opt.subTarget)}
                              className="w-full text-left px-3 py-1.5 rounded-lg text-xs text-[var(--gala-muted)] hover:text-[var(--gala-accent)] hover:bg-white/[0.04] transition-colors"
                            >
                              {opt.label}
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                  );
                })}

              </div>

              {/* Hairline Divider */}
              <div className="border-t border-[var(--gala-border)] my-3" />

              {/* Secondary Quick Actions (Mirroring bottom drawer cards in reference) */}
              <div className="space-y-2">
                <button
                  type="button"
                  onClick={() => handleSelect('luminary', { luminary: 'programme' })}
                  className="w-full text-left px-4 py-2.5 rounded-xl border border-[var(--gala-border)] bg-[var(--gala-bg)]/45 text-xs sm:text-sm font-medium text-[var(--gala-text)]/90 hover:border-[var(--gala-accent)]/55 hover:text-[var(--gala-accent)] transition-colors"
                >
                  Ceremony Programme &amp; Schedule
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setDrawerOpen(false);
                    onReplayLaunch();
                  }}
                  className="w-full text-left px-4 py-2.5 rounded-xl border border-[var(--gala-border)] bg-[var(--gala-bg)]/45 text-xs sm:text-sm font-medium text-[var(--gala-text)]/90 hover:border-[var(--gala-accent)]/55 hover:text-[var(--gala-accent)] transition-colors"
                >
                  View Pre-Launch Screen
                </button>
              </div>
            </div>

            {/* Bottom Gala Theme Control (Mirroring bottom bar in reference) */}
            <div className="pt-4 mt-4 border-t border-[var(--gala-border)] flex items-center justify-between gap-3">
              <span className="text-xs text-[var(--gala-muted)]">Gala Theme:</span>
              <button
                type="button"
                onClick={cycleTheme}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[var(--gala-border)] bg-[var(--gala-surface-elevated)] text-xs font-medium text-[var(--gala-accent)] hover:border-[var(--gala-accent)] transition-colors whitespace-nowrap"
                title="Click to switch gala theme"
              >
                <Palette className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{activeThemeMeta.label}</span>
              </button>
            </div>
          </aside>
        </div>
      )}
    </>
  );
}
