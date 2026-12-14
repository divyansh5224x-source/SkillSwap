import { ChevronLeft, ChevronRight, Pause, Play } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { formatRelativeDay, formatTime } from '../format';
import { getMemberById, getOfferById, getOpenFutureSlots } from '../selectors';
import type { AppState, Category, Member, Offer } from '../types';

interface Upcoming3DCarouselProps {
  state: AppState;
  activeMember: Member;
  now: Date;
  onSelectOffer: (offer: Offer) => void;
}

interface CarouselItem {
  id: string;
  offer: Offer;
  title: string;
  subtitle: string;
  badge: string;
  emoji: string;
  gradient: string;
  glow: string;
}

const CATEGORY_VISUALS: Record<
  Category,
  { emoji: string; gradient: string; glow: string }
> = {
  Programming: {
    emoji: '💻',
    gradient: 'from-indigo-600 via-blue-600 to-cyan-500',
    glow: 'shadow-[0_14px_38px_-6px_rgba(79,70,229,0.55)]',
  },
  Design: {
    emoji: '🎨',
    gradient: 'from-rose-500 via-pink-500 to-amber-500',
    glow: 'shadow-[0_14px_38px_-6px_rgba(244,63,94,0.55)]',
  },
  Music: {
    emoji: '🎸',
    gradient: 'from-amber-500 via-orange-500 to-rose-500',
    glow: 'shadow-[0_14px_38px_-6px_rgba(245,158,11,0.55)]',
  },
  Languages: {
    emoji: '🗣️',
    gradient: 'from-emerald-500 via-teal-500 to-cyan-500',
    glow: 'shadow-[0_14px_38px_-6px_rgba(16,185,129,0.55)]',
  },
  Academics: {
    emoji: '📐',
    gradient: 'from-sky-500 via-blue-600 to-indigo-600',
    glow: 'shadow-[0_14px_38px_-6px_rgba(14,165,233,0.55)]',
  },
  Communication: {
    emoji: '🎤',
    gradient: 'from-violet-600 via-fuchsia-500 to-rose-500',
    glow: 'shadow-[0_14px_38px_-6px_rgba(139,92,246,0.55)]',
  },
};

function formatShortCountdown(startIso: string, nowMs: number): string {
  const diffMs = new Date(startIso).getTime() - nowMs;
  if (diffMs <= 0) {
    const minsAgo = Math.max(1, Math.round(Math.abs(diffMs) / 60_000));
    return minsAgo < 60 ? `${minsAgo}m ago` : `${Math.round(minsAgo / 60)}h ago`;
  }
  const mins = Math.round(diffMs / 60_000);
  if (mins < 60) return `In ${mins}m`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `In ${hrs}h`;
  return `In ${Math.floor(hrs / 24)}d`;
}

export function Upcoming3DCarousel({
  state,
  activeMember,
  now,
  onSelectOffer,
}: Upcoming3DCarouselProps) {
  const [activeIdx, setActiveIdx] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const nowMs = now.getTime();

  const items: CarouselItem[] = useMemo(() => {
    // 1. Member's upcoming booked sessions (learner or mentor)
    const memberBookings = state.bookings
      .filter(
        (b) =>
          b.status === 'Booked' &&
          (b.learnerId === activeMember.id || b.mentorId === activeMember.id),
      )
      .slice()
      .sort((a, b) => new Date(a.startAt).getTime() - new Date(b.startAt).getTime());

    const mappedBookings: CarouselItem[] = [];
    for (const b of memberBookings) {
      const offer = getOfferById(state, b.offerId);
      if (!offer) continue;
      const vis = CATEGORY_VISUALS[offer.category];
      const role = b.learnerId === activeMember.id ? 'Booked' : 'Teaching';
      mappedBookings.push({
        id: b.id,
        offer,
        title: offer.title,
        subtitle: `${formatRelativeDay(b.startAt, now)} · ${formatTime(b.startAt)}`,
        badge: `${role} · ${formatShortCountdown(b.startAt, nowMs)}`,
        emoji: vis.emoji,
        gradient: vis.gradient,
        glow: vis.glow,
      });
    }

    // 2. Top up with upcoming open classes so the 3D carousel always has >= 5 rich items to spin
    const usedOfferIds = new Set(mappedBookings.map((m) => m.offer.id));
    const openExtras: CarouselItem[] = [];
    for (const offer of state.offers) {
      if (usedOfferIds.has(offer.id)) continue;
      const slots = getOpenFutureSlots(state, offer.id, now);
      if (slots.length === 0) continue;
      const nextSlot = slots[0];
      const mentor = getMemberById(state, offer.mentorId);
      const vis = CATEGORY_VISUALS[offer.category];
      openExtras.push({
        id: offer.id,
        offer,
        title: offer.title,
        subtitle: `${mentor?.name ?? 'Mentor'} · ${offer.cost} cr`,
        badge: `${formatShortCountdown(nextSlot.startAt, nowMs)} · ${slots.length} open`,
        emoji: vis.emoji,
        gradient: vis.gradient,
        glow: vis.glow,
      });
      if (mappedBookings.length + openExtras.length >= 7) break;
    }

    return [...mappedBookings, ...openExtras];
  }, [state, activeMember.id, now, nowMs]);

  useEffect(() => {
    if (activeIdx >= items.length) {
      setActiveIdx(0);
    }
  }, [items.length, activeIdx]);

  useEffect(() => {
    if (isPaused || items.length <= 1) return;
    const timer = window.setInterval(() => {
      setActiveIdx((prev) => (prev + 1) % items.length);
    }, 1600);
    return () => window.clearInterval(timer);
  }, [isPaused, items.length]);

  if (items.length === 0) return null;

  function step(delta: number) {
    setActiveIdx((prev) => (prev + delta + items.length) % items.length);
  }

  return (
    <section
      aria-label="3D Upcoming Classes Menu"
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
      className="relative overflow-hidden rounded-3xl border border-white/15 bg-gradient-to-b from-[#09090b] via-[#13111c] to-[#09090b] px-4 py-6 text-white shadow-2xl sm:px-6 sm:py-7"
    >
      {/* Starfield dots */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-45"
        style={{
          backgroundImage:
            'radial-gradient(rgba(255,255,255,0.45) 1px, transparent 1px), radial-gradient(rgba(251,113,133,0.4) 1px, transparent 1px)',
          backgroundSize: '42px 42px, 68px 68px',
          backgroundPosition: '0 0, 21px 21px',
        }}
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute left-1/2 top-1/2 h-56 w-80 -translate-x-1/2 -translate-y-1/2 rounded-full bg-rose-500/20 blur-3xl"
      />

      {/* Top prompt & controls */}
      <div className="relative flex flex-wrap items-center justify-between gap-2">
        <p className="text-xs font-semibold tracking-wide text-zinc-300 sm:text-sm">
          Spin through upcoming classes — tap one to inspect
        </p>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setIsPaused((p) => !p)}
            aria-label={isPaused ? 'Resume 3D spin' : 'Pause 3D spin'}
            className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-white/20 bg-white/10 text-white transition hover:bg-white/20"
          >
            {isPaused ? <Play className="h-3.5 w-3.5" /> : <Pause className="h-3.5 w-3.5" />}
          </button>
          <button
            type="button"
            onClick={() => step(-1)}
            aria-label="Previous upcoming class"
            className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-white/20 bg-white/10 text-white transition hover:bg-white/20"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => step(1)}
            aria-label="Next upcoming class"
            className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-white/20 bg-white/10 text-white transition hover:bg-white/20"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* 3D Coverflow Stage */}
      <div
        className="relative mt-4 flex h-[218px] w-full items-center justify-center overflow-hidden"
        style={{ perspective: '1050px' }}
      >
        {items.map((item, idx) => {
          // Shortest circular offset around activeIdx
          let offset = idx - activeIdx;
          if (offset > items.length / 2) offset -= items.length;
          if (offset < -items.length / 2) offset += items.length;

          const abs = Math.abs(offset);
          const isVisible = abs <= 2;
          if (!isVisible) return null;

          const isCenter = offset === 0;
          const translateX = offset * 175;
          const translateZ = isCenter ? 40 : -abs * 95;
          const rotateY = offset * -24;
          const scale = isCenter ? 1 : abs === 1 ? 0.86 : 0.72;
          const opacity = isCenter ? 1 : abs === 1 ? 0.82 : 0.42;

          return (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                if (isCenter) {
                  onSelectOffer(item.offer);
                } else {
                  setActiveIdx(idx);
                }
              }}
              aria-label={`${item.title} (${item.badge})`}
              style={{
                transform: `translate3d(${translateX}px, 0, ${translateZ}px) rotateY(${rotateY}deg) scale(${scale})`,
                opacity,
                zIndex: 30 - abs * 10,
                transition: 'transform 380ms cubic-bezier(0.22, 1, 0.36, 1), opacity 300ms ease',
              }}
              className={`absolute flex h-[178px] w-[178px] flex-col items-center justify-between rounded-[26px] border border-white/25 bg-gradient-to-br ${item.gradient} p-4 text-center text-white ${
                isCenter ? `${item.glow} ring-2 ring-white/40` : 'shadow-lg'
              }`}
            >
              <span className="rounded-full bg-black/30 px-2.5 py-0.5 text-[10px] font-bold tracking-wide text-white backdrop-blur-sm">
                {item.badge}
              </span>

              <span className="text-4xl drop-shadow-md" aria-hidden="true">
                {item.emoji}
              </span>

              <div className="w-full space-y-0.5">
                <p className="truncate text-sm font-extrabold leading-tight text-white">
                  {item.title}
                </p>
                <p className="truncate text-[11px] font-medium text-white/90">
                  {item.subtitle}
                </p>
              </div>
            </button>
          );
        })}
      </div>

      {/* Dot indicators */}
      <div className="relative mt-2 flex items-center justify-center gap-1.5">
        {items.map((item, idx) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setActiveIdx(idx)}
            aria-label={`Focus ${item.title}`}
            className={`h-2 rounded-full transition-all ${
              idx === activeIdx ? 'w-6 bg-white' : 'w-2 bg-white/30 hover:bg-white/60'
            }`}
          />
        ))}
      </div>
    </section>
  );
}
