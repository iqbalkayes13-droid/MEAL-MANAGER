import { useCallback, useMemo } from 'react';
import { getDataAdapter } from '../data/adapterFactory';
import type { LedgerSummary, MonthArchive, MonthSettings } from '../types';
import { toPaisa } from '../utils/money';
import { getNextMonthKey } from '../utils/time';
import { useCollection } from './useCollection';
import { useTime } from './useTime';

export function buildDefaultSettings(monthKey: string): MonthSettings {
  return {
    id: monthKey,
    monthKey,
    monthlyDeposit: toPaisa(3000),
    mealFundPortion: toPaisa(2400),
    fixedFundPortion: toPaisa(600),
    deadlineDay: 4,
    noticeText:
      'Please submit your monthly deposit by the 4th of the month. Meal preferences lock daily at 6:00 AM.',
    contacts: {
      managerName: 'Manager 1',
      managerPhone: '01700-000001',
      nafisName: 'Nafis',
      nafisPhone: '01700-000002',
      bkashNumber: '01700-000001',
    },
    openingAdvanceCredit: 0,
  };
}

export function useNotice(targetMonthKey?: string) {
  const { monthKey: currentMonthKey, now } = useTime();
  const activeMonth = targetMonthKey ?? currentMonthKey;
  const adapter = getDataAdapter();

  const { data: allSettings, loading } = useCollection<MonthSettings>('settings');
  const { data: archives } = useCollection<MonthArchive>('monthArchives');

  const settings = useMemo(() => {
    const found = allSettings.find((s) => s.monthKey === activeMonth);
    return found ?? buildDefaultSettings(activeMonth);
  }, [allSettings, activeMonth]);

  const updateSettings = useCallback(
    async (partial: Partial<MonthSettings>) => {
      const updated: MonthSettings = { ...settings, ...partial, id: activeMonth, monthKey: activeMonth };
      await adapter.set('settings', activeMonth, updated);
    },
    [adapter, activeMonth, settings]
  );

  const closeMonth = useCallback(
    async (summary: LedgerSummary, actor: string) => {
      const nextMonth = getNextMonthKey(activeMonth);
      const memberBalances: Record<string, number> = {};
      for (const row of summary.memberRows) {
        memberBalances[row.member.id] = row.netBalance;
      }

      const archive: MonthArchive = {
        id: activeMonth,
        monthKey: activeMonth,
        closedAt: now.toISOString(),
        closedBy: actor,
        snapshot: { summary },
        carryForward: {
          advanceBazaarCredit: summary.advanceBazaarTotal,
          memberBalances,
        },
      };

      const existingNext = allSettings.find((s) => s.monthKey === nextMonth);
      const nextSettings: MonthSettings = {
        ...(existingNext ?? buildDefaultSettings(nextMonth)),
        id: nextMonth,
        monthKey: nextMonth,
        monthlyDeposit: settings.monthlyDeposit,
        mealFundPortion: settings.mealFundPortion,
        fixedFundPortion: settings.fixedFundPortion,
        deadlineDay: settings.deadlineDay,
        noticeText: settings.noticeText,
        contacts: settings.contacts,
        openingAdvanceCredit: summary.advanceBazaarTotal,
      };

      await adapter.batchWrite([
        {
          type: 'set',
          collection: 'monthArchives',
          id: archive.id,
          data: archive as unknown as Record<string, unknown>,
        },
        {
          type: 'set',
          collection: 'settings',
          id: activeMonth,
          data: { ...settings, closed: true } as unknown as Record<string, unknown>,
        },
        {
          type: 'set',
          collection: 'settings',
          id: nextMonth,
          data: nextSettings as unknown as Record<string, unknown>,
        },
      ]);

      return { archive, nextMonth };
    },
    [activeMonth, adapter, allSettings, now, settings]
  );

  return {
    settings,
    archives: [...archives].sort((a, b) => b.monthKey.localeCompare(a.monthKey)),
    loading,
    updateSettings,
    closeMonth,
  };
}
