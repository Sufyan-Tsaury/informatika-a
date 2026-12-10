'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import {
  GraduationCap,
  Clock,
  CheckCircle2,
  AlertCircle,
  Sparkles,
  KeyRound,
  ChevronDown,
  ChevronUp,
  ExternalLink,
  BookOpen,
  User,
  IdCard,
  Award,
  Users,
} from 'lucide-react';
import { appStore } from '@/lib/store';
import {
  Course,
  AttendanceSession,
  AttendanceRecord,
  Student,
  AuthSession,
  GroupSession,
  StudentSkill,
  SkillLevel,
} from '@/lib/types';
import { AttendanceBadge } from '@/components/common/Badge';
import { getSkillMeta, SKILL_LEVEL_LABELS, SKILL_OPTIONS } from '@/lib/groupingUtils';
import confetti from 'canvas-confetti';

export default function MahasiswaDashboard() {
  const router = useRouter();
  const [auth, setAuth] = useState<AuthSession | null>(null);
  const [student, setStudent] = useState<Student | null>(null);
  const [courses, setCourses] = useState<Course[]>([]);
  const [sessions, setSessions] = useState<AttendanceSession[]>([]);
  const [records, setRecords] = useState<AttendanceRecord[]>([]);
  const [groupSessions, setGroupSessions] = useState<GroupSession[]>([]);
  const [allStudents, setAllStudents] = useState<Student[]>([]);
  const [skillSavedMsg, setSkillSavedMsg] = useState<string | null>(null);

  // Pill Tab Switcher ala SSCASN ('PRESENSI' | 'KELOMPOK' | 'BIODATA')
  const [activeTab, setActiveTab] = useState<'PRESENSI' | 'KELOMPOK' | 'BIODATA'>('PRESENSI');

  // Self check-in state
  const [activeCheckinCode, setActiveCheckinCode] = useState('');
  const [checkinMsg, setCheckinMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // Expanded course row for meeting details
  const [expandedCourseId, setExpandedCourseId] = useState<string | null>(null);

  // Change PIN modal
  const [showPinModal, setShowPinModal] = useState(false);
  const [oldPin, setOldPin] = useState('');
  const [newPin, setNewPin] = useState('');
  const [pinChangeMsg, setPinChangeMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  useEffect(() => {
    const init = () => {
      const currentAuth = appStore.getAuth();
      if (!currentAuth || (!currentAuth.nim && currentAuth.role !== 'ADMIN')) {
        router.push('/login');
        return;
      }
      setAuth(currentAuth);

      if (currentAuth.nim) {
        const s = appStore.findStudentByNim(currentAuth.nim);
        setStudent(s || null);
      }

      setCourses(appStore.getCourses());
      setSessions(appStore.getSessions());
      setRecords(appStore.getRecords());
      setGroupSessions(appStore.getGroupSessions());
      setAllStudents(appStore.getStudents());
    };

    init();
    const unsub = appStore.subscribe(init);
    return () => unsub();
  }, [router]);

  if (!auth) {
    return (
      <div className="min-h-[70vh] flex items-center justify-center bg-[#F4F7FA]">
        <div className="w-8 h-8 border-4 border-[#1D70B8] border-t-transparent rounded-full animate-spin"></div>
      </div>
    );
  }

  const studentNim = (auth.nim || '').trim();
  const myPjCourses = (courses || []).filter((c) =>
    Array.isArray(c?.pjNims) && c.pjNims.some((pNim) => (pNim || '').trim() === studentNim)
  );

  const openSessions = (sessions || []).filter((s) => {
    if (!s?.isOpenForSelfCheckin) return false;
    const crs = (courses || []).find((c) => c?.id === s.courseId);
    if (!crs) return false;
    if (Array.isArray(crs.enrolledStudentNims) && crs.enrolledStudentNims.length > 0) {
      return crs.enrolledStudentNims.some((n) => (n || '').trim() === studentNim);
    }
    return true;
  });

  const myRecords = (records || []).filter((r) => (r?.studentNim || '').trim() === studentNim);
  const myHadir = myRecords.filter((r) => r.status === 'HADIR').length;
  const myIzin = myRecords.filter((r) => r.status === 'IZIN').length;
  const mySakit = myRecords.filter((r) => r.status === 'SAKIT').length;
  const myDispensasi = myRecords.filter((r) => r.status === 'DISPENSASI').length;
  const myAlpa = myRecords.filter((r) => r.status === 'ALPA').length;
  const totalRecorded = myRecords.length;
  const overallPercentage = totalRecorded > 0 ? (((myHadir + myDispensasi) / totalRecorded) * 100).toFixed(0) : '100';

  const handleSelfCheckin = (session: AttendanceSession) => {
    setCheckinMsg(null);
    if (!studentNim) return;

    if (session.checkinCode && activeCheckinCode.trim() !== session.checkinCode.trim()) {
      setCheckinMsg({
        type: 'error',
        text: 'Kode presensi salah. Silakan tanyakan kode presensi kepada PJ mata kuliah.',
      });
      return;
    }

    appStore.setAttendanceRecord(
      session.id,
      session.courseId,
      studentNim,
      'HADIR',
      'MANDIRI',
      'Presensi Mandiri via Portal'
    );

    try {
      confetti({
        particleCount: 70,
        spread: 60,
        origin: { y: 0.6 },
        colors: ['#1D70B8', '#38BDF8', '#10B981'],
      });
    } catch {}

    setCheckinMsg({
      type: 'success',
      text: `Presensi Pertemuan ke-${session.meetingNumber} Berhasil Tercatat!`,
    });
    setActiveCheckinCode('');
  };

  const handleChangePin = (e: React.FormEvent) => {
    e.preventDefault();
    setPinChangeMsg(null);
    if (!student) return;

    if (student.pin && oldPin.trim() !== student.pin.trim()) {
      setPinChangeMsg({ type: 'error', text: 'PIN lama yang Anda masukkan salah.' });
      return;
    }

    if (!/^\d{6}$/.test(newPin)) {
      setPinChangeMsg({ type: 'error', text: 'PIN baru harus terdiri dari 6 digit angka.' });
      return;
    }

    appStore.setStudentPin(student.nim, newPin);
    setPinChangeMsg({ type: 'success', text: 'PIN keamanan berhasil diperbarui!' });
    setOldPin('');
    setNewPin('');
    setTimeout(() => {
      setShowPinModal(false);
      setPinChangeMsg(null);
    }, 1200);
  };

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-6 pb-24 md:pb-12">
      {/* KARTU PROFIL ATAS ALA SSCASN (Top Blue Gradient Accent Bar) */}
      <div className="sscasn-profile-card p-6 sm:p-7">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start sm:items-center space-x-4">
            <div className="w-14 h-14 sm:w-16 sm:h-16 rounded-2xl bg-[#0B3B66] p-1.5 flex items-center justify-center border border-[#1D70B8]/30 shadow-xs flex-shrink-0">
              <img
                src="/logo.png"
                alt="Logo Informatika A"
                className="w-full h-full object-contain rounded-xl"
              />
            </div>
            <div>
              <h1 className="text-lg sm:text-2xl font-extrabold text-[#0F2942] uppercase tracking-tight">
                {auth.name}
              </h1>
              <div className="flex flex-wrap items-center gap-2 mt-1.5 text-xs">
                <span className="font-mono font-bold text-slate-600">
                  NIM: {studentNim || 'SUPERADMIN'}
                </span>
                <span className="text-slate-300">•</span>
                <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md bg-[#EBF5FF] text-[#1D70B8] border border-[#D0E4F7] font-semibold">
                  <IdCard className="w-3.5 h-3.5" />
                  <span>Informatika A</span>
                </span>
              </div>
            </div>
          </div>

          {/* Tombol Aksi Cepat di Kartu Profil */}
          <div className="flex flex-wrap items-center gap-2 self-start sm:self-center">
            {myPjCourses.length > 0 && (
              <Link
                href="/pj"
                className="btn-sscasn-primary px-4 py-2 rounded-xl text-xs font-bold flex items-center space-x-1.5"
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>Portal PJ ({myPjCourses.length} MK)</span>
              </Link>
            )}
            {student && (
              <button
                type="button"
                onClick={() => setShowPinModal(true)}
                className="btn-sscasn-secondary px-4 py-2 rounded-xl text-xs font-bold flex items-center space-x-1.5"
              >
                <KeyRound className="w-3.5 h-3.5 text-[#1D70B8]" />
                <span>Ganti PIN</span>
              </button>
            )}
          </div>
        </div>
      </div>

      {/* PILL TAB SWITCHER ALA SSCASN (Riwayat Presensi, Kelompok Belajar, Biodata) */}
      <div className="bg-slate-200/75 p-1.5 rounded-2xl border border-slate-200/80 grid grid-cols-3 gap-1.5">
        <button
          type="button"
          onClick={() => setActiveTab('PRESENSI')}
          className={`py-2.5 px-3 rounded-xl text-xs sm:text-sm font-bold flex items-center justify-center space-x-2 transition-all ${
            activeTab === 'PRESENSI'
              ? 'bg-white text-[#1D70B8] shadow-xs'
              : 'text-slate-600 hover:text-[#0F2942]'
          }`}
        >
          <GraduationCap className="w-4 h-4 shrink-0" />
          <span className="truncate">Presensi & Matkul</span>
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('KELOMPOK')}
          className={`py-2.5 px-3 rounded-xl text-xs sm:text-sm font-bold flex items-center justify-center space-x-2 transition-all ${
            activeTab === 'KELOMPOK'
              ? 'bg-white text-[#1D70B8] shadow-xs'
              : 'text-slate-600 hover:text-[#0F2942]'
          }`}
        >
          <Users className="w-4 h-4 shrink-0" />
          <span className="truncate">Kelompok Saya</span>
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('BIODATA')}
          className={`py-2.5 px-3 rounded-xl text-xs sm:text-sm font-bold flex items-center justify-center space-x-2 transition-all ${
            activeTab === 'BIODATA'
              ? 'bg-white text-[#1D70B8] shadow-xs'
              : 'text-slate-600 hover:text-[#0F2942]'
          }`}
        >
          <User className="w-4 h-4 shrink-0" />
          <span className="truncate">Biodata & Skill</span>
        </button>
      </div>

      {/* Active Check-in Alert Section (Muncul otomatis jika sesi presensi dibuka PJ) */}
      {openSessions.length > 0 && (
        <div className="sscasn-card p-5 sm:p-6 border-[#1D70B8]/40 bg-gradient-to-br from-white to-[#EBF5FF]/40 space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-2.5">
              <span className="relative flex h-3 w-3">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-3 w-3 bg-emerald-500"></span>
              </span>
              <h2 className="text-sm sm:text-base font-extrabold text-[#0F2942]">
                Sesi Presensi Mandiri Sedang Dibuka ({openSessions.length})
              </h2>
            </div>
            <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
              Aktif Sekarang
            </span>
          </div>

          {checkinMsg && (
            <div
              className={`p-3.5 rounded-xl text-xs flex items-center space-x-2 ${
                checkinMsg.type === 'success'
                  ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                  : 'bg-rose-50 text-rose-800 border border-rose-200'
              }`}
            >
              {checkinMsg.type === 'success' ? (
                <CheckCircle2 className="w-4 h-4 flex-shrink-0 text-emerald-600" />
              ) : (
                <AlertCircle className="w-4 h-4 flex-shrink-0 text-rose-600" />
              )}
              <span className="font-semibold">{checkinMsg.text}</span>
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {openSessions.map((sess) => {
              const crs = courses.find((c) => c.id === sess.courseId);
              const alreadyChecked = records.find(
                (r) => r.sessionId === sess.id && r.studentNim.trim() === studentNim.trim()
              );

              return (
                <div
                  key={sess.id}
                  className="bg-white rounded-2xl p-4 sm:p-5 border border-[#D0E4F7] shadow-xs flex flex-col justify-between space-y-3.5"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 text-[11px] font-mono font-bold px-2.5 py-0.5 rounded-full bg-[#EBF5FF] text-[#1D70B8] border border-[#D0E4F7]">
                        Pertemuan Ke-{sess.meetingNumber}
                      </span>
                      {alreadyChecked ? (
                        <span className="px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 font-bold text-xs flex items-center space-x-1">
                          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                          <span>Hadir Terverifikasi</span>
                        </span>
                      ) : (
                        <span className="px-2.5 py-0.5 rounded-full bg-[#FFF1F2] text-[#E11D48] border border-rose-200 font-bold text-xs animate-pulse">
                          Belum Presensi
                        </span>
                      )}
                    </div>

                    <h3 className="font-extrabold text-[#0F2942] text-base mt-2.5 leading-snug">
                      {crs?.name}
                    </h3>
                    <p className="text-xs text-slate-500 flex items-center space-x-1.5 mt-0.5">
                      <GraduationCap className="w-3.5 h-3.5 text-[#1D70B8] flex-shrink-0" />
                      <span>{crs?.dosen}</span>
                    </p>
                  </div>

                  <div className="bg-[#F8FAFC] p-3 rounded-xl border border-slate-200/80 text-xs space-y-1">
                    <div className="flex items-start space-x-2">
                      <span className="text-slate-400 font-medium text-[11px] flex-shrink-0">Topik:</span>
                      <span className="font-semibold text-[#0F2942] line-clamp-1">{sess.topic}</span>
                    </div>
                    <div className="flex items-center space-x-1.5 text-[11px] text-[#E11D48] font-semibold">
                      <Clock className="w-3 h-3 flex-shrink-0" />
                      <span>{sess.date} ({sess.startTime} - {sess.endTime} WIB)</span>
                    </div>
                  </div>

                  {alreadyChecked ? (
                    <div className="flex items-center justify-between pt-2 text-xs border-t border-slate-100">
                      <span className="text-[11px] text-emerald-700 font-bold flex items-center space-x-1">
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                        <span>Presensi Mandiri Tercatat</span>
                      </span>
                      <span className="text-[10px] font-mono text-slate-400">
                        {alreadyChecked.timestamp || 'Tervalidasi'}
                      </span>
                    </div>
                  ) : (
                    <div className="space-y-2.5 pt-2 border-t border-slate-100">
                      {sess.checkinCode && (
                        <div>
                          <label className="block text-[11px] font-bold text-slate-600 mb-1">
                            Masukkan Kode Presensi dari PJ:
                          </label>
                          <input
                            type="text"
                            maxLength={6}
                            placeholder="Kode 4 angka"
                            value={activeCheckinCode}
                            onChange={(e) => setActiveCheckinCode(e.target.value)}
                            className="w-full px-3 py-2 text-center font-mono text-sm tracking-widest rounded-xl bg-[#F4F7FA] text-[#0F2942] border border-slate-300 font-bold focus:bg-white focus:ring-2 focus:ring-[#1D70B8] focus:outline-none"
                          />
                        </div>
                      )}
                      <button
                        type="button"
                        onClick={() => handleSelfCheckin(sess)}
                        className="btn-sscasn-primary w-full py-2.5 rounded-xl font-bold text-xs flex items-center justify-center space-x-1.5"
                      >
                        <CheckCircle2 className="w-4 h-4" />
                        <span>Kirim Presensi Hadir Sekarang</span>
                      </button>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {activeTab === 'BIODATA' ? (
        /* TAB 2: BIODATA DIRI & STATISTIK KEHADIRAN ALA SSCASN */
        <div className="space-y-6 animate-fade-in">
          {/* Statistik Ringkas */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            <div className="sscasn-card p-4 sm:p-5">
              <p className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Tingkat Kehadiran</p>
              <div className="flex items-center justify-between gap-2 mt-1">
                <p className="text-2xl font-extrabold text-[#1D70B8]">{overallPercentage}%</p>
                <span
                  className={`text-[10px] font-extrabold px-2 py-0.5 rounded-full border ${
                    Number(overallPercentage) >= 80
                      ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                      : Number(overallPercentage) >= 75
                      ? 'bg-amber-50 text-amber-700 border-amber-200'
                      : 'bg-rose-50 text-rose-700 border-rose-200'
                  }`}
                >
                  {Number(overallPercentage) >= 80 ? 'Aman UAS' : Number(overallPercentage) >= 75 ? 'Waspada' : 'Kritis (<75%)'}
                </span>
              </div>
              <p className="text-[11px] text-slate-500 mt-0.5">Batas minimal hadir 75%</p>
            </div>
            <div className="sscasn-card p-4 sm:p-5">
              <p className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Hadir</p>
              <p className="text-2xl font-extrabold text-emerald-600 mt-1">{myHadir} Sesi</p>
              <p className="text-[11px] text-slate-500 mt-0.5">Tervalidasi di kelas</p>
            </div>
            <div className="sscasn-card p-4 sm:p-5">
              <p className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Izin / Sakit</p>
              <p className="text-2xl font-extrabold text-sky-600 mt-1">{myIzin + mySakit} Sesi</p>
              <p className="text-[11px] text-slate-500 mt-0.5">Dengan konfirmasi</p>
            </div>
            <div className="sscasn-card p-4 sm:p-5">
              <p className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Alpa</p>
              <p className="text-2xl font-extrabold text-[#E11D48] mt-1">{myAlpa} Sesi</p>
              <p className="text-[11px] text-slate-500 mt-0.5">Tanpa keterangan</p>
            </div>
          </div>

          {/* Kartu Biodata Mahasiswa */}
          <div className="sscasn-card p-6 space-y-5">
            <div className="flex items-center justify-between border-b border-slate-100 pb-4">
              <div className="flex items-center space-x-2.5">
                <div className="w-9 h-9 rounded-xl bg-[#EBF5FF] text-[#1D70B8] flex items-center justify-center">
                  <User className="w-4 h-4" />
                </div>
                <div>
                  <h2 className="text-base font-extrabold text-[#0F2942]">Biodata Akademik Mahasiswa</h2>
                  <p className="text-xs text-slate-500">Data identitas terdaftar pada sistem Portal Informatika A</p>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
              <div className="p-3.5 rounded-xl bg-[#F8FAFC] border border-slate-200/80">
                <span className="text-[11px] font-semibold text-slate-400 uppercase">Nama Lengkap</span>
                <p className="font-bold text-[#0F2942] text-sm mt-0.5">{auth.name}</p>
              </div>
              <div className="p-3.5 rounded-xl bg-[#F8FAFC] border border-slate-200/80">
                <span className="text-[11px] font-semibold text-slate-400 uppercase">Nomor Induk Mahasiswa (NIM)</span>
                <p className="font-mono font-bold text-[#1D70B8] text-sm mt-0.5">{studentNim || '-'}</p>
              </div>
              <div className="p-3.5 rounded-xl bg-[#F8FAFC] border border-slate-200/80">
                <span className="text-[11px] font-semibold text-slate-400 uppercase">Program Studi</span>
                <p className="font-bold text-[#0F2942] text-sm mt-0.5">Teknik Informatika • Kelas A</p>
              </div>
              <div className="p-3.5 rounded-xl bg-[#F8FAFC] border border-slate-200/80">
                <span className="text-[11px] font-semibold text-slate-400 uppercase">Platform</span>
                <p className="font-bold text-[#0F2942] text-sm mt-0.5">Portal Akademik & Literasi Digital</p>
              </div>
              <div className="p-3.5 rounded-xl bg-[#F8FAFC] border border-slate-200/80">
                <span className="text-[11px] font-semibold text-slate-400 uppercase">Jenis Kelamin</span>
                <p className="font-bold text-[#0F2942] text-sm mt-0.5">
                  {student?.gender === 'L' ? 'Laki-laki' : student?.gender === 'P' ? 'Perempuan' : '-'}
                </p>
              </div>
              <div className="p-3.5 rounded-xl bg-[#F8FAFC] border border-slate-200/80">
                <span className="text-[11px] font-semibold text-slate-400 uppercase">Peran Penanggung Jawab (PJ)</span>
                <p className="font-bold text-[#0F2942] text-sm mt-0.5">
                  {myPjCourses.length > 0 ? myPjCourses.map((c) => c.name).join(', ') : 'Mahasiswa Reguler'}
                </p>
              </div>
            </div>
          </div>

          {/* Profil Kemampuan untuk Pembagian Kelompok Otomatis */}
          {student && (
            <div className="sscasn-card p-6 space-y-4">
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <div className="flex items-center space-x-2.5">
                  <div className="w-9 h-9 rounded-xl bg-[#EBF5FF] text-[#1D70B8] flex items-center justify-center">
                    <Sparkles className="w-4 h-4" />
                  </div>
                  <div>
                    <h2 className="text-base font-extrabold text-[#0F2942]">
                      Profil Kemampuan Kolaboratif
                    </h2>
                    <p className="text-xs text-slate-500">
                      Digunakan oleh sistem pembagi kelompok agar keahlian yang sama tidak menumpuk dalam satu kelompok.
                    </p>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                <div>
                  <label className="block font-bold text-slate-600 mb-1.5">
                    Bidang Kemampuan Utama
                  </label>
                  <select
                    value={student.primarySkill || 'UMUM'}
                    onChange={(e) => {
                      appStore.updateStudent(student.nim, {
                        primarySkill: e.target.value as StudentSkill,
                      });
                      setSkillSavedMsg('Kemampuan utama berhasil diperbarui.');
                      setTimeout(() => setSkillSavedMsg(null), 2500);
                    }}
                    className="w-full px-3 py-2.5 rounded-xl border border-slate-200 bg-white text-[#0F2942] font-bold focus:outline-none focus:ring-2 focus:ring-[#1D70B8]/25"
                  >
                    {SKILL_OPTIONS.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block font-bold text-slate-600 mb-1.5">
                    Tingkat Penguasaan
                  </label>
                  <select
                    value={student.skillLevel || 2}
                    onChange={(e) => {
                      appStore.updateStudent(student.nim, {
                        skillLevel: Number(e.target.value) as SkillLevel,
                      });
                      setSkillSavedMsg('Tingkat kemampuan berhasil diperbarui.');
                      setTimeout(() => setSkillSavedMsg(null), 2500);
                    }}
                    className="w-full px-3 py-2.5 rounded-xl border border-slate-200 bg-white text-[#0F2942] font-bold focus:outline-none focus:ring-2 focus:ring-[#1D70B8]/25"
                  >
                    <option value={1}>Level 1 — {SKILL_LEVEL_LABELS[1]}</option>
                    <option value={2}>Level 2 — {SKILL_LEVEL_LABELS[2]}</option>
                    <option value={3}>Level 3 — {SKILL_LEVEL_LABELS[3]}</option>
                  </select>
                </div>
              </div>

              {skillSavedMsg && (
                <p className="text-xs font-bold text-emerald-600 flex items-center space-x-1.5">
                  <CheckCircle2 className="w-4 h-4" />
                  <span>{skillSavedMsg}</span>
                </p>
              )}
            </div>
          )}
        </div>
      ) : activeTab === 'KELOMPOK' ? (
        /* TAB: KELOMPOK BELAJAR SAYA */
        <div className="space-y-4 animate-fade-in">
          <div className="sscasn-card p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-start space-x-3">
              <div className="w-10 h-10 rounded-xl bg-[#EBF5FF] text-[#1D70B8] border border-[#D0E4F7] flex items-center justify-center shrink-0">
                <Users className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-base sm:text-lg font-extrabold text-[#0F2942]">
                  Kelompok Belajar & Proyek Kelas
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Kelompok dibentuk secara otomatis oleh PJ Matkul dengan filter sebaran kemampuan agar setiap tim saling melengkapi.
                </p>
              </div>
            </div>
            {student && (
              <span
                className={`text-xs font-bold px-3 py-1.5 rounded-full border self-start sm:self-center ${
                  getSkillMeta(student.primarySkill).badgeClass
                }`}
              >
                Skill Anda: {getSkillMeta(student.primarySkill).shortLabel}
              </span>
            )}
          </div>

          {(() => {
            const publishedSessions = groupSessions.filter((gs) => gs.isPublished);
            const mySessions = studentNim
              ? publishedSessions.filter((gs) =>
                  gs.groups.some((g) => g.memberNims.some((n) => n.trim() === studentNim))
                )
              : publishedSessions;

            if (mySessions.length === 0) {
              return (
                <div className="sscasn-card p-8 text-center space-y-2">
                  <Users className="w-8 h-8 text-slate-300 mx-auto" />
                  <p className="text-sm font-bold text-[#0F2942]">Belum Ada Kelompok Dipublikasikan</p>
                  <p className="text-xs text-slate-500">
                    Jika PJ Matkul sudah membuat dan mempublikasikan pembagian kelompok, daftar anggota tim Anda akan muncul di sini.
                  </p>
                </div>
              );
            }

            return mySessions.map((session) => {
              const course = courses.find((c) => c.id === session.courseId);
              const myGroup = studentNim
                ? session.groups.find((g) => g.memberNims.some((n) => n.trim() === studentNim))
                : session.groups[0];

              return (
                <div key={session.id} className="sscasn-card p-5 space-y-4">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-100 pb-3">
                    <div>
                      <div className="flex items-center flex-wrap gap-2">
                        <h3 className="text-sm font-extrabold text-[#0F2942]">{session.title}</h3>
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-[#EBF5FF] text-[#1D70B8]">
                          {session.strategy === 'BALANCED' ? 'Skill-Balanced' : 'Acak'}
                        </span>
                      </div>
                      <p className="text-xs text-slate-500 mt-0.5">
                        Mata Kuliah: <span className="font-bold text-[#0F2942]">{course?.name || session.courseId}</span>
                      </p>
                    </div>
                    {myGroup && (
                      <span className="text-xs font-extrabold px-3 py-1 rounded-xl bg-emerald-50 text-emerald-700 border border-emerald-200 self-start sm:self-center">
                        Anda di {myGroup.name}
                      </span>
                    )}
                  </div>

                  {myGroup && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                      {myGroup.memberNims.map((nim) => {
                        const member = allStudents.find((s) => s.nim.trim() === nim.trim());
                        const meta = getSkillMeta(member?.primarySkill);
                        const isMe = nim.trim() === studentNim;
                        return (
                          <div
                            key={nim}
                            className={`p-3 rounded-xl border text-xs flex items-center justify-between gap-2 ${
                              isMe
                                ? 'bg-[#EBF5FF]/60 border-[#1D70B8]/40'
                                : 'bg-[#F8FAFC] border-slate-200/80'
                            }`}
                          >
                            <div className="min-w-0">
                              <p className="font-bold text-[#0F2942] truncate">
                                {member?.name || nim} {isMe && '(Anda)'}
                              </p>
                              <p className="text-[11px] font-mono text-slate-500">{nim}</p>
                            </div>
                            <span className={`text-[10px] font-bold px-2 py-0.5 rounded border shrink-0 ${meta.badgeClass}`}>
                              {meta.shortLabel}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            });
          })()}
        </div>
      ) : (
        /* TAB 1: RIWAYAT PRESENSI & DAFTAR MATA KULIAH (Gaya Tabel Riwayat Pendidikan SSCASN) */
        <div className="sscasn-card overflow-hidden animate-fade-in">
          <div className="p-5 sm:p-6 border-b border-slate-200/80 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-start space-x-3">
              <div className="w-10 h-10 rounded-xl bg-[#EBF5FF] text-[#1D70B8] border border-[#D0E4F7] flex items-center justify-center flex-shrink-0">
                <BookOpen className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-base sm:text-lg font-extrabold text-[#0F2942]">
                  Riwayat Presensi & Mata Kuliah
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Klik pada baris mata kuliah untuk melihat rincian pertemuan dan status kehadiran Anda.
                </p>
              </div>
            </div>

            <div className="flex items-center space-x-2 self-start sm:self-center">
              <span className="text-xs font-extrabold px-3.5 py-1.5 rounded-full bg-[#EBF5FF] text-[#1D70B8] border border-[#D0E4F7]">
                Kehadiran: {overallPercentage}%
              </span>
              <span className="text-xs font-bold px-3.5 py-1.5 rounded-full bg-slate-100 text-slate-600">
                {courses.length} Mata Kuliah
              </span>
            </div>
          </div>

          {/* Header Kolom Gaya Tabel SSCASN (Desktop) */}
          <div className="hidden md:grid md:grid-cols-12 gap-4 px-6 py-3 bg-[#F4F7FA] border-b border-slate-200 text-[11px] font-extrabold text-slate-500 uppercase tracking-wider">
            <div className="col-span-1">No</div>
            <div className="col-span-2">Kode / SKS</div>
            <div className="col-span-5">Mata Kuliah & Dosen Pengampu</div>
            <div className="col-span-3 text-right">Rekap Kehadiran</div>
            <div className="col-span-1 text-right">Detail</div>
          </div>

          <div className="divide-y divide-slate-100">
            {courses.map((c, idx) => {
              const courseSessions = sessions
                .filter((s) => s.courseId === c.id)
                .sort((a, b) => a.meetingNumber - b.meetingNumber);

              const courseRecords = myRecords.filter((r) => r.courseId === c.id);
              const isExpanded = expandedCourseId === c.id;

              const cHadir = courseRecords.filter((r) => r.status === 'HADIR').length;
              const cIzin = courseRecords.filter((r) => r.status === 'IZIN').length;
              const cSakit = courseRecords.filter((r) => r.status === 'SAKIT').length;
              const cAlpa = courseRecords.filter((r) => r.status === 'ALPA').length;

              const isEnrolled =
                !c.enrolledStudentNims ||
                c.enrolledStudentNims.length === 0 ||
                c.enrolledStudentNims.some((n) => n.trim() === studentNim.trim());

              return (
                <div key={c.id} className="transition-colors">
                  <div
                    onClick={() => setExpandedCourseId(isExpanded ? null : c.id)}
                    className={`p-4 sm:px-6 sm:py-4 grid grid-cols-1 md:grid-cols-12 gap-3 md:gap-4 items-center cursor-pointer hover:bg-[#F8FAFC] transition-colors ${
                      !isEnrolled ? 'opacity-60 bg-slate-50/50' : ''
                    }`}
                  >
                    {/* No */}
                    <div className="hidden md:block md:col-span-1 text-xs font-bold text-slate-400">
                      {idx + 1}
                    </div>

                    {/* Kode & SKS Badge (Gaya Jenjang/Tingkat SSCASN) */}
                    <div className="md:col-span-2 flex items-center md:block gap-2">
                      <span className="inline-block px-2.5 py-1 rounded-lg bg-[#EBF5FF] text-[#1D70B8] border border-[#D0E4F7] font-mono font-bold text-xs">
                        {c.code}
                      </span>
                      <span className="block text-[11px] font-semibold text-slate-500 md:mt-1">
                        {c.sks} SKS
                      </span>
                    </div>

                    {/* Nama Mata Kuliah & Dosen */}
                    <div className="md:col-span-5">
                      <div className="flex items-center flex-wrap gap-2">
                        <h3 className="text-sm font-extrabold text-[#0F2942]">{c.name}</h3>
                        {!isEnrolled && (
                          <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-slate-200 text-slate-600">
                            Tidak Mengontrak
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-slate-500 mt-0.5">{c.dosen}</p>
                      <p className="text-[11px] text-slate-400 mt-0.5">
                        {c.day}, {c.time} • {c.room}
                      </p>
                    </div>

                    {/* Rekap Kehadiran */}
                    <div className="md:col-span-3 md:text-right text-xs">
                      {isEnrolled ? (
                        <>
                          <div className="flex items-center md:justify-end flex-wrap gap-1.5">
                            <span className="px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 font-bold text-[11px]">
                              {cHadir} Hadir
                            </span>
                            {cIzin > 0 && (
                              <span className="px-2 py-0.5 rounded-full bg-sky-50 text-sky-700 border border-sky-200 font-semibold text-[11px]">
                                {cIzin} Izin
                              </span>
                            )}
                            {cSakit > 0 && (
                              <span className="px-2 py-0.5 rounded-full bg-amber-50 text-amber-700 border border-amber-200 font-semibold text-[11px]">
                                {cSakit} Sakit
                              </span>
                            )}
                            {cAlpa > 0 && (
                              <span className="px-2 py-0.5 rounded-full bg-[#FFF1F2] text-[#E11D48] border border-rose-200 font-semibold text-[11px]">
                                {cAlpa} Alpa
                              </span>
                            )}
                          </div>
                          <p className="text-[11px] text-slate-400 mt-1">
                            {courseSessions.length} Pertemuan Terlaksana
                          </p>
                        </>
                      ) : (
                        <p className="text-slate-400 text-xs italic">Beban SKS tidak diambil</p>
                      )}
                    </div>

                    {/* Tombol Aksi Expand */}
                    <div className="md:col-span-1 flex justify-end">
                      <div className="w-8 h-8 rounded-lg bg-[#EBF5FF] text-[#1D70B8] flex items-center justify-center">
                        {isExpanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                      </div>
                    </div>
                  </div>

                  {/* Expanded Meeting Sessions Breakdown */}
                  {isExpanded && (
                    <div className="px-5 pb-5 pt-3 bg-[#F4F7FA] border-t border-slate-200/70 animate-in fade-in duration-150">
                      <div className="flex items-center justify-between mb-3 text-xs">
                        <span className="font-extrabold text-[#0F2942] uppercase tracking-wider text-[11px]">
                          Rincian Pertemuan & Status Kehadiran
                        </span>
                        {c.driveLink && (
                          <a
                            href={c.driveLink}
                            target="_blank"
                            rel="noreferrer"
                            className="text-[#1D70B8] hover:underline flex items-center space-x-1 font-bold"
                          >
                            <span>Buka Drive Materi</span>
                            <ExternalLink className="w-3 h-3" />
                          </a>
                        )}
                      </div>

                      {courseSessions.length === 0 ? (
                        <p className="text-xs text-slate-500 py-3 italic bg-white px-4 rounded-xl border border-slate-200">
                          Belum ada sesi presensi yang dibuat oleh PJ untuk mata kuliah ini.
                        </p>
                      ) : (
                        <div className="space-y-2">
                          {courseSessions.map((sess) => {
                            const r = courseRecords.find((rec) => rec.sessionId === sess.id);
                            const stt = r ? r.status : 'ALPA';

                            return (
                              <div
                                key={sess.id}
                                className="bg-white p-3.5 rounded-xl border border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs"
                              >
                                <div>
                                  <div className="flex items-center space-x-2">
                                    <span className="font-extrabold text-[#0F2942]">
                                      Pertemuan Ke-{sess.meetingNumber}
                                    </span>
                                    <span className="text-[#E11D48] font-mono text-[11px] font-semibold">
                                      ({sess.date} • {sess.startTime} WIB)
                                    </span>
                                  </div>
                                  <p className="text-slate-600 text-[11px] mt-0.5">
                                    Materi: <em>&quot;{sess.topic}&quot;</em>
                                  </p>
                                </div>

                                <div className="flex items-center space-x-3">
                                  <AttendanceBadge status={stt} />
                                  {r?.notes && (
                                    <span className="text-[11px] text-slate-400 italic">
                                      {r.notes}
                                    </span>
                                  )}
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Change PIN Modal */}
      {showPinModal && (
        <div className="fixed inset-0 z-50 bg-[#0F2942]/55 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-sm w-full p-6 shadow-2xl border border-slate-200">
            <h3 className="text-base font-extrabold text-[#0F2942] mb-1">Ganti PIN Keamanan</h3>
            <p className="text-xs text-slate-500 mb-4">
              Perbarui 6-digit PIN keamanan untuk akun {student?.name}.
            </p>

            {pinChangeMsg && (
              <div
                className={`p-3 rounded-xl text-xs mb-3 flex items-center space-x-2 ${
                  pinChangeMsg.type === 'success'
                    ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                    : 'bg-rose-50 text-rose-800 border border-rose-200'
                }`}
              >
                <span className="font-semibold">{pinChangeMsg.text}</span>
              </div>
            )}

            <form onSubmit={handleChangePin} className="space-y-3 text-xs">
              {student?.isPinSet && (
                <div>
                  <label className="block font-bold text-slate-700 mb-1">PIN Saat Ini</label>
                  <input
                    type="password"
                    maxLength={6}
                    value={oldPin}
                    onChange={(e) => setOldPin(e.target.value.replace(/\D/g, ''))}
                    className="w-full px-3 py-2 text-center font-mono tracking-widest rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-[#1D70B8]"
                    required
                  />
                </div>
              )}

              <div>
                <label className="block font-bold text-slate-700 mb-1">PIN Baru (6-Digit)</label>
                <input
                  type="password"
                  maxLength={6}
                  value={newPin}
                  onChange={(e) => setNewPin(e.target.value.replace(/\D/g, ''))}
                  placeholder="Contoh: 654321"
                  className="w-full px-3 py-2 text-center font-mono tracking-widest rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-[#1D70B8]"
                  required
                />
              </div>

              <div className="pt-2 flex items-center space-x-2">
                <button
                  type="button"
                  onClick={() => setShowPinModal(false)}
                  className="btn-sscasn-secondary w-1/2 py-2.5 rounded-full font-bold"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="btn-sscasn-primary w-1/2 py-2.5 rounded-full font-bold"
                >
                  Simpan PIN
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
