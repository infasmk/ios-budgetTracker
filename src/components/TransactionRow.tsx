import { formatPaise } from '../lib/currency';
import { formatCompactDate } from '../lib/dates';
import { cn } from '../lib/utils';
import type { Transaction } from '../types/budget';
import { CategoryIconBadge } from './ui/category-icon';

export interface TransactionRowProps {
  transaction: Transaction;
  onSelect?: (transaction: Transaction) => void;
  showDateSubtitle?: boolean;
}

export function TransactionRow({
  transaction,
  onSelect,
  showDateSubtitle = false,
}: TransactionRowProps) {
  const isIncome = transaction.type === 'income';
  const title = isIncome
    ? transaction.description || 'Income'
    : transaction.category || 'Expense';

  const subtitle = isIncome
    ? showDateSubtitle
      ? formatCompactDate(transaction.date)
      : 'Income'
    : [
        transaction.description,
        showDateSubtitle ? formatCompactDate(transaction.date) : null,
      ]
        .filter(Boolean)
        .join(' · ') || 'Expense';

  return (
    <button
      type="button"
      onClick={() => onSelect?.(transaction)}
      className={cn(
        'w-full flex items-center justify-between gap-3 px-4 py-3 text-left transition-colors hover:bg-[#F2F2F7]/65 active:bg-[#E5E5EA]/60 focus-visible:outline-none focus-visible:bg-[#F2F2F7]'
      )}
    >
      <div className="flex items-center gap-3 min-w-0">
        <CategoryIconBadge
          type={transaction.type}
          category={transaction.category}
          size="md"
        />
        <div className="min-w-0">
          <div className="text-[15px] font-semibold text-[#1C1C1E] truncate">
            {title}
          </div>
          <div className="text-[13px] text-[#8E8E93] truncate">{subtitle}</div>
        </div>
      </div>

      <div
        className={cn(
          'text-[16px] font-semibold tabular-nums shrink-0',
          isIncome ? 'text-[#34C759]' : 'text-[#FF3B30]'
        )}
      >
        {formatPaise(isIncome ? transaction.amountPaise : -transaction.amountPaise, {
          showSign: true,
        })}
      </div>
    </button>
  );
}
