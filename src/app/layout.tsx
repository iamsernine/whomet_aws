import type { Metadata } from 'next';
import { Geist } from 'next/font/google';
import ConfigureAmplify from '@/components/ConfigureAmplify';
import './globals.css';

const geistSans = Geist({
  variable: '--font-geist-sans',
  subsets: ['latin'],
});

export const metadata: Metadata = {
  title: 'Whomet',
  description: 'Who did I meet? A private conversation-first relationship memory assistant.',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${geistSans.variable} h-full antialiased`}>
      <body className="min-h-full bg-white text-black">
        <ConfigureAmplify />
        {children}
      </body>
    </html>
  );
}
