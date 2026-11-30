import { useState } from 'react';
import type { MealEntry, Member } from '../../types';
import { getDaysInMonth } from '../../utils/time';
import { Badge, Button, Card, Modal, Stepper } from '../ui';

export function MealCalendarGrid({
  monthKey,
  members,
  meals,
  isAdmin,
  onOverride,
}: {
  monthKey: string;
  members: Member[];
  meals: MealEntry[];
  isAdmin: boolean;
  onOverride: (
    dateStr: string,
    member: Member,
    morning: number,
    lunch: number,
    reason: string
  ) => Promise<void>;
}) {
  const days = getDaysInMonth(monthKey);
  const mealMap = new Map(meals.map((m) => [`${m.date}_${m.memberId}`, m]));

  const [editing, setEditing] = useState<{
    dateStr: string;
    member: Member;
    morning: number;
    lunch: number;
    reason: string;
  } | null>(null);

  const openCell = (dateStr: string, member: Member) => {
    if (!isAdmin) return;
    const existing = mealMap.get(`${dateStr}_${member.id}`);
    setEditing({
      dateStr,
      member,
      morning: existing?.morning ?? 1,
      lunch: existing?.lunch ?? 1,
      reason: '',
    });
  };

  return (
    <Card className="overflow-hidden p-0">
      <div className="border-b border-border-sand bg-pale-meadow px-4 py-3">
        <h3 className="text-sm font-bold text-forest-ink">
          Monthly Meal Matrix ({monthKey})
        </h3>
        <p className="text-xs text-muted-olive">
          Format: Morning / Lunch per day. {isAdmin ? 'Click any cell to override.' : ''}
        </p>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full border-collapse text-left text-xs">
          <thead>
            <tr className="border-b border-border-sand bg-pale-meadow/60 text-forest-ink">
              <th className="sticky left-0 z-10 bg-pale-meadow px-3 py-2 font-bold">
                Member
              </th>
              {days.map((d) => (
                <th key={d} className="tabular-nums min-w-[44px] px-1.5 py-2 text-center font-semibold">
                  {d.slice(8)}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {members.map((member) => (
              <tr key={member.id} className="border-b border-border-sand/60 hover:bg-cream-ivory/60">
                <td className="sticky left-0 z-10 whitespace-nowrap bg-sand-beige px-3 py-2 font-semibold text-forest-ink">
                  {member.name.split(' ')[0]}
                </td>
                {days.map((d) => {
                  const entry = mealMap.get(`${d}_${member.id}`);
                  const valText = entry ? `${entry.morning}/${entry.lunch}` : '·';
                  const isOff = entry && entry.morning === 0 && entry.lunch === 0;
                  return (
                    <td key={d} className="p-0.5 text-center">
                      <button
                        type="button"
                        disabled={!isAdmin}
                        onClick={() => openCell(d, member)}
                        className={`tabular-nums min-h-[32px] w-full rounded px-1 text-[11px] font-semibold ${
                          isOff
                            ? 'bg-terracotta-rust/20 text-terracotta-rust'
                            : entry?.source === 'admin'
                              ? 'bg-caramel-tan/40 text-charcoal-ink'
                              : entry
                                ? 'bg-deep-sage/15 text-deep-sage'
                                : 'text-muted-olive'
                        } ${isAdmin ? 'hover:ring-1 hover:ring-forest-ink' : ''}`}
                      >
                        {valText}
                      </button>
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <Modal
        open={Boolean(editing)}
        onClose={() => setEditing(null)}
        title={
          editing ? `Admin Override: ${editing.member.name} (${editing.dateStr})` : ''
        }
      >
        {editing && (
          <div className="space-y-4">
            <div className="flex items-center justify-between rounded-xl bg-cream-ivory p-3">
              <span className="text-sm font-bold text-forest-ink">Morning</span>
              <Stepper
                value={editing.morning}
                onChange={(v) => setEditing({ ...editing, morning: v })}
                label="Morning"
              />
            </div>
            <div className="flex items-center justify-between rounded-xl bg-cream-ivory p-3">
              <span className="text-sm font-bold text-forest-ink">Lunch</span>
              <Stepper
                value={editing.lunch}
                onChange={(v) => setEditing({ ...editing, lunch: v })}
                label="Lunch"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-forest-ink">
                Reason (optional, recorded in Audit Log)
              </label>
              <input
                type="text"
                value={editing.reason}
                onChange={(e) => setEditing({ ...editing, reason: e.target.value })}
                placeholder="e.g., Guest meal added"
                className="w-full rounded-xl border border-border-sand bg-cream-ivory px-3 py-2 text-sm text-forest-ink"
              />
            </div>
            <div className="flex items-center justify-between">
              <Badge tone="warning">Logged in Audit Trail</Badge>
              <div className="flex gap-2">
                <Button variant="outline" onClick={() => setEditing(null)}>
                  Cancel
                </Button>
                <Button
                  variant="positive"
                  onClick={async () => {
                    await onOverride(
                      editing.dateStr,
                      editing.member,
                      editing.morning,
                      editing.lunch,
                      editing.reason
                    );
                    setEditing(null);
                  }}
                >
                  Save Override
                </Button>
              </div>
            </div>
          </div>
        )}
      </Modal>
    </Card>
  );
}
