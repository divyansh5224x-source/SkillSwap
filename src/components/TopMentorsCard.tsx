import { Award, Star, Trophy } from 'lucide-react';
import { Avatar } from './Avatar';
import { TiltCard } from './TiltCard';
import { getOfferRating } from '../selectors';
import type { AppState } from '../types';

interface TopMentorsCardProps {
  state: AppState;
  onSelectMentor: (mentorName: string) => void;
}

export function TopMentorsCard({ state, onSelectMentor }: TopMentorsCardProps) {
  const ranked = state.members
    .map((member) => {
      const mentorOffers = state.offers.filter((o) => o.mentorId === member.id);
      let ratingSum = 0;
      let ratingCount = 0;
      for (const offer of mentorOffers) {
        const r = getOfferRating(state, offer.id);
        if (r.average !== null) {
          ratingSum += r.average * r.count;
          ratingCount += r.count;
        }
      }
      const completedCount = state.bookings.filter(
        (b) => b.mentorId === member.id && b.status === 'Completed',
      ).length;

      return {
        member,
        avgRating: ratingCount > 0 ? ratingSum / ratingCount : null,
        ratingCount,
        offerCount: mentorOffers.length,
        completedCount,
      };
    })
    .sort((a, b) => {
      const scoreA = a.avgRating ?? -1;
      const scoreB = b.avgRating ?? -1;
      return scoreB - scoreA || b.completedCount - a.completedCount || b.ratingCount - a.ratingCount;
    })
    .slice(0, 3);

  const medalStyles = [
    'bg-amber-400/20 text-amber-700 border-amber-300 dark:text-amber-300 dark:border-amber-400/40',
    'bg-slate-200/80 text-slate-700 border-slate-300 dark:bg-zinc-700/60 dark:text-zinc-200 dark:border-zinc-500/40',
    'bg-orange-200/70 text-orange-800 border-orange-300 dark:bg-orange-500/15 dark:text-orange-300 dark:border-orange-400/40',
  ];

  return (
    <TiltCard
      maxTilt={4.5}
      glareOpacity={0.14}
      className="glass-panel rounded-3xl border border-slate-200/80 p-5 shadow-soft dark:border-white/10"
    >
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-rose-500 to-amber-500 text-white shadow-md shadow-rose-500/25">
            <Trophy className="h-4 w-4" aria-hidden="true" />
          </span>
          <div>
            <h2 className="text-base font-extrabold tracking-tight text-slate-950">
              Top Mentors
            </h2>
            <p className="text-xs text-slate-500">Click to filter Marketplace</p>
          </div>
        </div>
        <Award className="h-4 w-4 text-amber-500" aria-hidden="true" />
      </div>

      <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
        {ranked.map((entry, idx) => (
          <button
            key={entry.member.id}
            type="button"
            onClick={() => onSelectMentor(entry.member.name)}
            className="flex min-h-[68px] items-center gap-3 rounded-2xl border border-slate-200/80 bg-white p-3 text-left transition hover:-translate-y-0.5 hover:border-rose-400/60 hover:shadow-md dark:border-white/10 dark:bg-zinc-900/70"
          >
            <div className="relative">
              <Avatar
                name={entry.member.name}
                color={entry.member.avatarColor}
                size="md"
              />
              <span
                className={`absolute -bottom-1 -right-1 flex h-5 w-5 items-center justify-center rounded-full border text-[10px] font-extrabold ${medalStyles[idx]}`}
              >
                {idx + 1}
              </span>
            </div>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-bold text-slate-950">
                {entry.member.name}
              </p>
              <p className="flex items-center gap-1 text-xs text-slate-600 tabular-nums">
                <Star className="h-3 w-3 fill-amber-400 text-amber-500" aria-hidden="true" />
                {entry.avgRating !== null ? entry.avgRating.toFixed(1) : 'New'} ·{' '}
                {entry.offerCount} {entry.offerCount === 1 ? 'offer' : 'offers'}
              </p>
            </div>
          </button>
        ))}
      </div>
    </TiltCard>
  );
}
