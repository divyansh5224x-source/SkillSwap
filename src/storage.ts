import { STATE_VERSION, STORAGE_KEY, UI_STORAGE_KEY } from './constants';
import { createSeedState } from './seed';
import type { AppState, TabId } from './types';

export type LoadResult =
  | { status: 'ok'; state: AppState }
  | { status: 'empty' }
  | { status: 'corrupt'; reason: string };

const VALID_TABS: TabId[] = ['marketplace', 'wallet', 'sessions', 'mentor', 'notifications'];

function isValidStateShape(value: unknown): value is AppState {
  if (!value || typeof value !== 'object') return false;
  const candidate = value as Record<string, unknown>;
  return (
    candidate.version === STATE_VERSION &&
    typeof candidate.activeMemberId === 'string' &&
    Array.isArray(candidate.members) &&
    Array.isArray(candidate.offers) &&
    Array.isArray(candidate.slots) &&
    Array.isArray(candidate.bookings) &&
    Array.isArray(candidate.ledger) &&
    Array.isArray(candidate.pool) &&
    candidate.members.length > 0
  );
}

export function loadState(): LoadResult {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw === null) {
      return { status: 'empty' };
    }
    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') {
      return { status: 'corrupt', reason: 'Stored data is not a valid object.' };
    }
    const version = (parsed as Record<string, unknown>).version;
    if (version !== STATE_VERSION) {
      return {
        status: 'corrupt',
        reason: `Stored data version (${String(version)}) does not match expected version (${STATE_VERSION}).`,
      };
    }
    if (!isValidStateShape(parsed)) {
      return { status: 'corrupt', reason: 'Stored data is missing required fields.' };
    }
    return { status: 'ok', state: parsed };
  } catch {
    return { status: 'corrupt', reason: 'Stored data could not be parsed as JSON.' };
  }
}

export function saveState(state: AppState): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Quota or private-browsing restriction; caller keeps in-memory state.
  }
}

export function resetToSeedState(now: Date = new Date()): AppState {
  const fresh = createSeedState(now);
  saveState(fresh);
  return fresh;
}

export function loadActiveTab(): TabId {
  try {
    const raw = window.localStorage.getItem(UI_STORAGE_KEY);
    if (raw && VALID_TABS.includes(raw as TabId)) {
      return raw as TabId;
    }
  } catch {
    // ignore storage errors
  }
  return 'marketplace';
}

export function saveActiveTab(tab: TabId): void {
  try {
    window.localStorage.setItem(UI_STORAGE_KEY, tab);
  } catch {
    // ignore storage errors
  }
}
