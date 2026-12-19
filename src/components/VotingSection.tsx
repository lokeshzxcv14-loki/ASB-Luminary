import { useEffect, useMemo, useState } from 'react';
import { Check, Clock, Download, Search } from 'lucide-react';
import { doc, increment, serverTimestamp, writeBatch } from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../firebase';
import { STARTER_CANDIDATES_SEED } from '../constants/editorialData';
import type { Candidate, SiteConfig } from '../types';

interface VotingSectionProps {
  siteConfig: SiteConfig;
  candidates: Candidate[];
}

const VOTER_TOKEN_KEY = 'luminary_2026_voter_token';
const LUMINARY_VOTED_ROUNDS_KEY = 'luminary_2026_luminary_voted_rounds';

function getOrCreateVoterToken(): string {
  try {
    const existing = window.localStorage.getItem(VOTER_TOKEN_KEY);
    if (existing && /^[a-zA-Z0-9_-]{12,64}$/.test(existing)) {
      return existing;
    }
    const chars = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
    let token = 'v_';
    for (let i = 0; i < 20; i += 1) {
      token += chars[Math.floor(Math.random() * chars.length)];
    }
    window.localStorage.setItem(VOTER_TOKEN_KEY, token);
    return token;
  } catch {
    return `v_${Date.now()}_fallback`;
  }
}

function loadJsonMap(key: string): Record<string, string> {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as unknown;
    return parsed && typeof parsed === 'object'
      ? (parsed as Record<string, string>)
      : {};
  } catch {
    return {};
  }
}

function formatRemaining(isoString: string): string {
  const target = new Date(isoString).getTime();
  if (!Number.isFinite(target)) return 'Open';
  const diff = target - Date.now();
  if (diff <= 0) return 'Voting Day · Jan 1, 2027';
  const days = Math.floor(diff / 86400000);
  const hours = Math.floor((diff % 86400000) / 3600000);
  const mins = Math.floor((diff % 3600000) / 60000);
  return `${days}d ${hours}h ${mins}m until Jan 1, 2027`;
}

export function VotingSection({ siteConfig, candidates }: VotingSectionProps) {
  const [malePickId, setMalePickId] = useState<string | null>(null);
  const [femalePickId, setFemalePickId] = useState<string | null>(null);
  const [candSearch, setCandSearch] = useState('');
  const [votedRounds, setVotedRounds] = useState<Record<string, string>>(() =>
    loadJsonMap(LUMINARY_VOTED_ROUNDS_KEY)
  );
  const [ballotBusy, setBallotBusy] = useState(false);
  const [showWaxSeal, setShowWaxSeal] = useState(false);
  const [roundCountdown, setRoundCountdown] = useState(() =>
    formatRemaining(siteConfig.roundClosesIso)
  );
  const [feedback, setFeedback] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);

  useEffect(() => {
    setRoundCountdown(formatRemaining(siteConfig.roundClosesIso));
    const timer = window.setInterval(() => {
      setRoundCountdown(formatRemaining(siteConfig.roundClosesIso));
    }, 30000);
    return () => window.clearInterval(timer);
  }, [siteConfig.roundClosesIso]);

  const roundKey = 'r1';
  const receiptId = votedRounds[roundKey];
  const hasCandidatesPublished = candidates.length > 0;

  const eligibleCandidates = useMemo(() => {
    const base = hasCandidatesPublished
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
    const q = candSearch.trim().toLowerCase();
    if (!q) return base;
    return base.filter(
      (c) =>
        c.name.toLowerCase().includes(q) ||
        c.section.toLowerCase().includes(q) ||
        c.club.toLowerCase().includes(q)
    );
  }, [candidates, hasCandidatesPublished, candSearch]);

  const maleCandidates = useMemo(
    () => eligibleCandidates.filter((c) => c.division === 'male'),
    [eligibleCandidates]
  );
  const femaleCandidates = useMemo(
    () => eligibleCandidates.filter((c) => c.division === 'female'),
    [eligibleCandidates]
  );
  const winners = useMemo(
    () => candidates.filter((c) => c.isWinner),
    [candidates]
  );

  const selectionCount = (malePickId ? 1 : 0) + (femalePickId ? 1 : 0);

  const handleSubmitLuminaryBallot = async () => {
    if (!hasCandidatesPublished) {
      setFeedback({
        type: 'error',
        text: 'The Class of 2026 candidate list is not open for live ballots yet.',
      });
      return;
    }
    if (!siteConfig.votingOpen || siteConfig.phase === 1 || siteConfig.phase >= 4) {
      setFeedback({
        type: 'error',
        text: 'Luminary voting is not currently open.',
      });
      return;
    }
    if (receiptId) {
      setFeedback({
        type: 'error',
        text: 'Your Luminary ballot has already been recorded from this device.',
      });
      return;
    }
    if (!malePickId || !femalePickId) {
      setFeedback({
        type: 'error',
        text: 'Please select one Male Division and one Female Division candidate before submitting.',
      });
      return;
    }

    setBallotBusy(true);
    setFeedback(null);

    const voterToken = getOrCreateVoterToken();
    const ballotId = `r1_${voterToken}`;

    try {
      const batch = writeBatch(db);
      batch.set(doc(db, 'luminary_ballots', ballotId), {
        round: 1,
        voterGroup: 'student',
        maleCandidateId: malePickId,
        femaleCandidateId: femalePickId,
        voterToken,
        hourOfDay: new Date().getHours(),
        createdAt: serverTimestamp(),
      });
      batch.update(doc(db, 'candidates', malePickId), {
        studentVotesR1: increment(1),
        lastBallotId: ballotId,
        updatedAt: serverTimestamp(),
      });
      batch.update(doc(db, 'candidates', femalePickId), {
        studentVotesR1: increment(1),
        lastBallotId: ballotId,
        updatedAt: serverTimestamp(),
      });
      await batch.commit();

      const nextRounds = { ...votedRounds, [roundKey]: ballotId };
      setVotedRounds(nextRounds);
      try {
        window.localStorage.setItem(
          LUMINARY_VOTED_ROUNDS_KEY,
          JSON.stringify(nextRounds)
        );
      } catch {
        // Ignore storage errors
      }
      setShowWaxSeal(true);
      setFeedback({
        type: 'success',
        text: 'Your Luminary 2026 ballot has been sealed and recorded.',
      });
    } catch (error) {
      const msg = error instanceof Error ? error.message : String(error);
      if (msg.includes('Missing or insufficient permissions')) {
        handleFirestoreError(
          error,
          OperationType.WRITE,
          `luminary_ballots/${ballotId}`
        );
      }
      setFeedback({
        type: 'error',
        text: 'Unable to submit ballot. Check if a ballot was already cast from this device.',
      });
    } finally {
      setBallotBusy(false);
    }
  };

  const handleDownloadReceipt = () => {
    const id = receiptId || 'PREVIEW_CONFIRMED';
    const content = [
      'LUMINARY 2026 — OFFICIAL BALLOT ACKNOWLEDGEMENT',
      '===============================================',
      `Event: ${siteConfig.eventTitle}`,
      `Confirmation Code: ${id}`,
      `Recorded At: ${new Date().toISOString()}`,
      '',
      'Privacy Guarantee: This participation receipt omits your name and candidate selections.',
    ].join('\n');

    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'luminary_2026_receipt.txt';
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="max-w-7xl mx-auto px-6 py-12 lg:py-16 space-y-10">
      {/* Header Row */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 pb-8 border-b border-[var(--gala-border)]">
        <div className="space-y-3 max-w-2xl">
          <h1 className="font-display text-4xl sm:text-5xl font-semibold tracking-tight text-[var(--gala-text)]">
            Luminary 2026 Voting
          </h1>
          <p className="text-sm sm:text-base text-[var(--gala-muted)] leading-relaxed">
            Cast one ballot for one Male Luminary and one Female Luminary—no sign-in required.
          </p>
        </div>

        <div className="flex flex-col sm:items-end gap-1 text-xs text-[var(--gala-muted)]">
          <span>Voting Date: Friday, January 1, 2027</span>
          <span className="inline-flex items-center gap-1.5 font-mono tabular-nums text-[var(--gala-text)]">
            <Clock className="w-3.5 h-3.5 text-[var(--gala-accent)]" aria-hidden="true" />
            <span>{roundCountdown}</span>
          </span>
        </div>
      </div>

      {/* Feedback Banner */}
      {feedback && (
        <div
          role="status"
          className={`p-4 rounded-xl border text-sm flex items-center justify-between gap-4 ${
            feedback.type === 'success'
              ? 'border-[var(--gala-accent)]/50 bg-[var(--gala-accent)]/10 text-[var(--gala-text)]'
              : 'border-red-500/40 bg-red-500/10 text-red-200'
          }`}
        >
          <span>{feedback.text}</span>
          <button
            type="button"
            onClick={() => setFeedback(null)}
            className="text-xs text-[var(--gala-muted)] hover:text-[var(--gala-text)] whitespace-nowrap"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Published Ceremony Winners Spotlight */}
      {siteConfig.phase >= 4 && winners.length > 0 && (
        <section className="rounded-2xl border-2 border-[var(--gala-accent)] bg-[var(--gala-surface)] p-6 sm:p-8 space-y-6">
          <div className="space-y-1">
            <p className="text-xs font-mono uppercase tracking-widest text-[var(--gala-accent)]">
              Ceremony Honours
            </p>
            <h2 className="font-display text-3xl sm:text-4xl font-semibold text-[var(--gala-text)]">
              Luminary 2026 Award Laureates
            </h2>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {winners.map((w) => (
              <div
                key={w.id}
                className="rounded-xl border border-[var(--gala-accent)]/40 bg-[var(--gala-bg)] p-6 space-y-2"
              >
                <p className="text-xs text-[var(--gala-accent)]">
                  {w.division === 'female' ? 'Female Division Laureate' : 'Male Division Laureate'} · {w.section}
                </p>
                <h3 className="font-display text-3xl font-semibold text-[var(--gala-text)]">
                  {w.name}
                </h3>
                <p className="text-sm italic text-[var(--gala-muted)]">
                  “{w.tagline}”
                </p>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Wax-Seal Receipt / Submitted State */}
      {receiptId ? (
        <div className="rounded-2xl border border-[var(--gala-accent)]/50 bg-[var(--gala-surface)] p-8 sm:p-10 text-center space-y-5 animate-seal">
          <div className="w-16 h-16 rounded-full bg-[var(--gala-accent)] text-[var(--gala-accent-ink)] mx-auto flex items-center justify-center shadow-[0_8px_30px_rgba(212,168,83,0.3)]">
            <Check className="w-7 h-7" aria-hidden="true" />
          </div>
          <div className="space-y-2 max-w-lg mx-auto">
            <p className="text-xs font-mono text-[var(--gala-accent)]">
              Luminary Ballot Sealed
            </p>
            <h2 className="font-display text-3xl font-semibold text-[var(--gala-text)]">
              Thank you for voting in Luminary 2026
            </h2>
            <p className="text-sm text-[var(--gala-muted)]">
              {showWaxSeal
                ? 'Your anonymous participation confirmation is ready below.'
                : 'Your ballot has already been recorded from this device.'}
            </p>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
            <button
              type="button"
              onClick={handleDownloadReceipt}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[var(--gala-accent)] text-[var(--gala-accent-ink)] text-xs font-semibold hover:bg-[var(--gala-accent-hover)] transition-colors"
            >
              <Download className="w-4 h-4" aria-hidden="true" />
              <span>Download Participation Receipt (.txt)</span>
            </button>
          </div>
        </div>
      ) : (
        <>
          {/* Ballot Controls Bar: Search + Progress */}
          <div className="rounded-2xl border border-[var(--gala-border)] bg-[var(--gala-surface)] p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="relative w-full sm:w-72">
              <Search
                className="w-3.5 h-3.5 text-[var(--gala-muted)] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <input
                type="search"
                value={candSearch}
                onChange={(e) => setCandSearch(e.target.value)}
                placeholder="Filter candidates..."
                aria-label="Filter ballot candidates"
                className="w-full pl-8 pr-3 py-2 rounded-lg bg-[var(--gala-bg)] border border-[var(--gala-border)] text-xs text-[var(--gala-text)]"
              />
            </div>

            <span className="font-mono text-xs tabular-nums text-[var(--gala-accent)] whitespace-nowrap">
              {selectionCount} of 2 Selected
            </span>
          </div>

          {/* Dual-Division Selection Columns */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            {/* Female Division Column */}
            <div className="space-y-4">
              <div className="flex items-center justify-between border-b border-[var(--gala-border)] pb-3">
                <div>
                  <p className="text-xs font-mono text-[var(--gala-accent)]">
                    Choice 01 · Required
                  </p>
                  <h2 className="font-display text-2xl font-semibold text-[var(--gala-text)]">
                    Female Division
                  </h2>
                </div>
                <span className="text-xs text-[var(--gala-muted)]">
                  {femalePickId ? '1 selected' : 'Pick 1'}
                </span>
              </div>

              <div className="space-y-3">
                {femaleCandidates.map((cand) => {
                  const selected = femalePickId === cand.id;
                  return (
                    <button
                      key={cand.id}
                      type="button"
                      onClick={() => setFemalePickId(selected ? null : cand.id)}
                      className={`w-full text-left rounded-xl border p-4 transition-colors flex items-start justify-between gap-4 ${
                        selected
                          ? 'border-[var(--gala-accent)] bg-[var(--gala-accent)]/12'
                          : 'border-[var(--gala-border)] bg-[var(--gala-surface)] hover:border-[var(--gala-accent)]/50'
                      }`}
                    >
                      <div className="space-y-1">
                        <p className="text-base font-semibold text-[var(--gala-text)]">
                          {cand.name}
                        </p>
                        <p className="text-xs text-[var(--gala-accent)]">
                          {cand.section} · {cand.club}
                        </p>
                        <p className="text-xs text-[var(--gala-muted)]">
                          “{cand.tagline}”
                        </p>
                      </div>
                      <span
                        className={`w-6 h-6 rounded-full border flex items-center justify-center shrink-0 mt-1 ${
                          selected
                            ? 'border-[var(--gala-accent)] bg-[var(--gala-accent)] text-[var(--gala-accent-ink)]'
                            : 'border-[var(--gala-border)]'
                        }`}
                      >
                        {selected && <Check className="w-3.5 h-3.5" aria-hidden="true" />}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Male Division Column */}
            <div className="space-y-4">
              <div className="flex items-center justify-between border-b border-[var(--gala-border)] pb-3">
                <div>
                  <p className="text-xs font-mono text-[var(--gala-accent)]">
                    Choice 02 · Required
                  </p>
                  <h2 className="font-display text-2xl font-semibold text-[var(--gala-text)]">
                    Male Division
                  </h2>
                </div>
                <span className="text-xs text-[var(--gala-muted)]">
                  {malePickId ? '1 selected' : 'Pick 1'}
                </span>
              </div>

              <div className="space-y-3">
                {maleCandidates.map((cand) => {
                  const selected = malePickId === cand.id;
                  return (
                    <button
                      key={cand.id}
                      type="button"
                      onClick={() => setMalePickId(selected ? null : cand.id)}
                      className={`w-full text-left rounded-xl border p-4 transition-colors flex items-start justify-between gap-4 ${
                        selected
                          ? 'border-[var(--gala-accent)] bg-[var(--gala-accent)]/12'
                          : 'border-[var(--gala-border)] bg-[var(--gala-surface)] hover:border-[var(--gala-accent)]/50'
                      }`}
                    >
                      <div className="space-y-1">
                        <p className="text-base font-semibold text-[var(--gala-text)]">
                          {cand.name}
                        </p>
                        <p className="text-xs text-[var(--gala-accent)]">
                          {cand.section} · {cand.club}
                        </p>
                        <p className="text-xs text-[var(--gala-muted)]">
                          “{cand.tagline}”
                        </p>
                      </div>
                      <span
                        className={`w-6 h-6 rounded-full border flex items-center justify-center shrink-0 mt-1 ${
                          selected
                            ? 'border-[var(--gala-accent)] bg-[var(--gala-accent)] text-[var(--gala-accent-ink)]'
                            : 'border-[var(--gala-border)]'
                        }`}
                      >
                        {selected && <Check className="w-3.5 h-3.5" aria-hidden="true" />}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Submit Ballot Action Bar */}
          <div className="rounded-2xl border border-[var(--gala-border)] bg-[var(--gala-surface)] p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-1">
              <p className="text-sm font-medium text-[var(--gala-text)]">
                {selectionCount === 2
                  ? 'Ready to seal your ballot'
                  : 'Select one Female and one Male candidate above'}
              </p>
              <p className="text-xs text-[var(--gala-muted)]">
                {!hasCandidatesPublished
                  ? 'Preview mode — candidate list will go live before voting day.'
                  : !siteConfig.votingOpen
                    ? 'Voting is currently paused.'
                    : 'One ballot per device. Votes are confidential.'}
              </p>
            </div>

            <button
              type="button"
              disabled={
                ballotBusy ||
                !hasCandidatesPublished ||
                !siteConfig.votingOpen ||
                selectionCount < 2
              }
              onClick={() => void handleSubmitLuminaryBallot()}
              className="px-6 py-3 rounded-xl bg-[var(--gala-accent)] text-[var(--gala-accent-ink)] text-xs sm:text-sm font-semibold hover:bg-[var(--gala-accent-hover)] disabled:opacity-45 transition-colors whitespace-nowrap shrink-0"
            >
              {ballotBusy ? 'Sealing Ballot...' : 'Seal & Submit Luminary Ballot'}
            </button>
          </div>
        </>
      )}
    </div>
  );
}
