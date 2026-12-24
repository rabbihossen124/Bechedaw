import '@fortawesome/fontawesome-svg-core/styles.css';
import { config } from '@fortawesome/fontawesome-svg-core';
import type { Metadata } from 'next';
import { Poppins } from 'next/font/google';
import { Toaster } from 'sonner';
import { SiteChrome } from '@/components/layout/SiteChrome';
import './globals.css';

config.autoAddCss = false;

const poppins = Poppins({
  subsets: ['latin'],
  weight: ['300', '400', '500', '600', '700'],
  variable: '--font-poppins',
  display: 'swap',
});

export const metadata: Metadata = {
  title: 'Bechedaw.com - Community Buy & Sell Marketplace',
  description: 'A trusted community marketplace for buying and selling pre-owned goods.',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={poppins.variable}>
      <body className="min-h-screen bg-surface font-sans text-ink antialiased">
        <SiteChrome>{children}</SiteChrome>
        <Toaster
          position="top-right"
          toastOptions={{
            style: {
              borderRadius: '2px',
              border: '1px solid #e5e5e5',
              background: '#ffffff',
              color: '#222222',
              fontSize: '14px',
            },
          }}
        />
      </body>
    </html>
  );
}
