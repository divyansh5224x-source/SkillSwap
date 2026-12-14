import {
  CATEGORIES,
  DURATIONS,
  LEVELS,
  MAX_ACTIVE_BOOKINGS,
  SEVEN_DAYS_MS,
} from './constants';
import { formatDateTime } from './format';
import {
  calculateRefund,
  generateBookingId,
  generateUniqueId,
  getActiveBookingCount,
  getMemberBalance,
  getOfferById,
  getSlotById,
  intervalsOverlap,
  isSlotTaken,
} from './selectors';
import type {
  AppState,
  Booking,
  Category,
  CreateOfferInput,
  DurationMin,
  LedgerEntry,
  Level,
  Offer,
  PoolEntry,
  RuleResult,
  Slot,
} from './types';

export function setActiveMember(state: AppState, memberId: string): AppState {
  if (!state.members.some((m) => m.id === memberId)) {
    return state;
  }
  return {
    ...state,
    activeMemberId: memberId,
  };
}

/**
 * 6.1 Booking checks (exact order; first failure stops the booking):
 * 1. Own offer -> "You cannot book your own offer."
 * 2. Slot taken -> "This slot is no longer available."
 * 3. Slot start <= now -> "This slot is in the past."
 * 4. Learner has 3 Booked sessions -> "Booking limit reached: 3 active bookings."
 * 5. Overlaps another learner session (ignoring Cancelled) -> "This overlaps your session <ID> at <time>."
 * 6. Balance < cost -> "Not enough credits: you need X and have Y."
 */
export function bookSlot(
  state: AppState,
  input: { slotId: string; learnerId: string },
  now: Date = new Date(),
): RuleResult<Booking> {
  const slot = getSlotById(state, input.slotId);
  if (!slot) {
    return { ok: false, error: 'This slot is no longer available.' };
  }

  const offer = getOfferById(state, slot.offerId);
  if (!offer) {
    return { ok: false, error: 'Offer not found.' };
  }

  // 1. Own offer
  if (offer.mentorId === input.learnerId) {
    return { ok: false, error: 'You cannot book your own offer.' };
  }

  // 2. Slot taken
  if (isSlotTaken(state, slot.id)) {
    return { ok: false, error: 'This slot is no longer available.' };
  }

  // 3. Slot start is now or earlier
  const slotStartMs = new Date(slot.startAt).getTime();
  if (Number.isNaN(slotStartMs) || slotStartMs <= now.getTime()) {
    return { ok: false, error: 'This slot is in the past.' };
  }

  // 4. Booking limit reached (3 active Booked sessions)
  if (getActiveBookingCount(state, input.learnerId) >= MAX_ACTIVE_BOOKINGS) {
    return { ok: false, error: 'Booking limit reached: 3 active bookings.' };
  }

  // 5. Overlap check (learner sessions, ignoring Cancelled)
  for (const existing of state.bookings) {
    if (existing.learnerId !== input.learnerId) continue;
    if (existing.status === 'Cancelled') continue;
    const existingStartMs = new Date(existing.startAt).getTime();
    if (intervalsOverlap(slotStartMs, offer.durationMin, existingStartMs, existing.durationMin)) {
      return {
        ok: false,
        error: `This overlaps your session ${existing.id} at ${formatDateTime(existing.startAt)}.`,
      };
    }
  }

  // 6. Balance check
  const balance = getMemberBalance(state, input.learnerId);
  if (balance < offer.cost) {
    return {
      ok: false,
      error: `Not enough credits: you need ${offer.cost} and have ${balance}.`,
    };
  }

  const existingIds = new Set(state.bookings.map((b) => b.id));
  const bookingId = generateBookingId(existingIds, now);
  const timestamp = now.toISOString();

  const newBooking: Booking = {
    id: bookingId,
    offerId: offer.id,
    slotId: slot.id,
    learnerId: input.learnerId,
    mentorId: offer.mentorId,
    startAt: slot.startAt,
    durationMin: offer.durationMin,
    cost: offer.cost,
    status: 'Booked',
    rating: null,
    createdAt: timestamp,
    cancelledAt: null,
    completedAt: null,
    refundAmount: null,
  };

  const ledgerEntry: LedgerEntry = {
    id: generateUniqueId('L'),
    memberId: input.learnerId,
    bookingId,
    type: 'booking',
    amount: -offer.cost,
    createdAt: timestamp,
  };

  return {
    ok: true,
    value: newBooking,
    state: {
      ...state,
      bookings: [...state.bookings, newBooking],
      ledger: [...state.ledger, ledgerEntry],
    },
  };
}

/**
 * 6.2 Cancellation and refunds:
 * Recalculated at confirmation moment. Writes refund ledger entry even when 0.
 * Any retained amount goes to platform pool to preserve credit integrity (6.4).
 */
export function cancelBooking(
  state: AppState,
  input: { bookingId: string; learnerId: string },
  now: Date = new Date(),
): RuleResult<{ booking: Booking; refundAmount: number; retainedAmount: number }> {
  const booking = state.bookings.find((b) => b.id === input.bookingId);
  if (!booking) {
    return { ok: false, error: 'Booking not found.' };
  }
  if (booking.learnerId !== input.learnerId) {
    return { ok: false, error: 'You can only cancel your own bookings.' };
  }
  if (booking.status === 'Completed') {
    return { ok: false, error: 'Completed sessions cannot be cancelled.' };
  }
  if (booking.status === 'Cancelled') {
    return { ok: false, error: 'This session is already cancelled.' };
  }

  const { refundAmount, retainedAmount } = calculateRefund(
    booking.cost,
    booking.startAt,
    now,
  );
  const timestamp = now.toISOString();

  const updatedBooking: Booking = {
    ...booking,
    status: 'Cancelled',
    cancelledAt: timestamp,
    refundAmount,
  };

  const refundLedgerEntry: LedgerEntry = {
    id: generateUniqueId('L'),
    memberId: booking.learnerId,
    bookingId: booking.id,
    type: 'refund',
    amount: refundAmount,
    createdAt: timestamp,
  };

  const nextPool: PoolEntry[] =
    retainedAmount > 0
      ? [
          ...state.pool,
          {
            id: generateUniqueId('P'),
            bookingId: booking.id,
            amount: retainedAmount,
            createdAt: timestamp,
          },
        ]
      : state.pool;

  return {
    ok: true,
    value: { booking: updatedBooking, refundAmount, retainedAmount },
    state: {
      ...state,
      bookings: state.bookings.map((b) => (b.id === booking.id ? updatedBooking : b)),
      ledger: [...state.ledger, refundLedgerEntry],
      pool: nextPool,
    },
  };
}

/**
 * 6.3 Completion and earnings:
 * Mentor earns full session cost only on completion and only after start time.
 */
export function completeBooking(
  state: AppState,
  input: { bookingId: string; mentorId: string },
  now: Date = new Date(),
): RuleResult<Booking> {
  const booking = state.bookings.find((b) => b.id === input.bookingId);
  if (!booking) {
    return { ok: false, error: 'Booking not found.' };
  }
  if (booking.mentorId !== input.mentorId) {
    return { ok: false, error: 'Only the mentor for this offer can complete it.' };
  }
  if (booking.status === 'Cancelled') {
    return { ok: false, error: 'Cancelled sessions cannot be completed.' };
  }
  if (booking.status === 'Completed') {
    return { ok: false, error: 'This session is already completed.' };
  }

  const startMs = new Date(booking.startAt).getTime();
  if (now.getTime() <= startMs) {
    return {
      ok: false,
      error: 'You can mark this session completed only after its start time.',
    };
  }

  const timestamp = now.toISOString();
  const updatedBooking: Booking = {
    ...booking,
    status: 'Completed',
    completedAt: timestamp,
  };

  const earningEntry: LedgerEntry = {
    id: generateUniqueId('L'),
    memberId: booking.mentorId,
    bookingId: booking.id,
    type: 'earning',
    amount: booking.cost,
    createdAt: timestamp,
  };

  return {
    ok: true,
    value: updatedBooking,
    state: {
      ...state,
      bookings: state.bookings.map((b) => (b.id === booking.id ? updatedBooking : b)),
      ledger: [...state.ledger, earningEntry],
    },
  };
}

/**
 * 6.5 Ratings:
 * Only the learner of a Completed session can rate it once (integer 1-5).
 */
export function rateBooking(
  state: AppState,
  input: { bookingId: string; learnerId: string; rating: number },
): RuleResult<Booking> {
  const booking = state.bookings.find((b) => b.id === input.bookingId);
  if (!booking) {
    return { ok: false, error: 'Booking not found.' };
  }
  if (booking.learnerId !== input.learnerId) {
    return { ok: false, error: 'Only the learner can rate this session.' };
  }
  if (booking.status !== 'Completed') {
    return { ok: false, error: 'Only completed sessions can be rated.' };
  }
  if (booking.rating !== null) {
    return { ok: false, error: 'This session has already been rated.' };
  }
  if (!Number.isInteger(input.rating) || input.rating < 1 || input.rating > 5) {
    return { ok: false, error: 'Rating must be a whole number from 1 to 5.' };
  }

  const updatedBooking: Booking = {
    ...booking,
    rating: input.rating,
  };

  return {
    ok: true,
    value: updatedBooking,
    state: {
      ...state,
      bookings: state.bookings.map((b) => (b.id === booking.id ? updatedBooking : b)),
    },
  };
}

/**
 * 6.6 Offer validation
 */
export function createOffer(
  state: AppState,
  input: CreateOfferInput,
  now: Date = new Date(),
): RuleResult<Offer> {
  const fieldErrors: Record<string, string> = {};
  const trimmedTitle = input.title.trim();

  if (trimmedTitle.length < 3 || trimmedTitle.length > 80) {
    fieldErrors.title = 'Title must be between 3 and 80 characters.';
  }

  if (!CATEGORIES.includes(input.category as Category)) {
    fieldErrors.category = 'Please choose a valid category.';
  }

  if (!LEVELS.includes(input.level as Level)) {
    fieldErrors.level = 'Please choose Beginner, Intermediate, or Advanced.';
  }

  if (!DURATIONS.includes(input.durationMin as DurationMin)) {
    fieldErrors.durationMin = 'Duration must be 30 or 60 minutes.';
  }

  if (!Number.isInteger(input.cost) || input.cost < 1 || input.cost > 5) {
    fieldErrors.cost = 'Credit cost must be a whole number from 1 to 5.';
  }

  const nowMs = now.getTime();
  const maxMs = nowMs + SEVEN_DAYS_MS;

  if (!input.slotStarts || input.slotStarts.length === 0) {
    fieldErrors.slots = 'Add at least one available time slot.';
  } else {
    const parsedStarts: number[] = [];
    for (let i = 0; i < input.slotStarts.length; i += 1) {
      const startMs = new Date(input.slotStarts[i]).getTime();
      if (Number.isNaN(startMs)) {
        fieldErrors.slots = `Slot ${i + 1} has an invalid date or time.`;
        break;
      }
      if (startMs <= nowMs) {
        fieldErrors.slots = `Slot ${i + 1} must be in the future.`;
        break;
      }
      if (startMs > maxMs) {
        fieldErrors.slots = `Slot ${i + 1} must be within the next 7 days.`;
        break;
      }
      parsedStarts.push(startMs);
    }

    // Check overlap among the new slots themselves
    if (!fieldErrors.slots) {
      for (let i = 0; i < parsedStarts.length; i += 1) {
        for (let j = i + 1; j < parsedStarts.length; j += 1) {
          if (
            intervalsOverlap(
              parsedStarts[i],
              input.durationMin,
              parsedStarts[j],
              input.durationMin,
            )
          ) {
            fieldErrors.slots = `Slots ${i + 1} and ${j + 1} overlap each other.`;
            break;
          }
        }
        if (fieldErrors.slots) break;
      }
    }

    // Check overlap against mentor's existing slots
    if (!fieldErrors.slots) {
      const mentorOfferMap = new Map<string, Offer>();
      for (const existingOffer of state.offers) {
        if (existingOffer.mentorId === input.mentorId) {
          mentorOfferMap.set(existingOffer.id, existingOffer);
        }
      }
      for (let i = 0; i < parsedStarts.length; i += 1) {
        for (const existingSlot of state.slots) {
          const existingOffer = mentorOfferMap.get(existingSlot.offerId);
          if (!existingOffer) continue;
          const existingStartMs = new Date(existingSlot.startAt).getTime();
          if (
            intervalsOverlap(
              parsedStarts[i],
              input.durationMin,
              existingStartMs,
              existingOffer.durationMin,
            )
          ) {
            fieldErrors.slots = `Slot ${i + 1} overlaps your existing "${existingOffer.title}" slot at ${formatDateTime(existingSlot.startAt)}.`;
            break;
          }
        }
        if (fieldErrors.slots) break;
      }
    }
  }

  if (Object.keys(fieldErrors).length > 0) {
    const firstError = Object.values(fieldErrors)[0];
    return { ok: false, error: firstError, fieldErrors };
  }

  const offerId = `O${String(state.offers.length + 1).padStart(2, '0')}`;
  const createdAt = now.toISOString();
  const newOffer: Offer = {
    id: offerId,
    mentorId: input.mentorId,
    title: trimmedTitle,
    description:
      input.description.trim() ||
      `Interactive ${input.durationMin}-minute ${input.level.toLowerCase()} session on ${trimmedTitle}.`,
    category: input.category as Category,
    level: input.level as Level,
    durationMin: input.durationMin as DurationMin,
    cost: input.cost,
    seedRatingTotal: 0,
    seedRatingCount: 0,
    createdAt,
  };

  const newSlots: Slot[] = input.slotStarts
    .map((iso) => new Date(iso).toISOString())
    .sort((a, b) => new Date(a).getTime() - new Date(b).getTime())
    .map((startAt, idx) => ({
      id: `${offerId}-${idx + 1}-${Math.random().toString(36).slice(2, 5)}`,
      offerId,
      startAt,
    }));

  return {
    ok: true,
    value: newOffer,
    state: {
      ...state,
      offers: [newOffer, ...state.offers],
      slots: [...state.slots, ...newSlots],
    },
  };
}
