import React, { useState } from 'react';
import type { Expense, ExpenseCategory } from '../../types';
import { fromPaisa, toPaisa } from '../../utils/money';
import { Button, Modal } from '../ui';

export function ExpenseFormModal({
  open,
  onClose,
  today,
  actorName,
  editing,
  onSave,
}: {
  open: boolean;
  onClose: () => void;
  today: string;
  actorName: string;
  editing?: Expense | null;
  onSave: (data: {
    date: string;
    category: ExpenseCategory;
    title: string;
    amount: number;
    paidAmount?: number;
    paidBy: string;
    note: string;
  }) => Promise<void>;
}) {
  const [date, setDate] = useState(editing?.date ?? today);
  const [category, setCategory] = useState<ExpenseCategory>(editing?.category ?? 'meal_bazaar');
  const [title, setTitle] = useState(editing?.title ?? '');
  const [amountBDT, setAmountBDT] = useState(editing ? String(fromPaisa(editing.amount)) : '');
  const [paidBDT, setPaidBDT] = useState(
    editing ? String(fromPaisa(editing.paidAmount)) : ''
  );
  const [paidBy, setPaidBy] = useState(editing?.paidBy ?? actorName);
  const [note, setNote] = useState(editing?.note ?? '');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  React.useEffect(() => {
    if (editing) {
      setDate(editing.date);
      setCategory(editing.category);
      setTitle(editing.title);
      setAmountBDT(String(fromPaisa(editing.amount)));
      setPaidBDT(String(fromPaisa(editing.paidAmount)));
      setPaidBy(editing.paidBy);
      setNote(editing.note);
    } else {
      setDate(today);
      setCategory('meal_bazaar');
      setTitle('');
      setAmountBDT('');
      setPaidBDT('');
      setPaidBy(actorName);
      setNote('');
    }
    setError('');
    setSubmitting(false);
  }, [editing, today, actorName, open]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const amt = Number(amountBDT);
    if (!title.trim()) {
      setError('Title is required.');
      return;
    }
    if (!Number.isFinite(amt) || amt <= 0) {
      setError('Amount must be greater than 0.');
      return;
    }
    const paidVal = category === 'fixed_bill' && paidBDT !== '' ? Number(paidBDT) : amt;
    if (!Number.isFinite(paidVal) || paidVal < 0 || paidVal > amt) {
      setError('Paid amount must be between 0 and total amount.');
      return;
    }
    setError('');
    setSubmitting(true);
    try {
      await onSave({
        date,
        category,
        title,
        amount: toPaisa(amt),
        paidAmount: toPaisa(paidVal),
        paidBy,
        note,
      });
      onClose();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Could not save expense.';
      setError(msg);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal open={open} onClose={onClose} title={editing ? 'Edit Expense' : 'Add Expense'}>
      <form onSubmit={handleSubmit} className="space-y-3">
        {error && (
          <p className="rounded-xl bg-terracotta-rust px-3 py-2 text-xs font-semibold text-white">
            {error}
          </p>
        )}

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-xs font-semibold text-forest-ink">Category</label>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value as ExpenseCategory)}
              className="min-h-[44px] w-full rounded-xl border border-border-sand bg-cream-ivory px-3 text-sm text-forest-ink"
            >
              <option value="meal_bazaar">1. Daily Meal Bazaar (মিল বাজার)</option>
              <option value="fixed_bill">2. Fixed / Utility Bill</option>
              <option value="advance_bazaar">3. Next-Month Advance Bazaar (অগ্রিম)</option>
              <option value="external">4. External Adjustment / Receivable</option>
            </select>
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-forest-ink">Date</label>
            <input
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="min-h-[44px] w-full rounded-xl border border-border-sand bg-cream-ivory px-3 text-sm text-forest-ink"
            />
          </div>
        </div>

        <div>
          <label className="mb-1 block text-xs font-semibold text-forest-ink">Title</label>
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="e.g., Rui Fish & Vegetables"
            className="min-h-[44px] w-full rounded-xl border border-border-sand bg-cream-ivory px-3 text-sm text-forest-ink"
          />
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-xs font-semibold text-forest-ink">
              Total Amount (BDT)
            </label>
            <input
              type="number"
              min="1"
              step="1"
              value={amountBDT}
              onChange={(e) => setAmountBDT(e.target.value)}
              className="tabular-nums min-h-[44px] w-full rounded-xl border border-border-sand bg-cream-ivory px-3 text-sm font-bold text-forest-ink"
            />
          </div>
          {category === 'fixed_bill' && (
            <div>
              <label className="mb-1 block text-xs font-semibold text-forest-ink">
                Paid So Far (BDT)
              </label>
              <input
                type="number"
                min="0"
                step="1"
                value={paidBDT}
                onChange={(e) => setPaidBDT(e.target.value)}
                placeholder={amountBDT || 'Same as total'}
                className="tabular-nums min-h-[44px] w-full rounded-xl border border-border-sand bg-cream-ivory px-3 text-sm font-bold text-forest-ink"
              />
            </div>
          )}
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-xs font-semibold text-forest-ink">Paid By</label>
            <input
              type="text"
              value={paidBy}
              onChange={(e) => setPaidBy(e.target.value)}
              className="min-h-[44px] w-full rounded-xl border border-border-sand bg-cream-ivory px-3 text-sm text-forest-ink"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-forest-ink">Note</label>
            <input
              type="text"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Optional details"
              className="min-h-[44px] w-full rounded-xl border border-border-sand bg-cream-ivory px-3 text-sm text-forest-ink"
            />
          </div>
        </div>

        <div className="flex justify-end gap-2 pt-2">
          <Button type="button" variant="outline" onClick={onClose} disabled={submitting}>
            Cancel
          </Button>
          <Button type="submit" variant="positive" disabled={submitting}>
            {submitting ? 'Saving…' : editing ? 'Update Expense' : 'Save Expense'}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
