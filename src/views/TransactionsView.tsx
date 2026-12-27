import { Search, X } from 'lucide-react';
import { useMemo, useState } from 'react';
import { MonthSelector } from '../components/MonthSelector';
import { TransactionRow } from '../components/TransactionRow';
import { Button } from '../components/ui/button';
import { IOSCard, IOSInsetGroup } from '../components/ui/card';
import { sortTransactionsNewestFirst } from '../lib/analytics';
import { formatPaise } from '../lib/currency';
import { formatDateHeader, getMonthKeyFromDate } from '../lib/dates';
import { triggerHaptic } from '../lib/haptics';
import { cn } from '../lib/utils';
import {
  PRESET_EXPENSE_CATEGORIES,
  type CustomCategory,
  type Transaction,
} from '../types/budget';

export interface TransactionsViewProps {
  transactions: Transaction[];
  customCategories: CustomCategory[];
  selectedMonth: string;
  onSelectMonth: (monthKey: string) => void;
  hapticsEnabled: boolean;
  onSelectTransaction: (tx: Transaction) => void;
}

type TypeFilter = 'all' | 'income' | 'expense';
type ScopeFilter = 'month' | 'all';

export function TransactionsView({
  transactions,
  customCategories,
  selectedMonth,
  onSelectMonth,
  hapticsEnabled,
  onSelectTransaction,
}: TransactionsViewProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [typeFilter, setTypeFilter] = useState<TypeFilter>('all');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [scope, setScope] = useState<ScopeFilter>('month');

  const availableCategories = useMemo(() => {
    const set = new Set<string>(PRESET_EXPENSE_CATEGORIES);
    for (const c of customCategories) {
      set.add(c.name);
    }
    for (const tx of transactions) {
      if (tx.type === 'expense' && tx.category) {
        set.add(tx.category);
      }
    }
    return Array.from(set);
  }, [customCategories, transactions]);

  const filtered = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    return sortTransactionsNewestFirst(transactions).filter((tx) => {
      if (scope === 'month' && getMonthKeyFromDate(tx.date) !== selectedMonth) {
        return false;
      }
      if (typeFilter !== 'all' && tx.type !== typeFilter) {
        return false;
      }
      if (
        typeFilter !== 'income' &&
        categoryFilter !== 'all' &&
        (tx.type !== 'expense' || tx.category !== categoryFilter)
      ) {
        return false;
      }
      if (query) {
        const hay = [
          tx.description,
          tx.category ?? '',
          tx.type,
          tx.date,
          formatPaise(tx.amountPaise),
        ]
          .join(' ')
          .toLowerCase();
        if (!hay.includes(query)) {
          return false;
        }
      }
      return true;
    });
  }, [transactions, scope, selectedMonth, typeFilter, categoryFilter, searchQuery]);

  const groupedByDate = useMemo(() => {
    const groups: Array<{
      date: string;
      items: Transaction[];
      netPaise: number;
    }> = [];
    const map = new Map<string, Transaction[]>();

    for (const tx of filtered) {
      const list = map.get(tx.date) ?? [];
      list.push(tx);
      map.set(tx.date, list);
    }

    for (const [date, items] of map.entries()) {
      let netPaise = 0;
      for (const item of items) {
        netPaise += item.type === 'income' ? item.amountPaise : -item.amountPaise;
      }
      groups.push({ date, items, netPaise });
    }

    return groups;
  }, [filtered]);

  const filteredNetPaise = useMemo(() => {
    let net = 0;
    for (const tx of filtered) {
      net += tx.type === 'income' ? tx.amountPaise : -tx.amountPaise;
    }
    return net;
  }, [filtered]);

  const hasActiveFilters =
    searchQuery.trim() !== '' ||
    typeFilter !== 'all' ||
    categoryFilter !== 'all';

  return (
    <div className="space-y-4 animate-ios-view">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-[13px] font-semibold uppercase tracking-[0.05em] text-[#8E8E93]">
            Ledger
          </p>
          <h1 className="text-[32px] sm:text-[34px] font-bold tracking-[-0.025em] text-[#1C1C1E] leading-tight">
            Transactions
          </h1>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          {scope === 'month' && (
            <MonthSelector
              selectedMonth={selectedMonth}
              onSelectMonth={onSelectMonth}
              transactions={transactions}
              hapticsEnabled={hapticsEnabled}
              compact
            />
          )}

          <div className="inline-flex rounded-full bg-[#E5E5EA]/75 p-1">
            {(['month', 'all'] as const).map((item) => (
              <button
                key={item}
                type="button"
                onClick={() => {
                  triggerHaptic('selection', hapticsEnabled);
                  setScope(item);
                }}
                className={cn(
                  'px-3 py-1 rounded-full text-[13px] font-semibold transition-all',
                  scope === item
                    ? 'bg-white text-[#1C1C1E] shadow-[0_1px_4px_rgba(0,0,0,0.08)]'
                    : 'text-[#8E8E93]'
                )}
              >
                {item === 'month' ? 'Month' : 'All Time'}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* iOS Search Bar + Type Segmented Filter */}
      <div className="space-y-2.5">
        <div className="flex items-center gap-2.5 rounded-[14px] bg-[#E5E5EA]/70 px-3.5 py-2.5 focus-within:bg-white focus-within:ring-2 focus-within:ring-[#007AFF]/35 transition-all">
          <Search className="h-4 w-4 text-[#8E8E93] shrink-0" strokeWidth={2} />
          <input
            type="search"
            aria-label="Search transactions"
            placeholder="Search notes, categories, or amounts"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full bg-transparent text-[15px] text-[#1C1C1E] placeholder:text-[#8E8E93] focus:outline-none"
          />
          {searchQuery && (
            <button
              type="button"
              aria-label="Clear search"
              onClick={() => setSearchQuery('')}
              className="h-5 w-5 rounded-full bg-[#C7C7CC] text-white flex items-center justify-center shrink-0"
            >
              <X className="h-3 w-3" strokeWidth={2.5} />
            </button>
          )}
        </div>

        {/* Segmented Type Filter */}
        <div className="grid grid-cols-3 gap-1 rounded-[13px] bg-[#E5E5EA]/75 p-1">
          {(
            [
              { id: 'all', label: 'All' },
              { id: 'income', label: 'Income' },
              { id: 'expense', label: 'Expenses' },
            ] as const
          ).map((tab) => {
            const active = typeFilter === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => {
                  triggerHaptic('selection', hapticsEnabled);
                  setTypeFilter(tab.id);
                  if (tab.id === 'income') {
                    setCategoryFilter('all');
                  }
                }}
                className={cn(
                  'py-1.5 rounded-[10px] text-[13px] font-semibold transition-all',
                  active
                    ? 'bg-white text-[#1C1C1E] shadow-[0_2px_6px_rgba(0,0,0,0.08)]'
                    : 'text-[#636366]'
                )}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        {/* Category Filter Chips */}
        {typeFilter !== 'income' && availableCategories.length > 0 && (
          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar py-0.5">
            <button
              type="button"
              onClick={() => {
                triggerHaptic('selection', hapticsEnabled);
                setCategoryFilter('all');
              }}
              className={cn(
                'px-3 py-1.5 rounded-full text-[13px] font-medium whitespace-nowrap transition-all shrink-0',
                categoryFilter === 'all'
                  ? 'bg-[#1C1C1E] text-white'
                  : 'bg-white text-[#636366] border border-[#E5E5EA]'
              )}
            >
              All Categories
            </button>
            {availableCategories.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => {
                  triggerHaptic('selection', hapticsEnabled);
                  setCategoryFilter(cat);
                }}
                className={cn(
                  'px-3 py-1.5 rounded-full text-[13px] font-medium whitespace-nowrap transition-all shrink-0',
                  categoryFilter === cat
                    ? 'bg-[#007AFF] text-white'
                    : 'bg-white text-[#636366] border border-[#E5E5EA]'
                )}
              >
                {cat}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Results Strip */}
      <div className="flex items-center justify-between px-1 text-[13px] text-[#8E8E93]">
        <span>
          {filtered.length}{' '}
          {filtered.length === 1 ? 'transaction' : 'transactions'}
        </span>
        {filtered.length > 0 && (
          <span className="font-semibold tabular-nums text-[#1C1C1E]">
            Net{' '}
            <span
              className={
                filteredNetPaise < 0 ? 'text-[#FF3B30]' : 'text-[#34C759]'
              }
            >
              {formatPaise(filteredNetPaise, { showSign: true })}
            </span>
          </span>
        )}
      </div>

      {/* Date-Grouped List */}
      {groupedByDate.length > 0 ? (
        <div className="space-y-4">
          {groupedByDate.map((group) => (
            <div key={group.date}>
              <div className="flex items-center justify-between px-1.5 mb-1.5">
                <span className="text-[13px] font-semibold text-[#8E8E93]">
                  {formatDateHeader(group.date)}
                </span>
                <span className="text-[12px] font-semibold tabular-nums text-[#8E8E93]">
                  {formatPaise(group.netPaise, { showSign: true })}
                </span>
              </div>

              <IOSInsetGroup className="divide-y divide-[#E5E5EA]/75">
                {group.items.map((tx) => (
                  <TransactionRow
                    key={tx.id}
                    transaction={tx}
                    onSelect={onSelectTransaction}
                  />
                ))}
              </IOSInsetGroup>
            </div>
          ))}
        </div>
      ) : (
        <IOSCard className="p-8 text-center space-y-3">
          <p className="text-[16px] font-semibold text-[#1C1C1E]">
            {hasActiveFilters
              ? 'No matching transactions'
              : 'No transactions found'}
          </p>
          <p className="text-[14px] text-[#8E8E93]">
            {hasActiveFilters
              ? 'Try clearing your search or switching filters.'
              : 'Tap the + button to log an income or expense entry.'}
          </p>
          {hasActiveFilters && (
            <Button
              variant="softBlue"
              size="sm"
              onClick={() => {
                setSearchQuery('');
                setTypeFilter('all');
                setCategoryFilter('all');
              }}
            >
              Clear Filters
            </Button>
          )}
        </IOSCard>
      )}
    </div>
  );
}
