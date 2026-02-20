import type { Metadata } from 'next';
import { DM_Sans, Syne, JetBrains_Mono } from 'next/font/google';
import './globals.css';

const dmSans = DM_Sans({ subsets: ['latin'], variable: '--font-body' });
const syne = Syne({ subsets: ['latin'], variable: '--font-display' });
const jetbrainsMono = JetBrains_Mono({ subsets: ['latin'], variable: '--font-mono' });

export const metadata: Metadata = {
  metadataBase: new URL('https://loop.tryassay.ai'),
  title: 'Assay Loop — Watch Verification Converge in Real-Time',
  description:
    'Paste code or describe a task. Watch Assay extract claims, verify each one, fix failures, and re-verify until every claim passes.',
  openGraph: {
    title: 'Assay Loop',
    description: 'Watch verification converge in real-time. Paste code, see claims flip from red to green.',
    url: 'https://loop.tryassay.ai',
    siteName: 'Assay Loop',
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className="dark">
      <body
        className={`${dmSans.variable} ${syne.variable} ${jetbrainsMono.variable} antialiased min-h-screen`}
      >
        {children}
      </body>
    </html>
  );
}
