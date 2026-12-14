import { STARTING_CREDITS, STATE_VERSION } from './constants';
import type { AppState, Booking, LedgerEntry, Member, Offer, Slot } from './types';

function addHoursIso(base: Date, hours: number): string {
  return new Date(base.getTime() + hours * 60 * 60 * 1000).toISOString();
}

function formatDateCompact(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}${m}${d}`;
}

export function createSeedState(now: Date = new Date()): AppState {
  const createdAt = now.toISOString();
  const dayCode = formatDateCompact(now);

  const members: Member[] = [
    { id: 'diya', name: 'Diya', avatarColor: '#4f46e5', startingCredits: STARTING_CREDITS },
    { id: 'meera', name: 'Meera', avatarColor: '#0d9488', startingCredits: STARTING_CREDITS },
    { id: 'kabir', name: 'Kabir', avatarColor: '#d97706', startingCredits: STARTING_CREDITS },
    { id: 'aarav', name: 'Aarav', avatarColor: '#e11d48', startingCredits: STARTING_CREDITS },
    { id: 'rohan', name: 'Rohan', avatarColor: '#2563eb', startingCredits: STARTING_CREDITS },
  ];

  const offers: Offer[] = [
    {
      id: 'O01',
      mentorId: 'aarav',
      title: 'Conversational Spanish',
      description: 'Practice everyday greetings, café conversations, and natural pronunciation through short guided dialogues.',
      category: 'Languages',
      level: 'Beginner',
      durationMin: 60,
      cost: 3,
      seedRatingTotal: 14,
      seedRatingCount: 3,
      createdAt,
    },
    {
      id: 'O02',
      mentorId: 'diya',
      title: 'Python Basics',
      description: 'Hands-on introduction to variables, loops, functions, and lists with bite-sized exercises you can reuse.',
      category: 'Programming',
      level: 'Beginner',
      durationMin: 60,
      cost: 3,
      seedRatingTotal: 19,
      seedRatingCount: 4,
      createdAt,
    },
    {
      id: 'O03',
      mentorId: 'diya',
      title: 'React Hooks Deep Dive',
      description: 'Master useEffect dependencies, custom hooks, memoization trade-offs, and debugging stale closures.',
      category: 'Programming',
      level: 'Advanced',
      durationMin: 60,
      cost: 5,
      seedRatingTotal: 10,
      seedRatingCount: 2,
      createdAt,
    },
    {
      id: 'O04',
      mentorId: 'kabir',
      title: 'Guitar Chords',
      description: 'Build clean transitions across open chords, steady strumming patterns, and play your first two songs.',
      category: 'Music',
      level: 'Beginner',
      durationMin: 30,
      cost: 2,
      seedRatingTotal: 9,
      seedRatingCount: 2,
      createdAt,
    },
    {
      id: 'O05',
      mentorId: 'kabir',
      title: 'Tabla Rhythm Patterns',
      description: 'Learn foundational bols, teentaal cycles, and clap-counting exercises to sharpen your sense of rhythm.',
      category: 'Music',
      level: 'Intermediate',
      durationMin: 60,
      cost: 4,
      seedRatingTotal: 14,
      seedRatingCount: 3,
      createdAt,
    },
    {
      id: 'O06',
      mentorId: 'meera',
      title: 'Figma Prototyping',
      description: 'Create interactive flows with smart animate, reusable components, and auto-layout ready for handoff.',
      category: 'Design',
      level: 'Intermediate',
      durationMin: 60,
      cost: 3,
      seedRatingTotal: 15,
      seedRatingCount: 3,
      createdAt,
    },
    {
      id: 'O07',
      mentorId: 'meera',
      title: 'Poster Design Basics',
      description: 'Understand hierarchy, grid alignment, font pairing, and contrast by critiquing and fixing a real poster.',
      category: 'Design',
      level: 'Beginner',
      durationMin: 30,
      cost: 1,
      seedRatingTotal: 8,
      seedRatingCount: 2,
      createdAt,
    },
    {
      id: 'O08',
      mentorId: 'rohan',
      title: 'Calculus: Integration',
      description: 'Work through substitution, integration by parts, and partial fractions with clear exam-style problems.',
      category: 'Academics',
      level: 'Intermediate',
      durationMin: 60,
      cost: 4,
      seedRatingTotal: 13,
      seedRatingCount: 3,
      createdAt,
    },
    {
      id: 'O09',
      mentorId: 'rohan',
      title: 'Probability Problem Solving',
      description: 'Conditional probability, Bayes theorem, and discrete distributions tackled through tricky practice sets.',
      category: 'Academics',
      level: 'Advanced',
      durationMin: 60,
      cost: 5,
      seedRatingTotal: 9,
      seedRatingCount: 2,
      createdAt,
    },
    {
      id: 'O10',
      mentorId: 'aarav',
      title: 'Git and GitHub Workflow',
      description: 'Branching, rebasing, resolving merge conflicts, and writing clean pull requests without fear.',
      category: 'Programming',
      level: 'Intermediate',
      durationMin: 30,
      cost: 2,
      seedRatingTotal: 0,
      seedRatingCount: 0,
      createdAt,
    },
    {
      id: 'O11',
      mentorId: 'diya',
      title: 'Public Speaking Practice',
      description: 'Deliver a 3-minute pitch, tame filler words, and leave with structured, actionable delivery feedback.',
      category: 'Communication',
      level: 'Beginner',
      durationMin: 30,
      cost: 2,
      seedRatingTotal: 13,
      seedRatingCount: 3,
      createdAt,
    },
    {
      id: 'O12',
      mentorId: 'rohan',
      title: 'French Pronunciation',
      description: 'Decode nasal vowels, silent letters, and liaison rules with short listen-and-repeat drills.',
      category: 'Languages',
      level: 'Beginner',
      durationMin: 30,
      cost: 1,
      seedRatingTotal: 0,
      seedRatingCount: 0,
      createdAt,
    },
    {
      id: 'O13',
      mentorId: 'aarav',
      title: 'Video Editing Essentials',
      description: 'Cut pacing, J-cuts, clean audio leveling, and export presets for crisp student projects and reels.',
      category: 'Design',
      level: 'Intermediate',
      durationMin: 60,
      cost: 3,
      seedRatingTotal: 12,
      seedRatingCount: 3,
      createdAt,
    },
  ];

  // Relative slots over next 7 days (O09 intentionally has only past slots -> Fully Booked)
  const slots: Slot[] = [
    // O01 - Aarav (60m)
    { id: 'S01-1', offerId: 'O01', startAt: addHoursIso(now, 1) }, // Taken by Meera
    { id: 'S01-2', offerId: 'O01', startAt: addHoursIso(now, 25) },
    { id: 'S01-3', offerId: 'O01', startAt: addHoursIso(now, 49) },
    { id: 'S01-4', offerId: 'O01', startAt: addHoursIso(now, 73) },

    // O02 - Diya (60m)
    { id: 'S02-1', offerId: 'O02', startAt: addHoursIso(now, 5) }, // Taken by Meera
    { id: 'S02-2', offerId: 'O02', startAt: addHoursIso(now, 28) },
    { id: 'S02-3', offerId: 'O02', startAt: addHoursIso(now, 52) },
    { id: 'S02-4', offerId: 'O02', startAt: addHoursIso(now, 76) },

    // O03 - Diya (60m)
    { id: 'S03-1', offerId: 'O03', startAt: addHoursIso(now, 8) },
    { id: 'S03-2', offerId: 'O03', startAt: addHoursIso(now, 32) },
    { id: 'S03-3', offerId: 'O03', startAt: addHoursIso(now, 56) },
    { id: 'S03-4', offerId: 'O03', startAt: addHoursIso(now, 80) },

    // O04 - Kabir (30m)
    { id: 'S04-1', offerId: 'O04', startAt: addHoursIso(now, -3) }, // Completed by Aarav
    { id: 'S04-2', offerId: 'O04', startAt: addHoursIso(now, 10) },
    { id: 'S04-3', offerId: 'O04', startAt: addHoursIso(now, 34) },
    { id: 'S04-4', offerId: 'O04', startAt: addHoursIso(now, 58) },

    // O05 - Kabir (60m)
    { id: 'S05-1', offerId: 'O05', startAt: addHoursIso(now, 12) },
    { id: 'S05-2', offerId: 'O05', startAt: addHoursIso(now, 36) },
    { id: 'S05-3', offerId: 'O05', startAt: addHoursIso(now, 60) },
    { id: 'S05-4', offerId: 'O05', startAt: addHoursIso(now, 84) },

    // O06 - Meera (60m)
    { id: 'S06-1', offerId: 'O06', startAt: addHoursIso(now, 14) },
    { id: 'S06-2', offerId: 'O06', startAt: addHoursIso(now, 39) },
    { id: 'S06-3', offerId: 'O06', startAt: addHoursIso(now, 63) },
    { id: 'S06-4', offerId: 'O06', startAt: addHoursIso(now, 87) },

    // O07 - Meera (30m)
    { id: 'S07-1', offerId: 'O07', startAt: addHoursIso(now, -0.5) }, // Started 30m ago, taken by Rohan
    { id: 'S07-2', offerId: 'O07', startAt: addHoursIso(now, 16) },
    { id: 'S07-3', offerId: 'O07', startAt: addHoursIso(now, 40) },
    { id: 'S07-4', offerId: 'O07', startAt: addHoursIso(now, 64) },

    // O08 - Rohan (60m)
    { id: 'S08-1', offerId: 'O08', startAt: addHoursIso(now, 18) },
    { id: 'S08-2', offerId: 'O08', startAt: addHoursIso(now, 42) },
    { id: 'S08-3', offerId: 'O08', startAt: addHoursIso(now, 66) },
    { id: 'S08-4', offerId: 'O08', startAt: addHoursIso(now, 90) },

    // O09 - Rohan (60m) - Fully Booked (only past slots)
    { id: 'S09-1', offerId: 'O09', startAt: addHoursIso(now, -48) },
    { id: 'S09-2', offerId: 'O09', startAt: addHoursIso(now, -24) },

    // O10 - Aarav (30m)
    { id: 'S10-1', offerId: 'O10', startAt: addHoursIso(now, 6) }, // Taken by Kabir
    { id: 'S10-2', offerId: 'O10', startAt: addHoursIso(now, 30) },
    { id: 'S10-3', offerId: 'O10', startAt: addHoursIso(now, 54) },
    { id: 'S10-4', offerId: 'O10', startAt: addHoursIso(now, 78) },

    // O11 - Diya (30m)
    { id: 'S11-1', offerId: 'O11', startAt: addHoursIso(now, 26) }, // Taken by Kabir
    { id: 'S11-2', offerId: 'O11', startAt: addHoursIso(now, 38) },
    { id: 'S11-3', offerId: 'O11', startAt: addHoursIso(now, 62) },
    { id: 'S11-4', offerId: 'O11', startAt: addHoursIso(now, 86) },

    // O12 - Rohan (30m)
    { id: 'S12-1', offerId: 'O12', startAt: addHoursIso(now, 50) }, // Taken by Kabir
    { id: 'S12-2', offerId: 'O12', startAt: addHoursIso(now, 70) },
    { id: 'S12-3', offerId: 'O12', startAt: addHoursIso(now, 94) },
    { id: 'S12-4', offerId: 'O12', startAt: addHoursIso(now, 118) },

    // O13 - Aarav (60m) - First slot intentionally overlaps Meera's O02 (+5h)
    { id: 'S13-1', offerId: 'O13', startAt: addHoursIso(now, 5) },
    { id: 'S13-2', offerId: 'O13', startAt: addHoursIso(now, 29) },
    { id: 'S13-3', offerId: 'O13', startAt: addHoursIso(now, 53) },
    { id: 'S13-4', offerId: 'O13', startAt: addHoursIso(now, 96) },
  ];

  const bookings: Booking[] = [
    // Meera: O02 in 5 hours (cost 3)
    {
      id: `SS-${dayCode}-1001`,
      offerId: 'O02',
      slotId: 'S02-1',
      learnerId: 'meera',
      mentorId: 'diya',
      startAt: addHoursIso(now, 5),
      durationMin: 60,
      cost: 3,
      status: 'Booked',
      rating: null,
      createdAt: addHoursIso(now, -2),
      cancelledAt: null,
      completedAt: null,
      refundAmount: null,
    },
    // Meera: O01 in 1 hour (cost 3)
    {
      id: `SS-${dayCode}-1002`,
      offerId: 'O01',
      slotId: 'S01-1',
      learnerId: 'meera',
      mentorId: 'aarav',
      startAt: addHoursIso(now, 1),
      durationMin: 60,
      cost: 3,
      status: 'Booked',
      rating: null,
      createdAt: addHoursIso(now, -1.5),
      cancelledAt: null,
      completedAt: null,
      refundAmount: null,
    },
    // Kabir: O10 (cost 2), O11 (cost 2), O12 (cost 1) -> 3 active bookings
    {
      id: `SS-${dayCode}-1003`,
      offerId: 'O10',
      slotId: 'S10-1',
      learnerId: 'kabir',
      mentorId: 'aarav',
      startAt: addHoursIso(now, 6),
      durationMin: 30,
      cost: 2,
      status: 'Booked',
      rating: null,
      createdAt: addHoursIso(now, -4),
      cancelledAt: null,
      completedAt: null,
      refundAmount: null,
    },
    {
      id: `SS-${dayCode}-1004`,
      offerId: 'O11',
      slotId: 'S11-1',
      learnerId: 'kabir',
      mentorId: 'diya',
      startAt: addHoursIso(now, 26),
      durationMin: 30,
      cost: 2,
      status: 'Booked',
      rating: null,
      createdAt: addHoursIso(now, -3.5),
      cancelledAt: null,
      completedAt: null,
      refundAmount: null,
    },
    {
      id: `SS-${dayCode}-1005`,
      offerId: 'O12',
      slotId: 'S12-1',
      learnerId: 'kabir',
      mentorId: 'rohan',
      startAt: addHoursIso(now, 50),
      durationMin: 30,
      cost: 1,
      status: 'Booked',
      rating: null,
      createdAt: addHoursIso(now, -3),
      cancelledAt: null,
      completedAt: null,
      refundAmount: null,
    },
    // Aarav: Completed O04 (cost 2), not yet rated
    {
      id: `SS-${dayCode}-1006`,
      offerId: 'O04',
      slotId: 'S04-1',
      learnerId: 'aarav',
      mentorId: 'kabir',
      startAt: addHoursIso(now, -3),
      durationMin: 30,
      cost: 2,
      status: 'Completed',
      rating: null,
      createdAt: addHoursIso(now, -10),
      cancelledAt: null,
      completedAt: addHoursIso(now, -2),
      refundAmount: null,
    },
    // Rohan: Booked O07, started 30 minutes ago (cost 1) -> Meera completes it
    {
      id: `SS-${dayCode}-1007`,
      offerId: 'O07',
      slotId: 'S07-1',
      learnerId: 'rohan',
      mentorId: 'meera',
      startAt: addHoursIso(now, -0.5),
      durationMin: 30,
      cost: 1,
      status: 'Booked',
      rating: null,
      createdAt: addHoursIso(now, -5),
      cancelledAt: null,
      completedAt: null,
      refundAmount: null,
    },
  ];

  const ledger: LedgerEntry[] = [
    { id: 'L-1001', memberId: 'meera', bookingId: `SS-${dayCode}-1001`, type: 'booking', amount: -3, createdAt: addHoursIso(now, -2) },
    { id: 'L-1002', memberId: 'meera', bookingId: `SS-${dayCode}-1002`, type: 'booking', amount: -3, createdAt: addHoursIso(now, -1.5) },
    { id: 'L-1003', memberId: 'kabir', bookingId: `SS-${dayCode}-1003`, type: 'booking', amount: -2, createdAt: addHoursIso(now, -4) },
    { id: 'L-1004', memberId: 'kabir', bookingId: `SS-${dayCode}-1004`, type: 'booking', amount: -2, createdAt: addHoursIso(now, -3.5) },
    { id: 'L-1005', memberId: 'kabir', bookingId: `SS-${dayCode}-1005`, type: 'booking', amount: -1, createdAt: addHoursIso(now, -3) },
    { id: 'L-1006', memberId: 'aarav', bookingId: `SS-${dayCode}-1006`, type: 'booking', amount: -2, createdAt: addHoursIso(now, -10) },
    { id: 'L-1007', memberId: 'kabir', bookingId: `SS-${dayCode}-1006`, type: 'earning', amount: 2, createdAt: addHoursIso(now, -2) },
    { id: 'L-1008', memberId: 'rohan', bookingId: `SS-${dayCode}-1007`, type: 'booking', amount: -1, createdAt: addHoursIso(now, -5) },
  ];

  return {
    version: STATE_VERSION,
    activeMemberId: 'diya',
    members,
    offers,
    slots,
    bookings,
    ledger,
    pool: [],
  };
}
