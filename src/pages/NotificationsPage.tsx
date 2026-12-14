import {
  Bell,
  Calendar,
  ChevronLeft,
  ChevronRight,
  Clock,
  Coins,
  GraduationCap,
  Pause,
  Play,
  Sparkles,
  Star,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { StatusBadge } from '../components/Badges';
import { TiltCard } from '../components/TiltCard';
import { Upcoming3DCarousel } from '../components/Upcoming3DCarousel';
import { FULL_REFUND_WINDOW_MS } from '../constants';
import { formatDateTime } from '../format';
import { getMemberById, getOfferById } from '../selectors';
import type { AppState, Booking, Member } from '../types';

interface NotificationsPageProps {
  state: AppState;
  activeMember: Member;
  now: Date;
  onGoToSessions: () => void;
  onGoToMentor: () => void;
  onGoToMarketplace: () => void;
}

interface ClassSlide {
  id: string;
  role: 'Learner' | 'Mentor';
  booking: Booking;
  title: string;
  counterpartName: string;
  countdownLabel: string;
  isUrgent: boolean;
  isReadyToComplete: boolean;
}

function formatCountdown(startMs: number, nowMs: number): { label: string; isUrgent: boolean; isPast: boolean } {
  const diffMs = startMs - nowMs;
  if (diffMs <= 0) {
    const minsAgo = Math.max(1, Math.round(Math.abs(diffMs) / 60_000));
    if (minsAgo < 60) return { label: `Started ${minsAgo}m ago`, isUrgent: true, isPast: true };
    const hrsAgo = Math.round(minsAgo / 60);
    return { label: `Started ${hrsAgo}h ago`, isUrgent: true, isPast: true };
  }
  const totalMins = Math.round(diffMs / 60_000);
  if (totalMins < 60) {
    return { label: `In ${totalMins}m`, isUrgent: true, isPast: false };
  }
  const hrs = Math.floor(totalMins / 60);
  const mins = totalMins % 60;
  if (hrs < 24) {
    return {
      label: mins > 0 ? `In ${hrs}h ${mins}m` : `In ${hrs}h`,
      isUrgent: hrs < 2,
      isPast: false,
    };
  }
  const days = Math.floor(hrs / 24);
  const remHrs = hrs % 24;
  return {
    label: remHrs > 0 ? `In ${days}d ${remHrs}h` : `In ${days}d`,
    isUrgent: false,
    isPast: false,
  };
}

export function NotificationsPage({
  state,
  activeMember,
  now,
  onGoToSessions,
  onGoToMentor,
  onGoToMarketplace,
}: NotificationsPageProps) {
  const [activeIndex, setActiveIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(true);
  const [progressKey, setProgressKey] = useState(0);

  const nowMs = now.getTime();

  const slides: ClassSlide[] = useMemo(() => {
    const relevant = state.bookings
      .filter(
        (b) =>
          b.status === 'Booked' &&
          (b.learnerId === activeMember.id || b.mentorId === activeMember.id),
      )
      .slice()
      .sort((a, b) => new Date(a.startAt).getTime() - new Date(b.startAt).getTime());

    return relevant.map((booking) => {
      const offer = getOfferById(state, booking.offerId);
      const role: 'Learner' | 'Mentor' =
        booking.learnerId === activeMember.id ? 'Learner' : 'Mentor';
      const counterpartId = role === 'Learner' ? booking.mentorId : booking.learnerId;
      const counterpart = getMemberById(state, counterpartId);
      const countdown = formatCountdown(new Date(booking.startAt).getTime(), nowMs);

      return {
        id: booking.id,
        role,
        booking,
        title: offer?.title ?? booking.offerId,
        counterpartName: counterpart?.name ?? 'Member',
        countdownLabel: countdown.label,
        isUrgent: countdown.isUrgent,
        isReadyToComplete: role === 'Mentor' && countdown.isPast,
      };
    });
  }, [state, activeMember.id, nowMs]);

  const unratedCompleted = useMemo(
    () =>
      state.bookings.filter(
        (b) =>
          b.learnerId === activeMember.id &&
          b.status === 'Completed' &&
          b.rating === null,
      ),
    [state.bookings, activeMember.id],
  );

  // Keep slide index within bounds when switching members
  useEffect(() => {
    if (activeIndex >= slides.length) {
      setActiveIndex(0);
    }
  }, [slides.length, activeIndex]);

  // Automated sliding timer (4 seconds per slide)
  useEffect(() => {
    if (!isPlaying || slides.length <= 1) return;
    const timer = window.setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % slides.length);
      setProgressKey((k) => k + 1);
    }, 4000);
    return () => window.clearInterval(timer);
  }, [isPlaying, slides.length]);

  function goPrev() {
    if (slides.length === 0) return;
    setActiveIndex((prev) => (prev - 1 + slides.length) % slides.length);
    setProgressKey((k) => k + 1);
  }

  function goNext() {
    if (slides.length === 0) return;
    setActiveIndex((prev) => (prev + 1) % slides.length);
    setProgressKey((k) => k + 1);
  }

  const currentSlide = slides[activeIndex] ?? null;

  // Build marquee items from member's slides (or all platform booked sessions if member has none)
  const marqueeItems = useMemo(() => {
    if (slides.length > 0) {
      return slides.map(
        (s) =>
          `${s.title} (${s.role}) · ${s.countdownLabel} · ${formatDateTime(s.booking.startAt)}`,
      );
    }
    return state.bookings
      .filter((b) => b.status === 'Booked')
      .slice(0, 6)
      .map((b) => {
        const offer = getOfferById(state, b.offerId);
        const countdown = formatCountdown(new Date(b.startAt).getTime(), nowMs);
        return `${offer?.title ?? b.offerId} · ${countdown.label} · ${formatDateTime(b.startAt)}`;
      });
  }, [slides, state, nowMs]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-slate-950">
            Live Alerts & Upcoming Classes
          </h1>
          <p className="mt-0.5 text-sm text-slate-600">
            Automated sliding feed of upcoming sessions, mentor completion reminders, and rating alerts for{' '}
            <strong className="text-slate-900">{activeMember.name}</strong>.
          </p>
        </div>
        <span className="inline-flex items-center gap-2 rounded-full border border-rose-200 bg-rose-50 px-3.5 py-1.5 text-xs font-bold text-rose-700 tabular-nums dark:border-rose-500/30 dark:bg-rose-500/15 dark:text-rose-200">
          <span className="h-2 w-2 animate-pulse rounded-full bg-rose-500" aria-hidden="true" />
          {slides.length + unratedCompleted.length} active{' '}
          {slides.length + unratedCompleted.length === 1 ? 'alert' : 'alerts'}
        </span>
      </div>

      {/* Continuous Automated Sliding Marquee Ticker */}
      {marqueeItems.length > 0 && (
        <div
          className="marquee-container relative overflow-hidden rounded-2xl border border-rose-300/35 bg-slate-950 py-2.5 text-white shadow-md"
          aria-label="Live upcoming classes ticker"
        >
          <div className="marquee-track flex w-max items-center gap-8 whitespace-nowrap px-4 text-xs font-semibold">
            {[...marqueeItems, ...marqueeItems].map((text, idx) => (
              <span key={idx} className="inline-flex items-center gap-2 text-zinc-100">
                <span className="h-1.5 w-1.5 rounded-full bg-amber-400" aria-hidden="true" />
                {text}
              </span>
            ))}
          </div>
        </div>
      )}

      {/* 3D Spinning Upcoming Classes Visualization Menu */}
      <Upcoming3DCarousel
        state={state}
        activeMember={activeMember}
        now={now}
        onSelectOffer={() => onGoToMarketplace()}
      />

      {/* Automated 3D Sliding Upcoming Class Carousel */}
      <section aria-label="Automated upcoming classes slider" className="perspective-stage">
        {slides.length === 0 ? (
          <div className="rounded-3xl border border-dashed border-slate-300 bg-white px-6 py-14 text-center">
            <Bell className="mx-auto h-8 w-8 text-rose-500" aria-hidden="true" />
            <p className="mt-3 text-base font-bold text-slate-900">
              No upcoming booked classes for {activeMember.name} yet.
            </p>
            <p className="mt-1 text-sm text-slate-600">
              Book a session on the Marketplace to see live countdowns and automated reminders here.
            </p>
            <button
              type="button"
              onClick={onGoToMarketplace}
              className="btn-shimmer mt-4 inline-flex min-h-[44px] items-center justify-center rounded-xl bg-gradient-to-r from-rose-500 to-orange-500 px-5 py-2 text-sm font-semibold text-white shadow-md"
            >
              Browse Marketplace
            </button>
          </div>
        ) : currentSlide ? (
          <TiltCard
            maxTilt={5}
            glareOpacity={0.22}
            className="hero-mesh relative overflow-hidden rounded-3xl p-6 text-white shadow-2xl shadow-rose-950/25 ring-1 ring-white/15 sm:p-8"
          >
            {/* Decorative floating 3D shapes */}
            <div className="pointer-events-none hidden sm:block" aria-hidden="true">
              <div className="ring-3d absolute right-10 top-8 h-24 w-24 rounded-full opacity-70" />
              <div className="animate-float-3d absolute right-16 top-14 h-12 w-12 rounded-2xl border border-white/20 bg-white/10 backdrop-blur-md" />
            </div>

            <div className="relative flex flex-col gap-5">
              {/* Top Controls Bar */}
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-white/25 bg-black/30 px-3 py-1 text-xs font-bold text-white backdrop-blur-md">
                    <Sparkles className="h-3.5 w-3.5 text-amber-300" aria-hidden="true" />
                    Slide {activeIndex + 1} of {slides.length}
                  </span>
                  <span
                    className={`rounded-full px-3 py-1 text-xs font-bold ${
                      currentSlide.isReadyToComplete
                        ? 'bg-emerald-500 text-white'
                        : currentSlide.isUrgent
                          ? 'bg-amber-400 text-slate-950'
                          : 'bg-white/15 text-white'
                    }`}
                  >
                    {currentSlide.countdownLabel}
                  </span>
                  <span className="rounded-full border border-white/20 bg-white/10 px-2.5 py-1 text-xs font-semibold text-rose-100">
                    Role: {currentSlide.role}
                  </span>
                </div>

                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setIsPlaying((p) => !p)}
                    aria-label={isPlaying ? 'Pause auto-slide' : 'Resume auto-slide'}
                    title={isPlaying ? 'Pause auto-slide' : 'Resume auto-slide'}
                    className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-white/25 bg-white/10 text-white transition hover:bg-white/20"
                  >
                    {isPlaying ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
                  </button>
                  <button
                    type="button"
                    onClick={goPrev}
                    aria-label="Previous upcoming class"
                    className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-white/25 bg-white/10 text-white transition hover:bg-white/20"
                  >
                    <ChevronLeft className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={goNext}
                    aria-label="Next upcoming class"
                    className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-white/25 bg-white/10 text-white transition hover:bg-white/20"
                  >
                    <ChevronRight className="h-4 w-4" />
                  </button>
                </div>
              </div>

              {/* Animated 3D Slide Content */}
              <div
                key={`${currentSlide.id}-${activeIndex}`}
                className="slide-3d-enter space-y-3"
              >
                <p className="font-mono text-xs font-semibold text-rose-200">
                  Booking {currentSlide.booking.id}
                </p>
                <h2 className="text-2xl font-extrabold tracking-tight sm:text-3xl">
                  {currentSlide.title}
                </h2>
                <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-sm text-zinc-100">
                  <span>
                    {currentSlide.role === 'Learner' ? 'Mentor' : 'Learner'}:{' '}
                    <strong className="text-white">{currentSlide.counterpartName}</strong>
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <Calendar className="h-4 w-4 text-amber-300" aria-hidden="true" />
                    {formatDateTime(currentSlide.booking.startAt)}
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <Clock className="h-4 w-4 text-emerald-300" aria-hidden="true" />
                    {currentSlide.booking.durationMin}m
                  </span>
                  <span className="inline-flex items-center gap-1 font-bold text-amber-200 tabular-nums">
                    <Coins className="h-4 w-4" aria-hidden="true" />
                    {currentSlide.booking.cost} cr
                  </span>
                </div>
              </div>

              {/* Bottom CTA + Progress Bar */}
              <div className="flex flex-col gap-3 pt-1 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex flex-wrap gap-2">
                  {currentSlide.role === 'Learner' ? (
                    <button
                      type="button"
                      onClick={onGoToSessions}
                      className="btn-shimmer inline-flex min-h-[44px] items-center justify-center rounded-xl bg-white px-5 py-2 text-sm font-bold text-slate-950 shadow-md transition hover:bg-rose-50"
                    >
                      Manage in My Sessions
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={onGoToMentor}
                      className="btn-shimmer inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl bg-emerald-500 px-5 py-2 text-sm font-bold text-white shadow-md transition hover:bg-emerald-600"
                    >
                      <GraduationCap className="h-4 w-4" aria-hidden="true" />
                      {currentSlide.isReadyToComplete
                        ? 'Complete & earn credits'
                        : 'Open Mentor Desk'}
                    </button>
                  )}
                </div>

                {/* Slide dots */}
                <div className="flex items-center gap-1.5">
                  {slides.map((s, idx) => (
                    <button
                      key={s.id}
                      type="button"
                      onClick={() => {
                        setActiveIndex(idx);
                        setProgressKey((k) => k + 1);
                      }}
                      aria-label={`Jump to slide ${idx + 1}: ${s.title}`}
                      className={`h-2.5 rounded-full transition-all ${
                        idx === activeIndex
                          ? 'w-8 bg-white'
                          : 'w-2.5 bg-white/35 hover:bg-white/60'
                      }`}
                    />
                  ))}
                </div>
              </div>

              {/* Auto-advance progress line */}
              {isPlaying && slides.length > 1 && (
                <div className="h-1 w-full overflow-hidden rounded-full bg-white/15">
                  <div
                    key={progressKey}
                    className="slide-progress-bar h-full rounded-full bg-gradient-to-r from-rose-300 via-amber-300 to-emerald-300"
                  />
                </div>
              )}
            </div>
          </TiltCard>
        ) : null}
      </section>

      {/* Rating Reminders (if any) */}
      {unratedCompleted.length > 0 && (
        <section className="space-y-3">
          <h2 className="text-base font-extrabold text-slate-950">
            Pending Ratings ({unratedCompleted.length})
          </h2>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {unratedCompleted.map((booking) => {
              const offer = getOfferById(state, booking.offerId);
              const mentor = getMemberById(state, booking.mentorId);
              return (
                <div
                  key={booking.id}
                  className="card-lift flex items-center justify-between gap-3 rounded-2xl border border-amber-300/60 bg-amber-50/80 p-4 shadow-soft"
                >
                  <div>
                    <p className="inline-flex items-center gap-1 text-xs font-bold text-amber-800">
                      <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-500" aria-hidden="true" />
                      Rate completed class
                    </p>
                    <p className="mt-0.5 text-sm font-bold text-slate-950">
                      {offer?.title ?? booking.offerId}
                    </p>
                    <p className="text-xs text-slate-600">
                      Mentor: {mentor?.name ?? 'Unknown'}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={onGoToSessions}
                    className="inline-flex min-h-[42px] shrink-0 items-center rounded-xl bg-slate-950 px-4 py-2 text-xs font-semibold text-white transition hover:bg-rose-600"
                  >
                    Rate now
                  </button>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Full Upcoming Schedule List */}
      {slides.length > 0 && (
        <section className="space-y-3">
          <h2 className="text-base font-extrabold text-slate-950">
            All Upcoming Class Alerts ({slides.length})
          </h2>
          <div className="space-y-3">
            {slides.map((slide, idx) => {
              const diffMs = new Date(slide.booking.startAt).getTime() - nowMs;
              const fullRefundOpen = diffMs >= FULL_REFUND_WINDOW_MS;
              return (
                <article
                  key={slide.id}
                  style={{ animationDelay: `${Math.min(idx, 8) * 45}ms` }}
                  className={`animate-fade-up card-lift flex flex-col gap-3 rounded-2xl border border-l-4 border-slate-200/90 ${
                    slide.isReadyToComplete
                      ? 'border-l-emerald-500'
                      : slide.isUrgent
                        ? 'border-l-amber-500'
                        : 'border-l-rose-500'
                  } bg-white/95 p-4 shadow-soft sm:flex-row sm:items-center sm:justify-between`}
                >
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <StatusBadge status={slide.booking.status} />
                      <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-bold text-slate-700">
                        {slide.role}
                      </span>
                      <span className="rounded-full bg-rose-50 px-2.5 py-0.5 text-[11px] font-bold text-rose-700">
                        {slide.countdownLabel}
                      </span>
                    </div>
                    <h3 className="text-base font-bold text-slate-950">{slide.title}</h3>
                    <p className="text-xs text-slate-600">
                      {formatDateTime(slide.booking.startAt)} · {slide.booking.durationMin}m ·{' '}
                      {slide.role === 'Learner' ? 'Mentor' : 'Learner'}: {slide.counterpartName}
                    </p>
                    {slide.role === 'Learner' && (
                      <p className="text-[11px] font-medium text-slate-500">
                        {fullRefundOpen
                          ? '100% refund window open (2+ hours before start)'
                          : 'Late cancel window (<2h): 50% refund rounded down'}
                      </p>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={slide.role === 'Learner' ? onGoToSessions : onGoToMentor}
                    className="inline-flex min-h-[42px] shrink-0 items-center justify-center rounded-xl border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-800 transition hover:border-rose-400 hover:text-rose-600"
                  >
                    {slide.role === 'Learner' ? 'Open My Sessions' : 'Open Mentor Desk'}
                  </button>
                </article>
              );
            })}
          </div>
        </section>
      )}
    </div>
  );
}
