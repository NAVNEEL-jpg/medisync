import type { Metadata, Viewport } from 'next';
import {
  Instrument_Serif,
  DM_Sans,
  Noto_Sans_Devanagari,
  Noto_Sans_Bengali,
} from 'next/font/google';
import './globals.css';
import { AuthProvider } from '@/context/AuthContext';
import { AssistiveProvider } from '@/context/AssistiveContext';
import { TelemetryProvider } from '@/context/TelemetryContext';
import { CareLinkThreeProvider } from '@/components/three/CareLinkThreeProvider';
import { AutonomousDemoProvider } from '@/context/AutonomousDemoContext';
import { DemoDirectorOverlay } from '@/components/DemoDirectorOverlay';
import { PersistentShell } from '@/components/layout/PersistentShell';

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  maximumScale: 5,
  themeColor: '#f5f7f4',
};

const instrumentSerif = Instrument_Serif({
  variable: '--font-instrument-serif',
  subsets: ['latin'],
  weight: ['400'],
  style: ['normal', 'italic'],
  display: 'swap',
});

const dmSans = DM_Sans({
  variable: '--font-dm-sans',
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  display: 'swap',
});

const notoDevanagari = Noto_Sans_Devanagari({
  variable: '--font-devanagari',
  subsets: ['devanagari'],
  weight: ['400', '500', '600', '700'],
  display: 'swap',
});

const notoBengali = Noto_Sans_Bengali({
  variable: '--font-bengali',
  subsets: ['bengali'],
  weight: ['400', '500', '600', '700'],
  display: 'swap',
});

export const metadata: Metadata = {
  title: 'MediSync CareLink | Technology That Cares. Healthcare That Reaches Everyone.',
  description:
    'Assistive healthcare ecosystem combining ESP32 wearable hardware, an ABDM and HL7 FHIR digital health vault, and a consent-driven care network for emergency response and longitudinal care.',
  icons: {
    icon: '/favicon.ico',
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html
      lang="en"
      className={`${instrumentSerif.variable} ${dmSans.variable} ${notoDevanagari.variable} ${notoBengali.variable} h-full antialiased overflow-x-hidden`}
    >
      <body className="min-h-full flex flex-col overflow-x-hidden w-full max-w-full bg-[var(--paper)] text-[var(--ink)] font-body selection:bg-[#c7dfd5] selection:text-[#102e31]">
        <AuthProvider>
          <AssistiveProvider>
            <TelemetryProvider>
              <CareLinkThreeProvider>
                <AutonomousDemoProvider>
                  <PersistentShell>{children}</PersistentShell>
                  <DemoDirectorOverlay />
                </AutonomousDemoProvider>
              </CareLinkThreeProvider>
            </TelemetryProvider>
          </AssistiveProvider>
        </AuthProvider>
      </body>
    </html>
  );
}
