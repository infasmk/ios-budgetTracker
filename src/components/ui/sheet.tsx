import * as React from 'react';
import * as DialogPrimitive from '@radix-ui/react-dialog';
import { X } from 'lucide-react';
import { cn } from '../../lib/utils';

export interface IOSSheetProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title?: string;
  description?: string;
  children: React.ReactNode;
  maxWidthClassName?: string;
  hideHeader?: boolean;
}

export function IOSSheet({
  open,
  onOpenChange,
  title,
  description,
  children,
  maxWidthClassName = 'sm:max-w-[460px]',
  hideHeader = false,
}: IOSSheetProps) {
  return (
    <DialogPrimitive.Root open={open} onOpenChange={onOpenChange}>
      <DialogPrimitive.Portal>
        <DialogPrimitive.Overlay className="fixed inset-0 z-50 bg-[#1C1C1E]/32 backdrop-blur-[6px] animate-ios-backdrop" />
        <DialogPrimitive.Content
          aria-describedby={description ? undefined : undefined}
          className={cn(
            'fixed z-50 left-0 right-0 bottom-0 sm:left-1/2 sm:top-1/2 sm:bottom-auto sm:right-auto sm:-translate-x-1/2 sm:-translate-y-1/2',
            'w-full bg-[#F2F2F7] sm:bg-[#F2F2F7] text-[#1C1C1E]',
            'rounded-t-[28px] sm:rounded-[28px]',
            'shadow-[0_-12px_40px_rgba(28,28,30,0.16)] sm:shadow-[0_24px_60px_rgba(28,28,30,0.2)]',
            'border-t border-white/80 sm:border sm:border-white/80',
            'max-h-[92dvh] flex flex-col overflow-hidden focus:outline-none animate-ios-sheet',
            maxWidthClassName
          )}
        >
          {/* Native iOS Grabber Pill */}
          <div className="flex justify-center pt-2.5 pb-1 sm:hidden">
            <span className="h-[4.5px] w-10 rounded-full bg-[#C7C7CC]" />
          </div>

          {!hideHeader ? (
            <div className="flex items-center justify-between px-5 pt-2 pb-3 sm:pt-4 border-b border-[#E5E5EA]/70 bg-[#F2F2F7]/90">
              <div className="min-w-0 pr-2">
                {title ? (
                  <DialogPrimitive.Title className="text-[18px] font-semibold tracking-[-0.015em] text-[#1C1C1E] truncate">
                    {title}
                  </DialogPrimitive.Title>
                ) : (
                  <DialogPrimitive.Title className="sr-only">
                    Sheet
                  </DialogPrimitive.Title>
                )}
                {description ? (
                  <DialogPrimitive.Description className="text-[13px] text-[#8E8E93] mt-0.5">
                    {description}
                  </DialogPrimitive.Description>
                ) : (
                  <DialogPrimitive.Description className="sr-only">
                    Modal sheet
                  </DialogPrimitive.Description>
                )}
              </div>
              <DialogPrimitive.Close
                aria-label="Close"
                className="h-8 w-8 rounded-full bg-[#E5E5EA]/90 text-[#636366] hover:bg-[#DCDCE2] flex items-center justify-center transition-colors shrink-0 active:scale-95"
              >
                <X className="h-4 w-4" strokeWidth={2.2} />
              </DialogPrimitive.Close>
            </div>
          ) : (
            <>
              <DialogPrimitive.Title className="sr-only">
                {title ?? 'Sheet'}
              </DialogPrimitive.Title>
              <DialogPrimitive.Description className="sr-only">
                {description ?? 'Dialog'}
              </DialogPrimitive.Description>
            </>
          )}

          <div className="overflow-y-auto overscroll-contain px-5 pt-4 pb-[max(1.5rem,env(safe-area-inset-bottom))]">
            {children}
          </div>
        </DialogPrimitive.Content>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  );
}
