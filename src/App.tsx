import { Suspense, lazy, useCallback, useEffect, useState } from 'react';
import { ConfirmDialog } from './components/ConfirmDialog';
import { CorruptStorageBanner } from './components/CorruptStorageBanner';
import { Header } from './components/Header';
import { MobileBottomNav } from './components/MobileBottomNav';
import { OfferDetailModal } from './components/OfferDetailModal';
import { ToastContainer, type ToastItem } from './components/ToastContainer';
import { ROLL_NO, STORAGE_KEY } from './constants';
import { MarketplacePage } from './pages/MarketplacePage';

const WalletPage = lazy(() =>
  import('./pages/WalletPage').then((m) => ({ default: m.WalletPage })),
);
const MySessionsPage = lazy(() =>
  import('./pages/MySessionsPage').then((m) => ({ default: m.MySessionsPage })),
);
const MentorDeskPage = lazy(() =>
  import('./pages/MentorDeskPage').then((m) => ({ default: m.MentorDeskPage })),
);
const NotificationsPage = lazy(() =>
  import('./pages/NotificationsPage').then((m) => ({ default: m.NotificationsPage })),
);
import {
  bookSlot,
  cancelBooking,
  completeBooking,
  createOffer,
  rateBooking,
  setActiveMember,
} from './rules';
import { getActiveMember, getMemberBalance, getOfferById } from './selectors';
import {
  loadActiveTab,
  loadState,
  resetToSeedState,
  saveActiveTab,
  saveState,
} from './storage';
import type { AppState, Booking, CreateOfferInput, Offer, TabId } from './types';

function initializeApp():
  | { kind: 'ready'; state: AppState }
  | { kind: 'corrupt'; reason: string } {
  const loaded = loadState();
  if (loaded.status === 'ok') {
    return { kind: 'ready', state: loaded.state };
  }
  if (loaded.status === 'corrupt') {
    return { kind: 'corrupt', reason: loaded.reason };
  }
  const fresh = resetToSeedState(new Date());
  return { kind: 'ready', state: fresh };
}

export default function App() {
  const [init] = useState(initializeApp);
  const [state, setState] = useState<AppState | null>(
    init.kind === 'ready' ? init.state : null,
  );
  const [corruptReason, setCorruptReason] = useState<string | null>(
    init.kind === 'corrupt' ? init.reason : null,
  );
  const [activeTab, setActiveTab] = useState<TabId>(loadActiveTab);
  const [selectedOfferId, setSelectedOfferId] = useState<string | null>(null);
  const [showResetConfirm, setShowResetConfirm] = useState(false);
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const [now, setNow] = useState<Date>(() => new Date());
  const [isDark, setIsDark] = useState<boolean>(() => {
    try {
      const saved = window.localStorage.getItem('skillswap:theme');
      if (saved === 'dark') return true;
      if (saved === 'light') return false;
      return window.matchMedia?.('(prefers-color-scheme: dark)').matches ?? false;
    } catch {
      return false;
    }
  });

  // Sync Tailwind dark mode class on <html>
  useEffect(() => {
    document.documentElement.classList.toggle('dark', isDark);
    try {
      window.localStorage.setItem('skillswap:theme', isDark ? 'dark' : 'light');
    } catch {
      // ignore storage errors
    }
  }, [isDark]);

  const pushToast = useCallback(
    (type: ToastItem['type'], message: string) => {
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      setToasts((prev) => [...prev.slice(-3), { id, type, message }]);
      window.setTimeout(() => {
        setToasts((prev) => prev.filter((item) => item.id !== id));
      }, 4500);
    },
    [],
  );

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((item) => item.id !== id));
  }, []);

  // Refresh time-based buttons at least every 30 seconds
  useEffect(() => {
    const intervalId = window.setInterval(() => {
      setNow(new Date());
    }, 30_000);
    return () => window.clearInterval(intervalId);
  }, []);

  // Multi-tab sync via storage event
  useEffect(() => {
    function handleStorage(event: StorageEvent) {
      if (event.key !== STORAGE_KEY) return;
      const loaded = loadState();
      if (loaded.status === 'ok') {
        setState(loaded.state);
        setCorruptReason(null);
      } else if (loaded.status === 'corrupt') {
        setCorruptReason(loaded.reason);
      }
    }
    window.addEventListener('storage', handleStorage);
    return () => window.removeEventListener('storage', handleStorage);
  }, []);

  // Always reload freshest storage state before mutating to prevent multi-tab overwrite
  function getFreshState(fallback: AppState): AppState {
    const loaded = loadState();
    return loaded.status === 'ok' ? loaded.state : fallback;
  }

  function commitState(next: AppState) {
    saveState(next);
    setState(next);
  }

  const handleTabChange = useCallback((tab: TabId) => {
    setActiveTab(tab);
    saveActiveTab(tab);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const handleSelectOffer = useCallback((offer: Offer) => {
    setSelectedOfferId(offer.id);
  }, []);

  const handleGoToSessions = useCallback(() => handleTabChange('sessions'), [handleTabChange]);
  const handleGoToMentor = useCallback(() => handleTabChange('mentor'), [handleTabChange]);
  const handleGoToMarketplace = useCallback(() => handleTabChange('marketplace'), [handleTabChange]);

  function handleMemberChange(memberId: string) {
    if (!state) return;
    const next = setActiveMember(getFreshState(state), memberId);
    commitState(next);
    const member = next.members.find((m) => m.id === memberId);
    if (member) {
      pushToast('info', `Switched to ${member.name}.`);
    }
  }

  function handleConfirmReset() {
    const fresh = resetToSeedState(new Date());
    setState(fresh);
    setCorruptReason(null);
    setSelectedOfferId(null);
    setShowResetConfirm(false);
    setNow(new Date());
    pushToast('success', 'Demo data restored.');
  }

  function handleBookSlot(
    slotId: string,
  ): { ok: true; booking: Booking } | { ok: false; error: string } {
    if (!state) return { ok: false, error: 'State is not ready.' };
    const currentNow = new Date();
    setNow(currentNow);
    const latest = getFreshState(state);
    const result = bookSlot(
      latest,
      { slotId, learnerId: latest.activeMemberId },
      currentNow,
    );
    if (!result.ok) {
      // Sync state in case another tab booked the slot
      setState(latest);
      pushToast('error', result.error);
      return { ok: false, error: result.error };
    }
    commitState(result.state);
    pushToast('success', `Booked! Confirmation ID: ${result.value.id}`);
    return { ok: true, booking: result.value };
  }

  function handleCancelBooking(bookingId: string) {
    if (!state) return;
    const currentNow = new Date();
    setNow(currentNow);
    const latest = getFreshState(state);
    const result = cancelBooking(
      latest,
      { bookingId, learnerId: latest.activeMemberId },
      currentNow,
    );
    if (!result.ok) {
      setState(latest);
      pushToast('error', result.error);
      return;
    }
    commitState(result.state);
    pushToast(
      'success',
      `Session cancelled. ${result.value.refundAmount} ${result.value.refundAmount === 1 ? 'credit' : 'credits'} refunded.`,
    );
  }

  function handleCompleteBooking(bookingId: string) {
    if (!state) return;
    const currentNow = new Date();
    setNow(currentNow);
    const latest = getFreshState(state);
    const result = completeBooking(
      latest,
      { bookingId, mentorId: latest.activeMemberId },
      currentNow,
    );
    if (!result.ok) {
      setState(latest);
      pushToast('error', result.error);
      return;
    }
    commitState(result.state);
    pushToast(
      'success',
      `Session completed! You earned ${result.value.cost} ${result.value.cost === 1 ? 'credit' : 'credits'}.`,
    );
  }

  function handleRateBooking(bookingId: string, rating: number) {
    if (!state) return;
    const latest = getFreshState(state);
    const result = rateBooking(latest, {
      bookingId,
      learnerId: latest.activeMemberId,
      rating,
    });
    if (!result.ok) {
      setState(latest);
      pushToast('error', result.error);
      return;
    }
    commitState(result.state);
    pushToast('success', `Thanks! You rated this session ${rating}/5.`);
  }

  function handleCreateOffer(
    input: CreateOfferInput,
  ): { ok: true } | { ok: false; error: string; fieldErrors?: Record<string, string> } {
    if (!state) return { ok: false, error: 'State is not ready.' };
    const currentNow = new Date();
    setNow(currentNow);
    const latest = getFreshState(state);
    const result = createOffer(latest, input, currentNow);
    if (!result.ok) {
      pushToast('error', result.error);
      return { ok: false, error: result.error, fieldErrors: result.fieldErrors };
    }
    commitState(result.state);
    pushToast('success', `Published "${result.value.title}" to the Marketplace.`);
    return { ok: true };
  }

  if (corruptReason || !state) {
    return (
      <CorruptStorageBanner
        reason={corruptReason ?? 'Storage could not be loaded.'}
        onRestore={handleConfirmReset}
      />
    );
  }

  const activeMember = getActiveMember(state);
  const balance = getMemberBalance(state, activeMember.id);
  const alertCount = state.bookings.filter(
    (b) =>
      (b.status === 'Booked' &&
        (b.learnerId === activeMember.id || b.mentorId === activeMember.id)) ||
      (b.status === 'Completed' && b.learnerId === activeMember.id && b.rating === null),
  ).length;
  const selectedOffer: Offer | null = selectedOfferId
    ? getOfferById(state, selectedOfferId) ?? null
    : null;

  return (
    <div className="relative min-h-screen bg-[#faf9f7] bg-dot-grid pb-24 transition-colors duration-300 dark:bg-[#09090b] md:pb-10">
      {/* Ambient floating background orbs (Coral + Amber + Emerald) */}
      <div className="pointer-events-none fixed inset-0 overflow-hidden" aria-hidden="true">
        <div className="animate-orb-drift absolute -left-24 -top-24 h-80 w-80 rounded-full bg-rose-400/20 blur-3xl dark:bg-rose-500/15" />
        <div className="animate-orb-drift-slow absolute -right-20 top-1/3 h-96 w-96 rounded-full bg-emerald-400/15 blur-3xl dark:bg-emerald-500/12" />
        <div className="animate-orb-drift absolute bottom-0 left-1/3 h-72 w-72 rounded-full bg-amber-300/20 blur-3xl dark:bg-amber-500/10" />
      </div>

      <Header
        activeTab={activeTab}
        onTabChange={handleTabChange}
        members={state.members}
        activeMember={activeMember}
        balance={balance}
        alertCount={alertCount}
        isDark={isDark}
        onToggleTheme={() => setIsDark((prev) => !prev)}
        onMemberChange={handleMemberChange}
        onRequestReset={() => setShowResetConfirm(true)}
      />

      <main key={activeTab} className="animate-fade-up relative mx-auto max-w-6xl px-4 py-6 sm:px-6">
        <Suspense
          fallback={
            <div className="flex min-h-[260px] items-center justify-center rounded-3xl border border-slate-200/80 bg-white/80 p-8 text-sm font-semibold text-slate-600">
              Loading view...
            </div>
          }
        >
          {activeTab === 'marketplace' && (
            <MarketplacePage
              state={state}
              activeMember={activeMember}
              balance={balance}
              now={now}
              onSelectOffer={handleSelectOffer}
              onConfirmBook={handleBookSlot}
              onGoToSessions={handleGoToSessions}
            />
          )}
          {activeTab === 'wallet' && (
            <WalletPage
              state={state}
              activeMember={activeMember}
              balance={balance}
            />
          )}
          {activeTab === 'sessions' && (
            <MySessionsPage
              state={state}
              activeMember={activeMember}
              now={now}
              onCancelBooking={handleCancelBooking}
              onRateBooking={handleRateBooking}
              onBrowseMarketplace={handleGoToMarketplace}
            />
          )}
          {activeTab === 'mentor' && (
            <MentorDeskPage
              state={state}
              activeMember={activeMember}
              now={now}
              onCreateOffer={handleCreateOffer}
              onCompleteBooking={handleCompleteBooking}
            />
          )}
          {activeTab === 'notifications' && (
            <NotificationsPage
              state={state}
              activeMember={activeMember}
              now={now}
              onGoToSessions={handleGoToSessions}
              onGoToMentor={handleGoToMentor}
              onGoToMarketplace={handleGoToMarketplace}
            />
          )}
        </Suspense>
      </main>

      <footer className="mx-auto max-w-6xl px-4 pt-2 pb-4 text-center text-xs text-slate-500 sm:px-6">
        SkillSwap · Peer Skill Exchange · Roll No: {ROLL_NO} · All demo data stays in your browser.
      </footer>

      <MobileBottomNav activeTab={activeTab} alertCount={alertCount} onTabChange={handleTabChange} />

      <OfferDetailModal
        offer={selectedOffer}
        state={state}
        activeMember={activeMember}
        balance={balance}
        now={now}
        onClose={() => setSelectedOfferId(null)}
        onConfirmBook={handleBookSlot}
        onGoToSessions={() => handleTabChange('sessions')}
      />

      <ConfirmDialog
        open={showResetConfirm}
        title="Reset demo data?"
        confirmLabel="Reset demo"
        cancelLabel="Cancel"
        variant="danger"
        description={
          <p>
            This will restore all demo members, offers, slots, bookings, and ledgers back to
            their starting state with fresh relative times. Any changes you made will be cleared.
          </p>
        }
        onConfirm={handleConfirmReset}
        onCancel={() => setShowResetConfirm(false)}
      />

      <ToastContainer toasts={toasts} onDismiss={dismissToast} />
    </div>
  );
}
