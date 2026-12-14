import { AlertTriangle, RotateCcw } from 'lucide-react';
import { ROLL_NO } from '../constants';

interface CorruptStorageBannerProps {
  reason: string;
  onRestore: () => void;
}

export function CorruptStorageBanner({ reason, onRestore }: CorruptStorageBannerProps) {
  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-50 px-4 py-12">
      <div className="w-full max-w-md rounded-2xl border border-amber-200 bg-white p-6 shadow-card">
        <div className="flex items-start gap-3">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-amber-100 text-amber-700">
            <AlertTriangle className="h-5 w-5" aria-hidden="true" />
          </span>
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-indigo-700">
              SkillSwap · Roll No: {ROLL_NO}
            </p>
            <h1 className="mt-1 text-lg font-bold text-slate-900">
              Saved data needs a reset
            </h1>
            <p className="mt-2 text-sm text-slate-600">
              We found corrupted or outdated SkillSwap data in your browser storage ({reason}).
              Restore the demo data to continue cleanly.
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={onRestore}
          className="mt-6 inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-indigo-700"
        >
          <RotateCcw className="h-4 w-4" aria-hidden="true" />
          Restore demo data
        </button>
      </div>
    </div>
  );
}
