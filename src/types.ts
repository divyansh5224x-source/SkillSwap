export type Category =
  | 'Programming'
  | 'Design'
  | 'Music'
  | 'Languages'
  | 'Academics'
  | 'Communication';

export type Level = 'Beginner' | 'Intermediate' | 'Advanced';

export type DurationMin = 30 | 60;

export type BookingStatus = 'Booked' | 'Completed' | 'Cancelled';

export type LedgerEntryType = 'booking' | 'refund' | 'earning';

export type TabId = 'marketplace' | 'wallet' | 'sessions' | 'mentor' | 'notifications';

export type SortOption = 'rating-desc' | 'cost-asc' | 'cost-desc';

export interface Member {
  id: string;
  name: string;
  avatarColor: string;
  startingCredits: number;
}

export interface Offer {
  id: string;
  mentorId: string;
  title: string;
  description: string;
  category: Category;
  level: Level;
  durationMin: DurationMin;
  cost: number;
  seedRatingTotal: number;
  seedRatingCount: number;
  createdAt: string;
}

export interface Slot {
  id: string;
  offerId: string;
  startAt: string;
}

export interface Booking {
  id: string;
  offerId: string;
  slotId: string;
  learnerId: string;
  mentorId: string;
  startAt: string;
  durationMin: DurationMin;
  cost: number;
  status: BookingStatus;
  rating: number | null;
  createdAt: string;
  cancelledAt: string | null;
  completedAt: string | null;
  refundAmount: number | null;
}

export interface LedgerEntry {
  id: string;
  memberId: string;
  bookingId: string;
  type: LedgerEntryType;
  amount: number;
  createdAt: string;
}

export interface PoolEntry {
  id: string;
  bookingId: string;
  amount: number;
  createdAt: string;
}

export interface AppState {
  version: number;
  activeMemberId: string;
  members: Member[];
  offers: Offer[];
  slots: Slot[];
  bookings: Booking[];
  ledger: LedgerEntry[];
  pool: PoolEntry[];
}

export type RuleResult<T = void> =
  | { ok: true; state: AppState; value: T }
  | { ok: false; error: string; fieldErrors?: Record<string, string> };

export interface CreateOfferInput {
  mentorId: string;
  title: string;
  description: string;
  category: string;
  level: string;
  durationMin: number;
  cost: number;
  slotStarts: string[]; // ISO date-time strings
}
