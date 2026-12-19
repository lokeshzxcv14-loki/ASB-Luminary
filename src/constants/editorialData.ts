import type {
  Division,
  GalaThemeId,
  MemoryCategory,
  MemoryPhotoKey,
  SiteConfig,
} from '../types';

export const FAREWELL_IMAGES = {
  heroGala: '/src/assets/images/hero_luminary_gala_1797526568505.jpg',
  launchStage: '/src/assets/images/launch_curtain_stage_1797526568970.jpg',
  courtyard: '/src/assets/images/memory_courtyard_dusk_1797526569184.jpg',
  auditorium: '/src/assets/images/memory_auditorium_stage_1797526569504.jpg',
  classroom: '/src/assets/images/memory_senior_classroom_1797526570076.jpg',
  athletics: '/src/assets/images/memory_athletic_field_1797526569365.jpg',
} as const;

export const ASIAN_SCHOOL_BG_SLIDES: { src: string; alt: string }[] = [
  {
    src: '/assets/aistudio/image_0bfc2cde.png',
    alt: 'The Asian School, Bahrain main campus exterior',
  },
  {
    src: '/assets/aistudio/image_03fadc29.png',
    alt: 'The Asian School courtyard celebration with Bahrain flags',
  },
  {
    src: '/assets/aistudio/image_1a34f60b.png',
    alt: 'The Asian School Founder’s Day choir performance on stage',
  },
  {
    src: '/assets/aistudio/image_063dbb2e.png',
    alt: 'The Asian School Annual Day ceremony on the main auditorium stage',
  },
  {
    src: '/assets/aistudio/image_87353851.png',
    alt: 'The Asian School marching and bagpipe band lined along the red carpet',
  },
  {
    src: '/assets/aistudio/image_7bc50d9e.png',
    alt: 'Students playing basketball on the outdoor court at The Asian School',
  },
  {
    src: '/assets/aistudio/image_04aa143a.png',
    alt: 'The shaded campus playground courtyard at The Asian School',
  },
  {
    src: '/assets/aistudio/image_c3961ec3.png',
    alt: 'Students gathered inside The Asian School main assembly hall',
  },
];

export const GALA_THEMES: {
  id: GalaThemeId;
  label: string;
  swatch: string;
}[] = [
  { id: 'obsidian', label: 'Champagne Obsidian', swatch: '#D4A853' },
  { id: 'burgundy', label: 'Burgundy Gold', swatch: '#921D39' },
  { id: 'midnight', label: 'Midnight Royal', swatch: '#472369' },
  { id: 'emerald', label: 'Emerald Gala', swatch: '#136557' },
];

export const LUMINARY_TITLES: {
  index: string;
  title: string;
  description: string;
}[] = [
  {
    index: '01',
    title: 'Mr Luminary',
    description: 'The defining senior gentleman who lights up the Class of 2026.',
  },
  {
    index: '02',
    title: 'Ms Luminary',
    description: 'The defining senior lady whose grace and leadership inspire the batch.',
  },
  {
    index: '03',
    title: 'Ms Gorgeous',
    description: 'Effortless poise, timeless style, and unforgettable presence.',
  },
  {
    index: '04',
    title: 'Mr Handsome',
    description: 'Classic confidence, sharp presentation, and warm charisma.',
  },
  {
    index: '05',
    title: 'Ms Elegant',
    description: 'Carries every moment with quiet sophistication and dignity.',
  },
  {
    index: '06',
    title: 'Mr Charming',
    description: 'Brings easy smiles, kindness, and genuine warmth to every room.',
  },
  {
    index: '07',
    title: 'Ms Graceful',
    description: 'Composed under pressure and uplifting in every interaction.',
  },
  {
    index: '08',
    title: 'Mr Versatile',
    description: 'Shines equally across academics, stage, sports, and teamwork.',
  },
  {
    index: '09',
    title: 'Ms Radiance',
    description: 'Brightens the hardest days with unmistakable energy and positivity.',
  },
  {
    index: '10',
    title: 'Mr Charisma',
    description: 'Captivates a crowd naturally and brings the whole batch together.',
  },
  {
    index: '11',
    title: 'Ms Congeniality',
    description: 'A friend to every section and the heart of the senior corridor.',
  },
  {
    index: '12',
    title: 'Mr Congeniality',
    description: 'Always approachable, supportive, and ready to lend a hand.',
  },
];

export const PHASE_LABELS: Record<number, { name: string; summary: string }> = {
  1: {
    name: 'Registration',
    summary:
      'Seniors submit profiles and 2–3 minute introductions. Approved candidates enter the class showcase.',
  },
  2: {
    name: 'Luminary Voting',
    summary:
      'Cast a single-round ballot for the Class of 2026 Luminary titles.',
  },
  3: {
    name: 'Tally & Verification',
    summary:
      'Ballots are verified by the Farewell Committee ahead of the official Auditorium Ceremony reveal.',
  },
  4: {
    name: 'Auditorium Ceremony',
    summary:
      'The two Luminary Award laureates are revealed live in the auditorium and published here.',
  },
  5: {
    name: 'Permanent Archive',
    summary:
      'Class memories, handwritten autographs, study destinations, and personal yearbook keepsakes preserved.',
  },
};

export const MEMORY_PHOTO_OPTIONS: {
  key: MemoryPhotoKey;
  label: string;
  src?: string;
  caption: string;
}[] = [
  {
    key: 'courtyard',
    label: 'Courtyard Dusk',
    src: FAREWELL_IMAGES.courtyard,
    caption: 'Evening string lights in the senior quad',
  },
  {
    key: 'auditorium',
    label: 'Auditorium Stage',
    src: FAREWELL_IMAGES.auditorium,
    caption: 'Annual cultural showcase & applause',
  },
  {
    key: 'classroom',
    label: 'Senior Classroom',
    src: FAREWELL_IMAGES.classroom,
    caption: 'Late afternoon light in 12th Block',
  },
  {
    key: 'athletics',
    label: 'Track & Bleachers',
    src: FAREWELL_IMAGES.athletics,
    caption: 'Final inter-house track sunset',
  },
  {
    key: 'gala',
    label: 'Auditorium & Hall',
    src: FAREWELL_IMAGES.heroGala,
    caption: 'The Asian School main auditorium hall',
  },
  {
    key: 'none',
    label: 'Typography Card Only',
    caption: 'Editorial quote card without photo',
  },
];

export const MEMORY_CATEGORIES: MemoryCategory[] = [
  'Courtyard & Breaks',
  'Stage & Festivals',
  'Classroom Chronicles',
  'Athletics & Trips',
  'Senior Year',
];

export const COUNTRY_DESTINATIONS: { code: string; name: string }[] = [
  { code: 'BH', name: 'Bahrain' },
  { code: 'IN', name: 'India' },
  { code: 'GB', name: 'United Kingdom' },
  { code: 'US', name: 'United States' },
  { code: 'CA', name: 'Canada' },
  { code: 'AE', name: 'United Arab Emirates' },
  { code: 'AU', name: 'Australia' },
  { code: 'SG', name: 'Singapore' },
  { code: 'DE', name: 'Germany' },
  { code: 'NL', name: 'Netherlands' },
  { code: 'IE', name: 'Ireland' },
  { code: 'MY', name: 'Malaysia' },
];

export const DEFAULT_SITE_CONFIG: SiteConfig = {
  eventTitle: 'Luminary 2026',
  subtitle:
    'One last chapter together—celebrating the friends, laughter, and memories that made the Class of 2026 unforgettable.',
  eventDate: 'Monday, January 11, 2027 · 8:00 AM',
  venue: 'The Asian School',
  dressCode: 'School Formal',
  launchScreenMessage:
    'Twelve years in the making. Step inside the official Class of 2026 Farewell portal for the Luminary showcase, voting booth, memory archive, and keepsake studio.',
  phase: 2,
  ceremonyDateIso: '2027-01-11T08:00:00',
  roundClosesIso: '2027-01-01T08:00:00',
  announcement: '',
  maintenanceMode: false,
  votingOpen: true,
  showLiveResults: true,
  memoriesOpen: true,
};

export const EVENING_PROGRAMME = [
  {
    index: '01.',
    time: '8:00 AM',
    title: 'Campus Arrivals & Morning Portrait Studio',
    detail:
      'Welcome gathering at The Asian School foyer, archival yearbook signing, and senior portraits.',
  },
  {
    index: '02.',
    time: '9:00 AM',
    title: 'The Principal’s Valedictory Address',
    detail:
      'Opening remarks from school leadership, faculty reflections, and the ceremonial lighting of the Luminary Torch.',
  },
  {
    index: '03.',
    time: '9:45 AM',
    title: 'Batch Film & Memory Wall Projection',
    detail:
      'A curated twelve-minute reel combining candid campus footage with live senior submissions from the Memory Wall.',
  },
  {
    index: '04.',
    time: '10:30 AM',
    title: 'Luminary 2026 Award Presentation',
    detail:
      'Official announcement and stage felicitation of the Male & Female Luminary 2026 Award laureates.',
  },
  {
    index: '05.',
    time: '11:30 AM',
    title: 'Farewell Brunch & Yearbook Exchange',
    detail:
      'Seated senior brunch followed by music, autograph signing, and courtyard group photographs.',
  },
] as const;

export interface StarterCandidateSeed {
  id: string;
  name: string;
  section: string;
  division: Division;
  tagline: string;
  bio: string;
  club: string;
  isFinalist: boolean;
}

export const STARTER_CANDIDATES_SEED: StarterCandidateSeed[] = [
  {
    id: 'cand_ananya_nair',
    name: 'Ananya Nair',
    section: '12-A',
    division: 'female',
    tagline: 'Leading with calm curiosity through every challenge',
    bio: 'Twelve years in these corridors taught me that leadership is rarely loud. Between Science Olympiad prep and mentoring Grade 9 labs, my happiest hours were helping teammates find their footing before every showcase.',
    club: 'Science Club',
    isFinalist: true,
  },
  {
    id: 'cand_rohan_menon',
    name: 'Rohan Menon',
    section: '12-B',
    division: 'male',
    tagline: 'Turning late-evening rehearsals into lasting friendships',
    bio: 'Debate tournaments and annual day backstage shifts turned classmates into family. Thank you to every teacher who let us stay after the final bell to finish one more round.',
    club: 'Debate Team',
    isFinalist: true,
  },
  {
    id: 'cand_diya_das',
    name: 'Diya Das',
    section: '12-C',
    division: 'female',
    tagline: 'A storyteller at heart and keeper of senior chronicles',
    bio: 'Editing the school magazine gave me a front-row seat to the quiet brilliance of our batch—artists, coders, athletes, and friends who showed up when it mattered.',
    club: 'School Magazine',
    isFinalist: true,
  },
  {
    id: 'cand_ishaan_roy',
    name: 'Ishaan Roy',
    section: '12-D',
    division: 'male',
    tagline: 'Always ready for the next match and the team huddle',
    bio: 'Whether we won on the turf or ran laps in the afternoon heat, the football squad taught me resilience, respect, and why you never walk off the field without thanking the bench.',
    club: 'Football Varsity',
    isFinalist: true,
  },
  {
    id: 'cand_meera_mathew',
    name: 'Meera Mathew',
    section: '12-E',
    division: 'female',
    tagline: 'Making music and bringing every hallway chorus together',
    bio: 'Our choir rehearsals started with five nervous singers and grew into an auditorium tradition. I will always remember our final cultural night encore.',
    club: 'School Choir',
    isFinalist: true,
  },
  {
    id: 'cand_kabir_sen',
    name: 'Kabir Sen',
    section: '12-A',
    division: 'male',
    tagline: 'Curious minds build better things together',
    bio: 'From soldering bots ten minutes before regional judging to organizing the STEM fair, robotics gave our section a second home after school.',
    club: 'Robotics Guild',
    isFinalist: true,
  },
  {
    id: 'cand_tara_joseph',
    name: 'Tara Joseph',
    section: '12-D',
    division: 'female',
    tagline: 'Learning to lead by listening first',
    bio: 'Serving on the Student Council gave me a reason to look forward to school every morning—making space at the table for younger students just as seniors once did for me.',
    club: 'Student Council',
    isFinalist: true,
  },
  {
    id: 'cand_armaan_singh',
    name: 'Armaan Singh',
    section: '12-E',
    division: 'male',
    tagline: 'Building bridges through community service',
    bio: 'Weekend outreach drives and campus recycling campaigns showed me how much our batch cares about leaving every place warmer than we found it.',
    club: 'Community Service',
    isFinalist: true,
  },
  {
    id: 'cand_sara_ali',
    name: 'Sara Ali',
    section: '12-A',
    division: 'female',
    tagline: 'Framing the candid moments everyone else misses',
    bio: 'Carrying a camera across sports days and winter carnivals meant collecting thousands of smiles I get to hand back to the batch forever.',
    club: 'Photography Club',
    isFinalist: true,
  },
  {
    id: 'cand_dev_rao',
    name: 'Dev Rao',
    section: '12-B',
    division: 'male',
    tagline: 'Science, shared study guides, and good friends',
    bio: 'Pre-board evenings were survivable only because we turned the library corner into a group workshop where nobody got left behind.',
    club: 'Peer Mentoring',
    isFinalist: true,
  },
  {
    id: 'cand_aisha_varghese',
    name: 'Aisha Varghese',
    section: '12-C',
    division: 'female',
    tagline: 'Finding clarity and courage on the MUN floor',
    bio: 'Model UN taught me how to disagree thoughtfully and collaborate fiercely—skills I will carry straight into university.',
    club: 'Model UN',
    isFinalist: true,
  },
  {
    id: 'cand_arjun_rahman',
    name: 'Arjun Rahman',
    section: '12-D',
    division: 'male',
    tagline: 'Lighting the stage so classmates can shine',
    bio: 'Running backstage sound and stage cues for three consecutive annual days taught me the joy of making everyone else’s performance unforgettable.',
    club: 'Stage & Tech Crew',
    isFinalist: true,
  },
];

export interface StarterCategorySeed {
  id: string;
  title: string;
  description: string;
  order: number;
  nominees: {
    id: string;
    name: string;
    section: string;
    tagline: string;
  }[];
}

// The 6 Fun Awards Categories from ASB Luminary
export const STARTER_BALLOT_SLATE: StarterCategorySeed[] = [
  {
    id: 'best_smile',
    title: 'Best Smile',
    description: 'The smile that brightens a Monday morning.',
    order: 1,
    nominees: [
      { id: 'nom_smile_sara', name: 'Sara Ali', section: '12-A', tagline: 'Photography Club · Always beaming' },
      { id: 'nom_smile_rohan', name: 'Rohan Menon', section: '12-B', tagline: 'Debate Team · Infectious warmth' },
      { id: 'nom_smile_meera', name: 'Meera Mathew', section: '12-E', tagline: 'School Choir · Joyful presence' },
    ],
  },
  {
    id: 'class_comedian',
    title: 'Class Comedian',
    description: 'The one who makes everyone laugh together.',
    order: 2,
    nominees: [
      { id: 'nom_com_ishaan', name: 'Ishaan Roy', section: '12-D', tagline: 'Locker room & homeroom wit' },
      { id: 'nom_com_arjun', name: 'Arjun Rahman', section: '12-D', tagline: 'Unbeatable timing on stage' },
      { id: 'nom_com_diya', name: 'Diya Das', section: '12-C', tagline: 'Quickest one-liners in 12-C' },
    ],
  },
  {
    id: 'most_helpful',
    title: 'Most Helpful',
    description: 'Always there with a hand or an extra set of notes.',
    order: 3,
    nominees: [
      { id: 'nom_help_dev', name: 'Dev Rao', section: '12-B', tagline: 'Physics & Calculus rescue notes' },
      { id: 'nom_help_ananya', name: 'Ananya Nair', section: '12-A', tagline: 'Always first to tutor before finals' },
      { id: 'nom_help_tara', name: 'Tara Joseph', section: '12-D', tagline: 'Dependable in every council task' },
    ],
  },
  {
    id: 'creative_spark',
    title: 'Creative Spark',
    description: 'Turns every project into something original.',
    order: 4,
    nominees: [
      { id: 'nom_cre_kabir', name: 'Kabir Sen', section: '12-A', tagline: 'Robotics & stage engineering' },
      { id: 'nom_cre_sara', name: 'Sara Ali', section: '12-A', tagline: 'Visual storyteller & lens lead' },
      { id: 'nom_cre_diya', name: 'Diya Das', section: '12-C', tagline: 'Yearbook & magazine design' },
    ],
  },
  {
    id: 'school_spirit',
    title: 'School Spirit',
    description: 'Cheering the loudest for everyone else.',
    order: 5,
    nominees: [
      { id: 'nom_spi_armaan', name: 'Armaan Singh', section: '12-E', tagline: 'Never misses an inter-house match' },
      { id: 'nom_spi_tara', name: 'Tara Joseph', section: '12-D', tagline: 'Front row at every assembly' },
      { id: 'nom_spi_ishaan', name: 'Ishaan Roy', section: '12-D', tagline: 'Rallying every section together' },
    ],
  },
  {
    id: 'best_listener',
    title: 'Best Listener',
    description: 'Makes you feel heard, even on the quiet days.',
    order: 6,
    nominees: [
      { id: 'nom_lis_aisha', name: 'Aisha Varghese', section: '12-C', tagline: 'Calm advice during college season' },
      { id: 'nom_lis_meera', name: 'Meera Mathew', section: '12-E', tagline: 'Kindest confidante in 12th block' },
      { id: 'nom_lis_dev', name: 'Dev Rao', section: '12-B', tagline: 'Steady friend through every stress' },
    ],
  },
];

export const STARTER_MEMORIES_SEED: {
  id: string;
  authorName: string;
  section: string;
  category: MemoryCategory;
  title: string;
  story: string;
  quote: string;
  photoKey: MemoryPhotoKey;
  featured: boolean;
}[] = [
  {
    id: 'mem_courtyard_rain_01',
    authorName: 'Diya Das',
    section: '12-C',
    category: 'Courtyard & Breaks',
    title: 'The November Rainstorm After Pre-Boards',
    story:
      'Half our section got stranded under the brick arcade waiting out an unexpected downpour with canteen samosas and an acoustic guitar. Nobody checked the time for two straight hours.',
    quote:
      'We thought we were just waiting for the rain to stop; turns out we were memorising how it felt to be here together.',
    photoKey: 'courtyard',
    featured: true,
  },
  {
    id: 'mem_stage_encore_02',
    authorName: 'Meera Mathew',
    section: '12-E',
    category: 'Stage & Festivals',
    title: 'Three Encores on Cultural Night',
    story:
      'When the auditorium sound cut out mid-chorus during our final inter-school showcase, four hundred seniors sang the bridge from the balcony until the mics came back on.',
    quote: 'No soundboard failure could quiet an entire graduating batch.',
    photoKey: 'auditorium',
    featured: true,
  },
  {
    id: 'mem_classroom_golden_03',
    authorName: 'Dev Rao',
    section: '12-B',
    category: 'Classroom Chronicles',
    title: 'Last Lab Session in 12th Block',
    story:
      'Packing up our titration stands and signing the back of the chalk duster while golden hour stretched across the wooden desks. Even our strictest lab instructor stayed back for tea.',
    quote: 'Twelve years of bells, and that final silence felt the loudest.',
    photoKey: 'classroom',
    featured: false,
  },
  {
    id: 'mem_track_relay_04',
    authorName: 'Ishaan Roy',
    section: '12-D',
    category: 'Athletics & Trips',
    title: '4x400m Final Lap at Dusk',
    story:
      'Running the anchor leg with the entire twelfth-grade block leaning over the wooden bleachers. We lost first place by two tenths of a second, and still celebrated for an hour on the turf.',
    quote: 'The scoreboard fades, the roar from the bleachers stays.',
    photoKey: 'athletics',
    featured: false,
  },
];
