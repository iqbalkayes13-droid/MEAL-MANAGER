import { Banknote, HelpCircle } from 'lucide-react';
import type { LedgerSummary } from '../../types';
import { formatBDT } from '../../utils/money';
import { Button, Card } from '../ui';

export function CashInHandCard({
  summary,
  onOpenFormulas,
}: {
  summary: LedgerSummary;
  onOpenFormulas?: () => void;
}) {
  const rows = [
    {
      label: 'Total Cash Collected (Deposits + Paid Extras + Received Ext.)',
      value: formatBDT(summary.totalCashCollected),
      tone: 'text-deep-sage',
    },
    {
      label: 'Total Cash Spent (Meal Bazaar + Paid Bills + Advance Bazaar)',
      value: `− ${formatBDT(summary.totalCashSpent)}`,
      tone: 'text-terracotta-rust',
    },
    {
      label: 'Total Member Dues (Remaining Deposits + Unpaid Extras + Deficits)',
      value: formatBDT(summary.totalMemberDues),
      tone: 'text-forest-ink',
    },
    {
      label: 'External Receivables (Pending)',
      value: formatBDT(summary.externalReceivablePending),
      tone: 'text-muted-olive',
    },
    {
      label: 'Pending Cook / Fixed Payable',
      value: formatBDT(summary.pendingCookPayable),
      tone: summary.pendingCookPayable > 0 ? 'text-terracotta-rust' : 'text-muted-olive',
    },
    {
      label: 'Fixed Fund Balance (Collected − Spent)',
      value: formatBDT(summary.fixedFundBalance),
      tone: summary.fixedFundBalance >= 0 ? 'text-deep-sage' : 'text-terracotta-rust',
    },
  ];

  return (
    <Card className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border-sand pb-3">
        <div className="flex items-center gap-2">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-sage-olive text-forest-ink">
            <Banknote className="h-4 w-4" aria-hidden="true" />
          </span>
          <div>
            <h3 className="text-base font-bold text-forest-ink">
              Cash-in-Hand / হাতে নগদ
            </h3>
            <p className="text-xs text-muted-olive">Exact live cash reconciliation</p>
          </div>
        </div>
        {onOpenFormulas && (
          <Button variant="outline" size="sm" onClick={onOpenFormulas}>
            <HelpCircle className="h-3.5 w-3.5" aria-hidden="true" />
            How is this calculated?
          </Button>
        )}
      </div>

      <div className="rounded-xl bg-pale-meadow p-3 text-center">
        <p className="text-xs font-semibold uppercase tracking-wide text-muted-olive">
          Exact Cash-in-Hand (Collected − Spent)
        </p>
        <p
          className={`tabular-nums mt-1 text-3xl font-extrabold ${
            summary.cashInHand >= 0 ? 'text-deep-sage' : 'text-terracotta-rust'
          }`}
        >
          {formatBDT(summary.cashInHand)}
        </p>
      </div>

      <div className="space-y-2 text-xs">
        {rows.map((r) => (
          <div
            key={r.label}
            className="flex items-center justify-between gap-2 border-b border-border-sand/50 pb-1.5 last:border-b-0"
          >
            <span className="text-muted-olive">{r.label}</span>
            <span className={`tabular-nums shrink-0 font-bold ${r.tone}`}>{r.value}</span>
          </div>
        ))}
      </div>
    </Card>
  );
}
