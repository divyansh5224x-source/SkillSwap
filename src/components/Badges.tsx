import { Star } from 'lucide-react';
import type { BookingStatus, Category, Level } from '../types';

export function StatusBadge({ status }: { status: BookingStatus }) {
  const styles: Record<BookingStatus, string> = {
    Booked:
      'bg-blue-50 text-blue-800 border-blue-200 dark:bg-blue-950/60 dark:text-blue-200 dark:border-blue-400/30',
    Completed:
      'bg-emerald-50 text-emerald-800 border-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-200 dark:border-emerald-400/30',
    Cancelled:
      'bg-slate-100 text-slate-700 border-slate-300 dark:bg-zinc-800 dark:text-zinc-200 dark:border-white/15',
  };
  const dotStyles: Record<BookingStatus, string> = {
    Booked: 'bg-blue-600 dark:bg-blue-400',
    Completed: 'bg-emerald-600 dark:bg-emerald-400',
    Cancelled: 'bg-slate-500 dark:bg-zinc-400',
  };

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold whitespace-nowrap ${styles[status]}`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${dotStyles[status]}`} aria-hidden="true" />
      {status}
    </span>
  );
}

const CATEGORY_STYLES: Record<Category, string> = {
  Programming:
    'bg-indigo-50 text-indigo-800 border-indigo-200 dark:bg-indigo-950/60 dark:text-indigo-200 dark:border-indigo-400/30',
  Design:
    'bg-rose-50 text-rose-800 border-rose-200 dark:bg-rose-950/60 dark:text-rose-200 dark:border-rose-400/30',
  Music:
    'bg-amber-50 text-amber-900 border-amber-200 dark:bg-amber-950/60 dark:text-amber-200 dark:border-amber-400/30',
  Languages:
    'bg-teal-50 text-teal-800 border-teal-200 dark:bg-teal-950/60 dark:text-teal-200 dark:border-teal-400/30',
  Academics:
    'bg-sky-50 text-sky-800 border-sky-200 dark:bg-sky-950/60 dark:text-sky-200 dark:border-sky-400/30',
  Communication:
    'bg-violet-50 text-violet-800 border-violet-200 dark:bg-violet-950/60 dark:text-violet-200 dark:border-violet-400/30',
};

export function CategoryBadge({ category }: { category: Category }) {
  return (
    <span
      className={`inline-flex items-center rounded-md border px-2 py-0.5 text-xs font-medium whitespace-nowrap ${CATEGORY_STYLES[category]}`}
    >
      {category}
    </span>
  );
}

export function LevelBadge({ level }: { level: Level }) {
  const styles: Record<Level, string> = {
    Beginner:
      'bg-slate-100 text-slate-800 dark:bg-zinc-800 dark:text-zinc-200',
    Intermediate:
      'bg-slate-200 text-slate-900 dark:bg-zinc-700 dark:text-zinc-100',
    Advanced:
      'bg-slate-900 text-white dark:bg-rose-500/25 dark:text-rose-100 dark:border dark:border-rose-400/40',
  };
  return (
    <span
      className={`inline-flex items-center rounded-md px-2 py-0.5 text-xs font-semibold whitespace-nowrap ${styles[level]}`}
    >
      {level}
    </span>
  );
}

export function RatingDisplay({
  average,
  count,
}: {
  average: number | null;
  count: number;
}) {
  if (average === null || count === 0) {
    return (
      <span className="inline-flex items-center rounded-md border border-indigo-200 bg-indigo-50 px-2 py-0.5 text-xs font-semibold text-indigo-700 dark:border-indigo-400/30 dark:bg-indigo-950/60 dark:text-indigo-200">
        New
      </span>
    );
  }

  return (
    <span
      className="inline-flex items-center gap-1 text-xs font-semibold text-slate-900 tabular-nums dark:text-zinc-100"
      aria-label={`Rated ${average.toFixed(1)} out of 5 from ${count} reviews`}
    >
      <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-500" aria-hidden="true" />
      <span>{average.toFixed(1)}</span>
      <span className="font-normal text-slate-600 dark:text-zinc-400">({count})</span>
    </span>
  );
}
