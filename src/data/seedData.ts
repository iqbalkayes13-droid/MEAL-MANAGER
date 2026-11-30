import type {
  AdminAccount,
  AuditLogEntry,
  Deposit,
  Expense,
  ExtraCharge,
  MealEntry,
  Member,
  MonthSettings,
} from '../types';
import { hashPassword } from '../utils/crypto';
import { splitDepositPaisa, toPaisa } from '../utils/money';
import { addDaysDhaka, getDaysInMonth, getMonthKey, todayDhaka } from '../utils/time';
import type { BatchOperation, DataAdapter } from './DataAdapter';

const SEED_FLAG_KEY = 'mess_v1_seeded';

export const DEMO_ADMIN_CREDS = [
  { id: 'admin', displayName: 'Manager 1', password: 'admin123' },
  { id: 'nafis', displayName: 'Nafis (Admin)', password: 'nafis123' },
];

export const DEMO_MEMBER_PASSWORD = 'member123';

export async function seedDatabaseIfEmpty(
  adapter: DataAdapter,
  forceReset = false
): Promise<void> {
  if (!forceReset && adapter.mode === 'local') {
    if (localStorage.getItem(SEED_FLAG_KEY) === 'true') {
      return;
    }
  }

  if (!forceReset && adapter.mode === 'firebase') {
    const existing = await adapter.getAll<Member>('members');
    if (existing.length > 0) return;
  }

  const today = todayDhaka();
  const tomorrow = addDaysDhaka(today, 1);
  const monthKey = getMonthKey(today);
  const daysInMonth = getDaysInMonth(monthKey);
  const pastAndTodayDays = daysInMonth.filter((d) => d <= today);

  const adminPass1 = await hashPassword('admin123');
  const adminPass2 = await hashPassword('nafis123');
  const memberPass = await hashPassword(DEMO_MEMBER_PASSWORD);

  const admins: AdminAccount[] = [
    { id: 'admin', displayName: 'Manager 1', passwordHash: adminPass1 },
    { id: 'nafis', displayName: 'Nafis', passwordHash: adminPass2 },
  ];

  const members: Member[] = [
    {
      id: 'elham',
      name: 'Elham Hossain',
      flatRoom: '261 - FLAT',
      dept: 'CSE',
      phone: '01711-100001',
      email: 'elham@mess.demo',
      passwordHash: memberPass,
      role: 'member',
      status: 'active',
      longLeave: false,
      joinedAt: `${monthKey}-01`,
    },
    {
      id: 'mahin',
      name: 'Mahin',
      flatRoom: '263 - FLAT - THM',
      dept: 'THM',
      phone: '01711-100002',
      email: 'mahin@mess.demo',
      passwordHash: memberPass,
      role: 'member',
      status: 'active',
      longLeave: false,
      joinedAt: `${monthKey}-01`,
    },
    {
      id: 'rockybul',
      name: 'Rockybul Islam',
      flatRoom: '261 - FLAT',
      dept: 'EEE',
      phone: '01711-100003',
      email: 'rockybul@mess.demo',
      passwordHash: memberPass,
      role: 'member',
      status: 'active',
      longLeave: false,
      joinedAt: `${monthKey}-01`,
    },
    {
      id: 'shakib',
      name: 'Shakib Hasan',
      flatRoom: '262 - FLAT',
      dept: 'BBA',
      phone: '01711-100004',
      email: 'shakib@mess.demo',
      passwordHash: memberPass,
      role: 'member',
      status: 'active',
      longLeave: false,
      joinedAt: `${monthKey}-01`,
    },
    {
      id: 'showdho',
      name: 'Showdho',
      flatRoom: '263 - FLAT',
      dept: 'CSE',
      phone: '01711-100005',
      email: 'showdho@mess.demo',
      passwordHash: memberPass,
      role: 'member',
      status: 'active',
      longLeave: false,
      joinedAt: `${monthKey}-01`,
    },
    {
      id: 'rahul',
      name: 'Rahul',
      flatRoom: '263 - FLAT',
      dept: 'THM',
      phone: '01711-100006',
      email: 'rahul@mess.demo',
      passwordHash: memberPass,
      role: 'member',
      status: 'active',
      longLeave: false,
      joinedAt: `${monthKey}-01`,
    },
    {
      id: 'rafi',
      name: 'Rafi',
      flatRoom: '262 - FLAT',
      dept: 'BBA',
      phone: '01711-100007',
      email: 'rafi@mess.demo',
      passwordHash: memberPass,
      role: 'member',
      status: 'active',
      longLeave: true, // On Long Leave demo
      joinedAt: `${monthKey}-01`,
    },
    {
      id: 'jobayer',
      name: 'Jobayer',
      flatRoom: '264 - FLAT',
      dept: 'CSE',
      phone: '01711-100008',
      email: 'jobayer@mess.demo',
      passwordHash: memberPass,
      role: 'member',
      status: 'active',
      longLeave: false,
      joinedAt: `${monthKey}-01`,
    },
    {
      id: 'mahbub',
      name: 'Mahbub',
      flatRoom: '264 - FLAT',
      dept: 'EEE',
      phone: '01711-100009',
      email: 'mahbub@mess.demo',
      passwordHash: memberPass,
      role: 'member',
      status: 'meal_off_due_lock', // Due Lock demo
      longLeave: false,
      joinedAt: `${monthKey}-01`,
    },
    {
      id: 'nobin',
      name: 'Nobin',
      flatRoom: '261 - FLAT',
      dept: 'BBA',
      phone: '01711-100010',
      email: 'nobin@mess.demo',
      passwordHash: memberPass,
      role: 'member',
      status: 'active',
      longLeave: false,
      joinedAt: `${monthKey}-01`,
    },
    {
      id: 'leon',
      name: 'Leon',
      flatRoom: '262 - FLAT',
      dept: 'CSE',
      phone: '01711-100011',
      email: 'leon@mess.demo',
      passwordHash: memberPass,
      role: 'member',
      status: 'active',
      longLeave: false,
      joinedAt: `${monthKey}-01`,
    },
    {
      id: 'kayes',
      name: 'Kayes',
      flatRoom: '264 - FLAT',
      dept: 'THM',
      phone: '01711-100012',
      email: 'kayes@mess.demo',
      passwordHash: memberPass,
      role: 'member',
      status: 'active',
      longLeave: false,
      joinedAt: `${monthKey}-01`,
    },
    {
      id: 'nafis',
      name: 'Nafis',
      flatRoom: '262 - FLAT',
      dept: 'EEE',
      phone: '01711-100013',
      email: 'nafis@mess.demo',
      passwordHash: memberPass,
      role: 'member',
      status: 'active',
      longLeave: false,
      joinedAt: `${monthKey}-01`,
    },
    {
      id: 'sifat',
      name: 'Sifat',
      flatRoom: '264 - FLAT',
      dept: 'CSE',
      phone: '01711-100014',
      email: 'sifat@mess.demo',
      passwordHash: memberPass,
      role: 'member',
      status: 'active',
      longLeave: false,
      joinedAt: `${monthKey}-01`,
    },
  ];

  const monthlyDeposit = toPaisa(3000);
  const mealFundPortion = toPaisa(2400);
  const fixedFundPortion = toPaisa(600);

  const settings: MonthSettings = {
    id: monthKey,
    monthKey,
    monthlyDeposit,
    mealFundPortion,
    fixedFundPortion,
    deadlineDay: 4,
    noticeText:
      'Assalamu Alaikum! Please clear your monthly deposit by the 4th of the month. Tomorrow’s meal preferences lock daily at 6:00 AM sharp (Dhaka time).',
    contacts: {
      managerName: 'Manager 1',
      managerPhone: '01700-000001',
      nafisName: 'Nafis',
      nafisPhone: '01700-000002',
      bkashNumber: '01700-000001',
    },
    openingAdvanceCredit: 0,
  };

  // Deposits: 10 paid full 3,000; 2 partial (1,500 & 2,000); 2 unpaid (mahbub, sifat)
  const depositSpecs: Array<{
    memberId: string;
    bdt: number;
    method: Deposit['method'];
    day: string;
    note: string;
  }> = [
    { memberId: 'elham', bdt: 3000, method: 'bKash', day: '02', note: 'Full monthly deposit' },
    { memberId: 'mahin', bdt: 3000, method: 'cash', day: '02', note: 'Paid in cash' },
    { memberId: 'rockybul', bdt: 3000, method: 'Nagad', day: '03', note: 'Full deposit' },
    { memberId: 'shakib', bdt: 3000, method: 'bKash', day: '03', note: 'Full deposit' },
    { memberId: 'showdho', bdt: 3000, method: 'cash', day: '03', note: 'Full deposit' },
    { memberId: 'rahul', bdt: 3000, method: 'bKash', day: '04', note: 'Full deposit' },
    { memberId: 'rafi', bdt: 1500, method: 'bKash', day: '04', note: 'Partial (on leave)' },
    { memberId: 'jobayer', bdt: 3000, method: 'cash', day: '04', note: 'Full deposit' },
    { memberId: 'nobin', bdt: 2000, method: 'Nagad', day: '04', note: 'Partial payment' },
    { memberId: 'leon', bdt: 3000, method: 'bKash', day: '03', note: 'Full deposit' },
    { memberId: 'kayes', bdt: 3000, method: 'cash', day: '02', note: 'Full deposit' },
    { memberId: 'nafis', bdt: 3000, method: 'bKash', day: '01', note: 'Full deposit' },
  ];

  const deposits: Deposit[] = depositSpecs.map((spec, idx) => {
    const amount = toPaisa(spec.bdt);
    const { mealPart, fixedPart } = splitDepositPaisa(amount, mealFundPortion, monthlyDeposit);
    return {
      id: `dep_${monthKey}_${idx + 1}`,
      monthKey,
      memberId: spec.memberId,
      date: `${monthKey}-${spec.day}`,
      amount,
      mealPart,
      fixedPart,
      method: spec.method,
      receivedBy: 'Manager 1',
      note: spec.note,
    };
  });

  // Extra Charges: Fridge bill 750 BDT for 4 members
  const extraCharges: ExtraCharge[] = [
    {
      id: `ext_${monthKey}_1`,
      monthKey,
      memberId: 'elham',
      label: 'Fridge bill',
      amount: toPaisa(750),
      paid: true,
      date: `${monthKey}-05`,
    },
    {
      id: `ext_${monthKey}_2`,
      monthKey,
      memberId: 'mahin',
      label: 'Fridge bill',
      amount: toPaisa(750),
      paid: true,
      date: `${monthKey}-05`,
    },
    {
      id: `ext_${monthKey}_3`,
      monthKey,
      memberId: 'nobin',
      label: 'Fridge bill',
      amount: toPaisa(750),
      paid: false,
      date: `${monthKey}-05`,
    },
    {
      id: `ext_${monthKey}_4`,
      monthKey,
      memberId: 'sifat',
      label: 'Fridge bill',
      amount: toPaisa(750),
      paid: false,
      date: `${monthKey}-05`,
    },
  ];

  // Meals: 1st of month through today (finalized) + half of members for tomorrow (non-finalized)
  const meals: MealEntry[] = [];
  let totalConsumedMeals = 0;

  pastAndTodayDays.forEach((dateStr, dayIdx) => {
    members.forEach((member, mIdx) => {
      const restricted = member.status === 'meal_off_due_lock' || member.longLeave;
      let morning = 1;
      let lunch = 1;
      let source: MealEntry['source'] = 'member';

      if (restricted) {
        morning = 0;
        lunch = 0;
        source = 'auto';
      } else {
        const hash = (dayIdx * 7 + mIdx * 3) % 17;
        if (hash === 0) {
          morning = 0;
          lunch = 1;
        } else if (hash === 5) {
          morning = 1;
          lunch = 0;
        } else if (hash === 11) {
          morning = 1;
          lunch = 2; // guest lunch
        } else if (hash === 14) {
          morning = 1.5;
          lunch = 1;
        } else if (hash === 3) {
          source = 'auto';
        }
      }

      totalConsumedMeals += morning + lunch;
      meals.push({
        id: `${dateStr}_${member.id}`,
        date: dateStr,
        monthKey,
        memberId: member.id,
        morning,
        lunch,
        source,
        updatedBy: source === 'auto' ? 'system' : member.id,
        updatedAt: `${dateStr}T06:00:00+06:00`,
        finalized: true,
      });
    });
  });

  // Tomorrow's preferences for ~half the active members (leaving others empty for Auto-ON demo)
  const tomorrowMonthKey = getMonthKey(tomorrow);
  members.slice(0, 7).forEach((member, idx) => {
    if (member.status === 'meal_off_due_lock' || member.longLeave) return;
    meals.push({
      id: `${tomorrow}_${member.id}`,
      date: tomorrow,
      monthKey: tomorrowMonthKey,
      memberId: member.id,
      morning: idx % 3 === 0 ? 0 : 1,
      lunch: 1,
      source: 'member',
      updatedBy: member.id,
      updatedAt: `${today}T20:00:00+06:00`,
      finalized: false,
    });
  });

  // Expenses: ~16 Daily Meal Bazaar entries scaled to ~49.5 BDT/meal, plus fixed, advance, external
  const targetBazaarBDT = Math.max(1200, Math.round(totalConsumedMeals * 49.5));
  const bazaarItems = [
    { title: 'Miniket Rice (25kg) & Lentils', weight: 0.14 },
    { title: 'Soybean Oil (5L) & Spices', weight: 0.08 },
    { title: 'Rui Fish & Pangas (Daily Bazaar)', weight: 0.09 },
    { title: 'Broiler Chicken (8kg) & Potatoes', weight: 0.08 },
    { title: 'Eggs (6 trays) & Onions', weight: 0.06 },
    { title: 'Beef (4kg) — Friday Special', weight: 0.1 },
    { title: 'Seasonal Vegetables & Greens', weight: 0.04 },
    { title: 'Tilapia Fish & Tomatoes', weight: 0.06 },
    { title: 'Chicken & Lentil Dal', weight: 0.07 },
    { title: 'Garlic, Ginger, Chili & Salt', weight: 0.03 },
    { title: 'Koi / Pabda Fish & Eggplant', weight: 0.06 },
    { title: 'Eggs, Bread & Tea Leaves', weight: 0.04 },
    { title: 'Miniket Rice (15kg) Restock', weight: 0.06 },
    { title: 'Chicken Curry & Cauliflowers', weight: 0.05 },
    { title: 'Pangas Fish & Cucumber', weight: 0.02 },
    { title: 'Fresh Vegetables & Coriander', weight: 0.02 },
  ];

  const expenses: Expense[] = bazaarItems.map((item, idx) => {
    const dayIndex = Math.min(
      pastAndTodayDays.length - 1,
      Math.floor((idx / bazaarItems.length) * pastAndTodayDays.length)
    );
    const date = pastAndTodayDays[Math.max(0, dayIndex)] ?? today;
    const bdt = Math.max(150, Math.round(targetBazaarBDT * item.weight));
    const amount = toPaisa(bdt);
    return {
      id: `exp_bazaar_${idx + 1}`,
      monthKey,
      date,
      category: 'meal_bazaar',
      title: item.title,
      amount,
      paidAmount: amount,
      paidBy: idx % 2 === 0 ? 'Manager 1' : 'Nafis',
      note: 'Daily mess market purchase',
    };
  });

  // Fixed / Utility Bills
  expenses.push(
    {
      id: 'exp_fixed_cook',
      monthKey,
      date: `${monthKey}-05`,
      category: 'fixed_bill',
      title: 'Cook (Khala) Monthly Salary',
      amount: toPaisa(6000),
      paidAmount: toPaisa(4000), // 2,000 BDT remaining payable
      paidBy: 'Manager 1',
      note: '4,000 BDT paid advance; 2,000 BDT payable at month end',
    },
    {
      id: 'exp_fixed_elec',
      monthKey,
      date: `${monthKey}-08`,
      category: 'fixed_bill',
      title: 'Electricity & Gas Utility Bill',
      amount: toPaisa(1850),
      paidAmount: toPaisa(1850),
      paidBy: 'Nafis',
      note: 'DESCO + Titas Gas',
    }
  );

  // Advance Bazaar (excluded from this month's meal rate, carried forward on close)
  expenses.push({
    id: 'exp_adv_1',
    monthKey,
    date: today,
    category: 'advance_bazaar',
    title: 'Next-Month Advance Rice (50kg) & Mustard Oil',
    amount: toPaisa(4200),
    paidAmount: toPaisa(4200),
    paidBy: 'Manager 1',
    note: 'Purchased in bulk for next month stock',
  });

  // External Receivable
  expenses.push({
    id: 'exp_ext_1',
    monthKey,
    date: `${monthKey}-10`,
    category: 'external',
    title: 'House Rent Advance Adjustment (Receivable)',
    amount: toPaisa(2500),
    paidAmount: toPaisa(2500),
    paidBy: 'Manager 1',
    note: 'Recoverable from landlord next month',
    received: false,
  });

  const auditLog: AuditLogEntry[] = [
    {
      id: 'aud_1',
      monthKey,
      at: `${monthKey}-05T10:15:00+06:00`,
      actor: 'admin',
      action: 'FORCE_MEAL_OFF',
      entity: 'member:mahbub',
      before: 'active',
      after: 'meal_off_due_lock',
      reason: 'Deposit unpaid after 4th deadline',
    },
  ];

  const ops: BatchOperation[] = [
    ...admins.map((a) => ({
      type: 'set' as const,
      collection: 'admins' as const,
      id: a.id,
      data: a as unknown as Record<string, unknown>,
    })),
    ...members.map((m) => ({
      type: 'set' as const,
      collection: 'members' as const,
      id: m.id,
      data: m as unknown as Record<string, unknown>,
    })),
    {
      type: 'set',
      collection: 'settings',
      id: settings.id,
      data: settings as unknown as Record<string, unknown>,
    },
    ...meals.map((ml) => ({
      type: 'set' as const,
      collection: 'meals' as const,
      id: ml.id,
      data: ml as unknown as Record<string, unknown>,
    })),
    ...deposits.map((d) => ({
      type: 'set' as const,
      collection: 'deposits' as const,
      id: d.id,
      data: d as unknown as Record<string, unknown>,
    })),
    ...extraCharges.map((ec) => ({
      type: 'set' as const,
      collection: 'extraCharges' as const,
      id: ec.id,
      data: ec as unknown as Record<string, unknown>,
    })),
    ...expenses.map((ex) => ({
      type: 'set' as const,
      collection: 'expenses' as const,
      id: ex.id,
      data: ex as unknown as Record<string, unknown>,
    })),
    ...auditLog.map((au) => ({
      type: 'set' as const,
      collection: 'auditLog' as const,
      id: au.id,
      data: au as unknown as Record<string, unknown>,
    })),
  ];

  if (forceReset && adapter.mode === 'local') {
    const keysToClear = [
      'members',
      'admins',
      'settings',
      'meals',
      'deposits',
      'extraCharges',
      'expenses',
      'auditLog',
      'monthArchives',
    ];
    for (const k of keysToClear) {
      localStorage.removeItem(`mess_v1_${k}`);
    }
  }

  await adapter.batchWrite(ops);

  if (adapter.mode === 'local') {
    localStorage.setItem(SEED_FLAG_KEY, 'true');
  }
}
