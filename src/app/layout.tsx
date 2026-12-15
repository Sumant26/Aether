import type { Metadata, Viewport } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'Aether — Global Air Quality Atlas & Ecological Planner',
  description:
    'Analyze current, historical, and projected AQI for any location on Earth alongside existing tree canopy, native expansion zones, government policies, private initiatives, and interactive interventions.',
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#f6f4ee' },
    { media: '(prefers-color-scheme: dark)', color: '#141311' },
  ],
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className="min-h-screen bg-[#f6f4ee] text-[#1c1b18] transition-colors duration-200 antialiased dark:bg-[#141311] dark:text-[#f2efe9]">
        {children}
      </body>
    </html>
  );
}
