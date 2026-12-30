import { LogOut, X } from 'lucide-react';
import { Button } from '../ui';

export function LogoutConfirmModal({
  open,
  onCancel,
  onConfirm,
  loading = false,
  portalLabel = 'your SHAPE account',
}) {
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-navy/70 p-4 backdrop-blur-sm">
      <div className="w-full max-w-sm rounded-2xl border border-gold/30 bg-cream-light p-6 text-navy shadow-elevated">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-navy text-gold-light">
              <LogOut className="h-5 w-5" />
            </div>
            <div>
              <h3 className="font-serif text-xl font-semibold text-navy">Confirm Logout</h3>
              <p className="text-xs text-navy/65">Are you sure you want to sign out?</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onCancel}
            disabled={loading}
            aria-label="Close confirmation dialog"
            className="rounded-lg p-1 text-navy/55 hover:bg-cream-card hover:text-navy"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <p className="mt-4 text-xs leading-relaxed text-navy/75">
          You will be logged out of {portalLabel}. You can sign back in anytime using your email
          and verification code.
        </p>

        <div className="mt-6 flex justify-end gap-2.5">
          <Button variant="outline" size="sm" onClick={onCancel} disabled={loading}>
            Cancel
          </Button>
          <Button variant="primary" size="sm" onClick={onConfirm} disabled={loading}>
            {loading ? 'Logging out...' : 'Yes, Logout'}
          </Button>
        </div>
      </div>
    </div>
  );
}
