import { cn } from '../lib/utils';

export interface ActivityRingProps {
  /** 0 to 1+ ratio of expenses vs income or budget */
  primaryRatio: number;
  /** Secondary inner ring ratio (e.g. savings rate 0..1) */
  secondaryRatio: number;
  primaryColor?: string;
  secondaryColor?: string;
  centerLabel: string;
  centerValue: string;
  className?: string;
}

export function ActivityRings({
  primaryRatio,
  secondaryRatio,
  primaryColor = '#FF3B30',
  secondaryColor = '#34C759',
  centerLabel,
  centerValue,
  className,
}: ActivityRingProps) {
  const size = 128;
  const center = size / 2;

  const outerRadius = 50;
  const innerRadius = 35;
  const strokeWidth = 11;

  const outerCirc = 2 * Math.PI * outerRadius;
  const innerCirc = 2 * Math.PI * innerRadius;

  const clampedPrimary = Math.max(0, Math.min(1, primaryRatio));
  const clampedSecondary = Math.max(0, Math.min(1, secondaryRatio));

  const outerOffset = outerCirc * (1 - clampedPrimary);
  const innerOffset = innerCirc * (1 - clampedSecondary);

  return (
    <div
      className={cn(
        'relative inline-flex items-center justify-center shrink-0',
        className
      )}
      style={{ width: size, height: size }}
    >
      <svg
        width={size}
        height={size}
        viewBox={`0 0 ${size} ${size}`}
        className="-rotate-90"
        aria-hidden="true"
      >
        {/* Outer Ring Track */}
        <circle
          cx={center}
          cy={center}
          r={outerRadius}
          fill="none"
          stroke={`${primaryColor}20`}
          strokeWidth={strokeWidth}
        />
        {/* Outer Ring Fill */}
        <circle
          cx={center}
          cy={center}
          r={outerRadius}
          fill="none"
          stroke={primaryColor}
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeDasharray={outerCirc}
          strokeDashoffset={outerOffset}
          style={{
            transition: 'stroke-dashoffset 600ms cubic-bezier(0.32, 0.72, 0, 1)',
          }}
        />

        {/* Inner Ring Track */}
        <circle
          cx={center}
          cy={center}
          r={innerRadius}
          fill="none"
          stroke={`${secondaryColor}22`}
          strokeWidth={strokeWidth}
        />
        {/* Inner Ring Fill */}
        <circle
          cx={center}
          cy={center}
          r={innerRadius}
          fill="none"
          stroke={secondaryColor}
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeDasharray={innerCirc}
          strokeDashoffset={innerOffset}
          style={{
            transition: 'stroke-dashoffset 600ms cubic-bezier(0.32, 0.72, 0, 1)',
          }}
        />
      </svg>

      <div className="absolute inset-0 flex flex-col items-center justify-center text-center pointer-events-none px-4">
        <span className="text-[10px] font-semibold uppercase tracking-[0.04em] text-[#8E8E93] leading-none">
          {centerLabel}
        </span>
        <span className="text-[15px] font-bold tabular-nums text-[#1C1C1E] mt-0.5 leading-tight">
          {centerValue}
        </span>
      </div>
    </div>
  );
}
