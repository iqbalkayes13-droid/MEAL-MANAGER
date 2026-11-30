import { useState } from 'react';
import {
  AlertCircle,
  Banknote,
  Calculator,
  CheckCircle2,
  Utensils,
} from 'lucide-react';
import { CashInHandCard } from '../components/finance/CashInHandCard';
import { FormulaDrawer } from '../components/finance/FormulaDrawer';
import { KitchenSummary } from '../components/meals/KitchenSummary';
import { MealControlCard } from '../components/meals/MealControlCard';
import { NoticeBoard } from '../components/notice/NoticeBoard';
import { Badge, Card, Skeleton, StatCard } from '../components/ui';
import { useAuth } from '../hooks/useAuth';
import { useLedger } from '../hooks/useLedger';
import { useMeals } from '../hooks/useMeals';
import { useTime } from '../hooks/useTime';
import { useToast } from '../hooks/useToast';
import { formatBDT, formatRateBDT } from '../utils/money';

export default function DashboardPage() {
  const { session } = useAuth();
  const { today, tomorrow } = useTime();
  const { showToast } = useToast();
  const { summary, settings, members, meals, loading } = useLedger();
  const { setMeal } = useMeals();
  const [formulaOpen, setFormulaOpen] = useState(false);

  if (loading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-36" />
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Skeleton className="h-28" />
          <Skeleton className="h-28" />
          <Skeleton className="h-28" />
          <Skeleton className="h-28" />
        </div>
      </div>
    );
  }

  const todayMeals = meals.filter((m) => m.date === today);
  const tomorrowMeals = meals.filter((m) => m.date === tomorrow);

  if (session?.role === 'admin') {
    const unpaidCount = summary.memberRows.filter((r) => r.isUnpaidOrPartial).length;
    return (
      <div className="space-y-5">
        <KitchenSummary
          today={today}
          tomorrow={tomorrow}
          members={members}
          todayMeals={todayMeals}
          tomorrowMeals={tomorrowMeals}
        />

        <NoticeBoard settings={settings} />

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <StatCard
            label="Live Meal Rate / মিল রেট"
            value={formatRateBDT(summary.liveMealRate)}
            sublabel={`Bazaar ${formatBDT(summary.totalMealBazaar)} ÷ ${summary.totalConsumedMeals} meals`}
            icon={<Calculator className="h-4 w-4" />}
          />
          <StatCard
            label="Total Consumed Meals"
            value={String(summary.totalConsumedMeals)}
            sublabel={`${members.length} / 15 members`}
            icon={<Utensils className="h-4 w-4" />}
          />
          <StatCard
            label="Cash in Hand / হাতে নগদ"
            value={formatBDT(summary.cashInHand)}
            sublabel={`Collected ${formatBDT(summary.totalCashCollected)}`}
            icon={<Banknote className="h-4 w-4" />}
            tone={summary.cashInHand >= 0 ? 'positive' : 'negative'}
          />
          <StatCard
            label="Unpaid / Partial Members"
            value={String(unpaidCount)}
            sublabel={`Total Dues: ${formatBDT(summary.totalMemberDues)}`}
            icon={<AlertCircle className="h-4 w-4" />}
            tone={unpaidCount > 0 ? 'negative' : 'positive'}
          />
        </div>

        <CashInHandCard summary={summary} onOpenFormulas={() => setFormulaOpen(true)} />
        <FormulaDrawer open={formulaOpen} onClose={() => setFormulaOpen(false)} />
      </div>
    );
  }

  // Member Dashboard
  const myMember = members.find((m) => m.id === session?.id);
  const myRow = summary.memberRows.find((r) => r.member.id === session?.id);
  const myTomorrowEntry = tomorrowMeals.find((m) => m.memberId === session?.id);

  // Last 10 days mini chart for this member
  const myRecentMeals = meals
    .filter((m) => m.memberId === session?.id && m.date <= today)
    .sort((a, b) => a.date.localeCompare(b.date))
    .slice(-10);

  return (
    <div className="space-y-5">
      <NoticeBoard settings={settings} />

      {myMember && (
        <div className="space-y-2">
          <h2 className="text-sm font-bold uppercase tracking-wide text-muted-olive">
            Tomorrow&apos;s Meal Preference / আগামীকালের মিল
          </h2>
          <MealControlCard
            dateStr={tomorrow}
            member={myMember}
            entry={myTomorrowEntry}
            isAdmin={false}
            onChange={async (morning, lunch) => {
              const res = await setMeal({
                dateStr: tomorrow,
                member: myMember,
                morning,
                lunch,
                actorId: myMember.id,
                actorRole: 'member',
              });
              if (!res.ok) {
                showToast(res.error || 'Could not update meal.', 'error');
              } else {
                showToast('Tomorrow’s meal updated!', 'success');
              }
            }}
          />
        </div>
      )}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          label="Live Meal Rate / মিল রেট"
          value={formatRateBDT(summary.liveMealRate)}
          sublabel="Updates live with bazaar"
          icon={<Calculator className="h-4 w-4" />}
        />
        <StatCard
          label="My Total Meals"
          value={String(myRow?.totalMeals ?? 0)}
          sublabel={`${myRow?.morningMeals ?? 0} Morning + ${myRow?.lunchMeals ?? 0} Lunch`}
          icon={<Utensils className="h-4 w-4" />}
        />
        <StatCard
          label="My Meal Cost vs Paid"
          value={formatBDT(myRow?.totalMealCost ?? 0)}
          sublabel={`Meal Fund Paid: ${formatBDT(myRow?.mealFundPaid ?? 0)}`}
          icon={<Banknote className="h-4 w-4" />}
        />
        <StatCard
          label={
            (myRow?.netBalance ?? 0) >= 0
              ? 'Refundable / Surplus'
              : 'Extra Payment Due'
          }
          value={formatBDT(Math.abs(myRow?.netBalance ?? 0))}
          sublabel={
            myRow?.remainingDeposit
              ? `Remaining Deposit: ${formatBDT(myRow.remainingDeposit)}`
              : 'Deposit complete'
          }
          icon={
            (myRow?.netBalance ?? 0) >= 0 ? (
              <CheckCircle2 className="h-4 w-4" />
            ) : (
              <AlertCircle className="h-4 w-4" />
            )
          }
          tone={(myRow?.netBalance ?? 0) >= 0 ? 'positive' : 'negative'}
        />
      </div>

      <Card className="space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-bold text-forest-ink">
            Recent Daily Meals (Last 10 Days)
          </h3>
          <button
            type="button"
            onClick={() => setFormulaOpen(true)}
            className="text-xs font-semibold text-forest-ink underline"
          >
            How is this calculated?
          </button>
        </div>
        {myRecentMeals.length === 0 ? (
          <p className="text-xs text-muted-olive">No finalized meals recorded yet.</p>
        ) : (
          <div className="grid grid-cols-5 gap-2 sm:grid-cols-10">
            {myRecentMeals.map((m) => {
              const total = m.morning + m.lunch;
              const heightPct = Math.min(100, (total / 3) * 100);
              return (
                <div key={m.id} className="flex flex-col items-center gap-1">
                  <div className="flex h-20 w-full items-end justify-center rounded-lg bg-cream-ivory p-1">
                    <div
                      style={{ height: `${Math.max(10, heightPct)}%` }}
                      className={`w-full rounded-md ${
                        total > 0 ? 'bg-deep-sage' : 'bg-terracotta-rust/50'
                      }`}
                    />
                  </div>
                  <span className="tabular-nums text-[11px] font-bold text-forest-ink">
                    {total}
                  </span>
                  <span className="tabular-nums text-[10px] text-muted-olive">
                    {m.date.slice(8)}
                  </span>
                </div>
              );
            })}
          </div>
        )}
        {myRow && myRow.extraChargesUnpaid > 0 && (
          <Badge tone="negative">
            Unpaid Extra Charges: {formatBDT(myRow.extraChargesUnpaid)}
          </Badge>
        )}
      </Card>

      <FormulaDrawer open={formulaOpen} onClose={() => setFormulaOpen(false)} />
    </div>
  );
}
