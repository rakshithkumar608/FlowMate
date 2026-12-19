import { QueryProvider } from '@/components/providers/query-provider';
import './globals.css';
import { Metadata } from 'next';
import { Inter } from 'next/font/google';
import React from 'react';
import { AuthProvider } from '@/features/auth/auth-context';

const inter = Inter({ subsets: ['latin'], variable: '--font-inter' });

export const metadata: Metadata = {
  title: 'FlowMate - Visual Workflow Automation & Reliable Execution',
  description: 'Build, publish, run, and recover deterministic automated workflows.',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={inter.variable}>
      <body className="min-h-screen bg-fm-bg font-sans text-fm-text antialiased">
        <QueryProvider>
          <AuthProvider>
             {children}
            </AuthProvider>
          </QueryProvider>
      </body>
    </html>
  );
}
