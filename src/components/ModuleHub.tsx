import { ArrowRight } from 'lucide-react';
import type { NavSection, SiteConfig } from '../types';
import type { SubNavigationTarget } from './Navbar';

interface ModuleHubProps {
  siteConfig: SiteConfig;
  onSelectModule: (section: NavSection, subTarget?: SubNavigationTarget) => void;
}

export function ModuleHub({ siteConfig, onSelectModule }: ModuleHubProps) {
  const modules: {
    key: string;
    section: Exclude<NavSection, 'hub'>;
    title: string;
    description: string;
    subTarget?: SubNavigationTarget;
  }[] = [
    {
      key: 'luminary',
      section: 'luminary',
      title: 'LUMINARY 2026',
      description: 'Who will win this year’s Luminary?',
      subTarget: { luminary: 'overview' },
    },
    {
      key: 'voting',
      section: 'voting',
      title: 'VOTING BOOTH',
      description: 'You have the honour to choose the honoured one.',
      subTarget: { voting: 'luminary' },
    },
    {
      key: 'memories',
      section: 'memories',
      title: 'MEMORIES',
      description:
        'The hallway laughs, quiet friendships, and moments we’ll hold onto long after the final bell.',
      subTarget: { memories: 'wall' },
    },
    {
      key: 'yearbook',
      section: 'memories',
      title: 'YEARBOOK',
      description:
        'Keep your favourite class stories, classmates’ notes, and your personal Class of 2026 edition in one place.',
      subTarget: { memories: 'yearbook' },
    },
  ];

  return (
    <div className="relative min-h-screen w-full flex flex-col justify-between overflow-x-hidden">

      {/* Main Centered Lockup + 2x2 Glass Action Grid */}
      <div className="relative z-10 flex-1 flex flex-col items-center justify-center px-6 sm:px-10 py-16 sm:py-20">
        <div className="max-w-4xl w-full mx-auto flex flex-col items-center text-center space-y-10">
          {/* Hero Wordmark */}
          <div className="space-y-4">
            <h1 className="font-display text-5xl sm:text-6xl lg:text-7xl font-semibold tracking-tight text-[var(--gala-text)] drop-shadow-[0_4px_24px_rgba(0,0,0,0.65)]">
              {siteConfig.eventTitle}
            </h1>

            <div className="flex items-center justify-center gap-4 text-[11px] sm:text-xs font-medium tracking-[0.28em] text-[var(--gala-text)]/80">
              <span className="h-px w-10 sm:w-14 bg-[var(--gala-text)]/35" aria-hidden="true" />
              <span className="uppercase">Class of 2026 · Asian School</span>
              <span className="h-px w-10 sm:w-14 bg-[var(--gala-text)]/35" aria-hidden="true" />
            </div>

            <p className="text-sm sm:text-base text-[var(--gala-text)]/80 max-w-xl mx-auto leading-relaxed pt-1">
              {siteConfig.subtitle}
            </p>
          </div>

          {/* 2x2 Translucent Glass Action Cards */}
          <div className="w-full grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-5 text-left">
            {modules.map((mod) => (
              <button
                key={mod.key}
                type="button"
                onClick={() => onSelectModule(mod.section, mod.subTarget)}
                className="group relative rounded-2xl border border-[#4169E1]/55 bg-gradient-to-br from-[#2563EB]/30 via-[#1E3A8A]/70 to-[#0F172A]/88 backdrop-blur-md p-6 sm:p-7 transition-all duration-200 hover:-translate-y-0.5 hover:border-[#60A5FA]/90 hover:from-[#2563EB]/42 hover:shadow-[0_20px_50px_rgba(37,99,235,0.32)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#60A5FA]"
              >
                <div className="flex items-center justify-between gap-4 mb-2.5">
                  <h2 className="text-base sm:text-lg font-semibold tracking-wide text-[var(--gala-text)]">
                    {mod.title}
                  </h2>
                  <ArrowRight
                    className="w-4 h-4 shrink-0 text-[#93C5FD] transition-transform duration-200 group-hover:translate-x-1"
                    aria-hidden="true"
                  />
                </div>
                <p className="text-xs sm:text-sm text-[var(--gala-text)]/78 leading-relaxed">
                  {mod.description}
                </p>
              </button>
            ))}
          </div>
        </div>
      </div>

    </div>
  );
}
