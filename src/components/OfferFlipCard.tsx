import { Calendar, Clock, Coins, RotateCw, ShieldCheck, Undo2 } from 'lucide-react';
import { memo, useState, type CSSProperties } from 'react';
import { formatDateTime } from '../format';
import { getOpenFutureSlots } from '../selectors';
import type { AppState, Member, Offer } from '../types';
import { Avatar } from './Avatar';
import { CategoryBadge, LevelBadge, RatingDisplay } from './Badges';

interface OfferFlipCardProps {
  offer: Offer;
  state: AppState;
  mentor: Member | undefined;
  rating: { average: number | null; count: number };
  isOwnOffer: boolean;
  isFullyBooked: boolean;
  accent: string;
  now: Date;
  style?: CSSProperties;
  onSelectOffer: (offer: Offer) => void;
}

export const OfferFlipCard = memo(function OfferFlipCard({
  offer,
  state,
  mentor,
  rating,
  isOwnOffer,
  isFullyBooked,
  accent,
  now,
  style,
  onSelectOffer,
}: OfferFlipCardProps) {
  const [flipped, setFlipped] = useState(false);

  const openSlots = getOpenFutureSlots(state, offer.id, now);
  const previewSlots = openSlots.slice(0, 3);
  const lateRefund = Math.floor(offer.cost / 2);

  return (
    <div
      style={style}
      className="flip-scene animate-fade-up min-h-[348px]"
    >
      <div className={`flip-inner relative h-full w-full ${flipped ? 'is-flipped' : ''}`}>
        {/* FRONT FACE */}
        <div className="flip-face flex h-full flex-col overflow-hidden rounded-3xl border border-slate-200/90 bg-white/95 shadow-soft backdrop-blur-sm transition-shadow hover:shadow-xl hover:shadow-slate-900/10 dark:border-white/15 dark:bg-[#141418]">
          <div className={`h-1.5 w-full bg-gradient-to-r ${accent}`} aria-hidden="true" />
          <article className="flex flex-1 flex-col p-5">
            <div className="flex items-start justify-between gap-2">
              <div className="flex flex-wrap items-center gap-1.5">
                <CategoryBadge category={offer.category} />
                <LevelBadge level={offer.level} />
              </div>
              <RatingDisplay average={rating.average} count={rating.count} />
            </div>

            <h2 className="mt-3.5 text-lg font-extrabold leading-snug tracking-tight text-slate-950">
              {offer.title}
            </h2>
            <p className="mt-1.5 line-clamp-2 text-sm leading-relaxed text-slate-600">
              {offer.description}
            </p>

            <div className="mt-4 flex items-center gap-2.5">
              <Avatar
                name={mentor?.name ?? '?'}
                color={mentor?.avatarColor ?? '#475569'}
                size="sm"
              />
              <span className="text-sm font-semibold text-slate-800">
                {mentor?.name ?? 'Unknown mentor'}
              </span>
              {isOwnOffer && (
                <span className="ml-auto rounded-full border border-indigo-200 bg-indigo-50 px-2.5 py-0.5 text-[11px] font-bold text-indigo-700">
                  Your offer
                </span>
              )}
            </div>

            <div className="mt-4 grid grid-cols-3 gap-2 rounded-2xl bg-slate-50 px-3 py-2.5 text-xs text-slate-700 ring-1 ring-slate-200/60 dark:ring-white/10">
              <div className="flex items-center gap-1.5">
                <Clock className="h-3.5 w-3.5 text-slate-500" aria-hidden="true" />
                <span className="font-semibold tabular-nums">{offer.durationMin}m</span>
              </div>
              <div className="flex items-center justify-center gap-1">
                <Coins className="h-3.5 w-3.5 text-rose-500" aria-hidden="true" />
                <span className="font-bold text-slate-950 tabular-nums">
                  {offer.cost} cr
                </span>
              </div>
              <div className="flex items-center justify-end gap-1.5">
                <span
                  className={`h-1.5 w-1.5 rounded-full ${
                    isFullyBooked ? 'bg-red-500' : 'bg-emerald-500'
                  }`}
                  aria-hidden="true"
                />
                <span
                  className={`font-semibold tabular-nums ${
                    isFullyBooked ? 'text-red-700' : 'text-emerald-700'
                  }`}
                >
                  {isFullyBooked ? 'Full' : `${openSlots.length} open`}
                </span>
              </div>
            </div>

            <div className="mt-auto flex items-center gap-2 pt-4">
              <button
                type="button"
                onClick={() => onSelectOffer(offer)}
                className={`btn-shimmer inline-flex min-h-[44px] flex-1 items-center justify-center rounded-xl px-4 py-2 text-sm font-semibold transition ${
                  isOwnOffer
                    ? 'border border-slate-300 bg-white text-slate-800 hover:bg-slate-50'
                    : isFullyBooked
                      ? 'border border-slate-200 bg-slate-100 text-slate-600 hover:bg-slate-200'
                      : 'bg-gradient-to-r from-rose-500 to-orange-500 text-white shadow-sm shadow-rose-500/20 hover:from-rose-600 hover:to-orange-600'
                }`}
              >
                {isOwnOffer
                  ? 'View your offer'
                  : isFullyBooked
                    ? 'Fully Booked'
                    : 'View slots & book'}
              </button>
              <button
                type="button"
                onClick={() => setFlipped(true)}
                aria-label={`Flip card for details on ${offer.title}`}
                title="Flip for details & upcoming slots"
                className="inline-flex h-[44px] w-[44px] shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-slate-50 text-slate-700 transition hover:border-rose-400 hover:bg-rose-50 hover:text-rose-600 dark:border-white/15 dark:bg-zinc-800 dark:text-zinc-200"
              >
                <RotateCw className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          </article>
        </div>

        {/* BACK FACE */}
        <div className="flip-face flip-back flex h-full flex-col overflow-hidden rounded-3xl border border-rose-400/35 bg-gradient-to-br from-[#0c0c10] via-[#1a1318] to-[#111917] p-5 text-white shadow-xl">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <p className="text-[11px] font-bold uppercase tracking-wider text-rose-300">
                Session Quick Preview
              </p>
              <h3 className="mt-0.5 truncate text-base font-extrabold text-white">
                {offer.title}
              </h3>
            </div>
            <button
              type="button"
              onClick={() => setFlipped(false)}
              aria-label={`Flip back to front of ${offer.title}`}
              title="Flip back"
              className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-white/20 bg-white/10 text-white transition hover:bg-white/20"
            >
              <Undo2 className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>

          <p className="mt-3 text-xs leading-relaxed text-zinc-200">
            {offer.description}
          </p>

          <div className="mt-3.5 space-y-1.5">
            <p className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-amber-300">
              <Calendar className="h-3.5 w-3.5" aria-hidden="true" />
              Next open slots
            </p>
            {previewSlots.length === 0 ? (
              <p className="rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-xs text-zinc-300">
                No open slots. Fully Booked.
              </p>
            ) : (
              <ul className="space-y-1">
                {previewSlots.map((slot) => (
                  <li
                    key={slot.id}
                    className="rounded-lg border border-white/10 bg-white/5 px-3 py-1.5 text-xs font-medium text-zinc-100"
                  >
                    {formatDateTime(slot.startAt)}
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div className="mt-3 flex items-center gap-2 rounded-xl border border-emerald-400/25 bg-emerald-500/10 px-3 py-2 text-[11px] text-emerald-200">
            <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-emerald-300" aria-hidden="true" />
            <span>
              Cancel 2h+ early: <strong>{offer.cost} cr</strong> back · Late: <strong>{lateRefund} cr</strong> back
            </span>
          </div>

          <div className="mt-auto flex items-center gap-2 pt-3">
            <button
              type="button"
              onClick={() => onSelectOffer(offer)}
              className="btn-shimmer inline-flex min-h-[44px] flex-1 items-center justify-center rounded-xl bg-gradient-to-r from-rose-500 to-amber-500 px-4 py-2 text-sm font-semibold text-white shadow-md transition hover:from-rose-600 hover:to-amber-600"
            >
              {isOwnOffer
                ? 'Open offer'
                : isFullyBooked
                  ? 'See details'
                  : 'Book now'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
});
