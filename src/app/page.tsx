'use client';

import React, { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import {
  BookOpen,
  Calendar,
  CalendarDays,
  Video,
  X,
  MapPin,
  ChevronRight,
  Search,
} from 'lucide-react';
import { appStore } from '@/lib/store';
import { Course, Announcement, Student, AuthSession } from '@/lib/types';
import { detectMeetingPlatform } from '@/lib/meetUtils';
import ModalDialog from '@/components/common/ModalDialog';

function getCourseIconSrc(courseName: string): string {
  const normalized = (courseName || '').toLowerCase().trim();

  if (normalized.includes('keamanan siber')) return '/Dasar Keamanan Siber.webp';
  if (normalized.includes('etika profesi') || normalized.includes('literasi digital')) {
    return '/Etika Profesi & Literasi Digital.webp';
  }
  if (normalized.includes('interaksi manusia') || normalized.includes('imk')) {
    return '/Interaksi Manusia & Komputer.webp';
  }
  if (normalized.includes('jaringan komputer')) return '/Jaringan Komputer.webp';
  if (normalized.includes('pemrograman web')) return '/Pemrograman Web Lanjut.webp';
  if (normalized.includes('kecerdasan buatan')) return '/Pengantar Kecerdasan Buatan.webp';
  if (normalized.includes('rekayasa perangkat lunak') || normalized.includes('rpl')) {
    return '/Rekayasa Perangkat Lunak.webp';
  }
  if (normalized.includes('basis data')) return '/Sistem Basis Data.webp';
  if (normalized.includes('sistem operasi')) return '/Sistem Operasi.webp';
  if (normalized.includes('struktur data') || normalized.includes('algoritma')) {
    return '/Struktur Data & Algoritma.webp';
  }

  return '/logo.webp';
}

function AnimatedCounter({
  value,
  duration = 1400,
  prefix = '',
  suffix = '',
}: {
  value: number;
  duration?: number;
  prefix?: string;
  suffix?: string;
}) {
  const [count, setCount] = useState(0);

  useEffect(() => {
    let startTime: number | null = null;
    let animFrame: number;
    const target = Number(value) || 0;

    const updateCounter = (now: number) => {
      if (!startTime) startTime = now;
      const elapsed = now - startTime;
      const progress = Math.min(elapsed / duration, 1);
      const easeOut = 1 - Math.pow(1 - progress, 3);
      const current = Math.floor(easeOut * target);
      setCount(current);

      if (progress < 1) {
        animFrame = requestAnimationFrame(updateCounter);
      } else {
        setCount(target);
      }
    };

    animFrame = requestAnimationFrame(updateCounter);
    return () => cancelAnimationFrame(animFrame);
  }, [value, duration]);

  return (
    <span>
      {prefix}
      {count}
      {suffix}
    </span>
  );
}

// Jalur Winding Timeline 7 Hari (Senin -> Minggu)
const TIMELINE_DAYS = [
  { name: 'Senin', short: 'SEN', x: 50, y: 20 },
  { name: 'Selasa', short: 'SEL', x: 80, y: 20 },
  { name: 'Rabu', short: 'RAB', x: 80, y: 50 },
  { name: 'Kamis', short: 'KAM', x: 50, y: 50 },
  { name: 'Jumat', short: 'JUM', x: 20, y: 50 },
  { name: 'Sabtu', short: 'SAB', x: 20, y: 80 },
  { name: 'Minggu', short: 'MIN', x: 50, y: 80 },
];

export default function HomePage() {
  const dayNames = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];
  const todayName = dayNames[new Date().getDay()];

  const [courses, setCourses] = useState<Course[]>([]);
  const [announcements, setAnnouncements] = useState<Announcement[]>([]);
  const [students, setStudents] = useState<Student[]>([]);
  const [, setAuth] = useState<AuthSession | null>(null);
  const [activeSemester, setActiveSemester] = useState<number>(3);

  // Ref langsung ke DOM Hero (0 re-render React saat scroll)
  const heroRef = useRef<HTMLElement | null>(null);
  const heroMainRef = useRef<HTMLDivElement | null>(null);
  const heroStatsRef = useRef<HTMLDivElement | null>(null);

  // Selected Day on Winding Timeline (Default: Hari Ini)
  const [selectedTimelineDay, setSelectedTimelineDay] = useState<string>(todayName);

  // Inline Roster Search
  const [rosterSearchQuery, setRosterSearchQuery] = useState<string>('');

  // Detail Modal Pengumuman
  const [selectedAnnouncement, setSelectedAnnouncement] = useState<Announcement | null>(null);
  const [showExitToast, setShowExitToast] = useState(false);

  const selectedAnnouncementRef = useRef(selectedAnnouncement);

  useEffect(() => {
    selectedAnnouncementRef.current = selectedAnnouncement;
  }, [selectedAnnouncement]);

  // Efek Fade & Parallax Hero berbasis requestAnimationFrame (Tanpa re-render React)
  useEffect(() => {
    let ticking = false;

    const applyHeroVisual = () => {
      ticking = false;
      const scrollY = window.scrollY;
      const heroHeight = heroRef.current?.offsetHeight || window.innerHeight || 700;

      if (scrollY > heroHeight) {
        if (heroMainRef.current) heroMainRef.current.style.opacity = '0';
        if (heroStatsRef.current) heroStatsRef.current.style.opacity = '0';
        return;
      }

      const ratio = Math.min(1, Math.max(0, scrollY / (heroHeight * 0.65)));

      if (heroMainRef.current) {
        heroMainRef.current.style.opacity = String(Math.max(0, 1 - ratio * 1.35));
        heroMainRef.current.style.transform = `translate3d(0, ${ratio * 32}px, 0)`;
      }
      if (heroStatsRef.current) {
        heroStatsRef.current.style.opacity = String(Math.max(0, 1 - ratio * 1.6));
        heroStatsRef.current.style.transform = `translate3d(0, ${ratio * 18}px, 0)`;
      }
    };

    const onScroll = () => {
      if (!ticking) {
        window.requestAnimationFrame(applyHeroVisual);
        ticking = true;
      }
    };

    applyHeroVisual();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
    };
  }, []);

  // Mobile Back Button Guard
  useEffect(() => {
    if (typeof window === 'undefined') return;

    let lastBackPressTime = 0;
    window.history.pushState({ isHomeRoot: true }, '', window.location.pathname);

    const handlePopState = () => {
      if (selectedAnnouncementRef.current) {
        setSelectedAnnouncement(null);
        window.history.pushState({ isHomeRoot: true }, '', window.location.pathname);
        return;
      }

      const now = Date.now();
      if (now - lastBackPressTime < 2000) {
        window.history.go(-1);
      } else {
        lastBackPressTime = now;
        window.history.pushState({ isHomeRoot: true }, '', window.location.pathname);
        setShowExitToast(true);
        setTimeout(() => {
          setShowExitToast(false);
        }, 2000);
      }
    };

    window.addEventListener('popstate', handlePopState);
    return () => {
      window.removeEventListener('popstate', handlePopState);
    };
  }, []);

  useEffect(() => {
    const updateData = () => {
      setCourses(appStore.getCourses());
      setAnnouncements(appStore.getAnnouncements());
      setStudents(appStore.getStudents());
      setAuth(appStore.getAuth());
      setActiveSemester(appStore.getActiveSemester());
    };

    updateData();
    const unsub = appStore.subscribe(updateData);
    return () => unsub();
  }, []);

  const parseStartTime = (timeStr?: string): number => {
    if (!timeStr || typeof timeStr !== 'string') return 9999;
    const match = timeStr.match(/(\d{1,2})[:.](\d{2})/);
    if (!match) return 9999;
    return parseInt(match[1], 10) * 60 + parseInt(match[2], 10);
  };

  const todayCourses = (courses || [])
    .filter((c) => (c?.day || '').toLowerCase().trim() === todayName.toLowerCase().trim())
    .sort((a, b) => parseStartTime(a?.time) - parseStartTime(b?.time));

  const selectedDayCourses = (courses || [])
    .filter((c) => (c?.day || '').toLowerCase().trim() === selectedTimelineDay.toLowerCase().trim())
    .sort((a, b) => parseStartTime(a?.time) - parseStartTime(b?.time));

  const getPjNames = (pjNims?: string[]) => {
    if (!pjNims || !Array.isArray(pjNims) || pjNims.length === 0) return 'Belum ditugaskan';
    const pjs = (students || []).filter((s) => s?.nim && pjNims.includes(s.nim.trim()));
    if (pjs.length === 0) return 'Belum ditugaskan';
    return pjs.map((p) => p.name || p.nim).join(', ');
  };

  const filteredStudentsList = [...students]
    .filter((st) => {
      if (!rosterSearchQuery.trim()) return true;
      const q = rosterSearchQuery.toLowerCase();
      return st.name.toLowerCase().includes(q) || st.nim.toLowerCase().includes(q);
    })
    .sort((a, b) => a.nim.trim().localeCompare(b.nim.trim(), undefined, { numeric: true }));

  const todayFormatted = new Intl.DateTimeFormat('id-ID', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(new Date());

  return (
    <div id="beranda" className="flex flex-col min-h-screen bg-[#F4F7FA] pb-24 md:pb-0">
      {/* HERO FULL LAYAR (100dvh) DENGAN EFEK FADE GPU-ACCELERATED */}
      <section
        id="hero-section"
        ref={heroRef}
        className="relative overflow-hidden sscasn-hero-bg text-white -mt-16 sm:-mt-[76px] min-h-[100dvh] flex flex-col justify-between pt-24 sm:pt-28 pb-10 sm:pb-12 px-4 sm:px-6 lg:px-8"
      >
        <div
          className="absolute inset-0 pointer-events-none"
          style={{
            backgroundImage:
              'radial-gradient(circle at 80% 25%, rgba(56, 189, 248, 0.22), transparent 55%)',
          }}
        />

        {/* Area Tengah: Logo & Identitas Utama */}
        <div
          ref={heroMainRef}
          className="max-w-4xl mx-auto relative z-10 text-center my-auto py-6 will-change-transform"
        >
          <div className="flex flex-col items-center">
            <div className="flex justify-center mb-6 animate-fade-up">
              <img
                src="/logo.webp"
                alt="Logo Resmi Informatika A"
                className="w-24 h-24 sm:w-28 sm:h-28 object-contain drop-shadow-[0_12px_26px_rgba(7,26,48,0.45)]"
              />
            </div>

            <p className="animate-fade-up text-[11px] sm:text-xs font-bold uppercase tracking-[0.22em] text-sky-200 mb-3">
              Sistem Informasi Akademik & Literasi • Informatika A
            </p>

            <h1 className="font-display animate-fade-up delay-100 text-3xl sm:text-5xl lg:text-6xl font-bold text-white tracking-tight leading-[1.15] mb-4">
              Portal Informatika A
            </h1>

            <p className="animate-fade-up delay-200 text-xs sm:text-base font-normal text-sky-100/90 max-w-2xl leading-relaxed">
              Platform Terpadu Jadwal Perkuliahan, Repositori Literasi Materi Digital, Presensi Pintar, dan Kuliah Online • Program Studi Teknik Informatika
            </p>
          </div>
        </div>

        {/* Area Bawah Hero: Ringkasan Angka Akademik */}
        <div
          ref={heroStatsRef}
          className="max-w-3xl w-full mx-auto relative z-10 pt-6 border-t border-white/15 will-change-transform"
        >
          <div className="grid grid-cols-3 divide-x divide-white/15 text-center">
            <div className="px-2">
              <div className="font-display text-2xl sm:text-3xl font-bold text-white tracking-tight">
                <AnimatedCounter value={students.length || 32} duration={1400} />
              </div>
              <div className="text-[10px] sm:text-xs font-semibold text-sky-200/85 mt-1 uppercase tracking-[0.1em]">
                Mahasiswa
              </div>
            </div>

            <div className="px-2">
              <div className="font-display text-2xl sm:text-3xl font-bold text-white tracking-tight flex items-center justify-center">
                <span className="font-sans text-xs sm:text-sm font-semibold text-sky-200/80 mr-1.5">Sem</span>
                <AnimatedCounter value={activeSemester} duration={1000} />
              </div>
              <div className="text-[10px] sm:text-xs font-semibold text-sky-200/85 mt-1 uppercase tracking-[0.1em]">
                Semester Aktif
              </div>
            </div>

            <div className="px-2">
              <div className="font-display text-2xl sm:text-3xl font-bold text-white tracking-tight">
                <AnimatedCounter value={courses.length || 11} duration={1200} />
              </div>
              <div className="text-[10px] sm:text-xs font-semibold text-sky-200/85 mt-1 uppercase tracking-[0.1em]">
                Mata Kuliah
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Main Single-Page Content Container */}
      <div className="flex-1 pt-12 sm:pt-16">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 pb-16 w-full space-y-14 sm:space-y-16">
          {/* SECTION 1: JADWAL KULIAH HARI INI */}
          <section id="jadwal" className="scroll-mt-24">
            <div className="flex flex-wrap items-end justify-between gap-3 mb-5">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-[0.08em] text-[#1D70B8]">
                  {todayFormatted}
                </p>
                <h2 className="font-display text-xl sm:text-2xl font-bold text-[#0F2942] tracking-tight mt-0.5">
                  Jadwal Kuliah Hari Ini
                </h2>
              </div>
            </div>

            {todayCourses.length === 0 ? (
              <div className="sscasn-card p-8 text-center">
                <Calendar className="w-7 h-7 text-slate-400 mx-auto mb-2.5" />
                <h3 className="font-display text-base font-bold text-[#0F2942]">Tidak Ada Jadwal Kuliah Hari Ini</h3>
                <p className="text-xs sm:text-[13.5px] text-slate-500 mt-1 max-w-md mx-auto leading-relaxed">
                  Hari ini ({todayName}) tidak ada perkuliahan terjadwal. Gunakan linimasa di bawah untuk memeriksa jadwal hari lain.
                </p>
              </div>
            ) : (
              <div className="sscasn-card divide-y divide-slate-100 overflow-hidden">
                {todayCourses.map((c, index) => (
                  <div
                    key={c.id}
                    className="p-5 sm:p-6 hover:bg-[#F8FAFC] transition-colors flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                  >
                    <div className="flex sm:flex-col items-baseline sm:items-start justify-between sm:justify-center sm:w-44 shrink-0 sm:border-r sm:border-slate-100 sm:pr-5">
                      <span className="font-mono text-sm sm:text-base font-bold text-[#0F2942] tracking-tight">
                        {c.time.replace(' WIB', '')}
                      </span>
                      <span className="text-[11px] font-semibold text-slate-400 mt-0.5">
                        Sesi {index + 1} • {c.sks} SKS
                      </span>
                    </div>

                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 text-[11px] font-mono font-semibold text-[#1D70B8]">
                        <span>{c.code}</span>
                        <span className="text-slate-300">•</span>
                        <span className="text-slate-600 font-sans font-bold">{c.room}</span>
                      </div>
                      <h3 className="font-display font-bold text-base sm:text-[17px] text-[#0F2942] mt-0.5 leading-snug">
                        {c.name}
                      </h3>
                      <p className="text-xs text-slate-500 mt-1 leading-relaxed">
                        {c.dosen} <span className="text-slate-300 mx-1">•</span> PJ: {getPjNames(c.pjNims)}
                      </p>
                    </div>

                    <div className="flex items-center gap-2.5 shrink-0 pt-2 sm:pt-0 border-t sm:border-t-0 border-slate-100">
                      <Link
                        href={`/mata-kuliah/${c.id}`}
                        className="px-4 py-2 rounded-full border border-slate-200 hover:border-[#1D70B8] text-[#0F2942] hover:text-[#1D70B8] font-bold text-xs flex items-center gap-1.5 transition-all hover:-translate-y-0.5 outline-none focus:outline-none [-webkit-tap-highlight-color:transparent]"
                      >
                        <BookOpen className="w-3.5 h-3.5" />
                        <span>Materi</span>
                      </Link>
                      {c.meetingUrl && c.meetingUrl.trim() ? (
                        <a
                          href={c.meetingUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="px-4.5 py-2 rounded-full bg-[#1D70B8] hover:bg-[#155996] text-white font-bold text-xs flex items-center gap-1.5 shadow-[0_2px_6px_rgba(29,112,184,0.25)] transition-all hover:-translate-y-0.5 outline-none focus:outline-none [-webkit-tap-highlight-color:transparent]"
                          title={`Buka ${detectMeetingPlatform(c.meetingUrl).label}`}
                        >
                          <Video className="w-3.5 h-3.5" />
                          <span>{detectMeetingPlatform(c.meetingUrl).actionText}</span>
                        </a>
                      ) : (
                        <span className="px-4 py-2 rounded-full bg-slate-100/80 text-slate-500 font-semibold text-xs flex items-center gap-1.5">
                          <MapPin className="w-3.5 h-3.5" />
                          <span>Tatap Muka</span>
                        </span>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* SECTION 2: MATA KULIAH & REPOSITORI */}
          <section id="matakuliah" className="scroll-mt-24">
            <div className="flex flex-wrap items-end justify-between gap-2 mb-5">
              <div>
                <h2 className="font-display text-xl sm:text-2xl font-bold text-[#0F2942] tracking-tight mt-0.5">
                  Mata Kuliah & Berkas Tugas
                </h2>
              </div>
            </div>

            <div className="sscasn-card p-6 sm:p-8">
              <div className="grid grid-cols-3 sm:grid-cols-4 lg:grid-cols-6 gap-x-4 gap-y-6 sm:gap-x-6 sm:gap-y-8">
                {courses.map((c) => {
                  const iconSrc = c.icon && c.icon.trim() ? c.icon : getCourseIconSrc(c.name);

                  return (
                    <Link
                      key={c.id}
                      href={`/mata-kuliah/${c.id}`}
                      className="group flex flex-col items-center text-center select-none outline-none focus:outline-none focus-visible:outline-none ring-0 focus:ring-0 [-webkit-tap-highlight-color:transparent]"
                    >
                      <div className="w-20 h-20 sm:w-24 sm:h-24 flex items-center justify-center transition-transform duration-200 group-hover:-translate-y-1 group-hover:scale-105 group-active:scale-95">
                        <img
                          src={iconSrc}
                          alt={c.name}
                          loading="lazy"
                          draggable={false}
                          onError={(e) => {
                            e.currentTarget.src = '/logo.webp';
                          }}
                          className="w-full h-full object-contain drop-shadow-[0_8px_14px_rgba(15,41,66,0.12)]"
                        />
                      </div>

                      <h3 className="font-sans mt-2.5 font-bold text-[11px] sm:text-xs leading-snug line-clamp-2 text-[#0F2942] group-hover:text-[#1D70B8] transition-colors px-0.5">
                        {c.name}
                      </h3>
                    </Link>
                  );
                })}
              </div>
            </div>
          </section>

          {/* SECTION 3: JADWAL KULIAH SEMINGGU (INTERACTIVE WINDING TIMELINE SENIN - MINGGU) */}
          <section id="jadwal-seminggu" className="scroll-mt-24">
            <div className="flex flex-wrap items-end justify-between gap-3 mb-5">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-[0.08em] text-[#1D70B8]">
                  Semester {activeSemester} ({activeSemester % 2 === 1 ? 'Ganjil' : 'Genap'}) • {courses.reduce((sum, c) => sum + (c.sks || 0), 0)} SKS
                </p>
                <h2 className="font-display text-xl sm:text-2xl font-bold text-[#0F2942] tracking-tight mt-0.5">
                  Jadwal Kuliah Seminggu
                </h2>
              </div>
            </div>

            <div className="sscasn-card overflow-hidden">
              <div className="grid grid-cols-1 lg:grid-cols-12">
                {/* Sisi Kiri: Jalur Ular / Winding Timeline Senin - Minggu */}
                <div className="lg:col-span-5 p-6 sm:p-8 bg-[#F8FAFC] border-b lg:border-b-0 lg:border-r border-slate-200/80 flex flex-col items-center justify-center">
                  <div className="relative w-full max-w-[320px] aspect-square select-none">
                    <svg
                      viewBox="0 0 100 100"
                      className="w-full h-full overflow-visible"
                      aria-hidden="true"
                    >
                      <path
                        d="M 50 20 L 80 20 A 15 15 0 0 1 80 50 L 20 50 A 15 15 0 0 0 20 80 L 50 80"
                        fill="none"
                        stroke="#CBD5E1"
                        strokeWidth="1.4"
                        strokeLinecap="round"
                      />
                      <path
                        d="M 50 20 L 80 20 A 15 15 0 0 1 80 50 L 20 50 A 15 15 0 0 0 20 80 L 50 80"
                        fill="none"
                        stroke="#2B7CE9"
                        strokeWidth="1.5"
                        strokeLinecap="round"
                        strokeDasharray="244"
                        strokeDashoffset={
                          244 -
                          (Math.max(
                            0,
                            TIMELINE_DAYS.findIndex(
                              (d) => d.name.toLowerCase() === selectedTimelineDay.toLowerCase()
                            )
                          ) /
                            (TIMELINE_DAYS.length - 1)) *
                            244
                        }
                        className="transition-all duration-500 ease-out"
                      />
                    </svg>

                    {TIMELINE_DAYS.map((dayObj) => {
                      const dayCount = (courses || []).filter(
                        (c) => (c?.day || '').toLowerCase() === dayObj.name.toLowerCase()
                      ).length;
                      const isSelected =
                        selectedTimelineDay.toLowerCase() === dayObj.name.toLowerCase();
                      const isToday = todayName.toLowerCase() === dayObj.name.toLowerCase();

                      return (
                        <button
                          key={dayObj.name}
                          type="button"
                          onClick={() => setSelectedTimelineDay(dayObj.name)}
                          style={{ left: `${dayObj.x}%`, top: `${dayObj.y}%` }}
                          aria-label={`Lihat jadwal hari ${dayObj.name}`}
                          aria-pressed={isSelected}
                          className="absolute -translate-x-1/2 -translate-y-1/2 group flex flex-col items-center outline-none focus:outline-none [-webkit-tap-highlight-color:transparent]"
                        >
                          <div
                            className={`font-display w-11 h-11 sm:w-12 sm:h-12 rounded-full flex items-center justify-center font-bold text-[11px] sm:text-xs transition-all duration-200 ${
                              isSelected
                                ? 'bg-[#1D70B8] text-white scale-115 ring-4 ring-[#2B7CE9]/25 shadow-md'
                                : dayCount > 0
                                ? 'bg-[#2B7CE9] text-white hover:bg-[#1D70B8] hover:scale-105 shadow-xs'
                                : 'bg-white text-slate-400 border-2 border-slate-300 hover:border-[#2B7CE9] hover:text-[#2B7CE9]'
                            }`}
                          >
                            {dayObj.short}
                          </div>

                          <span
                            className={`mt-1.5 text-[10px] font-bold tracking-tight whitespace-nowrap flex items-center gap-1 ${
                              isSelected ? 'text-[#0F2942]' : 'text-slate-500'
                            }`}
                          >
                            <span>{dayObj.name}</span>
                            {isToday && (
                              <span
                                className="w-1.5 h-1.5 rounded-full bg-emerald-500"
                                title="Hari Ini"
                              />
                            )}
                          </span>
                        </button>
                      );
                    })}
                  </div>

                  <div className="mt-4 flex items-center justify-center gap-5 text-[11px] text-slate-500">
                    <span className="flex items-center gap-1.5">
                      <span className="w-2.5 h-2.5 rounded-full bg-[#2B7CE9]" />
                      <span>Ada Kuliah</span>
                    </span>
                    <span className="flex items-center gap-1.5">
                      <span className="w-2.5 h-2.5 rounded-full border-2 border-slate-300 bg-white" />
                      <span>Kosong / Libur</span>
                    </span>
                    <span className="flex items-center gap-1.5">
                      <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" />
                      <span>Hari Ini</span>
                    </span>
                  </div>
                </div>

                {/* Sisi Kanan: Daftar Mata Kuliah untuk Hari yang Dipilih */}
                <div className="lg:col-span-7 p-6 sm:p-8 flex flex-col justify-between bg-white">
                  <div>
                    <div className="flex items-center justify-between pb-4 border-b border-slate-100">
                      <div>
                        <div className="flex items-center gap-2">
                          <h3 className="font-display text-lg sm:text-xl font-bold text-[#0F2942]">
                            Hari {selectedTimelineDay}
                          </h3>
                          {selectedTimelineDay.toLowerCase() === todayName.toLowerCase() && (
                            <span className="text-[11px] font-bold text-emerald-600">
                              - Hari Ini
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-slate-500 mt-0.5">
                          {selectedDayCourses.length > 0
                            ? `${selectedDayCourses.length} mata kuliah • Total ${selectedDayCourses.reduce(
                                (acc, c) => acc + (c.sks || 0),
                                0
                              )} SKS`
                            : 'Tidak ada jadwal perkuliahan'}
                        </p>
                      </div>

                      <div className="flex items-center gap-1">
                        {TIMELINE_DAYS.map((d) => {
                          const active = d.name.toLowerCase() === selectedTimelineDay.toLowerCase();
                          return (
                            <button
                              key={d.name}
                              type="button"
                              onClick={() => setSelectedTimelineDay(d.name)}
                              className={`hidden sm:inline-flex w-7 h-7 rounded-full text-[11px] font-bold items-center justify-center transition-colors outline-none focus:outline-none ${
                                active
                                  ? 'bg-[#0F2942] text-white'
                                  : 'text-slate-400 hover:bg-slate-100 hover:text-[#0F2942]'
                              }`}
                              title={d.name}
                            >
                              {d.name.slice(0, 1)}
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {selectedDayCourses.length === 0 ? (
                      <div className="py-14 text-center">
                        <CalendarDays className="w-8 h-8 text-slate-300 mx-auto mb-2.5" />
                        <p className="font-display text-base font-bold text-[#0F2942]">
                          {selectedTimelineDay === 'Sabtu' || selectedTimelineDay === 'Minggu'
                            ? 'Libur Akhir Pekan'
                            : 'Jadwal Kosong'}
                        </p>
                        <p className="text-xs text-slate-400 mt-1 max-w-xs mx-auto leading-relaxed">
                          Tidak ada perkuliahan pada hari {selectedTimelineDay}. Silakan klik titik hari lain pada linimasa.
                        </p>
                      </div>
                    ) : (
                      <div className="divide-y divide-slate-100">
                        {selectedDayCourses.map((c) => (
                          <Link
                            key={c.id}
                            href={`/mata-kuliah/${c.id}`}
                            className="py-4 first:pt-4 last:pb-2 group flex items-start justify-between gap-4 hover:bg-slate-50/80 -mx-2.5 px-2.5 rounded-2xl transition-colors outline-none focus:outline-none [-webkit-tap-highlight-color:transparent]"
                          >
                            <div className="min-w-0 flex-1">
                              <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs">
                                <span className="font-mono font-bold text-[#1D70B8]">
                                  {c.time.replace(' WIB', '')} WIB
                                </span>
                                <span className="text-slate-300">•</span>
                                <span className="font-bold text-[#0F2942]">{c.room}</span>
                                <span className="text-slate-300">•</span>
                                <span className="text-slate-500">{c.sks} SKS</span>
                              </div>

                              <h4 className="font-display font-bold text-sm sm:text-base text-[#0F2942] group-hover:text-[#1D70B8] transition-colors mt-1 leading-snug">
                                {c.name}
                              </h4>

                              <p className="text-xs text-slate-500 mt-1">
                                {c.dosen}
                              </p>
                              <p className="text-[11px] text-slate-400 mt-0.5">
                                PJ: {getPjNames(c.pjNims)}
                              </p>
                            </div>

                            <div className="self-center shrink-0 text-slate-300 group-hover:text-[#1D70B8] group-hover:translate-x-0.5 transition-all">
                              <ChevronRight className="w-5 h-5" />
                            </div>
                          </Link>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </section>

          {/* SECTION 4: PAPAN INFORMASI & PENGUMUMAN KELAS */}
          <section id="pengumuman" className="scroll-mt-24">
            <div className="flex flex-wrap items-end justify-between gap-2 mb-5">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-[0.08em] text-[#1D70B8]">
                  Informasi Kelas • {announcements.length} Pengumuman
                </p>
                <h2 className="font-display text-xl sm:text-2xl font-bold text-[#0F2942] tracking-tight mt-0.5">
                  Papan Informasi & Pengumuman
                </h2>
              </div>
              <p className="text-xs text-slate-500">
                Agenda akademik, tugas, dan pemberitahuan kelas
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-5">
              {announcements.map((ann) => (
                <button
                  key={ann.id}
                  type="button"
                  onClick={() => setSelectedAnnouncement(ann)}
                  className="w-full text-left tile-3d-cream p-6 flex flex-col justify-between group outline-none focus:outline-none [-webkit-tap-highlight-color:transparent]"
                >
                  <div className="w-full">
                    <div className="flex items-center justify-between text-[11px] mb-2.5">
                      <span
                        className={`font-bold uppercase tracking-[0.08em] ${
                          ann.category === 'PENTING'
                            ? 'text-[#E11D48]'
                            : ann.category === 'TUGAS'
                            ? 'text-[#1D70B8]'
                            : 'text-slate-500'
                        }`}
                      >
                        {ann.category}
                      </span>
                      <span className="text-slate-400 font-mono">{ann.date}</span>
                    </div>
                    <h3 className="font-display font-bold text-[15px] text-[#0F2942] group-hover:text-[#1D70B8] transition-colors line-clamp-2 mb-2 leading-snug">
                      {ann.title}
                    </h3>
                    <p className="text-xs text-slate-500 line-clamp-2 leading-relaxed">
                      {ann.content}
                    </p>
                  </div>
                  <div className="w-full mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-400">
                    <span className="truncate max-w-[140px]">Oleh: {ann.author}</span>
                    <span className="text-[#1D70B8] font-bold flex items-center space-x-1 group-hover:translate-x-0.5 transition-transform">
                      <span>Selengkapnya</span>
                      <ChevronRight className="w-3.5 h-3.5" />
                    </span>
                  </div>
                </button>
              ))}
            </div>
          </section>

          <section id="mahasiswa-kelas" className="scroll-mt-24">
            <div className="flex flex-wrap items-end justify-between gap-3 mb-5">
              <div>
                <h2 className="font-display text-xl sm:text-2xl font-bold text-[#0F2942] tracking-tight mt-0.5">
                  Daftar Mahasiswa Resmi Informatika A
                </h2>
              </div>

              <div className="relative w-full sm:w-64">
                <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={rosterSearchQuery}
                  onChange={(e) => setRosterSearchQuery(e.target.value)}
                  placeholder="Cari nama mahasiswa..."
                  className="w-full pl-9 pr-4 py-2 text-xs bg-white rounded-full border border-slate-200 text-[#0F2942] placeholder:text-slate-400 focus:border-[#1D70B8] focus:outline-none shadow-2xs"
                />
              </div>
            </div>

            <div className="sscasn-card overflow-hidden">
              <div data-lenis-prevent className="max-h-[420px] overflow-y-auto">
                <table className="w-full text-left text-xs border-collapse">
                  <thead className="sticky top-0 z-10 bg-[#F8FAFC] border-b border-slate-200 text-slate-500 font-bold uppercase text-[10px] tracking-[0.08em]">
                    <tr>
                      <th className="py-3.5 px-4 text-center w-12">No</th>
                      <th className="py-3.5 px-4">NIM</th>
                      <th className="py-3.5 px-4">Nama Lengkap</th>
                      <th className="py-3.5 px-4 text-center">L/P</th>
                      <th className="py-3.5 px-4 text-right sm:text-center">Status Akun</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 bg-white">
                    {filteredStudentsList.map((st, idx) => {
                      const cleanNim = (st.nim || '').trim();
                      const maskedNim = cleanNim.length > 4 ? cleanNim.slice(0, -4) + 'xxxx' : 'xxxx';
                      return (
                        <tr key={st.nim} className="hover:bg-[#F8FAFC] transition-colors">
                          <td className="py-3.5 px-4 text-center text-slate-400 font-medium">{idx + 1}</td>
                          <td className="py-3.5 px-4 font-mono font-semibold text-[#1D70B8]">
                            {maskedNim}
                          </td>
                          <td className="py-3.5 px-4 font-semibold text-[#0F2942]">{st.name}</td>
                          <td className="py-3.5 px-4 text-center text-slate-600">{st.gender}</td>
                          <td className="py-3.5 px-4 text-right sm:text-center">
                            {st.isPinSet ? (
                              <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-emerald-700">
                                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                                <span>Aktif</span>
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-slate-400">
                                <span className="w-1.5 h-1.5 rounded-full bg-slate-300" />
                                <span>Belum Set PIN</span>
                              </span>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
              <div className="px-5 py-3 bg-[#F8FAFC] border-t border-slate-100 text-[11px] text-slate-400">
                Demi privasi identitas, 4 digit terakhir NIM disensor. Hanya mahasiswa pada daftar ini yang dapat masuk ke portal.
              </div>
            </div>
          </section>
        </div>
      </div>

      {/* Modal: Detail Pengumuman */}
      <ModalDialog
        open={Boolean(selectedAnnouncement)}
        onClose={() => setSelectedAnnouncement(null)}
        labelledBy="announcement-modal-title"
        maxWidthClass="max-w-lg"
      >
        {selectedAnnouncement && (
          <div className="rounded-[20px] overflow-hidden flex flex-col max-h-[88dvh]">
            <div className="sscasn-hero-bg p-5 sm:p-6 text-white flex items-start justify-between shrink-0">
              <div className="pr-4">
                <span className="text-[10px] font-bold text-sky-200 uppercase tracking-[0.12em]">
                  {selectedAnnouncement.category}
                </span>
                <h1 id="announcement-modal-title" className="font-display text-base sm:text-lg font-bold mt-1 text-white leading-snug">
                  {selectedAnnouncement.title}
                </h1>
                <p className="text-xs text-sky-100 mt-1">
                  {selectedAnnouncement.date} • Diposting oleh: {selectedAnnouncement.author}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedAnnouncement(null)}
                aria-label="Tutup Detail Pengumuman"
                className="bg-white hover:bg-slate-100 text-[#0F2942] w-9 h-9 rounded-full flex items-center justify-center shrink-0 outline-none focus:outline-none"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div
              data-lenis-prevent
              className="p-6 overflow-y-auto space-y-4 flex-1 bg-[#F4F7FA] text-[#0F2942] text-xs sm:text-sm leading-relaxed whitespace-pre-line"
            >
              {selectedAnnouncement.content}
            </div>
            <div className="p-4 bg-white border-t border-slate-200 flex justify-end shrink-0">
              <button
                type="button"
                onClick={() => setSelectedAnnouncement(null)}
                className="px-5 py-2 rounded-full bg-[#1D70B8] hover:bg-[#155996] text-white text-xs font-bold outline-none focus:outline-none"
              >
                Tutup
              </button>
            </div>
          </div>
        )}
      </ModalDialog>

      {/* Mobile Double-Back to Exit Toast */}
      {showExitToast && (
        <div role="status" aria-live="polite" className="fixed bottom-24 md:bottom-6 left-1/2 -translate-x-1/2 z-50 bg-[#0F2942] text-white px-5 py-2.5 rounded-full shadow-2xl flex items-center space-x-2 text-xs font-semibold pointer-events-none">
          <span className="w-2 h-2 rounded-full bg-sky-400 animate-pulse" />
          <span>Tekan sekali lagi untuk keluar</span>
        </div>
      )}
    </div>
  );
}