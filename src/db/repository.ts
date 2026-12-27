import {
  DEFAULT_APP_SETTINGS,
  PRESET_EXPENSE_CATEGORIES,
  type AppSettings,
  type CustomCategory,
  type Transaction,
  type TransactionInput,
} from '../types/budget';
import { isValidDateString } from '../lib/dates';
import { db, type BudgetDatabase } from './database';

export const APP_SETTINGS_KEY = 'app_settings';

export function isPresetExpenseCategory(category: string): boolean {
  return (PRESET_EXPENSE_CATEGORIES as readonly string[]).includes(category);
}

function normalizeTransactionInput(input: TransactionInput): {
  type: TransactionInput['type'];
  amountPaise: number;
  category: string | undefined;
  isCustomCategory: boolean;
  description: string;
  date: string;
} {
  if (!Number.isSafeInteger(input.amountPaise) || input.amountPaise <= 0) {
    throw new Error('Transaction amount must be a positive integer in paise.');
  }
  if (!isValidDateString(input.date)) {
    throw new Error('Transaction date must be in YYYY-MM-DD format.');
  }

  const description = (input.description ?? '').trim();

  if (input.type === 'income') {
    return {
      type: 'income',
      amountPaise: input.amountPaise,
      category: undefined,
      isCustomCategory: false,
      description,
      date: input.date,
    };
  }

  const category = (input.category ?? '').trim();
  if (!category) {
    throw new Error('Expense transactions require a category.');
  }

  const isPreset = isPresetExpenseCategory(category);
  return {
    type: 'expense',
    amountPaise: input.amountPaise,
    category,
    isCustomCategory: !isPreset,
    description,
    date: input.date,
  };
}

async function upsertCustomCategoryIfNeeded(
  category: string | undefined,
  now: string,
  database: BudgetDatabase
): Promise<void> {
  if (!category || isPresetExpenseCategory(category)) {
    return;
  }

  const existing = await database.customCategories
    .where('name')
    .equalsIgnoreCase(category)
    .first();

  if (existing) {
    await database.customCategories.update(existing.id, {
      lastUsedAt: now,
    });
    return;
  }

  const newCategory: CustomCategory = {
    id: crypto.randomUUID(),
    name: category,
    createdAt: now,
    lastUsedAt: now,
  };
  await database.customCategories.add(newCategory);
}

export async function createTransaction(
  input: TransactionInput,
  database: BudgetDatabase = db
): Promise<Transaction> {
  const normalized = normalizeTransactionInput(input);
  const now = new Date().toISOString();

  // Reuse canonical casing if matching an existing custom category
  let canonicalCategory = normalized.category;
  if (normalized.type === 'expense' && canonicalCategory && !isPresetExpenseCategory(canonicalCategory)) {
    const existing = await database.customCategories
      .where('name')
      .equalsIgnoreCase(canonicalCategory)
      .first();
    if (existing) {
      canonicalCategory = existing.name;
    }
  }

  const transaction: Transaction = {
    id: crypto.randomUUID(),
    type: normalized.type,
    amountPaise: normalized.amountPaise,
    ...(normalized.type === 'expense' && canonicalCategory
      ? {
          category: canonicalCategory,
          isCustomCategory: normalized.isCustomCategory,
        }
      : {}),
    description: normalized.description,
    date: normalized.date,
    createdAt: now,
    updatedAt: now,
  };

  await database.transaction(
    'rw',
    database.transactions,
    database.customCategories,
    async () => {
      await database.transactions.add(transaction);
      if (normalized.type === 'expense') {
        await upsertCustomCategoryIfNeeded(canonicalCategory, now, database);
      }
    }
  );

  return transaction;
}

export async function updateTransaction(
  id: string,
  input: TransactionInput,
  database: BudgetDatabase = db
): Promise<Transaction> {
  const existing = await database.transactions.get(id);
  if (!existing) {
    throw new Error('Transaction not found.');
  }

  const normalized = normalizeTransactionInput(input);
  const now = new Date().toISOString();

  let canonicalCategory = normalized.category;
  if (normalized.type === 'expense' && canonicalCategory && !isPresetExpenseCategory(canonicalCategory)) {
    const matched = await database.customCategories
      .where('name')
      .equalsIgnoreCase(canonicalCategory)
      .first();
    if (matched) {
      canonicalCategory = matched.name;
    }
  }

  const updated: Transaction = {
    id: existing.id,
    type: normalized.type,
    amountPaise: normalized.amountPaise,
    ...(normalized.type === 'expense' && canonicalCategory
      ? {
          category: canonicalCategory,
          isCustomCategory: normalized.isCustomCategory,
        }
      : {}),
    description: normalized.description,
    date: normalized.date,
    createdAt: existing.createdAt,
    updatedAt: now,
  };

  await database.transaction(
    'rw',
    database.transactions,
    database.customCategories,
    async () => {
      await database.transactions.put(updated);
      if (normalized.type === 'expense') {
        await upsertCustomCategoryIfNeeded(canonicalCategory, now, database);
      }
    }
  );

  return updated;
}

export async function deleteTransaction(
  id: string,
  database: BudgetDatabase = db
): Promise<Transaction | null> {
  const existing = await database.transactions.get(id);
  if (!existing) {
    return null;
  }
  await database.transactions.delete(id);
  return existing;
}

export async function restoreTransaction(
  transaction: Transaction,
  database: BudgetDatabase = db
): Promise<void> {
  await database.transaction(
    'rw',
    database.transactions,
    database.customCategories,
    async () => {
      await database.transactions.put(transaction);
      if (transaction.type === 'expense' && transaction.category) {
        await upsertCustomCategoryIfNeeded(
          transaction.category,
          transaction.updatedAt || new Date().toISOString(),
          database
        );
      }
    }
  );
}

export async function getSettings(
  database: BudgetDatabase = db
): Promise<AppSettings> {
  const record = await database.settings.get(APP_SETTINGS_KEY);
  if (!record || typeof record.value !== 'object' || record.value === null) {
    return { ...DEFAULT_APP_SETTINGS };
  }

  const raw = record.value as Partial<AppSettings>;
  return {
    hapticsEnabled:
      typeof raw.hapticsEnabled === 'boolean'
        ? raw.hapticsEnabled
        : DEFAULT_APP_SETTINGS.hapticsEnabled,
    backupReminderDays:
      typeof raw.backupReminderDays === 'number' &&
      [0, 7, 14, 30].includes(raw.backupReminderDays)
        ? raw.backupReminderDays
        : DEFAULT_APP_SETTINGS.backupReminderDays,
    lastBackupAt:
      typeof raw.lastBackupAt === 'string' || raw.lastBackupAt === null
        ? raw.lastBackupAt
        : null,
    monthlyBudgetPaise:
      typeof raw.monthlyBudgetPaise === 'number' &&
      Number.isSafeInteger(raw.monthlyBudgetPaise) &&
      raw.monthlyBudgetPaise > 0
        ? raw.monthlyBudgetPaise
        : null,
  };
}

export async function updateSettings(
  partial: Partial<AppSettings>,
  database: BudgetDatabase = db
): Promise<AppSettings> {
  const current = await getSettings(database);
  const next: AppSettings = {
    ...current,
    ...partial,
  };
  await database.settings.put({
    key: APP_SETTINGS_KEY,
    value: next,
  });
  return next;
}

export async function deleteCustomCategory(
  id: string,
  database: BudgetDatabase = db
): Promise<void> {
  await database.customCategories.delete(id);
}

export async function clearAllData(
  database: BudgetDatabase = db
): Promise<void> {
  await database.transaction(
    'rw',
    database.transactions,
    database.customCategories,
    database.settings,
    async () => {
      await database.transactions.clear();
      await database.customCategories.clear();
      await database.settings.put({
        key: APP_SETTINGS_KEY,
        value: { ...DEFAULT_APP_SETTINGS },
      });
    }
  );
}
