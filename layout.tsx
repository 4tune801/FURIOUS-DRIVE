import type { Metadata, Viewport } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'FURIOUS DRIVE',
  description: 'A 3D racing game experience.',
  applicationName: 'FURIOUS DRIVE',
  manifest: '/manifest.webmanifest'
};
export const viewport: Viewport = {
  themeColor: '#080b12',
  width: 'device-width',
  initialScale: 1
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en"><body>{children}</body></html>;
}
