import {
  AlertCircle,
  CalendarPlus,
  CheckCircle2,
  Clock,
  Coins,
  User,
} from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { formatDateTime } from '../format';
import {
  getMemberById,
  getOfferById,
  getOpenFutureSlots,
} from '../selectors';
import type { AppState, Booking, Member } from '../types';

interface BookSessionSectionProps {
  state: AppState;
  activeMember: Member;
  balance: number;
  now: Date;
  onConfirmBook: (
    slotId: string,
  ) => { ok: true; booking: Booking } | { ok: false; error: string };
  onGoToSessions: () => void;
}

export function BookSessionSection({
  state,
  activeMember,
  balance,
  now,
  onConfirmBook,
  onGoToSessions,
}: BookSessionSectionProps) {
  const [offerId, setOfferId] = useState<string>('');
  const [slotId, setSlotId] = useState<string>('');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [confirmed, setConfirmed] = useState<Booking | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const submitLockRef = useRef(false);

  // Pick a sensible default bookable offer when activeMember or state changes
  useEffect(() => {
    const currentValid =
      offerId &&
      state.offers.some((o) => o.id === offerId);
    if (!currentValid) {
      const firstBookable =
        state.offers.find(
          (o) =>
            o.mentorId !== activeMember.id &&
            getOpenFutureSlots(state, o.id, now).length > 0,
        ) ?? state.offers[0];
      setOfferId(firstBookable?.id ?? '');
    }
    setErrorMessage(null);
  }, [activeMember.id, state.offers.length]);

  const selectedOffer = offerId ? getOfferById(state, offerId) ?? null : null;
  const mentor = selectedOffer
    ? getMemberById(state, selectedOffer.mentorId) ?? null
    : null;

  const openSlots = useMemo(
    () => (selectedOffer ? getOpenFutureSlots(state, selectedOffer.id, now) : []),
    [state, selectedOffer, now],
  );

  // Keep slot selection valid for the selected offer
  useEffect(() => {
    if (openSlots.length === 0) {
      setSlotId('');
      return;
    }
    if (!openSlots.some((s) => s.id === slotId)) {
      setSlotId(openSlots[0].id);
    }
  }, [openSlots, slotId]);

  const isOwnOffer = selectedOffer ? selectedOffer.mentorId === activeMember.id : false;
  const isFullyBooked = selectedOffer ? openSlots.length === 0 : true;
  const projectedBalance = selectedOffer ? balance - selectedOffer.cost : balance;

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (submitLockRef.current || isSubmitting) return;
    if (!selectedOffer) {
      setErrorMessage('Please select a skill offer to book.');
      return;
    }
    if (!slotId) {
      setErrorMessage(
        isOwnOffer
          ? 'You cannot book your own offer.'
          : isFullyBooked
            ? 'No open slots. Fully Booked.'
            : 'Please select an available time slot.',
      );
      return;
    }

    submitLockRef.current = true;
    setIsSubmitting(true);
    setErrorMessage(null);

    const result = onConfirmBook(slotId);
    if (result.ok) {
      setConfirmed(result.booking);
    } else {
      setErrorMessage(result.error);
    }
    submitLockRef.current = false;
    setIsSubmitting(false);
  }

  return (
    <section
      id="book-a-session"
      aria-labelledby="quick-book-heading"
      className="glass-panel relative overflow-hidden rounded-2xl border border-indigo-200/80 shadow-card ring-1 ring-white/70"
    >
      <div
        className="h-1.5 w-full bg-gradient-to-r from-indigo-600 via-blue-500 to-teal-500"
        aria-hidden="true"
      />
      <div className="p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <span
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-slate-950 text-white shadow-md shadow-slate-950/15"
              aria-hidden="true"
            >
              <CalendarPlus className="h-5 w-5 text-teal-300" />
            </span>
            <div>
              <h2
                id="quick-book-heading"
                className="text-lg font-extrabold tracking-tight text-slate-900"
              >
                Book a Session
              </h2>
              <p className="text-xs text-slate-600">
                Choose a skill offer and an open slot to reserve instantly.
              </p>
            </div>
          </div>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-indigo-200 bg-indigo-50 px-3 py-1 text-xs font-bold text-indigo-800 tabular-nums">
            <Coins className="h-3.5 w-3.5 text-indigo-600" aria-hidden="true" />
            Balance: {balance} cr
          </span>
        </div>

        {confirmed ? (
          <div className="mt-4 flex flex-col gap-4 rounded-xl border border-emerald-200 bg-emerald-50/90 p-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-3">
              <CheckCircle2
                className="mt-0.5 h-6 w-6 shrink-0 text-emerald-600"
                aria-hidden="true"
              />
              <div>
                <p className="text-sm font-bold text-emerald-950">
                  Session booked! Confirmation ID:{' '}
                  <span className="font-mono text-indigo-800">{confirmed.id}</span>
                </p>
                <p className="mt-0.5 text-xs text-emerald-900">
                  {getOfferById(state, confirmed.offerId)?.title ?? confirmed.offerId} ·{' '}
                  {formatDateTime(confirmed.startAt)} · {confirmed.cost}{' '}
                  {confirmed.cost === 1 ? 'credit' : 'credits'} deducted
                </p>
              </div>
            </div>
            <div className="flex shrink-0 flex-wrap gap-2">
              <button
                type="button"
                onClick={() => setConfirmed(null)}
                className="inline-flex min-h-[44px] items-center justify-center rounded-lg border border-emerald-300 bg-white px-4 py-2 text-sm font-semibold text-emerald-900 transition hover:bg-emerald-100"
              >
                Book another
              </button>
              <button
                type="button"
                onClick={onGoToSessions}
                className="inline-flex min-h-[44px] items-center justify-center rounded-lg bg-emerald-700 px-4 py-2 text-sm font-semibold text-white transition hover:bg-emerald-800"
              >
                View in My Sessions
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="mt-4 space-y-4">
            <div className="grid grid-cols-1 gap-3 md:grid-cols-12 md:items-end">
              {/* Offer Select */}
              <div className="md:col-span-5">
                <label
                  htmlFor="quick-book-offer"
                  className="mb-1 block text-xs font-semibold text-slate-700"
                >
                  Select skill offer
                </label>
                <select
                  id="quick-book-offer"
                  value={offerId}
                  onChange={(e) => {
                    setOfferId(e.target.value);
                    setErrorMessage(null);
                  }}
                  className="min-h-[44px] w-full rounded-lg border border-slate-300 bg-white px-3 text-sm font-medium text-slate-900 shadow-sm"
                >
                  {state.offers.map((offer) => {
                    const offerMentor = getMemberById(state, offer.mentorId);
                    const slotsCount = getOpenFutureSlots(state, offer.id, now).length;
                    const suffix =
                      offer.mentorId === activeMember.id
                        ? 'Your offer'
                        : slotsCount === 0
                          ? 'Fully Booked'
                          : `${slotsCount} open`;
                    return (
                      <option key={offer.id} value={offer.id}>
                        {offer.title} — {offerMentor?.name ?? '?'} ({offer.cost} cr · {suffix})
                      </option>
                    );
                  })}
                </select>
              </div>

              {/* Slot Select */}
              <div className="md:col-span-4">
                <label
                  htmlFor="quick-book-slot"
                  className="mb-1 block text-xs font-semibold text-slate-700"
                >
                  Choose time slot (next 7 days)
                </label>
                <select
                  id="quick-book-slot"
                  value={slotId}
                  disabled={openSlots.length === 0}
                  onChange={(e) => {
                    setSlotId(e.target.value);
                    setErrorMessage(null);
                  }}
                  className="min-h-[44px] w-full rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-900 shadow-sm disabled:cursor-not-allowed disabled:bg-slate-100 disabled:text-slate-500"
                >
                  {openSlots.length === 0 ? (
                    <option value="">No open slots. Fully Booked.</option>
                  ) : (
                    openSlots.map((slot) => (
                      <option key={slot.id} value={slot.id}>
                        {formatDateTime(slot.startAt)}
                      </option>
                    ))
                  )}
                </select>
              </div>

              {/* Submit Button */}
              <div className="md:col-span-3">
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="btn-shimmer inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl bg-slate-950 px-4 py-2.5 text-sm font-semibold text-white shadow-md transition hover:bg-indigo-600 disabled:cursor-not-allowed disabled:bg-slate-300"
                >
                  <CalendarPlus className="h-4 w-4" aria-hidden="true" />
                  {selectedOffer ? `Book (${selectedOffer.cost} cr)` : 'Book session'}
                </button>
              </div>
            </div>

            {/* Live summary strip */}
            {selectedOffer && (
              <div className="flex flex-wrap items-center gap-x-5 gap-y-1.5 rounded-xl bg-slate-50/90 px-4 py-2.5 text-xs text-slate-700 ring-1 ring-slate-200/70">
                <span className="inline-flex items-center gap-1.5">
                  <User className="h-3.5 w-3.5 text-slate-500" aria-hidden="true" />
                  Mentor: <strong className="text-slate-900">{mentor?.name ?? 'Unknown'}</strong>
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Clock className="h-3.5 w-3.5 text-slate-500" aria-hidden="true" />
                  Duration: <strong className="text-slate-900">{selectedOffer.durationMin} min</strong>
                </span>
                <span className="inline-flex items-center gap-1.5 tabular-nums">
                  <Coins className="h-3.5 w-3.5 text-indigo-600" aria-hidden="true" />
                  After booking:{' '}
                  <strong
                    className={
                      projectedBalance < 0 ? 'text-red-700' : 'text-emerald-700'
                    }
                  >
                    {projectedBalance} credits
                  </strong>
                </span>
                {isOwnOffer && (
                  <span className="font-semibold text-indigo-700">
                    Note: This is your own offer (cannot be booked).
                  </span>
                )}
              </div>
            )}

            {/* Inline Rule Error */}
            {errorMessage && (
              <div
                role="alert"
                className="flex items-start gap-2 rounded-xl border border-red-300 bg-red-50 px-4 py-3 text-sm font-medium text-red-900"
              >
                <AlertCircle
                  className="mt-0.5 h-4 w-4 shrink-0 text-red-600"
                  aria-hidden="true"
                />
                <span>{errorMessage}</span>
              </div>
            )}
          </form>
        )}
      </div>
    </section>
  );
}
