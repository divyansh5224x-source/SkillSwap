import { AlertCircle, Calendar, CheckCircle2, Clock, Coins, User } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { Avatar } from './Avatar';
import { CategoryBadge, LevelBadge, RatingDisplay } from './Badges';
import { Modal } from './Modal';
import { SEVEN_DAYS_MS } from '../constants';
import { formatDateTime, formatRelativeDay, formatTime } from '../format';
import {
  getMemberById,
  getOfferRating,
  getOfferSlots,
  getOpenFutureSlots,
  isSlotTaken,
} from '../selectors';
import type { AppState, Booking, Member, Offer } from '../types';

interface OfferDetailModalProps {
  offer: Offer | null;
  state: AppState;
  activeMember: Member;
  balance: number;
  now: Date;
  onClose: () => void;
  onConfirmBook: (slotId: string) => { ok: true; booking: Booking } | { ok: false; error: string };
  onGoToSessions: () => void;
}

export function OfferDetailModal({
  offer,
  state,
  activeMember,
  balance,
  now,
  onClose,
  onConfirmBook,
  onGoToSessions,
}: OfferDetailModalProps) {
  const [selectedSlotId, setSelectedSlotId] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [confirmedBooking, setConfirmedBooking] = useState<Booking | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const submitLockRef = useRef(false);

  useEffect(() => {
    setSelectedSlotId(null);
    setErrorMessage(null);
    setConfirmedBooking(null);
    setIsSubmitting(false);
    submitLockRef.current = false;
  }, [offer?.id]);

  if (!offer) return null;

  const mentor = getMemberById(state, offer.mentorId);
  const rating = getOfferRating(state, offer.id);
  const isOwnOffer = offer.mentorId === activeMember.id;

  const nowMs = now.getTime();
  const horizonMs = nowMs + SEVEN_DAYS_MS;

  const allSlots = getOfferSlots(state, offer.id);
  const upcomingWindowSlots = allSlots.filter((slot) => {
    const startMs = new Date(slot.startAt).getTime();
    return startMs <= horizonMs;
  });
  const openFutureSlots = getOpenFutureSlots(state, offer.id, now);
  const isFullyBooked = openFutureSlots.length === 0;

  function handleBook() {
    // BK-5: Double-click guard
    if (submitLockRef.current || isSubmitting) return;
    if (!selectedSlotId) {
      setErrorMessage('Please choose an available time slot first.');
      return;
    }

    submitLockRef.current = true;
    setIsSubmitting(true);
    setErrorMessage(null);

    const result = onConfirmBook(selectedSlotId);
    if (result.ok) {
      setConfirmedBooking(result.booking);
    } else {
      setErrorMessage(result.error);
      submitLockRef.current = false;
      setIsSubmitting(false);
    }
  }

  return (
    <Modal
      open={Boolean(offer)}
      onClose={onClose}
      title={offer.title}
      subtitle={mentor ? `Hosted by ${mentor.name}` : undefined}
      maxWidthClass="max-w-xl"
    >
      {confirmedBooking ? (
        <div className="space-y-5 py-2 text-center">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-emerald-100 text-emerald-700">
            <CheckCircle2 className="h-8 w-8" aria-hidden="true" />
          </div>
          <div>
            <h3 className="text-xl font-bold text-slate-900">Booking confirmed</h3>
            <p className="mt-1 text-sm text-slate-600">
              {confirmedBooking.cost} credits deducted from your wallet.
            </p>
          </div>
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 text-left text-sm">
            <div className="flex justify-between gap-2 py-1">
              <span className="text-slate-600">Booking ID</span>
              <span className="font-mono font-bold text-indigo-700">
                {confirmedBooking.id}
              </span>
            </div>
            <div className="flex justify-between gap-2 py-1">
              <span className="text-slate-600">Session</span>
              <span className="font-semibold text-slate-900">{offer.title}</span>
            </div>
            <div className="flex justify-between gap-2 py-1">
              <span className="text-slate-600">Start time</span>
              <span className="font-medium text-slate-900">
                {formatDateTime(confirmedBooking.startAt)}
              </span>
            </div>
            <div className="flex justify-between gap-2 py-1">
              <span className="text-slate-600">Updated balance</span>
              <span className="font-bold text-slate-900 tabular-nums">
                {balance} credits
              </span>
            </div>
          </div>
          <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-center">
            <button
              type="button"
              onClick={onClose}
              className="inline-flex min-h-[44px] items-center justify-center rounded-lg border border-slate-300 bg-white px-5 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
            >
              Back to Marketplace
            </button>
            <button
              type="button"
              onClick={() => {
                onClose();
                onGoToSessions();
              }}
              className="inline-flex min-h-[44px] items-center justify-center rounded-lg bg-indigo-600 px-5 py-2 text-sm font-semibold text-white hover:bg-indigo-700"
            >
              View in My Sessions
            </button>
          </div>
        </div>
      ) : (
        <div className="space-y-5">
          {/* Meta row */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-1.5">
              <CategoryBadge category={offer.category} />
              <LevelBadge level={offer.level} />
              {isOwnOffer && (
                <span className="rounded-md border border-indigo-200 bg-indigo-50 px-2 py-0.5 text-xs font-semibold text-indigo-700">
                  Your offer
                </span>
              )}
            </div>
            <RatingDisplay average={rating.average} count={rating.count} />
          </div>

          <p className="text-sm leading-relaxed text-slate-700">{offer.description}</p>

          <div className="flex flex-wrap items-center gap-4 rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm">
            <div className="flex items-center gap-2">
              <Avatar
                name={mentor?.name ?? '?'}
                color={mentor?.avatarColor ?? '#475569'}
                size="sm"
              />
              <span className="font-semibold text-slate-800">{mentor?.name ?? 'Unknown'}</span>
            </div>
            <div className="flex items-center gap-1.5 text-slate-700">
              <Clock className="h-4 w-4 text-slate-500" aria-hidden="true" />
              <span>{offer.durationMin} minutes</span>
            </div>
            <div className="flex items-center gap-1.5 font-bold text-indigo-900 tabular-nums">
              <Coins className="h-4 w-4 text-indigo-600" aria-hidden="true" />
              <span>
                {offer.cost} {offer.cost === 1 ? 'credit' : 'credits'}
              </span>
            </div>
          </div>

          {/* Slots */}
          <div>
            <div className="mb-2 flex items-center justify-between gap-2">
              <h3 className="flex items-center gap-1.5 text-sm font-bold text-slate-900">
                <Calendar className="h-4 w-4 text-indigo-600" aria-hidden="true" />
                Slots for the next 7 days
              </h3>
              <span className="text-xs font-semibold text-slate-600 tabular-nums">
                {openFutureSlots.length} open
              </span>
            </div>

            {isFullyBooked && (
              <div className="mb-3 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm font-semibold text-amber-900">
                No open slots. Fully Booked.
              </div>
            )}

            {isOwnOffer && (
              <div className="mb-3 flex items-center gap-2 rounded-xl border border-indigo-200 bg-indigo-50 px-4 py-3 text-sm text-indigo-900">
                <User className="h-4 w-4 shrink-0 text-indigo-700" aria-hidden="true" />
                <span>You cannot book your own offer. Switch members to book it.</span>
              </div>
            )}

            {upcomingWindowSlots.length === 0 ? (
              <p className="rounded-xl border border-dashed border-slate-300 px-4 py-6 text-center text-sm text-slate-600">
                No open slots. Fully Booked.
              </p>
            ) : (
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                {upcomingWindowSlots.map((slot) => {
                  const startMs = new Date(slot.startAt).getTime();
                  const isPast = startMs <= nowMs;
                  const taken = isSlotTaken(state, slot.id);
                  const disabled = isPast || taken;
                  const selected = selectedSlotId === slot.id;

                  return (
                    <button
                      key={slot.id}
                      type="button"
                      disabled={disabled}
                      onClick={() => {
                        setSelectedSlotId(slot.id);
                        setErrorMessage(null);
                      }}
                      className={`flex min-h-[56px] flex-col items-start justify-center rounded-xl border px-3.5 py-2.5 text-left transition ${
                        disabled
                          ? 'cursor-not-allowed border-slate-200 bg-slate-100 text-slate-500'
                          : selected
                            ? 'border-indigo-600 bg-indigo-50 ring-2 ring-indigo-600/20'
                            : 'border-slate-200 bg-white hover:border-indigo-300 hover:bg-indigo-50/40'
                      }`}
                    >
                      <span className="text-xs font-semibold text-slate-600">
                        {formatRelativeDay(slot.startAt, now)}
                      </span>
                      <div className="mt-0.5 flex w-full items-center justify-between gap-2">
                        <span className="text-sm font-bold text-slate-900">
                          {formatTime(slot.startAt)}
                        </span>
                        {taken ? (
                          <span className="rounded bg-slate-200 px-1.5 py-0.5 text-[11px] font-semibold text-slate-700">
                            Taken
                          </span>
                        ) : isPast ? (
                          <span className="rounded bg-slate-200 px-1.5 py-0.5 text-[11px] font-semibold text-slate-700">
                            Past
                          </span>
                        ) : selected ? (
                          <span className="rounded bg-indigo-600 px-1.5 py-0.5 text-[11px] font-semibold text-white">
                            Selected
                          </span>
                        ) : (
                          <span className="rounded bg-emerald-50 px-1.5 py-0.5 text-[11px] font-semibold text-emerald-700">
                            Open
                          </span>
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* Inline Error */}
          {errorMessage && (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-xl border border-red-300 bg-red-50 px-4 py-3 text-sm font-medium text-red-900"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-600" aria-hidden="true" />
              <span>{errorMessage}</span>
            </div>
          )}

          {/* Action footer */}
          <div className="flex flex-col gap-2 border-t border-slate-200 pt-4 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-xs text-slate-600 tabular-nums">
              Your balance: <span className="font-bold text-slate-900">{balance} credits</span>
            </p>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={onClose}
                className="inline-flex min-h-[44px] flex-1 items-center justify-center rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 sm:flex-none"
              >
                Close
              </button>
              <button
                type="button"
                disabled={isOwnOffer || isFullyBooked || isSubmitting || !selectedSlotId}
                onClick={handleBook}
                title={
                  isOwnOffer
                    ? 'You cannot book your own offer'
                    : isFullyBooked
                      ? 'No open slots available'
                      : !selectedSlotId
                        ? 'Select an open slot first'
                        : 'Confirm booking'
                }
                className="inline-flex min-h-[44px] flex-1 items-center justify-center rounded-lg bg-indigo-600 px-5 py-2 text-sm font-semibold text-white transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:bg-slate-300 disabled:text-slate-600 sm:flex-none"
              >
                {isOwnOffer
                  ? 'Your offer'
                  : isFullyBooked
                    ? 'Fully Booked'
                    : isSubmitting
                      ? 'Booking...'
                      : `Confirm booking (${offer.cost} cr)`}
              </button>
            </div>
          </div>
        </div>
      )}
    </Modal>
  );
}
