import { describe, expect, it } from 'vitest';
import {
  addDaysDhaka,
  formatCountdown,
  getDhakaParts,
  isLocked,
  next6AM,
  setTimeTravel,
} from '../utils/time';

describe('Time Utilities (Asia/Dhaka & 6:00 AM Cutoff)', () => {
  it('correctly reports 05:59:59 as unlocked and 06:00:00 as locked for the same meal date', () => {
    const mealDate = '2026-12-05';

    // 05:59:59 Asia/Dhaka (+06:00) -> 23:59:59 UTC previous day
    const unlockedInstant = new Date('2026-12-04T23:59:59.000Z');
    expect(isLocked(mealDate, unlockedInstant)).toBe(false);

    // 06:00:00 Asia/Dhaka (+06:00) -> 00:00:00 UTC
    const lockedInstant = new Date('2026-12-05T00:00:00.000Z');
    expect(isLocked(mealDate, lockedInstant)).toBe(true);

    // After 06:00:00 (e.g. 10:00:00 Asia/Dhaka) -> locked
    const afterInstant = new Date('2026-12-05T04:00:00.000Z');
    expect(isLocked(mealDate, afterInstant)).toBe(true);
  });

  it('next6AM targets today 6 AM if currently before 6 AM, or tomorrow 6 AM if after 6 AM', () => {
    // 04:30 AM Dhaka on 2026-12-05
    const earlyMorning = new Date('2026-12-04T22:30:00.000Z');
    const nextEarly = next6AM(earlyMorning);
    expect(nextEarly.targetDateStr).toBe('2026-12-05');
    expect(nextEarly.remainingMs).toBe(1.5 * 3600 * 1000); // 1.5 hours remaining

    // 08:00 AM Dhaka on 2026-12-05
    const lateMorning = new Date('2026-12-05T02:00:00.000Z');
    const nextLate = next6AM(lateMorning);
    expect(nextLate.targetDateStr).toBe('2026-12-06');
    expect(nextLate.remainingMs).toBe(22 * 3600 * 1000); // 22 hours remaining
  });

  it('formats countdown string correctly', () => {
    const ms = (3 * 3600 + 12 * 60 + 45) * 1000;
    expect(formatCountdown(ms)).toBe('03h 12m 45s');
  });

  it('handles addDaysDhaka correctly across month boundary', () => {
    expect(addDaysDhaka('2026-11-30', 1)).toBe('2026-12-01');
    expect(addDaysDhaka('2026-12-31', 1)).toBe('2027-01-01');
  });

  it('supports dev Time Travel override', () => {
    setTimeTravel('2026-12-15T05:59:55+06:00');
    const parts = getDhakaParts();
    expect(parts.dateStr).toBe('2026-12-15');
    expect(parts.hour).toBe(5);
    expect(parts.minute).toBe(59);
    setTimeTravel(null); // reset
  });
});
