import { ArrowDownRight, ArrowUpRight, Coins, Download, ShieldCheck } from 'lucide-react';
import { TiltCard } from '../components/TiltCard';
import { STARTING_CREDITS } from '../constants';
import { downloadCsv, formatDateTime, formatSignedCredits } from '../format';
import {
  getCreditIntegrity,
  getMemberLedger,
  getOfferById,
} from '../selectors';
import type { AppState, LedgerEntryType, Member } from '../types';

interface WalletPageProps {
  state: AppState;
  activeMember: Member;
  balance: number;
}

const TYPE_META: Record<LedgerEntryType, { label: string; className: string }> = {
  booking: {
    label: 'Booking',
    className: 'bg-blue-50 text-blue-800 border-blue-200',
  },
  refund: {
    label: 'Refund',
    className: 'bg-amber-50 text-amber-900 border-amber-200',
  },
  earning: {
    label: 'Earning',
    className: 'bg-emerald-50 text-emerald-800 border-emerald-200',
  },
};

export function WalletPage({ state, activeMember, balance }: WalletPageProps) {
  const ledger = getMemberLedger(state, activeMember.id);
  const integrity = getCreditIntegrity(state);

  const totalEarned = ledger
    .filter((entry) => entry.type === 'earning')
    .reduce((sum, entry) => sum + entry.amount, 0);
  const totalSpent = ledger
    .filter((entry) => entry.type === 'booking')
    .reduce((sum, entry) => sum + Math.abs(entry.amount), 0);
  const totalRefunded = ledger
    .filter((entry) => entry.type === 'refund')
    .reduce((sum, entry) => sum + entry.amount, 0);

  function getSkillTitle(bookingId: string): string {
    const booking = state.bookings.find((b) => b.id === bookingId);
    if (!booking) return '—';
    return getOfferById(state, booking.offerId)?.title ?? booking.offerId;
  }

  function handleExportCsv() {
    const rows: Array<Array<string | number>> = [
      ['Date', 'Type', 'Booking ID', 'Skill', 'Signed Amount'],
      ...ledger.map((entry) => [
        new Date(entry.createdAt).toISOString(),
        entry.type,
        entry.bookingId,
        getSkillTitle(entry.bookingId),
        formatSignedCredits(entry.amount),
      ]),
    ];
    downloadCsv(`skillswap-ledger-${activeMember.id}.csv`, rows);
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-slate-900">
            Credit Wallet
          </h1>
          <p className="mt-0.5 text-sm text-slate-600">
            Balance is always calculated live as {STARTING_CREDITS} starting credits plus the sum of ledger entries.
          </p>
        </div>
        {ledger.length > 0 && (
          <button
            type="button"
            onClick={handleExportCsv}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 shadow-sm transition hover:bg-slate-50"
          >
            <Download className="h-4 w-4" aria-hidden="true" />
            Export CSV
          </button>
        )}
      </div>

      {/* Balance + Summary Cards */}
      <section className="perspective-stage grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <TiltCard
          maxTilt={9}
          glareOpacity={0.32}
          className="holo-card relative overflow-hidden rounded-3xl p-5 text-white shadow-2xl shadow-rose-900/25 ring-1 ring-white/15"
        >
          <div
            className="pointer-events-none absolute -right-10 -top-10 h-32 w-32 rounded-full bg-amber-300/30 blur-2xl"
            aria-hidden="true"
          />
          <div
            className="pointer-events-none absolute -bottom-10 left-0 h-28 w-28 rounded-full bg-rose-500/30 blur-2xl"
            aria-hidden="true"
          />
          <div className="relative flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-widest text-rose-100">
              Time Credit Card
            </span>
            <Coins className="h-6 w-6 animate-coin-3d text-amber-200" aria-hidden="true" />
          </div>
          <p className="relative mt-3 text-3xl font-extrabold tabular-nums">
            {balance} <span className="text-base font-semibold text-rose-100">credits</span>
          </p>
          <p className="relative mt-1 text-xs font-medium text-rose-100/90">
            {activeMember.name}'s verified wallet
          </p>
        </TiltCard>

        <div className="card-lift rounded-2xl border border-slate-200/90 bg-white/95 p-5 shadow-soft backdrop-blur-sm">
          <div className="flex items-center justify-between text-slate-600">
            <span className="text-xs font-semibold uppercase tracking-wider">Starting</span>
          </div>
          <p className="mt-2 text-2xl font-bold text-slate-900 tabular-nums">
            +{STARTING_CREDITS}
          </p>
          <p className="mt-1 text-xs text-slate-500">Initial member grant</p>
        </div>

        <div className="card-lift rounded-2xl border border-slate-200/90 bg-white/95 p-5 shadow-soft backdrop-blur-sm">
          <div className="flex items-center justify-between text-slate-600">
            <span className="text-xs font-semibold uppercase tracking-wider">Earned & refunded</span>
            <ArrowUpRight className="h-4 w-4 text-emerald-600" aria-hidden="true" />
          </div>
          <p className="mt-2 text-2xl font-bold text-emerald-700 tabular-nums">
            +{totalEarned + totalRefunded}
          </p>
          <p className="mt-1 text-xs text-slate-500 tabular-nums">
            {totalEarned} earned · {totalRefunded} refunded
          </p>
        </div>

        <div className="card-lift rounded-2xl border border-slate-200/90 bg-white/95 p-5 shadow-soft backdrop-blur-sm">
          <div className="flex items-center justify-between text-slate-600">
            <span className="text-xs font-semibold uppercase tracking-wider">Spent</span>
            <ArrowDownRight className="h-4 w-4 text-slate-600" aria-hidden="true" />
          </div>
          <p className="mt-2 text-2xl font-bold text-slate-900 tabular-nums">
            -{totalSpent}
          </p>
          <p className="mt-1 text-xs text-slate-500">Across booked sessions</p>
        </div>
      </section>

      {/* Credit Integrity Check */}
      <section className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-emerald-200 bg-emerald-50/70 px-4 py-3 text-sm text-emerald-950">
        <div className="flex items-center gap-2 font-semibold">
          <ShieldCheck className="h-4 w-4 shrink-0 text-emerald-700" aria-hidden="true" />
          <span>
            Credit conservation {integrity.isBalanced ? 'verified' : 'mismatch'}
          </span>
        </div>
        <p className="text-xs text-emerald-900 tabular-nums">
          Member balances ({integrity.balancesSum}) + Held in Booked ({integrity.heldCredits}) +
          Platform pool ({integrity.poolSum}) = <strong>{integrity.totalAccounted}</strong> /{' '}
          {integrity.expectedTotal}
        </p>
      </section>

      {/* Ledger Table */}
      <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-soft">
        <div className="border-b border-slate-200 px-5 py-4">
          <h2 className="text-base font-bold text-slate-900">Transaction ledger</h2>
        </div>

        {ledger.length === 0 ? (
          <div className="px-6 py-12 text-center">
            <p className="text-sm font-semibold text-slate-800">
              No transactions yet. You started with {STARTING_CREDITS} credits.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[560px] text-left text-sm">
              <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold uppercase tracking-wider text-slate-600">
                <tr>
                  <th className="px-5 py-3">Date</th>
                  <th className="px-5 py-3">Type</th>
                  <th className="px-5 py-3">Skill</th>
                  <th className="px-5 py-3">Booking ID</th>
                  <th className="px-5 py-3 text-right">Amount</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {ledger.map((entry) => {
                  const meta = TYPE_META[entry.type];
                  const isPositive = entry.amount > 0;
                  const isZero = entry.amount === 0;
                  return (
                    <tr key={entry.id} className="hover:bg-slate-50/70">
                      <td className="whitespace-nowrap px-5 py-3.5 text-slate-700">
                        {formatDateTime(entry.createdAt)}
                      </td>
                      <td className="px-5 py-3.5">
                        <span
                          className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold ${meta.className}`}
                        >
                          {meta.label}
                        </span>
                      </td>
                      <td className="px-5 py-3.5 font-medium text-slate-900">
                        {getSkillTitle(entry.bookingId)}
                      </td>
                      <td className="whitespace-nowrap px-5 py-3.5 font-mono text-xs text-slate-600">
                        {entry.bookingId}
                      </td>
                      <td
                        className={`whitespace-nowrap px-5 py-3.5 text-right font-bold tabular-nums ${
                          isPositive
                            ? 'text-emerald-700'
                            : isZero
                              ? 'text-slate-600'
                              : 'text-slate-900'
                        }`}
                      >
                        {formatSignedCredits(entry.amount)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
