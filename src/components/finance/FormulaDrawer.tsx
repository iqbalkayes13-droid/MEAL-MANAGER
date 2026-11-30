import { Modal } from '../ui';

export function FormulaDrawer({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const formulas = [
    {
      title: '1. Live Meal Rate (লাইভ মিল রেট)',
      formula: 'Total Meal Bazaar ÷ Total Consumed Meals',
      note: 'Includes Daily Meal Bazaar + Opening Advance Credit from last month. Excludes Fixed Bills, this month’s Advance Bazaar, External Receivables, and future unfinalized meals.',
    },
    {
      title: '2. Member Meal Cost & Net Balance',
      formula: 'Net Balance = Meal Fund Paid − (Total Meals × Live Meal Rate)',
      note: 'Positive (+) means Refundable/Surplus (Deep Sage Green). Negative (−) means Extra Payment Due (Terracotta Rust).',
    },
    {
      title: '3. Split Deposit (Default 80% / 20%)',
      formula: 'Meal Part = Amount × (Meal Portion ÷ Monthly Deposit); Fixed Part = Remainder',
      note: 'Example: 3,000 BDT splits into 2,400 BDT Meal Fund + 600 BDT Fixed Fund.',
    },
    {
      title: '4. Fixed Fund & Cook Payable',
      formula: 'Fixed Balance = Fixed Fund Collected − Paid Fixed Bills',
      note: 'Pending Cook Payable tracks (Total Salary − Paid Amount) separately.',
    },
    {
      title: '5. Exact Cash-in-Hand (হাতে নগদ)',
      formula: 'Total Cash Collected − Total Cash Spent',
      note: 'External Receivables are excluded from Cash-in-Hand until marked Received.',
    },
  ];

  return (
    <Modal open={open} onClose={onClose} title="How is this calculated? / হিসাবের নিয়ম">
      <div className="space-y-3">
        {formulas.map((f) => (
          <div key={f.title} className="rounded-xl border border-border-sand bg-cream-ivory p-3">
            <h4 className="text-sm font-bold text-forest-ink">{f.title}</h4>
            <p className="mt-1 rounded-lg bg-pale-meadow px-2.5 py-1.5 font-mono text-xs font-semibold text-forest-ink">
              {f.formula}
            </p>
            <p className="mt-1.5 text-xs text-muted-olive">{f.note}</p>
          </div>
        ))}
      </div>
    </Modal>
  );
}
