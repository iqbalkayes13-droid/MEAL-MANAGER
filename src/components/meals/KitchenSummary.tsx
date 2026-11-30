import { Copy, Utensils } from 'lucide-react';
import type { MealEntry, Member } from '../../types';
import { useToast } from '../../hooks/useToast';
import { buildKitchenUpdateText } from '../../utils/reportGenerator';
import { formatDisplayDate } from '../../utils/time';
import { Badge, Button, Card } from '../ui';

export async function copyToClipboard(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // fallback below
  }
  try {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.style.position = 'fixed';
    ta.style.left = '-9999px';
    document.body.appendChild(ta);
    ta.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(ta);
    return ok;
  } catch {
    return false;
  }
}

export function KitchenSummary({
  today,
  members,
  todayMeals,
  tomorrowMeals,
}: {
  today: string;
  tomorrow?: string;
  members: Member[];
  todayMeals: MealEntry[];
  tomorrowMeals: MealEntry[];
}) {
  const { showToast } = useToast();

  const summarize = (entries: MealEntry[]) => {
    const map = new Map(entries.map((e) => [e.memberId, e]));
    let morning = 0;
    let lunch = 0;
    const offList: Array<{ name: string; reason: string }> = [];

    for (const m of members) {
      const blockedDue = m.status === 'meal_off_due_lock';
      const leave = m.longLeave;
      const e = map.get(m.id);
      const mVal = blockedDue || leave ? 0 : (e?.morning ?? 1);
      const lVal = blockedDue || leave ? 0 : (e?.lunch ?? 1);
      morning += mVal;
      lunch += lVal;
      if (mVal === 0 && lVal === 0) {
        const reason = leave ? 'On leave' : blockedDue ? 'Due lock' : 'OFF';
        offList.push({ name: m.name.split(' ')[0], reason });
      }
    }
    return { morning, lunch, offList };
  };

  const todayStats = summarize(todayMeals);
  const tomorrowStats = summarize(tomorrowMeals);

  const handleCopy = async () => {
    const text = buildKitchenUpdateText(today, todayMeals, members);
    const ok = await copyToClipboard(text);
    showToast(ok ? 'Copied!' : 'Could not copy automatically.', ok ? 'success' : 'error');
  };

  return (
    <Card highlight className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-sage-olive text-forest-ink">
            <Utensils className="h-4 w-4" aria-hidden="true" />
          </span>
          <div>
            <h2 className="text-base font-bold text-forest-ink">
              Kitchen Summary / রান্নাঘরের হিসাব
            </h2>
            <p className="text-xs text-muted-olive">{formatDisplayDate(today)} (Finalized)</p>
          </div>
        </div>
        <Button variant="cta" size="sm" onClick={handleCopy}>
          <Copy className="h-3.5 w-3.5" aria-hidden="true" />
          Copy Kitchen Update
        </Button>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <div className="rounded-xl border border-border-sand bg-cream-ivory p-3">
          <p className="text-xs font-semibold text-muted-olive">Today Morning</p>
          <p className="tabular-nums text-2xl font-extrabold text-deep-sage">
            {todayStats.morning}
          </p>
        </div>
        <div className="rounded-xl border border-border-sand bg-cream-ivory p-3">
          <p className="text-xs font-semibold text-muted-olive">Today Lunch</p>
          <p className="tabular-nums text-2xl font-extrabold text-deep-sage">
            {todayStats.lunch}
          </p>
        </div>
        <div className="rounded-xl border border-border-sand bg-cream-ivory p-3">
          <p className="text-xs font-semibold text-muted-olive">Tomorrow (Running)</p>
          <p className="tabular-nums text-sm font-bold text-forest-ink mt-1">
            Morning: {tomorrowStats.morning} • Lunch: {tomorrowStats.lunch}
          </p>
          <p className="text-[11px] text-muted-olive">Locks 6:00 AM</p>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-1.5 text-xs">
        <span className="font-semibold text-forest-ink">OFF Today:</span>
        {todayStats.offList.length === 0 ? (
          <Badge tone="positive">All members ON</Badge>
        ) : (
          todayStats.offList.map((o) => (
            <Badge key={o.name} tone="negative">
              {o.name} ({o.reason})
            </Badge>
          ))
        )}
      </div>
    </Card>
  );
}
