import { useState } from 'react';
import { Archive } from 'lucide-react';
import { Badge, Card, EmptyState } from '../components/ui';
import { useNotice } from '../hooks/useNotice';
import { formatBDT, formatRateBDT } from '../utils/money';
import { formatMonthYear } from '../utils/time';

export default function ArchivePage() {
  const { archives } = useNotice();
  const [selectedKey, setSelectedKey] = useState<string>(archives[0]?.monthKey ?? '');

  if (archives.length === 0) {
    return (
      <div className="space-y-4">
        <h1 className="text-xl font-extrabold text-forest-ink">
          Month Archives / পূর্ববর্তী মাসের হিসাব
        </h1>
        <EmptyState
          title="No archived months yet"
          description="When an admin closes a month in Settings, a read-only snapshot and carry-forward credit will appear here."
        />
      </div>
    );
  }

  const activeArchive =
    archives.find((a) => a.monthKey === selectedKey) ?? archives[0];

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <Archive className="h-5 w-5 text-forest-ink" aria-hidden="true" />
          <h1 className="text-xl font-extrabold text-forest-ink">
            Month Archives / আর্কাইভ
          </h1>
        </div>
        <select
          value={activeArchive.monthKey}
          onChange={(e) => setSelectedKey(e.target.value)}
          className="min-h-[44px] rounded-xl border border-border-sand bg-sand-beige px-3 text-sm font-semibold text-forest-ink"
        >
          {archives.map((a) => (
            <option key={a.monthKey} value={a.monthKey}>
              {formatMonthYear(a.monthKey)}
            </option>
          ))}
        </select>
      </div>

      <Card highlight className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <div>
          <p className="text-xs text-muted-olive">Final Meal Rate</p>
          <p className="tabular-nums text-xl font-extrabold text-forest-ink">
            {formatRateBDT(activeArchive.snapshot.summary.liveMealRate)}
          </p>
        </div>
        <div>
          <p className="text-xs text-muted-olive">Final Cash in Hand</p>
          <p className="tabular-nums text-xl font-extrabold text-deep-sage">
            {formatBDT(activeArchive.snapshot.summary.cashInHand)}
          </p>
        </div>
        <div>
          <p className="text-xs text-muted-olive">Advance Carried Forward</p>
          <p className="tabular-nums text-xl font-extrabold text-forest-ink">
            {formatBDT(activeArchive.carryForward.advanceBazaarCredit)}
          </p>
        </div>
      </Card>

      <Card className="space-y-2">
        <h2 className="text-sm font-bold text-forest-ink">Frozen Member Balances</h2>
        <div className="divide-y divide-border-sand text-xs">
          {activeArchive.snapshot.summary.memberRows.map((r) => (
            <div key={r.member.id} className="flex items-center justify-between py-2">
              <span className="font-semibold text-forest-ink">
                {r.member.name} ({r.totalMeals} meals)
              </span>
              <Badge tone={r.netBalance >= 0 ? 'positive' : 'negative'}>
                {r.netBalance >= 0
                  ? `Surplus ${formatBDT(r.netBalance)}`
                  : `Due ${formatBDT(Math.abs(r.netBalance))}`}
              </Badge>
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
}
