import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'Bechedaw.com',
  description: 'Community Buy & Sell Marketplace for Pre-Owned Goods',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
