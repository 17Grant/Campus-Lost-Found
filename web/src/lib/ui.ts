const buttonBase =
  'inline-flex items-center justify-center gap-2 rounded-lg font-medium transition-[color,background-color,border-color,transform] duration-150 outline-offset-2 focus-visible:outline-2 focus-visible:outline-accent active:scale-[0.98] motion-reduce:active:scale-100 disabled:cursor-not-allowed disabled:opacity-60 disabled:active:scale-100';

const buttonVariants = {
  primary: 'bg-brand text-on-brand hover:bg-brand-hover',
  success: 'bg-success text-on-brand hover:bg-success-hover',
  secondary: 'border border-line-strong bg-surface text-ink hover:bg-surface-alt',
  danger: 'border border-danger-ink/40 text-danger-ink hover:bg-danger-soft',
} as const;

const buttonSizes = {
  sm: 'px-3 py-1.5 text-sm',
  md: 'px-4 py-2.5 text-sm',
  lg: 'px-4 py-3.5 text-base',
} as const;

export type ButtonVariant = keyof typeof buttonVariants;
export type ButtonSize = keyof typeof buttonSizes;

// Works on <button> and on next/link <Link> alike
export function buttonClass(
  variant: ButtonVariant = 'primary',
  options: { size?: ButtonSize; block?: boolean } = {},
): string {
  const { size = 'md', block = false } = options;
  return `${buttonBase} ${buttonVariants[variant]} ${buttonSizes[size]}${block ? ' w-full' : ''}`;
}

export const inputClass =
  'w-full rounded-lg border border-line-strong bg-surface px-3 py-2.5 text-base text-ink outline-none transition placeholder:text-ink-faint focus:border-accent focus:ring-2 focus:ring-accent/25';

export const compactFieldClass =
  'w-full rounded-lg border border-line-strong bg-surface px-2 py-2 text-sm text-ink outline-none transition placeholder:text-ink-faint focus:border-accent focus:ring-2 focus:ring-accent/25';

export const cardClass = 'rounded-xl border border-line bg-surface';

export const tabsClass = 'grid grid-cols-2 gap-1 rounded-xl border border-line bg-surface-alt p-1';

export function tabClass(active: boolean): string {
  return `rounded-lg py-2 text-sm font-medium transition-colors ${
    active ? 'bg-surface text-ink shadow-sm' : 'text-ink-muted hover:text-ink'
  }`;
}

const badges = {
  lost: 'bg-brand-soft text-accent',
  found: 'bg-success-soft text-success-ink',
  success: 'bg-success-soft text-success-ink',
  warning: 'bg-warning-soft text-warning-ink',
  danger: 'bg-danger-soft text-danger-ink',
  neutral: 'bg-surface-alt text-ink-muted',
} as const;

export type BadgeKind = keyof typeof badges;

export function badgeClass(kind: BadgeKind): string {
  return `inline-block rounded-full px-2 py-0.5 text-xs font-medium ${badges[kind]}`;
}

const notices = {
  info: 'bg-surface-alt text-ink',
  success: 'bg-success-soft text-success-ink',
  warning: 'bg-warning-soft text-warning-ink',
  danger: 'bg-danger-soft text-danger-ink',
} as const;

export type NoticeTone = keyof typeof notices;

export function noticeClass(tone: NoticeTone): string {
  return `rounded-xl px-4 py-3 text-sm ${notices[tone]}`;
}