'use client';

import { useSyncExternalStore } from 'react';

type Choice = 'system' | 'light' | 'dark';

const KEY = 'theme';
const EVENT = 'theme:change';
const NEXT: Record<Choice, Choice> = { system: 'light', light: 'dark', dark: 'system' };
const LABEL: Record<Choice, string> = { system: 'System', light: 'Light', dark: 'Dark' };

function readChoice(): Choice {
  try {
    const value = localStorage.getItem(KEY);
    return value === 'light' || value === 'dark' ? value : 'system';
  } catch {
    return 'system';
  }
}

function applyChoice(choice: Choice) {
  const dark =
    choice === 'dark' ||
    (choice === 'system' && window.matchMedia('(prefers-color-scheme: dark)').matches);
  document.documentElement.classList.toggle('dark', dark);
}

function subscribe(onChange: () => void) {
  const media = window.matchMedia('(prefers-color-scheme: dark)');
  // Re-apply when the OS setting changes (in system mode) or another tab changes the choice
  const sync = () => {
    applyChoice(readChoice());
    onChange();
  };
  window.addEventListener(EVENT, onChange);
  window.addEventListener('storage', sync);
  media.addEventListener('change', sync);
  return () => {
    window.removeEventListener(EVENT, onChange);
    window.removeEventListener('storage', sync);
    media.removeEventListener('change', sync);
  };
}

function setChoice(choice: Choice) {
  try {
    if (choice === 'system') localStorage.removeItem(KEY);
    else localStorage.setItem(KEY, choice);
  } catch {
    // Storage unavailable: the choice still applies for this visit
  }
  applyChoice(choice);
  window.dispatchEvent(new Event(EVENT));
}

const iconProps = {
  viewBox: '0 0 24 24',
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 2,
  strokeLinecap: 'round' as const,
  strokeLinejoin: 'round' as const,
  className: 'h-5 w-5',
  'aria-hidden': true,
};

function Icon({ choice }: { choice: Choice }) {
  if (choice === 'light') {
    return (
      <svg {...iconProps}>
        <circle cx="12" cy="12" r="4" />
        <path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41" />
      </svg>
    );
  }
  if (choice === 'dark') {
    return (
      <svg {...iconProps}>
        <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" />
      </svg>
    );
  }
  return (
    <svg {...iconProps}>
      <rect x="2" y="3" width="20" height="14" rx="2" />
      <path d="M8 21h8M12 17v4" />
    </svg>
  );
}

export default function ThemeToggle() {
  const choice = useSyncExternalStore(subscribe, readChoice, (): Choice => 'system');
  const next = NEXT[choice];

  return (
    <button
      type="button"
      onClick={() => setChoice(next)}
      aria-label={`Theme: ${LABEL[choice]}. Switch to ${LABEL[next]}.`}
      title={`Theme: ${LABEL[choice]}`}
      className="rounded-md p-1.5 text-ink-muted transition-colors hover:text-ink"
    >
      <Icon choice={choice} />
    </button>
  );
}