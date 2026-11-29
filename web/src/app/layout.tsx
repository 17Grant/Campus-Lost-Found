import type { Metadata, Viewport } from 'next';
import type { ReactNode } from 'react';
import './globals.css';
import { AuthProvider } from '@/hooks/useAuth';
import { ConfirmProvider } from '@/components/ConfirmProvider';
import Navbar from '@/components/Navbar';

export const metadata: Metadata = {
  title: 'Campus Lost & Found',
  description: 'Report and recover lost items on campus.',
};

export const viewport: Viewport = {
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#ffffff' },
    { media: '(prefers-color-scheme: dark)', color: '#121212' },
  ],
};

// Runs before first paint so the saved theme never flashes the wrong colours
const themeScript = `(function(){try{var t=localStorage.getItem('theme');var d=t==='dark'||(t!=='light'&&window.matchMedia('(prefers-color-scheme: dark)').matches);document.documentElement.classList.toggle('dark',d);}catch(e){}})();`;

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body className="min-h-screen bg-page text-ink antialiased">
        <AuthProvider>
          <ConfirmProvider>
            <Navbar />
            {children}
          </ConfirmProvider>
        </AuthProvider>
      </body>
    </html>
  );
}