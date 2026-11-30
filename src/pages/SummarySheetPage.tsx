import { useState } from 'react';
import { FileText, HelpCircle } from 'lucide-react';
import { CashInHandCard } from '../components/finance/CashInHandCard';
import { FormulaDrawer } from '../components/finance/FormulaDrawer';
import { ReportModal } from '../components/notice/ReportModal';
import { Badge, Button, Card } from '../components/ui';
import { useAuth } from '../hooks/useAuth';
import { useLedger } from '../hooks/useLedger';
import { formatBDT, formatRateBDT } from '../utils/money';
import { formatMonthYear } from '../utils/time';

export default function SummarySheetPage() {
  const { session } = useAuth();
  const { summary, settings } = useLedger();
  const [reportOpen, setReportOpen] = useState(false);
  const [formulaOpen, setFormulaOpen] = useState(false);

  const isAdmin = session?.role === 'admin';

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-extrabold text-forest-ink">
            Monthly Summary Sheet / মাসিক হিসাব ({formatMonthYear(summary.monthKey)})
          </h1>
          <p className="text-xs text-muted-olive">
            Live Meal Rate:{' '}
            <strong className="tabular-nums text-forest-ink">
              {formatRateBDT(summary.liveMealRate)}
            </strong>{' '}
            • Total Meals:{' '}
            <strong className="tabular-nums text-forest-ink">
              {summary.totalConsumedMeals}
            </strong>
            {summary.openingAdvanceCredit > 0 && (
              <>
                {' '}
                • Advance carried from previous month:{' '}
                <strong className="tabular-nums text-deep-sage">
                  {formatBDT(summary.openingAdvanceCredit)}
                </strong>
              </>
            )}
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <Button variant="outline" size="sm" onClick={() => setFormulaOpen(true)}>
            <HelpCircle className="h-4 w-4" />
            How is this calculated?
          </Button>
          {isAdmin && (
            <Button variant="cta" size="sm" onClick={() => setReportOpen(true)}>
              <FileText className="h-4 w-4" />
              Generate & Copy Report
            </Button>
          )}
        </div>
      </div>

      {/* Desktop Table */}
      <Card className="hidden overflow-hidden p-0 md:block">
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-border-sand bg-pale-meadow text-forest-ink">
                <th className="px-3 py-3 font-bold">Member</th>
                <th className="px-3 py-3 text-right font-bold">Morning</th>
                <th className="px-3 py-3 text-right font-bold">Lunch</th>
                <th className="px-3 py-3 text-right font-bold">Total</th>
                <th className="px-3 py-3 text-right font-bold">Meal Cost</th>
                <th className="px-3 py-3 text-right font-bold">Meal Paid</th>
                <th className="px-3 py-3 text-right font-bold">Net Balance</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border-sand/70">
              {summary.memberRows.map((row) => (
                <tr key={row.member.id} className="hover:bg-cream-ivory/60">
                  <td className="px-3 py-2.5 font-bold text-forest-ink">
                    {row.member.name}
                    <span className="ml-1.5 text-[11px] font-normal text-muted-olive">
                      ({row.member.flatRoom})
                    </span>
                  </td>
                  <td className="tabular-nums px-3 py-2.5 text-right">{row.morningMeals}</td>
                  <td className="tabular-nums px-3 py-2.5 text-right">{row.lunchMeals}</td>
                  <td className="tabular-nums px-3 py-2.5 text-right font-bold">
                    {row.totalMeals}
                  </td>
                  <td className="tabular-nums px-3 py-2.5 text-right">
                    {formatBDT(row.totalMealCost)}
                  </td>
                  <td className="tabular-nums px-3 py-2.5 text-right">
                    {formatBDT(row.mealFundPaid)}
                  </td>
                  <td className="tabular-nums px-3 py-2.5 text-right">
                    <Badge tone={row.netBalance >= 0 ? 'positive' : 'negative'}>
                      {row.netBalance >= 0
                        ? `+${formatBDT(row.netBalance)} Surplus`
                        : `−${formatBDT(Math.abs(row.netBalance))} Due`}
                    </Badge>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      {/* Mobile Stacked Cards */}
      <div className="space-y-3 md:hidden">
        {summary.memberRows.map((row) => (
          <Card key={row.member.id} className="space-y-2">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-sm font-bold text-forest-ink">{row.member.name}</h3>
              <Badge tone={row.netBalance >= 0 ? 'positive' : 'negative'}>
                {row.netBalance >= 0
                  ? `Surplus ${formatBDT(row.netBalance)}`
                  : `Due ${formatBDT(Math.abs(row.netBalance))}`}
              </Badge>
            </div>
            <div className="grid grid-cols-3 gap-2 rounded-xl bg-cream-ivory p-2 text-xs">
              <div>
                <span className="text-muted-olive">Meals</span>
                <p className="tabular-nums font-bold">
                  {row.morningMeals}M+{row.lunchMeals}L = {row.totalMeals}
                </p>
              </div>
              <div>
                <span className="text-muted-olive">Cost</span>
                <p className="tabular-nums font-bold">{formatBDT(row.totalMealCost)}</p>
              </div>
              <div>
                <span className="text-muted-olive">Meal Paid</span>
                <p className="tabular-nums font-bold">{formatBDT(row.mealFundPaid)}</p>
              </div>
            </div>
          </Card>
        ))}
      </div>

      <CashInHandCard summary={summary} onOpenFormulas={() => setFormulaOpen(true)} />

      <ReportModal
        open={reportOpen}
        onClose={() => setReportOpen(false)}
        summary={summary}
        settings={settings}
      />
      <FormulaDrawer open={formulaOpen} onClose={() => setFormulaOpen(false)} />
    </div>
  );
}
