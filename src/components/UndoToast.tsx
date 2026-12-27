import { RotateCcw, X } from 'lucide-react';

export interface FloatingToastProps {
  message: string | null;
  actionLabel?: string;
  onAction?: () => void;
  onDismiss: () => void;
}

export function FloatingToast({
  message,
  actionLabel,
  onAction,
  onDismiss,
}: FloatingToastProps) {
  if (!message) {
    return null;
  }

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed z-50 left-4 right-4 sm:left-1/2 sm:right-auto sm:-translate-x-1/2 bottom-[calc(9.5rem+env(safe-area-inset-bottom))] lg:bottom-8 sm:min-w-[300px] sm:max-w-[420px] pointer-events-none"
    >
      <div className="pointer-events-auto flex items-center justify-between gap-3 rounded-full bg-[#1C1C1E]/92 text-white backdrop-blur-xl px-4 py-2.5 shadow-[0_14px_34px_rgba(0,0,0,0.22)] border border-white/10 animate-ios-sheet">
        <span className="text-[14px] font-medium pl-1 truncate">{message}</span>
        <div className="flex items-center gap-1.5 shrink-0">
          {actionLabel && onAction && (
            <button
              type="button"
              onClick={onAction}
              className="inline-flex items-center gap-1 rounded-full bg-[#0A84FF]/22 text-[#64D2FF] hover:bg-[#0A84FF]/32 px-3 py-1 text-[13px] font-semibold transition-colors active:scale-95"
            >
              <RotateCcw className="h-3.5 w-3.5" strokeWidth={2.2} />
              <span>{actionLabel}</span>
            </button>
          )}
          <button
            type="button"
            aria-label="Dismiss notification"
            onClick={onDismiss}
            className="h-7 w-7 rounded-full flex items-center justify-center text-white/65 hover:text-white hover:bg-white/10"
          >
            <X className="h-3.5 w-3.5" strokeWidth={2.2} />
          </button>
        </div>
      </div>
    </div>
  );
}
