import { useMemo } from 'react';
import { calculateLedger } from '../utils/calculations';
import { useDeposits } from './useDeposits';
import { useExpenses } from './useExpenses';
import { useMeals } from './useMeals';
import { useMembers } from './useMembers';
import { useNotice } from './useNotice';
import { useTime } from './useTime';

export function useLedger(targetMonthKey?: string) {
  const { monthKey: currentMonthKey, today } = useTime();
  const activeMonth = targetMonthKey ?? currentMonthKey;

  const { members, loading: mLoad } = useMembers();
  const { meals, loading: mlLoad } = useMeals(activeMonth);
  const { expenses, loading: exLoad } = useExpenses(activeMonth);
  const { deposits, extraCharges, loading: dpLoad } = useDeposits(activeMonth);
  const { settings, loading: stLoad } = useNotice(activeMonth);

  const loading = mLoad || mlLoad || exLoad || dpLoad || stLoad;

  const summary = useMemo(
    () =>
      calculateLedger({
        monthKey: activeMonth,
        todayDate: today,
        members,
        meals,
        expenses,
        deposits,
        extraCharges,
        settings,
      }),
    [activeMonth, today, members, meals, expenses, deposits, extraCharges, settings]
  );

  return {
    summary,
    settings,
    members,
    meals,
    expenses,
    deposits,
    extraCharges,
    loading,
  };
}
