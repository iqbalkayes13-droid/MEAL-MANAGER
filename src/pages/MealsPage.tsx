import { useState } from 'react';
import { MealCalendarGrid } from '../components/meals/MealCalendarGrid';
import { MealControlCard } from '../components/meals/MealControlCard';
import { Badge, Card } from '../components/ui';
import { useAuth } from '../hooks/useAuth';
import { useMeals } from '../hooks/useMeals';
import { useMembers } from '../hooks/useMembers';
import { useTime } from '../hooks/useTime';
import { useToast } from '../hooks/useToast';
import { formatDisplayDate } from '../utils/time';

export default function MealsPage() {
  const { session } = useAuth();
  const { today, tomorrow, monthKey } = useTime();
  const { showToast } = useToast();
  const { members } = useMembers();
  const { meals, setMeal } = useMeals();

  const isAdmin = session?.role === 'admin';
  const [selectedDate, setSelectedDate] = useState(tomorrow);

  if (isAdmin) {
    const dayMeals = meals.filter((m) => m.date === selectedDate);
    const byMember = new Map(dayMeals.map((m) => [m.memberId, m]));

    return (
      <div className="space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-xl font-extrabold text-forest-ink">
              Meal Management / মিল পরিচালনা
            </h1>
            <p className="text-xs text-muted-olive">
              Admin can override any member’s meal on any date (logged in Audit Trail).
            </p>
          </div>
          <div className="flex items-center gap-2">
            <label htmlFor="meal-date-pick" className="text-xs font-semibold text-forest-ink">
              Date:
            </label>
            <input
              id="meal-date-pick"
              type="date"
              value={selectedDate}
              onChange={(e) => setSelectedDate(e.target.value)}
              className="min-h-[44px] rounded-xl border border-border-sand bg-sand-beige px-3 text-sm font-semibold text-forest-ink"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
          {members.map((member) => (
            <MealControlCard
              key={member.id}
              dateStr={selectedDate}
              member={member}
              entry={byMember.get(member.id)}
              isAdmin
              onChange={async (morning, lunch) => {
                const res = await setMeal({
                  dateStr: selectedDate,
                  member,
                  morning,
                  lunch,
                  actorId: session.id,
                  actorRole: 'admin',
                  reason: 'Admin quick control update',
                });
                if (res.ok) showToast(`Updated ${member.name}'s meal.`);
              }}
            />
          ))}
        </div>

        <MealCalendarGrid
          monthKey={monthKey}
          members={members}
          meals={meals}
          isAdmin
          onOverride={async (dateStr, member, morning, lunch, reason) => {
            await setMeal({
              dateStr,
              member,
              morning,
              lunch,
              actorId: session.id,
              actorRole: 'admin',
              reason,
            });
            showToast(`Overrode ${member.name} on ${dateStr}.`);
          }}
        />
      </div>
    );
  }

  // Member View
  const myMember = members.find((m) => m.id === session?.id);
  const myTomorrow = meals.find((m) => m.date === tomorrow && m.memberId === session?.id);
  const myHistory = meals
    .filter((m) => m.memberId === session?.id && m.date <= today)
    .sort((a, b) => b.date.localeCompare(a.date));

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-xl font-extrabold text-forest-ink">My Meals / আমার মিল</h1>
        <p className="text-xs text-muted-olive">
          Toggle tomorrow’s Morning & Lunch before 6:00 AM Dhaka time.
        </p>
      </div>

      {myMember && (
        <MealControlCard
          dateStr={tomorrow}
          member={myMember}
          entry={myTomorrow}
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
            if (!res.ok) showToast(res.error || 'Cannot edit meal.', 'error');
            else showToast('Meal saved!');
          }}
        />
      )}

      <Card className="space-y-3">
        <h2 className="text-sm font-bold text-forest-ink">
          Monthly Meal History ({monthKey})
        </h2>
        <div className="divide-y divide-border-sand">
          {myHistory.map((m) => (
            <div key={m.id} className="flex items-center justify-between py-2.5 text-sm">
              <div>
                <p className="font-semibold text-forest-ink">{formatDisplayDate(m.date)}</p>
                <p className="text-xs text-muted-olive">Source: {m.source}</p>
              </div>
              <div className="flex items-center gap-2">
                <Badge tone={m.morning > 0 ? 'positive' : 'negative'}>
                  M: {m.morning}
                </Badge>
                <Badge tone={m.lunch > 0 ? 'positive' : 'negative'}>
                  L: {m.lunch}
                </Badge>
              </div>
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
}
