import { useCallback, useMemo } from 'react';
import { getDataAdapter } from '../data/adapterFactory';
import type { AuditLogEntry, Expense, ExpenseCategory } from '../types';
import { useCollection } from './useCollection';
import { useTime } from './useTime';

export function useExpenses(targetMonthKey?: string) {
  const { monthKey: currentMonthKey, now } = useTime();
  const activeMonth = targetMonthKey ?? currentMonthKey;
  const adapter = getDataAdapter();

  const filters = useMemo(
    () => [{ field: 'monthKey', op: '==' as const, value: activeMonth }],
    [activeMonth]
  );

  const { data: rawExpenses, loading } = useCollection<Expense>('expenses', filters);

  const expenses = useMemo(
    () => [...rawExpenses].sort((a, b) => b.date.localeCompare(a.date)),
    [rawExpenses]
  );

  const addExpense = useCallback(
    async (
      input: {
        date: string;
        category: ExpenseCategory;
        title: string;
        amount: number;
        paidAmount?: number;
        paidBy: string;
        note: string;
        receipt?: string;
      },
      actor: string
    ) => {
      const id = `exp_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
      const expense: Expense = {
        id,
        monthKey: input.date.slice(0, 7),
        date: input.date,
        category: input.category,
        title: input.title.trim(),
        amount: input.amount,
        paidAmount: input.paidAmount ?? input.amount,
        paidBy: input.paidBy.trim() || actor,
        note: input.note.trim(),
        ...(input.receipt ? { receipt: input.receipt } : {}),
        ...(input.category === 'external' ? { received: false } : {}),
      };
      await adapter.set('expenses', id, expense);
      const audit: AuditLogEntry = {
        id: `aud_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        monthKey: expense.monthKey,
        at: now.toISOString(),
        actor,
        action: 'ADD_EXPENSE',
        entity: `expense:${id}`,
        before: 'none',
        after: `${expense.category}:${expense.title} (${expense.amount})`,
      };
      await adapter.set('auditLog', audit.id, audit);
    },
    [adapter, now]
  );

  const updateExpense = useCallback(
    async (existing: Expense, partial: Partial<Expense>, actor: string) => {
      await adapter.update('expenses', existing.id, partial);
      const audit: AuditLogEntry = {
        id: `aud_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        monthKey: existing.monthKey,
        at: now.toISOString(),
        actor,
        action: 'UPDATE_EXPENSE',
        entity: `expense:${existing.id}`,
        before: `${existing.title} (${existing.amount})`,
        after: JSON.stringify(partial),
      };
      await adapter.set('auditLog', audit.id, audit);
    },
    [adapter, now]
  );

  const deleteExpense = useCallback(
    async (existing: Expense, actor: string) => {
      await adapter.delete('expenses', existing.id);
      const audit: AuditLogEntry = {
        id: `aud_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        monthKey: existing.monthKey,
        at: now.toISOString(),
        actor,
        action: 'DELETE_EXPENSE',
        entity: `expense:${existing.id}`,
        before: `${existing.title} (${existing.amount})`,
        after: 'deleted',
      };
      await adapter.set('auditLog', audit.id, audit);
    },
    [adapter, now]
  );

  const toggleExternalReceived = useCallback(
    async (expense: Expense, actor: string) => {
      const next = !expense.received;
      await adapter.update<Expense>('expenses', expense.id, { received: next });
      const audit: AuditLogEntry = {
        id: `aud_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        monthKey: expense.monthKey,
        at: now.toISOString(),
        actor,
        action: 'TOGGLE_EXTERNAL_RECEIVED',
        entity: `expense:${expense.id}`,
        before: String(Boolean(expense.received)),
        after: String(next),
      };
      await adapter.set('auditLog', audit.id, audit);
    },
    [adapter, now]
  );

  return {
    expenses,
    loading,
    addExpense,
    updateExpense,
    deleteExpense,
    toggleExternalReceived,
  };
}
