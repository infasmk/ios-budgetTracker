import { useState } from 'react';
import { ChevronDown, ChevronLeft, ChevronRight } from 'lucide-react';
import {
  formatMonthLabel,
  getCurrentMonthKey,
  getMonthKeyFromDate,
  getShortMonthName,
  padTwo,
  parseMonthKey,
  shiftMonthKey,
} from '../lib/dates';
import { triggerHaptic } from '../lib/haptics';
import { cn } from '../lib/utils';
import type { Transaction } from '../types/budget';
import { Button } from './ui/button';
import { IOSSheet } from './ui/sheet';

export interface MonthSelectorProps {
  selectedMonth: string;
  onSelectMonth: (monthKey: string) => void;
  transactions: Transaction[];
  hapticsEnabled: boolean;
  compact?: boolean;
}

export function MonthSelector({
  selectedMonth,
  onSelectMonth,
  transactions,
  hapticsEnabled,
  compact = false,
}: MonthSelectorProps) {
  const [pickerOpen, setPickerOpen] = useState(false);
  const { year: selectedYear, month: selectedMonthNum } =
    parseMonthKey(selectedMonth);
  const [pickerYear, setPickerYear] = useState<number>(selectedYear);

  const currentMonthKey = getCurrentMonthKey();

  const monthsWithData = new Set<string>();
  for (const tx of transactions) {
    monthsWithData.add(getMonthKeyFromDate(tx.date));
  }

  const handleOpenPicker = () => {
    setPickerYear(selectedYear);
    setPickerOpen(true);
    triggerHaptic('selection', hapticsEnabled);
  };

  const handleStep = (delta: number) => {
    triggerHaptic('selection', hapticsEnabled);
    onSelectMonth(shiftMonthKey(selectedMonth, delta));
  };

  return (
    <>
      <div className="inline-flex items-center rounded-full bg-white/90 border border-[#E5E5EA]/90 p-1 ios-clay-pill">
        <button
          type="button"
          aria-label="Previous month"
          onClick={() => handleStep(-1)}
          className="h-8 w-8 rounded-full flex items-center justify-center text-[#1C1C1E] hover:bg-[#F2F2F7] active:scale-90 transition-all"
        >
          <ChevronLeft className="h-4 w-4" strokeWidth={2.2} />
        </button>

        <button
          type="button"
          onClick={handleOpenPicker}
          aria-label={`Select month, currently ${formatMonthLabel(selectedMonth)}`}
          className={cn(
            'inline-flex items-center gap-1.5 rounded-full font-semibold text-[#1C1C1E] hover:bg-[#F2F2F7]/80 transition-colors active:scale-[0.98]',
            compact ? 'px-2.5 py-1 text-[13px]' : 'px-3.5 py-1 text-[14px]'
          )}
        >
          <span className="tabular-nums">{formatMonthLabel(selectedMonth)}</span>
          <ChevronDown
            className="h-3.5 w-3.5 text-[#8E8E93]"
            strokeWidth={2.3}
          />
        </button>

        <button
          type="button"
          aria-label="Next month"
          onClick={() => handleStep(1)}
          className="h-8 w-8 rounded-full flex items-center justify-center text-[#1C1C1E] hover:bg-[#F2F2F7] active:scale-90 transition-all"
        >
          <ChevronRight className="h-4 w-4" strokeWidth={2.2} />
        </button>
      </div>

      <IOSSheet
        open={pickerOpen}
        onOpenChange={setPickerOpen}
        title="Select Month"
        description="Jump to any month or year"
      >
        <div className="space-y-4">
          <div className="flex items-center justify-between rounded-[18px] bg-white px-3 py-2 border border-[#E5E5EA]/80">
            <button
              type="button"
              aria-label="Previous year"
              onClick={() => {
                triggerHaptic('selection', hapticsEnabled);
                setPickerYear((y) => y - 1);
              }}
              className="h-9 w-9 rounded-full flex items-center justify-center hover:bg-[#F2F2F7] text-[#1C1C1E] active:scale-90 transition-all"
            >
              <ChevronLeft className="h-4 w-4" strokeWidth={2.2} />
            </button>
            <span className="text-[19px] font-bold tracking-tight tabular-nums text-[#1C1C1E]">
              {pickerYear}
            </span>
            <button
              type="button"
              aria-label="Next year"
              onClick={() => {
                triggerHaptic('selection', hapticsEnabled);
                setPickerYear((y) => y + 1);
              }}
              className="h-9 w-9 rounded-full flex items-center justify-center hover:bg-[#F2F2F7] text-[#1C1C1E] active:scale-90 transition-all"
            >
              <ChevronRight className="h-4 w-4" strokeWidth={2.2} />
            </button>
          </div>

          <div className="grid grid-cols-3 gap-2.5">
            {Array.from({ length: 12 }, (_, idx) => {
              const monthNum = idx + 1;
              const key = `${pickerYear}-${padTwo(monthNum)}`;
              const isSelected =
                pickerYear === selectedYear && monthNum === selectedMonthNum;
              const isCurrent = key === currentMonthKey;
              const hasTx = monthsWithData.has(key);

              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => {
                    triggerHaptic('light', hapticsEnabled);
                    onSelectMonth(key);
                    setPickerOpen(false);
                  }}
                  className={cn(
                    'relative py-3 px-2 rounded-[16px] text-[15px] font-semibold transition-all active:scale-95 flex flex-col items-center justify-center gap-1 border',
                    isSelected
                      ? 'bg-[#007AFF] text-white border-[#007AFF] shadow-[0_6px_16px_rgba(0,122,255,0.28)]'
                      : isCurrent
                        ? 'bg-white text-[#007AFF] border-[#007AFF]/40'
                        : 'bg-white text-[#1C1C1E] border-[#E5E5EA]/80 hover:bg-[#F9F9FB]'
                  )}
                >
                  <span>{getShortMonthName(idx)}</span>
                  <span
                    className={cn(
                      'h-1.5 w-1.5 rounded-full transition-opacity',
                      hasTx
                        ? isSelected
                          ? 'bg-white/90'
                          : 'bg-[#34C759]'
                        : 'opacity-0'
                    )}
                  />
                </button>
              );
            })}
          </div>

          {selectedMonth !== currentMonthKey && (
            <Button
              variant="softBlue"
              size="md"
              className="w-full"
              onClick={() => {
                triggerHaptic('light', hapticsEnabled);
                onSelectMonth(currentMonthKey);
                setPickerOpen(false);
              }}
            >
              Jump to Current Month
            </Button>
          )}
        </div>
      </IOSSheet>
    </>
  );
}
