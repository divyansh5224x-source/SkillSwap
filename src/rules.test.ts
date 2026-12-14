import { describe, expect, it } from 'vitest';
import {
  bookSlot,
  cancelBooking,
  completeBooking,
  createOffer,
  rateBooking,
} from './rules';
import { createSeedState } from './seed';
import {
  calculateRefund,
  filterAndSortOffers,
  getActiveBookingCount,
  getCreditIntegrity,
  getMemberBalance,
  getOfferRating,
  isOfferFullyBooked,
  isSlotTaken,
} from './selectors';

const FIXED_NOW = new Date('2026-12-14T10:00:00.000Z');

describe('SkillSwap seed state & invariants', () => {
  it('starts with exact PRD member balances and satisfies credit conservation', () => {
    const state = createSeedState(FIXED_NOW);
    expect(state.offers.length).toBeGreaterThanOrEqual(13);
    expect(getMemberBalance(state, 'diya')).toBe(10);
    expect(getMemberBalance(state, 'meera')).toBe(4);
    expect(getMemberBalance(state, 'kabir')).toBe(7);
    expect(getMemberBalance(state, 'aarav')).toBe(8);
    expect(getMemberBalance(state, 'rohan')).toBe(9);
    expect(getActiveBookingCount(state, 'kabir')).toBe(3);
    expect(isOfferFullyBooked(state, 'O09', FIXED_NOW)).toBe(true);

    const integrity = getCreditIntegrity(state);
    expect(integrity.isBalanced).toBe(true);
    expect(integrity.totalAccounted).toBe(50);
    expect(integrity.expectedTotal).toBe(50);
  });

  it('sorts unrated offers after rated offers (MK-8)', () => {
    const state = createSeedState(FIXED_NOW);
    const sorted = filterAndSortOffers(state, {
      search: '',
      category: 'All',
      level: 'All',
      sort: 'rating-desc',
    });
    const lastTwoIds = sorted.slice(-2).map((o) => o.id).sort();
    expect(lastTwoIds).toEqual(['O10', 'O12']);
  });
});

describe('Section 13 Acceptance Tests', () => {
  it('AT-1: Book a 3-credit session with 10 credits -> balance 7, ledger entry', () => {
    const state = createSeedState(FIXED_NOW);
    const result = bookSlot(state, { slotId: 'S01-2', learnerId: 'diya' }, FIXED_NOW);
    expect(result.ok).toBe(true);
    if (!result.ok) return;

    expect(getMemberBalance(result.state, 'diya')).toBe(7);
    expect(result.value.id).toMatch(/^SS-20261214-[A-Z0-9]{4}$/);
    const entry = result.state.ledger.find(
      (e) => e.bookingId === result.value.id && e.memberId === 'diya',
    );
    expect(entry?.type).toBe('booking');
    expect(entry?.amount).toBe(-3);
    expect(getCreditIntegrity(result.state).isBalanced).toBe(true);
  });

  it('AT-2: Book a 5-credit session with 4 credits -> blocked', () => {
    const state = createSeedState(FIXED_NOW);
    const result = bookSlot(state, { slotId: 'S03-1', learnerId: 'meera' }, FIXED_NOW);
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.error).toBe('Not enough credits: you need 5 and have 4.');
  });

  it('AT-3: Book your own offer -> blocked with message', () => {
    const state = createSeedState(FIXED_NOW);
    const result = bookSlot(state, { slotId: 'S02-2', learnerId: 'diya' }, FIXED_NOW);
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.error).toBe('You cannot book your own offer.');
  });

  it('AT-4: Book a slot already taken -> blocked', () => {
    const state = createSeedState(FIXED_NOW);
    // S02-1 is owned by Diya and already taken by Meera; Aarav attempts to book it
    const result = bookSlot(state, { slotId: 'S02-1', learnerId: 'aarav' }, FIXED_NOW);
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.error).toBe('This slot is no longer available.');
  });

  it('AT-5: Try a fourth active booking -> blocked: limit reached', () => {
    const state = createSeedState(FIXED_NOW);
    const result = bookSlot(state, { slotId: 'S01-2', learnerId: 'kabir' }, FIXED_NOW);
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.error).toBe('Booking limit reached: 3 active bookings.');
  });

  it('AT-6: Book two overlapping sessions -> second booking blocked', () => {
    const state = createSeedState(FIXED_NOW);
    // Meera already has O02 in 5h; S13-1 is also in 5h
    const result = bookSlot(state, { slotId: 'S13-1', learnerId: 'meera' }, FIXED_NOW);
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.error).toContain('This overlaps your session SS-20261214-1001');
  });

  it('AT-7: Cancel 5 hours before start (cost 3) -> 3 refunded, slot reopens', () => {
    const state = createSeedState(FIXED_NOW);
    const meeraBooking5h = state.bookings.find(
      (b) => b.learnerId === 'meera' && b.offerId === 'O02',
    )!;
    expect(isSlotTaken(state, meeraBooking5h.slotId)).toBe(true);

    const result = cancelBooking(
      state,
      { bookingId: meeraBooking5h.id, learnerId: 'meera' },
      FIXED_NOW,
    );
    expect(result.ok).toBe(true);
    if (!result.ok) return;

    expect(result.value.refundAmount).toBe(3);
    expect(getMemberBalance(result.state, 'meera')).toBe(7);
    expect(isSlotTaken(result.state, meeraBooking5h.slotId)).toBe(false);
    expect(getCreditIntegrity(result.state).isBalanced).toBe(true);
  });

  it('AT-8: Cancel 1 hour before start (cost 3) -> 1 refunded, 2 to platform pool', () => {
    const state = createSeedState(FIXED_NOW);
    const meeraBooking1h = state.bookings.find(
      (b) => b.learnerId === 'meera' && b.offerId === 'O01',
    )!;

    const result = cancelBooking(
      state,
      { bookingId: meeraBooking1h.id, learnerId: 'meera' },
      FIXED_NOW,
    );
    expect(result.ok).toBe(true);
    if (!result.ok) return;

    expect(result.value.refundAmount).toBe(1);
    expect(result.value.retainedAmount).toBe(2);
    expect(getMemberBalance(result.state, 'meera')).toBe(5);
    expect(getCreditIntegrity(result.state).poolSum).toBe(2);
    expect(getCreditIntegrity(result.state).isBalanced).toBe(true);
  });

  it('AT-9: Cancel a Completed session -> not allowed', () => {
    const state = createSeedState(FIXED_NOW);
    const completed = state.bookings.find(
      (b) => b.learnerId === 'aarav' && b.status === 'Completed',
    )!;
    const result = cancelBooking(
      state,
      { bookingId: completed.id, learnerId: 'aarav' },
      FIXED_NOW,
    );
    expect(result.ok).toBe(false);
  });

  it('AT-10: Complete before start time -> not allowed', () => {
    const state = createSeedState(FIXED_NOW);
    const futureBooking = state.bookings.find(
      (b) => b.mentorId === 'diya' && b.offerId === 'O02',
    )!;
    const result = completeBooking(
      state,
      { bookingId: futureBooking.id, mentorId: 'diya' },
      FIXED_NOW,
    );
    expect(result.ok).toBe(false);
  });

  it('AT-11: Complete after start time -> mentor balance rises, ledger entry added', () => {
    const state = createSeedState(FIXED_NOW);
    const pastStartBooking = state.bookings.find(
      (b) => b.mentorId === 'meera' && b.offerId === 'O07',
    )!;
    const result = completeBooking(
      state,
      { bookingId: pastStartBooking.id, mentorId: 'meera' },
      FIXED_NOW,
    );
    expect(result.ok).toBe(true);
    if (!result.ok) return;

    expect(getMemberBalance(result.state, 'meera')).toBe(5);
    const earning = result.state.ledger.find(
      (e) => e.bookingId === pastStartBooking.id && e.type === 'earning',
    );
    expect(earning?.amount).toBe(1);
    expect(getCreditIntegrity(result.state).isBalanced).toBe(true);
  });

  it('AT-12: Rate a session once updates average; second rating blocked', () => {
    const state = createSeedState(FIXED_NOW);
    const completed = state.bookings.find(
      (b) => b.learnerId === 'aarav' && b.offerId === 'O04',
    )!;
    const beforeRating = getOfferRating(state, 'O04');

    const first = rateBooking(state, {
      bookingId: completed.id,
      learnerId: 'aarav',
      rating: 5,
    });
    expect(first.ok).toBe(true);
    if (!first.ok) return;

    const afterRating = getOfferRating(first.state, 'O04');
    expect(afterRating.count).toBe(beforeRating.count + 1);
    expect(afterRating.average).toBeCloseTo((9 + 5) / 3, 5);

    const second = rateBooking(first.state, {
      bookingId: completed.id,
      learnerId: 'aarav',
      rating: 2,
    });
    expect(second.ok).toBe(false);
  });

  it('AT-13: Create an offer with no slot -> rejected with error', () => {
    const state = createSeedState(FIXED_NOW);
    const result = createOffer(
      state,
      {
        mentorId: 'diya',
        title: 'Docker Fundamentals',
        description: 'Containers for students',
        category: 'Programming',
        level: 'Beginner',
        durationMin: 60,
        cost: 3,
        slotStarts: [],
      },
      FIXED_NOW,
    );
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.fieldErrors?.slots).toBeTruthy();
  });
});

describe('Boundary & edge cases', () => {
  it('gives 100% refund at exactly 2 hours before start', () => {
    const twoHoursLater = new Date(FIXED_NOW.getTime() + 2 * 60 * 60 * 1000).toISOString();
    expect(calculateRefund(5, twoHoursLater, FIXED_NOW)).toEqual({
      refundAmount: 5,
      retainedAmount: 0,
      isFullRefund: true,
    });
  });

  it('writes a 0-credit refund ledger entry on late cancel of a 1-credit booking', () => {
    const state = createSeedState(FIXED_NOW);
    const rohanBooking = state.bookings.find(
      (b) => b.learnerId === 'rohan' && b.offerId === 'O07',
    )!;
    const result = cancelBooking(
      state,
      { bookingId: rohanBooking.id, learnerId: 'rohan' },
      FIXED_NOW,
    );
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.value.refundAmount).toBe(0);
    expect(result.value.retainedAmount).toBe(1);
    const entry = result.state.ledger.find(
      (e) => e.bookingId === rohanBooking.id && e.type === 'refund',
    );
    expect(entry).toBeDefined();
    expect(entry?.amount).toBe(0);
    expect(getCreditIntegrity(result.state).isBalanced).toBe(true);
  });

  it('allows back-to-back sessions without overlap error', () => {
    const state = createSeedState(FIXED_NOW);
    // Add a custom offer ending right when Meera's O01 (+1h) starts (Wait: O01 starts at +1h, duration 60m -> ends at +2h)
    const offerResult = createOffer(
      state,
      {
        mentorId: 'rohan',
        title: 'Quick Notes Review',
        description: 'Back-to-back test',
        category: 'Academics',
        level: 'Beginner',
        durationMin: 60,
        cost: 2,
        slotStarts: [new Date(FIXED_NOW.getTime() + 2 * 60 * 60 * 1000).toISOString()],
      },
      FIXED_NOW,
    );
    expect(offerResult.ok).toBe(true);
    if (!offerResult.ok) return;
    const newSlot = offerResult.state.slots.find((s) => s.offerId === offerResult.value.id)!;
    const bookingResult = bookSlot(
      offerResult.state,
      { slotId: newSlot.id, learnerId: 'meera' },
      FIXED_NOW,
    );
    expect(bookingResult.ok).toBe(true);
  });
});
