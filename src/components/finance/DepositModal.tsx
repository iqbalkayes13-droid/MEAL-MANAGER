import React, { useState } from 'react';
import type { Member, MonthSettings, PaymentMethod } from '../../types';
import { formatBDT, fromPaisa, splitDepositPaisa, toPaisa } from '../../utils/money';
import { Button, Modal } from '../ui';

export function DepositModal({
  open,
  onClose,
  members,
  settings,
  defaultMemberId,
  today,
  actorName,
  onSubmit,
}: {
  open: boolean;
  onClose: () => void;
  members: Member[];
  settings: MonthSettings;
  defaultMemberId?: string;
  today: string;
  actorName: string;
  onSubmit: (data: {
    memberId: string;
    date: string;
    amount: number;
    manualSplit?: { mealPart: number; fixedPart: number };
    method: PaymentMethod;
    receivedBy: string;
    note: string;
  }) => Promise<void>;
}) {
  const [memberId, setMemberId] = useState(defaultMemberId ?? members[0]?.id ?? '');
  const [amountBDT, setAmountBDT] = useState(String(fromPaisa(settings.monthlyDeposit)));
  const [date, setDate] = useState(today);
  const [method, setMethod] = useState<PaymentMethod>('bKash');
  const [receivedBy, setReceivedBy] = useState(actorName);
  const [note, setNote] = useState('');
  const [useManualSplit, setUseManualSplit] = useState(false);
  const [manualMealBDT, setManualMealBDT] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  React.useEffect(() => {
    if (defaultMemberId) setMemberId(defaultMemberId);
  }, [defaultMemberId]);

  const parsedAmount = Number(amountBDT) || 0;
  const amountPaisa = toPaisa(parsedAmount);
  const autoSplit = splitDepositPaisa(
    amountPaisa,
    settings.mealFundPortion,
    settings.monthlyDeposit
  );

  const manualMealPaisa = toPaisa(Number(manualMealBDT) || 0);
  const manualFixedPaisa = Math.max(0, amountPaisa - manualMealPaisa);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!memberId) {
      setError('Please select a member.');
      return;
    }
    if (parsedAmount <= 0) {
      setError('Amount must be greater than 0.');
      return;
    }
    if (useManualSplit && manualMealPaisa > amountPaisa) {
      setError('Meal fund portion cannot exceed total amount.');
      return;
    }
    setError('');
    setSubmitting(true);
    try {
      await onSubmit({
        memberId,
        date,
        amount: amountPaisa,
        manualSplit: useManualSplit
          ? { mealPart: manualMealPaisa, fixedPart: manualFixedPaisa }
          : undefined,
        method,
        receivedBy,
        note,
      });
      onClose();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Could not save deposit.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal open={open} onClose={onClose} title="Record Member Deposit">
      <form onSubmit={handleSubmit} className="space-y-3">
        {error && (
          <p className="rounded-xl bg-terracotta-rust px-3 py-2 text-xs font-semibold text-white">
            {error}
          </p>
        )}

        <div>
          <label className="mb-1 block text-xs font-semibold text-forest-ink">Member</label>
          <select
            value={memberId}
            onChange={(e) => setMemberId(e.target.value)}
            className="min-h-[44px] w-full rounded-xl border border-border-sand bg-cream-ivory px-3 text-sm text-forest-ink"
          >
            {members.map((m) => (
              <option key={m.id} value={m.id}>
                {m.name} ({m.flatRoom})
              </option>
            ))}
          </select>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="mb-1 block text-xs font-semibold text-forest-ink">
              Amount (BDT)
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

        <div className="rounded-xl border border-border-sand bg-pale-meadow p-3 text-xs">
          <div className="flex items-center justify-between">
            <span className="font-bold text-forest-ink">Split Preview</span>
            <label className="flex items-center gap-1.5 font-semibold text-forest-ink">
              <input
                type="checkbox"
                checked={useManualSplit}
                onChange={(e) => setUseManualSplit(e.target.checked)}
              />
              Manual split
            </label>
          </div>
          {!useManualSplit ? (
            <p className="tabular-nums mt-1 text-forest-ink">
              Meal Fund: <strong>{formatBDT(autoSplit.mealPart)}</strong> • Fixed Fund:{' '}
              <strong>{formatBDT(autoSplit.fixedPart)}</strong>
            </p>
          ) : (
            <div className="mt-2 grid grid-cols-2 gap-2">
              <div>
                <label className="block text-[11px] font-semibold">Meal Part (BDT)</label>
                <input
                  type="number"
                  min="0"
                  value={manualMealBDT}
                  onChange={(e) => setManualMealBDT(e.target.value)}
                  className="tabular-nums min-h-[38px] w-full rounded-lg border border-border-sand bg-cream-ivory px-2 text-xs"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold">Fixed Part (BDT)</label>
                <p className="tabular-nums mt-2 font-bold text-forest-ink">
                  {formatBDT(manualFixedPaisa)}
                </p>
              </div>
            </div>
          )}
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="mb-1 block text-xs font-semibold text-forest-ink">Method</label>
            <select
              value={method}
              onChange={(e) => setMethod(e.target.value as PaymentMethod)}
              className="min-h-[44px] w-full rounded-xl border border-border-sand bg-cream-ivory px-3 text-sm text-forest-ink"
            >
              <option value="bKash">bKash</option>
              <option value="Nagad">Nagad</option>
              <option value="cash">Cash</option>
              <option value="other">Other</option>
            </select>
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-forest-ink">
              Received By
            </label>
            <input
              type="text"
              value={receivedBy}
              onChange={(e) => setReceivedBy(e.target.value)}
              className="min-h-[44px] w-full rounded-xl border border-border-sand bg-cream-ivory px-3 text-sm text-forest-ink"
            />
          </div>
        </div>

        <div>
          <label className="mb-1 block text-xs font-semibold text-forest-ink">Note</label>
          <input
            type="text"
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="Optional note or trx ID"
            className="min-h-[44px] w-full rounded-xl border border-border-sand bg-cream-ivory px-3 text-sm text-forest-ink"
          />
        </div>

        <div className="flex justify-end gap-2 pt-2">
          <Button type="button" variant="outline" onClick={onClose} disabled={submitting}>
            Cancel
          </Button>
          <Button type="submit" variant="positive" disabled={submitting}>
            {submitting ? 'Saving…' : 'Save Deposit'}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
