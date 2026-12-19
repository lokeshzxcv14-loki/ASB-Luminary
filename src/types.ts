import type { Timestamp } from 'firebase/firestore';

export type NavSection = 'hub' | 'luminary' | 'voting' | 'memories';

export type LuminarySubSection =
  | 'overview'
  | 'roadmap'
  | 'candidates'
  | 'programme'
  | 'keepsakes';

export type VotingSubSection = 'luminary' | 'awards';
export type MemoriesSubSection = 'wall' | 'autographs' | 'capsule' | 'yearbook';

export type GalaThemeId = 'obsidian' | 'burgundy' | 'midnight' | 'emerald';

export type Division = 'male' | 'female';

export type VoterGroup = 'student' | 'teacher';

export type MemoryCategory =
  | 'Courtyard & Breaks'
  | 'Stage & Festivals'
  | 'Classroom Chronicles'
  | 'Athletics & Trips'
  | 'Senior Year';

export type MemoryPhotoKey =
  | 'courtyard'
  | 'auditorium'
  | 'classroom'
  | 'athletics'
  | 'gala'
  | 'none';

export interface SiteConfig {
  eventTitle: string;
  subtitle: string;
  eventDate: string;
  venue: string;
  dressCode: string;
  launchScreenMessage: string;
  phase: number; // 1: Registration, 2: Round 1, 3: Final, 4: Ceremony, 5: Archive
  ceremonyDateIso: string;
  roundClosesIso: string;
  announcement: string;
  maintenanceMode: boolean;
  votingOpen: boolean;
  showLiveResults: boolean;
  memoriesOpen: boolean;
  updatedAt?: Timestamp | null;
}

export interface Candidate {
  id: string;
  name: string;
  section: string;
  division: Division;
  tagline: string;
  bio: string;
  club: string;
  approved: boolean;
  isFinalist: boolean;
  isWinner: boolean;
  studentVotesR1: number;
  teacherVotesR1: number;
  studentVotesFinal: number;
  teacherVotesFinal: number;
  lastBallotId?: string;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export interface LuminaryBallot {
  id: string;
  round: 1 | 2;
  voterGroup: VoterGroup;
  maleCandidateId: string;
  femaleCandidateId: string;
  voterToken: string;
  hourOfDay: number;
  createdAt?: Timestamp | null;
}

export interface VotingCategory {
  id: string;
  title: string;
  description: string;
  order: number;
  isActive: boolean;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export interface Nominee {
  id: string;
  categoryId: string;
  name: string;
  section: string;
  tagline: string;
  voteCount: number;
  lastBallotId?: string;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export interface StudyDestination {
  id: string;
  countryCode: string;
  countryName: string;
  studentCount: number;
  updatedAt?: Timestamp | null;
}

export interface MemoryPost {
  id: string;
  authorName: string;
  section: string;
  category: MemoryCategory;
  title: string;
  story: string;
  quote: string;
  photoKey: MemoryPhotoKey;
  approved: boolean;
  featured: boolean;
  heartsCount: number;
  reportCount: number;
  reportReason: string;
  createdAt?: Timestamp | null;
}

export interface AutographEntry {
  id: string;
  author: string;
  inkDataUrl: string;
  createdAtIso: string;
}

export interface TimeCapsuleLetter {
  body: string;
  sealedAtIso: string;
  unlocksIso: string;
}

export const FIELD_LIMITS = {
  EVENT_TITLE_MAX: 80,
  SUBTITLE_MAX: 200,
  EVENT_DATE_MAX: 64,
  VENUE_MAX: 120,
  DRESS_CODE_MAX: 80,
  LAUNCH_MESSAGE_MAX: 260,
  ANNOUNCEMENT_MAX: 240,
  CANDIDATE_NAME_MAX: 80,
  CANDIDATE_SECTION_MAX: 40,
  CANDIDATE_TAGLINE_MAX: 180,
  CANDIDATE_BIO_MIN: 10,
  CANDIDATE_BIO_MAX: 800,
  CANDIDATE_CLUB_MAX: 60,
  CATEGORY_TITLE_MAX: 80,
  CATEGORY_DESC_MAX: 240,
  NOMINEE_NAME_MAX: 80,
  NOMINEE_SECTION_MAX: 40,
  NOMINEE_TAGLINE_MAX: 180,
  MEMORY_AUTHOR_MAX: 60,
  MEMORY_SECTION_MAX: 40,
  MEMORY_TITLE_MAX: 100,
  MEMORY_STORY_MIN: 10,
  MEMORY_STORY_MAX: 600,
  MEMORY_QUOTE_MAX: 180,
  REPORT_REASON_MAX: 200,
  ID_REGEX: /^[a-zA-Z0-9_-]+$/,
} as const;
