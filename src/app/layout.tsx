import type { Metadata, Viewport } from 'next';
import { Outfit, Plus_Jakarta_Sans } from 'next/font/google';
import './globals.css';
import Navbar from '@/components/layout/Navbar';
import Footer from '@/components/layout/Footer';
import SmoothScrollProvider from '@/components/common/SmoothScroll';

const outfit = Outfit({
  subsets: ['latin'],
  weight: ['600', '700', '800'],
  variable: '--font-outfit',
  display: 'swap',
});

const jakarta = Plus_Jakarta_Sans({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700', '800'],
  variable: '--font-jakarta',
  display: 'swap',
});

export const metadata: Metadata = {
  title: {
    default: 'Portal Informatika A | Platform Akademik & Literasi Digital',
    template: '%s | Portal Informatika A',
  },
  description:
    'Portal Akademik dan Literasi Digital Program Studi Teknik Informatika. Presensi digital, jadwal perkuliahan, repositori materi PDF interaktif, dan kuliah online terpadu.',
  keywords: [
    'Portal Informatika A',
    'Teknik Informatika',
    'Sistem Informasi Akademik',
    'Literasi Digital Mahasiswa',
    'Presensi Digital',
    'Kuliah Online',
  ],
  authors: [{ name: 'Tim Pengembang Informatika A' }],
  creator: 'Informatika A',
  publisher: 'Program Studi Teknik Informatika',
  alternates: {
    canonical: '/',
  },
  openGraph: {
    title: 'Portal Informatika A | Platform Akademik & Literasi Digital',
    description:
      'Sistem Informasi Akademik, Presensi Digital, Repositori Materi & Kuliah Online Terpadu Program Studi Teknik Informatika.',
    siteName: 'Portal Informatika A',
    locale: 'id_ID',
    type: 'website',
    images: [
      {
        url: '/logo.png',
        width: 512,
        height: 512,
        alt: 'Logo Portal Informatika A',
      },
    ],
  },
  icons: {
    icon: '/logo.png',
    apple: '/logo.png',
  },
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  maximumScale: 5,
};

const jsonLd = {
  '@context': 'https://schema.org',
  '@type': 'WebSite',
  name: 'Portal Informatika A',
  alternateName: [
    'Informatika A',
    'Portal Akademik Informatika A',
  ],
  description:
    'Platform Akademik, Literasi Materi Digital, Presensi Pintar, dan Kuliah Online Terpadu Program Studi Teknik Informatika.',
  publisher: {
    '@type': 'EducationalOrganization',
    name: 'Program Studi Teknik Informatika',
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="id" className={`w-full ${outfit.variable} ${jakarta.variable}`}>
      <head>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
        />
      </head>
      <body
        className={`${jakarta.className} min-h-screen w-full overflow-x-hidden flex flex-col bg-[#F4F7FA] text-[#0F2942] antialiased selection:bg-[#1D70B8]/15 selection:text-[#0B3B66] font-sans`}
      >
        <SmoothScrollProvider>
          <Navbar />
          <main className="flex-1 w-full flex flex-col">{children}</main>
          <Footer />
        </SmoothScrollProvider>
      </body>
    </html>
  );
}
