import { useCallback, useEffect, useMemo } from 'react';
import { getDataAdapter } from '../data/adapterFactory';
import type { AuditLogEntry, MealEntry, MealSource, Member } from '../types';
import { computeFinalizedMealsForDate, isMemberMealBlocked } from '../utils/mealFinalizer';
import { dhakaDateHourMs, getDaysInMonth, getMonthKey, isLocked } from '../utils/time';
import { useCollection } from './useCollection';
import { useTime } from './useTime';

export function useMeals(targetMonthKey?: string) {
  const { monthKey: currentMonthKey, today, now } = useTime();
  const activeMonth = targetMonthKey ?? currentMonthKey;
  const adapter = getDataAdapter();

  const filters = useMemo(
    () => [{ field: 'monthKey', op: '==' as const, value: activeMonth }],
    [activeMonth]
  );

  const { data: meals, loading } = useCollection<MealEntry>('meals', filters);

  const finalizeMealsForDate = useCallback(
    async (dateStr: string, members: Member[]) => {
      if (!isLocked(dateStr, now) || members.length === 0) return;
      const existingForDate = await adapter.getAll<MealEntry>('meals', [
        { field: 'date', op: '==', value: dateStr },
      ]);
      const upserts = computeFinalizedMealsForDate(
        dateStr,
        members,
        existingForDate,
        now.toISOString()
      );
      if (upserts.length === 0) return;
      await adapter.batchWrite(
        upserts.map((entry) => ({
          type: 'set',
          collection: 'meals',
          id: entry.id,
          data: entry as unknown as Record<string, unknown>,
        }))
      );
    },
    [adapter, now]
  );

  const finalizeLockedDaysInMonth = useCallback(
    async (members: Member[]) => {
      if (members.length === 0) return;
      const days = getDaysInMonth(activeMonth).filter((d) => d <= today && isLocked(d, now));
      for (const d of days) {
        await finalizeMealsForDate(d, members);
      }
    },
    [activeMonth, finalizeMealsForDate, now, today]
  );

  const setMeal = useCallback(
    async (params: {
      dateStr: string;
      member: Member;
      morning: number;
      lunch: number;
      actorId: string;
      actorRole: 'admin' | 'member';
      reason?: string;
    }): Promise<{ ok: boolean; error?: string }> => {
      const { dateStr, member, morning, lunch, actorId, actorRole, reason } = params;

      if (morning < 0 || morning > 5 || lunch < 0 || lunch > 5) {
        return { ok: false, error: 'Meals must be between 0 and 5.' };
      }

      if (actorRole === 'member') {
        if (actorId !== member.id) {
          return { ok: false, error: 'Members can only edit their own meals.' };
        }
        if (isMemberMealBlocked(member)) {
          return { ok: false, error: 'Your meals are currently disabled.' };
        }
        if (isLocked(dateStr, now)) {
          return { ok: false, error: 'Meal editing is locked after 6:00 AM Dhaka time.' };
        }
      }

      const id = `${dateStr}_${member.id}`;
      const existing = await adapter.get<MealEntry>('meals', id);
      const source: MealSource = actorRole === 'admin' ? 'admin' : 'member';
      const entry: MealEntry = {
        id,
        date: dateStr,
        monthKey: getMonthKey(dateStr),
        memberId: member.id,
        morning,
        lunch,
        source,
        updatedBy: actorId,
        updatedAt: now.toISOString(),
        finalized: existing?.finalized ?? isLocked(dateStr, now),
        cutoffUtcMs: dhakaDateHourMs(dateStr, 6),
      };

      await adapter.set('meals', id, entry);

      if (actorRole === 'admin') {
        const audit: AuditLogEntry = {
          id: `aud_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
          monthKey: getMonthKey(dateStr),
          at: now.toISOString(),
          actor: actorId,
          action: 'ADMIN_MEAL_OVERRIDE',
          entity: `meal:${id}`,
          before: existing ? `${existing.morning}M/${existing.lunch}L` : 'unset',
          after: `${morning}M/${lunch}L`,
          reason: reason || 'Admin meal adjustment',
        };
        await adapter.set('auditLog', audit.id, audit);
      }

      return { ok: true };
    },
    [adapter, now]
  );

  const getMealsForDate = useCallback(
    (dateStr: string) => meals.filter((m) => m.date === dateStr),
    [meals]
  );

  return {
    meals,
    loading,
    setMeal,
    getMealsForDate,
    finalizeMealsForDate,
    finalizeLockedDaysInMonth,
  };
}

/**
 * Runs lazy finalization on mount and whenever the minute/cutoff rolls over.
 */
export function useAutoFinalizer(members: Member[]) {
  const { today, parts, now } = useTime();
  const { finalizeMealsForDate, finalizeLockedDaysInMonth } = useMeals();

  useEffect(() => {
    if (members.length === 0) return;
    void finalizeLockedDaysInMonth(members);
  }, [members, finalizeLockedDaysInMonth, parts.minute, today, now]);

  return { finalizeMealsForDate };
}
