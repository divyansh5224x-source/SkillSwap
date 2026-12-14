import { FULL_REFUND_WINDOW_MS, STARTING_CREDITS } from './constants';
import type {
  AppState,
  Booking,
  LedgerEntry,
  Member,
  Offer,
  Slot,
  SortOption,
} from './types';

export function getMemberById(state: AppState, memberId: string): Member | undefined {
  return state.members.find((m) => m.id === memberId);
}

export function getActiveMember(state: AppState): Member {
  return (
    state.members.find((m) => m.id === state.activeMemberId) ??
    state.members[0]
  );
}

export function getOfferById(state: AppState, offerId: string): Offer | undefined {
  return state.offers.find((o) => o.id === offerId);
}

export function getSlotById(state: AppState, slotId: string): Slot | undefined {
  return state.slots.find((s) => s.id === slotId);
}

/**
 * WL-4: Balance is calculated as 10 plus the sum of ledger amounts, never stored separately.
 */
export function getMemberBalance(state: AppState, memberId: string): number {
  const sum = state.ledger
    .filter((entry) => entry.memberId === memberId)
    .reduce((acc, entry) => acc + entry.amount, 0);
  return STARTING_CREDITS + sum;
}

export function getMemberLedger(state: AppState, memberId: string): LedgerEntry[] {
  return state.ledger
    .filter((entry) => entry.memberId === memberId)
    .slice()
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
}

export function getActiveBookings(state: AppState, memberId: string): Booking[] {
  return state.bookings.filter(
    (b) => b.learnerId === memberId && b.status === 'Booked',
  );
}

export function getActiveBookingCount(state: AppState, memberId: string): number {
  return getActiveBookings(state, memberId).length;
}

/**
 * A slot is taken when a Booked or Completed booking points to it.
 * Cancelling frees it automatically.
 */
export function isSlotTaken(state: AppState, slotId: string): boolean {
  return state.bookings.some(
    (b) => b.slotId === slotId && (b.status === 'Booked' || b.status === 'Completed'),
  );
}

export function getOfferSlots(state: AppState, offerId: string): Slot[] {
  return state.slots
    .filter((s) => s.offerId === offerId)
    .slice()
    .sort((a, b) => new Date(a.startAt).getTime() - new Date(b.startAt).getTime());
}

export function getOpenFutureSlots(
  state: AppState,
  offerId: string,
  now: Date,
): Slot[] {
  const nowMs = now.getTime();
  return getOfferSlots(state, offerId).filter(
    (slot) => new Date(slot.startAt).getTime() > nowMs && !isSlotTaken(state, slot.id),
  );
}

export function getOpenSlotCount(
  state: AppState,
  offerId: string,
  now: Date,
): number {
  return getOpenFutureSlots(state, offerId, now).length;
}

export function isOfferFullyBooked(
  state: AppState,
  offerId: string,
  now: Date,
): boolean {
  return getOpenSlotCount(state, offerId, now) === 0;
}

export interface OfferRating {
  average: number | null;
  count: number;
}

export function getOfferRating(state: AppState, offerId: string): OfferRating {
  const offer = getOfferById(state, offerId);
  if (!offer) return { average: null, count: 0 };

  let total = offer.seedRatingTotal;
  let count = offer.seedRatingCount;

  for (const booking of state.bookings) {
    if (
      booking.offerId === offerId &&
      booking.status === 'Completed' &&
      booking.rating !== null
    ) {
      total += booking.rating;
      count += 1;
    }
  }

  if (count === 0) {
    return { average: null, count: 0 };
  }

  return {
    average: total / count,
    count,
  };
}

export function getLearnerBookings(state: AppState, learnerId: string): Booking[] {
  return state.bookings
    .filter((b) => b.learnerId === learnerId)
    .slice()
    .sort((a, b) => {
      // Booked first (soonest), then Completed/Cancelled (most recent)
      if (a.status === 'Booked' && b.status !== 'Booked') return -1;
      if (a.status !== 'Booked' && b.status === 'Booked') return 1;
      if (a.status === 'Booked') {
        return new Date(a.startAt).getTime() - new Date(b.startAt).getTime();
      }
      return new Date(b.startAt).getTime() - new Date(a.startAt).getTime();
    });
}

export function getMentorBookings(state: AppState, mentorId: string): Booking[] {
  return state.bookings
    .filter((b) => b.mentorId === mentorId)
    .slice()
    .sort((a, b) => new Date(a.startAt).getTime() - new Date(b.startAt).getTime());
}

/**
 * 6.2 Cancellation and refunds:
 * >= 2 hours before start: 100%
 * < 2 hours before start: 50%, rounded down
 */
export function calculateRefund(
  cost: number,
  startAtIso: string,
  now: Date,
): { refundAmount: number; retainedAmount: number; isFullRefund: boolean } {
  const diffMs = new Date(startAtIso).getTime() - now.getTime();
  const isFullRefund = diffMs >= FULL_REFUND_WINDOW_MS;
  const refundAmount = isFullRefund ? cost : Math.floor(cost / 2);
  return {
    refundAmount,
    retainedAmount: cost - refundAmount,
    isFullRefund,
  };
}

export interface CreditIntegrity {
  balancesSum: number;
  heldCredits: number;
  poolSum: number;
  totalAccounted: number;
  expectedTotal: number;
  isBalanced: boolean;
}

/**
 * 6.4 Credit integrity:
 * sum of member balances + credits held in Booked sessions + platform pool = 10 × number of members
 */
export function getCreditIntegrity(state: AppState): CreditIntegrity {
  const balancesSum = state.members.reduce(
    (sum, m) => sum + getMemberBalance(state, m.id),
    0,
  );
  const heldCredits = state.bookings
    .filter((b) => b.status === 'Booked')
    .reduce((sum, b) => sum + b.cost, 0);
  const poolSum = state.pool.reduce((sum, p) => sum + p.amount, 0);
  const totalAccounted = balancesSum + heldCredits + poolSum;
  const expectedTotal = STARTING_CREDITS * state.members.length;
  return {
    balancesSum,
    heldCredits,
    poolSum,
    totalAccounted,
    expectedTotal,
    isBalanced: totalAccounted === expectedTotal,
  };
}

export interface MarketplaceQuery {
  search: string;
  category: string; // 'All' or Category
  level: string; // 'All' or Level
  sort: SortOption;
}

export function filterAndSortOffers(
  state: AppState,
  query: MarketplaceQuery,
): Offer[] {
  const term = query.search.trim().toLowerCase();

  const filtered = state.offers.filter((offer) => {
    if (query.category !== 'All' && offer.category !== query.category) {
      return false;
    }
    if (query.level !== 'All' && offer.level !== query.level) {
      return false;
    }
    if (term.length > 0) {
      const mentor = getMemberById(state, offer.mentorId);
      const titleMatch = offer.title.toLowerCase().includes(term);
      const mentorMatch = (mentor?.name ?? '').toLowerCase().includes(term);
      if (!titleMatch && !mentorMatch) {
        return false;
      }
    }
    return true;
  });

  return filtered.slice().sort((a, b) => {
    if (query.sort === 'cost-asc') {
      return a.cost - b.cost || a.title.localeCompare(b.title);
    }
    if (query.sort === 'cost-desc') {
      return b.cost - a.cost || a.title.localeCompare(b.title);
    }
    // rating-desc: MK-8 unrated offers sort after rated offers
    const ratingA = getOfferRating(state, a.id);
    const ratingB = getOfferRating(state, b.id);
    const hasA = ratingA.average !== null;
    const hasB = ratingB.average !== null;
    if (hasA && !hasB) return -1;
    if (!hasA && hasB) return 1;
    if (hasA && hasB) {
      if (Math.abs((ratingB.average ?? 0) - (ratingA.average ?? 0)) > 1e-6) {
        return (ratingB.average ?? 0) - (ratingA.average ?? 0);
      }
      return ratingB.count - ratingA.count || a.title.localeCompare(b.title);
    }
    return a.title.localeCompare(b.title);
  });
}

export function intervalsOverlap(
  startAMs: number,
  durationAMin: number,
  startBMs: number,
  durationBMin: number,
): boolean {
  const endAMs = startAMs + durationAMin * 60 * 1000;
  const endBMs = startBMs + durationBMin * 60 * 1000;
  return startAMs < endBMs && startBMs < endAMs;
}

export function generateBookingId(existingIds: Set<string>, now: Date): string {
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  const datePart = `${y}${m}${d}`;
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

  for (let attempt = 0; attempt < 50; attempt += 1) {
    let suffix = '';
    for (let i = 0; i < 4; i += 1) {
      suffix += chars[Math.floor(Math.random() * chars.length)];
    }
    const id = `SS-${datePart}-${suffix}`;
    if (!existingIds.has(id)) {
      return id;
    }
  }
  return `SS-${datePart}-${String(Date.now()).slice(-4)}`;
}

export function generateUniqueId(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
}
