import { ArrowUpRight, Coins, Sparkles, Star } from 'lucide-react';
import { getMemberById, getOfferRating, getOpenSlotCount } from '../selectors';
import type { AppState, Member, Offer } from '../types';

interface RecommendedStripProps {
  state: AppState;
  activeMember: Member;
  now: Date;
  onSelectOffer: (offer: Offer) => void;
}

export function RecommendedStrip({
  state,
  activeMember,
  now,
  onSelectOffer,
}: RecommendedStripProps) {
  // Derive categories the member previously booked (excluding cancelled)
  const bookedCategories = new Set(
    state.bookings
      .filter((b) => b.learnerId === activeMember.id && b.status !== 'Cancelled')
      .map((b) => state.offers.find((o) => o.id === b.offerId)?.category)
      .filter(Boolean),
  );

  const recommended = state.offers
    .filter(
      (offer) =>
        offer.mentorId !== activeMember.id &&
        getOpenSlotCount(state, offer.id, now) > 0,
    )
    .sort((a, b) => {
      const catMatchA = bookedCategories.has(a.category) ? 1 : 0;
      const catMatchB = bookedCategories.has(b.category) ? 1 : 0;
      if (catMatchA !== catMatchB) return catMatchB - catMatchA;
      const rA = getOfferRating(state, a.id).average ?? -1;
      const rB = getOfferRating(state, b.id).average ?? -1;
      return rB - rA;
    })
    .slice(0, 3);

  if (recommended.length === 0) return null;

  return (
    <section aria-label="Recommended for you" className="space-y-3">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Sparkles className="h-4 w-4 text-rose-500" aria-hidden="true" />
          <h2 className="text-sm font-extrabold uppercase tracking-wider text-slate-800">
            Recommended for {activeMember.name}
          </h2>
        </div>
        <span className="text-xs text-slate-500">
          {bookedCategories.size > 0
            ? 'Based on your booked categories'
            : 'Top-rated open sessions'}
        </span>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        {recommended.map((offer) => {
          const mentor = getMemberById(state, offer.mentorId);
          const rating = getOfferRating(state, offer.id);
          return (
            <button
              key={offer.id}
              type="button"
              onClick={() => onSelectOffer(offer)}
              className="group flex flex-col justify-between rounded-2xl border border-rose-200/70 bg-gradient-to-br from-rose-50/80 via-white to-amber-50/60 p-4 text-left shadow-sm transition hover:-translate-y-0.5 hover:border-rose-400 hover:shadow-glow-coral dark:border-rose-500/25 dark:from-rose-950/35 dark:via-zinc-900 dark:to-amber-950/25"
            >
              <div className="flex items-start justify-between gap-2">
                <span className="rounded-full bg-rose-500/15 px-2 py-0.5 text-[11px] font-bold text-rose-700 dark:text-rose-300">
                  {offer.category}
                </span>
                <ArrowUpRight className="h-4 w-4 text-slate-400 transition group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-rose-500" />
              </div>
              <p className="mt-2 font-bold text-slate-950">{offer.title}</p>
              <div className="mt-2 flex items-center justify-between text-xs text-slate-600">
                <span>by {mentor?.name ?? '?'}</span>
                <span className="inline-flex items-center gap-2 font-semibold tabular-nums">
                  <span className="inline-flex items-center gap-0.5 text-amber-700 dark:text-amber-300">
                    <Star className="h-3 w-3 fill-amber-400 text-amber-500" aria-hidden="true" />
                    {rating.average !== null ? rating.average.toFixed(1) : 'New'}
                  </span>
                  <span className="inline-flex items-center gap-0.5 text-rose-700 dark:text-rose-300">
                    <Coins className="h-3 w-3" aria-hidden="true" />
                    {offer.cost} cr
                  </span>
                </span>
              </div>
            </button>
          );
        })}
      </div>
    </section>
  );
}
