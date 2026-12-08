import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Penanggung Jawab (PJ) Mata Kuliah',
  description:
    'Daftar Penanggung Jawab (PJ) mata kuliah aktif Program Studi Teknik Informatika Kelas A.',
};

export default function PjLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}
