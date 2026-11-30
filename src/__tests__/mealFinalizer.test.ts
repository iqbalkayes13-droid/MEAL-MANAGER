import { describe, expect, it } from 'vitest';
import type { MealEntry, Member } from '../types';
import { computeFinalizedMealsForDate } from '../utils/mealFinalizer';

describe('Meal Finalizer (Auto-ON and Exception Rules)', () => {
  const members: Member[] = [
    {
      id: 'active_1',
      name: 'Active Member 1',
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
      id: 'due_lock_1',
      name: 'Due Locked Member',
      flatRoom: '262',
      dept: 'EEE',
      phone: '',
      email: '',
      passwordHash: '',
      role: 'member',
      status: 'meal_off_due_lock',
      longLeave: false,
      joinedAt: '2026-11-01',
    },
    {
      id: 'leave_1',
      name: 'On Leave Member',
      flatRoom: '263',
      dept: 'BBA',
      phone: '',
      email: '',
      passwordHash: '',
      role: 'member',
      status: 'active',
      longLeave: true,
      joinedAt: '2026-11-01',
    },
  ];

  it('assigns Auto-ON (1/1, source: auto) to active members with no saved preference', () => {
    const dateStr = '2026-12-05';
    const existing: MealEntry[] = [];
    const upserts = computeFinalizedMealsForDate(dateStr, members, existing, '2026-12-05T06:00:00Z');

    const activeEntry = upserts.find((u) => u.memberId === 'active_1');
    expect(activeEntry).toBeDefined();
    expect(activeEntry?.morning).toBe(1);
    expect(activeEntry?.lunch).toBe(1);
    expect(activeEntry?.source).toBe('auto');
    expect(activeEntry?.finalized).toBe(true);
  });

  it('forces 0/0 for due-locked and on-leave members', () => {
    const dateStr = '2026-12-05';
    const existing: MealEntry[] = [];
    const upserts = computeFinalizedMealsForDate(dateStr, members, existing, '2026-12-05T06:00:00Z');

    const dueEntry = upserts.find((u) => u.memberId === 'due_lock_1');
    expect(dueEntry?.morning).toBe(0);
    expect(dueEntry?.lunch).toBe(0);

    const leaveEntry = upserts.find((u) => u.memberId === 'leave_1');
    expect(leaveEntry?.morning).toBe(0);
    expect(leaveEntry?.lunch).toBe(0);
  });

  it('preserves existing member preference and marks finalized', () => {
    const dateStr = '2026-12-05';
    const existing: MealEntry[] = [
      {
        id: '2026-12-05_active_1',
        date: dateStr,
        monthKey: '2026-12',
        memberId: 'active_1',
        morning: 0,
        lunch: 2, // 2 lunches requested
        source: 'member',
        updatedBy: 'active_1',
        updatedAt: '2026-12-04T20:00:00Z',
        finalized: false,
      },
    ];

    const upserts = computeFinalizedMealsForDate(dateStr, members, existing, '2026-12-05T06:00:00Z');
    const entry = upserts.find((u) => u.memberId === 'active_1');
    expect(entry?.morning).toBe(0);
    expect(entry?.lunch).toBe(2);
    expect(entry?.source).toBe('member');
    expect(entry?.finalized).toBe(true);
  });

  it('is idempotent on repeated calls for already finalized entries', () => {
    const dateStr = '2026-12-05';
    const existing: MealEntry[] = members.map((m) => ({
      id: `${dateStr}_${m.id}`,
      date: dateStr,
      monthKey: '2026-12',
      memberId: m.id,
      morning: m.status === 'meal_off_due_lock' || m.longLeave ? 0 : 1,
      lunch: m.status === 'meal_off_due_lock' || m.longLeave ? 0 : 1,
      source: 'auto',
      updatedBy: 'system',
      updatedAt: '2026-12-05T06:00:00Z',
      finalized: true,
    }));

    const upserts = computeFinalizedMealsForDate(dateStr, members, existing, '2026-12-05T06:01:00Z');
    expect(upserts.length).toBe(0); // Nothing changed!
  });
});
