import * as React from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '../../lib/utils';

const buttonVariants = cva(
  'inline-flex items-center justify-center gap-2 whitespace-nowrap font-semibold transition-all duration-200 select-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#007AFF]/45 focus-visible:ring-offset-2 focus-visible:ring-offset-[#F2F2F7] disabled:pointer-events-none disabled:opacity-45 active:scale-[0.97]',
  {
    variants: {
      variant: {
        primary:
          'bg-[#007AFF] text-white shadow-[0_6px_18px_rgba(0,122,255,0.26),inset_0_1px_0_rgba(255,255,255,0.28)] hover:bg-[#0071EB]',
        income:
          'bg-[#34C759] text-white shadow-[0_6px_18px_rgba(52,199,89,0.28),inset_0_1px_0_rgba(255,255,255,0.28)] hover:bg-[#2EB850]',
        expense:
          'bg-[#FF3B30] text-white shadow-[0_6px_18px_rgba(255,59,48,0.26),inset_0_1px_0_rgba(255,255,255,0.28)] hover:bg-[#EE342A]',
        secondary:
          'bg-[#E5E5EA]/85 text-[#1C1C1E] hover:bg-[#DCDCE2]',
        softBlue:
          'bg-[#007AFF]/10 text-[#007AFF] hover:bg-[#007AFF]/15',
        softRed:
          'bg-[#FF3B30]/10 text-[#FF3B30] hover:bg-[#FF3B30]/15',
        ghost:
          'bg-transparent text-[#007AFF] hover:bg-[#007AFF]/8',
        outline:
          'bg-white text-[#1C1C1E] border border-[#E5E5EA] shadow-[0_1px_3px_rgba(0,0,0,0.03)] hover:bg-[#F9F9FB]',
      },
      size: {
        sm: 'h-9 px-3.5 text-[14px] rounded-full',
        md: 'h-11 px-4.5 text-[15px] rounded-[14px]',
        lg: 'h-[52px] px-5 text-[16px] rounded-[16px]',
        pill: 'h-10 px-4 text-[14px] rounded-full',
        icon: 'h-10 w-10 rounded-full',
      },
    },
    defaultVariants: {
      variant: 'primary',
      size: 'md',
    },
  }
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, type = 'button', ...props }, ref) => (
    <button
      ref={ref}
      type={type}
      className={cn(buttonVariants({ variant, size, className }))}
      {...props}
    />
  )
);

Button.displayName = 'Button';
