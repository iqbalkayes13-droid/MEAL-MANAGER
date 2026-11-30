import { useState } from 'react';
import { NavLink, Outlet } from 'react-router-dom';
import {
  Archive,
  Calculator,
  Clock,
  Home,
  Languages,
  LogOut,
  Settings,
  ShoppingBasket,
  Utensils,
  Wallet,
} from 'lucide-react';
import { useAuth } from '../../hooks/useAuth';
import { useAutoFinalizer } from '../../hooks/useMeals';
import { useMembers } from '../../hooks/useMembers';
import { useTime } from '../../hooks/useTime';
import { t, type Lang } from '../../utils/i18n';
import { DevTimeTravel } from './DevTimeTravel';

export function AppShell() {
  const { session, logout, isDemoMode } = useAuth();
  const { members } = useMembers();
  const { parts, countdownText } = useTime();
  const [lang, setLang] = useState<Lang>('en');

  useAutoFinalizer(members);

  const isAdmin = session?.role === 'admin';

  const navItems = isAdmin
    ? [
        { to: '/', label: t('dashboard', lang), icon: Home },
        { to: '/meals', label: t('meals', lang), icon: Utensils },
        { to: '/bazaar', label: t('bazaar', lang), icon: ShoppingBasket },
        { to: '/funds', label: t('funds', lang), icon: Wallet },
        { to: '/summary', label: t('summary', lang), icon: Calculator },
        { to: '/archive', label: t('archive', lang), icon: Archive },
        { to: '/settings', label: t('settings', lang), icon: Settings },
      ]
    : [
        { to: '/', label: t('dashboard', lang), icon: Home },
        { to: '/meals', label: t('meals', lang), icon: Utensils },
        { to: '/bazaar', label: t('bazaar', lang), icon: ShoppingBasket },
        { to: '/summary', label: t('summary', lang), icon: Calculator },
        { to: '/archive', label: t('archive', lang), icon: Archive },
      ];

  const mobileItems = navItems.slice(0, 5);

  const clockStr = `${String(parts.hour).padStart(2, '0')}:${String(parts.minute).padStart(
    2,
    '0'
  )}:${String(parts.second).padStart(2, '0')} BDT`;

  return (
    <div className="min-h-screen bg-cream-ivory text-forest-ink lg:flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:fixed lg:inset-y-0 lg:left-0 lg:flex lg:w-64 lg:flex-col lg:border-r lg:border-border-sand lg:bg-sand-beige">
        <div className="flex items-center justify-between border-b border-border-sand px-4 py-4">
          <div>
            <h1 className="text-base font-extrabold tracking-tight text-forest-ink">
              {t('appName', lang)}
            </h1>
            <p className="text-xs text-muted-olive">
              {isDemoMode ? 'Local Sync Mode' : 'Firebase Live'}
            </p>
          </div>
          <button
            type="button"
            onClick={() => setLang((l) => (l === 'en' ? 'bn' : 'en'))}
            aria-label="Toggle language"
            className="flex min-h-[38px] items-center gap-1 rounded-lg border border-border-sand bg-cream-ivory px-2 text-xs font-bold text-forest-ink hover:bg-pale-meadow"
          >
            <Languages className="h-3.5 w-3.5" />
            {lang === 'en' ? 'বাংলা' : 'EN'}
          </button>
        </div>

        <div className="border-b border-border-sand bg-pale-meadow/60 px-4 py-2.5 text-xs">
          <div className="flex items-center justify-between font-semibold text-forest-ink">
            <span className="flex items-center gap-1.5">
              <Clock className="h-3.5 w-3.5" aria-hidden="true" />
              Dhaka
            </span>
            <span className="tabular-nums">{clockStr}</span>
          </div>
          <div className="mt-1 flex items-center justify-between text-muted-olive">
            <span>Cutoff 6 AM:</span>
            <span className="tabular-nums font-semibold text-forest-ink" aria-live="polite">
              {countdownText}
            </span>
          </div>
        </div>

        <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-4" aria-label="Main navigation">
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.to === '/'}
                className={({ isActive }) =>
                  `flex min-h-[44px] items-center gap-3 rounded-xl px-3 py-2 text-sm font-semibold transition-colors ${
                    isActive
                      ? 'bg-sage-olive text-forest-ink shadow-sm'
                      : 'text-muted-olive hover:bg-pale-meadow hover:text-forest-ink'
                  }`
                }
              >
                <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{item.label}</span>
              </NavLink>
            );
          })}
        </nav>

        <div className="border-t border-border-sand p-3">
          <div className="mb-2 rounded-xl bg-cream-ivory px-3 py-2">
            <p className="truncate text-sm font-bold text-forest-ink">{session?.displayName}</p>
            <p className="text-xs font-medium uppercase tracking-wide text-muted-olive">
              {session?.role}
            </p>
          </div>
          <button
            type="button"
            onClick={logout}
            className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl border border-border-sand bg-cream-ivory px-3 py-2 text-sm font-semibold text-terracotta-rust hover:bg-pale-meadow"
          >
            <LogOut className="h-4 w-4" aria-hidden="true" />
            <span>{t('logout', lang)}</span>
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex min-h-screen flex-1 flex-col lg:pl-64">
        {/* Mobile Top Bar */}
        <header className="sticky top-0 z-30 flex items-center justify-between border-b border-border-sand bg-sage-olive px-3 py-2.5 lg:hidden">
          <div className="min-w-0">
            <p className="truncate text-sm font-extrabold text-forest-ink">
              {t('appName', lang)}
            </p>
            <p className="tabular-nums text-[11px] font-medium text-forest-ink/80">
              {session?.displayName} • Locks in {countdownText}
            </p>
          </div>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setLang((l) => (l === 'en' ? 'bn' : 'en'))}
              aria-label="Toggle language"
              className="flex min-h-[40px] min-w-[40px] items-center justify-center rounded-xl bg-cream-ivory px-2 text-xs font-bold text-forest-ink"
            >
              {lang === 'en' ? 'বাং' : 'EN'}
            </button>
            <button
              type="button"
              onClick={logout}
              aria-label="Logout"
              className="flex min-h-[40px] min-w-[40px] items-center justify-center rounded-xl bg-cream-ivory text-terracotta-rust"
            >
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        </header>

        <main className="mx-auto w-full max-w-6xl flex-1 px-3 py-4 pb-24 sm:px-6 lg:py-6 lg:pb-8">
          <Outlet context={{ lang }} />
        </main>
      </div>

      {/* Mobile Bottom Tab Navigation */}
      <nav
        aria-label="Mobile navigation"
        className="fixed inset-x-0 bottom-0 z-30 flex items-center justify-around border-t border-border-sand bg-sand-beige px-1 py-1 lg:hidden"
      >
        {mobileItems.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.to === '/'}
              className={({ isActive }) =>
                `flex min-h-[48px] min-w-[56px] flex-col items-center justify-center gap-0.5 rounded-xl px-2 py-1 text-[11px] font-semibold ${
                  isActive ? 'bg-sage-olive text-forest-ink' : 'text-muted-olive'
                }`
              }
            >
              <Icon className="h-4 w-4" aria-hidden="true" />
              <span className="max-w-[64px] truncate">{item.label}</span>
            </NavLink>
          );
        })}
      </nav>

      <DevTimeTravel />
    </div>
  );
}
