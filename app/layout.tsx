import './globals.css';
import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'AI Assessment Extraction & Answer Mapping',
  description: 'Upload question papers and answer sheets, get extraction and mapping.',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className="scroll-smooth">
      <head />
      <body className="min-h-screen bg-background font-sans antialiased">
        {children}
      </body>
    </html>
  );
}