export type Lang = 'en' | 'bn';

export const labels = {
  appName: { en: 'Mess & Meal Manager', bn: 'মেস ও মিল ম্যানেজার' },
  dashboard: { en: 'Dashboard', bn: 'ড্যাশবোর্ড' },
  meals: { en: 'Meals', bn: 'মিল' },
  bazaar: { en: 'Meal Bazaar', bn: 'মিল বাজার' },
  funds: { en: 'Funds & Members', bn: 'ফান্ড ও সদস্য' },
  summary: { en: 'Summary Sheet', bn: 'মাসিক হিসাব' },
  archive: { en: 'Archive', bn: 'আর্কাইভ' },
  settings: { en: 'Settings', bn: 'সেটিংস' },
  noticeBoard: { en: 'Notice Board', bn: 'নোটিশ বোর্ড' },
  liveMealRate: { en: 'Live Meal Rate', bn: 'লাইভ মিল রেট' },
  totalMeals: { en: 'Total Meals', bn: 'মোট মিল' },
  cashInHand: { en: 'Cash in Hand', bn: 'হাতে নগদ' },
  morning: { en: 'Morning', bn: 'সকাল' },
  lunch: { en: 'Lunch', bn: 'দুপুর' },
  advanceBazaar: { en: 'Advance Bazaar', bn: 'অগ্রিম বাজার' },
  fixedBills: { en: 'Fixed / Utility Bills', bn: 'স্থায়ী / ইউটিলিটি বিল' },
  externalReceivables: { en: 'External Receivables', bn: 'বাইরের পাওনা' },
  surplus: { en: 'Refundable / Surplus', bn: 'ফেরতযোগ্য / উদ্বৃত্ত' },
  due: { en: 'Extra Payment Due', bn: 'বকেয়া / অতিরিক্ত পরিশোধ' },
  locked: { en: 'Locked', bn: 'লকড' },
  auto: { en: 'Auto', bn: 'অটো' },
  onLeave: { en: 'On Leave', bn: 'ছুটিতে' },
  dueLock: { en: 'Meals disabled – dues pending', bn: 'বকেয়ার কারণে মিল বন্ধ' },
  logout: { en: 'Logout', bn: 'লগআউট' },
} as const;

export type LabelKey = keyof typeof labels;

export function t(key: LabelKey, lang: Lang): string {
  return labels[key][lang];
}

export function bilingual(key: LabelKey): string {
  return `${labels[key].en} / ${labels[key].bn}`;
}
