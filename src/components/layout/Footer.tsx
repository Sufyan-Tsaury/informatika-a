'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { PhoneCall, MapPin, ShieldCheck, KeyRound, Users, BookOpen, ArrowUpRight } from 'lucide-react';

export default function Footer() {
  const pathname = usePathname();
  const currentYear = new Date().getFullYear();

  if (pathname?.startsWith('/admin') || pathname?.startsWith('/login')) {
    return null;
  }

  return (
    <footer className="bg-white border-t border-slate-200/80 text-slate-600 mt-auto pb-24 md:pb-0 no-print">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-12 sm:pt-14 pb-9">
        {/* Bagian Atas: Identitas Kelas & Kontak Langsung */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 pb-8 border-b border-slate-100">
          <div className="flex items-center space-x-3.5">
            <img
              src="/logo.png"
              alt="Logo Informatika A"
              className="w-11 h-11 object-contain flex-shrink-0"
            />
            <div>
              <div className="flex items-center gap-2">
                <h2 className="font-display font-bold text-[#0F2942] text-lg tracking-tight">
                  Informatika A
                </h2>
                <span className="text-slate-300">•</span>
                <span className="text-[11px] font-bold text-[#1D70B8] uppercase tracking-[0.08em]">
                  Teknik Informatika
                </span>
              </div>
              <p className="text-xs text-slate-500 mt-0.5">
                Portal Akademik, Literasi Digital & Kuliah Online Terpadu
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-xs">
            <a
              href="https://wa.me/6283183894058"
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 font-semibold text-[#0F2942] hover:text-[#1D70B8] transition-colors"
            >
              <PhoneCall className="w-3.5 h-3.5 text-[#1D70B8]" />
              <span>Helpdesk: +62 831-8389-4058</span>
              <ArrowUpRight className="w-3.5 h-3.5 text-slate-400" />
            </a>

            <span className="inline-flex items-center gap-1.5 text-slate-500 font-medium">
              <MapPin className="w-3.5 h-3.5 text-[#1D70B8]" />
              <span>Cirebon, Jawa Barat</span>
            </span>
          </div>
        </div>

        {/* Bagian Tengah: 4 Kolom Informasi */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8 py-9 text-xs">
          <div>
            <h3 className="font-sans font-bold text-[#0F2942] uppercase tracking-[0.08em] text-[11px] mb-3.5">
              Layanan Utama
            </h3>
            <ul className="space-y-2.5 text-slate-600 font-medium">
              <li>
                <Link href="/#beranda" className="hover:text-[#1D70B8] transition-colors">
                  Beranda Utama
                </Link>
              </li>
              <li>
                <Link href="/#jadwal" className="hover:text-[#1D70B8] transition-colors">
                  Jadwal Kuliah Hari Ini
                </Link>
              </li>
              <li>
                <Link href="/#matakuliah" className="hover:text-[#1D70B8] transition-colors">
                  Mata Kuliah & Tugas
                </Link>
              </li>
              <li>
                <Link href="/#jadwal-seminggu" className="hover:text-[#1D70B8] transition-colors">
                  Jadwal Kuliah Seminggu
                </Link>
              </li>
              <li>
                <Link href="/#pengumuman" className="hover:text-[#1D70B8] transition-colors">
                  Informasi Kelas
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="font-sans font-bold text-[#0F2942] uppercase tracking-[0.08em] text-[11px] mb-3.5">
              Portal Akses
            </h3>
            <ul className="space-y-2.5 text-slate-600 font-medium">
              <li>
                <Link href="/pj" className="hover:text-[#1D70B8] transition-colors">
                  Portal PJ Mata Kuliah
                </Link>
              </li>
              <li>
                <Link href="/admin" className="hover:text-[#1D70B8] transition-colors">
                  Portal Administrator
                </Link>
              </li>
              <li>
                <Link href="/login" className="hover:text-[#1D70B8] transition-colors">
                  Masuk / Autentikasi
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="font-sans font-bold text-[#0F2942] uppercase tracking-[0.08em] text-[11px] mb-3.5">
              Standar Sistem
            </h3>
            <ul className="space-y-2.5 text-slate-600">
              <li className="flex items-center space-x-2">
                <ShieldCheck className="w-3.5 h-3.5 text-[#1D70B8] shrink-0" />
                <span>Whitelist NIM Mahasiswa</span>
              </li>
              <li className="flex items-center space-x-2">
                <KeyRound className="w-3.5 h-3.5 text-[#1D70B8] shrink-0" />
                <span>PIN Mandiri 6 Digit</span>
              </li>
              <li className="flex items-center space-x-2">
                <Users className="w-3.5 h-3.5 text-[#1D70B8] shrink-0" />
                <span>Otoritas Sesi PJ Kelas</span>
              </li>
              <li className="flex items-center space-x-2">
                <BookOpen className="w-3.5 h-3.5 text-[#1D70B8] shrink-0" />
                <span>Repositori Berkas Kuliah</span>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="font-sans font-bold text-[#0F2942] uppercase tracking-[0.08em] text-[11px] mb-3.5">
              Program Studi
            </h3>
            <p className="text-slate-600 leading-relaxed">
              Program Studi Teknik Informatika — Platform Manajemen Pembelajaran & Literasi Digital.
            </p>
            <p className="text-[11px] font-bold text-[#1D70B8] mt-2.5">
              Informatika • Kelas A
            </p>
          </div>
        </div>

        <div className="pt-6 border-t border-slate-100 flex flex-col sm:flex-row items-center justify-between gap-2 text-[11px] text-slate-400">
          <p>© {currentYear} Portal Informatika A • Teknik Informatika.</p>
          <p>Sistem Informasi Akademik & Literasi Digital</p>
        </div>
      </div>
    </footer>
  );
}
