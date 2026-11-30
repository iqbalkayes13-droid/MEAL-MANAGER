import type { LedgerSummary, MealEntry, Member, MonthSettings } from '../types';
import { formatBDT, formatRateBDT } from './money';
import { formatDisplayDate, formatMonthYear } from './time';

/**
 * Generates the one-click Kitchen Summary text:
 * 📅 Mon, 1 Dec 2026 — Morning: 12, Lunch: 14 | OFF: Rafi, Mahin
 */
export function buildKitchenUpdateText(
  dateStr: string,
  mealsForDate: MealEntry[],
  members: Member[]
): string {
  const mealMap = new Map(mealsForDate.map((m) => [m.memberId, m]));
  let morningTotal = 0;
  let lunchTotal = 0;
  const offNames: string[] = [];

  for (const member of members) {
    const isLockedDue = member.status === 'meal_off_due_lock';
    const isLeave = member.longLeave;
    const entry = mealMap.get(member.id);

    const mVal = isLockedDue || isLeave ? 0 : (entry?.morning ?? 1);
    const lVal = isLockedDue || isLeave ? 0 : (entry?.lunch ?? 1);

    morningTotal += mVal;
    lunchTotal += lVal;

    if (mVal === 0 && lVal === 0) {
      const tag = isLeave ? ' (Leave)' : isLockedDue ? ' (Due)' : '';
      offNames.push(`${member.name.split(' ')[0]}${tag}`);
    }
  }

  const offSection = offNames.length > 0 ? ` | OFF: ${offNames.join(', ')}` : ' | All ON';
  return `📅 ${formatDisplayDate(dateStr)} — Morning: ${morningTotal}, Lunch: ${lunchTotal}${offSection}`;
}

/**
 * Generates the emoji-structured bilingual Messenger / WhatsApp report (plain text only).
 */
export function buildMonthlyMessengerReport(
  summary: LedgerSummary,
  settings: MonthSettings
): string {
  const lines: string[] = [];
  const monthLabel = formatMonthYear(summary.monthKey);

  lines.push(`🏠 Mess Report — ${monthLabel}`);
  lines.push(`━━━━━━━━━━━━━━━━━━━━`);
  lines.push(
    `💰 Collected: ${formatBDT(summary.totalCashCollected)} | Spent: ${formatBDT(
      summary.totalCashSpent
    )}`
  );
  lines.push(`💵 Cash in Hand (হাতে নগদ): ${formatBDT(summary.cashInHand)}`);
  if (summary.pendingCookPayable > 0) {
    lines.push(`👩‍🍳 Cook Payable Due: ${formatBDT(summary.pendingCookPayable)}`);
  }
  lines.push('');
  lines.push(
    `🍛 Total Meals: ${summary.totalConsumedMeals} | Meal Bazaar: ${formatBDT(
      summary.totalMealBazaar
    )}`
  );
  lines.push(`📊 Live Meal Rate (মিল রেট): ${formatRateBDT(summary.liveMealRate)}`);
  lines.push('');
  lines.push(`👥 Member Summary (সদস্যদের হিসাব):`);

  const dueAlerts: string[] = [];
  for (const row of summary.memberRows) {
    const shortName = row.member.name;
    const mealsInfo = `${row.morningMeals}M+${row.lunchMeals}L=${row.totalMeals}`;
    const balIcon = row.netBalance >= 0 ? '✅' : '⚠️';
    const balLabel =
      row.netBalance >= 0
        ? `Surplus ${formatBDT(row.netBalance)}`
        : `Due ${formatBDT(Math.abs(row.netBalance))}`;

    lines.push(
      `• ${shortName}: ${mealsInfo} | Cost ${formatBDT(row.totalMealCost)} | Paid ${formatBDT(
        row.totalPaid
      )} | ${balIcon} ${balLabel}`
    );

    if (row.remainingDeposit > 0 || row.extraChargesUnpaid > 0 || row.netBalance < 0) {
      const parts: string[] = [];
      if (row.remainingDeposit > 0) parts.push(`Deposit due ${formatBDT(row.remainingDeposit)}`);
      if (row.extraChargesUnpaid > 0) parts.push(`Extra ${formatBDT(row.extraChargesUnpaid)}`);
      if (row.netBalance < 0) parts.push(`Meal deficit ${formatBDT(Math.abs(row.netBalance))}`);
      dueAlerts.push(`  - ${shortName}: ${parts.join(', ')}`);
    }
  }

  if (dueAlerts.length > 0) {
    lines.push('');
    lines.push(`🔔 Due Alerts (বকেয়া তালিকা):`);
    lines.push(...dueAlerts);
  }

  lines.push('');
  lines.push(`📅 Next Month Payment Notice (পরবর্তী মাসের জমা):`);
  lines.push(
    `Amount: ${formatBDT(settings.monthlyDeposit)} (Meal ${formatBDT(
      settings.mealFundPortion
    )} + Fixed ${formatBDT(settings.fixedFundPortion)})`
  );
  lines.push(`Deadline: ${settings.deadlineDay}th of month`);
  lines.push(
    `Contacts: ${settings.contacts.managerName} (${settings.contacts.managerPhone}), ${settings.contacts.nafisName} (${settings.contacts.nafisPhone}) | bKash: ${settings.contacts.bkashNumber}`
  );

  return lines.join('\n');
}
