import { describe, expect, it } from 'vitest';
import type { Deposit, Expense, MealEntry, Member, MonthSettings } from '../types';
import { calculateLedger } from '../utils/calculations';
import { splitDepositPaisa, toPaisa } from '../utils/money';

describe('Calculation Engine (Module D)', () => {
  const members: Member[] = [
    {
      id: 'm1',
      name: 'Member One',
      flatRoom: '261',
      dept: 'CSE',
      phone: '',
      email: '',
      passwordHash: '',
      role: 'member',
      status: 'active',
      longLeave: false,
      joinedAt: '2026-11-01',
    },
    {
      id: 'm2',
      name: 'Member Two',
      flatRoom: '262',
      dept: 'EEE',
      phone: '',
      email: '',
      passwordHash: '',
      role: 'member',
      status: 'active',
      longLeave: false,
      joinedAt: '2026-11-01',
    },
  ];

  const settings: MonthSettings = {
    id: '2026-11',
    monthKey: '2026-11',
    monthlyDeposit: toPaisa(3000), // 300,000 paisa
    mealFundPortion: toPaisa(2400), // 240,000 paisa
    fixedFundPortion: toPaisa(600), // 60,000 paisa
    deadlineDay: 4,
    noticeText: 'Test notice',
    contacts: {
      managerName: 'Mgr',
      managerPhone: '123',
      nafisName: 'Nafis',
      nafisPhone: '456',
      bkashNumber: '123',
    },
    openingAdvanceCredit: 0,
  };

  it('correctly splits deposit using 80/20 ratio', () => {
    const split = splitDepositPaisa(toPaisa(3000), toPaisa(2400), toPaisa(3000));
    expect(split.mealPart).toBe(toPaisa(2400));
    expect(split.fixedPart).toBe(toPaisa(600));

    // Partial deposit 1,500
    const partial = splitDepositPaisa(toPaisa(1500), toPaisa(2400), toPaisa(3000));
    expect(partial.mealPart).toBe(toPaisa(1200));
    expect(partial.fixedPart).toBe(toPaisa(300));
  });

  it('calculates live meal rate and excludes fixed bills and advance bazaar', () => {
    const expenses: Expense[] = [
      {
        id: 'e1',
        monthKey: '2026-11',
        date: '2026-11-01',
        category: 'meal_bazaar',
        title: 'Fish & Rice',
        amount: toPaisa(200), // 200 BDT
        paidAmount: toPaisa(200),
        paidBy: 'Mgr',
        note: '',
      },
      {
        id: 'e2',
        monthKey: '2026-11',
        date: '2026-11-05',
        category: 'fixed_bill',
        title: 'Cook Salary',
        amount: toPaisa(5000),
        paidAmount: toPaisa(3000), // 2,000 pending
        paidBy: 'Mgr',
        note: '',
      },
      {
        id: 'e3',
        monthKey: '2026-11',
        date: '2026-11-10',
        category: 'advance_bazaar',
        title: 'Next Month Rice',
        amount: toPaisa(4000),
        paidAmount: toPaisa(4000),
        paidBy: 'Mgr',
        note: '',
      },
    ];

    const meals: MealEntry[] = [
      {
        id: '2026-11-01_m1',
        date: '2026-11-01',
        monthKey: '2026-11',
        memberId: 'm1',
        morning: 1,
        lunch: 1,
        source: 'member',
        updatedBy: 'm1',
        updatedAt: '2026-11-01T06:00:00Z',
        finalized: true,
      },
      {
        id: '2026-11-01_m2',
        date: '2026-11-01',
        monthKey: '2026-11',
        memberId: 'm2',
        morning: 1,
        lunch: 1,
        source: 'member',
        updatedBy: 'm2',
        updatedAt: '2026-11-01T06:00:00Z',
        finalized: true,
      },
      // Future unfinalized meal (must be excluded)
      {
        id: '2026-11-02_m1',
        date: '2026-11-02',
        monthKey: '2026-11',
        memberId: 'm1',
        morning: 1,
        lunch: 1,
        source: 'member',
        updatedBy: 'm1',
        updatedAt: '2026-11-02T06:00:00Z',
        finalized: false,
      },
    ];

    const deposits: Deposit[] = [
      {
        id: 'd1',
        monthKey: '2026-11',
        memberId: 'm1',
        date: '2026-11-01',
        amount: toPaisa(3000),
        mealPart: toPaisa(2400),
        fixedPart: toPaisa(600),
        method: 'bKash',
        receivedBy: 'Mgr',
        note: '',
      },
    ];

    const summary = calculateLedger({
      monthKey: '2026-11',
      todayDate: '2026-11-01',
      members,
      meals,
      expenses,
      deposits,
      extraCharges: [],
      settings,
    });

    // 4 consumed meals (m1=2, m2=2), meal bazaar = 200 BDT
    expect(summary.totalConsumedMeals).toBe(4);
    expect(summary.totalMealBazaar).toBe(toPaisa(200));
    // Live rate = 200 / 4 = 50.00 BDT
    expect(summary.liveMealRate).toBe(50);

    // Fixed fund & cook payable
    expect(summary.fixedFundSpent).toBe(toPaisa(3000));
    expect(summary.pendingCookPayable).toBe(toPaisa(2000));
    expect(summary.advanceBazaarTotal).toBe(toPaisa(4000));

    // Cash in Hand:
    // Collected = 3,000 (m1 deposit)
    // Spent = 200 (meal) + 3,000 (paid cook) + 4,000 (advance) = 7,200
    // Cash in Hand = 3,000 - 7,200 = -4,200 BDT (-420,000 paisa)
    expect(summary.totalCashCollected).toBe(toPaisa(3000));
    expect(summary.totalCashSpent).toBe(toPaisa(7200));
    expect(summary.cashInHand).toBe(toPaisa(-4200));

    // Member balances:
    // m1: 2 meals * 50 = 100 BDT cost. Paid meal = 2400 BDT. Net balance = +2300 (Surplus)
    const m1Row = summary.memberRows.find((r) => r.member.id === 'm1');
    expect(m1Row?.netBalance).toBe(toPaisa(2300));

    // m2: 2 meals * 50 = 100 BDT cost. Paid meal = 0. Net balance = -100 (Due)
    const m2Row = summary.memberRows.find((r) => r.member.id === 'm2');
    expect(m2Row?.netBalance).toBe(toPaisa(-100));
  });

  it('correctly incorporates openingAdvanceCredit from previous month', () => {
    const customSettings: MonthSettings = {
      ...settings,
      openingAdvanceCredit: toPaisa(1000), // 1,000 BDT carried over
    };

    const expenses: Expense[] = [
      {
        id: 'e1',
        monthKey: '2026-11',
        date: '2026-11-01',
        category: 'meal_bazaar',
        title: 'Meat',
        amount: toPaisa(3000),
        paidAmount: toPaisa(3000),
        paidBy: 'Mgr',
        note: '',
      },
    ];

    const meals: MealEntry[] = [
      {
        id: '2026-11-01_m1',
        date: '2026-11-01',
        monthKey: '2026-11',
        memberId: 'm1',
        morning: 1,
        lunch: 1,
        source: 'member',
        updatedBy: 'm1',
        updatedAt: '2026-11-01T06:00:00Z',
        finalized: true,
      },
    ];

    const summary = calculateLedger({
      monthKey: '2026-11',
      todayDate: '2026-11-01',
      members,
      meals,
      expenses,
      deposits: [],
      extraCharges: [],
      settings: customSettings,
    });

    // Total Meal Bazaar = 1,000 (advance) + 3,000 (bazaar) = 4,000 BDT
    expect(summary.totalMealBazaar).toBe(toPaisa(4000));
    // 2 meals -> rate = 2000 BDT
    expect(summary.liveMealRate).toBe(2000);
  });
});
