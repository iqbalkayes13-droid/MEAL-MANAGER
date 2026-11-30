import { useState } from 'react';
import { Clock, RotateCcw } from 'lucide-react';
import { useTime } from '../../hooks/useTime';
import { addDaysDhaka, getDhakaParts, todayDhaka } from '../../utils/time';
import { Button } from '../ui';

/**
 * Dev-only Time Travel panel (automatically excluded from production builds).
 */
export function DevTimeTravel() {
  const { now, isTimeTraveled, applyTimeTravel } = useTime();
  const [open, setOpen] = useState(false);

  if (!import.meta.env.DEV) {
    return null;
  }

  const parts = getDhakaParts(now);
  const currentToday = todayDhaka(now);
  const tomorrow = addDaysDhaka(currentToday, 1);
  const monthPrefix = parts.monthKey;

  const jumpTo = (isoWithOffset: string) => {
    applyTimeTravel(isoWithOffset);
  };

  return (
    <div className="fixed bottom-20 left-3 z-40 lg:bottom-4 lg:left-68">
      {!open ? (
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="flex min-h-[40px] items-center gap-2 rounded-full border border-border-sand bg-caramel-tan px-3 py-1.5 text-xs font-bold text-charcoal-ink shadow-md hover:brightness-95"
        >
          <Clock className="h-3.5 w-3.5" aria-hidden="true" />
          <span>
            Dev Time {isTimeTraveled ? '(ACTIVE)' : ''}
          </span>
        </button>
      ) : (
        <div className="w-72 rounded-2xl border border-border-sand bg-sand-beige p-3 shadow-xl">
          <div className="mb-2 flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wide text-forest-ink">
              Dev Time Travel (Asia/Dhaka)
            </span>
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="rounded-lg px-2 py-0.5 text-xs font-semibold text-muted-olive hover:bg-pale-meadow"
            >
              Hide
            </button>
          </div>
          <p className="tabular-nums mb-2 rounded-lg bg-cream-ivory px-2.5 py-1.5 text-xs font-semibold text-forest-ink">
            {parts.dateStr} {String(parts.hour).padStart(2, '0')}:
            {String(parts.minute).padStart(2, '0')}:{String(parts.second).padStart(2, '0')} (+06)
          </p>
          <div className="grid grid-cols-2 gap-1.5">
            <Button
              size="sm"
              variant="outline"
              onClick={() => jumpTo(`${tomorrow}T05:59:50+06:00`)}
            >
              Tomorrow 05:59:50
            </Button>
            <Button
              size="sm"
              variant="outline"
              onClick={() => jumpTo(`${tomorrow}T06:00:00+06:00`)}
            >
              Tomorrow 06:00:00
            </Button>
            <Button
              size="sm"
              variant="outline"
              onClick={() => jumpTo(`${monthPrefix}-05T10:00:00+06:00`)}
            >
              5th of Month
            </Button>
            <Button
              size="sm"
              variant="ghost"
              onClick={() => applyTimeTravel(null)}
              disabled={!isTimeTraveled}
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Reset Real
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
