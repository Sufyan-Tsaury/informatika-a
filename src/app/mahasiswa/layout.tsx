import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Daftar Mahasiswa & Struktur Kelas',
  description:
    'Daftar lengkap anggota mahasiswa, NIM, dan pengurus Kelas Informatika A Program Studi Teknik Informatika.',
};

export default function MahasiswaLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}
