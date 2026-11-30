const DHAKA_TZ = 'Asia/Dhaka';
const TIME_TRAVEL_KEY = 'mess_dev_time_travel_iso';

export interface DhakaParts {
  year: number;
  month: number;
  day: number;
  hour: number;
  minute: number;
  second: number;
  dateStr: string; // YYYY-MM-DD
  monthKey: string; // YYYY-MM
}

let memoryOverrideMs: number | null = null;

/**
 * Dev-only: set an explicit Dhaka ISO timestamp override (e.g. "2026-12-05T05:59:50+06:00")
 * Pass null to clear the override and return to real wall-clock time.
 */
export function setTimeTravel(isoStringOrNull: string | null): void {
  if (isoStringOrNull === null) {
    memoryOverrideMs = null;
    try {
      localStorage.removeItem(TIME_TRAVEL_KEY);
    } catch {
      // ignore in non-browser test envs
    }
    return;
  }
  const parsed = Date.parse(isoStringOrNull);
  if (Number.isNaN(parsed)) {
    throw new Error(`Invalid ISO date for time travel: ${isoStringOrNull}`);
  }
  memoryOverrideMs = parsed;
  try {
    localStorage.setItem(TIME_TRAVEL_KEY, isoStringOrNull);
  } catch {
    // ignore
  }
}

export function getTimeTravelIso(): string | null {
  if (memoryOverrideMs !== null) {
    return new Date(memoryOverrideMs).toISOString();
  }
  try {
    return localStorage.getItem(TIME_TRAVEL_KEY);
  } catch {
    return null;
  }
}

/**
 * Returns the current instant as a Date, respecting dev-only Time Travel if set.
 */
export function nowDhaka(): Date {
  if (memoryOverrideMs !== null) {
    return new Date(memoryOverrideMs);
  }
  try {
    const stored = localStorage.getItem(TIME_TRAVEL_KEY);
    if (stored) {
      const parsed = Date.parse(stored);
      if (!Number.isNaN(parsed)) {
        return new Date(parsed);
      }
    }
  } catch {
    // ignore in SSR / Vitest without storage
  }
  return new Date();
}

/**
 * Advance the active Time Travel clock by `deltaMs` (used by 1s ticker when frozen/traveled).
 */
export function advanceTimeTravel(deltaMs: number): void {
  const current = nowDhaka().getTime();
  const nextIso = new Date(current + deltaMs).toISOString();
  setTimeTravel(nextIso);
}

const dhakaFormatter = new Intl.DateTimeFormat('en-CA', {
  timeZone: DHAKA_TZ,
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
  second: '2-digit',
  hour12: false,
});

export function getDhakaParts(date: Date = nowDhaka()): DhakaParts {
  const parts = dhakaFormatter.formatToParts(date);
  const map: Record<string, string> = {};
  for (const p of parts) {
    if (p.type !== 'literal') {
      map[p.type] = p.value;
    }
  }
  const year = Number(map.year);
  const month = Number(map.month);
  const day = Number(map.day);
  // Intl hour12:false can emit "24" for midnight in some locales; normalize to 0
  const rawHour = Number(map.hour);
  const hour = rawHour === 24 ? 0 : rawHour;
  const minute = Number(map.minute);
  const second = Number(map.second);

  const mm = String(month).padStart(2, '0');
  const dd = String(day).padStart(2, '0');
  const dateStr = `${year}-${mm}-${dd}`;
  const monthKey = `${year}-${mm}`;

  return { year, month, day, hour, minute, second, dateStr, monthKey };
}

export function todayDhaka(ref: Date = nowDhaka()): string {
  return getDhakaParts(ref).dateStr;
}

export function addDaysDhaka(dateStr: string, days: number): string {
  const [y, m, d] = dateStr.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d + days));
  const yy = dt.getUTCFullYear();
  const mm = String(dt.getUTCMonth() + 1).padStart(2, '0');
  const dd = String(dt.getUTCDate()).padStart(2, '0');
  return `${yy}-${mm}-${dd}`;
}

export function tomorrowDhaka(ref: Date = nowDhaka()): string {
  return addDaysDhaka(todayDhaka(ref), 1);
}

export function getMonthKey(dateStr: string = todayDhaka()): string {
  return dateStr.slice(0, 7);
}

export function getNextMonthKey(monthKey: string): string {
  const [y, m] = monthKey.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m, 1));
  const yy = dt.getUTCFullYear();
  const mm = String(dt.getUTCMonth() + 1).padStart(2, '0');
  return `${yy}-${mm}`;
}

export function getDaysInMonth(monthKey: string): string[] {
  const [y, m] = monthKey.split('-').map(Number);
  const daysCount = new Date(Date.UTC(y, m, 0)).getUTCDate();
  const result: string[] = [];
  const mm = String(m).padStart(2, '0');
  for (let d = 1; d <= daysCount; d++) {
    result.push(`${y}-${mm}-${String(d).padStart(2, '0')}`);
  }
  return result;
}

/**
 * Returns epoch milliseconds for YYYY-MM-DD at HH:00:00 Asia/Dhaka (UTC+6).
 */
export function dhakaDateHourMs(dateStr: string, hour: number): number {
  const [y, m, d] = dateStr.split('-').map(Number);
  // Asia/Dhaka is UTC+6:00 with no DST
  return Date.UTC(y, m - 1, d, hour - 6, 0, 0, 0);
}

/**
 * A meal date D locks at 06:00:00 Asia/Dhaka on date D.
 * Before 06:00:00 on date D -> false (editable).
 * At or after 06:00:00 on date D -> true (locked).
 */
export function isLocked(mealDate: string, ref: Date = nowDhaka()): boolean {
  const cutoffMs = dhakaDateHourMs(mealDate, 6);
  return ref.getTime() >= cutoffMs;
}

/**
 * Returns the next upcoming 06:00:00 Asia/Dhaka cutoff target and remaining ms.
 */
export function next6AM(ref: Date = nowDhaka()): {
  targetDateStr: string;
  targetMs: number;
  remainingMs: number;
} {
  const today = todayDhaka(ref);
  const today6AM = dhakaDateHourMs(today, 6);
  const nowMs = ref.getTime();
  if (nowMs < today6AM) {
    return {
      targetDateStr: today,
      targetMs: today6AM,
      remainingMs: today6AM - nowMs,
    };
  }
  const tomorrow = addDaysDhaka(today, 1);
  const tomorrow6AM = dhakaDateHourMs(tomorrow, 6);
  return {
    targetDateStr: tomorrow,
    targetMs: tomorrow6AM,
    remainingMs: tomorrow6AM - nowMs,
  };
}

export function formatCountdown(remainingMs: number): string {
  const totalSeconds = Math.max(0, Math.floor(remainingMs / 1000));
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  return `${String(hours).padStart(2, '0')}h ${String(minutes).padStart(2, '0')}m ${String(seconds).padStart(2, '0')}s`;
}

export function formatDisplayDate(dateStr: string): string {
  const [y, m, d] = dateStr.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d, 12, 0, 0));
  return new Intl.DateTimeFormat('en-US', {
    timeZone: DHAKA_TZ,
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(dt);
}

export function formatMonthYear(monthKey: string): string {
  const [y, m] = monthKey.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, 15, 12, 0, 0));
  return new Intl.DateTimeFormat('en-US', {
    timeZone: DHAKA_TZ,
    month: 'long',
    year: 'numeric',
  }).format(dt);
}
