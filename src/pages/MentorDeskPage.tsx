import { Calendar, CheckCircle2, Clock, Coins, Plus, Trash2 } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { StatusBadge } from '../components/Badges';
import { CATEGORIES, DURATIONS, LEVELS } from '../constants';
import { formatDateTime, toLocalDateTimeInputValue } from '../format';
import { getMentorBookings, getMemberById, getOfferById } from '../selectors';
import type { AppState, CreateOfferInput, Member } from '../types';

interface MentorDeskPageProps {
  state: AppState;
  activeMember: Member;
  now: Date;
  onCreateOffer: (
    input: CreateOfferInput,
  ) => { ok: true } | { ok: false; error: string; fieldErrors?: Record<string, string> };
  onCompleteBooking: (bookingId: string) => void;
}

function getDefaultSlotValue(): string {
  const date = new Date(Date.now() + 24 * 60 * 60 * 1000);
  date.setMinutes(0, 0, 0);
  return toLocalDateTimeInputValue(date);
}

export function MentorDeskPage({
  state,
  activeMember,
  now,
  onCreateOffer,
  onCompleteBooking,
}: MentorDeskPageProps) {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState<string>(CATEGORIES[0]);
  const [level, setLevel] = useState<string>(LEVELS[0]);
  const [durationMin, setDurationMin] = useState<number>(60);
  const [cost, setCost] = useState<string>('3');
  const [slotDraft, setSlotDraft] = useState<string>(getDefaultSlotValue);
  const [slotList, setSlotList] = useState<string[]>([]);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  const mentorBookings = getMentorBookings(state, activeMember.id);

  function handleAddSlot() {
    if (!slotDraft) {
      setFieldErrors((prev) => ({ ...prev, slots: 'Choose a date and time before adding.' }));
      return;
    }
    const parsed = new Date(slotDraft);
    if (Number.isNaN(parsed.getTime())) {
      setFieldErrors((prev) => ({ ...prev, slots: 'Invalid date and time.' }));
      return;
    }
    const iso = parsed.toISOString();
    if (slotList.includes(iso)) {
      setFieldErrors((prev) => ({ ...prev, slots: 'That time slot is already added.' }));
      return;
    }
    setSlotList((prev) => [...prev, iso].sort((a, b) => new Date(a).getTime() - new Date(b).getTime()));
    setFieldErrors((prev) => {
      const next = { ...prev };
      delete next.slots;
      return next;
    });
  }

  function handleRemoveSlot(iso: string) {
    setSlotList((prev) => prev.filter((item) => item !== iso));
  }

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    const numericCost = Number(cost);
    const result = onCreateOffer({
      mentorId: activeMember.id,
      title,
      description,
      category,
      level,
      durationMin,
      cost: cost.trim() === '' ? Number.NaN : numericCost,
      slotStarts: slotList,
    });

    if (result.ok) {
      setTitle('');
      setDescription('');
      setCost('3');
      setSlotList([]);
      setFieldErrors({});
    } else {
      setFieldErrors(result.fieldErrors ?? { form: result.error });
    }
  }

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-extrabold tracking-tight text-slate-900">
          Mentor Desk
        </h1>
        <p className="mt-0.5 text-sm text-slate-600">
          Publish new skill offers for {activeMember.name} and mark bookings completed after their start time to earn credits.
        </p>
      </div>

      {/* Create Offer Form */}
      <section className="glass-panel rounded-2xl border border-white/80 p-5 shadow-card ring-1 ring-slate-200/70 sm:p-6">
        <h2 className="text-lg font-bold text-slate-900">Create a new offer</h2>
        <form onSubmit={handleSubmit} noValidate className="mt-4 space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label htmlFor="offer-title" className="mb-1 block text-sm font-semibold text-slate-800">
                Title <span className="text-red-600">*</span>
              </label>
              <input
                id="offer-title"
                type="text"
                value={title}
                onChange={(e) => {
                  setTitle(e.target.value);
                  if (fieldErrors.title) {
                    setFieldErrors((prev) => ({ ...prev, title: '' }));
                  }
                }}
                placeholder="e.g. TypeScript Generics Workshop"
                className={`min-h-[44px] w-full rounded-lg border px-3 text-sm ${
                  fieldErrors.title ? 'border-red-400 bg-red-50/40' : 'border-slate-300 bg-white'
                }`}
              />
              {fieldErrors.title && (
                <p role="alert" className="mt-1 text-xs font-semibold text-red-700">
                  {fieldErrors.title}
                </p>
              )}
            </div>

            <div className="sm:col-span-2">
              <label htmlFor="offer-description" className="mb-1 block text-sm font-semibold text-slate-800">
                Short description <span className="font-normal text-slate-500">(optional)</span>
              </label>
              <textarea
                id="offer-description"
                rows={2}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="What will learners practice during the session?"
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900"
              />
            </div>

            <div>
              <label htmlFor="offer-category" className="mb-1 block text-sm font-semibold text-slate-800">
                Category <span className="text-red-600">*</span>
              </label>
              <select
                id="offer-category"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="min-h-[44px] w-full rounded-lg border border-slate-300 bg-white px-3 text-sm"
              >
                {CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
              {fieldErrors.category && (
                <p role="alert" className="mt-1 text-xs font-semibold text-red-700">
                  {fieldErrors.category}
                </p>
              )}
            </div>

            <div>
              <label htmlFor="offer-level" className="mb-1 block text-sm font-semibold text-slate-800">
                Level <span className="text-red-600">*</span>
              </label>
              <select
                id="offer-level"
                value={level}
                onChange={(e) => setLevel(e.target.value)}
                className="min-h-[44px] w-full rounded-lg border border-slate-300 bg-white px-3 text-sm"
              >
                {LEVELS.map((lvl) => (
                  <option key={lvl} value={lvl}>
                    {lvl}
                  </option>
                ))}
              </select>
              {fieldErrors.level && (
                <p role="alert" className="mt-1 text-xs font-semibold text-red-700">
                  {fieldErrors.level}
                </p>
              )}
            </div>

            <div>
              <label htmlFor="offer-duration" className="mb-1 block text-sm font-semibold text-slate-800">
                Duration <span className="text-red-600">*</span>
              </label>
              <select
                id="offer-duration"
                value={durationMin}
                onChange={(e) => setDurationMin(Number(e.target.value))}
                className="min-h-[44px] w-full rounded-lg border border-slate-300 bg-white px-3 text-sm"
              >
                {DURATIONS.map((dur) => (
                  <option key={dur} value={dur}>
                    {dur} minutes
                  </option>
                ))}
              </select>
              {fieldErrors.durationMin && (
                <p role="alert" className="mt-1 text-xs font-semibold text-red-700">
                  {fieldErrors.durationMin}
                </p>
              )}
            </div>

            <div>
              <label htmlFor="offer-cost" className="mb-1 block text-sm font-semibold text-slate-800">
                Credit cost (1 to 5) <span className="text-red-600">*</span>
              </label>
              <input
                id="offer-cost"
                type="number"
                min={1}
                max={5}
                step={1}
                value={cost}
                onChange={(e) => {
                  setCost(e.target.value);
                  if (fieldErrors.cost) {
                    setFieldErrors((prev) => ({ ...prev, cost: '' }));
                  }
                }}
                className={`min-h-[44px] w-full rounded-lg border px-3 text-sm tabular-nums ${
                  fieldErrors.cost ? 'border-red-400 bg-red-50/40' : 'border-slate-300 bg-white'
                }`}
              />
              {fieldErrors.cost && (
                <p role="alert" className="mt-1 text-xs font-semibold text-red-700">
                  {fieldErrors.cost}
                </p>
              )}
            </div>
          </div>

          {/* Slots builder */}
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
            <label htmlFor="offer-slot-input" className="block text-sm font-semibold text-slate-800">
              Time slots (future, within 7 days) <span className="text-red-600">*</span>
            </label>
            <div className="mt-2 flex flex-col gap-2 sm:flex-row">
              <input
                id="offer-slot-input"
                type="datetime-local"
                value={slotDraft}
                onChange={(e) => setSlotDraft(e.target.value)}
                className="min-h-[44px] flex-1 rounded-lg border border-slate-300 bg-white px-3 text-sm"
              />
              <button
                type="button"
                onClick={handleAddSlot}
                className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-lg border border-indigo-300 bg-indigo-50 px-4 py-2 text-sm font-semibold text-indigo-800 transition hover:bg-indigo-100"
              >
                <Plus className="h-4 w-4" aria-hidden="true" />
                Add slot
              </button>
            </div>

            {fieldErrors.slots && (
              <p role="alert" className="mt-2 text-xs font-semibold text-red-700">
                {fieldErrors.slots}
              </p>
            )}

            {slotList.length > 0 && (
              <ul className="mt-3 space-y-1.5">
                {slotList.map((iso) => (
                  <li
                    key={iso}
                    className="flex items-center justify-between gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm"
                  >
                    <span className="font-medium text-slate-800">{formatDateTime(iso)}</span>
                    <button
                      type="button"
                      onClick={() => handleRemoveSlot(iso)}
                      aria-label={`Remove slot ${formatDateTime(iso)}`}
                      className="inline-flex h-9 w-9 items-center justify-center rounded-md text-slate-500 hover:bg-red-50 hover:text-red-700"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>

          {fieldErrors.form && (
            <p role="alert" className="text-sm font-semibold text-red-700">
              {fieldErrors.form}
            </p>
          )}

          <div className="flex justify-end">
            <button
              type="submit"
              className="btn-shimmer inline-flex min-h-[44px] items-center justify-center rounded-lg bg-gradient-to-r from-indigo-600 to-blue-600 px-6 py-2.5 text-sm font-semibold text-white shadow-sm shadow-indigo-500/25 transition hover:from-indigo-700 hover:to-blue-700 hover:shadow-md"
            >
              Publish offer
            </button>
          </div>
        </form>
      </section>

      {/* Incoming Bookings on Mentor's Offers */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold text-slate-900">
            Bookings on your offers ({mentorBookings.length})
          </h2>
          <span className="text-xs text-slate-500">Sorted by start time</span>
        </div>

        {mentorBookings.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-12 text-center">
            <p className="text-sm font-semibold text-slate-800">
              No bookings on your offers yet.
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {mentorBookings.map((booking, index) => {
              const offer = getOfferById(state, booking.offerId);
              const learner = getMemberById(state, booking.learnerId);
              const isPastStart = now.getTime() > new Date(booking.startAt).getTime();
              const canComplete = booking.status === 'Booked' && isPastStart;
              const stripeColor =
                booking.status === 'Booked'
                  ? 'border-l-blue-600'
                  : booking.status === 'Completed'
                    ? 'border-l-emerald-600'
                    : 'border-l-slate-400';

              let disabledReason = '';
              if (booking.status === 'Completed') {
                disabledReason = 'Already completed';
              } else if (booking.status === 'Cancelled') {
                disabledReason = 'Cancelled session cannot be completed';
              } else if (!isPastStart) {
                disabledReason = 'Available after start time';
              }

              return (
                <article
                  key={booking.id}
                  style={{ animationDelay: `${Math.min(index, 8) * 50}ms` }}
                  className={`animate-fade-up card-lift flex flex-col gap-4 rounded-2xl border border-l-4 border-slate-200/90 ${stripeColor} bg-white/95 p-5 shadow-soft backdrop-blur-sm sm:flex-row sm:items-center sm:justify-between`}
                >
                  <div className="min-w-0 space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <StatusBadge status={booking.status} />
                      <span className="font-mono text-xs font-semibold text-slate-600">
                        {booking.id}
                      </span>
                    </div>
                    <h3 className="text-base font-bold text-slate-900">
                      {offer?.title ?? booking.offerId}
                    </h3>
                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-slate-600">
                      <span>
                        Learner:{' '}
                        <strong className="font-semibold text-slate-900">
                          {learner?.name ?? 'Unknown'}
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
                      <span className="inline-flex items-center gap-1 font-semibold text-emerald-700 tabular-nums">
                        <Coins className="h-4 w-4" aria-hidden="true" />
                        +{booking.cost} on completion
                      </span>
                    </div>
                  </div>

                  <div className="flex shrink-0 flex-col items-stretch gap-1 sm:items-end">
                    <button
                      type="button"
                      disabled={!canComplete}
                      onClick={() => onCompleteBooking(booking.id)}
                      title={disabledReason || 'Mark this session as completed'}
                      className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-lg bg-emerald-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-emerald-700 disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-600"
                    >
                      <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                      {booking.status === 'Completed' ? 'Completed' : 'Mark Completed'}
                    </button>
                    {!canComplete && disabledReason && (
                      <span className="text-xs font-medium text-slate-500">
                        {disabledReason}
                      </span>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
