import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Masuk Portal Kelas',
  description:
    'Halaman masuk mahasiswa dan admin sistem informasi Portal Informatika A.',
};

export default function LoginLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}
