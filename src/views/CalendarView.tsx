import { Plus } from 'lucide-react';
import { useMemo, useState } from 'react';
import { MonthSelector } from '../components/MonthSelector';
import { TransactionRow } from '../components/TransactionRow';
import { Button } from '../components/ui/button';
import { IOSCard, IOSInsetGroup } from '../components/ui/card';
import { computeDailyMap } from '../lib/analytics';
import { formatPaise } from '../lib/currency';
import {
  buildCalendarGrid,
  formatDateHeader,
  getCurrentMonthKey,
  getMonthKeyFromDate,
  getTodayDateString,
  getWeekdayLabels,
} from '../lib/dates';
import { triggerHaptic } from '../lib/haptics';
import { cn } from '../lib/utils';
import type { Transaction, TransactionType } from '../types/budget';

export interface CalendarViewProps {
  transactions: Transaction[];
  selectedMonth: string;
  onSelectMonth: (monthKey: string) => void;
  hapticsEnabled: boolean;
  onSelectTransaction: (tx: Transaction) => void;
  onAddForDate: (date: string, type?: TransactionType) => void;
}

export function CalendarView({
  transactions,
  selectedMonth,
  onSelectMonth,
  hapticsEnabled,
  onSelectTransaction,
  onAddForDate,
}: CalendarViewProps) {
  const todayStr = getTodayDateString();
  const currentMonthKey = getCurrentMonthKey();

  const [rawSelectedDate, setSelectedDate] = useState<string>(() =>
    getMonthKeyFromDate(todayStr) === selectedMonth
      ? todayStr
      : `${selectedMonth}-01`
  );

  const selectedDate =
    getMonthKeyFromDate(rawSelectedDate) === selectedMonth
      ? rawSelectedDate
      : selectedMonth === currentMonthKey
        ? todayStr
        : `${selectedMonth}-01`;

  const cells = useMemo(() => buildCalendarGrid(selectedMonth), [selectedMonth]);
  const dailyMap = useMemo(() => computeDailyMap(transactions), [transactions]);
  const weekdays = getWeekdayLabels();

  const selectedDayEntry = dailyMap[selectedDate] ?? {
    date: selectedDate,
    incomePaise: 0,
    expensePaise: 0,
    transactions: [],
  };

  return (
    <div className="space-y-5 animate-ios-view">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-[13px] font-semibold uppercase tracking-[0.05em] text-[#8E8E93]">
            Schedule
          </p>
          <h1 className="text-[32px] sm:text-[34px] font-bold tracking-[-0.025em] text-[#1C1C1E] leading-tight">
            Calendar
          </h1>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <MonthSelector
            selectedMonth={selectedMonth}
            onSelectMonth={onSelectMonth}
            transactions={transactions}
            hapticsEnabled={hapticsEnabled}
          />
          {selectedDate !== todayStr && (
            <Button
              variant="softBlue"
              size="sm"
              onClick={() => {
                triggerHaptic('selection', hapticsEnabled);
                onSelectMonth(currentMonthKey);
                setSelectedDate(todayStr);
              }}
            >
              Today
            </Button>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Monthly Calendar Grid */}
        <IOSCard className="p-4 sm:p-5 lg:col-span-7">
          <div className="grid grid-cols-7 gap-1 mb-2">
            {weekdays.map((day) => (
              <div
                key={day}
                className="text-center text-[11px] font-semibold uppercase tracking-[0.04em] text-[#8E8E93] py-1"
              >
                {day}
              </div>
            ))}
          </div>

          <div key={selectedMonth} className="grid grid-cols-7 gap-1 animate-ios-view">
            {cells.map((cell) => {
              const entry = dailyMap[cell.dateKey];
              const hasIncome = (entry?.incomePaise ?? 0) > 0;
              const hasExpense = (entry?.expensePaise ?? 0) > 0;
              const isSelected = cell.dateKey === selectedDate;

              return (
                <button
                  key={cell.dateKey}
                  type="button"
                  onClick={() => {
                    triggerHaptic('selection', hapticsEnabled);
                    const cellMonth = getMonthKeyFromDate(cell.dateKey);
                    if (cellMonth !== selectedMonth) {
                      onSelectMonth(cellMonth);
                    }
                    setSelectedDate(cell.dateKey);
                  }}
                  aria-label={`${cell.dateKey}${hasIncome ? ', has income' : ''}${hasExpense ? ', has expense' : ''}`}
                  className={cn(
                    'relative min-h-[54px] sm:min-h-[64px] rounded-[14px] p-1.5 flex flex-col items-center justify-between transition-all active:scale-95',
                    isSelected
                      ? 'bg-[#007AFF] text-white shadow-[0_6px_16px_rgba(0,122,255,0.28)]'
                      : cell.isToday
                        ? 'bg-[#007AFF]/10 text-[#007AFF] ring-1 ring-[#007AFF]/35'
                        : cell.isCurrentMonth
                          ? 'hover:bg-[#F2F2F7] text-[#1C1C1E]'
                          : 'text-[#C7C7CC] hover:bg-[#F2F2F7]/60'
                  )}
                >
                  <span
                    className={cn(
                      'text-[14px] font-semibold tabular-nums leading-none mt-0.5',
                      isSelected && 'text-white'
                    )}
                  >
                    {cell.dayNumber}
                  </span>

                  {/* Dual Green/Red Indicators */}
                  <div className="flex items-center gap-1 min-h-[8px]">
                    {hasIncome && (
                      <span
                        className={cn(
                          'h-1.5 w-1.5 rounded-full',
                          isSelected ? 'bg-[#A7F3D0]' : 'bg-[#34C759]'
                        )}
                      />
                    )}
                    {hasExpense && (
                      <span
                        className={cn(
                          'h-1.5 w-1.5 rounded-full',
                          isSelected ? 'bg-[#FECACA]' : 'bg-[#FF3B30]'
                        )}
                      />
                    )}
                  </div>

                  {/* Subtle Net Indicator on tablet/desktop */}
                  <span
                    className={cn(
                      'hidden sm:block text-[10px] font-medium tabular-nums truncate max-w-full leading-none',
                      isSelected
                        ? 'text-white/90'
                        : hasExpense
                          ? 'text-[#FF3B30]'
                          : hasIncome
                            ? 'text-[#34C759]'
                            : 'opacity-0'
                    )}
                  >
                    {hasExpense
                      ? formatPaise(-entry.expensePaise, { compact: true })
                      : hasIncome
                        ? formatPaise(entry.incomePaise, {
                            showSign: true,
                            compact: true,
                          })
                        : '.'}
                  </span>
                </button>
              );
            })}
          </div>
        </IOSCard>

        {/* Tapped Date Transactions & Totals */}
        <div className="lg:col-span-5 space-y-3">
          <IOSCard className="p-4 sm:p-5 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <div>
                <p className="text-[12px] font-semibold uppercase tracking-[0.04em] text-[#8E8E93]">
                  Selected Date
                </p>
                <h2 className="text-[18px] font-bold text-[#1C1C1E]">
                  {formatDateHeader(selectedDate)}
                </h2>
              </div>

              <Button
                variant="softBlue"
                size="sm"
                onClick={() => {
                  triggerHaptic('light', hapticsEnabled);
                  onAddForDate(selectedDate, 'expense');
                }}
              >
                <Plus className="h-4 w-4" strokeWidth={2.2} />
                <span>Add</span>
              </Button>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <div className="rounded-[14px] bg-[#34C759]/[0.08] px-3.5 py-2.5">
                <span className="text-[12px] font-semibold text-[#248A3D] block">
                  Income
                </span>
                <span className="text-[17px] font-bold tabular-nums text-[#1C1C1E]">
                  {formatPaise(selectedDayEntry.incomePaise)}
                </span>
              </div>

              <div className="rounded-[14px] bg-[#FF3B30]/[0.075] px-3.5 py-2.5">
                <span className="text-[12px] font-semibold text-[#D70015] block">
                  Expenses
                </span>
                <span className="text-[17px] font-bold tabular-nums text-[#1C1C1E]">
                  {formatPaise(selectedDayEntry.expensePaise)}
                </span>
              </div>
            </div>
          </IOSCard>

          {selectedDayEntry.transactions.length > 0 ? (
            <IOSInsetGroup className="divide-y divide-[#E5E5EA]/75">
              {selectedDayEntry.transactions.map((tx) => (
                <TransactionRow
                  key={tx.id}
                  transaction={tx}
                  onSelect={onSelectTransaction}
                />
              ))}
            </IOSInsetGroup>
          ) : (
            <IOSCard className="p-6 text-center space-y-2">
              <p className="text-[15px] font-semibold text-[#1C1C1E]">
                No activity on this date
              </p>
              <p className="text-[13px] text-[#8E8E93]">
                Tap Add above to log income or expenses for{' '}
                {formatDateHeader(selectedDate)}.
              </p>
            </IOSCard>
          )}
        </div>
      </div>
    </div>
  );
}
