import Dexie, { type Table } from 'dexie';
import type {
  CustomCategory,
  SettingRecord,
  Transaction,
} from '../types/budget';

export const DEFAULT_DB_NAME = 'folio-budget-db';

export class BudgetDatabase extends Dexie {
  transactions!: Table<Transaction, string>;
  settings!: Table<SettingRecord, string>;
  customCategories!: Table<CustomCategory, string>;

  constructor(name: string = DEFAULT_DB_NAME) {
    super(name);
    this.version(1).stores({
      transactions: 'id, type, date, category, createdAt, [type+date]',
      settings: 'key',
      customCategories: 'id, &name, lastUsedAt',
    });
  }
}

export const db = new BudgetDatabase();
