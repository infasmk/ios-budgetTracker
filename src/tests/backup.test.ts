import { describe, expect, it } from 'vitest';
import { BudgetDatabase } from '../db/database';
import { createTransaction, getSettings } from '../db/repository';
import {
  buildTransactionsCsv,
  createBackupPayload,
  restoreBackupPayload,
  shouldShowBackupReminder,
  validateBackupPayload,
} from '../lib/backup';

function freshDb() {
  return new BudgetDatabase(`test-backup-${crypto.randomUUID()}`);
}

describe('Backup, Validation, CSV Export & Restore', () => {
  it('exports valid JSON backup, updates lastBackupAt, and restores cleanly in replace and merge modes', async () => {
    const sourceDb = freshDb();
    await createTransaction(
      {
        type: 'income',
        amountPaise: 250000,
        description: 'Freelance',
        date: '2026-12-10',
      },
      sourceDb
    );
    await createTransaction(
      {
        type: 'expense',
        amountPaise: 42500,
        category: 'Books',
        description: 'Design, Systems "Vol 1"',
        date: '2026-12-12',
      },
      sourceDb
    );

    const payload = await createBackupPayload(sourceDb);
    const settingsAfterExport = await getSettings(sourceDb);
    expect(settingsAfterExport.lastBackupAt).toBe(payload.exportedAt);

    const validation = validateBackupPayload(payload);
    expect(validation.valid).toBe(true);
    if (!validation.valid) return;
    expect(validation.summary.transactionCount).toBe(2);
    expect(validation.summary.customCategoryCount).toBe(1);

    // CSV verification with quoted commas and quotes
    const csv = buildTransactionsCsv(payload.transactions);
    expect(csv).toContain('"Design, Systems ""Vol 1"""');
    expect(csv).toContain('425.00');
    expect(csv).toContain('42500');

    // Restore into new DB in replace mode
    const targetDb = freshDb();
    await createTransaction(
      {
        type: 'expense',
        amountPaise: 10000,
        category: 'Food',
        description: 'Temporary',
        date: '2026-12-01',
      },
      targetDb
    );

    await restoreBackupPayload(validation.payload, 'replace', targetDb);
    expect(await targetDb.transactions.count()).toBe(2);
    expect(await targetDb.customCategories.count()).toBe(1);

    // Merge mode preserves additional existing entries
    await createTransaction(
      {
        type: 'expense',
        amountPaise: 15000,
        category: 'Split',
        description: 'Cab',
        date: '2026-12-20',
      },
      targetDb
    );
    await restoreBackupPayload(validation.payload, 'merge', targetDb);
    expect(await targetDb.transactions.count()).toBe(3);

    sourceDb.close();
    targetDb.close();
  });

  it('rejects malformed or tampered backup payloads', () => {
    expect(validateBackupPayload(null).valid).toBe(false);
    expect(
      validateBackupPayload({
        version: 99,
        transactions: [],
        customCategories: [],
      }).valid
    ).toBe(false);

    expect(
      validateBackupPayload({
        version: 1,
        transactions: [
          {
            id: '1',
            type: 'expense',
            amountPaise: -500,
            category: 'Food',
            date: '2026-12-01',
          },
        ],
        customCategories: [],
      }).valid
    ).toBe(false);

    expect(
      validateBackupPayload({
        version: 1,
        transactions: [
          {
            id: '1',
            type: 'expense',
            amountPaise: 500,
            category: '',
            date: '2026-12-01',
          },
        ],
        customCategories: [],
      }).valid
    ).toBe(false);

    expect(
      validateBackupPayload({
        version: 1,
        transactions: [
          {
            id: '1',
            type: 'income',
            amountPaise: 500,
            date: '2026-02-30',
          },
        ],
        customCategories: [],
      }).valid
    ).toBe(false);
  });

  it('evaluates backup reminder thresholds accurately', () => {
    const now = new Date('2026-12-27T12:00:00Z');
    expect(shouldShowBackupReminder(null, 7, 0, now)).toBe(false);
    expect(shouldShowBackupReminder(null, 0, 5, now)).toBe(false);
    expect(shouldShowBackupReminder(null, 7, 5, now)).toBe(true);
    expect(
      shouldShowBackupReminder('2026-12-25T12:00:00Z', 7, 5, now)
    ).toBe(false);
    expect(
      shouldShowBackupReminder('2026-12-19T12:00:00Z', 7, 5, now)
    ).toBe(true);
  });
});
