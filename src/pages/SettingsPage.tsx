import React, { useState } from 'react';
import { Lock, RotateCcw, Save } from 'lucide-react';
import { getDataAdapter } from '../data/adapterFactory';
import { seedDatabaseIfEmpty } from '../data/seedData';
import { Button, Card, ConfirmDialog } from '../components/ui';
import { useAuth } from '../hooks/useAuth';
import { useLedger } from '../hooks/useLedger';
import { useNotice } from '../hooks/useNotice';
import { useToast } from '../hooks/useToast';
import { fromPaisa, toPaisa } from '../utils/money';

export default function SettingsPage() {
  const { session, isDemoMode, isFirebaseMode, updateAdminCredentials } = useAuth();
  const { showToast } = useToast();
  const { summary, settings } = useLedger();
  const { updateSettings, closeMonth } = useNotice();

  const [monthlyBDT, setMonthlyBDT] = useState(String(fromPaisa(settings.monthlyDeposit)));
  const [mealBDT, setMealBDT] = useState(String(fromPaisa(settings.mealFundPortion)));
  const [fixedBDT, setFixedBDT] = useState(String(fromPaisa(settings.fixedFundPortion)));
  const [deadlineDay, setDeadlineDay] = useState(String(settings.deadlineDay));
  const [noticeText, setNoticeText] = useState(settings.noticeText);
  const [managerName, setManagerName] = useState(settings.contacts.managerName);
  const [managerPhone, setManagerPhone] = useState(settings.contacts.managerPhone);
  const [nafisName, setNafisName] = useState(settings.contacts.nafisName);
  const [nafisPhone, setNafisPhone] = useState(settings.contacts.nafisPhone);
  const [bkashNumber, setBkashNumber] = useState(settings.contacts.bkashNumber);

  // Admin credentials
  const [newAdminId, setNewAdminId] = useState(session?.id ?? 'admin');
  const [newAdminName, setNewAdminName] = useState(session?.displayName ?? 'Manager 1');
  const [newAdminPass, setNewAdminPass] = useState('');

  const [closeConfirm, setCloseConfirm] = useState(false);
  const [resetConfirm, setResetConfirm] = useState(false);

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    await updateSettings({
      monthlyDeposit: toPaisa(Number(monthlyBDT) || 3000),
      mealFundPortion: toPaisa(Number(mealBDT) || 2400),
      fixedFundPortion: toPaisa(Number(fixedBDT) || 600),
      deadlineDay: Math.min(28, Math.max(1, Number(deadlineDay) || 4)),
      noticeText,
      contacts: {
        managerName,
        managerPhone,
        nafisName,
        nafisPhone,
        bkashNumber,
      },
    });
    showToast('Settings & Notice Board updated live!');
  };

  const handleSaveCredentials = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!session) return;
    const res = await updateAdminCredentials(
      session.id,
      newAdminId,
      newAdminName,
      newAdminPass
    );
    if (!res.ok) {
      showToast(res.error || 'Could not update credentials.', 'error');
      return;
    }
    setNewAdminPass('');
    showToast('Admin credentials updated!');
  };

  return (
    <div className="space-y-5">
      <h1 className="text-xl font-extrabold text-forest-ink">
        Settings & Month Close / সেটিংস
      </h1>

      <Card>
        <form onSubmit={handleSaveSettings} className="space-y-4">
          <h2 className="text-base font-bold text-forest-ink">
            Monthly Fee & Notice Board Settings
          </h2>

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <div>
              <label className="mb-1 block text-xs font-semibold">Monthly Deposit (BDT)</label>
              <input
                type="number"
                value={monthlyBDT}
                onChange={(e) => setMonthlyBDT(e.target.value)}
                className="tabular-nums min-h-[44px] w-full rounded-xl border border-border-sand bg-cream-ivory px-3 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold">Meal Fund (BDT)</label>
              <input
                type="number"
                value={mealBDT}
                onChange={(e) => setMealBDT(e.target.value)}
                className="tabular-nums min-h-[44px] w-full rounded-xl border border-border-sand bg-cream-ivory px-3 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold">Fixed Fund (BDT)</label>
              <input
                type="number"
                value={fixedBDT}
                onChange={(e) => setFixedBDT(e.target.value)}
                className="tabular-nums min-h-[44px] w-full rounded-xl border border-border-sand bg-cream-ivory px-3 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold">Deadline Day</label>
              <input
                type="number"
                min="1"
                max="28"
                value={deadlineDay}
                onChange={(e) => setDeadlineDay(e.target.value)}
                className="tabular-nums min-h-[44px] w-full rounded-xl border border-border-sand bg-cream-ivory px-3 text-sm"
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold">Notice Board Text</label>
            <textarea
              rows={3}
              value={noticeText}
              onChange={(e) => setNoticeText(e.target.value)}
              className="w-full rounded-xl border border-border-sand bg-cream-ivory p-3 text-sm"
            />
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div>
              <label className="mb-1 block text-xs font-semibold">Manager Name / Phone</label>
              <input
                type="text"
                value={managerName}
                onChange={(e) => setManagerName(e.target.value)}
                className="mb-1.5 min-h-[40px] w-full rounded-xl border border-border-sand bg-cream-ivory px-3 text-sm"
              />
              <input
                type="text"
                value={managerPhone}
                onChange={(e) => setManagerPhone(e.target.value)}
                className="min-h-[40px] w-full rounded-xl border border-border-sand bg-cream-ivory px-3 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold">Nafis Name / Phone</label>
              <input
                type="text"
                value={nafisName}
                onChange={(e) => setNafisName(e.target.value)}
                className="mb-1.5 min-h-[40px] w-full rounded-xl border border-border-sand bg-cream-ivory px-3 text-sm"
              />
              <input
                type="text"
                value={nafisPhone}
                onChange={(e) => setNafisPhone(e.target.value)}
                className="min-h-[40px] w-full rounded-xl border border-border-sand bg-cream-ivory px-3 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold">bKash Number</label>
              <input
                type="text"
                value={bkashNumber}
                onChange={(e) => setBkashNumber(e.target.value)}
                className="min-h-[40px] w-full rounded-xl border border-border-sand bg-cream-ivory px-3 text-sm"
              />
            </div>
          </div>

          <Button type="submit" variant="positive">
            <Save className="h-4 w-4" />
            Save Settings & Notice
          </Button>
        </form>
      </Card>

      <Card>
        <form onSubmit={handleSaveCredentials} className="space-y-3">
          <h2 className="text-base font-bold text-forest-ink">Admin Account Credentials</h2>
          {isDemoMode && !isFirebaseMode && (
            <p className="rounded-xl bg-pale-meadow px-3 py-2 text-xs text-forest-ink">
              LocalAdapter Mode: Passwords are SHA-256 hashed in browser storage. Real
              production security requires Firebase Auth (FirebaseAdapter).
            </p>
          )}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div>
              <label className="mb-1 block text-xs font-semibold">Admin ID</label>
              <input
                type="text"
                value={newAdminId}
                onChange={(e) => setNewAdminId(e.target.value)}
                className="min-h-[44px] w-full rounded-xl border border-border-sand bg-cream-ivory px-3 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold">Display Name</label>
              <input
                type="text"
                value={newAdminName}
                onChange={(e) => setNewAdminName(e.target.value)}
                className="min-h-[44px] w-full rounded-xl border border-border-sand bg-cream-ivory px-3 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold">
                New Password (leave blank to keep)
              </label>
              <input
                type="password"
                value={newAdminPass}
                onChange={(e) => setNewAdminPass(e.target.value)}
                className="min-h-[44px] w-full rounded-xl border border-border-sand bg-cream-ivory px-3 text-sm"
              />
            </div>
          </div>
          <Button type="submit" variant="primary">
            Update Credentials
          </Button>
        </form>
      </Card>

      <Card className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-bold text-forest-ink">Close Month & Archive</h2>
          <p className="text-xs text-muted-olive">
            Freezes {summary.monthKey} into a read-only archive and carries Advance Bazaar
            forward as next month’s opening stock credit.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="cta" onClick={() => setCloseConfirm(true)}>
            <Lock className="h-4 w-4" />
            Close Month ({summary.monthKey})
          </Button>
          {isDemoMode && !isFirebaseMode && (
            <Button variant="negative" onClick={() => setResetConfirm(true)}>
              <RotateCcw className="h-4 w-4" />
              Reset Demo Data
            </Button>
          )}
        </div>
      </Card>

      <ConfirmDialog
        open={closeConfirm}
        onClose={() => setCloseConfirm(false)}
        title={`Close Month ${summary.monthKey}?`}
        description="This will create an immutable archive snapshot and transfer any Advance Bazaar expenses to next month's opening credit."
        confirmLabel="Close & Archive"
        destructive={false}
        onConfirm={async () => {
          const { nextMonth } = await closeMonth(summary, session?.id ?? 'admin');
          showToast(`Month closed! Carry-forward ready for ${nextMonth}.`);
        }}
      />

      <ConfirmDialog
        open={resetConfirm}
        onClose={() => setResetConfirm(false)}
        title="Reset Demo Data?"
        description="All local changes will be wiped and replaced with the default 14-member realistic seed dataset."
        confirmLabel="Reset Everything"
        onConfirm={async () => {
          await seedDatabaseIfEmpty(getDataAdapter(), true);
          showToast('Demo data reset!');
        }}
      />
    </div>
  );
}
