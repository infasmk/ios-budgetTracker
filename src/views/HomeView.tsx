import {
  ArrowDownCircle,
  ArrowUpCircle,
  ChevronRight,
  Download,
  Flame,
  TrendingDown,
  TrendingUp,
  Wallet,
} from 'lucide-react';
import { useMemo } from 'react';
import { ActivityRings } from '../components/ActivityRings';
import { MonthSelector } from '../components/MonthSelector';
import { TransactionRow } from '../components/TransactionRow';
import { AnimatedMoney } from '../components/ui/animated-number';
import { Button } from '../components/ui/button';
import { IOSCard, IOSInsetGroup, SectionLabel } from '../components/ui/card';
import {
  computeAllTimeSummary,
  computeMonthlySummary,
  sortTransactionsNewestFirst,
} from '../lib/analytics';
import { daysSinceBackup, shouldShowBackupReminder } from '../lib/backup';
import { formatPaise } from '../lib/currency';
import {
  formatCompactDate,
  formatMonthLabel,
  formatShortMonthLabel,
  getMonthKeyFromDate,
} from '../lib/dates';
import { triggerHaptic } from '../lib/haptics';
import { cn } from '../lib/utils';
import type {
  AppSettings,
  TabId,
  Transaction,
  TransactionType,
} from '../types/budget';

export interface HomeViewProps {
  transactions: Transaction[];
  settings: AppSettings;
  selectedMonth: string;
  onSelectMonth: (monthKey: string) => void;
  onQuickAdd: (type: TransactionType) => void;
  onSelectTransaction: (tx: Transaction) => void;
  onNavigateTab: (tab: TabId) => void;
  onQuickBackup: () => void;
  reminderDismissed: boolean;
  onDismissReminder: () => void;
}

export function HomeView({
  transactions,
  settings,
  selectedMonth,
  onSelectMonth,
  onQuickAdd,
  onSelectTransaction,
  onNavigateTab,
  onQuickBackup,
  reminderDismissed,
  onDismissReminder,
}: HomeViewProps) {
  const allTime = useMemo(
    () => computeAllTimeSummary(transactions),
    [transactions]
  );

  const summary = useMemo(
    () => computeMonthlySummary(transactions, selectedMonth),
    [transactions, selectedMonth]
  );

  const recentMonthTransactions = useMemo(
    () =>
      sortTransactionsNewestFirst(
        transactions.filter(
          (tx) => getMonthKeyFromDate(tx.date) === selectedMonth
        )
      ).slice(0, 4),
    [transactions, selectedMonth]
  );

  const showReminder =
    !reminderDismissed &&
    shouldShowBackupReminder(
      settings.lastBackupAt,
      settings.backupReminderDays,
      transactions.length
    );
  const backupAgeDays = daysSinceBackup(settings.lastBackupAt);

  // Activity Rings math — gracefully supports irregular (6-month / yearly) income
  const budgetTargetPaise = settings.monthlyBudgetPaise;
  const hasMonthlyIncome = summary.totalIncomePaise > 0;
  const hasAllTimeIncome = allTime.totalIncomePaise > 0;

  const primaryDenominator =
    budgetTargetPaise && budgetTargetPaise > 0
      ? budgetTargetPaise
      : hasMonthlyIncome
        ? summary.totalIncomePaise
        : allTime.totalIncomePaise;

  const expenseRatio =
    primaryDenominator > 0
      ? summary.totalExpensesPaise / primaryDenominator
      : summary.totalExpensesPaise > 0
        ? 1
        : 0;

  const savingsRatio = hasMonthlyIncome
    ? Math.max(
        0,
        (summary.totalIncomePaise - summary.totalExpensesPaise) /
          summary.totalIncomePaise
      )
    : hasAllTimeIncome
      ? Math.max(0, allTime.cashBalancePaise / allTime.totalIncomePaise)
      : 0;

  const ringPercentLabel =
    primaryDenominator > 0
      ? `${Math.min(999, Math.round(expenseRatio * 100))}%`
      : '0%';

  const shortMonth = formatShortMonthLabel(selectedMonth);
  const prev = summary.previousMonth;
  const expenseDelta = prev.expenseDeltaPaise;
  const expenseTrendIsDown = expenseDelta < 0;
  const expenseTrendIsUp = expenseDelta > 0;

  return (
    <div className="space-y-6 animate-ios-view">
      {/* Header with Large Title & Month Selector */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-[13px] font-semibold uppercase tracking-[0.05em] text-[#8E8E93]">
            Personal Budget
          </p>
          <h1 className="text-[32px] sm:text-[34px] font-bold tracking-[-0.025em] text-[#1C1C1E] leading-tight">
            Overview
          </h1>
        </div>

        <MonthSelector
          selectedMonth={selectedMonth}
          onSelectMonth={onSelectMonth}
          transactions={transactions}
          hapticsEnabled={settings.hapticsEnabled}
        />
      </div>

      {/* Backup Reminder Banner */}
      {showReminder && (
        <IOSCard className="p-4 bg-white/95 border-[#007AFF]/20">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-start gap-3">
              <span className="h-9 w-9 rounded-[11px] bg-[#007AFF]/12 text-[#007AFF] flex items-center justify-center shrink-0 mt-0.5">
                <Download className="h-[18px] w-[18px]" strokeWidth={1.9} />
              </span>
              <div>
                <p className="text-[15px] font-semibold text-[#1C1C1E]">
                  Back up your local ledger
                </p>
                <p className="text-[13px] text-[#8E8E93]">
                  {backupAgeDays === null
                    ? 'You have not exported a JSON backup yet.'
                    : `Last backup was ${backupAgeDays} ${backupAgeDays === 1 ? 'day' : 'days'} ago.`}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2 self-end sm:self-center">
              <Button
                variant="ghost"
                size="sm"
                onClick={onDismissReminder}
                className="text-[#8E8E93]"
              >
                Later
              </Button>
              <Button variant="softBlue" size="sm" onClick={onQuickBackup}>
                Export JSON
              </Button>
            </div>
          </div>
        </IOSCard>
      )}

      {/* Hero Apple Wallet Cash Balance Card (All-Time) + 1-Tap Income / Expense Cards */}
      <IOSCard className="p-5 sm:p-6 space-y-5">
        <div className="flex items-start justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-[13px] font-semibold text-[#8E8E93]">
                Cash Balance
              </span>
              <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-[#F2F2F7] text-[#636366] tracking-[0.01em]">
                All Time
              </span>
            </div>
            <div className="mt-1.5">
              <AnimatedMoney
                paise={allTime.cashBalancePaise}
                className={cn(
                  'text-[36px] sm:text-[42px] font-bold tracking-[-0.03em] tabular-nums leading-none',
                  allTime.cashBalancePaise < 0
                    ? 'text-[#FF3B30]'
                    : 'text-[#1C1C1E]'
                )}
              />
            </div>
            {allTime.transactionCount > 0 && (
              <p className="text-[12px] text-[#8E8E93] mt-1.5 tabular-nums">
                Available across {allTime.transactionCount}{' '}
                {allTime.transactionCount === 1 ? 'entry' : 'entries'}
              </p>
            )}
          </div>

          <span className="h-11 w-11 rounded-[14px] bg-[#F2F2F7] text-[#1C1C1E] flex items-center justify-center shrink-0 ios-clay-pill">
            <Wallet className="h-5 w-5" strokeWidth={1.85} />
          </span>
        </div>

        {/* All-Time Income & Expense Quick Cards with Selected Month context */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <button
            type="button"
            onClick={() => {
              triggerHaptic('light', settings.hapticsEnabled);
              onQuickAdd('income');
            }}
            className="group text-left rounded-[18px] p-4 bg-[#34C759]/[0.08] hover:bg-[#34C759]/[0.12] border border-[#34C759]/20 transition-all ios-tap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#34C759]"
          >
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-[#248A3D]">
                <ArrowUpCircle
                  className="h-4 w-4 text-[#34C759]"
                  strokeWidth={2.1}
                />
                Total Income
              </span>
              <span className="text-[12px] font-semibold px-2.5 py-0.5 rounded-full bg-[#34C759] text-white shadow-[0_2px_8px_rgba(52,199,89,0.28)]">
                + Income
              </span>
            </div>
            <div className="mt-2.5">
              <AnimatedMoney
                paise={allTime.totalIncomePaise}
                className="text-[24px] sm:text-[26px] font-bold tracking-[-0.02em] tabular-nums text-[#1C1C1E]"
              />
            </div>
            <div className="mt-1 text-[12px] font-medium text-[#248A3D]/85 tabular-nums">
              {shortMonth}: {formatPaise(summary.totalIncomePaise)}
            </div>
          </button>

          <button
            type="button"
            onClick={() => {
              triggerHaptic('light', settings.hapticsEnabled);
              onQuickAdd('expense');
            }}
            className="group text-left rounded-[18px] p-4 bg-[#FF3B30]/[0.075] hover:bg-[#FF3B30]/[0.115] border border-[#FF3B30]/18 transition-all ios-tap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF3B30]"
          >
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-[#D70015]">
                <ArrowDownCircle
                  className="h-4 w-4 text-[#FF3B30]"
                  strokeWidth={2.1}
                />
                Total Expenses
              </span>
              <span className="text-[12px] font-semibold px-2.5 py-0.5 rounded-full bg-[#FF3B30] text-white shadow-[0_2px_8px_rgba(255,59,48,0.26)]">
                + Expense
              </span>
            </div>
            <div className="mt-2.5">
              <AnimatedMoney
                paise={allTime.totalExpensesPaise}
                className="text-[24px] sm:text-[26px] font-bold tracking-[-0.02em] tabular-nums text-[#1C1C1E]"
              />
            </div>
            <div className="mt-1 text-[12px] font-medium text-[#D70015]/85 tabular-nums">
              {shortMonth}: {formatPaise(summary.totalExpensesPaise)}
            </div>
          </button>
        </div>
      </IOSCard>

      {/* Monthly Tracker Section (Selected Month Rings + Insights) */}
      <div>
        <SectionLabel
          right={
            <button
              type="button"
              onClick={() => onNavigateTab('analytics')}
              className="text-[13px] font-semibold text-[#007AFF] hover:opacity-80 inline-flex items-center gap-0.5"
            >
              <span>Breakdown</span>
              <ChevronRight className="h-3.5 w-3.5" strokeWidth={2.2} />
            </button>
          }
        >
          Monthly Tracker · {formatMonthLabel(selectedMonth)}
        </SectionLabel>

        <div className="space-y-3">
          {/* Progress Rings Card */}
          <IOSCard className="p-5">
            <div className="flex flex-col sm:flex-row sm:items-center gap-5">
              <div className="flex items-center gap-4">
                <ActivityRings
                  primaryRatio={expenseRatio}
                  secondaryRatio={savingsRatio}
                  primaryColor={
                    budgetTargetPaise && expenseRatio <= 1
                      ? '#007AFF'
                      : '#FF3B30'
                  }
                  secondaryColor="#34C759"
                  centerLabel={budgetTargetPaise ? 'Budget' : 'Spent'}
                  centerValue={ringPercentLabel}
                />
                <div className="sm:hidden">
                  <p className="text-[15px] font-semibold text-[#1C1C1E]">
                    Monthly Pulse
                  </p>
                  <p className="text-[13px] text-[#8E8E93] mt-0.5">
                    {budgetTargetPaise
                      ? `Target ${formatPaise(budgetTargetPaise)}`
                      : hasMonthlyIncome
                        ? `${Math.round(savingsRatio * 100)}% retained this month`
                        : hasAllTimeIncome
                          ? `${Math.round(savingsRatio * 100)}% total cash left`
                          : 'Add income to track ratio'}
                  </p>
                </div>
              </div>

              <div className="flex-1 grid grid-cols-3 gap-2.5 sm:gap-4 pt-2 sm:pt-0 border-t sm:border-t-0 sm:border-l border-[#E5E5EA]/70 sm:pl-5">
                <div>
                  <span className="inline-flex items-center gap-1.5 text-[12px] font-medium text-[#8E8E93]">
                    <span className="h-2 w-2 rounded-full bg-[#34C759]" />
                    Month In
                  </span>
                  <div className="text-[15px] sm:text-[17px] font-bold tabular-nums text-[#1C1C1E] mt-0.5">
                    {formatPaise(summary.totalIncomePaise, { compact: true })}
                  </div>
                </div>

                <div>
                  <span className="inline-flex items-center gap-1.5 text-[12px] font-medium text-[#8E8E93]">
                    <span
                      className="h-2 w-2 rounded-full"
                      style={{
                        backgroundColor:
                          budgetTargetPaise && expenseRatio <= 1
                            ? '#007AFF'
                            : '#FF3B30',
                      }}
                    />
                    Month Spent
                  </span>
                  <div className="text-[15px] sm:text-[17px] font-bold tabular-nums text-[#1C1C1E] mt-0.5">
                    {formatPaise(summary.totalExpensesPaise, { compact: true })}
                  </div>
                </div>

                <div>
                  <span className="text-[12px] font-medium text-[#8E8E93] block">
                    Month Net
                  </span>
                  <div
                    className={cn(
                      'text-[15px] sm:text-[17px] font-bold tabular-nums mt-0.5',
                      summary.remainingBalancePaise < 0
                        ? 'text-[#FF3B30]'
                        : summary.remainingBalancePaise > 0
                          ? 'text-[#34C759]'
                          : 'text-[#1C1C1E]'
                    )}
                  >
                    {formatPaise(summary.remainingBalancePaise, {
                      compact: true,
                      showSign: summary.remainingBalancePaise !== 0,
                    })}
                  </div>
                </div>
              </div>
            </div>
          </IOSCard>

          {/* 3 Insight Metric Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {/* Daily Average Spending */}
            <IOSCard className="p-4 flex flex-col justify-between gap-2">
              <span className="text-[13px] font-medium text-[#8E8E93]">
                Daily Average Spend
              </span>
              <div className="text-[22px] font-bold tracking-tight tabular-nums text-[#1C1C1E]">
                {formatPaise(summary.dailyAverageExpensePaise)}
              </div>
              <span className="text-[12px] text-[#8E8E93]">
                Across {summary.elapsedDaysForAverage}{' '}
                {summary.elapsedDaysForAverage === 1 ? 'day' : 'days'}
              </span>
            </IOSCard>

            {/* Highest Spending Day */}
            <IOSCard className="p-4 flex flex-col justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 text-[13px] font-medium text-[#8E8E93]">
                <Flame className="h-3.5 w-3.5 text-[#FF9500]" strokeWidth={2.1} />
                Highest Spending Day
              </span>
              <div className="text-[22px] font-bold tracking-tight tabular-nums text-[#1C1C1E]">
                {summary.highestSpendingDay
                  ? formatPaise(summary.highestSpendingDay.totalPaise)
                  : '—'}
              </div>
              <span className="text-[12px] text-[#8E8E93]">
                {summary.highestSpendingDay
                  ? formatCompactDate(summary.highestSpendingDay.date)
                  : 'No expenses recorded'}
              </span>
            </IOSCard>

            {/* Previous Month Comparison */}
            <IOSCard className="p-4 flex flex-col justify-between gap-2">
              <span className="text-[13px] font-medium text-[#8E8E93]">
                vs {formatShortMonthLabel(prev.monthKey)}
              </span>

              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-[20px] font-bold tracking-tight tabular-nums text-[#1C1C1E]">
                  {prev.totalExpensesPaise === 0 &&
                  summary.totalExpensesPaise === 0
                    ? '—'
                    : formatPaise(expenseDelta, { showSign: true })}
                </span>

                {prev.expenseDeltaPct !== null && (
                  <span
                    className={cn(
                      'inline-flex items-center gap-0.5 text-[12px] font-semibold px-2 py-0.5 rounded-full tabular-nums',
                      expenseTrendIsDown
                        ? 'bg-[#34C759]/14 text-[#248A3D]'
                        : expenseTrendIsUp
                          ? 'bg-[#FF3B30]/12 text-[#D70015]'
                          : 'bg-[#F2F2F7] text-[#8E8E93]'
                    )}
                  >
                    {expenseTrendIsDown ? (
                      <TrendingDown className="h-3 w-3" strokeWidth={2.2} />
                    ) : expenseTrendIsUp ? (
                      <TrendingUp className="h-3 w-3" strokeWidth={2.2} />
                    ) : null}
                    {Math.abs(Math.round(prev.expenseDeltaPct))}%
                  </span>
                )}
              </div>

              <span className="text-[12px] text-[#8E8E93]">
                {prev.totalExpensesPaise > 0
                  ? `Prev spend ${formatPaise(prev.totalExpensesPaise, { compact: true })}`
                  : 'No prior month expenses'}
              </span>
            </IOSCard>
          </div>
        </div>
      </div>

      {/* Recent Activity */}
      <div>
        <SectionLabel
          right={
            transactions.length > 0 ? (
              <button
                type="button"
                onClick={() => onNavigateTab('transactions')}
                className="text-[13px] font-semibold text-[#007AFF] hover:opacity-80 inline-flex items-center gap-0.5"
              >
                <span>See All</span>
                <ChevronRight className="h-3.5 w-3.5" strokeWidth={2.2} />
              </button>
            ) : undefined
          }
        >
          Recent Activity · {shortMonth}
        </SectionLabel>

        {recentMonthTransactions.length > 0 ? (
          <IOSInsetGroup className="divide-y divide-[#E5E5EA]/75">
            {recentMonthTransactions.map((tx) => (
              <TransactionRow
                key={tx.id}
                transaction={tx}
                showDateSubtitle
                onSelect={onSelectTransaction}
              />
            ))}
          </IOSInsetGroup>
        ) : (
          <IOSCard className="p-7 text-center space-y-2">
            <p className="text-[16px] font-semibold text-[#1C1C1E]">
              No entries for {formatMonthLabel(selectedMonth)}
            </p>
            <p className="text-[14px] text-[#8E8E93] max-w-sm mx-auto">
              Tap the green Income or red Expense tile above—or the + button—to
              record your first transaction offline.
            </p>
          </IOSCard>
        )}
      </div>
    </div>
  );
}
