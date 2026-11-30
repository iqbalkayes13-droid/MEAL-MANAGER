import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import {
  advanceTimeTravel,
  formatCountdown,
  getDhakaParts,
  getTimeTravelIso,
  next6AM,
  nowDhaka,
  setTimeTravel,
  tomorrowDhaka,
  type DhakaParts,
} from '../utils/time';

interface TimeContextValue {
  now: Date;
  parts: DhakaParts;
  today: string;
  tomorrow: string;
  monthKey: string;
  cutoffTargetDate: string;
  cutoffRemainingMs: number;
  countdownText: string;
  isTimeTraveled: boolean;
  applyTimeTravel: (isoOrNull: string | null) => void;
  refreshTime: () => void;
}

const TimeContext = createContext<TimeContextValue | null>(null);

export function TimeProvider({ children }: { children: React.ReactNode }) {
  const [now, setNow] = useState<Date>(() => nowDhaka());
  const [isTimeTraveled, setIsTimeTraveled] = useState<boolean>(
    () => Boolean(getTimeTravelIso())
  );

  useEffect(() => {
    const timer = window.setInterval(() => {
      if (getTimeTravelIso()) {
        advanceTimeTravel(1000);
      }
      setNow(nowDhaka());
    }, 1000);
    return () => window.clearInterval(timer);
  }, []);

  const refreshTime = useCallback(() => {
    setIsTimeTraveled(Boolean(getTimeTravelIso()));
    setNow(nowDhaka());
  }, []);

  const applyTimeTravel = useCallback(
    (isoOrNull: string | null) => {
      setTimeTravel(isoOrNull);
      refreshTime();
    },
    [refreshTime]
  );

  const parts = getDhakaParts(now);
  const today = parts.dateStr;
  const tomorrow = tomorrowDhaka(now);
  const monthKey = parts.monthKey;
  const next = next6AM(now);
  const countdownText = formatCountdown(next.remainingMs);

  return (
    <TimeContext.Provider
      value={{
        now,
        parts,
        today,
        tomorrow,
        monthKey,
        cutoffTargetDate: next.targetDateStr,
        cutoffRemainingMs: next.remainingMs,
        countdownText,
        isTimeTraveled,
        applyTimeTravel,
        refreshTime,
      }}
    >
      {children}
    </TimeContext.Provider>
  );
}

export function useTime(): TimeContextValue {
  const ctx = useContext(TimeContext);
  if (!ctx) throw new Error('useTime must be used within TimeProvider');
  return ctx;
}
