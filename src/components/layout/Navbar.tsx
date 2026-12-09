'use client';

import React, { useState, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { appStore } from '@/lib/store';
import { AuthSession, Course, Student } from '@/lib/types';
import ModalDialog from '@/components/common/ModalDialog';
import {
  CalendarDays,
  LogIn,
  LogOut,
  Menu,
  ShieldCheck,
  X,
  ClipboardCheck,
  Home,
  Bell,
  ChevronRight,
  Settings,
  KeyRound,
  CheckCircle2,
  AlertCircle,
  User,
  BookOpen,
  Users,
  GraduationCap,
} from 'lucide-react';

const NAV_SECTIONS = [
  { id: 'beranda', label: 'Beranda' },
  { id: 'jadwal', label: 'Jadwal Kuliah' },
  { id: 'matakuliah', label: 'Materi & Tugas' },
  { id: 'jadwal-seminggu', label: 'Jadwal Seminggu' },
  { id: 'pengumuman', label: 'Pengumuman' },
  { id: 'mahasiswa-kelas', label: 'Mahasiswa' },
];

type NavVisualPhase = 'TOP_TRANSPARENT' | 'HERO_BLUR' | 'SOLID_WHITE';

export default function Navbar() {
  const [mounted, setMounted] = useState(false);
  const [auth, setAuth] = useState<AuthSession | null>(null);
  const [students, setStudents] = useState<Student[]>([]);
  const [activeSemester, setActiveSemester] = useState<number>(3);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [hasPjRole, setHasPjRole] = useState(false);
  const [navPhase, setNavPhase] = useState<NavVisualPhase>('TOP_TRANSPARENT');

  const navRef = useRef<HTMLElement | null>(null);
  const lastPhaseRef = useRef<NavVisualPhase>('TOP_TRANSPARENT');

  // Active nav section state (Hanya berubah saat diklik atau saat pindah halaman)
  const [activeSection, setActiveSection] = useState<string>('beranda');

  // Settings & Nickname State
  const [showSettingsModal, setShowSettingsModal] = useState(false);
  const [settingsTab, setSettingsTab] = useState<'NICKNAME' | 'PIN'>('NICKNAME');
  const [nicknameInput, setNicknameInput] = useState('');
  const [oldPinInput, setOldPinInput] = useState('');
  const [newPinInput, setNewPinInput] = useState('');
  const [confirmPinInput, setConfirmPinInput] = useState('');
  const [settingsNotice, setSettingsNotice] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [displayedNickname, setDisplayedNickname] = useState('');
  const pathname = usePathname();
  const router = useRouter();

  useEffect(() => {
    setMounted(true);
  }, []);

  // Sinkronkan activeSection hanya saat rute halaman berubah (bukan saat scroll)
  useEffect(() => {
    if (pathname !== '/') {
      setActiveSection('');
    } else if (!activeSection) {
      setActiveSection('beranda');
    }
  }, [pathname]);

  // Transisi latar belakang Top Navbar saja (Tanpa memicu update bottom bar saat scroll)
  useEffect(() => {
    let ticking = false;

    const evaluateNavbarPhase = () => {
      ticking = false;

      if (pathname !== '/') {
        if (lastPhaseRef.current !== 'SOLID_WHITE') {
          lastPhaseRef.current = 'SOLID_WHITE';
          setNavPhase('SOLID_WHITE');
        }
        return;
      }

      const heroEl = document.getElementById('hero-section');
      const navHeight = navRef.current?.offsetHeight || 72;
      const scrollY = window.scrollY;

      let nextPhase: NavVisualPhase = 'TOP_TRANSPARENT';
      if (heroEl) {
        const heroBottom = heroEl.getBoundingClientRect().bottom;
        if (heroBottom <= navHeight) {
          nextPhase = 'SOLID_WHITE';
        } else if (scrollY > 20) {
          nextPhase = 'HERO_BLUR';
        }
      } else if (scrollY > 20) {
        nextPhase = 'SOLID_WHITE';
      }

      if (nextPhase !== lastPhaseRef.current) {
        lastPhaseRef.current = nextPhase;
        setNavPhase(nextPhase);
      }
    };

    const onScroll = () => {
      if (!ticking) {
        window.requestAnimationFrame(evaluateNavbarPhase);
        ticking = true;
      }
    };

    evaluateNavbarPhase();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
    };
  }, [pathname]);

  useEffect(() => {
    const checkAuth = () => {
      const currentAuth = appStore.getAuth();
      setAuth(currentAuth);
      const allCourses: Course[] = appStore.getCourses();
      setStudents(appStore.getStudents());
      setActiveSemester(appStore.getActiveSemester());

      if (currentAuth?.nim) {
        const cleanUserNim = (currentAuth.nim || '').trim();
        const isPj = (allCourses || []).some((c) =>
          Array.isArray(c?.pjNims) && c.pjNims.some((pNim) => (pNim || '').trim() === cleanUserNim)
        );
        setHasPjRole(isPj);
        const nick = appStore.getStudentNickname(cleanUserNim);
        const defaultNick = (currentAuth.name || 'User').split(' ')[0];
        setDisplayedNickname(nick || defaultNick);
        if (!nicknameInput) setNicknameInput(nick || defaultNick);
      } else if (currentAuth) {
        setHasPjRole(false);
        setDisplayedNickname('Admin');
        if (!nicknameInput) setNicknameInput('Admin');
      } else {
        setHasPjRole(false);
        setDisplayedNickname('');
      }
    };

    checkAuth();
    const unsubscribe = appStore.subscribe(checkAuth);
    return () => unsubscribe();
  }, [pathname]);

  const scrollToSection = (sectionId: string) => {
    setIsMobileMenuOpen(false);
    setActiveSection(sectionId);

    if (pathname !== '/') {
      router.push(sectionId === 'beranda' ? '/' : `/#${sectionId}`);
      return;
    }

    if (sectionId === 'beranda') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    const target = document.getElementById(sectionId);
    if (target) {
      target.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const handleSaveNickname = (e: React.FormEvent) => {
    e.preventDefault();
    if (!auth || !auth.nim) return;
    const cleanNick = nicknameInput.trim();
    if (!cleanNick) {
      setSettingsNotice({ type: 'error', text: 'Nama panggilan tidak boleh kosong.' });
      return;
    }
    appStore.setStudentNickname(auth.nim, cleanNick);
    setDisplayedNickname(cleanNick);
    setSettingsNotice({ type: 'success', text: `Nama panggilan berhasil diubah menjadi "${cleanNick}"!` });
    setTimeout(() => {
      setSettingsNotice(null);
    }, 2000);
  };

  const handleSavePin = (e: React.FormEvent) => {
    e.preventDefault();
    if (!auth || !auth.nim) return;
    const student = students.find((s) => (s.nim || '').trim() === (auth.nim || '').trim());
    if (student?.pin && oldPinInput.trim() !== student.pin.trim()) {
      setSettingsNotice({ type: 'error', text: 'PIN lama yang Anda masukkan salah.' });
      return;
    }
    if (!/^\d{6}$/.test(newPinInput.trim())) {
      setSettingsNotice({ type: 'error', text: 'PIN baru harus tepat 6 digit angka.' });
      return;
    }
    if (newPinInput.trim() !== confirmPinInput.trim()) {
      setSettingsNotice({ type: 'error', text: 'Konfirmasi PIN baru tidak cocok.' });
      return;
    }

    appStore.setStudentPin(auth.nim, newPinInput.trim());
    setSettingsNotice({ type: 'success', text: 'PIN keamanan 6 digit berhasil diperbarui!' });
    setOldPinInput('');
    setNewPinInput('');
    setConfirmPinInput('');
    setTimeout(() => {
      setSettingsNotice(null);
    }, 2000);
  };

  const handleLogout = () => {
    appStore.setAuth(null);
    setAuth(null);
    router.replace('/');
  };

  if (pathname?.startsWith('/admin')) {
    return null;
  }

  const isHeroTheme = pathname === '/' && navPhase !== 'SOLID_WHITE';

  const navContainerClass =
    navPhase === 'TOP_TRANSPARENT' && pathname === '/'
      ? 'bg-transparent border-b border-transparent'
      : navPhase === 'HERO_BLUR' && pathname === '/'
      ? 'bg-[#092B4E]/85 backdrop-blur-md border-b border-white/15 shadow-[0_8px_24px_rgba(7,26,48,0.18)]'
      : 'bg-white/95 backdrop-blur-md border-b border-slate-200/80 shadow-[0_9px_27px_rgba(15,41,66,0.045)]';

  const portalButtonClass = `inline-flex items-center justify-center space-x-1.5 px-5 py-2.5 rounded-full text-xs font-bold whitespace-nowrap transition-all duration-200 hover:-translate-y-0.5 outline-none focus:outline-none ${
    isHeroTheme
      ? 'bg-white text-[#1D70B8] hover:bg-sky-50 shadow-[0_4px_14px_rgba(0,0,0,0.12)]'
      : 'bg-[#1D70B8] text-white hover:bg-[#155996] shadow-[0_4px_14px_rgba(29,112,184,0.28)]'
  }`;

  const iconActionClass = `w-9 h-9 rounded-full border flex items-center justify-center shrink-0 transition-colors outline-none focus:outline-none ${
    isHeroTheme
      ? 'border-white/25 text-white hover:bg-white/10'
      : 'border-slate-200 text-slate-600 hover:text-[#1D70B8] hover:border-[#1D70B8]/40 hover:bg-sky-50/50'
  }`;

  const getActiveBottomIndex = () => {
    if (pathname === '/') {
      if (activeSection === 'jadwal' || activeSection === 'jadwal-seminggu') return 1;
      if (activeSection === 'matakuliah') return 2;
      if (activeSection === 'pengumuman' || activeSection === 'mahasiswa-kelas') return 3;
      return 0;
    }
    if (pathname.startsWith('/pj') || pathname.startsWith('/admin') || pathname.startsWith('/mahasiswa')) {
      return 4;
    }
    return 0;
  };

  const activeBottomIndex = getActiveBottomIndex();

  const bottomNavItems = [
    {
      key: 'beranda',
      label: 'Beranda',
      icon: Home,
      onClick: () => scrollToSection('beranda'),
    },
    {
      key: 'jadwal',
      label: 'Jadwal',
      icon: CalendarDays,
      onClick: () => scrollToSection('jadwal-seminggu'),
    },
    {
      key: 'materi',
      label: 'Materi',
      icon: BookOpen,
      onClick: () => scrollToSection('matakuliah'),
    },
    {
      key: 'info',
      label: 'Info',
      icon: Bell,
      onClick: () => scrollToSection('pengumuman'),
    },
    {
      key: 'akun',
      label: auth
        ? auth.role === 'ADMIN'
          ? 'Admin'
          : hasPjRole
          ? 'Portal PJ'
          : 'Profil'
        : 'Masuk',
      icon: auth
        ? auth.role === 'ADMIN'
          ? ShieldCheck
          : hasPjRole
          ? ClipboardCheck
          : User
        : LogIn,
      onClick: () => {
        if (!auth) {
          router.push('/login');
        } else if (auth.role === 'ADMIN') {
          router.push('/admin');
        } else if (hasPjRole) {
          router.push('/pj');
        } else {
          setShowSettingsModal(true);
        }
      },
    },
  ];

  return (
    <header ref={navRef} className="sticky top-0 z-40 no-print">
      <nav
        className={`transition-colors duration-200 ${navContainerClass}`}
        aria-label="Utama"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16 sm:h-[76px] gap-4">
            {/* Kiri: Brand Logo & Title */}
            <button
              type="button"
              onClick={() => scrollToSection('beranda')}
              className="flex items-center space-x-3 group flex-shrink-0 text-left whitespace-nowrap outline-none focus:outline-none"
            >
              <img
                src="/logo.webp"
                alt="Logo Informatika A"
                className="w-9 h-9 sm:w-10 sm:h-10 object-contain group-hover:scale-105 transition-transform flex-shrink-0"
              />
              <div>
                <span
                  className={`font-display block font-bold text-base sm:text-[18px] tracking-tight leading-none transition-colors ${
                    isHeroTheme
                      ? 'text-white group-hover:text-sky-200'
                      : 'text-[#0F2942] group-hover:text-[#1D70B8]'
                  }`}
                >
                  Informatika A
                </span>
                <p
                  className={`text-[10px] sm:text-[11px] uppercase tracking-[0.08em] font-semibold mt-1 line-clamp-1 transition-colors ${
                    isHeroTheme ? 'text-sky-200/85' : 'text-slate-400'
                  }`}
                >
                  Teknik Informatika
                </p>
              </div>
            </button>

            {/* Tengah: Menu Navigasi Desktop */}
            <div className="hidden lg:flex items-center space-x-5 xl:space-x-7">
              {NAV_SECTIONS.map((item) => {
                const isActive = pathname === '/' && activeSection === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => scrollToSection(item.id)}
                    className={`relative py-1.5 text-[13.5px] whitespace-nowrap transition-colors outline-none focus:outline-none ${
                      isHeroTheme
                        ? isActive
                          ? 'text-white font-bold'
                          : 'text-sky-100/85 hover:text-white font-medium'
                        : isActive
                        ? 'text-[#0F2942] font-bold'
                        : 'text-slate-500 hover:text-[#0F2942] font-medium'
                    }`}
                  >
                    <span>{item.label}</span>
                    {isActive && (
                      <span
                        className={`absolute left-0 right-0 -bottom-0.5 h-[2.5px] rounded-full ${
                          isHeroTheme ? 'bg-[#7DD3FC]' : 'bg-[#1D70B8]'
                        }`}
                      />
                    )}
                  </button>
                );
              })}
            </div>

            {/* Kanan: Semester + Tombol Portal Sinkron + Akun */}
            <div className="hidden md:flex items-center space-x-3.5 flex-shrink-0">
              <div
                className={`hidden 2xl:flex items-center space-x-2.5 pr-3.5 border-r whitespace-nowrap ${
                  isHeroTheme ? 'border-white/20' : 'border-slate-200/80'
                }`}
              >
                <GraduationCap
                  className={`w-4 h-4 shrink-0 ${
                    isHeroTheme ? 'text-sky-200' : 'text-[#1D70B8]'
                  }`}
                />
                <div className="leading-tight">
                  <span
                    className={`block text-[10px] uppercase tracking-[0.06em] font-semibold ${
                      isHeroTheme ? 'text-sky-200/80' : 'text-slate-400'
                    }`}
                  >
                    Tahun Akademik
                  </span>
                  <span
                    className={`block text-xs font-bold ${
                      isHeroTheme ? 'text-white' : 'text-[#0F2942]'
                    }`}
                  >
                    Semester {activeSemester} ({activeSemester % 2 === 1 ? 'Ganjil' : 'Genap'})
                  </span>
                </div>
              </div>

              {auth ? (
                <div className="flex items-center space-x-2.5 whitespace-nowrap">
                  {auth.role === 'ADMIN' && (
                    <Link href="/admin" className={portalButtonClass}>
                      <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
                      <span>Portal Admin</span>
                    </Link>
                  )}

                  {auth.role !== 'ADMIN' && hasPjRole && (
                    <Link href="/pj" className={portalButtonClass}>
                      <ClipboardCheck className="w-3.5 h-3.5 shrink-0" />
                      <span>Portal PJ</span>
                    </Link>
                  )}

                  <div
                    className={`flex items-center space-x-2 ${
                      auth.role === 'ADMIN' || hasPjRole
                        ? `pl-2.5 border-l ${isHeroTheme ? 'border-white/20' : 'border-slate-200'}`
                        : ''
                    }`}
                  >
                    <div className="text-right mr-1">
                      <div
                        className={`text-xs font-bold leading-tight max-w-[130px] truncate ${
                          isHeroTheme ? 'text-white' : 'text-[#0F2942]'
                        }`}
                        title={auth.name}
                      >
                        {displayedNickname || auth.name}
                      </div>
                      <div
                        className={`text-[10px] font-mono leading-none mt-0.5 ${
                          isHeroTheme ? 'text-sky-200/80' : 'text-slate-400'
                        }`}
                      >
                        {auth.nim ? auth.nim : 'SUPERADMIN'}
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => setShowSettingsModal(true)}
                      title="Pengaturan Akun"
                      aria-label="Pengaturan Akun"
                      className={iconActionClass}
                    >
                      <Settings className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={handleLogout}
                      title="Keluar / Logout"
                      aria-label="Keluar dari akun"
                      className={`w-9 h-9 rounded-full border flex items-center justify-center transition-colors shrink-0 outline-none focus:outline-none ${
                        isHeroTheme
                          ? 'border-white/25 text-white hover:bg-rose-500/25 hover:border-rose-300'
                          : 'border-slate-200 text-slate-600 hover:text-rose-600 hover:border-rose-200 hover:bg-rose-50'
                      }`}
                    >
                      <LogOut className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ) : (
                <Link href="/login" className={portalButtonClass}>
                  <LogIn className="w-3.5 h-3.5 shrink-0" />
                  <span>Masuk Portal</span>
                </Link>
              )}
            </div>

            {/* Mobile Topbar Right */}
            <div className="flex lg:hidden items-center space-x-2.5">
              {auth && (
                <button
                  type="button"
                  onClick={() => setShowSettingsModal(true)}
                  title="Atur Nama Panggilan"
                  className={`md:hidden text-xs font-bold px-2.5 py-1.5 rounded-full whitespace-nowrap transition-colors outline-none focus:outline-none ${
                    isHeroTheme
                      ? 'text-white hover:bg-white/10'
                      : 'text-[#1D70B8] hover:bg-sky-50'
                  }`}
                >
                  {displayedNickname || (auth.name || 'User').split(' ')[0]}
                </button>
              )}
              <button
                type="button"
                onClick={() => setIsMobileMenuOpen(true)}
                className={iconActionClass}
                aria-label="Buka Menu Navigasi"
                title="Buka Menu"
              >
                <Menu className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>

        {/* DOCKED CURVED BOTTOM NAVIGATION BAR (DIAM SAAT SCROLL, PINDAH HANYA SAAT DIKLIK) */}
        {mounted && !pathname?.startsWith('/login') && createPortal(
          <nav
            aria-label="Navigasi Bawah Mobile"
            className="md:hidden fixed bottom-0 inset-x-0 z-40 w-full no-print transform-gpu bg-white/95 backdrop-blur-md border-t border-slate-200/90 rounded-t-[24px] rounded-b-none shadow-[0_-6px_24px_rgba(15,41,66,0.08)] pb-[env(safe-area-inset-bottom)]"
          >
            <div className="relative w-full max-w-lg mx-auto h-[66px]">
              {/* Indikator Lingkaran Biru Aktif */}
              <div
                className="absolute top-0 bottom-0 w-1/5 transition-transform duration-300 ease-out pointer-events-none flex justify-center"
                style={{ transform: `translateX(${activeBottomIndex * 100}%)` }}
              >
                <div className="relative -top-5 w-16 h-16 rounded-full bg-white shadow-[0_-6px_14px_rgba(15,41,66,0.06)] flex items-center justify-center">
                  <div className="w-12 h-12 rounded-full bg-gradient-to-br from-[#2B7CE9] to-[#1D70B8] shadow-[0_6px_14px_rgba(29,112,184,0.38)] flex items-center justify-center text-white">
                    {React.createElement(bottomNavItems[activeBottomIndex].icon, {
                      className: 'w-5 h-5 stroke-[2.2]',
                    })}
                  </div>
                </div>
              </div>

              {/* 5 Tombol Menu Bawah */}
              <div className="relative z-10 grid grid-cols-5 h-full">
                {bottomNavItems.map((item, idx) => {
                  const IconComp = item.icon;
                  const isActive = idx === activeBottomIndex;
                  return (
                    <button
                      key={item.key}
                      type="button"
                      onClick={item.onClick}
                      className="flex flex-col items-center justify-end pb-2.5 outline-none focus:outline-none select-none [-webkit-tap-highlight-color:transparent]"
                    >
                      <div
                        className={`mb-1 transition-all duration-200 ${
                          isActive
                            ? 'opacity-0 -translate-y-3 scale-75'
                            : 'opacity-100 translate-y-0 scale-100 text-slate-400'
                        }`}
                      >
                        <IconComp className="w-5 h-5 stroke-[1.9]" />
                      </div>

                      <span
                        className={`text-[10px] tracking-tight transition-colors ${
                          isActive
                            ? 'font-extrabold text-[#0F2942]'
                            : 'font-medium text-slate-400'
                        }`}
                      >
                        {item.label}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          </nav>,
          document.body
        )}

        {/* Mobile / Tablet Side Drawer */}
        {mounted && isMobileMenuOpen && createPortal(
          <div className="fixed inset-0 z-[99999] lg:hidden flex justify-end">
            <div
              className="fixed inset-0 bg-[#0F2942]/50 backdrop-blur-xs transition-opacity animate-in fade-in duration-200"
              onClick={() => setIsMobileMenuOpen(false)}
            />

            <div
              data-lenis-prevent
              className="relative z-10 w-72 sm:w-80 max-w-[84vw] h-full bg-[#F4F7FA] shadow-2xl rounded-l-[24px] p-5 flex flex-col justify-between overflow-y-auto animate-in slide-in-from-right duration-200 border-l border-slate-200"
            >
              <div>
                <div className="flex items-center justify-between pb-3.5 border-b border-slate-200">
                  <div className="flex items-center space-x-2.5">
                    <img src="/logo.webp" alt="Logo Informatika A" className="w-9 h-9 object-contain flex-shrink-0" />
                    <div>
                      <h3 className="font-display font-bold text-[#0F2942] text-sm">Informatika A</h3>
                      <p className="text-[10px] text-slate-500 font-medium">
                        Semester {activeSemester} ({activeSemester % 2 === 1 ? 'Ganjil' : 'Genap'})
                      </p>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => setIsMobileMenuOpen(false)}
                    aria-label="Tutup Menu Navigasi"
                    className="w-9 h-9 flex items-center justify-center rounded-full border border-slate-200 bg-white text-slate-600 outline-none focus:outline-none"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                {auth && (
                  <div className="my-3.5 p-3.5 rounded-[20px] bg-gradient-to-r from-[#092B4E] to-[#1D70B8] text-white flex items-center justify-between shadow-sm">
                    <div className="flex items-center space-x-2.5 overflow-hidden">
                      <div className="w-9 h-9 rounded-full bg-white text-[#1D70B8] font-extrabold text-xs flex items-center justify-center shrink-0">
                        {auth.name.split(' ').map(n => n[0]).slice(0, 2).join('').toUpperCase()}
                      </div>
                      <div className="truncate">
                        <p className="text-xs font-bold text-white truncate" title={auth.name}>
                          {auth.name}
                        </p>
                        <p className="text-[10px] text-sky-100 font-mono">
                          {auth.nim ? `NIM: ${auth.nim}` : 'SUPERADMIN'}
                        </p>
                      </div>
                    </div>
                    <span className="text-[10px] font-bold text-sky-100 shrink-0">
                      {auth.role === 'ADMIN' ? 'Admin' : (hasPjRole ? 'PJ' : 'Mhs')}
                    </span>
                  </div>
                )}

                <div className="flex flex-col space-y-1.5 mt-2">
                  {NAV_SECTIONS.map((item) => {
                    const isActive = pathname === '/' && activeSection === item.id;
                    const IconComp =
                      item.id === 'beranda'
                        ? Home
                        : item.id === 'jadwal' || item.id === 'jadwal-seminggu'
                        ? CalendarDays
                        : item.id === 'matakuliah'
                        ? BookOpen
                        : item.id === 'pengumuman'
                        ? Bell
                        : Users;

                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => scrollToSection(item.id)}
                        className={`flex items-center justify-between px-4 py-2.5 rounded-2xl text-xs font-semibold transition-all text-left outline-none focus:outline-none ${
                          isActive
                            ? 'bg-white text-[#1D70B8] font-bold shadow-[0_4px_12px_rgba(15,41,66,0.05)] border border-slate-200/80'
                            : 'text-slate-700 hover:bg-white'
                        }`}
                      >
                        <div className="flex items-center space-x-3">
                          <IconComp className="w-4 h-4 text-[#1D70B8]" />
                          <span>{item.label}</span>
                        </div>
                        <ChevronRight className="w-4 h-4 text-slate-400" />
                      </button>
                    );
                  })}

                  <div className="my-2 border-t border-slate-200" />

                  {hasPjRole && (
                    <Link
                      href="/pj"
                      replace
                      onClick={() => setIsMobileMenuOpen(false)}
                      className={`flex items-center justify-between px-4 py-2.5 rounded-2xl text-xs font-semibold transition-all outline-none focus:outline-none ${
                        pathname === '/pj'
                          ? 'bg-white text-[#1D70B8] font-bold border border-slate-200'
                          : 'text-slate-700 hover:bg-white'
                      }`}
                    >
                      <div className="flex items-center space-x-3">
                        <ClipboardCheck className="w-4 h-4 text-[#1D70B8]" />
                        <span>Portal PJ Presensi</span>
                      </div>
                      <ChevronRight className="w-4 h-4 text-slate-400" />
                    </Link>
                  )}

                  {auth && auth.role === 'ADMIN' && (
                    <Link
                      href="/admin"
                      replace
                      onClick={() => setIsMobileMenuOpen(false)}
                      className="flex items-center justify-between px-4 py-2.5 rounded-2xl text-xs font-semibold text-[#0F2942] hover:bg-white outline-none focus:outline-none"
                    >
                      <div className="flex items-center space-x-3">
                        <ShieldCheck className="w-4 h-4 text-[#1D70B8]" />
                        <span>Portal Admin</span>
                      </div>
                      <ChevronRight className="w-4 h-4 text-slate-400" />
                    </Link>
                  )}

                  {auth && (
                    <button
                      type="button"
                      onClick={() => {
                        setIsMobileMenuOpen(false);
                        setShowSettingsModal(true);
                      }}
                      className="flex items-center justify-between w-full px-4 py-2.5 rounded-2xl text-xs font-semibold text-[#0F2942] hover:bg-white text-left transition-all outline-none focus:outline-none"
                    >
                      <div className="flex items-center space-x-3">
                        <Settings className="w-4 h-4 text-[#1D70B8]" />
                        <div>
                          <p className="font-bold text-[#0F2942]">Pengaturan Akun</p>
                          <p className="text-[10px] text-slate-500 font-normal">Ganti PIN & Nama Panggilan</p>
                        </div>
                      </div>
                      <ChevronRight className="w-4 h-4 text-slate-400" />
                    </button>
                  )}
                </div>
              </div>

              <div className="pt-4 border-t border-slate-200 pb-20">
                {auth ? (
                  <button
                    type="button"
                    onClick={() => {
                      handleLogout();
                      setIsMobileMenuOpen(false);
                    }}
                    className="w-full flex items-center justify-center space-x-2 py-2.5 px-4 rounded-full bg-rose-50 hover:bg-rose-100 text-[#E11D48] text-xs font-bold transition-colors outline-none focus:outline-none"
                  >
                    <LogOut className="w-4 h-4" />
                    <span>Keluar dari Akun</span>
                  </button>
                ) : (
                  <Link
                    href="/login"
                    replace
                    onClick={() => setIsMobileMenuOpen(false)}
                    className="flex items-center justify-center space-x-2 w-full py-3 rounded-full bg-[#1D70B8] hover:bg-[#155996] text-white text-xs font-bold transition-colors outline-none focus:outline-none"
                  >
                    <LogIn className="w-4 h-4" />
                    <span>Masuk Portal</span>
                  </Link>
                )}
              </div>
            </div>
          </div>,
          document.body
        )}

        {/* POP-UP MODAL PENGATURAN AKUN */}
        <ModalDialog
          open={mounted && showSettingsModal && Boolean(auth)}
          onClose={() => {
            setShowSettingsModal(false);
            setSettingsNotice(null);
          }}
          labelledBy="account-settings-title"
          maxWidthClass="max-w-md"
        >
          {auth && (
            <div data-lenis-prevent className="overflow-y-auto flex-1 rounded-[20px]">
              <div className="p-4 sm:p-5 sscasn-hero-bg text-white flex items-center justify-between">
                <div className="flex items-center space-x-2.5">
                  <div className="w-9 h-9 rounded-full bg-white text-[#1D70B8] flex items-center justify-center">
                    <Settings className="w-4 h-4" />
                  </div>
                  <div>
                    <h1 id="account-settings-title" className="font-display font-bold text-base text-white">
                      Pengaturan Akun
                    </h1>
                    <p className="text-[10px] text-sky-100 font-medium">
                      Nama Panggilan & PIN Keamanan
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setShowSettingsModal(false);
                    setSettingsNotice(null);
                  }}
                  aria-label="Tutup Pengaturan Akun"
                  className="bg-white hover:bg-slate-100 text-[#0F2942] w-9 h-9 rounded-full flex items-center justify-center outline-none focus:outline-none"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {settingsNotice && (
                <div
                  role="status"
                  aria-live="polite"
                  className={`mx-4 mt-3 p-3 rounded-2xl text-xs flex items-center space-x-2 ${
                    settingsNotice.type === 'success'
                      ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                      : 'bg-rose-50 text-rose-800 border border-rose-200'
                  }`}
                >
                  {settingsNotice.type === 'success' ? (
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                  ) : (
                    <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
                  )}
                  <span className="font-semibold">{settingsNotice.text}</span>
                </div>
              )}

              <div className="p-3 bg-[#F4F7FA] border-b border-slate-200">
                <div className="grid grid-cols-2 gap-1.5 bg-slate-200/70 p-1 rounded-full">
                  <button
                    type="button"
                    onClick={() => {
                      setSettingsTab('NICKNAME');
                      setSettingsNotice(null);
                    }}
                    className={`py-2 px-3 rounded-full text-xs font-bold flex items-center justify-center space-x-1.5 transition-all outline-none focus:outline-none ${
                      settingsTab === 'NICKNAME'
                        ? 'bg-white text-[#1D70B8] shadow-xs'
                        : 'text-slate-600 hover:text-[#0F2942]'
                    }`}
                  >
                    <User className="w-3.5 h-3.5" />
                    <span>Nama Panggilan</span>
                  </button>
                  {auth.nim && (
                    <button
                      type="button"
                      onClick={() => {
                        setSettingsTab('PIN');
                        setSettingsNotice(null);
                      }}
                      className={`py-2 px-3 rounded-full text-xs font-bold flex items-center justify-center space-x-1.5 transition-all outline-none focus:outline-none ${
                        settingsTab === 'PIN'
                          ? 'bg-white text-[#1D70B8] shadow-xs'
                          : 'text-slate-600 hover:text-[#0F2942]'
                      }`}
                    >
                      <KeyRound className="w-3.5 h-3.5" />
                      <span>Ganti PIN</span>
                    </button>
                  )}
                </div>
              </div>

              <div className="p-5 bg-white">
                {settingsTab === 'NICKNAME' ? (
                  <form onSubmit={handleSaveNickname} className="space-y-4">
                    <div>
                      <span className="block text-[11px] font-bold text-slate-600 mb-1">
                        Nama Lengkap:
                      </span>
                      <p className="text-xs font-bold text-[#0F2942] bg-[#F4F7FA] p-3 rounded-2xl border border-slate-200">
                        {auth.name}
                      </p>
                    </div>

                    <div>
                      <span className="block text-[11px] font-bold text-slate-600 mb-1.5">
                        Pilih Kata Nama:
                      </span>
                      <div className="flex flex-wrap gap-1.5">
                        {(auth.name || '')
                          .split(' ')
                          .filter(Boolean)
                          .map((word, idx) => {
                            const isSelected =
                              nicknameInput.trim().toLowerCase() === word.trim().toLowerCase();
                            return (
                              <button
                                key={idx}
                                type="button"
                                onClick={() => setNicknameInput(word)}
                                className={`px-3.5 py-1.5 rounded-full text-xs font-bold transition-all outline-none focus:outline-none ${
                                  isSelected
                                    ? 'bg-[#1D70B8] text-white'
                                    : 'bg-[#F4F7FA] text-slate-700 border border-slate-200 hover:border-[#1D70B8]'
                                }`}
                              >
                                {word}
                              </button>
                            );
                          })}
                      </div>
                    </div>

                    <div>
                      <label htmlFor="custom-nickname-input" className="block text-[11px] font-bold text-slate-600 mb-1">
                        Atau Ketik Nama Panggilan Kustom:
                      </label>
                      <input
                        id="custom-nickname-input"
                        type="text"
                        maxLength={15}
                        value={nicknameInput}
                        onChange={(e) => setNicknameInput(e.target.value.replace(/\s+/g, ' '))}
                        placeholder="Contoh: Rizky"
                        className="w-full px-3.5 py-2.5 text-xs rounded-2xl border border-slate-300 focus:border-[#1D70B8] focus:outline-none font-bold text-[#0F2942]"
                      />
                      <p className="text-[10px] text-slate-400 mt-1">
                        Maksimal 15 karakter huruf/angka.
                      </p>
                    </div>

                    <div className="pt-2 flex items-center justify-end space-x-2.5">
                      <button
                        type="button"
                        onClick={() => setShowSettingsModal(false)}
                        className="px-4 py-2 rounded-full border border-slate-200 text-xs font-bold text-[#0F2942] outline-none focus:outline-none"
                      >
                        Batal
                      </button>
                      <button
                        type="submit"
                        className="px-5 py-2 rounded-full bg-[#1D70B8] hover:bg-[#155996] text-white text-xs font-bold outline-none focus:outline-none"
                      >
                        Simpan Nama
                      </button>
                    </div>
                  </form>
                ) : (
                  <form onSubmit={handleSavePin} className="space-y-3.5">
                    <p className="text-xs text-slate-600">
                      Atur PIN keamanan 6 digit angka untuk akun mahasiswa Anda.
                    </p>

                    <div>
                      <label htmlFor="old-pin-input" className="block text-[11px] font-bold text-slate-600 mb-1">
                        PIN Lama (Jika Pernah Dibuat):
                      </label>
                      <input
                        id="old-pin-input"
                        type="password"
                        maxLength={6}
                        value={oldPinInput}
                        onChange={(e) => setOldPinInput(e.target.value.replace(/\D/g, ''))}
                        placeholder="PIN 6 digit lama"
                        autoComplete="current-password"
                        className="w-full px-3.5 py-2.5 text-xs font-mono rounded-2xl border border-slate-300 focus:border-[#1D70B8] focus:outline-none"
                      />
                    </div>

                    <div>
                      <label htmlFor="new-pin-input" className="block text-[11px] font-bold text-slate-600 mb-1">
                        PIN Baru (6 Digit Angka):
                      </label>
                      <input
                        id="new-pin-input"
                        type="password"
                        required
                        maxLength={6}
                        value={newPinInput}
                        onChange={(e) => setNewPinInput(e.target.value.replace(/\D/g, ''))}
                        placeholder="6 angka baru (contoh: 123456)"
                        autoComplete="new-password"
                        className="w-full px-3.5 py-2.5 text-xs font-mono rounded-2xl border border-slate-300 focus:border-[#1D70B8] focus:outline-none"
                      />
                    </div>

                    <div>
                      <label htmlFor="confirm-pin-input" className="block text-[11px] font-bold text-slate-600 mb-1">
                        Konfirmasi PIN Baru:
                      </label>
                      <input
                        id="confirm-pin-input"
                        type="password"
                        required
                        maxLength={6}
                        value={confirmPinInput}
                        onChange={(e) => setConfirmPinInput(e.target.value.replace(/\D/g, ''))}
                        placeholder="Ketik ulang 6 angka baru"
                        autoComplete="new-password"
                        className="w-full px-3.5 py-2.5 text-xs font-mono rounded-2xl border border-slate-300 focus:border-[#1D70B8] focus:outline-none"
                      />
                    </div>

                    <div className="pt-2 flex items-center justify-end space-x-2.5">
                      <button
                        type="button"
                        onClick={() => setShowSettingsModal(false)}
                        className="px-4 py-2 rounded-full border border-slate-200 text-xs font-bold text-[#0F2942] outline-none focus:outline-none"
                      >
                        Batal
                      </button>
                      <button
                        type="submit"
                        className="px-5 py-2 rounded-full bg-[#1D70B8] hover:bg-[#155996] text-white text-xs font-bold outline-none focus:outline-none"
                      >
                        Simpan PIN
                      </button>
                    </div>
                  </form>
                )}
              </div>
            </div>
          )}
        </ModalDialog>
      </nav>
    </header>
  );
}