import React, { useState } from 'react';
import {
  AlertTriangle,
  Ban,
  CheckCircle2,
  Plane,
  Plus,
  Trash2,
  UserPlus,
  Wallet,
} from 'lucide-react';
import { DepositModal } from '../components/finance/DepositModal';
import { Badge, Button, Card, ConfirmDialog, Modal } from '../components/ui';
import { useAuth } from '../hooks/useAuth';
import { useDeposits } from '../hooks/useDeposits';
import { useLedger } from '../hooks/useLedger';
import { MAX_MEMBERS, useMembers } from '../hooks/useMembers';
import { useTime } from '../hooks/useTime';
import { useToast } from '../hooks/useToast';
import type { Member } from '../types';
import { formatBDT, toPaisa } from '../utils/money';

export default function FundsMembersPage() {
  const { session, isFirebaseMode } = useAuth();
  const { today, parts } = useTime();
  const { showToast } = useToast();
  const { summary, settings, members, deposits, extraCharges } = useLedger();
  const {
    addMember,
    removeMember,
    toggleDueLock,
    bulkForceOffUnpaid,
    toggleLongLeave,
    isAtCapacity,
  } = useMembers();
  const { recordDeposit, addExtraCharge, toggleExtraChargePaid } = useDeposits();

  const [depositModalMemberId, setDepositModalMemberId] = useState<string | undefined>();
  const [depositOpen, setDepositOpen] = useState(false);
  const [addMemberOpen, setAddMemberOpen] = useState(false);
  const [extraOpen, setExtraOpen] = useState(false);
  const [reEnablePrompt, setReEnablePrompt] = useState<Member | null>(null);
  const [removingMember, setRemovingMember] = useState<Member | null>(null);

  // Add member form
  const [mName, setMName] = useState('');
  const [mFlat, setMFlat] = useState('');
  const [mDept, setMDept] = useState('CSE');
  const [mPhone, setMPhone] = useState('');
  const [mEmail, setMEmail] = useState('');
  const [mPassword, setMPassword] = useState(''); // Firebase mode only

  // Extra charge form
  const [ecMemberId, setEcMemberId] = useState(members[0]?.id ?? '');
  const [ecLabel, setEcLabel] = useState('Fridge bill');
  const [ecAmountBDT, setEcAmountBDT] = useState('750');
  const [ecPaid, setEcPaid] = useState(false);

  const isPastDeadline = parts.day > settings.deadlineDay;
  const unpaidRows = summary.memberRows.filter((r) => r.isUnpaidOrPartial);

  const handleAddMember = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await addMember(
      { name: mName, flatRoom: mFlat, dept: mDept, phone: mPhone, email: mEmail, password: isFirebaseMode ? mPassword : undefined },
      session?.id ?? 'admin'
    );
    if (!res.ok) {
      showToast(res.error || 'Cannot add member.', 'error');
      return;
    }
    showToast('Member added!');
    setMName('');
    setMFlat('');
    setMPhone('');
    setMEmail('');
    setMPassword('');
    setAddMemberOpen(false);
  };

  const handleAddExtra = async (e: React.FormEvent) => {
    e.preventDefault();
    const amt = Number(ecAmountBDT);
    if (!ecMemberId || !ecLabel.trim() || !Number.isFinite(amt) || amt <= 0) {
      showToast('Enter valid member, label, and positive amount.', 'error');
      return;
    }
    await addExtraCharge({
      memberId: ecMemberId,
      label: ecLabel,
      amount: toPaisa(amt),
      paid: ecPaid,
      date: today,
    });
    showToast('Extra charge added!');
    setExtraOpen(false);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-extrabold text-forest-ink">
            Funds & Members / ফান্ড ও সদস্য ({members.length}/{MAX_MEMBERS})
          </h1>
          <p className="text-xs text-muted-olive">
            Record deposits (80/20 split), manage extra charges, and enforce the{' '}
            {settings.deadlineDay}th-of-month deadline.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <Button
            variant="outline"
            onClick={() => {
              setEcMemberId(members[0]?.id ?? '');
              setExtraOpen(true);
            }}
          >
            <Plus className="h-4 w-4" />
            Extra Charge
          </Button>
          <Button
            variant="cta"
            onClick={() => {
              if (isAtCapacity) {
                showToast(
                  `Maximum capacity of ${MAX_MEMBERS} members reached. Cannot add a 16th member.`,
                  'error'
                );
                return;
              }
              setAddMemberOpen(true);
            }}
          >
            <UserPlus className="h-4 w-4" />
            Add Member
          </Button>
        </div>
      </div>

      {/* 4th-of-month deadline alert */}
      {isPastDeadline && unpaidRows.length > 0 && (
        <Card className="flex flex-wrap items-center justify-between gap-3 border-2 border-terracotta-rust bg-terracotta-rust/10">
          <div className="flex items-center gap-2.5">
            <AlertTriangle className="h-5 w-5 text-terracotta-rust" aria-hidden="true" />
            <div>
              <p className="text-sm font-bold text-terracotta-rust">
                {unpaidRows.length} member(s) unpaid/partial after the {settings.deadlineDay}th
                deadline!
              </p>
              <p className="text-xs text-forest-ink">
                Highlighted below. You can force meals OFF until dues are cleared.
              </p>
            </div>
          </div>
          <Button
            variant="negative"
            size="sm"
            onClick={async () => {
              const count = await bulkForceOffUnpaid(
                unpaidRows.map((r) => r.member.id),
                session?.id ?? 'admin'
              );
              showToast(
                count > 0
                  ? `Forced meal OFF for ${count} unpaid member(s).`
                  : 'All unpaid members are already locked.'
              );
            }}
          >
            <Ban className="h-3.5 w-3.5" />
            Force OFF all unpaid
          </Button>
        </Card>
      )}

      {/* Member Cards */}
      <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
        {summary.memberRows.map((row) => {
          const { member } = row;
          const highlightOverdue = isPastDeadline && row.isUnpaidOrPartial;
          return (
            <Card
              key={member.id}
              className={`space-y-3 ${
                highlightOverdue ? 'border-2 border-terracotta-rust' : ''
              }`}
            >
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="text-base font-bold text-forest-ink">{member.name}</h3>
                    <Badge tone="neutral">{member.flatRoom}</Badge>
                    <Badge tone="sage">{member.dept}</Badge>
                  </div>
                  <p className="text-xs text-muted-olive">
                    {member.phone} • {member.email}
                  </p>
                </div>

                <div className="flex flex-wrap gap-1">
                  {member.status === 'meal_off_due_lock' && (
                    <Badge tone="negative" icon={<Ban className="h-3 w-3" />}>
                      Due Lock
                    </Badge>
                  )}
                  {member.longLeave && (
                    <Badge tone="warning" icon={<Plane className="h-3 w-3" />}>
                      Long Leave
                    </Badge>
                  )}
                  {!row.isUnpaidOrPartial && (
                    <Badge tone="positive" icon={<CheckCircle2 className="h-3 w-3" />}>
                      Paid
                    </Badge>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2 rounded-xl bg-cream-ivory p-2.5 text-xs">
                <div>
                  <span className="text-muted-olive">Paid</span>
                  <p className="tabular-nums font-bold text-deep-sage">
                    {formatBDT(row.totalPaid)}
                  </p>
                </div>
                <div>
                  <span className="text-muted-olive">Remaining</span>
                  <p
                    className={`tabular-nums font-bold ${
                      row.remainingDeposit > 0 ? 'text-terracotta-rust' : 'text-forest-ink'
                    }`}
                  >
                    {formatBDT(row.remainingDeposit)}
                  </p>
                </div>
                <div>
                  <span className="text-muted-olive">Extra Unpaid</span>
                  <p
                    className={`tabular-nums font-bold ${
                      row.extraChargesUnpaid > 0 ? 'text-terracotta-rust' : 'text-forest-ink'
                    }`}
                  >
                    {formatBDT(row.extraChargesUnpaid)}
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap gap-1.5">
                  <Button
                    size="sm"
                    variant="positive"
                    onClick={() => {
                      setDepositModalMemberId(member.id);
                      setDepositOpen(true);
                    }}
                  >
                    <Wallet className="h-3.5 w-3.5" />
                    Record Deposit
                  </Button>
                  <Button
                    size="sm"
                    variant={member.status === 'meal_off_due_lock' ? 'outline' : 'negative'}
                    onClick={async () => {
                      await toggleDueLock(member, session?.id ?? 'admin');
                      showToast(
                        member.status === 'meal_off_due_lock'
                          ? `Re-enabled ${member.name}`
                          : `Forced meal OFF for ${member.name}`
                      );
                    }}
                  >
                    <Ban className="h-3.5 w-3.5" />
                    {member.status === 'meal_off_due_lock'
                      ? 'Re-enable Meals'
                      : 'Force Meal OFF'}
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={async () => {
                      await toggleLongLeave(member, session?.id ?? 'admin');
                      showToast(`Updated leave status for ${member.name}.`);
                    }}
                  >
                    <Plane className="h-3.5 w-3.5" />
                    {member.longLeave ? 'End Leave' : 'Long Leave'}
                  </Button>
                </div>

                <button
                  type="button"
                  onClick={() => setRemovingMember(member)}
                  aria-label={`Remove ${member.name}`}
                  className="flex min-h-[38px] min-w-[38px] items-center justify-center rounded-xl text-terracotta-rust hover:bg-pale-meadow"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </Card>
          );
        })}
      </div>

      {/* Extra Charges & Recent Deposits */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <Card className="space-y-3">
          <h2 className="text-sm font-bold text-forest-ink">
            Extra Charges (Fridge / Custom)
          </h2>
          <div className="divide-y divide-border-sand text-xs">
            {extraCharges.map((ec) => {
              const m = members.find((x) => x.id === ec.memberId);
              return (
                <div key={ec.id} className="flex items-center justify-between py-2">
                  <div>
                    <p className="font-bold text-forest-ink">
                      {m?.name ?? ec.memberId} — {ec.label}
                    </p>
                    <p className="text-muted-olive">{ec.date}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="tabular-nums font-bold">{formatBDT(ec.amount)}</span>
                    <Button
                      size="sm"
                      variant={ec.paid ? 'positive' : 'negative'}
                      onClick={() => toggleExtraChargePaid(ec)}
                    >
                      {ec.paid ? 'Paid' : 'Unpaid'}
                    </Button>
                  </div>
                </div>
              );
            })}
          </div>
        </Card>

        <Card className="space-y-3">
          <h2 className="text-sm font-bold text-forest-ink">Deposit Ledger</h2>
          <div className="max-h-72 divide-y divide-border-sand overflow-y-auto text-xs">
            {deposits.map((d) => {
              const m = members.find((x) => x.id === d.memberId);
              return (
                <div key={d.id} className="flex items-center justify-between py-2">
                  <div>
                    <p className="font-bold text-forest-ink">
                      {m?.name ?? d.memberId} ({d.method})
                    </p>
                    <p className="text-muted-olive">
                      {d.date} • By {d.receivedBy}
                      {d.note ? ` • ${d.note}` : ''}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="tabular-nums font-bold text-deep-sage">
                      {formatBDT(d.amount)}
                    </p>
                    <p className="tabular-nums text-[10px] text-muted-olive">
                      M: {formatBDT(d.mealPart, false)} + F: {formatBDT(d.fixedPart, false)}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </Card>
      </div>

      {/* Modals */}
      <DepositModal
        open={depositOpen}
        onClose={() => setDepositOpen(false)}
        members={members}
        settings={settings}
        defaultMemberId={depositModalMemberId}
        today={today}
        actorName={session?.displayName ?? 'Admin'}
        onSubmit={async (data) => {
          await recordDeposit(data, settings, session?.id ?? 'admin');
          showToast('Deposit recorded!');
          const targetRow = summary.memberRows.find((r) => r.member.id === data.memberId);
          if (
            targetRow &&
            targetRow.member.status === 'meal_off_due_lock' &&
            targetRow.totalPaid + data.amount >= settings.monthlyDeposit
          ) {
            setReEnablePrompt(targetRow.member);
          }
        }}
      />

      <ConfirmDialog
        open={Boolean(reEnablePrompt)}
        onClose={() => setReEnablePrompt(null)}
        title="Dues Cleared — Re-enable Member?"
        description={`${reEnablePrompt?.name}'s deposit now covers the monthly fee, but they are currently set to "Meal OFF (Due Lock)". Would you like to re-enable their meals?`}
        confirmLabel="Re-enable Meals"
        destructive={false}
        onConfirm={async () => {
          if (reEnablePrompt) {
            await toggleDueLock(
              reEnablePrompt,
              session?.id ?? 'admin',
              'Deposit cleared due'
            );
            showToast(`${reEnablePrompt.name} re-enabled!`);
          }
        }}
      />

      <ConfirmDialog
        open={Boolean(removingMember)}
        onClose={() => setRemovingMember(null)}
        title="Remove Member"
        description={`Remove ${removingMember?.name} from the mess roster?`}
        confirmLabel="Remove"
        onConfirm={async () => {
          if (removingMember) {
            await removeMember(removingMember.id, session?.id ?? 'admin');
            showToast(`${removingMember.name} removed.`);
          }
        }}
      />

      <Modal
        open={addMemberOpen}
        onClose={() => setAddMemberOpen(false)}
        title="Add New Member"
      >
        <form onSubmit={handleAddMember} className="space-y-3">
          <div>
            <label className="mb-1 block text-xs font-semibold">Full Name *</label>
            <input
              type="text"
              required
              value={mName}
              onChange={(e) => setMName(e.target.value)}
              className="min-h-[44px] w-full rounded-xl border border-border-sand bg-cream-ivory px-3 text-sm"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-xs font-semibold">Flat / Room</label>
              <input
                type="text"
                value={mFlat}
                onChange={(e) => setMFlat(e.target.value)}
                placeholder="263 - FLAT"
                className="min-h-[44px] w-full rounded-xl border border-border-sand bg-cream-ivory px-3 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold">Department</label>
              <input
                type="text"
                value={mDept}
                onChange={(e) => setMDept(e.target.value)}
                className="min-h-[44px] w-full rounded-xl border border-border-sand bg-cream-ivory px-3 text-sm"
              />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-xs font-semibold">Phone</label>
              <input
                type="text"
                value={mPhone}
                onChange={(e) => setMPhone(e.target.value)}
                className="min-h-[44px] w-full rounded-xl border border-border-sand bg-cream-ivory px-3 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold">Email</label>
              <input
                type="email"
                value={mEmail}
                onChange={(e) => setMEmail(e.target.value)}
                className="min-h-[44px] w-full rounded-xl border border-border-sand bg-cream-ivory px-3 text-sm"
              />
            </div>
          </div>
          {/* Password field: required in Firebase mode */}
          {isFirebaseMode && (
            <div>
              <label className="mb-1 block text-xs font-semibold">
                Password <span className="font-normal text-muted-olive">(min 6 chars — member uses this to log in)</span>
              </label>
              <input
                type="password"
                value={mPassword}
                onChange={(e) => setMPassword(e.target.value)}
                autoComplete="new-password"
                className="min-h-[44px] w-full rounded-xl border border-border-sand bg-cream-ivory px-3 text-sm"
              />
            </div>
          )}
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={() => setAddMemberOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" variant="positive">
              Add Member
            </Button>
          </div>
        </form>
      </Modal>

      <Modal
        open={extraOpen}
        onClose={() => setExtraOpen(false)}
        title="Add Extra Charge"
      >
        <form onSubmit={handleAddExtra} className="space-y-3">
          <div>
            <label className="mb-1 block text-xs font-semibold">Member</label>
            <select
              value={ecMemberId}
              onChange={(e) => setEcMemberId(e.target.value)}
              className="min-h-[44px] w-full rounded-xl border border-border-sand bg-cream-ivory px-3 text-sm"
            >
              {members.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.name}
                </option>
              ))}
            </select>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-xs font-semibold">Label</label>
              <input
                type="text"
                value={ecLabel}
                onChange={(e) => setEcLabel(e.target.value)}
                className="min-h-[44px] w-full rounded-xl border border-border-sand bg-cream-ivory px-3 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold">Amount (BDT)</label>
              <input
                type="number"
                min="1"
                value={ecAmountBDT}
                onChange={(e) => setEcAmountBDT(e.target.value)}
                className="tabular-nums min-h-[44px] w-full rounded-xl border border-border-sand bg-cream-ivory px-3 text-sm"
              />
            </div>
          </div>
          <label className="flex items-center gap-2 text-xs font-semibold">
            <input
              type="checkbox"
              checked={ecPaid}
              onChange={(e) => setEcPaid(e.target.checked)}
            />
            Already Paid
          </label>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={() => setExtraOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" variant="positive">
              Save Charge
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
