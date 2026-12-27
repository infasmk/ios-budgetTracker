export type TransactionType = 'income' | 'expense';

export const PRESET_EXPENSE_CATEGORIES = [
  'Food',
  'Dress',
  'Petrol',
  'Date',
  'Split',
] as const;

export type PresetExpenseCategory = (typeof PRESET_EXPENSE_CATEGORIES)[number];

export interface Transaction {
  id: string;
  type: TransactionType;
  amountPaise: number;
  category?: string;
  isCustomCategory?: boolean;
  description: string;
  date: string; // YYYY-MM-DD in local calendar time
  createdAt: string; // ISO 8601 timestamp
  updatedAt: string; // ISO 8601 timestamp
}

export interface CustomCategory {
  id: string;
  name: string;
  createdAt: string;
  lastUsedAt: string;
}

export interface SettingRecord {
  key: string;
  value: unknown;
}

export interface AppSettings {
  hapticsEnabled: boolean;
  backupReminderDays: number; // 0 = off, 7, 14, 30
  lastBackupAt: string | null;
  monthlyBudgetPaise: number | null;
}

export const DEFAULT_APP_SETTINGS: AppSettings = {
  hapticsEnabled: true,
  backupReminderDays: 7,
  lastBackupAt: null,
  monthlyBudgetPaise: null,
};

export type TabId =
  | 'home'
  | 'transactions'
  | 'calendar'
  | 'analytics'
  | 'settings';

export interface TransactionInput {
  type: TransactionType;
  amountPaise: number;
  category?: string;
  isCustomCategory?: boolean;
  description?: string;
  date: string;
}

export interface BackupPayload {
  version: number;
  app: string;
  exportedAt: string;
  transactions: Transaction[];
  customCategories: CustomCategory[];
  settings: AppSettings;
}
