import { useEffect, useRef, useState } from 'react';
import {
  ArrowDownCircle,
  ArrowUpCircle,
  Calendar as CalendarIcon,
  FileText,
  Tag,
} from 'lucide-react';
import {
  createTransaction,
  isPresetExpenseCategory,
  updateTransaction,
} from '../db/repository';
import {
  paiseToRupeesInput,
  parseRupeesToPaise,
  sanitizeAmountInput,
} from '../lib/currency';
import { getTodayDateString } from '../lib/dates';
import { triggerHaptic } from '../lib/haptics';
import { cn } from '../lib/utils';
import {
  PRESET_EXPENSE_CATEGORIES,
  type CustomCategory,
  type Transaction,
  type TransactionType,
} from '../types/budget';
import { Button } from './ui/button';
import { CategoryGlyph } from './ui/category-icon';
import { IOSSheet } from './ui/sheet';

export interface QuickEntrySheetProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  initialType?: TransactionType;
  initialDate?: string;
  editingTransaction?: Transaction | null;
  customCategories: CustomCategory[];
  hapticsEnabled: boolean;
  onSaved?: (tx: Transaction, isEdit: boolean) => void;
}

function getInitialExpenseState(
  editingTransaction: Transaction | null,
  customCategories: CustomCategory[]
): { selectedChip: string; customCategoryInput: string } {
  if (!editingTransaction || editingTransaction.type !== 'expense') {
    return { selectedChip: 'Food', customCategoryInput: '' };
  }
  const cat = editingTransaction.category?.trim() || 'Food';
  const isKnownSavedCustom = customCategories.some(
    (c) => c.name.toLowerCase() === cat.toLowerCase()
  );
  if (isPresetExpenseCategory(cat) || isKnownSavedCustom) {
    return { selectedChip: cat, customCategoryInput: '' };
  }
  return { selectedChip: 'Other', customCategoryInput: cat };
}

function QuickEntryForm({
  onOpenChange,
  initialType,
  initialDate,
  editingTransaction,
  customCategories,
  hapticsEnabled,
  onSaved,
}: Omit<QuickEntrySheetProps, 'open'> & {
  initialType: TransactionType;
  editingTransaction: Transaction | null;
}) {
  const isEditing = Boolean(editingTransaction);
  const initialExpense = getInitialExpenseState(
    editingTransaction,
    customCategories
  );

  const [type, setType] = useState<TransactionType>(
    editingTransaction ? editingTransaction.type : initialType
  );
  const [amountInput, setAmountInput] = useState<string>(
    editingTransaction ? paiseToRupeesInput(editingTransaction.amountPaise) : ''
  );
  const [selectedChip, setSelectedChip] = useState<string>(
    initialExpense.selectedChip
  );
  const [customCategoryInput, setCustomCategoryInput] = useState<string>(
    initialExpense.customCategoryInput
  );
  const [description, setDescription] = useState<string>(
    editingTransaction?.description ?? ''
  );
  const [date, setDate] = useState<string>(
    editingTransaction?.date ?? initialDate ?? getTodayDateString()
  );
  const [error, setError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  const amountRef = useRef<HTMLInputElement>(null);
  const customCatRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const timer = setTimeout(() => {
      amountRef.current?.focus();
    }, 120);
    return () => clearTimeout(timer);
  }, []);

  const handleTypeSwitch = (nextType: TransactionType) => {
    if (nextType === type) return;
    triggerHaptic('selection', hapticsEnabled);
    setType(nextType);
    setError(null);
  };

  const handleChipSelect = (chip: string) => {
    triggerHaptic('selection', hapticsEnabled);
    setSelectedChip(chip);
    setError(null);
    if (chip === 'Other') {
      setTimeout(() => customCatRef.current?.focus(), 60);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSaving) return;

    const amountPaise = parseRupeesToPaise(amountInput);
    if (!amountPaise) {
      triggerHaptic('warning', hapticsEnabled);
      setError('Enter a valid amount greater than ₹0.');
      amountRef.current?.focus();
      return;
    }

    let resolvedCategory: string | undefined;
    if (type === 'expense') {
      if (selectedChip === 'Other') {
        const trimmed = customCategoryInput.trim();
        if (!trimmed) {
          triggerHaptic('warning', hapticsEnabled);
          setError('Enter a custom category name.');
          customCatRef.current?.focus();
          return;
        }
        resolvedCategory = trimmed;
      } else {
        resolvedCategory = selectedChip;
      }
    }

    setIsSaving(true);
    setError(null);

    try {
      const payload = {
        type,
        amountPaise,
        ...(type === 'expense' ? { category: resolvedCategory } : {}),
        description,
        date,
      };

      const saved = editingTransaction
        ? await updateTransaction(editingTransaction.id, payload)
        : await createTransaction(payload);

      triggerHaptic('success', hapticsEnabled);
      onOpenChange(false);
      onSaved?.(saved, Boolean(editingTransaction));
    } catch (err) {
      triggerHaptic('warning', hapticsEnabled);
      setError(
        err instanceof Error ? err.message : 'Unable to save transaction.'
      );
    } finally {
      setIsSaving(false);
    }
  };

  const isIncome = type === 'income';
  const savedCustomNames = customCategories
    .map((c) => c.name)
    .filter((name) => !isPresetExpenseCategory(name) && name !== 'Other');

  return (
    <form onSubmit={handleSubmit} className="space-y-3">
      {/* Segmented Type Selector */}
      <div
        role="tablist"
        aria-label="Transaction type"
        className="grid grid-cols-2 gap-1.5 rounded-[16px] bg-[#E5E5EA]/75 p-1"
      >
        <button
          type="button"
          role="tab"
          aria-selected={isIncome}
          onClick={() => handleTypeSwitch('income')}
          className={cn(
            'h-11 rounded-[12px] font-semibold text-[15px] flex items-center justify-center gap-2 transition-all duration-200 active:scale-[0.98]',
            isIncome
              ? 'bg-[#34C759] text-white shadow-[0_6px_16px_rgba(52,199,89,0.28)]'
              : 'text-[#1C1C1E]/75 hover:text-[#1C1C1E]'
          )}
        >
          <ArrowUpCircle className="h-[18px] w-[18px]" strokeWidth={2} />
          <span>Income</span>
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={!isIncome}
          onClick={() => handleTypeSwitch('expense')}
          className={cn(
            'h-11 rounded-[12px] font-semibold text-[15px] flex items-center justify-center gap-2 transition-all duration-200 active:scale-[0.98]',
            !isIncome
              ? 'bg-[#FF3B30] text-white shadow-[0_6px_16px_rgba(255,59,48,0.28)]'
              : 'text-[#1C1C1E]/75 hover:text-[#1C1C1E]'
          )}
        >
          <ArrowDownCircle className="h-[18px] w-[18px]" strokeWidth={2} />
          <span>Expense</span>
        </button>
      </div>

      {/* Prominent ₹ Amount Card */}
      <div className="ios-card px-4 py-3.5 flex flex-col items-center justify-center text-center">
        <span className="text-[11px] font-semibold uppercase tracking-[0.06em] text-[#8E8E93] mb-1">
          {isIncome ? 'Income Amount' : 'Expense Amount'}
        </span>
        <div className="flex items-baseline justify-center gap-1.5 w-full max-w-[280px]">
          <span
            className={cn(
              'text-[32px] font-bold leading-none select-none transition-colors',
              isIncome ? 'text-[#34C759]' : 'text-[#FF3B30]'
            )}
          >
            ₹
          </span>
          <input
            ref={amountRef}
            type="text"
            inputMode="decimal"
            aria-label="Amount in Rupees"
            placeholder="0"
            value={amountInput}
            onChange={(e) => {
              setAmountInput(sanitizeAmountInput(e.target.value));
              if (error) setError(null);
            }}
            className="w-full max-w-[210px] bg-transparent text-center text-[40px] leading-tight font-bold tracking-tight tabular-nums text-[#1C1C1E] placeholder:text-[#C7C7CC] focus:outline-none"
          />
        </div>
      </div>

      {/* Expense Categories (hidden for Income as requested: "No income categories") */}
      {!isIncome && (
        <div className="ios-card p-3 space-y-2.5">
          <div className="flex items-center justify-between px-0.5">
            <span className="text-[13px] font-semibold text-[#8E8E93]">
              Category
            </span>
            {savedCustomNames.length > 0 && (
              <span className="text-[12px] text-[#8E8E93]">
                Includes custom
              </span>
            )}
          </div>

          <div className="flex flex-wrap gap-1.5">
            {PRESET_EXPENSE_CATEGORIES.map((cat) => {
              const active = selectedChip === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => handleChipSelect(cat)}
                  className={cn(
                    'inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[13.5px] font-medium transition-all active:scale-95 border',
                    active
                      ? 'bg-[#1C1C1E] text-white border-[#1C1C1E] shadow-[0_4px_12px_rgba(28,28,30,0.2)]'
                      : 'bg-[#F2F2F7] text-[#1C1C1E] border-transparent hover:bg-[#E5E5EA]/80'
                  )}
                >
                  <CategoryGlyph
                    type="expense"
                    category={cat}
                    className="h-3.5 w-3.5"
                  />
                  <span>{cat}</span>
                </button>
              );
            })}

            {savedCustomNames.map((cat) => {
              const active = selectedChip === cat;
              return (
                <button
                  key={`custom-${cat}`}
                  type="button"
                  onClick={() => handleChipSelect(cat)}
                  className={cn(
                    'inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[13.5px] font-medium transition-all active:scale-95 border',
                    active
                      ? 'bg-[#1C1C1E] text-white border-[#1C1C1E] shadow-[0_4px_12px_rgba(28,28,30,0.2)]'
                      : 'bg-[#F2F2F7] text-[#1C1C1E] border-transparent hover:bg-[#E5E5EA]/80'
                  )}
                >
                  <Tag className="h-3.5 w-3.5" strokeWidth={1.9} />
                  <span>{cat}</span>
                </button>
              );
            })}

            <button
              type="button"
              onClick={() => handleChipSelect('Other')}
              className={cn(
                'inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[13.5px] font-medium transition-all active:scale-95 border',
                selectedChip === 'Other'
                  ? 'bg-[#007AFF] text-white border-[#007AFF] shadow-[0_4px_12px_rgba(0,122,255,0.25)]'
                  : 'bg-[#F2F2F7] text-[#1C1C1E] border-transparent hover:bg-[#E5E5EA]/80'
              )}
            >
              <Tag className="h-3.5 w-3.5" strokeWidth={1.9} />
              <span>Other</span>
            </button>
          </div>

          {selectedChip === 'Other' && (
            <div className="pt-0.5">
              <label className="sr-only" htmlFor="custom-category-input">
                Custom category name
              </label>
              <div className="flex items-center gap-2.5 rounded-[13px] bg-[#F2F2F7] px-3 py-2 border border-[#007AFF]/35">
                <Tag className="h-4 w-4 text-[#007AFF] shrink-0" strokeWidth={2} />
                <input
                  id="custom-category-input"
                  ref={customCatRef}
                  type="text"
                  maxLength={28}
                  placeholder="Enter custom category (e.g. Coffee, Bills)"
                  value={customCategoryInput}
                  onChange={(e) => {
                    setCustomCategoryInput(e.target.value);
                    if (error) setError(null);
                  }}
                  className="w-full bg-transparent text-[14.5px] text-[#1C1C1E] placeholder:text-[#8E8E93] focus:outline-none"
                />
              </div>
            </div>
          )}
        </div>
      )}

      {/* Description & Date Grouped iOS Inputs */}
      <div className="ios-inset-group divide-y divide-[#E5E5EA]/85">
        <label className="flex items-center gap-3 px-4 py-3">
          <FileText
            className="h-[18px] w-[18px] text-[#8E8E93] shrink-0"
            strokeWidth={1.9}
          />
          <span className="sr-only">Description</span>
          <input
            type="text"
            maxLength={80}
            placeholder={
              isIncome
                ? 'Optional description (e.g. Salary, Bonus)'
                : 'Optional note (e.g. Lunch with friends)'
            }
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            className="w-full bg-transparent text-[15px] text-[#1C1C1E] placeholder:text-[#8E8E93] focus:outline-none"
          />
        </label>

        <label className="flex items-center justify-between gap-3 px-4 py-3">
          <span className="flex items-center gap-3 text-[15px] font-medium text-[#1C1C1E]">
            <CalendarIcon
              className="h-[18px] w-[18px] text-[#007AFF] shrink-0"
              strokeWidth={1.9}
            />
            <span>Date</span>
          </span>
          <input
            type="date"
            aria-label="Transaction Date"
            value={date}
            onChange={(e) => {
              if (e.target.value) setDate(e.target.value);
            }}
            className="bg-[#F2F2F7] text-[#1C1C1E] text-[14px] font-semibold tabular-nums rounded-[10px] px-3 py-1.5 border border-[#E5E5EA]/80 focus:outline-none focus:ring-2 focus:ring-[#007AFF]/40"
          />
        </label>
      </div>

      {error && (
        <p
          role="alert"
          className="text-[13px] font-medium text-[#FF3B30] px-1 text-center"
        >
          {error}
        </p>
      )}

      <div className="sticky bottom-0 -mx-5 px-5 pt-2.5 pb-1 bg-[#F2F2F7]/92 backdrop-blur-md border-t border-[#E5E5EA]/70">
        <Button
          type="submit"
          variant={isIncome ? 'income' : 'expense'}
          size="lg"
          disabled={isSaving}
          className="w-full"
        >
          {isSaving
            ? 'Saving...'
            : isEditing
              ? 'Save Changes'
              : 'Save Transaction'}
        </Button>
      </div>
    </form>
  );
}

export function QuickEntrySheet({
  open,
  onOpenChange,
  initialType = 'expense',
  initialDate,
  editingTransaction = null,
  customCategories,
  hapticsEnabled,
  onSaved,
}: QuickEntrySheetProps) {
  const isEditing = Boolean(editingTransaction);
  const formKey = `${editingTransaction?.id ?? 'new'}-${initialType}-${initialDate ?? 'today'}`;

  return (
    <IOSSheet
      open={open}
      onOpenChange={onOpenChange}
      title={isEditing ? 'Edit Transaction' : 'New Transaction'}
      description={
        isEditing
          ? 'Update details stored on this device'
          : 'Fast offline entry in Indian Rupees'
      }
    >
      {open && (
        <QuickEntryForm
          key={formKey}
          onOpenChange={onOpenChange}
          initialType={initialType}
          initialDate={initialDate}
          editingTransaction={editingTransaction}
          customCategories={customCategories}
          hapticsEnabled={hapticsEnabled}
          onSaved={onSaved}
        />
      )}
    </IOSSheet>
  );
}
