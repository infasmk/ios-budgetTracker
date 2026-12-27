import * as React from 'react';
import { cn } from '../../lib/utils';

export function IOSCard({
  className,
  interactive = false,
  ...props
}: React.HTMLAttributes<HTMLDivElement> & { interactive?: boolean }) {
  return (
    <div
      className={cn(
        'ios-card',
        interactive && 'ios-card-interactive',
        className
      )}
      {...props}
    />
  );
}

export function IOSInsetGroup({
  className,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) {
  return <div className={cn('ios-inset-group', className)} {...props} />;
}

export function SectionLabel({
  children,
  right,
  className,
}: {
  children: React.ReactNode;
  right?: React.ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        'flex items-center justify-between px-1 mb-2.5',
        className
      )}
    >
      <h2 className="text-[13px] font-semibold uppercase tracking-[0.04em] text-[#8E8E93]">
        {children}
      </h2>
      {right}
    </div>
  );
}
