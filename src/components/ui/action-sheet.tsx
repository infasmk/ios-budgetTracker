import * as React from 'react';
import * as DialogPrimitive from '@radix-ui/react-dialog';
import { cn } from '../../lib/utils';

export interface ActionSheetAction {
  label: string;
  onClick: () => void;
  destructive?: boolean;
  icon?: React.ReactNode;
}

export interface IOSActionSheetProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title?: string;
  message?: string;
  headerContent?: React.ReactNode;
  actions: ActionSheetAction[];
  cancelLabel?: string;
}

export function IOSActionSheet({
  open,
  onOpenChange,
  title,
  message,
  headerContent,
  actions,
  cancelLabel = 'Cancel',
}: IOSActionSheetProps) {
  return (
    <DialogPrimitive.Root open={open} onOpenChange={onOpenChange}>
      <DialogPrimitive.Portal>
        <DialogPrimitive.Overlay className="fixed inset-0 z-50 bg-[#1C1C1E]/34 backdrop-blur-[5px] animate-ios-backdrop" />
        <DialogPrimitive.Content className="fixed z-50 left-3 right-3 bottom-[max(0.75rem,env(safe-area-inset-bottom))] sm:left-1/2 sm:bottom-auto sm:top-1/2 sm:-translate-x-1/2 sm:-translate-y-1/2 sm:w-full sm:max-w-[380px] focus:outline-none animate-ios-sheet">
          <div className="space-y-2.5">
            <div className="rounded-[22px] bg-white/95 backdrop-blur-2xl shadow-[0_18px_48px_rgba(28,28,30,0.2)] border border-white overflow-hidden">
              {(title || message || headerContent) && (
                <div className="px-4 py-3.5 text-center border-b border-[#E5E5EA]/80">
                  {title ? (
                    <DialogPrimitive.Title className="text-[14px] font-semibold text-[#1C1C1E]">
                      {title}
                    </DialogPrimitive.Title>
                  ) : (
                    <DialogPrimitive.Title className="sr-only">
                      Actions
                    </DialogPrimitive.Title>
                  )}
                  {message ? (
                    <DialogPrimitive.Description className="text-[13px] text-[#8E8E93] mt-1 leading-snug">
                      {message}
                    </DialogPrimitive.Description>
                  ) : (
                    <DialogPrimitive.Description className="sr-only">
                      Choose an action
                    </DialogPrimitive.Description>
                  )}
                  {headerContent && <div className="mt-2.5">{headerContent}</div>}
                </div>
              )}
              {!title && !message && !headerContent && (
                <>
                  <DialogPrimitive.Title className="sr-only">
                    Actions
                  </DialogPrimitive.Title>
                  <DialogPrimitive.Description className="sr-only">
                    Choose an action
                  </DialogPrimitive.Description>
                </>
              )}

              <div className="divide-y divide-[#E5E5EA]/80">
                {actions.map((action) => (
                  <button
                    key={action.label}
                    type="button"
                    onClick={() => {
                      action.onClick();
                    }}
                    className={cn(
                      'w-full px-4 py-3.5 text-[17px] font-medium flex items-center justify-center gap-2 transition-colors active:bg-[#F2F2F7]',
                      action.destructive
                        ? 'text-[#FF3B30] hover:bg-[#FF3B30]/6'
                        : 'text-[#007AFF] hover:bg-[#007AFF]/6'
                    )}
                  >
                    {action.icon}
                    <span>{action.label}</span>
                  </button>
                ))}
              </div>
            </div>

            <DialogPrimitive.Close asChild>
              <button
                type="button"
                className="w-full py-3.5 rounded-[18px] bg-white shadow-[0_8px_24px_rgba(28,28,30,0.12)] text-[17px] font-semibold text-[#007AFF] hover:bg-[#F9F9FB] active:scale-[0.985] transition-all"
              >
                {cancelLabel}
              </button>
            </DialogPrimitive.Close>
          </div>
        </DialogPrimitive.Content>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  );
}
