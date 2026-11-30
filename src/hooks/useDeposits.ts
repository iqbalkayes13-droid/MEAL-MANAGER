import { useCallback, useMemo } from 'react';
import { getDataAdapter } from '../data/adapterFactory';
import type { AuditLogEntry, Deposit, ExtraCharge, MonthSettings, PaymentMethod } from '../types';
import { splitDepositPaisa } from '../utils/money';
import { useCollection } from './useCollection';
import { useTime } from './useTime';

export function useDeposits(targetMonthKey?: string) {
  const { monthKey: currentMonthKey, now } = useTime();
  const activeMonth = targetMonthKey ?? currentMonthKey;
  const adapter = getDataAdapter();

  const filters = useMemo(
    () => [{ field: 'monthKey', op: '==' as const, value: activeMonth }],
    [activeMonth]
  );

  const { data: rawDeposits, loading: depositsLoading } = useCollection<Deposit>(
    'deposits',
    filters
  );
  const { data: rawExtras, loading: extrasLoading } = useCollection<ExtraCharge>(
    'extraCharges',
    filters
  );

  const deposits = useMemo(
    () => [...rawDeposits].sort((a, b) => b.date.localeCompare(a.date)),
    [rawDeposits]
  );

  const extraCharges = useMemo(
    () => [...rawExtras].sort((a, b) => b.date.localeCompare(a.date)),
    [rawExtras]
  );

  const recordDeposit = useCallback(
    async (
      input: {
        memberId: string;
        date: string;
        amount: number; // paisa
        manualSplit?: { mealPart: number; fixedPart: number };
        method: PaymentMethod;
        receivedBy: string;
        note: string;
      },
      settings: MonthSettings,
      actor: string
    ) => {
      const split = input.manualSplit
        ? input.manualSplit
        : splitDepositPaisa(input.amount, settings.mealFundPortion, settings.monthlyDeposit);

      const id = `dep_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
      const deposit: Deposit = {
        id,
        monthKey: input.date.slice(0, 7),
        memberId: input.memberId,
        date: input.date,
        amount: input.amount,
        mealPart: split.mealPart,
        fixedPart: split.fixedPart,
        method: input.method,
        receivedBy: input.receivedBy.trim() || actor,
        note: input.note.trim(),
      };

      await adapter.set('deposits', id, deposit);

      const audit: AuditLogEntry = {
        id: `aud_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        monthKey: deposit.monthKey,
        at: now.toISOString(),
        actor,
        action: 'RECORD_DEPOSIT',
        entity: `member:${deposit.memberId}`,
        before: '0',
        after: `${deposit.amount} (${deposit.method})`,
      };
      await adapter.set('auditLog', audit.id, audit);
    },
    [adapter, now]
  );

  const addExtraCharge = useCallback(
    async (input: {
      memberId: string;
      label: string;
      amount: number;
      paid: boolean;
      date: string;
    }) => {
      const id = `ext_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
      const charge: ExtraCharge = {
        id,
        monthKey: input.date.slice(0, 7),
        memberId: input.memberId,
        label: input.label.trim(),
        amount: input.amount,
        paid: input.paid,
        date: input.date,
      };
      await adapter.set('extraCharges', id, charge);
    },
    [adapter]
  );

  const toggleExtraChargePaid = useCallback(
    async (charge: ExtraCharge) => {
      await adapter.update<ExtraCharge>('extraCharges', charge.id, { paid: !charge.paid });
    },
    [adapter]
  );

  return {
    deposits,
    extraCharges,
    loading: depositsLoading || extrasLoading,
    recordDeposit,
    addExtraCharge,
    toggleExtraChargePaid,
  };
}
