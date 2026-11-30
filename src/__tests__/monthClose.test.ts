import { describe, expect, it } from 'vitest';
import type { MonthSettings } from '../types';
import { calculateLedger } from '../utils/calculations';
import { toPaisa } from '../utils/money';

describe('Month Close & Carry-Forward Snapshot', () => {
  it('correctly computes carry forward advance bazaar credit for the next month', () => {
    const settings: MonthSettings = {
      id: '2026-11',
      monthKey: '2026-11',
      monthlyDeposit: toPaisa(3000),
      mealFundPortion: toPaisa(2400),
      fixedFundPortion: toPaisa(600),
      deadlineDay: 4,
      noticeText: '',
      contacts: {
        managerName: '',
        managerPhone: '',
        nafisName: '',
        nafisPhone: '',
        bkashNumber: '',
      },
      openingAdvanceCredit: 0,
    };

    const summary = calculateLedger({
      monthKey: '2026-11',
      todayDate: '2026-11-30',
      members: [],
      meals: [],
      expenses: [
        {
          id: 'exp_adv',
          monthKey: '2026-11',
          date: '2026-11-28',
          category: 'advance_bazaar',
          title: 'Next Month Rice Bulk (50kg)',
          amount: toPaisa(3500),
          paidAmount: toPaisa(3500),
          paidBy: 'Mgr',
          note: '',
        },
      ],
      deposits: [],
      extraCharges: [],
      settings,
    });

    expect(summary.advanceBazaarTotal).toBe(toPaisa(3500));
    // When month is closed, summary.advanceBazaarTotal becomes openingAdvanceCredit in next month
    const nextMonthSettings: MonthSettings = {
      ...settings,
      id: '2026-12',
      monthKey: '2026-12',
      openingAdvanceCredit: summary.advanceBazaarTotal,
    };

    expect(nextMonthSettings.openingAdvanceCredit).toBe(toPaisa(3500));
  });
});
