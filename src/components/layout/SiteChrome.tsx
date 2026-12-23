'use client';

import { usePathname } from 'next/navigation';
import { ReactNode } from 'react';
import { BechedawAssistant } from '@/components/ai/BechedawAssistant';
import { Footer } from '@/components/layout/Footer';
import { Navbar } from '@/components/layout/Navbar';

export function SiteChrome({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const isDashboard = pathname?.startsWith('/dashboard');

  if (isDashboard) {
    return <main className="min-h-screen overflow-x-clip bg-surface-gray/40">{children}</main>;
  }

  return (
    <div className="flex min-h-screen flex-col overflow-x-clip">
      <Navbar />
      <main className="flex-1">{children}</main>
      <Footer />
      <BechedawAssistant />
    </div>
  );
}
