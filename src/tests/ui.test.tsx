import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import App from '../App';
import { QuickEntrySheet } from '../components/QuickEntrySheet';
import { db } from '../db/database';
import { clearAllData, createTransaction } from '../db/repository';

describe('QuickEntrySheet Flow', () => {
  it('hides categories for Income and reveals custom field when Other is chosen for Expense', async () => {
    await clearAllData(db);

    const savedList: string[] = [];
    render(
      <QuickEntrySheet
        open={true}
        onOpenChange={() => {}}
        initialType="income"
        customCategories={[]}
        hapticsEnabled={false}
        onSaved={(tx) => savedList.push(tx.id)}
      />
    );

    // Income should NOT display expense category chips
    expect(screen.queryByRole('button', { name: 'Food' })).toBeNull();

    // Switch to Expense
    fireEvent.click(screen.getByRole('tab', { name: /expense/i }));
    expect(screen.getByRole('button', { name: 'Food' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Dress' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Petrol' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Date' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Split' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Other' })).toBeInTheDocument();

    // Tap Other -> reveals custom category text input
    fireEvent.click(screen.getByRole('button', { name: 'Other' }));
    const customInput = screen.getByPlaceholderText(/enter custom category/i);
    expect(customInput).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText('Amount in Rupees'), {
      target: { value: '249.50' },
    });
    fireEvent.change(customInput, { target: { value: 'Parking' } });
    fireEvent.click(screen.getByRole('button', { name: /save transaction/i }));

    await waitFor(async () => {
      expect(savedList).toHaveLength(1);
      const stored = await db.transactions.toArray();
      expect(stored).toHaveLength(1);
      expect(stored[0].amountPaise).toBe(24950);
      expect(stored[0].category).toBe('Parking');
      expect(stored[0].isCustomCategory).toBe(true);
    });
  });
});

describe('Full App CRUD, Navigation, Edit, Delete & Undo', () => {
  it('completes end-to-end Income + Expense entry, Transactions filtering, Edit, Delete & Undo', async () => {
    await clearAllData(db);

    render(<App />);

    // Wait for loading state to resolve with empty DB (no dummy transactions!)
    await waitFor(() => {
      expect(screen.getByText(/Overview/i)).toBeInTheDocument();
      expect(screen.getByText(/No entries for/i)).toBeInTheDocument();
    });

    // 1. Tap green Total Income card on Home -> opens Quick Entry on Income
    fireEvent.click(screen.getByRole('button', { name: /total income/i }));
    fireEvent.change(screen.getByLabelText('Amount in Rupees'), {
      target: { value: '5000' },
    });
    fireEvent.change(screen.getByPlaceholderText(/optional description/i), {
      target: { value: 'Freelance Stipend' },
    });
    fireEvent.click(screen.getByRole('button', { name: /save transaction/i }));

    await waitFor(() => {
      expect(screen.getByText('Freelance Stipend')).toBeInTheDocument();
    });

    // 2. Tap floating + button -> Expense -> Food -> 1250 -> Save
    fireEvent.click(
      screen.getByRole('button', { name: 'Quick add transaction' })
    );
    fireEvent.click(screen.getByRole('button', { name: 'Food' }));
    fireEvent.change(screen.getByLabelText('Amount in Rupees'), {
      target: { value: '1250' },
    });
    fireEvent.change(screen.getByPlaceholderText(/optional note/i), {
      target: { value: 'Team Lunch' },
    });
    fireEvent.click(screen.getByRole('button', { name: /save transaction/i }));

    await waitFor(
      () => {
        expect(screen.getByText(/Team Lunch/)).toBeInTheDocument();
        expect(screen.getByText('₹3,750')).toBeInTheDocument();
      },
      { timeout: 2500 }
    );

    // 3. Navigate to Transactions tab, search, tap Team Lunch -> Action Sheet -> Edit -> Delete -> Undo
    const txNavButtons = screen.getAllByRole('button', {
      name: /transactions/i,
    });
    fireEvent.click(txNavButtons[0]);

    await waitFor(() => {
      expect(screen.getByPlaceholderText(/search notes/i)).toBeInTheDocument();
    });

    fireEvent.change(screen.getByPlaceholderText(/search notes/i), {
      target: { value: 'Team Lunch' },
    });

    // Open Action Sheet for Team Lunch
    fireEvent.click(screen.getByRole('button', { name: /food.*team lunch/i }));
    await waitFor(() => {
      expect(
        screen.getByRole('button', { name: 'Edit Transaction' })
      ).toBeInTheDocument();
    });

    // Edit amount to 1500
    fireEvent.click(screen.getByRole('button', { name: 'Edit Transaction' }));
    fireEvent.change(screen.getByLabelText('Amount in Rupees'), {
      target: { value: '1500' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Save Changes' }));

    await waitFor(async () => {
      const all = await db.transactions.toArray();
      const updated = all.find((t) => t.description === 'Team Lunch');
      expect(updated?.amountPaise).toBe(150000);
    });

    // Re-open Action Sheet and Delete -> Confirm -> Undo
    fireEvent.click(screen.getByRole('button', { name: /food.*team lunch/i }));
    fireEvent.click(screen.getByRole('button', { name: 'Delete Transaction' }));
    fireEvent.click(screen.getByRole('button', { name: 'Delete' }));

    await waitFor(() => {
      expect(screen.getByText('Transaction deleted')).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole('button', { name: 'Undo' }));

    await waitFor(async () => {
      expect(screen.getByText('Transaction restored')).toBeInTheDocument();
      const all = await db.transactions.toArray();
      expect(all).toHaveLength(2);
    });
  });

  it('keeps all-time Cash Balance, Income, and Expenses visible across month switches for irregular 6-month/yearly income', async () => {
    await clearAllData(db);

    // Income arrived 6 months earlier (June 2026), expense in current month (Dec 2026)
    await createTransaction(
      {
        type: 'income',
        amountPaise: 10000000, // ₹1,00,000
        description: 'Half-Yearly Bonus',
        date: '2026-06-15',
      },
      db
    );
    await createTransaction(
      {
        type: 'expense',
        amountPaise: 800000, // ₹8,000
        category: 'Food',
        description: 'Groceries',
        date: '2026-12-10',
      },
      db
    );

    render(<App />);

    await waitFor(() => {
      // Hero Cash Balance shows all-time balance ₹92,000 even in Dec 2026
      expect(screen.getByText('Cash Balance')).toBeInTheDocument();
      expect(screen.getByText('₹92,000')).toBeInTheDocument();
      expect(
        within(
          screen.getByRole('button', { name: /total income/i })
        ).getByText('₹1,00,000')
      ).toBeInTheDocument();
      expect(
        within(
          screen.getByRole('button', { name: /total expenses/i })
        ).getByText('₹8,000')
      ).toBeInTheDocument();
    });

    // Switch to Next Month (January 2027) with zero entries in that month
    fireEvent.click(screen.getByRole('button', { name: 'Next month' }));

    await waitFor(() => {
      expect(
        screen.getByText(/Monthly Tracker · January 2027/i)
      ).toBeInTheDocument();
      // All-Time Cash Balance, Income & Expenses remain visible!
      expect(screen.getByText('₹92,000')).toBeInTheDocument();
      const incomeCard = screen.getByRole('button', { name: /total income/i });
      const expenseCard = screen.getByRole('button', {
        name: /total expenses/i,
      });
      expect(within(incomeCard).getByText('₹1,00,000')).toBeInTheDocument();
      expect(within(incomeCard).getByText('Jan 2027: ₹0')).toBeInTheDocument();
      expect(within(expenseCard).getByText('₹8,000')).toBeInTheDocument();
      expect(within(expenseCard).getByText('Jan 2027: ₹0')).toBeInTheDocument();
    });
  });
});
