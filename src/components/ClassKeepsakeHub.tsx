import { useEffect, useMemo, useRef, useState } from 'react';
import { Award, Compass, Download, ImagePlus, RotateCcw } from 'lucide-react';
import { doc, increment, serverTimestamp, setDoc, updateDoc } from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../firebase';
import { COUNTRY_DESTINATIONS, FAREWELL_IMAGES } from '../constants/editorialData';
import type { SiteConfig, StudyDestination } from '../types';

interface ClassKeepsakeHubProps {
  siteConfig: SiteConfig;
  studyDestinations: StudyDestination[];
}

type KeepsakeTab = 'destinations' | 'thennow' | 'certificate';

const DEST_PIN_KEY = 'luminary_2026_pinned_destination';
const THEN_NOW_KEY = 'luminary_2026_then_now_photos';

export function ClassKeepsakeHub({
  siteConfig,
  studyDestinations,
}: ClassKeepsakeHubProps) {
  const [activeTab, setActiveTab] = useState<KeepsakeTab>('destinations');

  // --- 1. Study Destinations Map ---
  const [selectedCode, setSelectedCode] = useState('IN');
  const [pinnedCode, setPinnedCode] = useState<string | null>(() => {
    try {
      return window.localStorage.getItem(DEST_PIN_KEY);
    } catch {
      return null;
    }
  });
  const [pinBusy, setPinBusy] = useState(false);

  const sortedDestinations = useMemo(() => {
    return [...studyDestinations].sort((a, b) => b.studentCount - a.studentCount);
  }, [studyDestinations]);

  const maxDestCount = Math.max(
    1,
    ...sortedDestinations.map((d) => d.studentCount)
  );

  const totalPinnedStudents = useMemo(
    () => sortedDestinations.reduce((sum, d) => sum + d.studentCount, 0),
    [sortedDestinations]
  );

  const handlePinDestination = async () => {
    if (pinnedCode) return;
    const country = COUNTRY_DESTINATIONS.find((c) => c.code === selectedCode);
    if (!country) return;
    const destId = country.code.toLowerCase();
    const exists = studyDestinations.some((d) => d.id === destId);

    setPinBusy(true);
    try {
      if (exists) {
        await updateDoc(doc(db, 'study_destinations', destId), {
          studentCount: increment(1),
          updatedAt: serverTimestamp(),
        });
      } else {
        await setDoc(doc(db, 'study_destinations', destId), {
          countryCode: country.code,
          countryName: country.name,
          studentCount: 1,
          updatedAt: serverTimestamp(),
        });
      }
      setPinnedCode(country.code);
      try {
        window.localStorage.setItem(DEST_PIN_KEY, country.code);
      } catch {
        // Ignore storage errors
      }
    } catch (error) {
      handleFirestoreError(
        error,
        OperationType.WRITE,
        `study_destinations/${destId}`
      );
    } finally {
      setPinBusy(false);
    }
  };

  // --- 2. Then & Now Private Slider ---
  const [thenPhoto, setThenPhoto] = useState<string>(() => {
    try {
      const saved = window.localStorage.getItem(THEN_NOW_KEY);
      if (saved) {
        const parsed = JSON.parse(saved) as { thenUrl?: string };
        if (parsed.thenUrl) return parsed.thenUrl;
      }
    } catch {
      // Ignore
    }
    return FAREWELL_IMAGES.classroom;
  });
  const [nowPhoto, setNowPhoto] = useState<string>(() => {
    try {
      const saved = window.localStorage.getItem(THEN_NOW_KEY);
      if (saved) {
        const parsed = JSON.parse(saved) as { nowUrl?: string };
        if (parsed.nowUrl) return parsed.nowUrl;
      }
    } catch {
      // Ignore
    }
    return FAREWELL_IMAGES.heroGala;
  });
  const [splitPercent, setSplitPercent] = useState(50);

  const handlePhotoUpload = (slot: 'then' | 'now', file: File | undefined) => {
    if (!file || !file.type.startsWith('image/')) return;
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = typeof reader.result === 'string' ? reader.result : '';
      if (!dataUrl) return;
      const nextThen = slot === 'then' ? dataUrl : thenPhoto;
      const nextNow = slot === 'now' ? dataUrl : nowPhoto;
      if (slot === 'then') setThenPhoto(dataUrl);
      else setNowPhoto(dataUrl);
      try {
        window.localStorage.setItem(
          THEN_NOW_KEY,
          JSON.stringify({ thenUrl: nextThen, nowUrl: nextNow })
        );
      } catch {
        // Quota safe ignore
      }
    };
    reader.readAsDataURL(file);
  };

  // --- 3. Farewell Certificate & Signature Pad ---
  const [certName, setCertName] = useState('');
  const [certSection, setCertSection] = useState('12-A');
  const sigCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const drawingRef = useRef(false);
  const [hasSignature, setHasSignature] = useState(false);

  useEffect(() => {
    if (activeTab !== 'certificate') return;
    const canvas = sigCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.strokeStyle = '#D4A853';
    ctx.lineWidth = 2.4;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
  }, [activeTab]);

  const getCanvasPoint = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = sigCanvasRef.current!;
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    return {
      x: (e.clientX - rect.left) * scaleX,
      y: (e.clientY - rect.top) * scaleY,
    };
  };

  const handleSigDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = sigCanvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;
    drawingRef.current = true;
    canvas.setPointerCapture(e.pointerId);
    const pt = getCanvasPoint(e);
    ctx.beginPath();
    ctx.moveTo(pt.x, pt.y);
  };

  const handleSigMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!drawingRef.current) return;
    const ctx = sigCanvasRef.current?.getContext('2d');
    if (!ctx) return;
    const pt = getCanvasPoint(e);
    ctx.lineTo(pt.x, pt.y);
    ctx.stroke();
    setHasSignature(true);
  };

  const handleSigUp = (e: React.PointerEvent<HTMLCanvasElement>) => {
    drawingRef.current = false;
    try {
      sigCanvasRef.current?.releasePointerCapture(e.pointerId);
    } catch {
      // Ignore
    }
  };

  const handleClearSignature = () => {
    const canvas = sigCanvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    setHasSignature(false);
  };

  const handleDownloadCertificate = () => {
    const displayName = (certName.trim() || 'Graduate of 2026').replace(
      /[<>&"]/g,
      (ch) => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', '"': '&quot;' }[ch] || ch)
    );
    const displaySection = certSection.trim().replace(/[<>&"]/g, '');
    const sigImg =
      hasSignature && sigCanvasRef.current
        ? sigCanvasRef.current.toDataURL('image/png')
        : '';

    const html = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8" />
<title>Luminary 2026 Farewell Certificate — ${displayName}</title>
<style>
  body { margin: 0; padding: 40px; background: #09090B; color: #F5F2EB; font-family: Georgia, serif; display: flex; justify-content: center; }
  .cert { max-width: 780px; width: 100%; border: 2px solid #D4A853; padding: 52px; background: #131316; text-align: center; }
  .kicker { font-family: sans-serif; font-size: 12px; letter-spacing: 0.2em; text-transform: uppercase; color: #D4A853; }
  h1 { font-size: 44px; margin: 16px 0 8px; }
  .name { font-size: 38px; color: #D4A853; margin: 28px 0 8px; border-bottom: 1px solid rgba(212,168,83,0.4); display: inline-block; padding: 0 28px 8px; }
  .meta { font-family: sans-serif; font-size: 14px; color: #A19E95; margin-bottom: 24px; }
  .body { font-size: 18px; line-height: 1.7; max-width: 580px; margin: 0 auto 36px; }
  .sig-row { display: flex; justify-content: space-between; align-items: flex-end; margin-top: 36px; padding-top: 24px; border-top: 1px solid rgba(255,255,255,0.12); font-family: sans-serif; font-size: 12px; color: #A19E95; }
  .sig-img { max-height: 64px; display: block; margin: 0 auto 6px; }
  @media print { body { background: #fff; color: #111; } .cert { background: #fff; color: #111; } }
</style>
</head>
<body>
  <div class="cert">
    <p class="kicker">Class of 2026 · 12th Grade Farewell</p>
    <h1>${siteConfig.eventTitle} Keepsake</h1>
    <p class="meta">${siteConfig.eventDate} · ${siteConfig.venue}</p>
    <p class="name">${displayName}</p>
    <p class="meta">${displaySection} · Graduating Senior Cohort</p>
    <p class="body">Presented in honour of twelve years of curiosity, friendship, and corridor memories shared with the Class of 2026.</p>
    <div class="sig-row">
      <div>${sigImg ? `<img class="sig-img" src="${sigImg}" alt="Graduate signature" />` : '<div style="height:40px"></div>'}Graduate Signature</div>
      <div>Class of 2026 Farewell Committee</div>
    </div>
  </div>
</body>
</html>`;

    const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `luminary_2026_certificate_${(certName.trim() || 'senior')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '_')}.html`;
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <section className="space-y-6" aria-label="Class of 2026 Keepsake Studio">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div className="space-y-2">
          <p className="text-xs font-medium tracking-widest text-[var(--gala-accent)]">
            Class Keepsake Studio
          </p>
          <h2 className="font-display text-3xl sm:text-4xl font-semibold text-[var(--gala-text)]">
            Destinations, Then &amp; Now, and Farewell Certificate
          </h2>
        </div>

        <div className="flex items-center gap-2 overflow-x-auto pb-1">
          {(
            [
              { id: 'destinations', label: 'Where We’re Headed', icon: Compass },
              { id: 'thennow', label: 'Then & Now', icon: ImagePlus },
              { id: 'certificate', label: 'Farewell Certificate', icon: Award },
            ] as const
          ).map((tab) => {
            const Icon = tab.icon;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                  activeTab === tab.id
                    ? 'bg-[var(--gala-accent)] text-[var(--gala-accent-ink)]'
                    : 'bg-[var(--gala-surface)] text-[var(--gala-muted)] hover:text-[var(--gala-text)] border border-[var(--gala-border)]'
                }`}
              >
                <Icon className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* PANEL 1: Where We're Headed */}
      {activeTab === 'destinations' && (
        <div className="rounded-2xl border border-[var(--gala-border)] bg-[var(--gala-surface)] p-6 sm:p-8 grid grid-cols-1 lg:grid-cols-12 gap-8">
          <div className="lg:col-span-5 space-y-5">
            <div className="space-y-2">
              <p className="text-xs font-mono text-[var(--gala-accent)] tabular-nums">
                {totalPinnedStudents} Seniors Mapped Across {sortedDestinations.length} Countries
              </p>
              <h3 className="font-display text-2xl font-semibold text-[var(--gala-text)]">
                Pin Your University Destination
              </h3>
              <p className="text-sm text-[var(--gala-muted)] leading-relaxed">
                Add your next country to the shared Class of 2026 study map—no account required.
              </p>
            </div>

            <div className="space-y-3">
              <select
                value={selectedCode}
                disabled={Boolean(pinnedCode)}
                onChange={(e) => setSelectedCode(e.target.value)}
                aria-label="Select study destination country"
                className="w-full px-3.5 py-2.5 rounded-lg bg-[var(--gala-bg)] border border-[var(--gala-border)] text-sm text-[var(--gala-text)]"
              >
                {COUNTRY_DESTINATIONS.map((c) => (
                  <option key={c.code} value={c.code}>
                    {c.name} ({c.code})
                  </option>
                ))}
              </select>

              <button
                type="button"
                disabled={Boolean(pinnedCode) || pinBusy}
                onClick={() => void handlePinDestination()}
                className="w-full py-2.5 px-4 rounded-lg bg-[var(--gala-accent)] text-[var(--gala-accent-ink)] text-xs font-semibold hover:bg-[var(--gala-accent-hover)] disabled:opacity-50 transition-colors"
              >
                {pinnedCode
                  ? `Pinned to ${COUNTRY_DESTINATIONS.find((c) => c.code === pinnedCode)?.name ?? pinnedCode}`
                  : pinBusy
                    ? 'Pinning Destination...'
                    : 'Pin My Destination'}
              </button>
            </div>
          </div>

          <div className="lg:col-span-7 space-y-3">
            {sortedDestinations.length === 0 ? (
              <div className="h-full min-h-[200px] rounded-xl border border-dashed border-[var(--gala-border)] flex items-center justify-center p-6 text-center text-sm text-[var(--gala-muted)]">
                Be the first senior from Class of 2026 to pin a university country on the shared board.
              </div>
            ) : (
              sortedDestinations.map((dest) => {
                const widthPct = Math.max(
                  8,
                  Math.round((dest.studentCount / maxDestCount) * 100)
                );
                return (
                  <div
                    key={dest.id}
                    className="p-3.5 rounded-xl border border-[var(--gala-border)] bg-[var(--gala-bg)] space-y-2"
                  >
                    <div className="flex items-center justify-between text-xs sm:text-sm">
                      <span className="font-medium text-[var(--gala-text)]">
                        {dest.countryName}{' '}
                        <span className="font-mono text-xs text-[var(--gala-muted)]">
                          ({dest.countryCode})
                        </span>
                      </span>
                      <span className="font-mono text-xs tabular-nums text-[var(--gala-accent)]">
                        {dest.studentCount} {dest.studentCount === 1 ? 'senior' : 'seniors'}
                      </span>
                    </div>
                    <div className="h-1.5 rounded-full bg-white/10 overflow-hidden">
                      <div
                        className="h-full bg-[var(--gala-accent)] transition-all duration-300"
                        style={{ width: `${widthPct}%` }}
                      />
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      )}

      {/* PANEL 2: Then & Now Private Slider */}
      {activeTab === 'thennow' && (
        <div className="rounded-2xl border border-[var(--gala-border)] bg-[var(--gala-surface)] p-6 sm:p-8 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-5 space-y-5">
            <div className="space-y-2">
              <p className="text-xs font-mono text-[var(--gala-accent)]">
                Private Browser Keepsake
              </p>
              <h3 className="font-display text-2xl font-semibold text-[var(--gala-text)]">
                First Bell to Senior Farewell
              </h3>
              <p className="text-sm text-[var(--gala-muted)] leading-relaxed">
                Load an early school photo and a Grade 12 portrait side by side. Photos stay privately inside your browser.
              </p>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <label className="cursor-pointer rounded-xl border border-[var(--gala-border)] bg-[var(--gala-bg)] p-3 text-center hover:border-[var(--gala-accent)] transition-colors">
                <span className="block text-xs font-medium text-[var(--gala-text)]">
                  Upload “Then”
                </span>
                <span className="block text-[11px] text-[var(--gala-muted)] mt-0.5">
                  Early school years
                </span>
                <input
                  type="file"
                  accept="image/*"
                  className="sr-only"
                  onChange={(e) => handlePhotoUpload('then', e.target.files?.[0])}
                />
              </label>

              <label className="cursor-pointer rounded-xl border border-[var(--gala-border)] bg-[var(--gala-bg)] p-3 text-center hover:border-[var(--gala-accent)] transition-colors">
                <span className="block text-xs font-medium text-[var(--gala-text)]">
                  Upload “Now”
                </span>
                <span className="block text-[11px] text-[var(--gala-muted)] mt-0.5">
                  Class of 2026
                </span>
                <input
                  type="file"
                  accept="image/*"
                  className="sr-only"
                  onChange={(e) => handlePhotoUpload('now', e.target.files?.[0])}
                />
              </label>
            </div>

            <label className="block space-y-2">
              <div className="flex items-center justify-between text-xs text-[var(--gala-muted)]">
                <span>Comparison Reveal Slider</span>
                <span className="font-mono tabular-nums text-[var(--gala-accent)]">
                  {splitPercent}%
                </span>
              </div>
              <input
                type="range"
                min={0}
                max={100}
                value={splitPercent}
                onChange={(e) => setSplitPercent(Number(e.target.value))}
                className="w-full accent-[var(--gala-accent)]"
              />
            </label>
          </div>

          <div className="lg:col-span-7">
            <div className="relative aspect-[16/10] w-full rounded-xl overflow-hidden border border-[var(--gala-border)] select-none bg-[var(--gala-bg)]">
              <img
                src={nowPhoto}
                alt="Grade 12 portrait"
                className="absolute inset-0 w-full h-full object-cover"
              />
              <div
                className="absolute inset-0 overflow-hidden"
                style={{ clipPath: `inset(0 ${100 - splitPercent}% 0 0)` }}
              >
                <img
                  src={thenPhoto}
                  alt="Early school portrait"
                  className="w-full h-full object-cover"
                />
              </div>
              <div
                className="absolute top-0 bottom-0 w-0.5 bg-[var(--gala-accent)]"
                style={{ left: `${splitPercent}%` }}
              />
              <span className="absolute bottom-3 left-3 px-2.5 py-1 rounded bg-black/75 text-xs text-[#F5F2EB]">
                Then
              </span>
              <span className="absolute bottom-3 right-3 px-2.5 py-1 rounded bg-black/75 text-xs text-[#D4A853]">
                Now · 2026
              </span>
            </div>
          </div>
        </div>
      )}

      {/* PANEL 3: Farewell Certificate & Signature Pad */}
      {activeTab === 'certificate' && (
        <div className="rounded-2xl border border-[var(--gala-border)] bg-[var(--gala-surface)] p-6 sm:p-8 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-5 space-y-4">
            <div className="space-y-1.5">
              <h3 className="font-display text-2xl font-semibold text-[var(--gala-text)]">
                Signed Keepsake Certificate
              </h3>
              <p className="text-sm text-[var(--gala-muted)]">
                Personalise your commemorative certificate, sign below with your pointer or finger, and download a printable copy.
              </p>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <input
                type="text"
                value={certName}
                onChange={(e) => setCertName(e.target.value)}
                placeholder="Your Full Name"
                maxLength={60}
                className="px-3.5 py-2.5 rounded-lg bg-[var(--gala-bg)] border border-[var(--gala-border)] text-sm text-[var(--gala-text)]"
              />
              <input
                type="text"
                value={certSection}
                onChange={(e) => setCertSection(e.target.value)}
                placeholder="Section (e.g. 12-A)"
                maxLength={24}
                className="px-3.5 py-2.5 rounded-lg bg-[var(--gala-bg)] border border-[var(--gala-border)] text-sm text-[var(--gala-text)]"
              />
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs text-[var(--gala-muted)]">
                <span>Sign Inside the Box</span>
                <button
                  type="button"
                  onClick={handleClearSignature}
                  className="inline-flex items-center gap-1 hover:text-[var(--gala-text)]"
                >
                  <RotateCcw className="w-3 h-3" aria-hidden="true" />
                  <span>Clear</span>
                </button>
              </div>
              <canvas
                ref={sigCanvasRef}
                width={420}
                height={120}
                onPointerDown={handleSigDown}
                onPointerMove={handleSigMove}
                onPointerUp={handleSigUp}
                className="w-full h-[110px] rounded-lg border border-[var(--gala-border)] bg-[var(--gala-bg)] touch-none cursor-crosshair"
              />
            </div>

            <button
              type="button"
              onClick={handleDownloadCertificate}
              className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-lg bg-[var(--gala-accent)] text-[var(--gala-accent-ink)] text-xs font-semibold hover:bg-[var(--gala-accent-hover)] transition-colors"
            >
              <Download className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Download Printable Certificate</span>
            </button>
          </div>

          {/* Live Certificate Preview */}
          <div className="lg:col-span-7 rounded-xl border-2 border-[var(--gala-accent)]/60 bg-[var(--gala-bg)] p-6 sm:p-10 text-center space-y-4">
            <p className="text-[11px] font-mono tracking-widest uppercase text-[var(--gala-accent)]">
              Class of 2026 · Certificate of Farewell
            </p>
            <h4 className="font-display text-3xl sm:text-4xl font-semibold text-[var(--gala-text)]">
              {siteConfig.eventTitle}
            </h4>
            <p className="font-display text-2xl sm:text-3xl italic text-[var(--gala-accent)] border-b border-[var(--gala-accent)]/30 inline-block px-6 pb-1">
              {certName.trim() || 'Your Name Here'}
            </p>
            <p className="text-xs text-[var(--gala-muted)]">
              {certSection || '12th Grade'} · {siteConfig.venue}
            </p>
            <p className="text-xs sm:text-sm text-[var(--gala-text)]/80 max-w-md mx-auto leading-relaxed">
              In recognition of twelve unforgettable years of friendship, curiosity, and shared milestones before turning the page.
            </p>
          </div>
        </div>
      )}
    </section>
  );
}
