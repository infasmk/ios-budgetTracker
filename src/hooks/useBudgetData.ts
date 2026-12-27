import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../db/database';
import { getSettings } from '../db/repository';
import {
  DEFAULT_APP_SETTINGS,
  type AppSettings,
  type CustomCategory,
  type Transaction,
} from '../types/budget';

export interface BudgetDataState {
  transactions: Transaction[];
  customCategories: CustomCategory[];
  settings: AppSettings;
  isLoading: boolean;
}

export function useBudgetData(): BudgetDataState {
  const transactions = useLiveQuery(
    () => db.transactions.toArray(),
    [],
    undefined
  );

  const customCategories = useLiveQuery(
    () => db.customCategories.orderBy('lastUsedAt').reverse().toArray(),
    [],
    undefined
  );

  const settings = useLiveQuery(() => getSettings(db), [], undefined);

  const isLoading =
    transactions === undefined ||
    customCategories === undefined ||
    settings === undefined;

  return {
    transactions: transactions ?? [],
    customCategories: customCategories ?? [],
    settings: settings ?? DEFAULT_APP_SETTINGS,
    isLoading,
  };
}
