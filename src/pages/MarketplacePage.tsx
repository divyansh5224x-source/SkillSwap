import {
  ArrowDown,
  Calendar,
  Coins,
  Search,
  SlidersHorizontal,
  Sparkles,
  X,
} from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Avatar } from '../components/Avatar';
import { BookSessionSection } from '../components/BookSessionSection';
import { HeroCube3D } from '../components/HeroCube3D';
import { OfferFlipCard } from '../components/OfferFlipCard';
import { RecommendedStrip } from '../components/RecommendedStrip';
import { TiltCard } from '../components/TiltCard';
import { TopMentorsCard } from '../components/TopMentorsCard';
import { Upcoming3DCarousel } from '../components/Upcoming3DCarousel';
import { CATEGORIES, LEVELS, MAX_ACTIVE_BOOKINGS, ROLL_NO, STARTING_CREDITS } from '../constants';
import {
  filterAndSortOffers,
  getActiveBookingCount,
  getMemberById,
  getOfferRating,
  getOpenSlotCount,
} from '../selectors';
import type { AppState, Booking, Member, Offer, SortOption } from '../types';

interface MarketplacePageProps {
  state: AppState;
  activeMember: Member;
  balance: number;
  now: Date;
  onSelectOffer: (offer: Offer) => void;
  onConfirmBook: (
    slotId: string,
  ) => { ok: true; booking: Booking } | { ok: false; error: string };
  onGoToSessions: () => void;
}

const ACCENT_GRADIENTS: Record<string, string> = {
  Programming: 'from-indigo-500 to-blue-500',
  Design: 'from-rose-500 to-pink-500',
  Music: 'from-amber-500 to-orange-500',
  Languages: 'from-teal-500 to-emerald-500',
  Academics: 'from-sky-500 to-cyan-500',
  Communication: 'from-violet-500 to-purple-500',
};

export function MarketplacePage({
  state,
  activeMember,
  balance,
  now,
  onSelectOffer,
  onConfirmBook,
  onGoToSessions,
}: MarketplacePageProps) {
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('All');
  const [level, setLevel] = useState('All');
  const [sort, setSort] = useState<SortOption>('rating-desc');
  const searchInputRef = useRef<HTMLInputElement>(null);

  // Cmd/Ctrl + K quick focus on Marketplace search
  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        searchInputRef.current?.focus();
        searchInputRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
    }
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  const hasActiveFilters = search.trim() !== '' || category !== 'All' || level !== 'All';

  const offers = useMemo(
    () => filterAndSortOffers(state, { search, category, level, sort }),
    [state, search, category, level, sort],
  );

  const totalOpenSlots = useMemo(
    () => state.offers.reduce((sum, offer) => sum + getOpenSlotCount(state, offer.id, now), 0),
    [state, now],
  );

  const activeBookings = getActiveBookingCount(state, activeMember.id);
  const creditPercent = Math.min(100, Math.round((balance / Math.max(STARTING_CREDITS, balance)) * 100));

  function clearFilters() {
    setSearch('');
    setCategory('All');
    setLevel('All');
  }

  function jumpToBooking() {
    document.getElementById('book-a-session')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  return (
    <div className="space-y-6">
      {/* Modern Bento Hero Grid */}
      <section className="perspective-stage grid grid-cols-1 gap-4 lg:grid-cols-12">
        {/* Left: Standout Coral/Amber/Emerald Obsidian Hero Card */}
        <div className="hero-mesh relative overflow-hidden rounded-3xl p-6 text-white shadow-2xl shadow-rose-950/20 ring-1 ring-white/15 sm:p-8 lg:col-span-8">
          <div
            className="animate-orb-drift pointer-events-none absolute -right-16 -top-16 h-64 w-64 rounded-full bg-rose-500/35 blur-3xl"
            aria-hidden="true"
          />
          <div
            className="animate-orb-drift-slow pointer-events-none absolute -bottom-20 left-10 h-60 w-60 rounded-full bg-amber-400/25 blur-3xl"
            aria-hidden="true"
          />
          <div className="pointer-events-none absolute right-6 top-6 hidden md:block" aria-hidden="true">
            <HeroCube3D />
          </div>

          <div className="relative flex h-full flex-col justify-between gap-6 md:pr-44">
            <div className="max-w-xl space-y-3">
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-2 rounded-full border border-white/25 bg-black/25 px-3 py-1 text-xs font-bold tracking-wide text-white backdrop-blur-md">
                  <span className="h-2 w-2 rounded-full bg-emerald-400 shadow-[0_0_8px_#34d399]" aria-hidden="true" />
                  Roll No: {ROLL_NO}
                </span>
                <span className="inline-flex items-center gap-1 rounded-full border border-amber-300/40 bg-amber-400/15 px-2.5 py-1 text-[11px] font-semibold text-amber-100">
                  <Sparkles className="h-3 w-3" aria-hidden="true" />
                  Peer Credit Exchange
                </span>
              </div>

              <h1 className="text-3xl font-extrabold leading-[1.1] tracking-tight sm:text-4xl lg:text-[2.65rem]">
                Teach what you know.{' '}
                <span className="bg-gradient-to-r from-rose-200 via-amber-200 to-emerald-200 bg-clip-text text-transparent">
                  Learn what you need.
                </span>
              </h1>
              <p className="text-sm leading-relaxed text-slate-300 sm:text-base">
                Trade time credits for peer-led sessions with clash-free scheduling,
                transparent ledger tracking, and fair cancellation refunds.
              </p>
            </div>

            {/* Category Quick-Filter Pills */}
            <div className="flex flex-wrap items-center gap-2">
              {['All', ...CATEGORIES].map((cat) => {
                const active = category === cat;
                return (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setCategory(cat)}
                    className={`min-h-[36px] rounded-full px-3.5 py-1 text-xs font-semibold transition ${
                      active
                        ? 'bg-white text-slate-950 shadow-sm'
                        : 'border border-white/15 bg-white/5 text-slate-200 hover:border-white/30 hover:bg-white/10'
                    }`}
                  >
                    {cat}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Right: Stacked Modern Bento Stat Cards */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:col-span-4 lg:grid-cols-1">
          <TiltCard
            maxTilt={7}
            glareOpacity={0.2}
            className="flex flex-col justify-between rounded-3xl border border-slate-200/80 bg-white p-5 shadow-card"
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <Avatar name={activeMember.name} color={activeMember.avatarColor} size="md" />
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                    Active Member
                  </p>
                  <p className="text-base font-extrabold text-slate-950">
                    {activeMember.name}
                  </p>
                </div>
              </div>
              <span className="inline-flex items-center gap-1 rounded-full bg-indigo-50 px-2.5 py-1 text-xs font-bold text-indigo-700 tabular-nums">
                <Coins className="h-3.5 w-3.5" aria-hidden="true" />
                {balance} cr
              </span>
            </div>

            <div className="mt-4 space-y-2.5">
              <div>
                <div className="mb-1 flex justify-between text-xs font-medium text-slate-600 tabular-nums">
                  <span>Credit health</span>
                  <span>{balance} credits available</span>
                </div>
                <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-rose-500 via-amber-500 to-emerald-500 transition-all duration-500"
                    style={{ width: `${creditPercent}%` }}
                  />
                </div>
              </div>

              <div className="flex items-center justify-between pt-1">
                <span className="text-xs font-medium text-slate-600">Active bookings</span>
                <div className="flex items-center gap-1.5">
                  {Array.from({ length: MAX_ACTIVE_BOOKINGS }).map((_, idx) => (
                    <span
                      key={idx}
                      className={`h-2.5 w-7 rounded-full transition ${
                        idx < activeBookings ? 'bg-slate-950' : 'bg-slate-200'
                      }`}
                      aria-hidden="true"
                    />
                  ))}
                  <span className="ml-1 text-xs font-bold text-slate-900 tabular-nums">
                    {activeBookings}/{MAX_ACTIVE_BOOKINGS}
                  </span>
                </div>
              </div>
            </div>
          </TiltCard>

          <TiltCard
            maxTilt={7}
            glareOpacity={0.22}
            className="flex flex-col justify-between rounded-3xl border border-rose-200/80 bg-gradient-to-br from-rose-50 via-white to-amber-50/80 p-5 shadow-soft dark:border-rose-500/25 dark:from-rose-950/40 dark:via-zinc-900 dark:to-amber-950/30"
          >
            <div className="flex items-start justify-between gap-2">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-rose-700 dark:text-rose-300">
                  Live Slots
                </p>
                <p className="mt-0.5 text-3xl font-extrabold tracking-tight text-slate-950 tabular-nums">
                  {totalOpenSlots}
                </p>
                <p className="text-xs text-slate-600">
                  open across {state.offers.length} peer offers
                </p>
              </div>
              <span className="inline-flex h-10 w-10 items-center justify-center rounded-2xl bg-gradient-to-br from-rose-500 to-amber-500 text-white shadow-md shadow-rose-500/25">
                <Calendar className="h-5 w-5" aria-hidden="true" />
              </span>
            </div>
            <button
              type="button"
              onClick={jumpToBooking}
              className="btn-shimmer mt-4 inline-flex min-h-[42px] w-full items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-rose-500 to-orange-500 px-4 py-2 text-sm font-semibold text-white shadow-md shadow-rose-500/20 transition hover:from-rose-600 hover:to-orange-600"
            >
              Quick book a session
              <ArrowDown className="h-4 w-4" aria-hidden="true" />
            </button>
          </TiltCard>
        </div>
      </section>

      {/* 3D Spinning Upcoming Classes Menu */}
      <Upcoming3DCarousel
        state={state}
        activeMember={activeMember}
        now={now}
        onSelectOffer={onSelectOffer}
      />

      {/* Recommended For You Strip */}
      <RecommendedStrip
        state={state}
        activeMember={activeMember}
        now={now}
        onSelectOffer={onSelectOffer}
      />

      {/* Top Mentors Leaderboard */}
      <TopMentorsCard
        state={state}
        onSelectMentor={(name) => {
          setSearch(name);
          setCategory('All');
          setLevel('All');
          searchInputRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
        }}
      />

      {/* Quick Book a Session Section */}
      <BookSessionSection
        state={state}
        activeMember={activeMember}
        balance={balance}
        now={now}
        onConfirmBook={onConfirmBook}
        onGoToSessions={onGoToSessions}
      />

      {/* Search, Filters & Sort */}
      <section
        aria-label="Search and filter skills"
        className="glass-panel rounded-2xl border border-slate-200/80 p-4 shadow-soft"
      >
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-12">
          <div className="sm:col-span-2 lg:col-span-5">
            <label htmlFor="market-search" className="mb-1 block text-xs font-semibold text-slate-700">
              Search skill or mentor
            </label>
            <div className="relative">
              <Search
                className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
                aria-hidden="true"
              />
              <input
                ref={searchInputRef}
                id="market-search"
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="e.g. Python, Guitar, Aarav..."
                className="min-h-[44px] w-full rounded-xl border border-slate-200 bg-white pl-9 pr-14 text-sm text-slate-900 shadow-sm placeholder:text-slate-400"
              />
              <kbd
                aria-hidden="true"
                className="pointer-events-none absolute right-2.5 top-1/2 hidden -translate-y-1/2 rounded-md border border-slate-200 bg-slate-100 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-slate-500 sm:inline-block"
              >
                ⌘K
              </kbd>
            </div>
          </div>

          <div className="lg:col-span-2">
            <label htmlFor="market-category" className="mb-1 block text-xs font-semibold text-slate-700">
              Category
            </label>
            <select
              id="market-category"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="min-h-[44px] w-full rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-900 shadow-sm"
            >
              <option value="All">All categories</option>
              {CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>

          <div className="lg:col-span-2">
            <label htmlFor="market-level" className="mb-1 block text-xs font-semibold text-slate-700">
              Level
            </label>
            <select
              id="market-level"
              value={level}
              onChange={(e) => setLevel(e.target.value)}
              className="min-h-[44px] w-full rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-900 shadow-sm"
            >
              <option value="All">All levels</option>
              {LEVELS.map((lvl) => (
                <option key={lvl} value={lvl}>
                  {lvl}
                </option>
              ))}
            </select>
          </div>

          <div className="lg:col-span-3">
            <label htmlFor="market-sort" className="mb-1 block text-xs font-semibold text-slate-700">
              Sort by
            </label>
            <div className="relative">
              <SlidersHorizontal
                className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
                aria-hidden="true"
              />
              <select
                id="market-sort"
                value={sort}
                onChange={(e) => setSort(e.target.value as SortOption)}
                className="min-h-[44px] w-full rounded-xl border border-slate-200 bg-white pl-9 pr-3 text-sm text-slate-900 shadow-sm"
              >
                <option value="rating-desc">Rating: High to low</option>
                <option value="cost-asc">Cost: Low to high</option>
                <option value="cost-desc">Cost: High to low</option>
              </select>
            </div>
          </div>
        </div>

        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3">
          <p className="text-xs font-medium text-slate-600 tabular-nums">
            Showing <strong className="text-slate-900">{offers.length}</strong>{' '}
            {offers.length === 1 ? 'offer' : 'offers'}
          </p>
          {hasActiveFilters && (
            <button
              type="button"
              onClick={clearFilters}
              className="inline-flex min-h-[36px] items-center gap-1 rounded-full bg-indigo-50 px-3 py-1 text-xs font-semibold text-indigo-700 hover:bg-indigo-100"
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
              Clear filters
            </button>
          )}
        </div>
      </section>

      {/* Offer Grid */}
      {offers.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-slate-300 bg-white px-6 py-14 text-center">
          <p className="text-base font-semibold text-slate-800">
            No offers match. Clear filters.
          </p>
          <p className="mt-1 text-sm text-slate-600">
            Try a different keyword or reset the category and level filters.
          </p>
          <button
            type="button"
            onClick={clearFilters}
            className="mt-4 inline-flex min-h-[44px] items-center justify-center rounded-xl bg-slate-950 px-5 py-2 text-sm font-semibold text-white transition hover:bg-slate-800"
          >
            Clear filters
          </button>
        </div>
      ) : (
        <section
          aria-label="Available skill offers"
          className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3"
        >
          {offers.map((offer, index) => {
            const mentor = getMemberById(state, offer.mentorId);
            const rating = getOfferRating(state, offer.id);
            const openSlots = getOpenSlotCount(state, offer.id, now);
            const isOwnOffer = offer.mentorId === activeMember.id;
            const isFullyBooked = openSlots === 0;
            const accent = ACCENT_GRADIENTS[offer.category] ?? 'from-indigo-500 to-blue-500';

            return (
              <OfferFlipCard
                key={offer.id}
                offer={offer}
                state={state}
                mentor={mentor}
                rating={rating}
                isOwnOffer={isOwnOffer}
                isFullyBooked={isFullyBooked}
                accent={accent}
                now={now}
                style={{ animationDelay: `${Math.min(index, 9) * 40}ms` }}
                onSelectOffer={onSelectOffer}
              />
            );
          })}
        </section>
      )}
    </div>
  );
}
