import type { Metadata } from 'next';
import { Geist, Geist_Mono } from 'next/font/google';
import { Header } from '@/components/layout/Header';
import { Toaster } from '@/components/ui/sonner';
import { SessionLoader, UserMenu } from '@/features/auth';
import { StoreProvider } from '@/store/StoreProvider';
import './globals.css';

const geistSans = Geist({
  variable: '--font-geist-sans',
  subsets: ['latin'],
});

const geistMono = Geist_Mono({
  variable: '--font-geist-mono',
  subsets: ['latin'],
});

export const metadata: Metadata = {
  title: { default: 'Blog', template: '%s · Blog' },
  description: 'Write, share and discuss posts.',
};

export default function RootLayout({ children }: LayoutProps<'/'>) {
  return (
    <html lang="en" className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col font-sans">
        <StoreProvider>
          <SessionLoader />
          <Header>
            <UserMenu />
          </Header>
          <main className="flex flex-1 flex-col">{children}</main>
          <Toaster />
        </StoreProvider>
      </body>
    </html>
  );
}
