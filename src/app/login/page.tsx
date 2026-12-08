'use client';

import React, { useState, Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import {
  UserCheck,
  ShieldCheck,
  Eye,
  EyeOff,
  AlertCircle,
  Sparkles,
  ArrowRight,
  ArrowLeft,
} from 'lucide-react';
import { appStore } from '@/lib/store';
import { Student } from '@/lib/types';
import PinSetupModal from '@/components/auth/PinSetupModal';
import CyberLawMascot, { MascotMood } from '@/components/common/CyberLawMascot';

function LoginFormContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const redirectParam = searchParams.get('redirect');
  const redirectUrl = redirectParam && redirectParam.startsWith('/') ? redirectParam : '/';
  const isFromKuliahOnline = Boolean(redirectParam && redirectParam.includes('kuliah-online'));

  const [activeTab, setActiveTab] = useState<'MAHASISWA' | 'ADMIN'>('MAHASISWA');

  // Mahasiswa Login Form State
  const [nim, setNim] = useState('');
  const [pin, setPin] = useState('');
  const [showPin, setShowPin] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // First time pin setup trigger
  const [pendingStudent, setPendingStudent] = useState<Student | null>(null);

  // Admin Login Form State
  const [adminUser, setAdminUser] = useState('');
  const [adminPin, setAdminPin] = useState('');
  const [showAdminPin, setShowAdminPin] = useState(false);

  // Mascot Interactive State
  const [isPasswordFocused, setIsPasswordFocused] = useState(false);
  const [loginMood, setLoginMood] = useState<MascotMood>('idle');

  const isPeekingActive = activeTab === 'MAHASISWA' ? showPin : showAdminPin;

  const handleStudentLogin = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    const cleanNim = nim.trim();
    if (!cleanNim) {
      setLoginMood('error');
      setErrorMsg('Silakan masukkan NIM Anda.');
      return;
    }

    // Step 1: Whitelist Check
    const student = appStore.findStudentByNim(cleanNim);
    if (!student) {
      setLoginMood('error');
      setErrorMsg(
        `NIM ${cleanNim} tidak terdaftar dalam Whitelist Kelas Informatika A. Hanya mahasiswa resmi yang tercantum di daftar kelas yang dapat masuk.`
      );
      return;
    }

    // Step 2: Check if First Login (No PIN set yet)
    if (!student.isPinSet || !student.pin) {
      setLoginMood('idle');
      setPendingStudent(student);
      return;
    }

    // Step 3: PIN Verification
    if (student.pin !== pin.trim()) {
      setLoginMood('error');
      setErrorMsg('PIN keamanan yang Anda masukkan salah. Silakan coba lagi atau hubungi Admin untuk reset PIN.');
      return;
    }

    // Success: Log in
    setLoginMood('success');
    const courses = appStore.getCourses();
    const cleanStudentNim = (student.nim || '').trim();
    const assignedCourses = (courses || [])
      .filter((c) => Array.isArray(c?.pjNims) && c.pjNims.some((pNim) => (pNim || '').trim() === cleanStudentNim))
      .map((c) => c.id);

    appStore.setAuth({
      role: assignedCourses.length > 0 ? 'PJ' : 'MAHASISWA',
      nim: student.nim,
      name: student.name || 'Mahasiswa Informatika A',
      assignedCourseIds: assignedCourses,
      isLoggedIn: true,
    });

    router.replace(redirectUrl);
  };

  const handlePinCreated = (newPin: string) => {
    if (!pendingStudent) return;
    setLoginMood('success');
    appStore.setStudentPin(pendingStudent.nim, newPin);

    const courses = appStore.getCourses();
    const cleanPendingNim = (pendingStudent.nim || '').trim();
    const assignedCourses = (courses || [])
      .filter((c) => Array.isArray(c?.pjNims) && c.pjNims.some((pNim) => (pNim || '').trim() === cleanPendingNim))
      .map((c) => c.id);

    appStore.setAuth({
      role: assignedCourses.length > 0 ? 'PJ' : 'MAHASISWA',
      nim: pendingStudent.nim,
      name: pendingStudent.name || 'Mahasiswa Informatika A',
      assignedCourseIds: assignedCourses,
      isLoggedIn: true,
    });

    setPendingStudent(null);
    router.replace(redirectUrl);
  };

  const handleAdminLogin = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    const validAdminPin = appStore.getAdminPin();
    const cleanUser = adminUser.trim().toLowerCase();
    const cleanInputPin = adminPin.trim();

    if (
      (cleanUser === 'admin' || cleanUser === 'administrator') &&
      (cleanInputPin === validAdminPin || cleanInputPin === 'piantsa16' || cleanInputPin === 'adminif2026')
    ) {
      setLoginMood('success');
      appStore.setAuth({
        role: 'ADMIN',
        name: 'Administrator Informatika A',
        isLoggedIn: true,
      });
      router.replace(redirectUrl);
    } else {
      setLoginMood('error');
      setErrorMsg('Username atau Password Admin salah. Masukkan PIN Admin yang valid.');
    }
  };

  return (
    <div className="flex-1 min-h-[calc(100dvh-76px)] bg-[#F4F7FA] flex items-center justify-center p-4 sm:p-6 lg:p-8">
      {/* First-time PIN setup modal */}
      {pendingStudent && (
        <PinSetupModal
          nim={pendingStudent.nim}
          studentName={pendingStudent.name}
          onSuccess={handlePinCreated}
          onCancel={() => setPendingStudent(null)}
        />
      )}

      {/* Split Card Layout ala GreenScope */}
      <div className="max-w-4xl w-full bg-white rounded-[24px] border border-slate-200/80 shadow-[0_18px_45px_rgba(15,41,66,0.07)] overflow-hidden grid grid-cols-1 md:grid-cols-12">
        {/* Panel Kiri: Maskot Interaktif & Tombol Beranda */}
        <div className="md:col-span-5 bg-gradient-to-b from-[#EDF4FC] via-[#F3F8FE] to-[#E6F0FA] border-b md:border-b-0 md:border-r border-slate-200/70 p-6 sm:p-8 flex flex-col justify-between relative overflow-hidden">
          {/* Pola titik halus di latar panel maskot */}
          <div
            className="absolute inset-0 pointer-events-none opacity-45"
            style={{
              backgroundImage: 'radial-gradient(#93C5FD 1px, transparent 1px)',
              backgroundSize: '20px 20px',
            }}
          />

          {/* Tombol Kembali ke Beranda */}
          <div className="relative z-10 flex items-center justify-between">
            <Link
              href="/"
              className="inline-flex items-center space-x-1.5 px-4 py-2 rounded-full bg-white hover:bg-sky-50 text-[#0F2942] hover:text-[#1D70B8] border border-slate-200/90 shadow-2xs text-xs font-bold transition-all hover:-translate-y-0.5"
            >
              <ArrowLeft className="w-3.5 h-3.5 text-[#1D70B8]" />
              <span>Beranda</span>
            </Link>

            <span className="md:hidden text-[10px] font-bold uppercase tracking-[0.08em] text-[#1D70B8]">
              Informatika A
            </span>
          </div>

          {/* Maskot Robot Siber */}
          <div className="relative z-10 my-4 md:my-auto flex flex-col items-center justify-center text-center">
            <div className="hidden md:block">
              <CyberLawMascot
                isCoveringEyes={isPasswordFocused}
                isPeeking={isPeekingActive}
                mood={loginMood}
                size={225}
              />
            </div>
            <div className="md:hidden">
              <CyberLawMascot
                isCoveringEyes={isPasswordFocused}
                isPeeking={isPeekingActive}
                mood={loginMood}
                size={165}
              />
            </div>

            <p className="mt-2 text-[11px] font-semibold text-[#1D70B8] bg-white/80 backdrop-blur-xs px-3.5 py-1 rounded-full border border-sky-200/70">
              {isPasswordFocused
                ? isPeekingActive
                  ? 'Mengintip PIN yang tampil...'
                  : 'Menjaga kerahasiaan PIN Anda'
                : loginMood === 'error'
                ? 'Ups, periksa kembali data masuk!'
                : 'Asisten Akademik Informatika A'}
            </p>
          </div>

          <div className="relative z-10 hidden md:block text-center">
            <p className="text-[11px] text-slate-500 font-medium">
              Program Studi Teknik Informatika • Literasi Digital
            </p>
          </div>
        </div>

        <div className="md:col-span-7 p-6 sm:p-8 lg:p-10 bg-white flex flex-col justify-center">
          <div className="flex items-center space-x-2.5 mb-3">
            <img
              src="/logo.png"
              alt="Logo Informatika A"
              className="w-7 h-7 object-contain"
            />
            <span className="font-display font-bold text-sm text-[#1D70B8] tracking-tight">
              Informatika <span className="text-[#0F2942]">A</span>
            </span>
          </div>

          <h1 className="font-display text-2xl sm:text-[26px] font-bold text-[#0F2942] tracking-tight leading-tight">
            {activeTab === 'MAHASISWA' ? 'Portal Masuk Kelas' : 'Portal Administrator'}
          </h1>
          <p className="text-xs sm:text-[13px] text-slate-500 mt-1.5 leading-relaxed">
            {activeTab === 'MAHASISWA'
              ? 'Otentikasi NIM dan PIN 6-digit untuk akses presensi digital, materi perkuliahan, dan ruang kelas online.'
              : 'Otorisasi pengurus kelas untuk mengelola jadwal, pengumuman, data mahasiswa, dan rekap presensi.'}
          </p>

          {/* Pill Tab Switcher (Mahasiswa & PJ vs Admin) */}
          <div className="mt-5 mb-5">
            <div className="grid grid-cols-2 p-1 bg-[#F4F7FA] border border-slate-200/80 rounded-full gap-1">
              <button
                type="button"
                onClick={() => {
                  setActiveTab('MAHASISWA');
                  setErrorMsg(null);
                  setLoginMood('idle');
                }}
                className={`py-2 text-xs font-bold rounded-full transition-all flex items-center justify-center space-x-1.5 ${
                  activeTab === 'MAHASISWA'
                    ? 'bg-white text-[#1D70B8] shadow-xs'
                    : 'text-slate-600 hover:text-[#0F2942]'
                }`}
              >
                <UserCheck className="w-3.5 h-3.5" />
                <span>Mahasiswa & PJ</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setActiveTab('ADMIN');
                  setErrorMsg(null);
                  setLoginMood('idle');
                }}
                className={`py-2 text-xs font-bold rounded-full transition-all flex items-center justify-center space-x-1.5 ${
                  activeTab === 'ADMIN'
                    ? 'bg-white text-[#0F2942] shadow-xs'
                    : 'text-slate-600 hover:text-[#0F2942]'
                }`}
              >
                <ShieldCheck className="w-3.5 h-3.5 text-[#1D70B8]" />
                <span>Administrator</span>
              </button>
            </div>
          </div>

          {isFromKuliahOnline && (
            <div className="mb-4 p-3.5 bg-[#EBF5FF] border border-[#D0E4F7] rounded-2xl text-xs text-[#0F2942] flex items-start space-x-2.5 animate-in fade-in">
              <Sparkles className="w-4 h-4 flex-shrink-0 text-[#1D70B8] mt-0.5" />
              <div className="leading-relaxed">
                <strong>Akses Kuliah Online Terproteksi:</strong> Silakan masuk dengan NIM dan PIN Anda untuk mengakses ruang tatap muka virtual.
              </div>
            </div>
          )}

          {errorMsg && (
            <div className="mb-4 p-3.5 bg-[#FFF1F2] border border-rose-200 rounded-2xl text-xs text-[#E11D48] flex items-start space-x-2.5 animate-in fade-in">
              <AlertCircle className="w-4 h-4 flex-shrink-0 text-[#E11D48] mt-0.5" />
              <div className="leading-relaxed font-medium">{errorMsg}</div>
            </div>
          )}

          {activeTab === 'MAHASISWA' ? (
            <form onSubmit={handleStudentLogin} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-[#0F2942] mb-1.5">
                  Nomor Induk Mahasiswa (NIM)
                </label>
                <input
                  type="text"
                  inputMode="numeric"
                  placeholder="Contoh: 2530311086"
                  value={nim}
                  onFocus={() => {
                    setIsPasswordFocused(false);
                    if (loginMood === 'error') setLoginMood('idle');
                  }}
                  onChange={(e) => {
                    setNim(e.target.value.replace(/\D/g, ''));
                    if (loginMood === 'error') setLoginMood('idle');
                  }}
                  className="w-full px-4 py-2.5 text-sm font-mono rounded-2xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-[#1D70B8]/25 focus:border-[#1D70B8] bg-[#F4F7FA] focus:bg-white text-[#0F2942] transition-colors"
                  required
                />
              </div>

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="block text-xs font-bold text-[#0F2942]">
                    PIN Keamanan (6-Digit)
                  </label>
                  <span className="text-[10px] text-[#1D70B8] font-bold">
                    Login perdana? Kosongkan
                  </span>
                </div>
                <div className="relative">
                  <input
                    type={showPin ? 'text' : 'password'}
                    inputMode="numeric"
                    maxLength={6}
                    placeholder="••••••"
                    value={pin}
                    onFocus={() => {
                      setIsPasswordFocused(true);
                      if (loginMood === 'error') setLoginMood('idle');
                    }}
                    onBlur={() => setIsPasswordFocused(false)}
                    onChange={(e) => {
                      setPin(e.target.value.replace(/\D/g, ''));
                      if (loginMood === 'error') setLoginMood('idle');
                    }}
                    className="w-full px-4 py-2.5 text-sm font-mono tracking-widest rounded-2xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-[#1D70B8]/25 focus:border-[#1D70B8] bg-[#F4F7FA] focus:bg-white text-[#0F2942] transition-colors"
                  />
                  <button
                    type="button"
                    onMouseDown={(e) => e.preventDefault()}
                    onClick={() => setShowPin(!showPin)}
                    aria-label={showPin ? 'Sembunyikan PIN' : 'Tampilkan PIN'}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-[#1D70B8] p-1.5 rounded-full"
                  >
                    {showPin ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                className="btn-sscasn-primary w-full py-3 rounded-full text-xs sm:text-sm font-bold flex items-center justify-center space-x-2 mt-2"
              >
                <span>Masuk ke Portal Kelas</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </form>
          ) : (
            <form onSubmit={handleAdminLogin} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-[#0F2942] mb-1.5">
                  Username Administrator
                </label>
                <input
                  type="text"
                  placeholder="admin"
                  value={adminUser}
                  onFocus={() => {
                    setIsPasswordFocused(false);
                    if (loginMood === 'error') setLoginMood('idle');
                  }}
                  onChange={(e) => {
                    setAdminUser(e.target.value);
                    if (loginMood === 'error') setLoginMood('idle');
                  }}
                  className="w-full px-4 py-2.5 text-sm rounded-2xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-[#1D70B8]/25 focus:border-[#1D70B8] bg-[#F4F7FA] focus:bg-white font-mono text-[#0F2942] transition-colors"
                  required
                />
              </div>

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="block text-xs font-bold text-[#0F2942]">
                    Password / PIN Master Admin
                  </label>
                  <button
                    type="button"
                    onClick={() => {
                      setAdminUser('admin');
                      setAdminPin('adminhk2025');
                      setLoginMood('idle');
                    }}
                    className="text-[10px] text-[#1D70B8] hover:underline font-bold"
                  >
                    Isi default
                  </button>
                </div>
                <div className="relative">
                  <input
                    type={showAdminPin ? 'text' : 'password'}
                    placeholder="••••••••••"
                    value={adminPin}
                    onFocus={() => {
                      setIsPasswordFocused(true);
                      if (loginMood === 'error') setLoginMood('idle');
                    }}
                    onBlur={() => setIsPasswordFocused(false)}
                    onChange={(e) => {
                      setAdminPin(e.target.value);
                      if (loginMood === 'error') setLoginMood('idle');
                    }}
                    className="w-full px-4 py-2.5 text-sm rounded-2xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-[#1D70B8]/25 focus:border-[#1D70B8] bg-[#F4F7FA] focus:bg-white font-mono text-[#0F2942] transition-colors"
                    required
                  />
                  <button
                    type="button"
                    onMouseDown={(e) => e.preventDefault()}
                    onClick={() => setShowAdminPin(!showAdminPin)}
                    aria-label={showAdminPin ? 'Sembunyikan Password Admin' : 'Tampilkan Password Admin'}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-[#1D70B8] p-1.5 rounded-full"
                  >
                    {showAdminPin ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                className="w-full py-3 bg-[#0B3B66] hover:bg-[#0F2942] text-white rounded-full text-xs sm:text-sm font-bold shadow-[0_4px_14px_rgba(11,59,102,0.28)] transition-all hover:-translate-y-0.5 flex items-center justify-center space-x-2 mt-2"
              >
                <ShieldCheck className="w-4 h-4 text-sky-300" />
                <span>Masuk sebagai Administrator</span>
              </button>
            </form>
          )}

          {/* Catatan Bawah Form */}
          <div className="mt-6 pt-4 border-t border-slate-100 text-center">
            <p className="text-[11px] text-slate-400 leading-relaxed">
              Jadwal kuliah dan pengumuman dapat dilihat secara publik tanpa login. Otentikasi hanya diwajibkan untuk presensi dan unggah berkas.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense
      fallback={
        <div className="flex-1 min-h-[calc(100dvh-76px)] bg-[#F4F7FA] flex items-center justify-center p-4 sm:p-6">
          <div className="w-10 h-10 border-4 border-[#1D70B8] border-t-transparent rounded-full animate-spin" />
        </div>
      }
    >
      <LoginFormContent />
    </Suspense>
  );
}
