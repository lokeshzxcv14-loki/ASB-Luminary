import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import {
  BookOpen,
  Download,
  Flag,
  Heart,
  Hourglass,
  PenTool,
  Play,
  Plus,
  RotateCcw,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import { doc, increment, serverTimestamp, setDoc, updateDoc } from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../firebase';
import {
  GALA_THEMES,
  MEMORY_CATEGORIES,
  MEMORY_PHOTO_OPTIONS,
  STARTER_CANDIDATES_SEED,
} from '../constants/editorialData';
import {
  FIELD_LIMITS,
  type Candidate,
  type GalaThemeId,
  type MemoriesSubSection,
  type MemoryCategory,
  type MemoryPhotoKey,
  type MemoryPost,
  type SiteConfig,
} from '../types';
import { ResilientImage } from './ResilientImage';

interface MemoriesSectionProps {
  siteConfig: SiteConfig;
  memories: MemoryPost[];
  candidates: Candidate[];
  requestedTab?: MemoriesSubSection | null;
}

type StudioTab = 'wall' | 'autographs' | 'capsule' | 'yearbook';

interface StrokePoint {
  x: number;
  y: number;
}

interface StoredAutograph {
  id: string;
  author: string;
  inkColor: string;
  strokes: StrokePoint[][];
  inkDataUrl: string;
  createdAtIso: string;
}

interface StoredCapsule {
  body: string;
  sealedAtIso: string;
  unlocksIso: string;
}

const HEARTED_KEY = 'luminary_2026_hearted_memories';
const REPORTED_KEY = 'luminary_2026_reported_memories';
const AUTOGRAPHS_KEY = 'luminary_2026_autographs';
const CAPSULE_KEY = 'luminary_2026_time_capsule';

function loadStringArray(key: string): string[] {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    return Array.isArray(parsed) ? (parsed as string[]) : [];
  } catch {
    return [];
  }
}

function loadAutographs(): StoredAutograph[] {
  try {
    const raw = window.localStorage.getItem(AUTOGRAPHS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    return Array.isArray(parsed) ? (parsed as StoredAutograph[]) : [];
  } catch {
    return [];
  }
}

function loadCapsule(): StoredCapsule | null {
  try {
    const raw = window.localStorage.getItem(CAPSULE_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as StoredCapsule;
  } catch {
    return null;
  }
}

export function MemoriesSection({
  siteConfig,
  memories,
  candidates,
  requestedTab,
}: MemoriesSectionProps) {
  const [studioTab, setStudioTab] = useState<StudioTab>('wall');

  useEffect(() => {
    if (requestedTab) {
      setStudioTab(requestedTab);
    }
  }, [requestedTab]);

  // --- TAB 1: Memory Wall ---
  const [activeCategory, setActiveCategory] = useState<'all' | MemoryCategory>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [composerOpen, setComposerOpen] = useState(false);
  const [lightboxMemory, setLightboxMemory] = useState<MemoryPost | null>(null);
  const [reportingMemory, setReportingMemory] = useState<MemoryPost | null>(null);
  const [reportReason, setReportReason] = useState('');
  const [heartedIds, setHeartedIds] = useState<string[]>(() =>
    loadStringArray(HEARTED_KEY)
  );
  const [reportedIds, setReportedIds] = useState<string[]>(() =>
    loadStringArray(REPORTED_KEY)
  );

  // Composer form
  const [authorName, setAuthorName] = useState('');
  const [section, setSection] = useState('');
  const [category, setCategory] = useState<MemoryCategory>('Senior Year');
  const [title, setTitle] = useState('');
  const [story, setStory] = useState('');
  const [quote, setQuote] = useState('');
  const [photoKey, setPhotoKey] = useState<MemoryPhotoKey>('courtyard');
  const [formError, setFormError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitNotice, setSubmitNotice] = useState<string | null>(null);

  // --- TAB 2: Autograph Book ---
  const [autographs, setAutographs] = useState<StoredAutograph[]>(() =>
    loadAutographs()
  );
  const [autoAuthor, setAutoAuthor] = useState('');
  const [inkColor, setInkColor] = useState('#D4A853');
  const inkCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const strokesRef = useRef<StrokePoint[][]>([]);
  const currentStrokeRef = useRef<StrokePoint[]>([]);
  const drawingRef = useRef(false);
  const [replayTarget, setReplayTarget] = useState<StoredAutograph | null>(null);
  const replayCanvasRef = useRef<HTMLCanvasElement | null>(null);

  // --- TAB 3: Letter to 2032 Time Capsule ---
  const [capsule, setCapsule] = useState<StoredCapsule | null>(() => loadCapsule());
  const [capsuleDraft, setCapsuleDraft] = useState('');

  // --- TAB 4: Personal Yearbook Builder ---
  const [ybTheme, setYbTheme] = useState<GalaThemeId>('obsidian');
  const [ybOwner, setYbOwner] = useState('');
  const [ybIncludeRoster, setYbIncludeRoster] = useState(true);
  const [ybIncludeMemories, setYbIncludeMemories] = useState(true);
  const [ybIncludeAutographs, setYbIncludeAutographs] = useState(true);
  const [ybExcludedIds, setYbExcludedIds] = useState<string[]>([]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setLightboxMemory(null);
        setReportingMemory(null);
        setReplayTarget(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  // Initialize Autograph canvas stroke style
  useEffect(() => {
    if (studioTab !== 'autographs') return;
    const canvas = inkCanvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;
    ctx.strokeStyle = inkColor;
    ctx.lineWidth = 2.6;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
  }, [studioTab, inkColor]);

  // Animate Ink Replay when replayTarget changes
  useEffect(() => {
    if (!replayTarget) return;
    const canvas = replayCanvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;

    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.strokeStyle = replayTarget.inkColor || '#D4A853';
    ctx.lineWidth = 2.6;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    const flatSegments: { start: StrokePoint; end: StrokePoint }[] = [];
    for (const stroke of replayTarget.strokes) {
      for (let i = 1; i < stroke.length; i += 1) {
        flatSegments.push({ start: stroke[i - 1], end: stroke[i] });
      }
    }

    let idx = 0;
    let rafId = 0;
    const step = () => {
      const batchSize = 2;
      for (let b = 0; b < batchSize && idx < flatSegments.length; b += 1) {
        const seg = flatSegments[idx];
        ctx.beginPath();
        ctx.moveTo(seg.start.x, seg.start.y);
        ctx.lineTo(seg.end.x, seg.end.y);
        ctx.stroke();
        idx += 1;
      }
      if (idx < flatSegments.length) {
        rafId = window.requestAnimationFrame(step);
      }
    };
    rafId = window.requestAnimationFrame(step);
    return () => window.cancelAnimationFrame(rafId);
  }, [replayTarget]);

  const filteredMemories = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return memories.filter((mem) => {
      if (!mem.approved) return false;
      if (activeCategory !== 'all' && mem.category !== activeCategory) return false;
      if (!q) return true;
      return (
        mem.title.toLowerCase().includes(q) ||
        mem.authorName.toLowerCase().includes(q) ||
        mem.story.toLowerCase().includes(q) ||
        mem.section.toLowerCase().includes(q)
      );
    });
  }, [memories, activeCategory, searchQuery]);

  const getPhotoMeta = (key: MemoryPhotoKey) =>
    MEMORY_PHOTO_OPTIONS.find((opt) => opt.key === key);

  const handleHeart = async (memory: MemoryPost) => {
    if (heartedIds.includes(memory.id)) return;
    const nextIds = [...heartedIds, memory.id];
    setHeartedIds(nextIds);
    try {
      window.localStorage.setItem(HEARTED_KEY, JSON.stringify(nextIds));
    } catch {
      // Ignore storage failures
    }

    try {
      await updateDoc(doc(db, 'memories', memory.id), {
        heartsCount: increment(1),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `memories/${memory.id}`);
    }
  };

  const handleSubmitReport = async (event: FormEvent) => {
    event.preventDefault();
    if (!reportingMemory) return;
    const reason = reportReason.trim();
    if (reason.length < 3 || reason.length > FIELD_LIMITS.REPORT_REASON_MAX) {
      setSubmitNotice('Please enter at least 3 characters describing the concern.');
      return;
    }

    try {
      await updateDoc(doc(db, 'memories', reportingMemory.id), {
        reportCount: increment(1),
        reportReason: reason,
      });
      const nextReported = [...reportedIds, reportingMemory.id];
      setReportedIds(nextReported);
      try {
        window.localStorage.setItem(REPORTED_KEY, JSON.stringify(nextReported));
      } catch {
        // Ignore
      }
      setReportingMemory(null);
      setReportReason('');
      setSubmitNotice(
        'Removal request flagged for Farewell Committee review.'
      );
    } catch (error) {
      handleFirestoreError(
        error,
        OperationType.UPDATE,
        `memories/${reportingMemory.id}`
      );
    }
  };

  const handleSubmitMemory = async (event: FormEvent) => {
    event.preventDefault();
    setFormError(null);
    setSubmitNotice(null);

    const trimmedAuthor = authorName.trim();
    const trimmedSection = section.trim();
    const trimmedTitle = title.trim();
    const trimmedStory = story.trim();
    const trimmedQuote = quote.trim();

    if (
      trimmedAuthor.length < 2 ||
      trimmedAuthor.length > FIELD_LIMITS.MEMORY_AUTHOR_MAX
    ) {
      setFormError(`Please enter your name (2–${FIELD_LIMITS.MEMORY_AUTHOR_MAX} characters).`);
      return;
    }
    if (
      trimmedSection.length < 1 ||
      trimmedSection.length > FIELD_LIMITS.MEMORY_SECTION_MAX
    ) {
      setFormError('Please enter your section (e.g. 12-B Commerce).');
      return;
    }
    if (
      trimmedTitle.length < 3 ||
      trimmedTitle.length > FIELD_LIMITS.MEMORY_TITLE_MAX
    ) {
      setFormError(`Memory title must be 3–${FIELD_LIMITS.MEMORY_TITLE_MAX} characters.`);
      return;
    }
    if (
      trimmedStory.length < FIELD_LIMITS.MEMORY_STORY_MIN ||
      trimmedStory.length > FIELD_LIMITS.MEMORY_STORY_MAX
    ) {
      setFormError(
        `Memory story must be ${FIELD_LIMITS.MEMORY_STORY_MIN}–${FIELD_LIMITS.MEMORY_STORY_MAX} characters.`
      );
      return;
    }
    if (trimmedQuote.length > FIELD_LIMITS.MEMORY_QUOTE_MAX) {
      setFormError(`Quote must be at most ${FIELD_LIMITS.MEMORY_QUOTE_MAX} characters.`);
      return;
    }

    setIsSubmitting(true);
    const memoryId = `mem_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;

    try {
      await setDoc(doc(db, 'memories', memoryId), {
        authorName: trimmedAuthor,
        section: trimmedSection,
        category,
        title: trimmedTitle,
        story: trimmedStory,
        quote: trimmedQuote,
        photoKey,
        approved: true,
        featured: false,
        heartsCount: 0,
        reportCount: 0,
        reportReason: '',
        createdAt: serverTimestamp(),
      });

      setAuthorName('');
      setSection('');
      setTitle('');
      setStory('');
      setQuote('');
      setComposerOpen(false);
      setSubmitNotice('Your memory has been added to the Class of 2026 Wall.');
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, `memories/${memoryId}`);
    } finally {
      setIsSubmitting(false);
    }
  };

  // --- Autograph Ink Handlers ---
  const getInkPoint = (e: React.PointerEvent<HTMLCanvasElement>): StrokePoint => {
    const canvas = inkCanvasRef.current!;
    const rect = canvas.getBoundingClientRect();
    return {
      x: (e.clientX - rect.left) * (canvas.width / rect.width),
      y: (e.clientY - rect.top) * (canvas.height / rect.height),
    };
  };

  const handleInkDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = inkCanvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;
    drawingRef.current = true;
    canvas.setPointerCapture(e.pointerId);
    const pt = getInkPoint(e);
    currentStrokeRef.current = [pt];
    ctx.strokeStyle = inkColor;
    ctx.beginPath();
    ctx.moveTo(pt.x, pt.y);
  };

  const handleInkMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!drawingRef.current) return;
    const ctx = inkCanvasRef.current?.getContext('2d');
    if (!ctx) return;
    const pt = getInkPoint(e);
    currentStrokeRef.current.push(pt);
    ctx.lineTo(pt.x, pt.y);
    ctx.stroke();
  };

  const handleInkUp = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!drawingRef.current) return;
    drawingRef.current = false;
    if (currentStrokeRef.current.length > 0) {
      strokesRef.current.push(currentStrokeRef.current);
      currentStrokeRef.current = [];
    }
    try {
      inkCanvasRef.current?.releasePointerCapture(e.pointerId);
    } catch {
      // Ignore
    }
  };

  const handleClearInk = () => {
    const canvas = inkCanvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    strokesRef.current = [];
    currentStrokeRef.current = [];
  };

  const handleSaveAutograph = (e: FormEvent) => {
    e.preventDefault();
    const canvas = inkCanvasRef.current;
    if (!canvas || strokesRef.current.length === 0) {
      setSubmitNotice('Draw a signature or short message on the pad first.');
      return;
    }
    const author = autoAuthor.trim() || 'Classmate 2026';
    const entry: StoredAutograph = {
      id: `auto_${Date.now()}`,
      author,
      inkColor,
      strokes: strokesRef.current,
      inkDataUrl: canvas.toDataURL('image/png'),
      createdAtIso: new Date().toISOString(),
    };
    const next = [entry, ...autographs];
    setAutographs(next);
    try {
      window.localStorage.setItem(AUTOGRAPHS_KEY, JSON.stringify(next));
    } catch {
      // Ignore storage limits
    }
    setAutoAuthor('');
    handleClearInk();
    setSubmitNotice(`Saved autograph from ${author} to your keepsake book.`);
  };

  const handleDeleteAutograph = (id: string) => {
    const next = autographs.filter((a) => a.id !== id);
    setAutographs(next);
    try {
      window.localStorage.setItem(AUTOGRAPHS_KEY, JSON.stringify(next));
    } catch {
      // Ignore
    }
  };

  // --- Time Capsule Handlers ---
  const handleSealCapsule = (e: FormEvent) => {
    e.preventDefault();
    if (capsuleDraft.trim().length < 5) return;
    const sealed: StoredCapsule = {
      body: capsuleDraft.trim(),
      sealedAtIso: new Date().toISOString(),
      unlocksIso: '2032-01-01T00:00:00',
    };
    setCapsule(sealed);
    setCapsuleDraft('');
    try {
      window.localStorage.setItem(CAPSULE_KEY, JSON.stringify(sealed));
    } catch {
      // Ignore
    }
  };

  // --- Personal Yearbook Data & Export ---
  const ybRoster = useMemo(() => {
    const list =
      candidates.length > 0
        ? candidates.filter((c) => c.approved)
        : STARTER_CANDIDATES_SEED.map((s) => ({
            ...s,
            approved: true,
            isWinner: false,
            studentVotesR1: 0,
            teacherVotesR1: 0,
            studentVotesFinal: 0,
            teacherVotesFinal: 0,
          }));
    return list;
  }, [candidates]);

  const toggleYbExclude = (id: string) => {
    setYbExcludedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleDownloadYearbook = () => {
    const esc = (str: string) =>
      str.replace(/[<>&"]/g, (ch) => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', '"': '&quot;' }[ch] || ch));

    const includedRoster = ybRoster.filter((c) => !ybExcludedIds.includes(c.id));
    const includedMemories = memories.filter(
      (m) => m.approved && !ybExcludedIds.includes(m.id)
    );

    const themeColors: Record<GalaThemeId, { bg: string; card: string; accent: string }> = {
      obsidian: { bg: '#09090B', card: '#131316', accent: '#D4A853' },
      burgundy: { bg: '#12070C', card: '#1D0D15', accent: '#E2B35E' },
      midnight: { bg: '#090814', card: '#131124', accent: '#DFB562' },
      emerald: { bg: '#06110E', card: '#0D1E19', accent: '#D7AE5E' },
    };
    const palette = themeColors[ybTheme];

    const html = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8" />
<title>Class of 2026 Personal Yearbook${ybOwner ? ` — ${esc(ybOwner)}` : ''}</title>
<style>
  body { margin: 0; padding: 40px 24px; background: ${palette.bg}; color: #F5F2EB; font-family: Georgia, serif; }
  .wrap { max-width: 900px; margin: 0 auto; }
  .cover { border: 2px solid ${palette.accent}; padding: 48px; background: ${palette.card}; text-align: center; margin-bottom: 40px; }
  .kicker { font-family: sans-serif; font-size: 12px; letter-spacing: 0.2em; text-transform: uppercase; color: ${palette.accent}; }
  h1 { font-size: 46px; margin: 12px 0; }
  h2 { font-size: 28px; color: ${palette.accent}; border-bottom: 1px solid rgba(255,255,255,0.14); padding-bottom: 8px; margin-top: 40px; }
  .grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(260px, 1fr)); gap: 16px; }
  .card { background: ${palette.card}; border: 1px solid rgba(255,255,255,0.12); padding: 18px; border-radius: 10px; }
  .meta { font-family: sans-serif; font-size: 12px; color: ${palette.accent}; margin-bottom: 6px; }
  .body { font-family: sans-serif; font-size: 13px; line-height: 1.55; color: #D5D1C8; }
  img.ink { max-width: 100%; height: 90px; object-fit: contain; display: block; margin-bottom: 8px; }
  @media print { body { background: #fff; color: #111; } .card, .cover { background: #fff; color: #111; border-color: #999; } .body { color: #333; } }
</style>
</head>
<body>
  <div class="wrap">
    <div class="cover">
      <p class="kicker">Class of 2026 Keepsake Edition</p>
      <h1>${esc(siteConfig.eventTitle)} Yearbook</h1>
      <p class="body">${ybOwner ? `Prepared for <strong>${esc(ybOwner)}</strong> · ` : ''}${esc(siteConfig.eventDate)} · ${esc(siteConfig.venue)}</p>
    </div>
    ${
      ybIncludeRoster
        ? `<h2>Classmates &amp; Luminary Roster (${includedRoster.length})</h2><div class="grid">${includedRoster
            .map(
              (c) =>
                `<div class="card"><div class="meta">${esc(c.section)} · ${esc(c.club)}</div><h3 style="margin:0 0 6px">${esc(c.name)}</h3><p class="body">“${esc(c.tagline)}”</p></div>`
            )
            .join('')}</div>`
        : ''
    }
    ${
      ybIncludeMemories
        ? `<h2>Memories Wall (${includedMemories.length})</h2><div class="grid">${includedMemories
            .map(
              (m) =>
                `<div class="card"><div class="meta">${esc(m.category)} · ${esc(m.authorName)} (${esc(m.section)})</div><h3 style="margin:0 0 6px">${esc(m.title)}</h3><p class="body">${esc(m.story)}</p></div>`
            )
            .join('')}</div>`
        : ''
    }
    ${
      ybIncludeAutographs && autographs.length > 0
        ? `<h2>Handwritten Autographs (${autographs.length})</h2><div class="grid">${autographs
            .map(
              (a) =>
                `<div class="card"><img class="ink" src="${a.inkDataUrl}" alt="Autograph" /><div class="meta">Signed by ${esc(a.author)}</div></div>`
            )
            .join('')}</div>`
        : ''
    }
  </div>
</body>
</html>`;

    const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `luminary_2026_personal_yearbook.html`;
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="max-w-7xl mx-auto px-6 py-12 lg:py-16 space-y-10">
      {/* Header Row */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 pb-8 border-b border-[var(--gala-border)]">
        <div className="space-y-3 max-w-2xl">
          <p className="text-xs font-medium tracking-widest text-[var(--gala-accent)]">
            Class of 2026 Archive &amp; Keepsakes
          </p>
          <h1 className="font-display text-4xl sm:text-5xl font-semibold tracking-tight text-[var(--gala-text)]">
            Memories, Autographs &amp; Yearbook
          </h1>
          <p className="text-sm sm:text-base text-[var(--gala-muted)] leading-relaxed">
            Share corridor stories, collect handwritten classmate autographs, seal a letter to 2032, and compile your personal Class of 2026 yearbook.
          </p>
        </div>

        {studioTab === 'wall' && (
          <button
            type="button"
            disabled={!siteConfig.memoriesOpen}
            onClick={() => setComposerOpen((prev) => !prev)}
            className={`inline-flex items-center gap-2 px-5 py-3 rounded-lg text-sm font-semibold transition-colors whitespace-nowrap shrink-0 ${
              siteConfig.memoriesOpen
                ? 'bg-[var(--gala-accent)] text-[var(--gala-accent-ink)] hover:bg-[var(--gala-accent-hover)]'
                : 'bg-white/10 text-[var(--gala-muted)] cursor-not-allowed'
            }`}
          >
            <Plus className="w-4 h-4" aria-hidden="true" />
            <span>{siteConfig.memoriesOpen ? 'Share a Memory' : 'Submissions Closed'}</span>
          </button>
        )}
      </div>

      {/* Studio Sub-Navigation */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1">
        {(
          [
            { id: 'wall', label: `Memory Wall (${memories.filter((m) => m.approved).length})`, icon: Heart },
            { id: 'autographs', label: `Autograph Book (${autographs.length})`, icon: PenTool },
            { id: 'capsule', label: 'Letter to 2032', icon: Hourglass },
            { id: 'yearbook', label: 'Personal Yearbook', icon: BookOpen },
          ] as const
        ).map((tab) => {
          const Icon = tab.icon;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setStudioTab(tab.id)}
              className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-lg text-xs sm:text-sm font-medium transition-colors whitespace-nowrap shrink-0 ${
                studioTab === tab.id
                  ? 'bg-[var(--gala-accent)] text-[var(--gala-accent-ink)]'
                  : 'bg-[var(--gala-surface)] text-[var(--gala-muted)] hover:text-[var(--gala-text)] border border-[var(--gala-border)]'
              }`}
            >
              <Icon className="w-4 h-4" aria-hidden="true" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {submitNotice && (
        <div
          role="status"
          className="p-4 rounded-xl border border-[var(--gala-accent)]/40 bg-[var(--gala-accent)]/10 text-sm text-[var(--gala-text)] flex items-center justify-between gap-4"
        >
          <span>{submitNotice}</span>
          <button
            type="button"
            onClick={() => setSubmitNotice(null)}
            className="text-xs text-[var(--gala-muted)] hover:text-[var(--gala-text)]"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* TAB 1: MEMORY WALL */}
      {studioTab === 'wall' && (
        <div className="space-y-8">
          {composerOpen && (
            <form
              onSubmit={(e) => void handleSubmitMemory(e)}
              className="rounded-2xl border border-[var(--gala-border)] bg-[var(--gala-surface)] p-6 sm:p-8 space-y-6"
            >
              <div className="flex items-center justify-between gap-4 border-b border-[var(--gala-border)] pb-4">
                <div>
                  <h2 className="font-display text-2xl font-semibold text-[var(--gala-text)]">
                    Add to the Batch Memory Wall
                  </h2>
                  <p className="text-xs text-[var(--gala-muted)] mt-1">
                    Submissions appear live for classmates and can be included in personal yearbooks.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setComposerOpen(false)}
                  className="p-2 rounded-lg text-[var(--gala-muted)] hover:text-[var(--gala-text)]"
                  aria-label="Close memory composer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {formError && (
                <div className="p-3.5 rounded-lg border border-red-500/40 bg-red-500/10 text-xs sm:text-sm text-red-200">
                  {formError}
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <label className="block space-y-1.5">
                  <span className="text-xs font-medium text-[var(--gala-muted)]">Your Name</span>
                  <input
                    type="text"
                    required
                    maxLength={FIELD_LIMITS.MEMORY_AUTHOR_MAX}
                    value={authorName}
                    onChange={(e) => setAuthorName(e.target.value)}
                    placeholder="e.g. Riya Sharma"
                    className="w-full px-3.5 py-2.5 rounded-lg bg-[var(--gala-bg)] border border-[var(--gala-border)] text-sm text-[var(--gala-text)]"
                  />
                </label>

                <label className="block space-y-1.5">
                  <span className="text-xs font-medium text-[var(--gala-muted)]">Class &amp; Section</span>
                  <input
                    type="text"
                    required
                    maxLength={FIELD_LIMITS.MEMORY_SECTION_MAX}
                    value={section}
                    onChange={(e) => setSection(e.target.value)}
                    placeholder="e.g. 12-B Commerce"
                    className="w-full px-3.5 py-2.5 rounded-lg bg-[var(--gala-bg)] border border-[var(--gala-border)] text-sm text-[var(--gala-text)]"
                  />
                </label>

                <label className="block space-y-1.5">
                  <span className="text-xs font-medium text-[var(--gala-muted)]">Chapter Category</span>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value as MemoryCategory)}
                    className="w-full px-3.5 py-2.5 rounded-lg bg-[var(--gala-bg)] border border-[var(--gala-border)] text-sm text-[var(--gala-text)]"
                  >
                    {MEMORY_CATEGORIES.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>
                </label>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <label className="block space-y-1.5">
                  <span className="text-xs font-medium text-[var(--gala-muted)]">Memory Title</span>
                  <input
                    type="text"
                    required
                    maxLength={FIELD_LIMITS.MEMORY_TITLE_MAX}
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="e.g. Midnight rehearsals before Annual Day"
                    className="w-full px-3.5 py-2.5 rounded-lg bg-[var(--gala-bg)] border border-[var(--gala-border)] text-sm text-[var(--gala-text)]"
                  />
                </label>

                <label className="block space-y-1.5">
                  <span className="text-xs font-medium text-[var(--gala-muted)]">Parting Quote (Optional)</span>
                  <input
                    type="text"
                    maxLength={FIELD_LIMITS.MEMORY_QUOTE_MAX}
                    value={quote}
                    onChange={(e) => setQuote(e.target.value)}
                    placeholder="e.g. Here’s to the corridors that knew our names."
                    className="w-full px-3.5 py-2.5 rounded-lg bg-[var(--gala-bg)] border border-[var(--gala-border)] text-sm text-[var(--gala-text)]"
                  />
                </label>
              </div>

              <label className="block space-y-1.5">
                <div className="flex items-center justify-between text-xs text-[var(--gala-muted)]">
                  <span>Your Story</span>
                  <span className="font-mono tabular-nums">
                    {story.length} / {FIELD_LIMITS.MEMORY_STORY_MAX}
                  </span>
                </div>
                <textarea
                  required
                  rows={4}
                  maxLength={FIELD_LIMITS.MEMORY_STORY_MAX}
                  value={story}
                  onChange={(e) => setStory(e.target.value)}
                  placeholder="Write about a moment, inside joke, teacher, or afternoon that defined senior year..."
                  className="w-full px-3.5 py-2.5 rounded-lg bg-[var(--gala-bg)] border border-[var(--gala-border)] text-sm text-[var(--gala-text)]"
                />
              </label>

              <div className="space-y-2">
                <p className="text-xs font-medium text-[var(--gala-muted)]">Card Backdrop Frame</p>
                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
                  {MEMORY_PHOTO_OPTIONS.map((option) => (
                    <button
                      key={option.key}
                      type="button"
                      onClick={() => setPhotoKey(option.key)}
                      className={`p-2 rounded-lg border text-left transition-colors ${
                        photoKey === option.key
                          ? 'border-[var(--gala-accent)] bg-[var(--gala-accent)]/10 text-[var(--gala-text)]'
                          : 'border-[var(--gala-border)] bg-[var(--gala-bg)] text-[var(--gala-muted)] hover:text-[var(--gala-text)]'
                      }`}
                    >
                      <p className="text-xs font-medium truncate">{option.label}</p>
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex items-center justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setComposerOpen(false)}
                  className="px-4 py-2 text-xs font-medium text-[var(--gala-muted)] hover:text-[var(--gala-text)]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="px-5 py-2.5 rounded-lg bg-[var(--gala-accent)] text-[var(--gala-accent-ink)] text-xs font-semibold hover:bg-[var(--gala-accent-hover)] transition-colors whitespace-nowrap"
                >
                  {isSubmitting ? 'Publishing...' : 'Publish Memory'}
                </button>
              </div>
            </form>
          )}

          {/* Filter & Search Bar */}
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="flex items-center gap-2 overflow-x-auto pb-1">
              <button
                type="button"
                onClick={() => setActiveCategory('all')}
                className={`px-3.5 py-2 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 ${
                  activeCategory === 'all'
                    ? 'bg-[var(--gala-accent)] text-[var(--gala-accent-ink)]'
                    : 'bg-[var(--gala-surface)] text-[var(--gala-muted)] hover:text-[var(--gala-text)] border border-[var(--gala-border)]'
                }`}
              >
                All Moments
              </button>
              {MEMORY_CATEGORIES.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setActiveCategory(cat)}
                  className={`px-3.5 py-2 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 ${
                    activeCategory === cat
                      ? 'bg-[var(--gala-accent)] text-[var(--gala-accent-ink)]'
                      : 'bg-[var(--gala-surface)] text-[var(--gala-muted)] hover:text-[var(--gala-text)] border border-[var(--gala-border)]'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>

            <div className="relative w-full md:w-64 shrink-0">
              <Search
                className="w-4 h-4 text-[var(--gala-muted)] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search name or memory..."
                aria-label="Search memories"
                className="w-full pl-9 pr-3 py-2 rounded-lg bg-[var(--gala-surface)] border border-[var(--gala-border)] text-xs sm:text-sm text-[var(--gala-text)]"
              />
            </div>
          </div>

          {filteredMemories.length === 0 ? (
            <div className="rounded-2xl border border-[var(--gala-border)] bg-[var(--gala-surface)] p-12 text-center space-y-3">
              <p className="font-display text-2xl text-[var(--gala-text)]">
                No memories match that filter yet
              </p>
              <p className="text-sm text-[var(--gala-muted)]">
                Be the first from your section to share a story for this chapter.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {filteredMemories.map((mem) => {
                const photoMeta = getPhotoMeta(mem.photoKey);
                const hasHearted = heartedIds.includes(mem.id);
                const hasReported = reportedIds.includes(mem.id);

                return (
                  <article
                    key={mem.id}
                    className="rounded-2xl border border-[var(--gala-border)] bg-[var(--gala-surface)] overflow-hidden flex flex-col justify-between"
                  >
                    <div>
                      {photoMeta?.src && (
                        <button
                          type="button"
                          onClick={() => setLightboxMemory(mem)}
                          className="block w-full aspect-[4/3] overflow-hidden relative group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--gala-accent)]"
                        >
                          <ResilientImage
                            src={photoMeta.src}
                            alt={mem.title}
                            fallbackTitle={mem.title}
                            className="w-full h-full object-cover object-right transition-transform duration-500 group-hover:scale-[1.03]"
                          />
                          <div className="absolute inset-0 bg-gradient-to-t from-[var(--gala-surface)] via-transparent to-transparent" />
                        </button>
                      )}

                      <div className="p-6 space-y-3">
                        <div className="flex items-center gap-2 text-xs text-[var(--gala-muted)]">
                          <span className="text-[var(--gala-accent)]">{mem.category}</span>
                          {mem.featured && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span>Featured</span>
                            </>
                          )}
                        </div>

                        <button
                          type="button"
                          onClick={() => setLightboxMemory(mem)}
                          className="text-left block w-full group focus-visible:outline-none"
                        >
                          <h3 className="font-display text-2xl font-semibold text-[var(--gala-text)] group-hover:text-[var(--gala-accent)] transition-colors">
                            {mem.title}
                          </h3>
                        </button>

                        <p className="text-sm text-[var(--gala-text)]/85 leading-relaxed line-clamp-4">
                          {mem.story}
                        </p>

                        {mem.quote && (
                          <blockquote className="pt-2 text-xs italic text-[var(--gala-muted)]">
                            “{mem.quote}”
                          </blockquote>
                        )}
                      </div>
                    </div>

                    <div className="px-6 py-4 border-t border-[var(--gala-border)] flex items-center justify-between gap-2">
                      <div className="min-w-0">
                        <p className="text-xs font-medium text-[var(--gala-text)] truncate">
                          {mem.authorName}
                        </p>
                        <p className="text-xs text-[var(--gala-muted)] truncate">{mem.section}</p>
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          disabled={hasReported}
                          onClick={() => {
                            setReportingMemory(mem);
                            setReportReason('');
                          }}
                          title={hasReported ? 'Flagged for review' : 'Report or request removal'}
                          aria-label={`Request removal for ${mem.title}`}
                          className="p-1.5 rounded-lg text-[var(--gala-muted)] hover:text-red-400 disabled:opacity-40 transition-colors"
                        >
                          <Flag className="w-3.5 h-3.5" aria-hidden="true" />
                        </button>

                        <button
                          type="button"
                          disabled={hasHearted}
                          onClick={() => void handleHeart(mem)}
                          aria-label={`Appreciated by ${mem.heartsCount} classmates`}
                          className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-mono tabular-nums transition-colors whitespace-nowrap ${
                            hasHearted
                              ? 'bg-[var(--gala-accent)]/15 text-[var(--gala-accent)]'
                              : 'bg-white/5 text-[var(--gala-muted)] hover:text-[var(--gala-text)]'
                          }`}
                        >
                          <Heart
                            className={`w-3.5 h-3.5 ${hasHearted ? 'fill-[var(--gala-accent)]' : ''}`}
                            aria-hidden="true"
                          />
                          <span>{mem.heartsCount}</span>
                        </button>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* TAB 2: HANDWRITTEN AUTOGRAPH BOOK */}
      {studioTab === 'autographs' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <form
            onSubmit={handleSaveAutograph}
            className="lg:col-span-5 rounded-2xl border border-[var(--gala-border)] bg-[var(--gala-surface)] p-6 space-y-4"
          >
            <div>
              <h2 className="font-display text-2xl font-semibold text-[var(--gala-text)]">
                Sign an Ink Autograph
              </h2>
              <p className="text-xs text-[var(--gala-muted)] mt-1">
                Hand your phone or laptop to a friend so they can draw a lasting signature. Saved locally with stroke-by-stroke ink replay.
              </p>
            </div>

            <input
              type="text"
              value={autoAuthor}
              onChange={(e) => setAutoAuthor(e.target.value)}
              placeholder="Signed by (Name & Section)"
              maxLength={60}
              className="w-full px-3.5 py-2.5 rounded-lg bg-[var(--gala-bg)] border border-[var(--gala-border)] text-sm text-[var(--gala-text)]"
            />

            <div className="flex items-center justify-between text-xs text-[var(--gala-muted)]">
              <div className="flex items-center gap-2">
                <span>Ink colour:</span>
                {['#D4A853', '#F5F2EB', '#E06D75', '#6FC9B0'].map((c) => (
                  <button
                    key={c}
                    type="button"
                    onClick={() => setInkColor(c)}
                    aria-label={`Select ink colour ${c}`}
                    className={`w-5 h-5 rounded-full border ${
                      inkColor === c ? 'border-white scale-110' : 'border-white/25'
                    }`}
                    style={{ backgroundColor: c }}
                  />
                ))}
              </div>
              <button
                type="button"
                onClick={handleClearInk}
                className="inline-flex items-center gap-1 hover:text-[var(--gala-text)]"
              >
                <RotateCcw className="w-3 h-3" aria-hidden="true" />
                <span>Clear Pad</span>
              </button>
            </div>

            <canvas
              ref={inkCanvasRef}
              width={460}
              height={200}
              onPointerDown={handleInkDown}
              onPointerMove={handleInkMove}
              onPointerUp={handleInkUp}
              className="w-full h-[180px] rounded-xl border border-[var(--gala-border)] bg-[var(--gala-bg)] touch-none cursor-crosshair"
            />

            <button
              type="submit"
              className="w-full py-2.5 px-4 rounded-lg bg-[var(--gala-accent)] text-[var(--gala-accent-ink)] text-xs font-semibold hover:bg-[var(--gala-accent-hover)] transition-colors"
            >
              Save Autograph Page
            </button>
          </form>

          <div className="lg:col-span-7 space-y-4">
            {autographs.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-[var(--gala-border)] p-12 text-center space-y-2">
                <p className="font-display text-2xl text-[var(--gala-text)]">
                  Your autograph book is waiting for its first signature
                </p>
                <p className="text-sm text-[var(--gala-muted)]">
                  Draw a note on the left pad and save it to replay any classmate’s ink strokes anytime.
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {autographs.map((entry) => (
                  <div
                    key={entry.id}
                    className="rounded-2xl border border-[var(--gala-border)] bg-[var(--gala-surface)] p-4 space-y-3"
                  >
                    <div className="h-[120px] rounded-lg bg-[var(--gala-bg)] border border-[var(--gala-border)] flex items-center justify-center p-2">
                      <img
                        src={entry.inkDataUrl}
                        alt={`Autograph from ${entry.author}`}
                        className="max-h-full max-w-full object-contain"
                      />
                    </div>
                    <div className="flex items-center justify-between gap-2">
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-[var(--gala-text)] truncate">
                          {entry.author}
                        </p>
                        <p className="text-[11px] text-[var(--gala-muted)]">
                          {new Date(entry.createdAtIso).toLocaleDateString()}
                        </p>
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => setReplayTarget(entry)}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[var(--gala-border)] text-xs text-[var(--gala-accent)] hover:border-[var(--gala-accent)]"
                        >
                          <Play className="w-3 h-3" aria-hidden="true" />
                          <span>Replay Ink</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteAutograph(entry.id)}
                          className="p-1.5 text-[var(--gala-muted)] hover:text-red-400"
                          aria-label={`Delete autograph from ${entry.author}`}
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 3: LETTER TO 2032 TIME CAPSULE */}
      {studioTab === 'capsule' && (
        <div className="max-w-3xl mx-auto rounded-2xl border border-[var(--gala-border)] bg-[var(--gala-surface)] p-6 sm:p-10 space-y-6">
          <div className="space-y-2">
            <p className="text-xs font-mono text-[var(--gala-accent)]">
              Time Capsule · Unlocks January 1, 2032
            </p>
            <h2 className="font-display text-3xl font-semibold text-[var(--gala-text)]">
              A Letter to Your Future Self
            </h2>
            <p className="text-sm text-[var(--gala-muted)] leading-relaxed">
              Seal a private message on your device to revisit six years after graduation. It stays locked until 2032 unless you choose to reset it.
            </p>
          </div>

          {capsule ? (
            <div className="rounded-xl border border-[var(--gala-accent)]/50 bg-[var(--gala-bg)] p-6 sm:p-8 text-center space-y-4">
              <Hourglass className="w-8 h-8 text-[var(--gala-accent)] mx-auto" aria-hidden="true" />
              <h3 className="font-display text-2xl font-semibold text-[var(--gala-text)]">
                Letter Sealed Until January 1, 2032
              </h3>
              <p className="text-xs text-[var(--gala-muted)] font-mono">
                Sealed on {new Date(capsule.sealedAtIso).toLocaleDateString()} ·{' '}
                {capsule.body.length} characters preserved
              </p>
              <button
                type="button"
                onClick={() => {
                  setCapsule(null);
                  try {
                    window.localStorage.removeItem(CAPSULE_KEY);
                  } catch {
                    // Ignore
                  }
                }}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg border border-[var(--gala-border)] text-xs text-[var(--gala-muted)] hover:text-red-400"
              >
                <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Reset &amp; Write a New Letter</span>
              </button>
            </div>
          ) : (
            <form onSubmit={handleSealCapsule} className="space-y-4">
              <textarea
                rows={6}
                required
                value={capsuleDraft}
                onChange={(e) => setCapsuleDraft(e.target.value)}
                placeholder="Dear 2032 me, right now we are about to graduate from 12th grade..."
                className="w-full px-4 py-3 rounded-xl bg-[var(--gala-bg)] border border-[var(--gala-border)] text-sm text-[var(--gala-text)] leading-relaxed"
              />
              <div className="flex justify-end">
                <button
                  type="submit"
                  className="px-6 py-2.5 rounded-lg bg-[var(--gala-accent)] text-[var(--gala-accent-ink)] text-xs font-semibold hover:bg-[var(--gala-accent-hover)] transition-colors"
                >
                  Seal Until 2032
                </button>
              </div>
            </form>
          )}
        </div>
      )}

      {/* TAB 4: PERSONAL YEARBOOK BUILDER */}
      {studioTab === 'yearbook' && (
        <div className="rounded-2xl border border-[var(--gala-border)] bg-[var(--gala-surface)] p-6 sm:p-8 space-y-8">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 border-b border-[var(--gala-border)] pb-5">
            <div className="space-y-1.5">
              <p className="text-xs font-mono text-[var(--gala-accent)]">
                Custom Keepsake Edition
              </p>
              <h2 className="font-display text-3xl font-semibold text-[var(--gala-text)]">
                Personal Yearbook Builder
              </h2>
              <p className="text-sm text-[var(--gala-muted)]">
                Choose your cover palette, include or exclude individual classmates and memories, and export a printable keepsake.
              </p>
            </div>

            <button
              type="button"
              onClick={handleDownloadYearbook}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[var(--gala-accent)] text-[var(--gala-accent-ink)] text-xs font-semibold hover:bg-[var(--gala-accent-hover)] transition-colors whitespace-nowrap shrink-0"
            >
              <Download className="w-4 h-4" aria-hidden="true" />
              <span>Export Printable Yearbook (.html)</span>
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <label className="block space-y-1.5">
              <span className="text-xs font-medium text-[var(--gala-muted)]">Cover Owner Name</span>
              <input
                type="text"
                value={ybOwner}
                onChange={(e) => setYbOwner(e.target.value)}
                placeholder="Your Full Name"
                className="w-full px-3.5 py-2.5 rounded-lg bg-[var(--gala-bg)] border border-[var(--gala-border)] text-sm text-[var(--gala-text)]"
              />
            </label>

            <label className="block space-y-1.5">
              <span className="text-xs font-medium text-[var(--gala-muted)]">Yearbook Cover Theme</span>
              <select
                value={ybTheme}
                onChange={(e) => setYbTheme(e.target.value as GalaThemeId)}
                className="w-full px-3.5 py-2.5 rounded-lg bg-[var(--gala-bg)] border border-[var(--gala-border)] text-sm text-[var(--gala-text)]"
              >
                {GALA_THEMES.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.label}
                  </option>
                ))}
              </select>
            </label>

            <div className="space-y-1.5">
              <span className="text-xs font-medium text-[var(--gala-muted)] block">
                Sections Included
              </span>
              <div className="flex flex-wrap gap-3 pt-1 text-xs">
                <label className="inline-flex items-center gap-1.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={ybIncludeRoster}
                    onChange={(e) => setYbIncludeRoster(e.target.checked)}
                    className="accent-[var(--gala-accent)]"
                  />
                  <span>Roster</span>
                </label>
                <label className="inline-flex items-center gap-1.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={ybIncludeMemories}
                    onChange={(e) => setYbIncludeMemories(e.target.checked)}
                    className="accent-[var(--gala-accent)]"
                  />
                  <span>Memories</span>
                </label>
                <label className="inline-flex items-center gap-1.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={ybIncludeAutographs}
                    onChange={(e) => setYbIncludeAutographs(e.target.checked)}
                    className="accent-[var(--gala-accent)]"
                  />
                  <span>Autographs</span>
                </label>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="space-y-3">
              <p className="text-xs font-medium text-[var(--gala-accent)]">
                Toggle Classmates ({ybRoster.length - ybRoster.filter((c) => ybExcludedIds.includes(c.id)).length}/{ybRoster.length} included)
              </p>
              <div className="max-h-60 overflow-y-auto divide-y divide-[var(--gala-border)] rounded-xl border border-[var(--gala-border)] bg-[var(--gala-bg)]">
                {ybRoster.map((c) => {
                  const included = !ybExcludedIds.includes(c.id);
                  return (
                    <label
                      key={c.id}
                      className="flex items-center justify-between px-4 py-2.5 text-xs cursor-pointer hover:bg-white/5"
                    >
                      <span>
                        <strong className="text-[var(--gala-text)]">{c.name}</strong>{' '}
                        <span className="text-[var(--gala-muted)]">· {c.section}</span>
                      </span>
                      <input
                        type="checkbox"
                        checked={included}
                        onChange={() => toggleYbExclude(c.id)}
                        className="accent-[var(--gala-accent)]"
                      />
                    </label>
                  );
                })}
              </div>
            </div>

            <div className="space-y-3">
              <p className="text-xs font-medium text-[var(--gala-accent)]">
                Toggle Memories ({memories.filter((m) => m.approved && !ybExcludedIds.includes(m.id)).length}/{memories.filter((m) => m.approved).length} included)
              </p>
              <div className="max-h-60 overflow-y-auto divide-y divide-[var(--gala-border)] rounded-xl border border-[var(--gala-border)] bg-[var(--gala-bg)]">
                {memories
                  .filter((m) => m.approved)
                  .map((m) => {
                    const included = !ybExcludedIds.includes(m.id);
                    return (
                      <label
                        key={m.id}
                        className="flex items-center justify-between px-4 py-2.5 text-xs cursor-pointer hover:bg-white/5 gap-3"
                      >
                        <span className="truncate">
                          <strong className="text-[var(--gala-text)]">{m.title}</strong>{' '}
                          <span className="text-[var(--gala-muted)]">· {m.authorName}</span>
                        </span>
                        <input
                          type="checkbox"
                          checked={included}
                          onChange={() => toggleYbExclude(m.id)}
                          className="accent-[var(--gala-accent)] shrink-0"
                        />
                      </label>
                    );
                  })}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Report / Removal Request Modal */}
      {reportingMemory && (
        <div
          className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          onClick={() => setReportingMemory(null)}
        >
          <form
            onSubmit={(e) => void handleSubmitReport(e)}
            onClick={(e) => e.stopPropagation()}
            className="max-w-md w-full rounded-2xl border border-[var(--gala-border)] bg-[var(--gala-surface)] p-6 space-y-4"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-xs font-mono text-[var(--gala-accent)]">
                  Moderation Flag
                </p>
                <h3 className="font-display text-2xl font-semibold text-[var(--gala-text)]">
                  Request Removal
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setReportingMemory(null)}
                className="p-1 text-[var(--gala-muted)] hover:text-[var(--gala-text)]"
                aria-label="Close removal dialog"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="text-xs text-[var(--gala-muted)]">
              Reporting “{reportingMemory.title}” flags it for Farewell Committee review.
            </p>
            <textarea
              required
              rows={3}
              maxLength={FIELD_LIMITS.REPORT_REASON_MAX}
              value={reportReason}
              onChange={(e) => setReportReason(e.target.value)}
              placeholder="Briefly explain why this post should be reviewed or removed..."
              className="w-full px-3.5 py-2.5 rounded-lg bg-[var(--gala-bg)] border border-[var(--gala-border)] text-sm text-[var(--gala-text)]"
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setReportingMemory(null)}
                className="px-4 py-2 text-xs text-[var(--gala-muted)]"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-2 rounded-lg bg-[var(--gala-accent)] text-[var(--gala-accent-ink)] text-xs font-semibold"
              >
                Submit Flag
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Replay Ink Modal */}
      {replayTarget && (
        <div
          className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          onClick={() => setReplayTarget(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="max-w-lg w-full rounded-2xl border border-[var(--gala-border)] bg-[var(--gala-surface)] p-6 space-y-4"
          >
            <div className="flex items-center justify-between gap-3">
              <div>
                <p className="text-xs font-mono text-[var(--gala-accent)]">
                  Ink Playback
                </p>
                <h3 className="font-display text-2xl font-semibold text-[var(--gala-text)]">
                  Signed by {replayTarget.author}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setReplayTarget(null)}
                className="p-1 text-[var(--gala-muted)] hover:text-[var(--gala-text)]"
                aria-label="Close replay modal"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <canvas
              ref={replayCanvasRef}
              width={460}
              height={200}
              className="w-full h-[190px] rounded-xl border border-[var(--gala-border)] bg-[var(--gala-bg)]"
            />
          </div>
        </div>
      )}

      {/* Fullscreen Lightbox Modal */}
      {lightboxMemory && (
        <div
          className="fixed inset-0 z-50 bg-black/90 backdrop-blur-md flex items-center justify-center p-4 sm:p-6"
          role="dialog"
          aria-modal="true"
          aria-label={lightboxMemory.title}
          onClick={() => setLightboxMemory(null)}
        >
          <div
            className="max-w-3xl w-full rounded-2xl border border-[var(--gala-border)] bg-[var(--gala-surface)] overflow-hidden max-h-[90vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            {getPhotoMeta(lightboxMemory.photoKey)?.src && (
              <div className="aspect-[16/9] w-full overflow-hidden relative">
                <ResilientImage
                  src={getPhotoMeta(lightboxMemory.photoKey)?.src}
                  alt={lightboxMemory.title}
                  fallbackTitle={lightboxMemory.title}
                  className="w-full h-full object-cover object-right"
                />
                <button
                  type="button"
                  onClick={() => setLightboxMemory(null)}
                  className="absolute top-4 right-4 p-2 rounded-lg bg-black/80 text-[#F5F2EB]"
                  aria-label="Close memory detail"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            )}

            <div className="p-6 sm:p-8 space-y-5">
              <div className="flex items-start justify-between gap-4">
                <div className="space-y-1.5">
                  <div className="flex items-center gap-2 text-xs text-[var(--gala-accent)]">
                    <span>{lightboxMemory.category}</span>
                    <span aria-hidden="true">·</span>
                    <span>{lightboxMemory.authorName}</span>
                    <span aria-hidden="true">·</span>
                    <span className="text-[var(--gala-muted)]">{lightboxMemory.section}</span>
                  </div>
                  <h2 className="font-display text-3xl sm:text-4xl font-semibold text-[var(--gala-text)]">
                    {lightboxMemory.title}
                  </h2>
                </div>
                {!getPhotoMeta(lightboxMemory.photoKey)?.src && (
                  <button
                    type="button"
                    onClick={() => setLightboxMemory(null)}
                    className="p-2 rounded-lg text-[var(--gala-muted)] hover:text-[var(--gala-text)]"
                    aria-label="Close memory detail"
                  >
                    <X className="w-5 h-5" />
                  </button>
                )}
              </div>

              <p className="text-base text-[var(--gala-text)]/90 leading-relaxed">
                {lightboxMemory.story}
              </p>

              {lightboxMemory.quote && (
                <blockquote className="pt-2 font-display text-xl italic text-[var(--gala-accent)]">
                  “{lightboxMemory.quote}”
                </blockquote>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
