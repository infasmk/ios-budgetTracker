import { useMemo, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { MonthSelector } from '../components/MonthSelector';
import { IOSCard, IOSInsetGroup, SectionLabel } from '../components/ui/card';
import { CategoryIconBadge } from '../components/ui/category-icon';
import { useReducedMotion } from '../hooks/useReducedMotion';
import {
  computeCategoryBreakdown,
  computeMonthlySummary,
} from '../lib/analytics';
import { formatPaise } from '../lib/currency';
import { formatMonthLabel, formatShortMonthLabel } from '../lib/dates';
import { triggerHaptic } from '../lib/haptics';
import { cn } from '../lib/utils';
import type { Transaction } from '../types/budget';

export interface AnalyticsViewProps {
  transactions: Transaction[];
  selectedMonth: string;
  onSelectMonth: (monthKey: string) => void;
  hapticsEnabled: boolean;
}

export function AnalyticsView({
  transactions,
  selectedMonth,
  onSelectMonth,
  hapticsEnabled,
}: AnalyticsViewProps) {
  const reducedMotion = useReducedMotion();
  const [activeCategory, setActiveCategory] = useState<string | null>(null);

  const summary = useMemo(
    () => computeMonthlySummary(transactions, selectedMonth),
    [transactions, selectedMonth]
  );

  const slices = useMemo(
    () => computeCategoryBreakdown(transactions, selectedMonth),
    [transactions, selectedMonth]
  );

  const selectedSlice = useMemo(
    () => slices.find((s) => s.category === activeCategory) ?? null,
    [slices, activeCategory]
  );

  const comparisonData = useMemo(
    () => [
      {
        name: formatShortMonthLabel(summary.previousMonth.monthKey),
        Income: summary.previousMonth.totalIncomePaise / 100,
        Expenses: summary.previousMonth.totalExpensesPaise / 100,
      },
      {
        name: formatShortMonthLabel(selectedMonth),
        Income: summary.totalIncomePaise / 100,
        Expenses: summary.totalExpensesPaise / 100,
      },
    ],
    [summary, selectedMonth]
  );

  return (
    <div className="space-y-5 animate-ios-view">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-[13px] font-semibold uppercase tracking-[0.05em] text-[#8E8E93]">
            Insights
          </p>
          <h1 className="text-[32px] sm:text-[34px] font-bold tracking-[-0.025em] text-[#1C1C1E] leading-tight">
            Analytics
          </h1>
        </div>

        <MonthSelector
          selectedMonth={selectedMonth}
          onSelectMonth={onSelectMonth}
          transactions={transactions}
          hapticsEnabled={hapticsEnabled}
        />
      </div>

      {/* Category Doughnut Card */}
      <IOSCard className="p-5 sm:p-6">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h2 className="text-[18px] font-bold text-[#1C1C1E]">
              Expense Categories
            </h2>
            <p className="text-[13px] text-[#8E8E93]">
              {formatMonthLabel(selectedMonth)} ·{' '}
              {slices.length > 0
                ? `${slices.length} ${slices.length === 1 ? 'category' : 'categories'}`
                : 'No expenses'}
            </p>
          </div>
          {activeCategory && (
            <button
              type="button"
              onClick={() => setActiveCategory(null)}
              className="text-[13px] font-semibold text-[#007AFF]"
            >
              Reset
            </button>
          )}
        </div>

        {slices.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-center">
            {/* Minimal Recharts Doughnut */}
            <div className="md:col-span-5 relative h-[240px] flex items-center justify-center">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={slices}
                    dataKey="amountPaise"
                    nameKey="category"
                    cx="50%"
                    cy="50%"
                    innerRadius={68}
                    outerRadius={98}
                    paddingAngle={slices.length > 1 ? 3 : 0}
                    cornerRadius={6}
                    stroke="none"
                    isAnimationActive={!reducedMotion}
                    animationDuration={450}
                    onClick={(entry) => {
                      const name = (entry as { category?: string })?.category;
                      if (!name) return;
                      triggerHaptic('selection', hapticsEnabled);
                      setActiveCategory((prev) => (prev === name ? null : name));
                    }}
                  >
                    {slices.map((slice) => {
                      const isDimmed =
                        activeCategory !== null &&
                        activeCategory !== slice.category;
                      return (
                        <Cell
                          key={slice.category}
                          fill={slice.color}
                          fillOpacity={isDimmed ? 0.28 : 1}
                          className="cursor-pointer transition-opacity duration-200 outline-none"
                        />
                      );
                    })}
                  </Pie>
                  <Tooltip
                    formatter={(value) => {
                      const num = typeof value === 'number' ? value : Number(value);
                      return formatPaise(Number.isFinite(num) ? num : 0);
                    }}
                    contentStyle={{
                      backgroundColor: 'rgba(255, 255, 255, 0.94)',
                      backdropFilter: 'blur(16px)',
                      borderRadius: '14px',
                      border: '1px solid rgba(229,229,234,0.9)',
                      boxShadow: '0 8px 24px rgba(28,28,30,0.12)',
                      fontSize: '13px',
                      fontWeight: 600,
                      color: '#1C1C1E',
                    }}
                  />
                </PieChart>
              </ResponsiveContainer>

              {/* Doughnut Center Metric */}
              <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none px-12 text-center">
                <span className="text-[11px] font-semibold uppercase tracking-[0.05em] text-[#8E8E93] truncate max-w-[115px]">
                  {selectedSlice ? selectedSlice.category : 'Total Spent'}
                </span>
                <span className="text-[19px] font-bold tracking-tight tabular-nums text-[#1C1C1E] mt-0.5">
                  {formatPaise(
                    selectedSlice
                      ? selectedSlice.amountPaise
                      : summary.totalExpensesPaise,
                    { compact: true }
                  )}
                </span>
                {selectedSlice && (
                  <span className="text-[12px] font-semibold text-[#007AFF] tabular-nums">
                    {selectedSlice.percentage.toFixed(1)}%
                  </span>
                )}
              </div>
            </div>

            {/* Clean Apple-style Category Legend List */}
            <div className="md:col-span-7">
              <IOSInsetGroup className="divide-y divide-[#E5E5EA]/75 shadow-none border-[#E5E5EA]">
                {slices.map((slice) => {
                  const isActive = activeCategory === slice.category;
                  return (
                    <button
                      key={slice.category}
                      type="button"
                      onClick={() => {
                        triggerHaptic('selection', hapticsEnabled);
                        setActiveCategory((prev) =>
                          prev === slice.category ? null : slice.category
                        );
                      }}
                      className={cn(
                        'w-full px-3.5 py-3 text-left transition-colors',
                        isActive ? 'bg-[#007AFF]/[0.06]' : 'hover:bg-[#F2F2F7]/65'
                      )}
                    >
                      <div className="flex items-center justify-between gap-3">
                        <div className="flex items-center gap-2.5 min-w-0">
                          <CategoryIconBadge
                            type="expense"
                            category={slice.category}
                            size="sm"
                          />
                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5">
                              <span
                                className="h-2 w-2 rounded-full shrink-0"
                                style={{ backgroundColor: slice.color }}
                              />
                              <span className="text-[14px] font-semibold text-[#1C1C1E] truncate">
                                {slice.category}
                              </span>
                            </div>
                            <span className="text-[12px] text-[#8E8E93]">
                              {slice.count}{' '}
                              {slice.count === 1 ? 'entry' : 'entries'}
                            </span>
                          </div>
                        </div>

                        <div className="text-right shrink-0">
                          <div className="text-[14px] font-semibold tabular-nums text-[#1C1C1E]">
                            {formatPaise(slice.amountPaise)}
                          </div>
                          <div className="text-[12px] font-medium tabular-nums text-[#8E8E93]">
                            {slice.percentage.toFixed(1)}%
                          </div>
                        </div>
                      </div>

                      <div className="mt-2 h-1.5 w-full rounded-full bg-[#F2F2F7] overflow-hidden">
                        <div
                          className="h-full rounded-full transition-all duration-500"
                          style={{
                            width: `${Math.max(2, slice.percentage)}%`,
                            backgroundColor: slice.color,
                          }}
                        />
                      </div>
                    </button>
                  );
                })}
              </IOSInsetGroup>
            </div>
          </div>
        ) : (
          <div className="py-10 text-center space-y-1.5">
            <p className="text-[16px] font-semibold text-[#1C1C1E]">
              No expenses in {formatMonthLabel(selectedMonth)}
            </p>
            <p className="text-[14px] text-[#8E8E93]">
              Category proportions appear automatically once you record an
              expense.
            </p>
          </div>
        )}
      </IOSCard>

      {/* Month-over-Month Cashflow Comparison */}
      <div>
        <SectionLabel>Month-over-Month Cashflow</SectionLabel>
        <IOSCard className="p-5">
          <div className="h-[200px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={comparisonData}
                margin={{ top: 8, right: 8, left: -12, bottom: 0 }}
                barGap={8}
              >
                <CartesianGrid
                  strokeDasharray="3 3"
                  vertical={false}
                  stroke="#E5E5EA"
                />
                <XAxis
                  dataKey="name"
                  axisLine={false}
                  tickLine={false}
                  tick={{ fill: '#8E8E93', fontSize: 12, fontWeight: 600 }}
                />
                <YAxis
                  axisLine={false}
                  tickLine={false}
                  tick={{ fill: '#8E8E93', fontSize: 11 }}
                  tickFormatter={(val: number) =>
                    val >= 1000 ? `₹${Math.round(val / 1000)}k` : `₹${val}`
                  }
                />
                <Tooltip
                  formatter={(value) => {
                    const num = typeof value === 'number' ? value : Number(value);
                    return formatPaise(
                      Number.isFinite(num) ? Math.round(num * 100) : 0
                    );
                  }}
                  contentStyle={{
                    backgroundColor: 'rgba(255, 255, 255, 0.94)',
                    borderRadius: '14px',
                    border: '1px solid #E5E5EA',
                    boxShadow: '0 8px 24px rgba(28,28,30,0.1)',
                    fontSize: '13px',
                    fontWeight: 600,
                  }}
                />
                <Bar
                  dataKey="Income"
                  fill="#34C759"
                  radius={[8, 8, 2, 2]}
                  maxBarSize={42}
                  isAnimationActive={!reducedMotion}
                />
                <Bar
                  dataKey="Expenses"
                  fill="#FF3B30"
                  radius={[8, 8, 2, 2]}
                  maxBarSize={42}
                  isAnimationActive={!reducedMotion}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </IOSCard>
      </div>
    </div>
  );
}
