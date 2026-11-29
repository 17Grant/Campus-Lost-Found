'use client';

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { buttonClass } from '@/lib/ui';

export interface ConfirmOptions {
  title: string;
  message?: ReactNode;
  confirmLabel?: string;
  cancelLabel?: string;
  tone?: 'primary' | 'success' | 'danger';
}

type ConfirmFn = (options: ConfirmOptions) => Promise<boolean>;

interface Pending {
  id: number;
  options: ConfirmOptions;
  resolve: (result: boolean) => void;
}

const ConfirmContext = createContext<ConfirmFn | null>(null);

const ICON_TONE = {
  primary: 'bg-brand-soft text-accent',
  success: 'bg-success-soft text-success-ink',
  danger: 'bg-danger-soft text-danger-ink',
} as const;

function ToneIcon({ tone }: { tone: keyof typeof ICON_TONE }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className="h-5 w-5"
    >
      {tone === 'success' && <path d="M20 6 9 17l-5-5" />}
      {tone === 'danger' && (
        <>
          <path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z" />
          <path d="M12 9v4" />
          <path d="M12 17h.01" />
        </>
      )}
      {tone === 'primary' && (
        <>
          <circle cx="12" cy="12" r="10" />
          <path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3" />
          <path d="M12 17h.01" />
        </>
      )}
    </svg>
  );
}

function ConfirmDialog({
  pending,
  onSettle,
}: {
  pending: Pending;
  onSettle: (result: boolean) => void;
}) {
  const { options } = pending;
  const tone = options.tone ?? 'primary';
  const dialogRef = useRef<HTMLDialogElement>(null);
  const confirmRef = useRef<HTMLButtonElement>(null);
  const cancelRef = useRef<HTMLButtonElement>(null);
  const titleId = `confirm-title-${pending.id}`;
  const messageId = `confirm-message-${pending.id}`;

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (!dialog.open) dialog.showModal();

    // For destructive actions, focus Cancel so an accidental Enter cannot confirm
    (tone === 'danger' ? cancelRef : confirmRef).current?.focus();

    const previousOverflow = document.documentElement.style.overflow;
    document.documentElement.style.overflow = 'hidden';
    return () => {
      document.documentElement.style.overflow = previousOverflow;
    };
  }, [tone]);

  return (
    <dialog
      ref={dialogRef}
      role="alertdialog"
      aria-labelledby={titleId}
      aria-describedby={options.message ? messageId : undefined}
      // Fires for Esc, the Cancel button, and the Confirm button; returnValue tells them apart
      onClose={() => onSettle(dialogRef.current?.returnValue === 'confirm')}
      // A click on the backdrop targets the dialog element itself
      onClick={(e) => {
        if (e.target === e.currentTarget) e.currentTarget.close('cancel');
      }}
      className="m-auto w-[calc(100%-2rem)] max-w-sm rounded-2xl border border-line bg-surface p-0 text-ink shadow-2xl backdrop:bg-black/60 backdrop:backdrop-blur-sm"
    >
      <form method="dialog" className="p-5 sm:p-6">
        <div className="flex items-start gap-4">
          <span
            className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full ${ICON_TONE[tone]}`}
          >
            <ToneIcon tone={tone} />
          </span>
          <div className="min-w-0">
            <h2 id={titleId} className="text-lg font-semibold leading-snug">
              {options.title}
            </h2>
            {options.message && (
              <div id={messageId} className="mt-1 text-sm text-ink-muted">
                {options.message}
              </div>
            )}
          </div>
        </div>

        <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <button
            ref={cancelRef}
            type="submit"
            value="cancel"
            className={`${buttonClass('secondary')} w-full sm:w-auto`}
          >
            {options.cancelLabel ?? 'Cancel'}
          </button>
          <button
            ref={confirmRef}
            type="submit"
            value="confirm"
            className={`${buttonClass(tone === 'success' ? 'success' : 'primary')} w-full sm:w-auto sm:min-w-28`}
          >
            {options.confirmLabel ?? 'Confirm'}
          </button>
        </div>
      </form>
    </dialog>
  );
}

export function ConfirmProvider({ children }: { children: ReactNode }) {
  const [pending, setPending] = useState<Pending | null>(null);
  const pendingRef = useRef<Pending | null>(null);
  const counter = useRef(0);

  const confirm = useCallback<ConfirmFn>(
    (options) =>
      new Promise<boolean>((resolve) => {
        // A newer request replaces an unanswered one, which counts as cancelled
        pendingRef.current?.resolve(false);
        const next: Pending = { id: ++counter.current, options, resolve };
        pendingRef.current = next;
        setPending(next);
      }),
    [],
  );

  const settle = useCallback((result: boolean) => {
    const current = pendingRef.current;
    pendingRef.current = null;
    setPending(null);
    current?.resolve(result);
  }, []);

  return (
    <ConfirmContext.Provider value={confirm}>
      {children}
      {pending && <ConfirmDialog key={pending.id} pending={pending} onSettle={settle} />}
    </ConfirmContext.Provider>
  );
}

export function useConfirm(): ConfirmFn {
  const ctx = useContext(ConfirmContext);
  if (!ctx) throw new Error('useConfirm must be used within ConfirmProvider');
  return ctx;
}