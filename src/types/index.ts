export type UserRole = 'admin' | 'member';

export type MemberStatus = 'active' | 'meal_off_due_lock';

export interface Member {
  id: string;
  name: string;
  flatRoom: string;
  dept: string;
  phone: string;
  email: string;
  passwordHash: string;
  role: 'member';
  status: MemberStatus;
  longLeave: boolean;
  joinedAt: string; // YYYY-MM-DD in Asia/Dhaka
}

export interface AdminAccount {
  id: string; // e.g. "admin" | "nafis"
  displayName: string;
  passwordHash: string;
}

export interface MonthContacts {
  managerName: string;
  managerPhone: string;
  nafisName: string;
  nafisPhone: string;
  bkashNumber: string;
}

export interface MonthSettings {
  id: string; // same as monthKey "YYYY-MM"
  monthKey: string;
  monthlyDeposit: number; // paisa (default 300000 = 3000 BDT)
  mealFundPortion: number; // paisa (default 240000 = 2400 BDT)
  fixedFundPortion: number; // paisa (default 60000 = 600 BDT)
  deadlineDay: number; // default 4
  noticeText: string;
  contacts: MonthContacts;
  openingAdvanceCredit: number; // paisa carried forward from previous month's advance_bazaar
  closed?: boolean;
}

export type MealSource = 'member' | 'auto' | 'admin';

export interface MealEntry {
  id: string; // "YYYY-MM-DD_memberId"
  date: string; // YYYY-MM-DD (Asia/Dhaka)
  monthKey: string; // YYYY-MM
  memberId: string;
  morning: number; // 0, 0.5, 1, ..., 5
  lunch: number; // 0, 0.5, 1, ..., 5
  source: MealSource;
  updatedBy: string;
  updatedAt: string; // ISO timestamp
  finalized: boolean;
  cutoffUtcMs?: number; // epoch ms of 6 AM Dhaka cutoff; used in Firestore rules
}

export type PaymentMethod = 'cash' | 'bKash' | 'Nagad' | 'other';

export interface Deposit {
  id: string;
  monthKey: string;
  memberId: string;
  date: string; // YYYY-MM-DD
  amount: number; // paisa
  mealPart: number; // paisa
  fixedPart: number; // paisa
  method: PaymentMethod;
  receivedBy: string;
  note: string;
}

export interface ExtraCharge {
  id: string;
  monthKey: string;
  memberId: string;
  label: string;
  amount: number; // paisa
  paid: boolean;
  date: string; // YYYY-MM-DD
}

export type ExpenseCategory = 'meal_bazaar' | 'fixed_bill' | 'advance_bazaar' | 'external';

export interface Expense {
  id: string;
  monthKey: string;
  date: string; // YYYY-MM-DD
  category: ExpenseCategory;
  title: string;
  amount: number; // total bill in paisa
  paidAmount: number; // paid so far in paisa (for cook salary / partial bills)
  paidBy: string;
  note: string;
  receipt?: string; // base64 data URL or Firebase Storage URL
  received?: boolean; // for external receivables
}

export interface AuditLogEntry {
  id: string;
  monthKey: string;
  at: string;
  actor: string;
  action: string;
  entity: string;
  before: string;
  after: string;
  reason?: string;
}

export interface MemberLedgerRow {
  member: Member;
  morningMeals: number;
  lunchMeals: number;
  totalMeals: number;
  totalMealCost: number; // paisa
  totalPaid: number; // paisa (deposits only)
  mealFundPaid: number; // paisa
  fixedFundPaid: number; // paisa
  remainingDeposit: number; // paisa (= max(0, monthlyDeposit - totalPaid))
  extraChargesTotal: number; // paisa
  extraChargesPaid: number; // paisa
  extraChargesUnpaid: number; // paisa
  netBalance: number; // paisa (= mealFundPaid - totalMealCost)
  isUnpaidOrPartial: boolean;
}

export interface LedgerSummary {
  monthKey: string;
  openingAdvanceCredit: number; // paisa
  totalMealBazaar: number; // paisa (openingAdvanceCredit + meal_bazaar)
  totalConsumedMeals: number;
  liveMealRate: number | null; // BDT per meal (e.g. 49.92) or null if 0 meals
  fixedFundCollected: number; // paisa
  fixedFundSpent: number; // paisa
  fixedFundBalance: number; // paisa
  pendingCookPayable: number; // paisa
  advanceBazaarTotal: number; // paisa
  externalReceivablePending: number; // paisa
  externalReceivableReceived: number; // paisa
  totalCashCollected: number; // paisa
  totalCashSpent: number; // paisa
  totalMemberDues: number; // paisa
  cashInHand: number; // paisa
  memberRows: MemberLedgerRow[];
}

export interface MonthArchive {
  id: string; // monthKey
  monthKey: string;
  closedAt: string;
  closedBy: string;
  snapshot: {
    summary: LedgerSummary;
  };
  carryForward: {
    advanceBazaarCredit: number; // paisa
    memberBalances: Record<string, number>; // memberId -> netBalance paisa
  };
}

export interface AuthSession {
  role: UserRole;
  id: string; // admin.id or member.id
  displayName: string;
}

export type CollectionName =
  | 'members'
  | 'admins'
  | 'settings'
  | 'meals'
  | 'deposits'
  | 'extraCharges'
  | 'expenses'
  | 'auditLog'
  | 'monthArchives';
