import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'EMS AI Triage System',
  description: 'Emergency Medical Services AI-powered triage and risk assessment tool',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
