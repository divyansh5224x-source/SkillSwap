import type { Category, DurationMin, Level, TabId } from './types';

export const ROLL_NO = '2601040009';
export const STORAGE_KEY = 'skillswap:v1';
export const UI_STORAGE_KEY = 'skillswap:ui';
export const STATE_VERSION = 1;
export const STARTING_CREDITS = 10;
export const MAX_ACTIVE_BOOKINGS = 3;
export const FULL_REFUND_WINDOW_MS = 2 * 60 * 60 * 1000;
export const SEVEN_DAYS_MS = 7 * 24 * 60 * 60 * 1000;

export const CATEGORIES: Category[] = [
  'Programming',
  'Design',
  'Music',
  'Languages',
  'Academics',
  'Communication',
];

export const LEVELS: Level[] = ['Beginner', 'Intermediate', 'Advanced'];

export const DURATIONS: DurationMin[] = [30, 60];

export const TABS: { id: TabId; label: string; shortLabel: string }[] = [
  { id: 'marketplace', label: 'Marketplace', shortLabel: 'Market' },
  { id: 'wallet', label: 'Wallet', shortLabel: 'Wallet' },
  { id: 'sessions', label: 'My Sessions', shortLabel: 'Sessions' },
  { id: 'mentor', label: 'Mentor Desk', shortLabel: 'Mentor' },
  { id: 'notifications', label: 'Alerts', shortLabel: 'Alerts' },
];
