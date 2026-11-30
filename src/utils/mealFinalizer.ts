import type { MealEntry, Member } from '../types';
import { dhakaDateHourMs, getMonthKey } from './time';

/**
 * Pure, idempotent lazy-finalization helper for a single meal date D.
 * - Active members with no saved preference get Morning=1, Lunch=1, source="auto".
 * - Members with status="meal_off_due_lock" or longLeave=true resolve to 0/0, source="auto".
 * - Existing saved preferences (member/admin) are preserved and marked finalized=true.
 * Returns only the MealEntry objects that need to be created or updated.
 */
export function computeFinalizedMealsForDate(
  dateStr: string,
  members: Member[],
  existingMealsForDate: MealEntry[],
  nowIso: string
): MealEntry[] {
  const byMember = new Map<string, MealEntry>();
  for (const m of existingMealsForDate) {
    byMember.set(m.memberId, m);
  }

  const monthKey = getMonthKey(dateStr);
  const upserts: MealEntry[] = [];

  for (const member of members) {
    const id = `${dateStr}_${member.id}`;
    const existing = byMember.get(member.id);
    const isRestricted = member.status === 'meal_off_due_lock' || member.longLeave;

    if (!existing) {
      upserts.push({
        id,
        date: dateStr,
        monthKey,
        memberId: member.id,
        morning: isRestricted ? 0 : 1,
        lunch: isRestricted ? 0 : 1,
        source: 'auto',
        updatedBy: 'system',
        updatedAt: nowIso,
        finalized: true,
        cutoffUtcMs: dhakaDateHourMs(dateStr, 6),
      });
      continue;
    }

    if (isRestricted && (existing.morning !== 0 || existing.lunch !== 0 || !existing.finalized)) {
      upserts.push({
        ...existing,
        morning: 0,
        lunch: 0,
        source: existing.source === 'admin' ? 'admin' : 'auto',
        updatedBy: 'system',
        updatedAt: nowIso,
        finalized: true,
      });
      continue;
    }

    if (!existing.finalized) {
      upserts.push({
        ...existing,
        finalized: true,
      });
    }
  }

  return upserts;
}

/**
 * Effective meal values for display/editing checks.
 */
export function isMemberMealBlocked(member: Member): boolean {
  return member.status === 'meal_off_due_lock' || member.longLeave;
}
