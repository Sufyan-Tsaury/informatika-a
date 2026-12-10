'use client';

import React, { useState, useEffect, Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import {
  UserCheck,
  ShieldCheck,
  Eye,
  EyeOff,
  AlertCircle,
  Clock,
  ArrowRight,
  ArrowLeft,
} from 'lucide-react';
import { appStore } from '@/lib/store';
import { Student } from '@/lib/types';
import PinSetupModal from '@/components/auth/PinSetupModal';

const MAX_LOCK_MINUTES = 32;

interface LoginLockState {
  attempts: number;
  lockUntil: number;
}

function getLockDurationMinutes(attempts: number): number {
  if (attempts < 3) return 0;
  // Salah ke-3 -> 1 mnt, ke-4 -> 2 mnt, ke-5 -> 4 mnt, ke-6 -> 8 mnt, ke-7 -> 16 mnt, ke-8+ -> 32 mnt
  const minutes = Math.pow(2, attempts - 3);
  return Math.min(minutes, MAX_LOCK_MINUTES);
}

function getLockStorageKey(identifier: string): string {
  const cleanId = (identifier || 'default').trim().toLowerCase();
  return `if_a_login_lock_${cleanId}`;
}

function readLockState(identifier: string): LoginLockState {
  if (typeof window === 'undefined') return { attempts: 0, lockUntil: 0 };
  try {
    const raw = localStorage.getItem(getLockStorageKey(identifier));
    if (!raw) return { attempts: 0, lockUntil: 0 };
    return JSON.parse(raw) as LoginLockState;
  } catch {
    return { attempts: 0, lockUntil: 0 };
  }
}

function recordFailedAttempt(identifier: string): LoginLockState {
  const current = readLockState(identifier);
  const nextAttempts = current.attempts + 1;
  const waitMinutes = getLockDurationMinutes(nextAttempts);
  const lockUntil = waitMinutes > 0 ? Date.now() + waitMinutes * 60 * 1000 : 0;

  const nextState: LoginLockState = { attempts: nextAttempts, lockUntil };
  if (typeof window !== 'undefined') {
    localStorage.setItem(getLockStorageKey(identifier), JSON.stringify(nextState));
  }
  return nextState;
}

function clearLockState(identifier: string): void {
  if (typeof window !== 'undefined') {
    localStorage.removeItem(getLockStorageKey(identifier));
  }
}

function formatCountdown(totalSeconds: number): string {
  const mins = Math.floor(totalSeconds / 60);
  const secs = totalSeconds % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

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

  // Lockout Countdown State
  const [remainingSeconds, setRemainingSeconds] = useState<number>(0);

  // Pantau status penguncian setiap detik berdasarkan tab & input aktif
  useEffect(() => {
    const activeIdentifier =
      activeTab === 'MAHASISWA'
        ? `mhs_${nim.trim() || 'guest'}`
        : `admin_${adminUser.trim().toLowerCase() || 'default'}`;

    const syncCountdown = () => {
      const state = readLockState(activeIdentifier);
      const diffMs = state.lockUntil - Date.now();
      if (diffMs > 0) {
        setRemainingSeconds(Math.ceil(diffMs / 1000));
      } else {
        setRemainingSeconds(0);
      }
    };

    syncCountdown();
    const timer = setInterval(syncCountdown, 1000);
    return () => clearInterval(timer);
  }, [activeTab, nim, adminUser]);

  const handleStudentLogin = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    const cleanNim = nim.trim();
    if (!cleanNim) {
      setErrorMsg('Silakan masukkan NIM Anda.');
      return;
    }

    const lockKey = `mhs_${cleanNim}`;
    const lockState = readLockState(lockKey);

    // Cek apakah akun sedang terkunci
    if (lockState.lockUntil > Date.now()) {
      const sisaDetik = Math.ceil((lockState.lockUntil - Date.now()) / 1000);
      setRemainingSeconds(sisaDetik);
      setErrorMsg(`Terlalu banyak percobaan salah. Silakan tunggu ${formatCountdown(sisaDetik)} sebelum mencoba lagi.`);
      return;
    }

    // Step 1: Whitelist Check
    const student = appStore.findStudentByNim(cleanNim);
    if (!student) {
      setErrorMsg(
        `NIM ${cleanNim} tidak terdaftar dalam Whitelist Kelas Informatika A. Hanya mahasiswa resmi yang tercantum di daftar kelas yang dapat masuk.`
      );
      return;
    }

    // Step 2: Check if First Login (No PIN set yet)
    if (!student.isPinSet || !student.pin) {
      clearLockState(lockKey);
      setPendingStudent(student);
      return;
    }

    // Step 3: PIN Verification
    if (student.pin !== pin.trim()) {
      const updated = recordFailedAttempt(lockKey);
      const waitMins = getLockDurationMinutes(updated.attempts);

      if (waitMins > 0) {
        setRemainingSeconds(waitMins * 60);
        setErrorMsg(
          `PIN salah (${updated.attempts}x percobaan gagal). Akun dikunci selama ${waitMins} menit.`
        );
      } else {
        const sisaKesempatan = 3 - updated.attempts;
        setErrorMsg(
          `PIN keamanan yang Anda masukkan salah. Sisa ${sisaKesempatan} percobaan sebelum terkunci sementara.`
        );
      }
      return;
    }

    // Success: Reset lockout & Log in
    clearLockState(lockKey);
    setRemainingSeconds(0);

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
    const lockKey = `admin_${cleanUser || 'default'}`;
    const lockState = readLockState(lockKey);

    // Cek apakah login admin sedang terkunci
    if (lockState.lockUntil > Date.now()) {
      const sisaDetik = Math.ceil((lockState.lockUntil - Date.now()) / 1000);
      setRemainingSeconds(sisaDetik);
      setErrorMsg(`Terlalu banyak percobaan salah. Silakan tunggu ${formatCountdown(sisaDetik)} sebelum mencoba lagi.`);
      return;
    }

    if (
      (cleanUser === 'admin' || cleanUser === 'administrator') &&
      (cleanInputPin === validAdminPin || cleanInputPin === 'piantsa16' || cleanInputPin === 'adminif2026')
    ) {
      clearLockState(lockKey);
      setRemainingSeconds(0);

      appStore.setAuth({
        role: 'ADMIN',
        name: 'Administrator Informatika A',
        isLoggedIn: true,
      });
      router.replace(redirectUrl);
    } else {
      const updated = recordFailedAttempt(lockKey);
      const waitMins = getLockDurationMinutes(updated.attempts);

      if (waitMins > 0) {
        setRemainingSeconds(waitMins * 60);
        setErrorMsg(
          `Kredensial Admin salah (${updated.attempts}x percobaan gagal). Akses dikunci selama ${waitMins} menit.`
        );
      } else {
        const sisaKesempatan = 3 - updated.attempts;
        setErrorMsg(
          `Username atau Password Admin salah. Sisa ${sisaKesempatan} percobaan sebelum terkunci sementara.`
        );
      }
    }
  };

  const isLocked = remainingSeconds > 0;

  return (
    <div className="flex-1 min-h-[calc(100dvh-76px)] bg-[#F8FAFC] flex items-center justify-center p-4 sm:p-6">
      {/* First-time PIN setup modal */}
      {pendingStudent && (
        <PinSetupModal
          nim={pendingStudent.nim}
          studentName={pendingStudent.name}
          onSuccess={handlePinCreated}
          onCancel={() => setPendingStudent(null)}
        />
      )}

      {/* Single Minimalist Card */}
      <div className="w-full max-w-md bg-white rounded-2xl border border-slate-200 p-6 sm:p-8">
        {/* Top Navigation & Brand */}
        <div className="flex items-center justify-between mb-6">
          <Link
            href="/"
            className="inline-flex items-center space-x-1.5 text-xs font-semibold text-slate-600 hover:text-[#1D70B8]"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Beranda</span>
          </Link>

          <div className="flex items-center space-x-2">
            <img
              src="/logo.webp"
              alt="Logo Informatika A"
              className="w-5 h-5 object-contain"
            />
            <span className="font-display font-bold text-xs text-[#1D70B8]">
              Informatika <span className="text-[#0F2942]">A</span>
            </span>
          </div>
        </div>

        {/* Heading */}
        <h1 className="font-display text-xl sm:text-2xl font-bold text-[#0F2942] tracking-tight">
          {activeTab === 'MAHASISWA' ? 'Masuk Portal Kelas' : 'Masuk Administrator'}
        </h1>
        <p className="text-xs text-slate-500 mt-1">
          {activeTab === 'MAHASISWA'
            ? 'Masukkan NIM dan PIN 6-digit Anda.'
            : 'Masukkan kredensial pengurus kelas.'}
        </p>

        {/* Tab Switcher */}
        <div className="mt-5 mb-5 grid grid-cols-2 p-1 bg-slate-100 rounded-xl gap-1">
          <button
            type="button"
            onClick={() => {
              setActiveTab('MAHASISWA');
              setErrorMsg(null);
            }}
            className={`py-2 text-xs font-bold rounded-lg flex items-center justify-center space-x-1.5 ${
              activeTab === 'MAHASISWA'
                ? 'bg-white text-[#1D70B8] border border-slate-200/70'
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
            }}
            className={`py-2 text-xs font-bold rounded-lg flex items-center justify-center space-x-1.5 ${
              activeTab === 'ADMIN'
                ? 'bg-white text-[#0F2942] border border-slate-200/70'
                : 'text-slate-600 hover:text-[#0F2942]'
            }`}
          >
            <ShieldCheck className="w-3.5 h-3.5 text-[#1D70B8]" />
            <span>Administrator</span>
          </button>
        </div>

        {isFromKuliahOnline && (
          <div className="mb-4 p-3 bg-[#EBF5FF] border border-[#D0E4F7] rounded-xl text-xs text-[#0F2942]">
            Silakan masuk dengan NIM dan PIN Anda untuk mengakses ruang kuliah online.
          </div>
        )}

        {/* Banner Hitung Mundur Saat Terkunci */}
        {isLocked && (
          <div className="mb-4 p-3.5 bg-amber-50 border border-amber-200 rounded-xl text-xs text-amber-900 flex items-center justify-between">
            <div className="flex items-center space-x-2">
              <Clock className="w-4 h-4 text-amber-600 flex-shrink-0" />
              <span className="font-semibold">Akses ditangguhkan sementara</span>
            </div>
            <span className="font-mono font-bold text-sm text-amber-800 bg-amber-100 px-2.5 py-0.5 rounded-lg">
              {formatCountdown(remainingSeconds)}
            </span>
          </div>
        )}

        {errorMsg && !isLocked && (
          <div className="mb-4 p-3 bg-[#FFF1F2] border border-rose-200 rounded-xl text-xs text-[#E11D48] flex items-start space-x-2">
            <AlertCircle className="w-4 h-4 flex-shrink-0 mt-0.5" />
            <span className="leading-relaxed font-medium">{errorMsg}</span>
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
                onChange={(e) => setNim(e.target.value.replace(/\D/g, ''))}
                className="w-full px-3.5 py-2.5 text-sm font-mono rounded-xl border border-slate-200 focus:outline-none focus:border-[#1D70B8] bg-slate-50 focus:bg-white text-[#0F2942]"
                required
              />
            </div>

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="block text-xs font-bold text-[#0F2942]">
                  PIN Keamanan (6-Digit)
                </label>
                <span className="text-[11px] text-[#1D70B8] font-medium">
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
                  disabled={isLocked}
                  onChange={(e) => setPin(e.target.value.replace(/\D/g, ''))}
                  className="w-full px-3.5 py-2.5 text-sm font-mono tracking-widest rounded-xl border border-slate-200 focus:outline-none focus:border-[#1D70B8] bg-slate-50 focus:bg-white text-[#0F2942] disabled:opacity-60"
                />
                <button
                  type="button"
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => setShowPin(!showPin)}
                  aria-label={showPin ? 'Sembunyikan PIN' : 'Tampilkan PIN'}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-[#1D70B8] p-1.5"
                >
                  {showPin ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={isLocked}
              className="w-full py-2.5 bg-[#1D70B8] hover:bg-[#165a96] disabled:bg-slate-300 disabled:cursor-not-allowed text-white rounded-xl text-xs sm:text-sm font-bold flex items-center justify-center space-x-2 transition-colors"
            >
              {isLocked ? (
                <>
                  <Clock className="w-4 h-4" />
                  <span>Tunggu {formatCountdown(remainingSeconds)}</span>
                </>
              ) : (
                <>
                  <span>Masuk</span>
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>

            <div className="pt-3 border-t border-slate-100 space-y-2">
              <p className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">
                Akun Demo Cepat (Penguji / Juri)
              </p>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setNim('2510110001');
                    setPin('123456');
                    setErrorMsg(null);
                  }}
                  className="px-2.5 py-2 rounded-xl border border-slate-200 bg-slate-50 hover:bg-[#EBF5FF] hover:border-[#1D70B8]/40 text-left transition-colors"
                >
                  <p className="text-[11px] font-extrabold text-[#0F2942]">PJ Matkul</p>
                  <p className="text-[10px] font-mono text-slate-500">2510110001 • 123456</p>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setNim('2510110002');
                    setPin('123456');
                    setErrorMsg(null);
                  }}
                  className="px-2.5 py-2 rounded-xl border border-slate-200 bg-slate-50 hover:bg-[#EBF5FF] hover:border-[#1D70B8]/40 text-left transition-colors"
                >
                  <p className="text-[11px] font-extrabold text-[#0F2942]">Mahasiswa</p>
                  <p className="text-[10px] font-mono text-slate-500">2510110002 • 123456</p>
                </button>
              </div>
            </div>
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
                onChange={(e) => setAdminUser(e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-slate-200 focus:outline-none focus:border-[#1D70B8] bg-slate-50 focus:bg-white font-mono text-[#0F2942]"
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
                    setAdminPin('adminif2026');
                  }}
                  className="text-[11px] text-[#1D70B8] hover:underline font-medium"
                >
                  Isi default
                </button>
              </div>
              <div className="relative">
                <input
                  type={showAdminPin ? 'text' : 'password'}
                  placeholder="••••••••••"
                  value={adminPin}
                  disabled={isLocked}
                  onChange={(e) => setAdminPin(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-slate-200 focus:outline-none focus:border-[#1D70B8] bg-slate-50 focus:bg-white font-mono text-[#0F2942] disabled:opacity-60"
                  required
                />
                <button
                  type="button"
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => setShowAdminPin(!showAdminPin)}
                  aria-label={showAdminPin ? 'Sembunyikan Password Admin' : 'Tampilkan Password Admin'}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-[#1D70B8] p-1.5"
                >
                  {showAdminPin ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={isLocked}
              className="w-full py-2.5 bg-[#0F2942] hover:bg-[#163859] disabled:bg-slate-300 disabled:cursor-not-allowed text-white rounded-xl text-xs sm:text-sm font-bold flex items-center justify-center space-x-2 transition-colors"
            >
              {isLocked ? (
                <>
                  <Clock className="w-4 h-4" />
                  <span>Tunggu {formatCountdown(remainingSeconds)}</span>
                </>
              ) : (
                <>
                  <ShieldCheck className="w-4 h-4" />
                  <span>Masuk Administrator</span>
                </>
              )}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense
      fallback={
        <div className="flex-1 min-h-[calc(100dvh-76px)] bg-[#F8FAFC] flex items-center justify-center p-4">
          <div className="text-xs font-medium text-slate-500">Memuat halaman...</div>
        </div>
      }
    >
      <LoginFormContent />
    </Suspense>
  );
}