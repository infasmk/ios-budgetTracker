import { Pencil, Trash2 } from 'lucide-react';
import { formatPaise } from '../lib/currency';
import { formatDateHeader } from '../lib/dates';
import type { Transaction } from '../types/budget';
import { IOSActionSheet } from './ui/action-sheet';
import { CategoryIconBadge } from './ui/category-icon';

export interface TransactionActionSheetsProps {
  selectedTransaction: Transaction | null;
  confirmDeleteTransaction: Transaction | null;
  onCloseActionSheet: () => void;
  onCloseConfirmDelete: () => void;
  onEdit: (tx: Transaction) => void;
  onRequestDelete: (tx: Transaction) => void;
  onConfirmDelete: (tx: Transaction) => void;
}

export function TransactionActionSheets({
  selectedTransaction,
  confirmDeleteTransaction,
  onCloseActionSheet,
  onCloseConfirmDelete,
  onEdit,
  onRequestDelete,
  onConfirmDelete,
}: TransactionActionSheetsProps) {
  const tx = selectedTransaction;
  const isIncome = tx?.type === 'income';

  return (
    <>
      <IOSActionSheet
        open={Boolean(tx)}
        onOpenChange={(open) => {
          if (!open) onCloseActionSheet();
        }}
        headerContent={
          tx ? (
            <div className="flex flex-col items-center text-center gap-1.5 py-1">
              <CategoryIconBadge
                type={tx.type}
                category={tx.category}
                size="lg"
              />
              <div className="text-[16px] font-semibold text-[#1C1C1E]">
                {isIncome ? tx.description || 'Income' : tx.category || 'Expense'}
              </div>
              {!isIncome && tx.description && (
                <div className="text-[13px] text-[#8E8E93]">{tx.description}</div>
              )}
              <div
                className={
                  isIncome
                    ? 'text-[24px] font-bold tabular-nums text-[#34C759]'
                    : 'text-[24px] font-bold tabular-nums text-[#FF3B30]'
                }
              >
                {formatPaise(
                  isIncome ? tx.amountPaise : -tx.amountPaise,
                  { showSign: true }
                )}
              </div>
              <div className="text-[12px] text-[#8E8E93]">
                {formatDateHeader(tx.date)}
              </div>
            </div>
          ) : null
        }
        actions={
          tx
            ? [
                {
                  label: 'Edit Transaction',
                  icon: <Pencil className="h-[18px] w-[18px]" strokeWidth={1.9} />,
                  onClick: () => {
                    onCloseActionSheet();
                    onEdit(tx);
                  },
                },
                {
                  label: 'Delete Transaction',
                  destructive: true,
                  icon: <Trash2 className="h-[18px] w-[18px]" strokeWidth={1.9} />,
                  onClick: () => {
                    onCloseActionSheet();
                    onRequestDelete(tx);
                  },
                },
              ]
            : []
        }
      />

      <IOSActionSheet
        open={Boolean(confirmDeleteTransaction)}
        onOpenChange={(open) => {
          if (!open) onCloseConfirmDelete();
        }}
        title="Delete Transaction?"
        message={
          confirmDeleteTransaction
            ? `Remove ${formatPaise(confirmDeleteTransaction.amountPaise)} ${confirmDeleteTransaction.type === 'income' ? 'income' : confirmDeleteTransaction.category ?? 'expense'} entry? You can undo right after.`
            : undefined
        }
        actions={
          confirmDeleteTransaction
            ? [
                {
                  label: 'Delete',
                  destructive: true,
                  onClick: () => {
                    const target = confirmDeleteTransaction;
                    onCloseConfirmDelete();
                    onConfirmDelete(target);
                  },
                },
              ]
            : []
        }
      />
    </>
  );
}
