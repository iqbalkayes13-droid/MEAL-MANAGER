import React from 'react';
import { AlertTriangle, Inbox, Minus, Plus, X } from 'lucide-react';

/* ---------------- Button ---------------- */
type ButtonVariant = 'primary' | 'cta' | 'positive' | 'negative' | 'ghost' | 'outline';

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: 'sm' | 'md';
}

const variantClasses: Record<ButtonVariant, string> = {
  primary: 'bg-sage-olive text-forest-ink hover:brightness-95',
  cta: 'bg-caramel-tan text-charcoal-ink hover:brightness-95',
  positive: 'bg-deep-sage text-white hover:brightness-110',
  negative: 'bg-terracotta-rust text-white hover:brightness-110',
  ghost: 'bg-transparent text-forest-ink hover:bg-pale-meadow',
  outline: 'border border-border-sand bg-cream-ivory text-forest-ink hover:bg-pale-meadow',
};

export function Button({
  variant = 'primary',
  size = 'md',
  className = '',
  children,
  ...props
}: ButtonProps) {
  const sizeClass = size === 'sm' ? 'min-h-[38px] px-3 py-1.5 text-xs' : 'min-h-[44px] px-4 py-2 text-sm';
  return (
    <button
      className={`inline-flex items-center justify-center gap-2 rounded-xl font-semibold transition-all disabled:cursor-not-allowed disabled:opacity-50 ${sizeClass} ${variantClasses[variant]} ${className}`}
      {...props}
    >
      {children}
    </button>
  );
}

/* ---------------- Card ---------------- */
export function Card({
  children,
  className = '',
  highlight = false,
}: {
  children: React.ReactNode;
  className?: string;
  highlight?: boolean;
}) {
  return (
    <div
      className={`rounded-xl border border-border-sand p-4 shadow-sm ${
        highlight ? 'bg-pale-meadow' : 'bg-sand-beige'
      } ${className}`}
    >
      {children}
    </div>
  );
}

/* ---------------- Badge ---------------- */
type BadgeTone = 'positive' | 'negative' | 'warning' | 'neutral' | 'sage';

const badgeClasses: Record<BadgeTone, string> = {
  positive: 'bg-deep-sage text-white',
  negative: 'bg-terracotta-rust text-white',
  warning: 'bg-caramel-tan text-charcoal-ink',
  neutral: 'bg-pale-meadow text-forest-ink border border-border-sand',
  sage: 'bg-sage-olive text-forest-ink',
};

export function Badge({
  tone = 'neutral',
  icon,
  children,
  className = '',
}: {
  tone?: BadgeTone;
  icon?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold ${badgeClasses[tone]} ${className}`}
    >
      {icon}
      <span>{children}</span>
    </span>
  );
}

/* ---------------- StatCard ---------------- */
export function StatCard({
  label,
  value,
  sublabel,
  icon,
  tone = 'default',
}: {
  label: string;
  value: string;
  sublabel?: string;
  icon?: React.ReactNode;
  tone?: 'default' | 'positive' | 'negative' | 'warning';
}) {
  const accent =
    tone === 'positive'
      ? 'text-deep-sage'
      : tone === 'negative'
        ? 'text-terracotta-rust'
        : tone === 'warning'
          ? 'text-charcoal-ink'
          : 'text-forest-ink';

  return (
    <Card className="flex flex-col justify-between gap-2">
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-semibold uppercase tracking-wide text-muted-olive">
          {label}
        </span>
        {icon && (
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-pale-meadow text-forest-ink">
            {icon}
          </span>
        )}
      </div>
      <div className={`tabular-nums text-2xl font-bold ${accent}`}>{value}</div>
      {sublabel && <p className="text-xs text-muted-olive">{sublabel}</p>}
    </Card>
  );
}

/* ---------------- Stepper (0 to 5 in 0.5 steps) ---------------- */
export function Stepper({
  value,
  onChange,
  disabled = false,
  label,
  min = 0,
  max = 5,
  step = 0.5,
}: {
  value: number;
  onChange: (next: number) => void;
  disabled?: boolean;
  label: string;
  min?: number;
  max?: number;
  step?: number;
}) {
  const dec = () => onChange(Math.max(min, Math.round((value - step) * 10) / 10));
  const inc = () => onChange(Math.min(max, Math.round((value + step) * 10) / 10));

  return (
    <div className="inline-flex items-center gap-1 rounded-xl border border-border-sand bg-cream-ivory p-1">
      <button
        type="button"
        onClick={dec}
        disabled={disabled || value <= min}
        aria-label={`Decrease ${label}`}
        className="flex h-9 w-9 min-h-[44px] min-w-[44px] items-center justify-center rounded-lg text-forest-ink hover:bg-pale-meadow disabled:opacity-40"
      >
        <Minus className="h-4 w-4" />
      </button>
      <span
        className="tabular-nums min-w-[2.5rem] text-center text-sm font-bold text-forest-ink"
        aria-label={`${label} count`}
      >
        {value}
      </span>
      <button
        type="button"
        onClick={inc}
        disabled={disabled || value >= max}
        aria-label={`Increase ${label}`}
        className="flex h-9 w-9 min-h-[44px] min-w-[44px] items-center justify-center rounded-lg text-forest-ink hover:bg-pale-meadow disabled:opacity-40"
      >
        <Plus className="h-4 w-4" />
      </button>
    </div>
  );
}

/* ---------------- Modal ---------------- */
export function Modal({
  open,
  onClose,
  title,
  children,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  children: React.ReactNode;
}) {
  if (!open) return null;
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-charcoal-ink/50 p-4"
      role="dialog"
      aria-modal="true"
      aria-label={title}
    >
      <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl border border-border-sand bg-sand-beige p-5 shadow-xl">
        <div className="mb-4 flex items-center justify-between gap-2 border-b border-border-sand pb-3">
          <h2 className="text-lg font-bold text-forest-ink">{title}</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl text-forest-ink hover:bg-pale-meadow"
          >
            <X className="h-5 w-5" />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}

/* ---------------- ConfirmDialog ---------------- */
export function ConfirmDialog({
  open,
  onClose,
  onConfirm,
  title,
  description,
  confirmLabel = 'Confirm',
  destructive = true,
}: {
  open: boolean;
  onClose: () => void;
  onConfirm: () => void;
  title: string;
  description: string;
  confirmLabel?: string;
  destructive?: boolean;
}) {
  return (
    <Modal open={open} onClose={onClose} title={title}>
      <div className="space-y-4">
        <div className="flex items-start gap-3 rounded-xl bg-cream-ivory p-3">
          <AlertTriangle
            className={`h-5 w-5 shrink-0 ${
              destructive ? 'text-terracotta-rust' : 'text-caramel-tan'
            }`}
            aria-hidden="true"
          />
          <p className="text-sm text-forest-ink">{description}</p>
        </div>
        <div className="flex justify-end gap-2">
          <Button variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button
            variant={destructive ? 'negative' : 'cta'}
            onClick={() => {
              onConfirm();
              onClose();
            }}
          >
            {confirmLabel}
          </Button>
        </div>
      </div>
    </Modal>
  );
}

/* ---------------- Skeleton & EmptyState ---------------- */
export function Skeleton({ className = 'h-20 w-full' }: { className?: string }) {
  return <div className={`animate-pulse rounded-xl bg-pale-meadow ${className}`} />;
}

export function EmptyState({
  title,
  description,
  action,
}: {
  title: string;
  description: string;
  action?: React.ReactNode;
}) {
  return (
    <Card className="flex flex-col items-center justify-center gap-2 py-10 text-center">
      <span className="flex h-12 w-12 items-center justify-center rounded-full bg-pale-meadow text-muted-olive">
        <Inbox className="h-6 w-6" aria-hidden="true" />
      </span>
      <h3 className="text-base font-bold text-forest-ink">{title}</h3>
      <p className="max-w-sm text-sm text-muted-olive">{description}</p>
      {action && <div className="mt-2">{action}</div>}
    </Card>
  );
}
