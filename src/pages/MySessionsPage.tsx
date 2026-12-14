import { Check, Copy, Calendar, Clock, Coins, Star } from 'lucide-react';
import { useState } from 'react';
import { StatusBadge } from '../components/Badges';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { formatDateTime } from '../format';
import {
  calculateRefund,
  getLearnerBookings,
  getMemberById,
  getOfferById,
} from '../selectors';
import type { AppState, Booking, Member } from '../types';

interface MySessionsPageProps {
  state: AppState;
  activeMember: Member;
  now: Date;
  onCancelBooking: (bookingId: string) => void;
  onRateBooking: (bookingId: string, rating: number) => void;
  onBrowseMarketplace: () => void;
}

export function MySessionsPage({
  state,
  activeMember,
  now,
  onCancelBooking,
  onRateBooking,
  onBrowseMarketplace,
}: MySessionsPageProps) {
  const [cancelTarget, setCancelTarget] = useState<Booking | null>(null);
  const [ratingTargetId, setRatingTargetId] = useState<string | null>(null);
  const [selectedStars, setSelectedStars] = useState<number>(5);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  function handleCopyId(id: string) {
    navigator.clipboard?.writeText(id).catch(() => {});
    setCopiedId(id);
    window.setTimeout(() => setCopiedId((curr) => (curr === id ? null : curr)), 1800);
  }

  const bookings = getLearnerBookings(state, activeMember.id);

  // Recalculate refund live at the moment the confirmation dialog renders
  const liveRefund = cancelTarget
    ? calculateRefund(cancelTarget.cost, cancelTarget.startAt, now)
    : null;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold tracking-tight text-slate-900">
          My Sessions
        </h1>
        <p className="mt-0.5 text-sm text-slate-600">
          Track bookings you attend as a learner. Cancel 2+ hours early for a 100% refund, or less than 2 hours for 50% (rounded down).
        </p>
      </div>

      {bookings.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-14 text-center">
          <p className="text-base font-semibold text-slate-800">
            No sessions yet. Browse the marketplace.
          </p>
          <p className="mt-1 text-sm text-slate-600">
            Pick a skill offer with open slots to book your first session.
          </p>
          <button
            type="button"
            onClick={onBrowseMarketplace}
            className="mt-4 inline-flex min-h-[44px] items-center justify-center rounded-lg bg-indigo-600 px-5 py-2 text-sm font-semibold text-white transition hover:bg-indigo-700"
          >
            Browse Marketplace
          </button>
        </div>
      ) : (
        <div className="space-y-4">
          {bookings.map((booking, index) => {
            const offer = getOfferById(state, booking.offerId);
            const mentor = getMemberById(state, booking.mentorId);
            const isBooked = booking.status === 'Booked';
            const isCompleted = booking.status === 'Completed';
            const isRatingOpen = ratingTargetId === booking.id;
            const stripeColor =
              booking.status === 'Booked'
                ? 'border-l-blue-600'
                : booking.status === 'Completed'
                  ? 'border-l-emerald-600'
                  : 'border-l-slate-400';

            return (
              <article
                key={booking.id}
                style={{ animationDelay: `${Math.min(index, 8) * 50}ms` }}
                className={`animate-fade-up card-lift rounded-2xl border border-l-4 border-slate-200/90 ${stripeColor} bg-white/95 p-5 shadow-soft backdrop-blur-sm`}
              >
                <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                  <div className="min-w-0 space-y-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <StatusBadge status={booking.status} />
                      <span className="font-mono text-xs font-semibold text-slate-600">
                        {booking.id}
                      </span>
                      <button
                        type="button"
                        onClick={() => handleCopyId(booking.id)}
                        className="inline-flex h-7 items-center gap-1 rounded-md border border-slate-200 bg-slate-50 px-2 text-[11px] font-semibold text-slate-600 transition hover:border-rose-300 hover:text-rose-600"
                        title="Copy booking ID"
                        aria-label={`Copy booking ID ${booking.id}`}
                      >
                        {copiedId === booking.id ? (
                          <>
                            <Check className="h-3 w-3 text-emerald-600" aria-hidden="true" />
                            Copied
                          </>
                        ) : (
                          <>
                            <Copy className="h-3 w-3" aria-hidden="true" />
                            Copy
                          </>
                        )}
                      </button>
                    </div>
                    <h2 className="text-lg font-bold text-slate-900">
                      {offer?.title ?? booking.offerId}
                    </h2>
                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-sm text-slate-600">
                      <span>
                        Mentor:{' '}
                        <strong className="font-semibold text-slate-900">
                          {mentor?.name ?? 'Unknown'}
                        </strong>
                      </span>
                      <span className="inline-flex items-center gap-1.5">
                        <Calendar className="h-4 w-4 text-slate-400" aria-hidden="true" />
                        {formatDateTime(booking.startAt)}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <Clock className="h-4 w-4 text-slate-400" aria-hidden="true" />
                        {booking.durationMin}m
                      </span>
                      <span className="inline-flex items-center gap-1 font-semibold text-indigo-800 tabular-nums">
                        <Coins className="h-4 w-4 text-indigo-600" aria-hidden="true" />
                        {booking.cost} {booking.cost === 1 ? 'credit' : 'credits'}
                      </span>
                    </div>
                    {booking.status === 'Cancelled' && booking.refundAmount !== null && (
                      <p className="text-xs font-medium text-slate-600 tabular-nums">
                        Refunded: {booking.refundAmount} credits
                      </p>
                    )}
                    {isCompleted && booking.rating !== null && (
                      <p className="inline-flex items-center gap-1 text-xs font-semibold text-amber-800">
                        <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-500" aria-hidden="true" />
                        You rated this {booking.rating} / 5
                      </p>
                    )}
                  </div>

                  {/* Actions */}
                  <div className="flex shrink-0 flex-col gap-2 sm:items-end">
                    {isBooked && (
                      <button
                        type="button"
                        onClick={() => setCancelTarget(booking)}
                        className="inline-flex min-h-[44px] items-center justify-center rounded-lg border border-red-300 bg-white px-4 py-2 text-sm font-semibold text-red-700 transition hover:bg-red-50"
                      >
                        Cancel session
                      </button>
                    )}
                    {isCompleted && booking.rating === null && !isRatingOpen && (
                      <button
                        type="button"
                        onClick={() => {
                          setRatingTargetId(booking.id);
                          setSelectedStars(5);
                        }}
                        className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-indigo-700"
                      >
                        <Star className="h-4 w-4" aria-hidden="true" />
                        Rate session
                      </button>
                    )}
                    {isCompleted && booking.rating !== null && (
                      <span className="inline-flex min-h-[44px] items-center rounded-lg bg-slate-100 px-3 text-xs font-semibold text-slate-600">
                        Already rated
                      </span>
                    )}
                  </div>
                </div>

                {/* Inline Rating Form */}
                {isRatingOpen && (
                  <div className="mt-4 border-t border-slate-200 pt-4">
                    <p className="text-sm font-semibold text-slate-900">
                      Rate this session once (cannot be edited later):
                    </p>
                    <div className="mt-2.5 flex flex-wrap items-center gap-2">
                      {[1, 2, 3, 4, 5].map((star) => {
                        const active = star <= selectedStars;
                        return (
                          <button
                            key={star}
                            type="button"
                            onClick={() => setSelectedStars(star)}
                            aria-label={`Rate ${star} out of 5`}
                            aria-pressed={selectedStars === star}
                            className={`inline-flex h-11 w-11 items-center justify-center rounded-lg border transition ${
                              active
                                ? 'border-amber-400 bg-amber-50 text-amber-600'
                                : 'border-slate-200 bg-white text-slate-400 hover:border-slate-300'
                            }`}
                          >
                            <Star
                              className={`h-5 w-5 ${active ? 'fill-amber-400 text-amber-500' : ''}`}
                            />
                          </button>
                        );
                      })}
                      <span className="ml-1 text-sm font-bold text-slate-800 tabular-nums">
                        {selectedStars} / 5
                      </span>
                      <div className="ml-auto flex gap-2">
                        <button
                          type="button"
                          onClick={() => setRatingTargetId(null)}
                          className="inline-flex min-h-[44px] items-center rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
                        >
                          Cancel
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            onRateBooking(booking.id, selectedStars);
                            setRatingTargetId(null);
                          }}
                          className="inline-flex min-h-[44px] items-center rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700"
                        >
                          Submit rating
                        </button>
                      </div>
                    </div>
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}

      {/* Cancel confirmation dialog showing live refund */}
      <ConfirmDialog
        open={Boolean(cancelTarget)}
        title="Cancel this session?"
        confirmLabel="Confirm cancellation"
        cancelLabel="Keep booking"
        variant="danger"
        description={
          cancelTarget && liveRefund ? (
            <div className="space-y-3">
              <p>
                You are cancelling{' '}
                <strong>{getOfferById(state, cancelTarget.offerId)?.title}</strong> ({cancelTarget.id})
                scheduled for <strong>{formatDateTime(cancelTarget.startAt)}</strong>.
              </p>
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5 text-sm">
                <div className="flex justify-between py-1">
                  <span className="text-slate-600">Session cost</span>
                  <span className="font-semibold text-slate-900 tabular-nums">
                    {cancelTarget.cost} credits
                  </span>
                </div>
                <div className="flex justify-between py-1">
                  <span className="text-slate-600">Refund policy</span>
                  <span className="font-semibold text-slate-900">
                    {liveRefund.isFullRefund ? '100% (2+ hours before)' : '50% rounded down (< 2 hours)'}
                  </span>
                </div>
                <div className="flex justify-between border-t border-slate-200 pt-2 mt-1">
                  <span className="font-bold text-slate-900">Refund amount</span>
                  <span className="font-extrabold text-emerald-700 tabular-nums">
                    {liveRefund.refundAmount} credits
                  </span>
                </div>
                {liveRefund.retainedAmount > 0 && (
                  <p className="mt-1.5 text-xs text-slate-600">
                    {liveRefund.retainedAmount} retained {liveRefund.retainedAmount === 1 ? 'credit moves' : 'credits move'} to the platform pool.
                  </p>
                )}
              </div>
              <p className="text-xs text-slate-600">
                The slot will reopen immediately for other learners. Final refund is recalculated when you confirm.
              </p>
            </div>
          ) : null
        }
        onConfirm={() => {
          if (cancelTarget) {
            onCancelBooking(cancelTarget.id);
            setCancelTarget(null);
          }
        }}
        onCancel={() => setCancelTarget(null)}
      />
    </div>
  );
}
