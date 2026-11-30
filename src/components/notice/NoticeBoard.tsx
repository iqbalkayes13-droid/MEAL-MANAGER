import { Bell, CalendarClock, Phone } from 'lucide-react';
import type { MonthSettings } from '../../types';
import { useTime } from '../../hooks/useTime';
import { formatBDT } from '../../utils/money';
import { Badge, Card } from '../ui';

export function NoticeBoard({ settings }: { settings: MonthSettings }) {
  const { parts } = useTime();
  const daysLeft = settings.deadlineDay - parts.day;
  const isPastDeadline = parts.day > settings.deadlineDay;

  return (
    <Card className="space-y-3 border-l-4 border-l-caramel-tan">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Bell className="h-4 w-4 text-forest-ink" aria-hidden="true" />
          <h2 className="text-sm font-bold text-forest-ink">
            Notice Board / নোটিশ বোর্ড
          </h2>
        </div>

        {isPastDeadline ? (
          <Badge tone="negative" icon={<CalendarClock className="h-3 w-3" />}>
            Deposit deadline: {settings.deadlineDay}th (Past due)
          </Badge>
        ) : (
          <Badge tone="warning" icon={<CalendarClock className="h-3 w-3" />}>
            Deposit deadline: {settings.deadlineDay}th ({daysLeft}d left)
          </Badge>
        )}
      </div>

      <p className="rounded-xl bg-cream-ivory p-3 text-sm leading-relaxed text-forest-ink">
        {settings.noticeText}
      </p>

      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted-olive">
        <span>
          Monthly Fee:{' '}
          <strong className="tabular-nums text-forest-ink">
            {formatBDT(settings.monthlyDeposit)}
          </strong>{' '}
          (Meal {formatBDT(settings.mealFundPortion)} + Fixed{' '}
          {formatBDT(settings.fixedFundPortion)})
        </span>
        <span className="flex items-center gap-1">
          <Phone className="h-3 w-3" aria-hidden="true" />
          {settings.contacts.managerName}: {settings.contacts.managerPhone} |{' '}
          {settings.contacts.nafisName}: {settings.contacts.nafisPhone} | bKash:{' '}
          {settings.contacts.bkashNumber}
        </span>
      </div>
    </Card>
  );
}
