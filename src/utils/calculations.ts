import type {
  Deposit,
  Expense,
  ExtraCharge,
  LedgerSummary,
  MealEntry,
  Member,
  MemberLedgerRow,
  MonthSettings,
} from '../types';
import { toPaisa } from './money';

export interface CalculateLedgerInput {
  monthKey: string;
  todayDate: string; // YYYY-MM-DD in Asia/Dhaka
  members: Member[];
  meals: MealEntry[];
  expenses: Expense[];
  deposits: Deposit[];
  extraCharges: ExtraCharge[];
  settings: MonthSettings;
}

/**
 * Pure calculation engine for Module D.
 * All monetary amounts are in integer paisa; liveMealRate is in BDT (float) or null.
 */
export function calculateLedger(input: CalculateLedgerInput): LedgerSummary {
  const { monthKey, todayDate, members, meals, expenses, deposits, extraCharges, settings } = input;

  const openingAdvanceCredit = settings.openingAdvanceCredit ?? 0;

  // 1. Expenses by category (for this month)
  let mealBazaarSum = 0;
  let fixedFundSpent = 0;
  let pendingCookPayable = 0;
  let advanceBazaarTotal = 0;
  let externalReceivablePending = 0;
  let externalReceivableReceived = 0;

  for (const exp of expenses) {
    if (exp.monthKey !== monthKey) continue;
    switch (exp.category) {
      case 'meal_bazaar':
        mealBazaarSum += exp.amount;
        break;
      case 'fixed_bill': {
        const paid = Math.min(exp.amount, Math.max(0, exp.paidAmount ?? exp.amount));
        fixedFundSpent += paid;
        pendingCookPayable += Math.max(0, exp.amount - paid);
        break;
      }
      case 'advance_bazaar':
        advanceBazaarTotal += exp.amount;
        break;
      case 'external':
        if (exp.received) {
          externalReceivableReceived += exp.amount;
        } else {
          externalReceivablePending += exp.amount;
        }
        break;
    }
  }

  const totalMealBazaar = openingAdvanceCredit + mealBazaarSum;

  // 2. Consumed meals: only finalized past/today days (exclude future non-finalized days)
  const mealsByMember = new Map<string, { morning: number; lunch: number }>();
  let totalConsumedMeals = 0;

  for (const meal of meals) {
    if (meal.monthKey !== monthKey) continue;
    if (meal.date > todayDate) continue;
    if (!meal.finalized) continue;

    const current = mealsByMember.get(meal.memberId) ?? { morning: 0, lunch: 0 };
    current.morning += meal.morning;
    current.lunch += meal.lunch;
    mealsByMember.set(meal.memberId, current);
    totalConsumedMeals += meal.morning + meal.lunch;
  }

  // 3. Live Meal Rate (BDT per meal)
  const liveMealRate =
    totalConsumedMeals > 0 ? totalMealBazaar / 100 / totalConsumedMeals : null;

  // 4. Deposits & Extra Charges per member
  const depositsByMember = new Map<string, { total: number; meal: number; fixed: number }>();
  let fixedFundCollected = 0;
  let totalDepositsCollected = 0;

  for (const dep of deposits) {
    if (dep.monthKey !== monthKey) continue;
    const cur = depositsByMember.get(dep.memberId) ?? { total: 0, meal: 0, fixed: 0 };
    cur.total += dep.amount;
    cur.meal += dep.mealPart;
    cur.fixed += dep.fixedPart;
    depositsByMember.set(dep.memberId, cur);
    fixedFundCollected += dep.fixedPart;
    totalDepositsCollected += dep.amount;
  }

  const extraByMember = new Map<string, { total: number; paid: number; unpaid: number }>();
  let totalExtraPaid = 0;

  for (const ch of extraCharges) {
    if (ch.monthKey !== monthKey) continue;
    const cur = extraByMember.get(ch.memberId) ?? { total: 0, paid: 0, unpaid: 0 };
    cur.total += ch.amount;
    if (ch.paid) {
      cur.paid += ch.amount;
      totalExtraPaid += ch.amount;
    } else {
      cur.unpaid += ch.amount;
    }
    extraByMember.set(ch.memberId, cur);
  }

  // 5. Member Ledger Rows
  let totalMemberDues = 0;
  const memberRows: MemberLedgerRow[] = members.map((member) => {
    const mCounts = mealsByMember.get(member.id) ?? { morning: 0, lunch: 0 };
    const totalMeals = mCounts.morning + mCounts.lunch;
    const totalMealCost =
      liveMealRate !== null ? toPaisa(totalMeals * liveMealRate) : 0;

    const dep = depositsByMember.get(member.id) ?? { total: 0, meal: 0, fixed: 0 };
    const extra = extraByMember.get(member.id) ?? { total: 0, paid: 0, unpaid: 0 };

    const remainingDeposit = Math.max(0, settings.monthlyDeposit - dep.total);
    const netBalance = dep.meal - totalMealCost;
    const isUnpaidOrPartial = dep.total < settings.monthlyDeposit || extra.unpaid > 0;

    const mealDeficit = netBalance < 0 ? Math.abs(netBalance) : 0;
    totalMemberDues += remainingDeposit + extra.unpaid + mealDeficit;

    return {
      member,
      morningMeals: mCounts.morning,
      lunchMeals: mCounts.lunch,
      totalMeals,
      totalMealCost,
      totalPaid: dep.total,
      mealFundPaid: dep.meal,
      fixedFundPaid: dep.fixed,
      remainingDeposit,
      extraChargesTotal: extra.total,
      extraChargesPaid: extra.paid,
      extraChargesUnpaid: extra.unpaid,
      netBalance,
      isUnpaidOrPartial,
    };
  });

  // 6. Fixed fund & Cash-in-Hand
  const fixedFundBalance = fixedFundCollected - fixedFundSpent;
  const totalCashCollected =
    totalDepositsCollected + totalExtraPaid + externalReceivableReceived;
  const totalCashSpent = mealBazaarSum + fixedFundSpent + advanceBazaarTotal;
  const cashInHand = totalCashCollected - totalCashSpent;

  return {
    monthKey,
    openingAdvanceCredit,
    totalMealBazaar,
    totalConsumedMeals,
    liveMealRate,
    fixedFundCollected,
    fixedFundSpent,
    fixedFundBalance,
    pendingCookPayable,
    advanceBazaarTotal,
    externalReceivablePending,
    externalReceivableReceived,
    totalCashCollected,
    totalCashSpent,
    totalMemberDues,
    cashInHand,
    memberRows,
  };
}
