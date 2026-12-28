import {
  PRESET_EXPENSE_CATEGORIES,
  type Transaction,
} from '../types/budget';
import {
  getElapsedDaysInMonthForAverage,
  getMonthKeyFromDate,
  getPreviousMonthKey,
  getTodayDateString,
} from './dates';

export interface AllTimeSummary {
  totalIncomePaise: number;
  totalExpensesPaise: number;
  cashBalancePaise: number;
  incomeCount: number;
  expenseCount: number;
  transactionCount: number;
}

export interface MonthlySummary {
  monthKey: string;
  totalIncomePaise: number;
  totalExpensesPaise: number;
  remainingBalancePaise: number;
  dailyAverageExpensePaise: number;
  elapsedDaysForAverage: number;
  highestSpendingDay: { date: string; totalPaise: number } | null;
  transactionCount: number;
  previousMonth: {
    monthKey: string;
    totalIncomePaise: number;
    totalExpensesPaise: number;
    remainingBalancePaise: number;
    expenseDeltaPaise: number;
    expenseDeltaPct: number | null;
    incomeDeltaPaise: number;
    incomeDeltaPct: number | null;
  };
}

export interface CategorySlice {
  category: string;
  amountPaise: number;
  percentage: number;
  count: number;
  color: string;
  isPreset: boolean;
}

export interface DailyLedgerEntry {
  date: string;
  incomePaise: number;
  expensePaise: number;
  transactions: Transaction[];
}

const PRESET_COLOR_MAP: Record<string, string> = {
  Food: '#FF9500',
  Dress: '#AF52DE',
  Petrol: '#007AFF',
  Date: '#FF2D55',
  Split: '#5856D6',
  Other: '#8E8E93',
};

const CUSTOM_COLOR_PALETTE = [
  '#00C7BE',
  '#30B0C7',
  '#FFCC00',
  '#34C759',
  '#A2845E',
  '#64D2FF',
  '#BF5AF2',
  '#FF6482',
];

export function getCategoryColor(category: string): string {
  if (PRESET_COLOR_MAP[category]) {
    return PRESET_COLOR_MAP[category];
  }
  // Deterministic hash into custom palette so each custom category keeps a stable hue
  let hash = 0;
  for (let i = 0; i < category.length; i++) {
    hash = (hash * 31 + category.charCodeAt(i)) >>> 0;
  }
  return CUSTOM_COLOR_PALETTE[hash % CUSTOM_COLOR_PALETTE.length];
}

function calcPctDelta(current: number, previous: number): number | null {
  if (previous <= 0) {
    return null;
  }
  return ((current - previous) / previous) * 100;
}

export function sortTransactionsNewestFirst(
  transactions: Transaction[]
): Transaction[] {
  return [...transactions].sort((a, b) => {
    if (a.date !== b.date) {
      return b.date.localeCompare(a.date);
    }
    return b.createdAt.localeCompare(a.createdAt);
  });
}

export function computeAllTimeSummary(
  transactions: Transaction[]
): AllTimeSummary {
  let totalIncomePaise = 0;
  let totalExpensesPaise = 0;
  let incomeCount = 0;
  let expenseCount = 0;

  for (const tx of transactions) {
    if (tx.type === 'income') {
      totalIncomePaise += tx.amountPaise;
      incomeCount += 1;
    } else {
      totalExpensesPaise += tx.amountPaise;
      expenseCount += 1;
    }
  }

  return {
    totalIncomePaise,
    totalExpensesPaise,
    cashBalancePaise: totalIncomePaise - totalExpensesPaise,
    incomeCount,
    expenseCount,
    transactionCount: transactions.length,
  };
}

export function computeMonthlySummary(
  transactions: Transaction[],
  monthKey: string,
  todayStr: string = getTodayDateString()
): MonthlySummary {
  const prevMonthKey = getPreviousMonthKey(monthKey);

  let totalIncomePaise = 0;
  let totalExpensesPaise = 0;
  let transactionCount = 0;

  let prevIncomePaise = 0;
  let prevExpensesPaise = 0;

  const dailyExpenseTotals = new Map<string, number>();

  for (const tx of transactions) {
    const txMonth = getMonthKeyFromDate(tx.date);
    if (txMonth === monthKey) {
      transactionCount += 1;
      if (tx.type === 'income') {
        totalIncomePaise += tx.amountPaise;
      } else {
        totalExpensesPaise += tx.amountPaise;
        dailyExpenseTotals.set(
          tx.date,
          (dailyExpenseTotals.get(tx.date) ?? 0) + tx.amountPaise
        );
      }
    } else if (txMonth === prevMonthKey) {
      if (tx.type === 'income') {
        prevIncomePaise += tx.amountPaise;
      } else {
        prevExpensesPaise += tx.amountPaise;
      }
    }
  }

  let highestSpendingDay: { date: string; totalPaise: number } | null = null;
  for (const [date, totalPaise] of dailyExpenseTotals.entries()) {
    if (
      !highestSpendingDay ||
      totalPaise > highestSpendingDay.totalPaise ||
      (totalPaise === highestSpendingDay.totalPaise &&
        date > highestSpendingDay.date)
    ) {
      highestSpendingDay = { date, totalPaise };
    }
  }

  const elapsedDaysForAverage = getElapsedDaysInMonthForAverage(
    monthKey,
    todayStr
  );
  const dailyAverageExpensePaise =
    totalExpensesPaise > 0
      ? Math.round(totalExpensesPaise / elapsedDaysForAverage)
      : 0;

  const remainingBalancePaise = totalIncomePaise - totalExpensesPaise;
  const prevRemainingBalancePaise = prevIncomePaise - prevExpensesPaise;

  return {
    monthKey,
    totalIncomePaise,
    totalExpensesPaise,
    remainingBalancePaise,
    dailyAverageExpensePaise,
    elapsedDaysForAverage,
    highestSpendingDay,
    transactionCount,
    previousMonth: {
      monthKey: prevMonthKey,
      totalIncomePaise: prevIncomePaise,
      totalExpensesPaise: prevExpensesPaise,
      remainingBalancePaise: prevRemainingBalancePaise,
      expenseDeltaPaise: totalExpensesPaise - prevExpensesPaise,
      expenseDeltaPct: calcPctDelta(totalExpensesPaise, prevExpensesPaise),
      incomeDeltaPaise: totalIncomePaise - prevIncomePaise,
      incomeDeltaPct: calcPctDelta(totalIncomePaise, prevIncomePaise),
    },
  };
}

export function computeCategoryBreakdown(
  transactions: Transaction[],
  monthKey: string
): CategorySlice[] {
  const buckets = new Map<string, { amountPaise: number; count: number }>();
  let totalExpensesPaise = 0;

  for (const tx of transactions) {
    if (tx.type !== 'expense' || getMonthKeyFromDate(tx.date) !== monthKey) {
      continue;
    }
    const category = tx.category?.trim() || 'Other';
    totalExpensesPaise += tx.amountPaise;
    const current = buckets.get(category) ?? { amountPaise: 0, count: 0 };
    buckets.set(category, {
      amountPaise: current.amountPaise + tx.amountPaise,
      count: current.count + 1,
    });
  }

  if (totalExpensesPaise === 0) {
    return [];
  }

  const slices: CategorySlice[] = [];
  for (const [category, data] of buckets.entries()) {
    const isPreset = (PRESET_EXPENSE_CATEGORIES as readonly string[]).includes(
      category
    );
    slices.push({
      category,
      amountPaise: data.amountPaise,
      percentage: (data.amountPaise / totalExpensesPaise) * 100,
      count: data.count,
      color: getCategoryColor(category),
      isPreset,
    });
  }

  return slices.sort((a, b) => b.amountPaise - a.amountPaise);
}

export function computeDailyMap(
  transactions: Transaction[],
  monthKey?: string
): Record<string, DailyLedgerEntry> {
  const map: Record<string, DailyLedgerEntry> = {};

  for (const tx of sortTransactionsNewestFirst(transactions)) {
    if (monthKey && getMonthKeyFromDate(tx.date) !== monthKey) {
      continue;
    }
    if (!map[tx.date]) {
      map[tx.date] = {
        date: tx.date,
        incomePaise: 0,
        expensePaise: 0,
        transactions: [],
      };
    }
    if (tx.type === 'income') {
      map[tx.date].incomePaise += tx.amountPaise;
    } else {
      map[tx.date].expensePaise += tx.amountPaise;
    }
    map[tx.date].transactions.push(tx);
  }

  return map;
}
