import { db, type BudgetDatabase } from '../db/database';
import {
  APP_SETTINGS_KEY,
  getSettings,
  isPresetExpenseCategory,
  updateSettings,
} from '../db/repository';
import {
  DEFAULT_APP_SETTINGS,
  type AppSettings,
  type BackupPayload,
  type CustomCategory,
  type Transaction,
} from '../types/budget';
import { isValidDateString } from './dates';

export const BACKUP_VERSION = 1;
export const BACKUP_APP_NAME = 'Folio Personal Budget';

export interface BackupValidationSuccess {
  valid: true;
  payload: BackupPayload;
  summary: {
    transactionCount: number;
    customCategoryCount: number;
    exportedAt: string;
    totalIncomePaise: number;
    totalExpensesPaise: number;
  };
}

export interface BackupValidationFailure {
  valid: false;
  error: string;
}

export type BackupValidationResult =
  | BackupValidationSuccess
  | BackupValidationFailure;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

export function validateBackupPayload(raw: unknown): BackupValidationResult {
  if (!isRecord(raw)) {
    return { valid: false, error: 'Backup file must contain a JSON object.' };
  }

  if (raw.version !== BACKUP_VERSION) {
    return {
      valid: false,
      error: `Unsupported backup version (${String(raw.version)}). Expected version ${BACKUP_VERSION}.`,
    };
  }

  if (!Array.isArray(raw.transactions)) {
    return {
      valid: false,
      error: 'Backup is missing a valid transactions list.',
    };
  }

  if (!Array.isArray(raw.customCategories)) {
    return {
      valid: false,
      error: 'Backup is missing a valid customCategories list.',
    };
  }

  const transactions: Transaction[] = [];
  let totalIncomePaise = 0;
  let totalExpensesPaise = 0;

  for (let i = 0; i < raw.transactions.length; i++) {
    const item = raw.transactions[i];
    if (!isRecord(item)) {
      return {
        valid: false,
        error: `Transaction #${i + 1} is malformed.`,
      };
    }

    const id = typeof item.id === 'string' && item.id.trim() ? item.id.trim() : null;
    const type = item.type === 'income' || item.type === 'expense' ? item.type : null;
    const amountPaise =
      typeof item.amountPaise === 'number' &&
      Number.isSafeInteger(item.amountPaise) &&
      item.amountPaise > 0
        ? item.amountPaise
        : null;
    const date =
      typeof item.date === 'string' && isValidDateString(item.date)
        ? item.date
        : null;

    if (!id || !type || !amountPaise || !date) {
      return {
        valid: false,
        error: `Transaction #${i + 1} has invalid id, type, amount, or date.`,
      };
    }

    let category: string | undefined;
    let isCustomCategory: boolean | undefined;

    if (type === 'expense') {
      const cat =
        typeof item.category === 'string' ? item.category.trim() : '';
      if (!cat) {
        return {
          valid: false,
          error: `Expense transaction #${i + 1} is missing a category.`,
        };
      }
      category = cat;
      isCustomCategory = !isPresetExpenseCategory(cat);
      totalExpensesPaise += amountPaise;
    } else {
      totalIncomePaise += amountPaise;
    }

    const description =
      typeof item.description === 'string' ? item.description.trim() : '';
    const createdAt =
      typeof item.createdAt === 'string' && item.createdAt
        ? item.createdAt
        : new Date().toISOString();
    const updatedAt =
      typeof item.updatedAt === 'string' && item.updatedAt
        ? item.updatedAt
        : createdAt;

    transactions.push({
      id,
      type,
      amountPaise,
      ...(category !== undefined ? { category, isCustomCategory } : {}),
      description,
      date,
      createdAt,
      updatedAt,
    });
  }

  const customCategories: CustomCategory[] = [];
  const seenNames = new Set<string>();
  for (let i = 0; i < raw.customCategories.length; i++) {
    const cat = raw.customCategories[i];
    if (!isRecord(cat)) {
      return {
        valid: false,
        error: `Custom category #${i + 1} is malformed.`,
      };
    }
    const name = typeof cat.name === 'string' ? cat.name.trim() : '';
    if (!name) {
      return {
        valid: false,
        error: `Custom category #${i + 1} is missing a name.`,
      };
    }
    const lower = name.toLowerCase();
    if (seenNames.has(lower)) {
      continue;
    }
    seenNames.add(lower);

    const now = new Date().toISOString();
    customCategories.push({
      id:
        typeof cat.id === 'string' && cat.id.trim()
          ? cat.id.trim()
          : crypto.randomUUID(),
      name,
      createdAt: typeof cat.createdAt === 'string' ? cat.createdAt : now,
      lastUsedAt: typeof cat.lastUsedAt === 'string' ? cat.lastUsedAt : now,
    });
  }

  const rawSettings = isRecord(raw.settings) ? raw.settings : {};
  const settings: AppSettings = {
    hapticsEnabled:
      typeof rawSettings.hapticsEnabled === 'boolean'
        ? rawSettings.hapticsEnabled
        : DEFAULT_APP_SETTINGS.hapticsEnabled,
    backupReminderDays:
      typeof rawSettings.backupReminderDays === 'number' &&
      [0, 7, 14, 30].includes(rawSettings.backupReminderDays)
        ? rawSettings.backupReminderDays
        : DEFAULT_APP_SETTINGS.backupReminderDays,
    lastBackupAt:
      typeof rawSettings.lastBackupAt === 'string'
        ? rawSettings.lastBackupAt
        : null,
    monthlyBudgetPaise:
      typeof rawSettings.monthlyBudgetPaise === 'number' &&
      Number.isSafeInteger(rawSettings.monthlyBudgetPaise) &&
      rawSettings.monthlyBudgetPaise > 0
        ? rawSettings.monthlyBudgetPaise
        : null,
  };

  const exportedAt =
    typeof raw.exportedAt === 'string' && raw.exportedAt
      ? raw.exportedAt
      : new Date().toISOString();

  return {
    valid: true,
    payload: {
      version: BACKUP_VERSION,
      app: typeof raw.app === 'string' ? raw.app : BACKUP_APP_NAME,
      exportedAt,
      transactions,
      customCategories,
      settings,
    },
    summary: {
      transactionCount: transactions.length,
      customCategoryCount: customCategories.length,
      exportedAt,
      totalIncomePaise,
      totalExpensesPaise,
    },
  };
}

export async function createBackupPayload(
  database: BudgetDatabase = db
): Promise<BackupPayload> {
  const exportedAt = new Date().toISOString();
  const [transactions, customCategories, settings] = await Promise.all([
    database.transactions.toArray(),
    database.customCategories.toArray(),
    getSettings(database),
  ]);

  const updatedSettings = await updateSettings(
    { lastBackupAt: exportedAt },
    database
  );

  return {
    version: BACKUP_VERSION,
    app: BACKUP_APP_NAME,
    exportedAt,
    transactions,
    customCategories,
    settings: {
      ...settings,
      lastBackupAt: updatedSettings.lastBackupAt,
    },
  };
}

export async function restoreBackupPayload(
  payload: BackupPayload,
  mode: 'replace' | 'merge',
  database: BudgetDatabase = db
): Promise<{ restoredTransactions: number; restoredCategories: number }> {
  await database.transaction(
    'rw',
    database.transactions,
    database.customCategories,
    database.settings,
    async () => {
      if (mode === 'replace') {
        await database.transactions.clear();
        await database.customCategories.clear();
        if (payload.transactions.length > 0) {
          await database.transactions.bulkPut(payload.transactions);
        }
        if (payload.customCategories.length > 0) {
          await database.customCategories.bulkPut(payload.customCategories);
        }
        await database.settings.put({
          key: APP_SETTINGS_KEY,
          value: payload.settings,
        });
      } else {
        if (payload.transactions.length > 0) {
          await database.transactions.bulkPut(payload.transactions);
        }
        const existingCategories = await database.customCategories.toArray();
        const existingByName = new Map(
          existingCategories.map((c) => [c.name.toLowerCase(), c])
        );
        const toAdd: CustomCategory[] = [];
        for (const cat of payload.customCategories) {
          if (!existingByName.has(cat.name.toLowerCase())) {
            toAdd.push(cat);
          }
        }
        if (toAdd.length > 0) {
          await database.customCategories.bulkPut(toAdd);
        }
      }
    }
  );

  return {
    restoredTransactions: payload.transactions.length,
    restoredCategories: payload.customCategories.length,
  };
}

function escapeCsvField(value: string): string {
  if (/[",\r\n]/.test(value)) {
    return `"${value.replace(/"/g, '""')}"`;
  }
  return value;
}

export function buildTransactionsCsv(transactions: Transaction[]): string {
  const sorted = [...transactions].sort((a, b) => {
    if (a.date !== b.date) {
      return b.date.localeCompare(a.date);
    }
    return b.createdAt.localeCompare(a.createdAt);
  });

  const headers = [
    'Date',
    'Type',
    'Category',
    'Description',
    'Amount (INR)',
    'Amount (Paise)',
    'Created At',
    'ID',
  ];

  const rows = sorted.map((tx) => {
    const amountInr = (tx.amountPaise / 100).toFixed(2);
    return [
      tx.date,
      tx.type,
      tx.type === 'expense' ? tx.category ?? 'Other' : '',
      tx.description,
      amountInr,
      String(tx.amountPaise),
      tx.createdAt,
      tx.id,
    ]
      .map(escapeCsvField)
      .join(',');
  });

  return '\uFEFF' + [headers.join(','), ...rows].join('\r\n');
}

export function triggerFileDownload(
  content: string,
  filename: string,
  mimeType: string
): void {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function shouldShowBackupReminder(
  lastBackupAt: string | null,
  reminderDays: number,
  transactionCount: number,
  now: Date = new Date()
): boolean {
  if (reminderDays <= 0 || transactionCount === 0) {
    return false;
  }
  if (!lastBackupAt) {
    return true;
  }
  const lastMs = Date.parse(lastBackupAt);
  if (Number.isNaN(lastMs)) {
    return true;
  }
  const diffDays = (now.getTime() - lastMs) / (1000 * 60 * 60 * 24);
  return diffDays >= reminderDays;
}

export function daysSinceBackup(
  lastBackupAt: string | null,
  now: Date = new Date()
): number | null {
  if (!lastBackupAt) {
    return null;
  }
  const lastMs = Date.parse(lastBackupAt);
  if (Number.isNaN(lastMs)) {
    return null;
  }
  return Math.max(0, Math.floor((now.getTime() - lastMs) / (1000 * 60 * 60 * 24)));
}
