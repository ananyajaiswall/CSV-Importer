import type { Metadata } from 'next';
import './globals.css';
import { ToastProvider } from '@/hooks/useToast';
import { ErrorBoundary } from '@/components/ErrorBoundary';
import { Header } from '@/components/Header';

export const metadata: Metadata = {
  title: 'GrowEasy Importer — AI CSV to CRM',
  description:
    'Upload any CSV and let AI map and normalize your leads into the GrowEasy CRM schema.',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-gray-50 font-sans text-gray-900 antialiased">
        <ErrorBoundary>
          <ToastProvider>
            <Header />
            <main>{children}</main>
          </ToastProvider>
        </ErrorBoundary>
      </body>
    </html>
  );
}
