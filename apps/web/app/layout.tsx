// app/layout.tsx
import React from "react";
import type { Metadata, Viewport } from 'next';
import { Barlow, Barlow_Condensed } from 'next/font/google';
import { Analytics } from '@vercel/analytics/next';
import { Toaster } from 'sonner';
import { ChatBot } from '@/components/chatbot'
import { QueryProvider } from '@/components/providers/query-provider';
import { LanguageProvider } from '@/components/providers/language-provider';
import './globals.css';

const barlow = Barlow({
  subsets: ['latin', 'vietnamese'],
  weight: ['300', '400', '500', '600', '700'],
  variable: '--font-barlow',
  display: 'swap',
});

const barlowCondensed = Barlow_Condensed({
  subsets: ['latin', 'vietnamese'],
  weight: ['500', '600', '700'],
  variable: '--font-barlow-condensed',
  display: 'swap',
});

export const metadata: Metadata = {
  title: {
    default: 'FitVision AI — Huấn luyện viên thể hình AI',
    template: '%s | FitVision AI',
  },
  description:
    'Theo dõi buổi tập bằng AI, đếm số lần tự động và tập theo chương trình 30 ngày. Train smarter with AI-powered pose detection.',
  applicationName: 'FitVision AI',
  icons: {
    icon: [
      {
        url: '/favicon.ico',
        sizes: '16x16 32x32 48x48',
        type: 'image/x-icon',
      },
      {
        url: '/favicon.svg',
        type: 'image/svg+xml',
      },
      {
        url: '/icon-192.png',
        sizes: '192x192',
        type: 'image/png',
      },
    ],
    apple: [
      {
        url: '/apple-touch-icon.png',
        sizes: '180x180',
        type: 'image/png',
      },
    ],
  },
};

export const viewport: Viewport = {
  themeColor: '#f4eee2', // ui-audit-ignore — metadata bắt buộc dạng hex
  width: 'device-width',
  initialScale: 1,
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html
      lang="vi"
      suppressHydrationWarning
      className={`${barlow.variable} ${barlowCondensed.variable}`}
    >
      <body className="font-sans antialiased min-h-screen bg-background text-foreground">
        <QueryProvider>
          <LanguageProvider>
            {children}
            <ChatBot />
          </LanguageProvider>
          <Analytics />
          <Toaster position="top-right" richColors />
        </QueryProvider>
      </body>
    </html>
  );
}
