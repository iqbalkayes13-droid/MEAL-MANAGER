import { useState } from 'react';
import { Check, Pencil, Plus, Trash2 } from 'lucide-react';
import { ExpenseFormModal } from '../components/finance/ExpenseFormModal';
import { Badge, Button, Card, ConfirmDialog, EmptyState } from '../components/ui';
import { useAuth } from '../hooks/useAuth';
import { useExpenses } from '../hooks/useExpenses';
import { useTime } from '../hooks/useTime';
import { useToast } from '../hooks/useToast';
import type { Expense, ExpenseCategory } from '../types';
import { formatBDT } from '../utils/money';

const categoryMeta: Record<ExpenseCategory, { label: string; note: string }> = {
  meal_bazaar: {
    label: 'Daily Meal Bazaar / মিল বাজার',
    note: 'Included in Live Meal Rate',
  },
  fixed_bill: {
    label: 'Fixed / Utility Bills',
    note: 'Paid from Fixed Fund (Excluded from Meal Rate)',
  },
  advance_bazaar: {
    label: 'Next-Month Advance Bazaar / অগ্রিম',
    note: 'Excluded now; carried forward on month close',
  },
  external: {
    label: 'External Receivables',
    note: 'Not Cash-in-Hand until marked Received',
  },
};

export default function BazaarExpensesPage() {
  const { session } = useAuth();
  const { today } = useTime();
  const { showToast } = useToast();
  const { expenses, addExpense, updateExpense, deleteExpense, toggleExternalReceived } =
    useExpenses();

  const isAdmin = session?.role === 'admin';
  const [activeCat, setActiveCat] = useState<ExpenseCategory>('meal_bazaar');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Expense | null>(null);
  const [deleting, setDeleting] = useState<Expense | null>(null);

  const visibleExpenses = isAdmin
    ? expenses.filter((e) => e.category === activeCat)
    : expenses.filter((e) => e.category === 'meal_bazaar');

  const categoryTotal = visibleExpenses.reduce((acc, e) => acc + e.amount, 0);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-extrabold text-forest-ink">
            {isAdmin ? 'Expenses & Bazaar / বাজার ও খরচ' : 'Daily Meal Bazaar / মিল বাজার'}
          </h1>
          <p className="text-xs text-muted-olive">
            {isAdmin
              ? categoryMeta[activeCat].note
              : 'Read-only daily meal bazaar entries included in the meal rate.'}
          </p>
        </div>
        {isAdmin && (
          <Button
            variant="cta"
            onClick={() => {
              setEditing(null);
              setModalOpen(true);
            }}
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            Add Expense
          </Button>
        )}
      </div>

      {isAdmin && (
        <div className="flex flex-wrap gap-2">
          {(Object.keys(categoryMeta) as ExpenseCategory[]).map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setActiveCat(cat)}
              className={`min-h-[44px] rounded-xl px-3 py-2 text-xs font-bold transition-colors ${
                activeCat === cat
                  ? 'bg-sage-olive text-forest-ink shadow-sm'
                  : 'border border-border-sand bg-sand-beige text-muted-olive hover:text-forest-ink'
              }`}
            >
              {categoryMeta[cat].label}
            </button>
          ))}
        </div>
      )}

      <Card highlight className="flex items-center justify-between">
        <span className="text-sm font-bold text-forest-ink">
          Total ({categoryMeta[isAdmin ? activeCat : 'meal_bazaar'].label})
        </span>
        <span className="tabular-nums text-xl font-extrabold text-forest-ink">
          {formatBDT(categoryTotal)}
        </span>
      </Card>

      {visibleExpenses.length === 0 ? (
        <EmptyState
          title="No entries yet"
          description="No expenses have been logged in this category for the current month."
        />
      ) : (
        <div className="space-y-3">
          {visibleExpenses.map((exp) => {
            const remainingPayable =
              exp.category === 'fixed_bill'
                ? Math.max(0, exp.amount - (exp.paidAmount ?? exp.amount))
                : 0;
            return (
              <Card key={exp.id} className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="text-sm font-bold text-forest-ink">{exp.title}</h3>
                    <Badge tone="neutral">{exp.date}</Badge>
                    {exp.category === 'fixed_bill' && remainingPayable > 0 && (
                      <Badge tone="negative">
                        Payable: {formatBDT(remainingPayable)}
                      </Badge>
                    )}
                    {exp.category === 'external' && (
                      <Badge tone={exp.received ? 'positive' : 'warning'}>
                        {exp.received ? 'Received' : 'Pending'}
                      </Badge>
                    )}
                  </div>
                  <p className="text-xs text-muted-olive">
                    Paid by {exp.paidBy}
                    {exp.note ? ` • ${exp.note}` : ''}
                  </p>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 sm:justify-end">
                  <div className="text-right">
                    <p className="tabular-nums text-base font-extrabold text-forest-ink">
                      {formatBDT(exp.amount)}
                    </p>
                    {exp.category === 'fixed_bill' && remainingPayable > 0 && (
                      <p className="tabular-nums text-[11px] text-deep-sage">
                        Paid: {formatBDT(exp.paidAmount)}
                      </p>
                    )}
                  </div>

                  {isAdmin && (
                    <div className="flex items-center gap-1.5">
                      {exp.category === 'external' && (
                        <Button
                          size="sm"
                          variant={exp.received ? 'outline' : 'positive'}
                          onClick={async () => {
                            await toggleExternalReceived(exp, session.id);
                            showToast(
                              exp.received ? 'Marked pending.' : 'Marked received!'
                            );
                          }}
                        >
                          <Check className="h-3.5 w-3.5" />
                          {exp.received ? 'Undo' : 'Mark Received'}
                        </Button>
                      )}
                      <button
                        type="button"
                        onClick={() => {
                          setEditing(exp);
                          setModalOpen(true);
                        }}
                        aria-label={`Edit ${exp.title}`}
                        className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl border border-border-sand bg-cream-ivory text-forest-ink hover:bg-pale-meadow"
                      >
                        <Pencil className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeleting(exp)}
                        aria-label={`Delete ${exp.title}`}
                        className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl border border-border-sand bg-cream-ivory text-terracotta-rust hover:bg-pale-meadow"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  )}
                </div>
              </Card>
            );
          })}
        </div>
      )}

      {isAdmin && (
        <>
          <ExpenseFormModal
            open={modalOpen}
            onClose={() => setModalOpen(false)}
            today={today}
            actorName={session.displayName}
            editing={editing}
            onSave={async (data) => {
              if (editing) {
                await updateExpense(editing, data, session.id);
                showToast('Expense updated!');
              } else {
                await addExpense(data, session.id);
                showToast('Expense added!');
              }
            }}
          />
          <ConfirmDialog
            open={Boolean(deleting)}
            onClose={() => setDeleting(null)}
            title="Delete Expense"
            description={`Are you sure you want to delete "${deleting?.title}"? This action is recorded in the audit log.`}
            confirmLabel="Delete"
            onConfirm={async () => {
              if (deleting) {
                await deleteExpense(deleting, session.id);
                showToast('Expense deleted.');
              }
            }}
          />
        </>
      )}
    </div>
  );
}
