import { WifiOff } from 'lucide-react';
import { Suspense, lazy, useCallback, useEffect, useRef, useState } from 'react';
import {
  DesktopSidebar,
  FloatingQuickAddButton,
  MobileBottomTabBar,
} from './components/NavigationChrome';
import { QuickEntrySheet } from './components/QuickEntrySheet';
import { TransactionActionSheets } from './components/TransactionActionSheets';
import { FloatingToast } from './components/UndoToast';
import { deleteTransaction, restoreTransaction } from './db/repository';
import { useBudgetData } from './hooks/useBudgetData';
import { usePwaInstall } from './hooks/usePwaInstall';
import { createBackupPayload, triggerFileDownload } from './lib/backup';
import { formatPaise } from './lib/currency';
import {
  getCurrentMonthKey,
  getMonthKeyFromDate,
  getTodayDateString,
} from './lib/dates';
import { triggerHaptic } from './lib/haptics';
import type { TabId, Transaction, TransactionType } from './types/budget';
import { CalendarView } from './views/CalendarView';
import { HomeView } from './views/HomeView';
import { SettingsView } from './views/SettingsView';
import { TransactionsView } from './views/TransactionsView';

const AnalyticsView = lazy(() =>
  import('./views/AnalyticsView').then((mod) => ({
    default: mod.AnalyticsView,
  }))
);

interface ToastState {
  message: string;
  undoTransaction?: Transaction;
}

export function App() {
  const { transactions, customCategories, settings, isLoading } =
    useBudgetData();
  const pwa = usePwaInstall();

  const [activeTab, setActiveTab] = useState<TabId>('home');
  const [selectedMonth, setSelectedMonth] = useState<string>(() =>
    getCurrentMonthKey()
  );

  // Quick Entry / Edit sheet state
  const [entrySheetOpen, setEntrySheetOpen] = useState(false);
  const [entryInitialType, setEntryInitialType] =
    useState<TransactionType>('expense');
  const [entryInitialDate, setEntryInitialDate] = useState<string | undefined>(
    undefined
  );
  const [editingTransaction, setEditingTransaction] =
    useState<Transaction | null>(null);

  // Action & Delete confirmation sheets
  const [actionSheetTx, setActionSheetTx] = useState<Transaction | null>(null);
  const [confirmDeleteTx, setConfirmDeleteTx] = useState<Transaction | null>(
    null
  );

  // Toast / Undo
  const [toast, setToast] = useState<ToastState | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  // Session dismiss for backup reminder
  const [reminderDismissed, setReminderDismissed] = useState(false);

  const showToast = useCallback(
    (next: ToastState, durationMs: number = 3200) => {
      if (toastTimerRef.current !== null) {
        window.clearTimeout(toastTimerRef.current);
      }
      setToast(next);
      toastTimerRef.current = window.setTimeout(() => {
        setToast(null);
        toastTimerRef.current = null;
      }, durationMs);
    },
    []
  );

  useEffect(() => {
    return () => {
      if (toastTimerRef.current !== null) {
        window.clearTimeout(toastTimerRef.current);
      }
    };
  }, []);

  const openQuickAdd = useCallback(
    (type: TransactionType = 'expense', date?: string) => {
      triggerHaptic('light', settings.hapticsEnabled);
      setEditingTransaction(null);
      setEntryInitialType(type);
      setEntryInitialDate(date);
      setEntrySheetOpen(true);
    },
    [settings.hapticsEnabled]
  );

  const handleEditTransaction = useCallback((tx: Transaction) => {
    setEditingTransaction(tx);
    setEntryInitialType(tx.type);
    setEntryInitialDate(tx.date);
    setEntrySheetOpen(true);
  }, []);

  const handleDeleteConfirmed = useCallback(
    async (tx: Transaction) => {
      const deleted = await deleteTransaction(tx.id);
      if (deleted) {
        triggerHaptic('medium', settings.hapticsEnabled);
        showToast(
          {
            message: 'Transaction deleted',
            undoTransaction: deleted,
          },
          6500
        );
      }
    },
    [settings.hapticsEnabled, showToast]
  );

  const handleUndoDelete = useCallback(async () => {
    if (!toast?.undoTransaction) return;
    const txToRestore = toast.undoTransaction;
    setToast(null);
    await restoreTransaction(txToRestore);
    triggerHaptic('success', settings.hapticsEnabled);
    showToast({ message: 'Transaction restored' }, 2600);
  }, [toast, settings.hapticsEnabled, showToast]);

  const handleQuickBackup = useCallback(async () => {
    triggerHaptic('light', settings.hapticsEnabled);
    const payload = await createBackupPayload();
    const filename = `folio-backup-${getTodayDateString()}.json`;
    triggerFileDownload(
      JSON.stringify(payload, null, 2),
      filename,
      'application/json'
    );
    showToast({ message: 'JSON backup exported' }, 3000);
  }, [settings.hapticsEnabled, showToast]);

  return (
    <div className="min-h-dvh bg-[#F2F2F7] text-[#1C1C1E] flex">
      {/* Desktop Sidebar Navigation */}
      <DesktopSidebar
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        onOpenQuickAdd={() => openQuickAdd('expense')}
        hapticsEnabled={settings.hapticsEnabled}
        isOnline={pwa.isOnline}
      />

      {/* Main Content Canvas */}
      <div className="flex-1 min-w-0 flex flex-col">
        {!pwa.isOnline && (
          <div className="sticky top-0 z-30 ios-header-glass px-4 py-2 flex items-center justify-center gap-2 text-[12px] font-semibold text-[#1C1C1E]">
            <WifiOff className="h-3.5 w-3.5 text-[#FF9500]" strokeWidth={2.2} />
            <span>Offline Mode · Data saved locally on device</span>
          </div>
        )}

        <main className="w-full max-w-[920px] mx-auto px-4 sm:px-6 lg:px-8 pt-5 sm:pt-7 pb-[calc(7.5rem+env(safe-area-inset-bottom))] lg:pb-24">
          {isLoading ? (
            <div className="space-y-4 animate-pulse">
              <div className="h-10 w-44 rounded-2xl bg-[#E5E5EA]" />
              <div className="h-52 rounded-[22px] bg-white/80" />
              <div className="h-36 rounded-[22px] bg-white/80" />
            </div>
          ) : (
            <>
              {activeTab === 'home' && (
                <HomeView
                  transactions={transactions}
                  settings={settings}
                  selectedMonth={selectedMonth}
                  onSelectMonth={setSelectedMonth}
                  onQuickAdd={(type) => openQuickAdd(type)}
                  onSelectTransaction={setActionSheetTx}
                  onNavigateTab={setActiveTab}
                  onQuickBackup={handleQuickBackup}
                  reminderDismissed={reminderDismissed}
                  onDismissReminder={() => setReminderDismissed(true)}
                />
              )}

              {activeTab === 'transactions' && (
                <TransactionsView
                  transactions={transactions}
                  customCategories={customCategories}
                  selectedMonth={selectedMonth}
                  onSelectMonth={setSelectedMonth}
                  hapticsEnabled={settings.hapticsEnabled}
                  onSelectTransaction={setActionSheetTx}
                />
              )}

              {activeTab === 'calendar' && (
                <CalendarView
                  transactions={transactions}
                  selectedMonth={selectedMonth}
                  onSelectMonth={setSelectedMonth}
                  hapticsEnabled={settings.hapticsEnabled}
                  onSelectTransaction={setActionSheetTx}
                  onAddForDate={(date, type = 'expense') =>
                    openQuickAdd(type, date)
                  }
                />
              )}

              {activeTab === 'analytics' && (
                <Suspense
                  fallback={
                    <div className="space-y-4 animate-pulse">
                      <div className="h-10 w-44 rounded-2xl bg-[#E5E5EA]" />
                      <div className="h-72 rounded-[22px] bg-white/80" />
                    </div>
                  }
                >
                  <AnalyticsView
                    transactions={transactions}
                    selectedMonth={selectedMonth}
                    onSelectMonth={setSelectedMonth}
                    hapticsEnabled={settings.hapticsEnabled}
                  />
                </Suspense>
              )}

              {activeTab === 'settings' && (
                <SettingsView
                  transactions={transactions}
                  customCategories={customCategories}
                  settings={settings}
                  onStatusMessage={(msg) => showToast({ message: msg }, 3000)}
                />
              )}
            </>
          )}
        </main>
      </div>

      {/* Floating Mobile Bottom Tab Bar */}
      <MobileBottomTabBar
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        hapticsEnabled={settings.hapticsEnabled}
      />

      {/* Floating Circular + Button */}
      <FloatingQuickAddButton onClick={() => openQuickAdd('expense')} />

      {/* Quick Transaction Entry & Edit Bottom Sheet */}
      <QuickEntrySheet
        open={entrySheetOpen}
        onOpenChange={(open) => {
          setEntrySheetOpen(open);
          if (!open) {
            setEditingTransaction(null);
          }
        }}
        initialType={entryInitialType}
        initialDate={entryInitialDate}
        editingTransaction={editingTransaction}
        customCategories={customCategories}
        hapticsEnabled={settings.hapticsEnabled}
        onSaved={(tx, isEdit) => {
          setSelectedMonth(getMonthKeyFromDate(tx.date));
          showToast(
            {
              message: isEdit
                ? `Updated ${formatPaise(tx.amountPaise)}`
                : `Saved ${tx.type === 'income' ? 'income' : tx.category ?? 'expense'} ${formatPaise(tx.amountPaise)}`,
            },
            2600
          );
        }}
      />

      {/* Native iOS Action & Delete Confirmation Sheets */}
      <TransactionActionSheets
        selectedTransaction={actionSheetTx}
        confirmDeleteTransaction={confirmDeleteTx}
        onCloseActionSheet={() => setActionSheetTx(null)}
        onCloseConfirmDelete={() => setConfirmDeleteTx(null)}
        onEdit={handleEditTransaction}
        onRequestDelete={setConfirmDeleteTx}
        onConfirmDelete={handleDeleteConfirmed}
      />

      {/* Undo / Status Pill Toast */}
      <FloatingToast
        message={toast?.message ?? null}
        actionLabel={toast?.undoTransaction ? 'Undo' : undefined}
        onAction={toast?.undoTransaction ? handleUndoDelete : undefined}
        onDismiss={() => setToast(null)}
      />
    </div>
  );
}

export default App;
