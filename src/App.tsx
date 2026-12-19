import { useCallback, useEffect, useState } from 'react';
import {
  collection,
  doc,
  limit,
  onSnapshot,
  query,
  where,
} from 'firebase/firestore';
import { ErrorBoundary } from './components/ErrorBoundary';
import {
  LaunchLoadingScreen,
  type LoadingTarget,
} from './components/LaunchLoadingScreen';
import { LaunchScreen } from './components/LaunchScreen';
import { LuminaryShowcase } from './components/LuminaryShowcase';
import { MemoriesSection } from './components/MemoriesSection';
import { ModuleHub } from './components/ModuleHub';
import { Navbar, type SubNavigationTarget } from './components/Navbar';
import { SchoolBackgroundSlideshow } from './components/SchoolBackgroundSlideshow';
import { VotingSection } from './components/VotingSection';
import { DEFAULT_SITE_CONFIG } from './constants/editorialData';
import { db, handleFirestoreError, OperationType } from './firebase';
import type {
  Candidate,
  GalaThemeId,
  LuminarySubSection,
  MemoriesSubSection,
  MemoryPost,
  NavSection,
  SiteConfig,
  StudyDestination,
  VotingSubSection,
} from './types';

const THEME_KEY = 'luminary_2026_theme';

function loadInitialTheme(): GalaThemeId {
  try {
    const saved = window.localStorage.getItem(THEME_KEY);
    if (
      saved === 'obsidian' ||
      saved === 'burgundy' ||
      saved === 'midnight' ||
      saved === 'emerald'
    ) {
      return saved;
    }
  } catch {
    // Ignore storage access errors
  }
  return 'obsidian';
}

function LuminaryApp() {
  const [launchPhase, setLaunchPhase] = useState<'prelaunch' | 'ready'>(
    'prelaunch'
  );
  const [loadingOverlay, setLoadingOverlay] = useState<{
    target: LoadingTarget;
    durationMs: number;
    key: number;
  } | null>(null);
  const [activeSection, setActiveSection] = useState<NavSection>('hub');
  const [luminaryPanel, setLuminaryPanel] = useState<LuminarySubSection | null>(
    null
  );
  const [, setVotingTab] = useState<VotingSubSection | null>(null);
  const [memoriesTab, setMemoriesTab] = useState<MemoriesSubSection | null>(null);
  const [theme, setTheme] = useState<GalaThemeId>(() => loadInitialTheme());

  // Firestore synced state
  const [siteConfig, setSiteConfig] = useState<SiteConfig>(DEFAULT_SITE_CONFIG);
  const [candidates, setCandidates] = useState<Candidate[]>([]);
  const [memories, setMemories] = useState<MemoryPost[]>([]);
  const [studyDestinations, setStudyDestinations] = useState<StudyDestination[]>([]);

  useEffect(() => {
    document.documentElement.dataset.galaTheme = theme;
    try {
      window.localStorage.setItem(THEME_KEY, theme);
    } catch {
      // Ignore storage access errors
    }
  }, [theme]);

  // 1. Site Config live listener
  useEffect(() => {
    const configRef = doc(db, 'site_config', 'luminary_2026');
    const unsubscribe = onSnapshot(
      configRef,
      (snapshot) => {
        if (snapshot.exists()) {
          const data = snapshot.data() as Partial<SiteConfig>;
          setSiteConfig({
            ...DEFAULT_SITE_CONFIG,
            ...data,
            venue: DEFAULT_SITE_CONFIG.venue,
            eventDate: DEFAULT_SITE_CONFIG.eventDate,
            ceremonyDateIso: DEFAULT_SITE_CONFIG.ceremonyDateIso,
            roundClosesIso: DEFAULT_SITE_CONFIG.roundClosesIso,
            subtitle: DEFAULT_SITE_CONFIG.subtitle,
          });
        } else {
          setSiteConfig(DEFAULT_SITE_CONFIG);
        }
      },
      (error) => {
        handleFirestoreError(error, OperationType.GET, 'site_config/luminary_2026');
      }
    );
    return unsubscribe;
  }, []);

  // 2. Approved Candidates live listener
  useEffect(() => {
    const q = query(
      collection(db, 'candidates'),
      where('approved', '==', true),
      limit(100)
    );
    const unsubscribe = onSnapshot(
      q,
      (snapshot) => {
        setCandidates(
          snapshot.docs.map((d) => ({
            id: d.id,
            ...(d.data() as Omit<Candidate, 'id'>),
          }))
        );
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, 'candidates');
      }
    );
    return unsubscribe;
  }, []);

  // 3. Approved Memories live listener
  useEffect(() => {
    const q = query(
      collection(db, 'memories'),
      where('approved', '==', true),
      limit(60)
    );
    const unsubscribe = onSnapshot(
      q,
      (snapshot) => {
        const list = snapshot.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<MemoryPost, 'id'>),
        }));
        list.sort((a, b) => {
          const aTime = a.createdAt?.toMillis?.() ?? 0;
          const bTime = b.createdAt?.toMillis?.() ?? 0;
          return bTime - aTime;
        });
        setMemories(list);
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, 'memories');
      }
    );
    return unsubscribe;
  }, []);

  // 4. Study Destinations live listener
  useEffect(() => {
    const q = query(
      collection(db, 'study_destinations'),
      where('studentCount', '>=', 0),
      limit(40)
    );
    const unsubscribe = onSnapshot(
      q,
      (snapshot) => {
        setStudyDestinations(
          snapshot.docs.map((d) => ({
            id: d.id,
            ...(d.data() as Omit<StudyDestination, 'id'>),
          }))
        );
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, 'study_destinations');
      }
    );
    return unsubscribe;
  }, []);

  const handleNavigate = (
    section: NavSection,
    subTarget?: SubNavigationTarget
  ) => {
    setActiveSection(section);
    if (subTarget?.luminary) {
      setLuminaryPanel(subTarget.luminary);
    } else if (section === 'luminary') {
      setLuminaryPanel('overview');
    }
    if (subTarget?.voting) {
      setVotingTab(subTarget.voting);
    }
    if (subTarget?.memories) {
      setMemoriesTab(subTarget.memories);
    }
    if (!subTarget?.luminary || subTarget.luminary === 'overview') {
      window.scrollTo({ top: 0, behavior: 'auto' });
    }
    setLoadingOverlay({
      target: section,
      durationMs: 1400,
      key: Date.now(),
    });
  };

  const handleOverlayComplete = useCallback(() => {
    setLoadingOverlay(null);
  }, []);

  if (launchPhase === 'prelaunch') {
    return (
      <LaunchScreen
        siteConfig={siteConfig}
        onLaunch={() => {
          setLaunchPhase('ready');
          setActiveSection('hub');
          setLoadingOverlay({
            target: 'launch',
            durationMs: 3000,
            key: Date.now(),
          });
        }}
      />
    );
  }

  return (
    <div className="relative min-h-screen bg-[var(--gala-bg)] text-[var(--gala-text)] flex flex-col">
      {/* Shared Full-Viewport Background Slideshow (photos used as backgrounds only) */}
      <div className="fixed inset-0 pointer-events-none z-0">
        <SchoolBackgroundSlideshow
          intervalMs={5000}
          imageOpacityClass={activeSection === 'hub' ? 'opacity-85' : 'opacity-28'}
          scrimClassName={
            activeSection === 'hub'
              ? 'bg-[radial-gradient(circle_at_50%_30%,rgba(9,9,11,0.22),rgba(9,9,11,0.58)_82%)]'
              : 'bg-gradient-to-b from-[var(--gala-bg)]/82 via-[var(--gala-bg)]/86 to-[var(--gala-bg)]/94'
          }
        />
      </div>

      {loadingOverlay && (
        <LaunchLoadingScreen
          key={loadingOverlay.key}
          siteConfig={siteConfig}
          target={loadingOverlay.target}
          durationMs={loadingOverlay.durationMs}
          onComplete={handleOverlayComplete}
        />
      )}

      <div className="relative z-10 flex-1 flex flex-col">
        <Navbar
          activeSection={activeSection}
          onNavigate={handleNavigate}
          theme={theme}
          onChangeTheme={setTheme}
          onReplayLaunch={() => {
            setLoadingOverlay(null);
            setLaunchPhase('prelaunch');
          }}
        />

        {siteConfig.announcement && activeSection !== 'hub' && (
          <div className="bg-[var(--gala-surface-elevated)]/90 backdrop-blur-sm border-b border-[var(--gala-accent)]/30 px-6 py-2.5 text-center text-xs text-[var(--gala-accent)]">
            {siteConfig.announcement}
          </div>
        )}

        <main className="flex-1">
          {activeSection === 'hub' && (
            <ModuleHub
              siteConfig={siteConfig}
              onSelectModule={handleNavigate}
            />
          )}

          {activeSection === 'luminary' && (
            <LuminaryShowcase
              siteConfig={siteConfig}
              theme={theme}
              onChangeTheme={setTheme}
              candidates={candidates}
              studyDestinations={studyDestinations}
              requestedPanel={luminaryPanel}
              onNavigate={handleNavigate}
              onReplayLaunch={() => setLaunchPhase('prelaunch')}
            />
          )}

          {activeSection === 'voting' && (
            <VotingSection siteConfig={siteConfig} candidates={candidates} />
          )}

          {activeSection === 'memories' && (
            <MemoriesSection
              siteConfig={siteConfig}
              memories={memories}
              candidates={candidates}
              requestedTab={memoriesTab}
            />
          )}
        </main>
      </div>
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <LuminaryApp />
    </ErrorBoundary>
  );
}
