import {
  AlertCircle,
  Bell,
  CheckCircle2,
  ChevronRight,
  Download,
  FileSpreadsheet,
  HardDrive,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Tag,
  Target,
  Trash2,
  Upload,
  Wifi,
  WifiOff,
} from 'lucide-react';
import { useRef, useState } from 'react';
import { IOSActionSheet } from '../components/ui/action-sheet';
import { Button } from '../components/ui/button';
import { IOSCard, IOSInsetGroup, SectionLabel } from '../components/ui/card';
import { IOSSheet } from '../components/ui/sheet';
import { IOSSwitch } from '../components/ui/switch';
import {
  clearAllData,
  deleteCustomCategory,
  updateSettings,
} from '../db/repository';
import { usePwaInstall } from '../hooks/usePwaInstall';
import {
  buildTransactionsCsv,
  createBackupPayload,
  restoreBackupPayload,
  triggerFileDownload,
  validateBackupPayload,
  type BackupValidationSuccess,
} from '../lib/backup';
import {
  formatPaise,
  paiseToRupeesInput,
  parseRupeesToPaise,
  sanitizeAmountInput,
} from '../lib/currency';
import { getTodayDateString } from '../lib/dates';
import { triggerHaptic } from '../lib/haptics';
import { cn } from '../lib/utils';
import type {
  AppSettings,
  CustomCategory,
  Transaction,
} from '../types/budget';

export interface SettingsViewProps {
  transactions: Transaction[];
  customCategories: CustomCategory[];
  settings: AppSettings;
  onStatusMessage: (message: string) => void;
}

const REMINDER_OPTIONS = [
  { days: 7, label: 'Every 7 days' },
  { days: 14, label: 'Every 14 days' },
  { days: 30, label: 'Every 30 days' },
  { days: 0, label: 'Off' },
] as const;

export function SettingsView({
  transactions,
  customCategories,
  settings,
  onStatusMessage,
}: SettingsViewProps) {
  const pwa = usePwaInstall();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [budgetSheetOpen, setBudgetSheetOpen] = useState(false);
  const [budgetInput, setBudgetInput] = useState('');
  const [reminderSheetOpen, setReminderSheetOpen] = useState(false);
  const [categoriesSheetOpen, setCategoriesSheetOpen] = useState(false);
  const [installHelpOpen, setInstallHelpOpen] = useState(false);

  const [pendingRestore, setPendingRestore] =
    useState<BackupValidationSuccess | null>(null);
  const [importError, setImportError] = useState<string | null>(null);
  const [resetConfirmOpen, setResetConfirmOpen] = useState(false);

  const formattedLastBackup = settings.lastBackupAt
    ? new Intl.DateTimeFormat('en-IN', {
        dateStyle: 'medium',
        timeStyle: 'short',
      }).format(new Date(settings.lastBackupAt))
    : 'Never backed up';

  const currentReminderLabel =
    REMINDER_OPTIONS.find((opt) => opt.days === settings.backupReminderDays)
      ?.label ?? 'Every 7 days';

  const handleExportJson = async () => {
    triggerHaptic('light', settings.hapticsEnabled);
    const payload = await createBackupPayload();
    const filename = `folio-backup-${getTodayDateString()}.json`;
    triggerFileDownload(
      JSON.stringify(payload, null, 2),
      filename,
      'application/json'
    );
    onStatusMessage(`Exported ${payload.transactions.length} entries to JSON`);
  };

  const handleExportCsv = () => {
    triggerHaptic('light', settings.hapticsEnabled);
    const csv = buildTransactionsCsv(transactions);
    const filename = `folio-statement-${getTodayDateString()}.csv`;
    triggerFileDownload(csv, filename, 'text/csv;charset=utf-8');
    onStatusMessage(`Exported ${transactions.length} entries to CSV`);
  };

  const handleFileSelected = async (
    event: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;

    setImportError(null);
    try {
      const text = await file.text();
      const parsed = JSON.parse(text) as unknown;
      const result = validateBackupPayload(parsed);
      if (!result.valid) {
        triggerHaptic('warning', settings.hapticsEnabled);
        setImportError(result.error);
        return;
      }
      triggerHaptic('light', settings.hapticsEnabled);
      setPendingRestore(result);
    } catch {
      triggerHaptic('warning', settings.hapticsEnabled);
      setImportError('Selected file is not valid JSON.');
    }
  };

  const handleRestoreMode = async (mode: 'replace' | 'merge') => {
    if (!pendingRestore) return;
    const target = pendingRestore.payload;
    setPendingRestore(null);
    const result = await restoreBackupPayload(target, mode);
    triggerHaptic('success', settings.hapticsEnabled);
    onStatusMessage(
      mode === 'replace'
        ? `Restored ${result.restoredTransactions} transactions`
        : `Merged ${result.restoredTransactions} transactions`
    );
  };

  const handleOpenBudgetSheet = () => {
    setBudgetInput(
      settings.monthlyBudgetPaise
        ? paiseToRupeesInput(settings.monthlyBudgetPaise)
        : ''
    );
    setBudgetSheetOpen(true);
  };

  const handleSaveBudget = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!budgetInput.trim()) {
      await updateSettings({ monthlyBudgetPaise: null });
      triggerHaptic('light', settings.hapticsEnabled);
      setBudgetSheetOpen(false);
      onStatusMessage('Monthly target cleared');
      return;
    }
    const paise = parseRupeesToPaise(budgetInput);
    if (!paise) {
      triggerHaptic('warning', settings.hapticsEnabled);
      return;
    }
    await updateSettings({ monthlyBudgetPaise: paise });
    triggerHaptic('success', settings.hapticsEnabled);
    setBudgetSheetOpen(false);
    onStatusMessage(`Monthly target set to ${formatPaise(paise)}`);
  };

  const handleInstallClick = async () => {
    triggerHaptic('light', settings.hapticsEnabled);
    if (pwa.canPromptInstall) {
      const outcome = await pwa.promptInstall();
      if (outcome === 'accepted') {
        onStatusMessage('App installed on device');
      }
      return;
    }
    setInstallHelpOpen(true);
  };

  return (
    <div className="space-y-6 animate-ios-view">
      <div>
        <p className="text-[13px] font-semibold uppercase tracking-[0.05em] text-[#8E8E93]">
          Preferences
        </p>
        <h1 className="text-[32px] sm:text-[34px] font-bold tracking-[-0.025em] text-[#1C1C1E] leading-tight">
          Settings
        </h1>
      </div>

      {/* Offline & PWA Section */}
      <div>
        <SectionLabel>Offline & App</SectionLabel>
        <IOSInsetGroup className="divide-y divide-[#E5E5EA]/80">
          <div className="flex items-center justify-between gap-3 px-4 py-3.5">
            <div className="flex items-center gap-3">
              <span
                className={cn(
                  'h-8 w-8 rounded-[9px] flex items-center justify-center text-white',
                  pwa.isOnline ? 'bg-[#34C759]' : 'bg-[#FF9500]'
                )}
              >
                {pwa.isOnline ? (
                  <Wifi className="h-4 w-4" strokeWidth={2.1} />
                ) : (
                  <WifiOff className="h-4 w-4" strokeWidth={2.1} />
                )}
              </span>
              <div>
                <div className="text-[15px] font-medium text-[#1C1C1E]">
                  {pwa.isOnline ? 'Offline Ready' : 'Offline Mode Active'}
                </div>
                <div className="text-[12px] text-[#8E8E93]">
                  All data stored locally in IndexedDB
                </div>
              </div>
            </div>
            <span className="text-[13px] font-semibold text-[#8E8E93] tabular-nums">
              {transactions.length} entries
            </span>
          </div>

          <button
            type="button"
            onClick={handleInstallClick}
            className="w-full flex items-center justify-between gap-3 px-4 py-3.5 text-left hover:bg-[#F2F2F7]/65 transition-colors"
          >
            <div className="flex items-center gap-3">
              <span className="h-8 w-8 rounded-[9px] bg-[#007AFF] text-white flex items-center justify-center">
                <Smartphone className="h-4 w-4" strokeWidth={2.1} />
              </span>
              <div>
                <div className="text-[15px] font-medium text-[#1C1C1E]">
                  {pwa.isInstalled
                    ? 'Installed as Standalone App'
                    : 'Install on Home Screen'}
                </div>
                <div className="text-[12px] text-[#8E8E93]">
                  {pwa.isInstalled
                    ? 'Running in full-screen offline mode'
                    : pwa.canPromptInstall
                      ? 'Tap to install for instant offline access'
                      : 'View quick setup for iOS, Android & Desktop'}
                </div>
              </div>
            </div>
            <ChevronRight className="h-4 w-4 text-[#C7C7CC]" strokeWidth={2.2} />
          </button>
        </IOSInsetGroup>
      </div>

      {/* Budget & Experience */}
      <div>
        <SectionLabel>Budget & Feel</SectionLabel>
        <IOSInsetGroup className="divide-y divide-[#E5E5EA]/80">
          <button
            type="button"
            onClick={handleOpenBudgetSheet}
            className="w-full flex items-center justify-between gap-3 px-4 py-3.5 text-left hover:bg-[#F2F2F7]/65 transition-colors"
          >
            <div className="flex items-center gap-3">
              <span className="h-8 w-8 rounded-[9px] bg-[#5856D6] text-white flex items-center justify-center">
                <Target className="h-4 w-4" strokeWidth={2.1} />
              </span>
              <div>
                <div className="text-[15px] font-medium text-[#1C1C1E]">
                  Monthly Spend Target
                </div>
                <div className="text-[12px] text-[#8E8E93]">
                  Powers the Monthly Tracker outer ring
                </div>
              </div>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="text-[14px] font-semibold tabular-nums text-[#8E8E93]">
                {settings.monthlyBudgetPaise
                  ? formatPaise(settings.monthlyBudgetPaise)
                  : 'Not set'}
              </span>
              <ChevronRight className="h-4 w-4 text-[#C7C7CC]" strokeWidth={2.2} />
            </div>
          </button>

          <div className="flex items-center justify-between gap-3 px-4 py-3.5">
            <div className="flex items-center gap-3">
              <span className="h-8 w-8 rounded-[9px] bg-[#FF9500] text-white flex items-center justify-center">
                <Sparkles className="h-4 w-4" strokeWidth={2.1} />
              </span>
              <div>
                <div className="text-[15px] font-medium text-[#1C1C1E]">
                  Haptic Feedback
                </div>
                <div className="text-[12px] text-[#8E8E93]">
                  Subtle vibration on supported devices
                </div>
              </div>
            </div>
            <IOSSwitch
              aria-label="Toggle haptic feedback"
              checked={settings.hapticsEnabled}
              onCheckedChange={async (checked) => {
                await updateSettings({ hapticsEnabled: checked });
                if (checked) triggerHaptic('light', true);
              }}
            />
          </div>
        </IOSInsetGroup>
      </div>

      {/* Backup & Restore */}
      <div>
        <SectionLabel>Backup & Restore</SectionLabel>

        {importError && (
          <IOSCard className="p-3.5 mb-2.5 border-[#FF3B30]/35 bg-[#FF3B30]/[0.06]">
            <div className="flex items-start gap-2.5 text-[#D70015]">
              <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
              <div className="text-[13px] font-medium">{importError}</div>
            </div>
          </IOSCard>
        )}

        <IOSInsetGroup className="divide-y divide-[#E5E5EA]/80">
          <div className="flex items-center justify-between gap-3 px-4 py-3.5">
            <div className="flex items-center gap-3">
              <span className="h-8 w-8 rounded-[9px] bg-[#8E8E93] text-white flex items-center justify-center">
                <HardDrive className="h-4 w-4" strokeWidth={2.1} />
              </span>
              <span className="text-[15px] font-medium text-[#1C1C1E]">
                Last Backup
              </span>
            </div>
            <span className="text-[13px] font-medium text-[#8E8E93] text-right">
              {formattedLastBackup}
            </span>
          </div>

          <button
            type="button"
            onClick={() => setReminderSheetOpen(true)}
            className="w-full flex items-center justify-between gap-3 px-4 py-3.5 text-left hover:bg-[#F2F2F7]/65 transition-colors"
          >
            <div className="flex items-center gap-3">
              <span className="h-8 w-8 rounded-[9px] bg-[#FF2D55] text-white flex items-center justify-center">
                <Bell className="h-4 w-4" strokeWidth={2.1} />
              </span>
              <span className="text-[15px] font-medium text-[#1C1C1E]">
                Backup Reminder
              </span>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="text-[14px] text-[#8E8E93]">
                {currentReminderLabel}
              </span>
              <ChevronRight className="h-4 w-4 text-[#C7C7CC]" strokeWidth={2.2} />
            </div>
          </button>

          <button
            type="button"
            onClick={handleExportJson}
            className="w-full flex items-center justify-between gap-3 px-4 py-3.5 text-left hover:bg-[#F2F2F7]/65 transition-colors"
          >
            <div className="flex items-center gap-3">
              <span className="h-8 w-8 rounded-[9px] bg-[#007AFF] text-white flex items-center justify-center">
                <Download className="h-4 w-4" strokeWidth={2.1} />
              </span>
              <div>
                <div className="text-[15px] font-medium text-[#007AFF]">
                  Export JSON Backup
                </div>
                <div className="text-[12px] text-[#8E8E93]">
                  Full loss-less backup with custom categories
                </div>
              </div>
            </div>
            <ChevronRight className="h-4 w-4 text-[#C7C7CC]" strokeWidth={2.2} />
          </button>

          <button
            type="button"
            onClick={handleExportCsv}
            className="w-full flex items-center justify-between gap-3 px-4 py-3.5 text-left hover:bg-[#F2F2F7]/65 transition-colors"
          >
            <div className="flex items-center gap-3">
              <span className="h-8 w-8 rounded-[9px] bg-[#34C759] text-white flex items-center justify-center">
                <FileSpreadsheet className="h-4 w-4" strokeWidth={2.1} />
              </span>
              <div>
                <div className="text-[15px] font-medium text-[#1C1C1E]">
                  Export CSV Statement
                </div>
                <div className="text-[12px] text-[#8E8E93]">
                  Open cleanly in Numbers, Excel, or Sheets
                </div>
              </div>
            </div>
            <ChevronRight className="h-4 w-4 text-[#C7C7CC]" strokeWidth={2.2} />
          </button>

          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="w-full flex items-center justify-between gap-3 px-4 py-3.5 text-left hover:bg-[#F2F2F7]/65 transition-colors"
          >
            <div className="flex items-center gap-3">
              <span className="h-8 w-8 rounded-[9px] bg-[#AF52DE] text-white flex items-center justify-center">
                <Upload className="h-4 w-4" strokeWidth={2.1} />
              </span>
              <div>
                <div className="text-[15px] font-medium text-[#1C1C1E]">
                  Import / Restore JSON Backup
                </div>
                <div className="text-[12px] text-[#8E8E93]">
                  Validates integrity before replacing or merging
                </div>
              </div>
            </div>
            <ChevronRight className="h-4 w-4 text-[#C7C7CC]" strokeWidth={2.2} />
          </button>
        </IOSInsetGroup>

        <input
          ref={fileInputRef}
          type="file"
          accept=".json,application/json"
          aria-label="Import JSON Backup File"
          onChange={handleFileSelected}
          className="hidden"
        />
      </div>

      {/* Data Management */}
      <div>
        <SectionLabel>Data & Privacy</SectionLabel>
        <IOSInsetGroup className="divide-y divide-[#E5E5EA]/80">
          <button
            type="button"
            onClick={() => setCategoriesSheetOpen(true)}
            className="w-full flex items-center justify-between gap-3 px-4 py-3.5 text-left hover:bg-[#F2F2F7]/65 transition-colors"
          >
            <div className="flex items-center gap-3">
              <span className="h-8 w-8 rounded-[9px] bg-[#00C7BE] text-white flex items-center justify-center">
                <Tag className="h-4 w-4" strokeWidth={2.1} />
              </span>
              <span className="text-[15px] font-medium text-[#1C1C1E]">
                Custom Categories
              </span>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="text-[14px] text-[#8E8E93] tabular-nums">
                {customCategories.length}
              </span>
              <ChevronRight className="h-4 w-4 text-[#C7C7CC]" strokeWidth={2.2} />
            </div>
          </button>

          <button
            type="button"
            onClick={() => setResetConfirmOpen(true)}
            className="w-full flex items-center justify-between gap-3 px-4 py-3.5 text-left hover:bg-[#FF3B30]/[0.05] transition-colors"
          >
            <div className="flex items-center gap-3">
              <span className="h-8 w-8 rounded-[9px] bg-[#FF3B30] text-white flex items-center justify-center">
                <Trash2 className="h-4 w-4" strokeWidth={2.1} />
              </span>
              <span className="text-[15px] font-medium text-[#FF3B30]">
                Clear All Device Data
              </span>
            </div>
            <ChevronRight className="h-4 w-4 text-[#C7C7CC]" strokeWidth={2.2} />
          </button>
        </IOSInsetGroup>

        <div className="mt-4 flex items-center justify-center gap-2 text-[12px] text-[#8E8E93]">
          <ShieldCheck className="h-4 w-4 text-[#34C759]" strokeWidth={2} />
          <span>
            100% On-Device · No Accounts · Integer Paise Precision
          </span>
        </div>
      </div>

      {/* Monthly Spend Target Sheet */}
      <IOSSheet
        open={budgetSheetOpen}
        onOpenChange={setBudgetSheetOpen}
        title="Monthly Spend Target"
        description="Optional spending cap for your Monthly Tracker ring"
      >
        <form onSubmit={handleSaveBudget} className="space-y-4">
          <div className="ios-card px-4 py-5 flex items-baseline justify-center gap-1.5">
            <span className="text-[28px] font-bold text-[#8E8E93]">₹</span>
            <input
              type="text"
              inputMode="decimal"
              placeholder="e.g. 30000"
              value={budgetInput}
              onChange={(e) => setBudgetInput(sanitizeAmountInput(e.target.value))}
              className="w-44 bg-transparent text-center text-[36px] font-bold tabular-nums text-[#1C1C1E] placeholder:text-[#C7C7CC] focus:outline-none"
            />
          </div>
          <div className="grid grid-cols-2 gap-2.5">
            <Button
              variant="secondary"
              size="md"
              onClick={async () => {
                await updateSettings({ monthlyBudgetPaise: null });
                setBudgetSheetOpen(false);
                onStatusMessage('Monthly target cleared');
              }}
            >
              Clear Target
            </Button>
            <Button type="submit" variant="primary" size="md">
              Save Target
            </Button>
          </div>
        </form>
      </IOSSheet>

      {/* Reminder Frequency Sheet */}
      <IOSSheet
        open={reminderSheetOpen}
        onOpenChange={setReminderSheetOpen}
        title="Backup Reminder"
        description="Choose how often to remind you to export a JSON backup"
      >
        <IOSInsetGroup className="divide-y divide-[#E5E5EA]/80">
          {REMINDER_OPTIONS.map((opt) => {
            const active = settings.backupReminderDays === opt.days;
            return (
              <button
                key={opt.days}
                type="button"
                onClick={async () => {
                  await updateSettings({ backupReminderDays: opt.days });
                  triggerHaptic('selection', settings.hapticsEnabled);
                  setReminderSheetOpen(false);
                }}
                className="w-full flex items-center justify-between px-4 py-3.5 text-left hover:bg-[#F2F2F7]/65"
              >
                <span className="text-[15px] font-medium text-[#1C1C1E]">
                  {opt.label}
                </span>
                {active && (
                  <CheckCircle2
                    className="h-5 w-5 text-[#007AFF]"
                    strokeWidth={2.2}
                  />
                )}
              </button>
            );
          })}
        </IOSInsetGroup>
      </IOSSheet>

      {/* Custom Categories Sheet */}
      <IOSSheet
        open={categoriesSheetOpen}
        onOpenChange={setCategoriesSheetOpen}
        title="Custom Categories"
        description="Saved shortcuts created when selecting Other"
      >
        {customCategories.length > 0 ? (
          <IOSInsetGroup className="divide-y divide-[#E5E5EA]/80">
            {customCategories.map((cat) => (
              <div
                key={cat.id}
                className="flex items-center justify-between px-4 py-3"
              >
                <span className="text-[15px] font-medium text-[#1C1C1E]">
                  {cat.name}
                </span>
                <button
                  type="button"
                  aria-label={`Delete ${cat.name}`}
                  onClick={async () => {
                    await deleteCustomCategory(cat.id);
                    triggerHaptic('light', settings.hapticsEnabled);
                  }}
                  className="text-[#FF3B30] text-[14px] font-medium px-2 py-1 rounded-lg hover:bg-[#FF3B30]/8"
                >
                  Remove
                </button>
              </div>
            ))}
          </IOSInsetGroup>
        ) : (
          <IOSCard className="p-6 text-center text-[14px] text-[#8E8E93]">
            No custom categories saved yet. Choose “Other” when adding an
            expense to create one.
          </IOSCard>
        )}
      </IOSSheet>

      {/* Restore Confirmation Sheet */}
      <IOSSheet
        open={Boolean(pendingRestore)}
        onOpenChange={(open) => {
          if (!open) setPendingRestore(null);
        }}
        title="Restore Backup"
        description="Backup validated successfully"
      >
        {pendingRestore && (
          <div className="space-y-4">
            <IOSCard className="p-4 space-y-2.5">
              <div className="flex justify-between text-[14px]">
                <span className="text-[#8E8E93]">Exported</span>
                <span className="font-semibold text-[#1C1C1E]">
                  {new Intl.DateTimeFormat('en-IN', {
                    dateStyle: 'medium',
                    timeStyle: 'short',
                  }).format(new Date(pendingRestore.summary.exportedAt))}
                </span>
              </div>
              <div className="flex justify-between text-[14px]">
                <span className="text-[#8E8E93]">Transactions</span>
                <span className="font-semibold tabular-nums text-[#1C1C1E]">
                  {pendingRestore.summary.transactionCount}
                </span>
              </div>
              <div className="flex justify-between text-[14px]">
                <span className="text-[#8E8E93]">Custom Categories</span>
                <span className="font-semibold tabular-nums text-[#1C1C1E]">
                  {pendingRestore.summary.customCategoryCount}
                </span>
              </div>
              <div className="flex justify-between text-[14px] pt-2 border-t border-[#E5E5EA]">
                <span className="text-[#8E8E93]">Total Income / Expenses</span>
                <span className="font-semibold tabular-nums text-[#1C1C1E]">
                  {formatPaise(pendingRestore.summary.totalIncomePaise, {
                    compact: true,
                  })}{' '}
                  /{' '}
                  {formatPaise(pendingRestore.summary.totalExpensesPaise, {
                    compact: true,
                  })}
                </span>
              </div>
            </IOSCard>

            <div className="space-y-2.5">
              <Button
                variant="primary"
                size="lg"
                className="w-full"
                onClick={() => handleRestoreMode('merge')}
              >
                Merge with Existing Data
              </Button>
              <Button
                variant="softRed"
                size="lg"
                className="w-full"
                onClick={() => handleRestoreMode('replace')}
              >
                Replace All Current Data
              </Button>
            </div>
          </div>
        )}
      </IOSSheet>

      {/* Install Guide Sheet */}
      <IOSSheet
        open={installHelpOpen}
        onOpenChange={setInstallHelpOpen}
        title="Install Folio"
        description="Use offline like a native app on any device"
      >
        <IOSCard className="p-4 space-y-3 text-[14px] text-[#1C1C1E]">
          {pwa.isIosSafari ? (
            <>
              <p className="font-semibold">On iPhone & iPad (Safari):</p>
              <ol className="list-decimal list-inside space-y-1.5 text-[#636366]">
                <li>Tap the Share button in Safari’s toolbar.</li>
                <li>Scroll down and tap “Add to Home Screen”.</li>
                <li>Tap “Add” to launch Folio full-screen offline.</li>
              </ol>
            </>
          ) : (
            <>
              <p className="font-semibold">Install Offline PWA:</p>
              <ol className="list-decimal list-inside space-y-1.5 text-[#636366]">
                <li>
                  Open your browser menu or address bar install icon (Chrome,
                  Edge, or Safari).
                </li>
                <li>Select “Install Folio” or “Add to Home Screen”.</li>
                <li>
                  All transactions, calendar, and analytics continue working
                  without internet.
                </li>
              </ol>
            </>
          )}
        </IOSCard>
      </IOSSheet>

      {/* Clear All Data Confirmation */}
      <IOSActionSheet
        open={resetConfirmOpen}
        onOpenChange={setResetConfirmOpen}
        title="Clear All Local Data?"
        message="This permanently removes all transactions, custom categories, and settings stored on this device. Export a JSON backup first if you want to keep a copy."
        actions={[
          {
            label: 'Clear Everything',
            destructive: true,
            onClick: async () => {
              await clearAllData();
              setResetConfirmOpen(false);
              triggerHaptic('warning', settings.hapticsEnabled);
              onStatusMessage('All local data cleared');
            },
          },
        ]}
      />
    </div>
  );
}
