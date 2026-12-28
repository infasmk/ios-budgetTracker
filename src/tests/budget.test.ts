import { describe, expect, it } from 'vitest';
import { BudgetDatabase } from '../db/database';
import {
  clearAllData,
  createTransaction,
  deleteTransaction,
  getSettings,
  restoreTransaction,
  updateSettings,
  updateTransaction,
} from '../db/repository';
import {
  computeAllTimeSummary,
  computeCategoryBreakdown,
  computeDailyMap,
  computeMonthlySummary,
} from '../lib/analytics';
import {
  formatPaise,
  paiseToRupeesInput,
  parseRupeesToPaise,
  sanitizeAmountInput,
} from '../lib/currency';
import {
  buildCalendarGrid,
  getDaysInMonth,
  shiftMonthKey,
} from '../lib/dates';

function freshDb() {
  return new BudgetDatabase(`test-budget-${crypto.randomUUID()}`);
}

describe('Currency & Integer Paise Math', () => {
  it('parses valid rupee strings into exact integer paise', () => {
    expect(parseRupeesToPaise('100')).toBe(10000);
    expect(parseRupeesToPaise('249.5')).toBe(24950);
    expect(parseRupeesToPaise('249.99')).toBe(24999);
    expect(parseRupeesToPaise('.75')).toBe(75);
    expect(parseRupeesToPaise('1,250.25')).toBe(125025);
  });

  it('rejects zero, negative, and malformed rupee strings', () => {
    expect(parseRupeesToPaise('')).toBeNull();
    expect(parseRupeesToPaise('0')).toBeNull();
    expect(parseRupeesToPaise('0.00')).toBeNull();
    expect(parseRupeesToPaise('-50')).toBeNull();
    expect(parseRupeesToPaise('12.345')).toBeNull();
    expect(parseRupeesToPaise('abc')).toBeNull();
  });

  it('sanitizes live input cleanly', () => {
    expect(sanitizeAmountInput('₹1,234.567')).toBe('1234.56');
    expect(sanitizeAmountInput('12.3.4')).toBe('12.34');
  });

  it('formats paise in Indian Rupee notation accurately', () => {
    expect(formatPaise(125000)).toBe('₹1,250');
    expect(formatPaise(12500050)).toBe('₹1,25,000.50');
    expect(formatPaise(-125050)).toBe('-₹1,250.50');
    expect(formatPaise(50000, { showSign: true })).toBe('+₹500');
    expect(paiseToRupeesInput(125050)).toBe('1250.50');
    expect(paiseToRupeesInput(125000)).toBe('1250');
  });
});

describe('Dexie Persistence & Transaction CRUD', () => {
  it('stores income without category and expenses with preset or custom categories', async () => {
    const testDb = freshDb();

    const income = await createTransaction(
      {
        type: 'income',
        amountPaise: 500000,
        category: 'ShouldBeIgnored',
        description: 'Monthly Salary',
        date: '2026-12-01',
      },
      testDb
    );
    expect(income.category).toBeUndefined();

    const presetExp = await createTransaction(
      {
        type: 'expense',
        amountPaise: 45000,
        category: 'Food',
        description: 'Lunch',
        date: '2026-12-02',
      },
      testDb
    );
    expect(presetExp.isCustomCategory).toBe(false);

    const customExp = await createTransaction(
      {
        type: 'expense',
        amountPaise: 18000,
        category: 'Coffee',
        description: 'Latte',
        date: '2026-12-02',
      },
      testDb
    );
    expect(customExp.isCustomCategory).toBe(true);

    const customExpReuse = await createTransaction(
      {
        type: 'expense',
        amountPaise: 12000,
        category: 'coffee',
        description: 'Espresso',
        date: '2026-12-03',
      },
      testDb
    );
    expect(customExpReuse.category).toBe('Coffee');

    const categories = await testDb.customCategories.toArray();
    expect(categories).toHaveLength(1);
    expect(categories[0].name).toBe('Coffee');

    testDb.close();
  });

  it('updates, deletes, restores (undo), and survives DB reopen', async () => {
    const dbName = `persist-${crypto.randomUUID()}`;
    const db1 = new BudgetDatabase(dbName);

    const tx = await createTransaction(
      {
        type: 'expense',
        amountPaise: 120000,
        category: 'Petrol',
        description: 'Fuel',
        date: '2026-12-10',
      },
      db1
    );

    const updated = await updateTransaction(
      tx.id,
      {
        type: 'income',
        amountPaise: 150000,
        description: 'Fuel Reimbursement',
        date: '2026-12-11',
      },
      db1
    );
    expect(updated.type).toBe('income');
    expect(updated.category).toBeUndefined();
    expect(updated.amountPaise).toBe(150000);

    const deleted = await deleteTransaction(tx.id, db1);
    expect(deleted).not.toBeNull();
    expect(await db1.transactions.count()).toBe(0);

    await restoreTransaction(deleted!, db1);
    expect(await db1.transactions.count()).toBe(1);

    await updateSettings({ monthlyBudgetPaise: 2500000 }, db1);
    db1.close();

    // Simulate reload by opening fresh BudgetDatabase instance
    const db2 = new BudgetDatabase(dbName);
    const allTx = await db2.transactions.toArray();
    const settings = await getSettings(db2);
    expect(allTx).toHaveLength(1);
    expect(allTx[0].description).toBe('Fuel Reimbursement');
    expect(settings.monthlyBudgetPaise).toBe(2500000);

    await clearAllData(db2);
    expect(await db2.transactions.count()).toBe(0);
    db2.close();
  });
});

describe('Date Calculations, Monthly Summary, Calendar & Category Analytics', () => {
  it('handles year rollover on month shifting and calendar grid generation', () => {
    expect(shiftMonthKey('2026-01', -1)).toBe('2025-12');
    expect(shiftMonthKey('2026-12', 1)).toBe('2027-01');
    expect(getDaysInMonth('2024-02')).toBe(29);
    expect(getDaysInMonth('2026-12')).toBe(31);

    const grid = buildCalendarGrid('2026-12', '2026-12-27');
    expect(grid.length).toBeGreaterThanOrEqual(35);
    const dec27 = grid.find((c) => c.dateKey === '2026-12-27');
    expect(dec27?.isToday).toBe(true);
    expect(dec27?.isCurrentMonth).toBe(true);
  });

  it('computes monthly totals, daily average, highest spend day, prev comparison, and category shares', async () => {
    const testDb = freshDb();

    // Previous month (Nov 2026)
    await createTransaction(
      {
        type: 'income',
        amountPaise: 4000000,
        description: 'Nov Salary',
        date: '2026-11-01',
      },
      testDb
    );
    await createTransaction(
      {
        type: 'expense',
        amountPaise: 1000000,
        category: 'Food',
        description: 'Groceries',
        date: '2026-11-15',
      },
      testDb
    );

    // Current month (Dec 2026, assume today is 2026-12-20 -> 20 elapsed days)
    await createTransaction(
      {
        type: 'income',
        amountPaise: 5000000,
        description: 'Dec Salary',
        date: '2026-12-01',
      },
      testDb
    );
    await createTransaction(
      {
        type: 'expense',
        amountPaise: 350000,
        category: 'Food',
        description: 'Dinner',
        date: '2026-12-05',
      },
      testDb
    );
    await createTransaction(
      {
        type: 'expense',
        amountPaise: 250000,
        category: 'Petrol',
        description: 'Tank',
        date: '2026-12-05',
      },
      testDb
    );
    await createTransaction(
      {
        type: 'expense',
        amountPaise: 400000,
        category: 'Gym',
        description: 'Annual Pass',
        date: '2026-12-10',
      },
      testDb
    );

    const all = await testDb.transactions.toArray();
    const allTime = computeAllTimeSummary(all);
    expect(allTime).toEqual({
      totalIncomePaise: 9000000,
      totalExpensesPaise: 2000000,
      cashBalancePaise: 7000000,
      incomeCount: 2,
      expenseCount: 4,
      transactionCount: 6,
    });

    const summary = computeMonthlySummary(all, '2026-12', '2026-12-20');

    expect(summary.totalIncomePaise).toBe(5000000);
    expect(summary.totalExpensesPaise).toBe(1000000);
    expect(summary.remainingBalancePaise).toBe(4000000);
    expect(summary.elapsedDaysForAverage).toBe(20);
    expect(summary.dailyAverageExpensePaise).toBe(50000); // 1000000 / 20
    expect(summary.highestSpendingDay).toEqual({
      date: '2026-12-05',
      totalPaise: 600000,
    });
    expect(summary.previousMonth.expenseDeltaPaise).toBe(0);
    expect(summary.previousMonth.expenseDeltaPct).toBe(0);

    const categories = computeCategoryBreakdown(all, '2026-12');
    expect(categories).toHaveLength(3);
    expect(categories[0]).toMatchObject({
      category: 'Gym',
      amountPaise: 400000,
      percentage: 40,
      isPreset: false,
    });

    const dailyMap = computeDailyMap(all, '2026-12');
    expect(dailyMap['2026-12-05'].expensePaise).toBe(600000);
    expect(dailyMap['2026-12-01'].incomePaise).toBe(5000000);

    testDb.close();
  });
});
