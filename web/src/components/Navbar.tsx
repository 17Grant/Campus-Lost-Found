'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useAuth } from '@/hooks/useAuth';
import NotificationBell from '@/components/NotificationBell';
import ThemeToggle from '@/components/ThemeToggle';

function NavLink({ href, label }: { href: string; label: string }) {
  const pathname = usePathname() ?? '';
  const active = pathname === href || pathname.startsWith(`${href}/`);

  return (
    <Link
      href={href}
      aria-current={active ? 'page' : undefined}
      className={`rounded-md px-2 py-1 transition-colors ${
        active ? 'bg-brand-soft font-medium text-accent' : 'text-ink-muted hover:text-ink'
      }`}
    >
      {label}
    </Link>
  );
}

export default function Navbar() {
  const router = useRouter();
  const { user, loading, logout } = useAuth();

  async function handleLogout() {
    await logout();
    router.push('/login');
  }

  return (
    <header className="sticky top-0 z-40 border-b border-line bg-surface/90 backdrop-blur">
      <nav className="mx-auto flex max-w-2xl items-center justify-between gap-3 px-4 py-2.5">
        <Link href="/" className="flex items-center gap-2 font-bold">
          {/* Placeholder mark: swap for the school logo later */}
          <span className="flex h-7 w-7 items-center justify-center rounded-md bg-brand text-sm font-extrabold text-on-brand">
            L
          </span>
          <span className="hidden sm:inline">Lost &amp; Found</span>
        </Link>

        <div className="flex items-center gap-1 text-sm">
          {!loading && user && (
            <>
              <NavLink href="/report" label="Report" />
              <NavLink href="/claims" label="My claims" />
              {user.role === 'SECURITY_ADMIN' && <NavLink href="/admin/desk" label="Desk" />}
              <NotificationBell />
            </>
          )}
          <ThemeToggle />
          {!loading && user && (
            <button
              onClick={handleLogout}
              className="rounded-md px-2 py-1 text-ink-faint transition-colors hover:text-ink"
            >
              Log out
            </button>
          )}
        </div>
      </nav>
    </header>
  );
}