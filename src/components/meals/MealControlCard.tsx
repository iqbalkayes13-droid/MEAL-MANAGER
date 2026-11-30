import { Check, Clock, Lock, Ban, Plane } from 'lucide-react';
import type { MealEntry, Member } from '../../types';
import { isMemberMealBlocked } from '../../utils/mealFinalizer';
import { formatDisplayDate, isLocked } from '../../utils/time';
import { useTime } from '../../hooks/useTime';
import { Badge, Card, Stepper } from '../ui';

interface MealControlCardProps {
  dateStr: string;
  member: Member;
  entry?: MealEntry;
  isAdmin: boolean;
  onChange: (morning: number, lunch: number) => void;
}

export function MealControlCard({
  dateStr,
  member,
  entry,
  isAdmin,
  onChange,
}: MealControlCardProps) {
  const { now, countdownText } = useTime();
  const lockedByTime = isLocked(dateStr, now);
  const blockedByStatus = isMemberMealBlocked(member);
  const disabled = blockedByStatus || (lockedByTime && !isAdmin);

  const morning = blockedByStatus ? 0 : (entry?.morning ?? 1);
  const lunch = blockedByStatus ? 0 : (entry?.lunch ?? 1);

  return (
    <Card className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="text-sm font-bold text-forest-ink">
            {formatDisplayDate(dateStr)}
          </h3>
          <p className="text-xs text-muted-olive">{member.name}</p>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {member.status === 'meal_off_due_lock' && (
            <Badge tone="negative" icon={<Ban className="h-3 w-3" />}>
              Meals disabled – dues pending
            </Badge>
          )}
          {member.longLeave && (
            <Badge tone="warning" icon={<Plane className="h-3 w-3" />}>
              On leave
            </Badge>
          )}
          {!blockedByStatus && lockedByTime && (
            <Badge tone="negative" icon={<Lock className="h-3 w-3" />}>
              {isAdmin ? 'Locked (Admin Override)' : 'Locked'}
            </Badge>
          )}
          {!blockedByStatus && !lockedByTime && (
            <Badge tone="sage" icon={<Clock className="h-3 w-3" />}>
              <span className="tabular-nums" aria-live="polite">
                Locks in {countdownText}
              </span>
            </Badge>
          )}
          {entry?.source === 'auto' && (
            <Badge tone="neutral">Auto</Badge>
          )}
          {entry?.source === 'admin' && (
            <Badge tone="warning">Admin</Badge>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        {/* Morning Slot */}
        <div className="flex items-center justify-between rounded-xl border border-border-sand bg-cream-ivory p-3">
          <div>
            <p className="text-sm font-bold text-forest-ink">Morning / সকাল</p>
            <div className="mt-1">
              {morning > 0 ? (
                <Badge tone="positive" icon={<Check className="h-3 w-3" />}>
                  ON ({morning})
                </Badge>
              ) : (
                <Badge tone="negative">OFF (0)</Badge>
              )}
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={disabled}
              onClick={() => onChange(morning > 0 ? 0 : 1, lunch)}
              aria-label={`Toggle morning meal for ${member.name}`}
              className={`min-h-[44px] rounded-xl px-3 text-xs font-bold transition-colors disabled:opacity-40 ${
                morning > 0
                  ? 'bg-deep-sage text-white'
                  : 'bg-terracotta-rust text-white'
              }`}
            >
              {morning > 0 ? 'ON' : 'OFF'}
            </button>
            <Stepper
              value={morning}
              onChange={(val) => onChange(val, lunch)}
              disabled={disabled}
              label="Morning meal"
            />
          </div>
        </div>

        {/* Lunch Slot */}
        <div className="flex items-center justify-between rounded-xl border border-border-sand bg-cream-ivory p-3">
          <div>
            <p className="text-sm font-bold text-forest-ink">Lunch / দুপুর</p>
            <div className="mt-1">
              {lunch > 0 ? (
                <Badge tone="positive" icon={<Check className="h-3 w-3" />}>
                  ON ({lunch})
                </Badge>
              ) : (
                <Badge tone="negative">OFF (0)</Badge>
              )}
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={disabled}
              onClick={() => onChange(morning, lunch > 0 ? 0 : 1)}
              aria-label={`Toggle lunch meal for ${member.name}`}
              className={`min-h-[44px] rounded-xl px-3 text-xs font-bold transition-colors disabled:opacity-40 ${
                lunch > 0
                  ? 'bg-deep-sage text-white'
                  : 'bg-terracotta-rust text-white'
              }`}
            >
              {lunch > 0 ? 'ON' : 'OFF'}
            </button>
            <Stepper
              value={lunch}
              onChange={(val) => onChange(morning, val)}
              disabled={disabled}
              label="Lunch meal"
            />
          </div>
        </div>
      </div>
    </Card>
  );
}
