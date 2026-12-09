'use client';

import React, { useState, useEffect, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import {
  Sparkles,
  BookOpen,
  Calendar,
  Clock,
  CheckCircle2,
  Plus,
  Download,
  Printer,
  Trash2,
  Lock,
  ExternalLink,
  Users,
  FolderDown,
  Search,
  Check,
  MapPin,
  Unlock,
  ArrowLeft,
  X,
} from 'lucide-react';
import { appStore } from '@/lib/store';
import {
  Course,
  AttendanceSession,
  AttendanceRecord,
  Student,
  AuthSession,
  AttendanceStatus,
  CourseMaterial,
} from '@/lib/types';
import { AttendanceBadge } from '@/components/common/Badge';
import AttendanceSheetPrint from '@/components/attendance/AttendanceSheetPrint';
import { exportSingleSessionCsv, exportMatrixAttendanceCsv } from '@/lib/exportUtils';
import confetti from 'canvas-confetti';

const INDONESIAN_DAYS = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];

export default function PjDashboard() {
  const router = useRouter();
  const [auth, setAuth] = useState<AuthSession | null>(() => {
    if (typeof window !== 'undefined') return appStore.getAuth();
    return null;
  });
  const [courses, setCourses] = useState<Course[]>(() => {
    if (typeof window !== 'undefined') return appStore.getCourses();
    return [];
  });
  const [students, setStudents] = useState<Student[]>(() => {
    if (typeof window !== 'undefined') return appStore.getStudents();
    return [];
  });
  const [sessions, setSessions] = useState<AttendanceSession[]>(() => {
    if (typeof window !== 'undefined') return appStore.getSessions();
    return [];
  });
  const [records, setRecords] = useState<AttendanceRecord[]>(() => {
    if (typeof window !== 'undefined') return appStore.getRecords();
    return [];
  });
  const [materials, setMaterials] = useState<CourseMaterial[]>(() => {
    if (typeof window !== 'undefined') return appStore.getMaterials();
    return [];
  });

  const [activeCourseId, setActiveCourseId] = useState<string>('');
  const [activeSessionId, setActiveSessionId] = useState<string>('');
  const [adminSimulateOpen, setAdminSimulateOpen] = useState(false);
  const [pjManualOverride, setPjManualOverride] = useState(false);
  const [activeTab, setActiveTab] = useState<'ABSENSI' | 'ARSIP' | 'MATERI'>('ABSENSI');

  // Inline Manual Session Form State & Modals
  const [isCreatingSessionInline, setIsCreatingSessionInline] = useState(false);
  const [showPrintModal, setShowPrintModal] = useState(false);
  const [showAddMaterialModal, setShowAddMaterialModal] = useState(false);
  const [showEnrollModal, setShowEnrollModal] = useState(false);
  const [enrollStudentNims, setEnrollStudentNims] = useState<string[]>([]);
  const [searchEnrollQuery, setSearchEnrollQuery] = useState('');

  const [toastNotice, setToastNotice] = useState<string | null>(null);

  const getLocalDateString = (d: Date = new Date()): string => {
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  };

  // New session manual form state
  const [newMeetingNum, setNewMeetingNum] = useState<number>(1);
  const [newDate, setNewDate] = useState<string>(getLocalDateString());
  const [newStartTime, setNewStartTime] = useState<string>('08:00');
  const [newEndTime, setNewEndTime] = useState<string>('09:40');
  const [newTopic, setNewTopic] = useState<string>('');
  const [newSelfCheckin, setNewSelfCheckin] = useState<boolean>(true);
  const [newCheckinCode, setNewCheckinCode] = useState<string>('2501');

  // New material form
  const [matTitle, setMatTitle] = useState('');
  const [matType, setMatType] = useState<'RPS' | 'MODUL' | 'MAKALAH' | 'PPT' | 'TUGAS' | 'LINK'>('MODUL');
  const [matUrl, setMatUrl] = useState('');
  const [matDesc, setMatDesc] = useState('');

  const [searchStudent, setSearchStudent] = useState('');

  const today = useMemo(() => new Date(), []);
  const todayDayName = useMemo(() => INDONESIAN_DAYS[today.getDay()], [today]);
  const todayDateStr = useMemo(() => getLocalDateString(today), [today]);

  useEffect(() => {
    const update = () => {
      const currentAuth = appStore.getAuth();
      if (!currentAuth) {
        router.push('/login');
        return;
      }
      setAuth(currentAuth);

      const allCourses = appStore.getCourses();
      setCourses(allCourses);
      setStudents(appStore.getStudents());
      setSessions(appStore.getSessions());
      setRecords(appStore.getRecords());
      setMaterials(appStore.getMaterials());

      const cleanUserNim = String(currentAuth?.nim || '').trim();
      const myCourses = (allCourses || []).filter((c) =>
        currentAuth?.role === 'ADMIN' ||
        (Array.isArray(c?.pjNims) && c.pjNims.some((pNim) => String(pNim || '').trim() === cleanUserNim))
      );

      if (myCourses.length > 0 && currentAuth?.role === 'MAHASISWA') {
        const promotedAuth = {
          ...currentAuth,
          role: 'PJ' as const,
          assignedCourseIds: myCourses.map((c) => c.id),
        };
        appStore.setAuth(promotedAuth);
        setAuth(promotedAuth);
      }

      setActiveCourseId((prev) => {
        if (currentAuth?.role === 'ADMIN') {
          return prev || (allCourses[0]?.id ?? '');
        }
        if (prev && myCourses.some((c) => c.id === prev)) {
          return prev;
        }
        if (myCourses.length > 0) {
          return myCourses[0].id;
        }
        return prev || (allCourses[0]?.id ?? '');
      });
    };

    update();
    const unsub = appStore.subscribe(update);
    return () => unsub();
  }, [router]);

  const showToast = (msg: string) => {
    setToastNotice(msg);
    setTimeout(() => {
      setToastNotice(null);
    }, 3000);
  };

  const activeCourse = courses.find((c) => c.id === activeCourseId) || courses[0];

  const userNim = String(auth?.nim || '').trim();
  const isAdmin = auth?.role === 'ADMIN';

  const enrolledCourseStudents = useMemo(() => {
    if (!activeCourse) return students;
    if (activeCourse.enrolledStudentNims && activeCourse.enrolledStudentNims.length > 0) {
      const cleanSet = new Set(activeCourse.enrolledStudentNims.map((n) => String(n).trim()));
      return students.filter((s) => cleanSet.has(String(s.nim).trim()));
    }
    return students;
  }, [activeCourse, students]);

  const myAssignedCourses = useMemo(() => {
    const cleanUserNim = String(auth?.nim || '').trim();
    return courses.filter((c) =>
      isAdmin ||
      (Array.isArray(c?.pjNims) && c.pjNims.some((pNim) => String(pNim || '').trim() === cleanUserNim))
    );
  }, [courses, auth, isAdmin]);

  useEffect(() => {
    setIsCreatingSessionInline(false);
  }, [activeCourse?.id]);

  const isUserAssignedToActiveCourse =
    isAdmin ||
    Boolean(
      activeCourse &&
      (
        (Array.isArray(activeCourse.pjNims) &&
          activeCourse.pjNims.some((pNim) => String(pNim || '').trim() === userNim)) ||
        (Array.isArray(auth?.assignedCourseIds) &&
          auth.assignedCourseIds.includes(activeCourse.id))
      )
    );

  const isCourseDayToday = activeCourse
    ? (activeCourse.day || '').toLowerCase().trim().includes(todayDayName.toLowerCase().trim())
    : false;

  const activeCourseSessions = sessions
    .filter((s) => s.courseId === activeCourse?.id)
    .sort((a, b) => b.meetingNumber - a.meetingNumber);

  const todaySession = activeCourseSessions.find((s) => s.date === todayDateStr);

  const isAttendanceUnlocked =
    isCourseDayToday ||
    Boolean(todaySession) ||
    (isAdmin && adminSimulateOpen) ||
    pjManualOverride;

  const currentSession =
    activeCourseSessions.find((s) => s.id === activeSessionId) ||
    todaySession ||
    activeCourseSessions[0] ||
    null;

  const currentRecords = currentSession
    ? records.filter((r) => r.sessionId === currentSession.id)
    : [];

  // Auto-initialize all enrolled students to HADIR if a session exists with zero records
  useEffect(() => {
    if (
      activeCourse &&
      currentSession &&
      isUserAssignedToActiveCourse &&
      enrolledCourseStudents.length > 0 &&
      currentRecords.length === 0
    ) {
      appStore.batchMarkAll(currentSession.id, activeCourse.id, 'HADIR', 'PJ');
    }
  }, [activeCourse?.id, currentSession?.id, isUserAssignedToActiveCourse, enrolledCourseStudents.length, currentRecords.length]);

  if (!auth || !activeCourse) {
    return (
      <div className="min-h-[70vh] bg-[#F4F7FA] flex flex-col items-center justify-center space-y-3">
        <div className="w-9 h-9 border-4 border-[#1D70B8] border-t-transparent rounded-full animate-spin"></div>
        <p className="text-xs text-slate-500 font-semibold animate-pulse">Menyiapkan Portal Penanggung Jawab...</p>
      </div>
    );
  }

  const handleOpenEnrollModal = () => {
    if (!activeCourse) return;
    if (activeCourse.enrolledStudentNims && activeCourse.enrolledStudentNims.length > 0) {
      setEnrollStudentNims([...activeCourse.enrolledStudentNims]);
    } else {
      setEnrollStudentNims(students.map((s) => s.nim));
    }
    setSearchEnrollQuery('');
    setShowEnrollModal(true);
  };

  const handleToggleEnrollStudent = (nim: string) => {
    setEnrollStudentNims((prev) =>
      prev.includes(nim) ? prev.filter((n) => n !== nim) : [...prev, nim]
    );
  };

  const handleSelectAllEnrollStudents = () => {
    setEnrollStudentNims(students.map((s) => s.nim));
  };

  const handleDeselectAllEnrollStudents = () => {
    setEnrollStudentNims([]);
  };

  const handleSaveEnrollment = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeCourse) return;
    appStore.setCourseEnrolledStudents(activeCourse.id, enrollStudentNims);
    showToast(`Peserta MK "${activeCourse.name}" diperbarui (${enrollStudentNims.length} mhs).`);
    try {
      confetti({ particleCount: 50, spread: 60, origin: { y: 0.6 }, colors: ['#1D70B8', '#38BDF8', '#10B981'] });
    } catch {}
    setShowEnrollModal(false);
  };

  const handleOpenInlineNewSession = () => {
    if (!activeCourse) return;
    const nextNum = activeCourseSessions.length + 1;
    const timeParts = (activeCourse.time || '').replace('WIB', '').replace(/\./g, ':').split('-');
    const defaultStart = timeParts[0]?.trim() || '08:00';
    const defaultEnd = timeParts[1]?.trim() || '09:40';

    setNewMeetingNum(nextNum);
    setNewDate(getLocalDateString());
    setNewStartTime(defaultStart);
    setNewEndTime(defaultEnd);
    setNewTopic('');
    setNewSelfCheckin(true);
    setNewCheckinCode(`${Math.floor(1000 + Math.random() * 9000)}`);
    setIsCreatingSessionInline(true);
  };

  const handleStartTodaySessionReturn = (): AttendanceSession | null => {
    if (!activeCourse) return null;
    const existing = sessions.find(
      (s) => s.courseId === activeCourse.id && s.date === todayDateStr
    );
    if (existing) return existing;

    const nextMeetingNumber = activeCourseSessions.length + 1;
    const timeParts = activeCourse.time.replace('WIB', '').split('-');
    const startTime = timeParts[0]?.trim() || '07:30';
    const endTime = timeParts[1]?.trim() || '09:10';

    const created = appStore.createSession({
      courseId: activeCourse.id,
      meetingNumber: nextMeetingNumber,
      date: todayDateStr,
      startTime,
      endTime,
      topic: `Perkuliahan Pertemuan ke-${nextMeetingNumber}`,
      dosenPresent: true,
      isOpenForSelfCheckin: true,
      checkinCode: `${Math.floor(1000 + Math.random() * 9000)}`,
      createdByNim: userNim || 'PJ',
    });

    appStore.batchMarkAll(created.id, activeCourse.id, 'HADIR', 'PJ');
    setActiveSessionId(created.id);
    return created;
  };

  const handleStatusChange = (
    studentNim: string,
    newStatus: AttendanceStatus,
    notes?: string
  ) => {
    if (!activeCourse) return;
    if (!isUserAssignedToActiveCourse) {
      showToast(`Akses ditolak: NIM (${userNim}) belum terdaftar sebagai PJ di MK ini.`);
      return;
    }

    let targetSession: AttendanceSession | null = currentSession;
    if (!targetSession) {
      targetSession = handleStartTodaySessionReturn();
    }
    if (!targetSession) return;

    appStore.setAttendanceRecord(
      targetSession.id,
      activeCourse.id,
      String(studentNim).trim(),
      newStatus,
      'PJ',
      notes
    );
    showToast(`Status ${studentNim} diubah ke ${newStatus}`);
  };

  const handleMarkAllHadir = () => {
    if (!activeCourse) return;
    if (!isUserAssignedToActiveCourse) {
      showToast(`Akses ditolak: NIM (${userNim}) belum terdaftar sebagai PJ di MK ini.`);
      return;
    }
    let targetSession: AttendanceSession | null = currentSession;
    if (!targetSession) {
      targetSession = handleStartTodaySessionReturn();
    }
    if (!targetSession) return;

    appStore.batchMarkAll(targetSession.id, activeCourse.id, 'HADIR', 'PJ');
    showToast(`Seluruh ${enrolledCourseStudents.length} Mahasiswa Peserta ditandai HADIR!`);
    try {
      confetti({ particleCount: 60, spread: 70, origin: { y: 0.6 }, colors: ['#1D70B8', '#38BDF8', '#10B981'] });
    } catch {}
  };

  const handleDeleteSession = (sessId: string) => {
    if (!isUserAssignedToActiveCourse) return;
    if (confirm('Apakah Anda yakin ingin menghapus sesi pertemuan ini beserta data presensinya?')) {
      appStore.deleteSession(sessId);
      if (activeSessionId === sessId) {
        setActiveSessionId('');
      }
      showToast('Sesi pertemuan berhasil dihapus.');
    }
  };

  const handleCreateSession = (e: React.FormEvent) => {
    e.preventDefault();
    if (!isUserAssignedToActiveCourse || !activeCourse) return;

    const safeMeeting = Math.max(1, Number(newMeetingNum) || 1);
    const created = appStore.createSession({
      courseId: activeCourse.id,
      meetingNumber: safeMeeting,
      date: newDate,
      startTime: newStartTime,
      endTime: newEndTime,
      topic: newTopic.trim() || `Perkuliahan Pertemuan ke-${safeMeeting}`,
      dosenPresent: true,
      isOpenForSelfCheckin: newSelfCheckin,
      checkinCode: newSelfCheckin ? newCheckinCode : undefined,
      createdByNim: userNim || 'ADMIN',
    });

    appStore.batchMarkAll(created.id, activeCourse.id, 'HADIR', 'PJ');
    setIsCreatingSessionInline(false);
    setActiveSessionId(created.id);
    setActiveTab('ABSENSI');
    setNewTopic('');
    showToast(`Pertemuan ke-${safeMeeting} berhasil dibuat.`);
  };

  const handleAddMaterial = (e: React.FormEvent) => {
    e.preventDefault();
    if (!isUserAssignedToActiveCourse || !activeCourse) return;

    appStore.addMaterial({
      courseId: activeCourse.id,
      title: matTitle,
      type: matType,
      url: matUrl,
      description: matDesc,
      uploadedBy: `PJ ${auth.name}`,
    });

    setShowAddMaterialModal(false);
    setMatTitle('');
    setMatUrl('');
    setMatDesc('');
    showToast('Materi perkuliahan berhasil diunggah.');
  };

  const renderInlineNewSessionForm = () => {
    if (!isCreatingSessionInline || !activeCourse) return null;

    return (
      <div className="p-3 sm:p-4 rounded-xl bg-[#F4F7FA] border border-[#D0E4F7] space-y-2.5 animate-in fade-in duration-150">
        <div className="flex items-center justify-between pb-2 border-b border-slate-200/80">
          <div>
            <span className="text-[10px] font-extrabold uppercase tracking-wider text-[#1D70B8] block">
              Pengaturan Sesi Manual
            </span>
            <h4 className="text-xs font-extrabold text-[#0F2942]">
              Buka Sesi Baru — {activeCourse.name}
            </h4>
          </div>
          <button
            type="button"
            onClick={() => setIsCreatingSessionInline(false)}
            className="p-1 rounded-lg text-slate-400 hover:text-[#0F2942] hover:bg-white transition-colors"
            title="Tutup Form"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleCreateSession} className="space-y-2.5 text-xs">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            <div>
              <label className="block font-bold text-[#0F2942] mb-1 text-[11px]">Pertemuan Ke-</label>
              <input
                type="number"
                min={1}
                max={32}
                value={newMeetingNum}
                onChange={(e) => setNewMeetingNum(Number(e.target.value))}
                className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white font-bold text-[#0F2942] focus:outline-none focus:border-[#1D70B8]"
                required
              />
            </div>

            <div>
              <label className="block font-bold text-[#0F2942] mb-1 text-[11px]">Tanggal</label>
              <input
                type="date"
                value={newDate}
                onChange={(e) => setNewDate(e.target.value)}
                className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white font-bold text-[#0F2942] focus:outline-none focus:border-[#1D70B8]"
                required
              />
            </div>

            <div>
              <label className="block font-bold text-[#0F2942] mb-1 text-[11px]">Jam Mulai</label>
              <input
                type="time"
                value={newStartTime}
                onChange={(e) => setNewStartTime(e.target.value)}
                className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white font-mono font-bold text-[#0F2942] focus:outline-none focus:border-[#1D70B8]"
                required
              />
            </div>

            <div>
              <label className="block font-bold text-[#0F2942] mb-1 text-[11px]">Jam Selesai</label>
              <input
                type="time"
                value={newEndTime}
                onChange={(e) => setNewEndTime(e.target.value)}
                className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white font-mono font-bold text-[#0F2942] focus:outline-none focus:border-[#1D70B8]"
                required
              />
            </div>
          </div>

          <div>
            <label className="block font-bold text-[#0F2942] mb-1 text-[11px]">
              Materi / Topik Pembahasan
            </label>
            <input
              type="text"
              placeholder={`Contoh: Perkuliahan Pertemuan ke-${newMeetingNum}`}
              value={newTopic}
              onChange={(e) => setNewTopic(e.target.value)}
              className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white font-medium text-[#0F2942] focus:outline-none focus:border-[#1D70B8]"
              required
            />
          </div>

          <div className="p-2.5 bg-white border border-[#D0E4F7] rounded-lg flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <label className="flex items-center space-x-2 cursor-pointer">
              <input
                type="checkbox"
                checked={newSelfCheckin}
                onChange={(e) => setNewSelfCheckin(e.target.checked)}
                className="w-3.5 h-3.5 rounded text-[#1D70B8] focus:ring-[#1D70B8]"
              />
              <div>
                <span className="font-bold text-[#0F2942] block text-[11px]">
                  Buka Presensi Mandiri Mahasiswa
                </span>
                <span className="text-[10px] text-slate-500">
                  Bagikan kode token kepada mahasiswa yang hadir di kelas.
                </span>
              </div>
            </label>

            {newSelfCheckin && (
              <div className="flex items-center space-x-2 shrink-0">
                <label className="text-[11px] font-bold text-slate-600 whitespace-nowrap">
                  Token:
                </label>
                <input
                  type="text"
                  maxLength={6}
                  value={newCheckinCode}
                  onChange={(e) => setNewCheckinCode(e.target.value)}
                  placeholder="2501"
                  className="w-20 px-2 py-1 font-mono text-center tracking-widest rounded-lg border border-[#D0E4F7] bg-[#EBF5FF]/60 font-extrabold text-[#1D70B8] focus:outline-none focus:border-[#1D70B8]"
                />
              </div>
            )}
          </div>

          <div className="flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={() => setIsCreatingSessionInline(false)}
              className="btn-sscasn-secondary px-3 py-1.5 rounded-full font-bold text-xs"
            >
              Batal
            </button>
            <button
              type="submit"
              className="btn-sscasn-primary px-3.5 py-1.5 rounded-full font-bold text-xs flex items-center space-x-1"
            >
              <Check className="w-3.5 h-3.5" />
              <span>Simpan & Buka Sesi</span>
            </button>
          </div>
        </form>
      </div>
    );
  };

  const filteredStudents = (enrolledCourseStudents || [])
    .filter(
      (s) =>
        (s?.name || '').toLowerCase().includes(searchStudent.toLowerCase()) ||
        (s?.nim || '').includes(searchStudent)
    )
    .sort((a, b) => String(a?.nim || '').trim().localeCompare(String(b?.nim || '').trim(), undefined, { numeric: true }));

  let hadirCount = 0;
  let izinCount = 0;
  let sakitCount = 0;
  let alpaCount = 0;
  let dispensasiCount = 0;

  (enrolledCourseStudents || []).forEach((st) => {
    const cleanStNim = String(st?.nim || '').trim();
    const rec = (currentRecords || []).find((r) => String(r?.studentNim || '').trim() === cleanStNim);
    // Default awalan adalah HADIR
    const status: AttendanceStatus = rec ? rec.status : 'HADIR';
    if (status === 'HADIR') hadirCount++;
    else if (status === 'IZIN') izinCount++;
    else if (status === 'SAKIT') sakitCount++;
    else if (status === 'DISPENSASI') dispensasiCount++;
    else alpaCount++;
  });

  return (
    <>
      <div className={`w-full max-w-6xl mx-auto px-3 sm:px-6 py-4 sm:py-6 space-y-4 pb-20 md:pb-10 ${showPrintModal ? 'print:hidden' : ''}`}>
        {/* Toast Feedback */}
        {toastNotice && (
          <div className="fixed bottom-5 right-4 left-4 sm:left-auto sm:right-6 z-50 bg-[#0B3B66] text-white px-3.5 py-2.5 rounded-xl shadow-lg border border-sky-400/30 flex items-center space-x-2 text-xs font-semibold animate-in fade-in slide-in-from-bottom-4">
            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
            <span>{toastNotice}</span>
          </div>
        )}

        {/* Top Breadcrumb Navigation */}
        <div className="flex items-center justify-between text-xs text-slate-500">
          <div className="flex items-center space-x-1.5">
            <Link
              href="/mahasiswa"
              replace
              className="hover:text-[#0F2942] flex items-center space-x-1 font-bold text-[#1D70B8] transition-colors"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Portal Mahasiswa</span>
            </Link>
            <span>/</span>
            <span className="font-bold text-[#0F2942]">Portal PJ Presensi</span>
          </div>

          <div className="flex items-center space-x-1.5">
            <Link
              href="/"
              replace
              className="px-3 py-1 rounded-full bg-white hover:bg-[#EBF5FF] text-slate-600 hover:text-[#1D70B8] border border-slate-200 text-[11px] font-bold transition-all"
            >
              Beranda
            </Link>
            {isAdmin && (
              <Link
                href="/admin"
                replace
                className="btn-sscasn-primary px-3 py-1 rounded-full text-[11px] font-bold"
              >
                Admin Panel
              </Link>
            )}
          </div>
        </div>

        {/* Course Selector Grid (Tetap Bulat Seperti Awal) */}
        <div className="space-y-2.5">
          <div className="flex items-center justify-between">
            <h2 className="text-xs sm:text-sm font-extrabold text-[#0F2942] uppercase tracking-wider flex items-center space-x-2">
              <BookOpen className="w-4 h-4 text-[#1D70B8]" />
              <span>Pilih Mata Kuliah ({courses.length})</span>
            </h2>
            <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-[#EBF5FF] text-[#1D70B8] border border-[#D0E4F7]">
              {myAssignedCourses.length} Ditugaskan ke Anda
            </span>
          </div>

          <div className="sscasn-card p-3.5 sm:p-5">
            <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-6 gap-y-4 gap-x-2 sm:gap-3.5 py-0.5">
              {courses.map((c) => {
                const isAssigned =
                  isAdmin ||
                  (Array.isArray(c?.pjNims) && c.pjNims.some((pNim) => String(pNim || '').trim() === userNim));
                const isTodayMK = (c?.day || '').toLowerCase().trim().includes(todayDayName.toLowerCase().trim());
                const isSelected = c.id === activeCourseId;
                const isPjToday = isAssigned && isTodayMK;

                return (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => {
                      setActiveCourseId(c.id);
                      setActiveSessionId('');
                    }}
                    className={`group flex flex-col items-center text-center focus:outline-none transition-all hover:-translate-y-0.5 ${
                      isSelected ? 'opacity-100' : 'opacity-85 hover:opacity-100'
                    }`}
                  >
                    <div
                      className={`relative w-14 h-14 sm:w-16 sm:h-16 rounded-full p-1 transition-all flex flex-col items-center justify-center border-2 ${
                        isPjToday
                          ? isSelected
                            ? 'bg-[#1D70B8] text-white border-[#0B3B66] ring-4 ring-[#1D70B8]/25 shadow-md'
                            : 'bg-[#1D70B8] text-white border-[#38BDF8] shadow-sm'
                          : isAssigned
                          ? isSelected
                            ? 'bg-[#EBF5FF] text-[#1D70B8] border-[#1D70B8] ring-4 ring-[#1D70B8]/20 shadow-sm'
                            : 'bg-[#EBF5FF]/80 text-[#1D70B8] border-[#D0E4F7] hover:border-[#1D70B8]'
                          : isSelected
                          ? 'bg-slate-100 text-slate-600 border-slate-400 ring-4 ring-slate-200'
                          : 'bg-slate-50 text-slate-400 border-slate-200 hover:bg-slate-100'
                      }`}
                    >
                      {isPjToday ? (
                        <>
                          <BookOpen className="w-4 h-4 sm:w-5 sm:h-5 text-white group-hover:scale-110 transition-transform mb-0.5" />
                          <span className="text-[8px] font-extrabold uppercase tracking-wider text-sky-100">
                            Buka
                          </span>
                          <span className="absolute -top-0.5 -right-0.5 w-3 h-3 rounded-full bg-emerald-500 border-2 border-white shadow-xs animate-pulse" />
                        </>
                      ) : (
                        <>
                          <Lock className={`w-4 h-4 sm:w-5 sm:h-5 mb-0.5 ${isAssigned ? 'text-[#1D70B8]' : 'text-slate-400'}`} />
                          <span className={`text-[8px] font-bold ${isAssigned ? 'text-[#1D70B8]' : 'text-slate-400'}`}>
                            {isAssigned ? c.day : 'Kunci'}
                          </span>
                        </>
                      )}
                    </div>

                    <h3 className={`mt-1.5 font-bold text-[10px] sm:text-xs line-clamp-2 leading-tight px-0.5 max-w-[95px] sm:max-w-[115px] ${
                      isSelected ? 'text-[#1D70B8] font-extrabold' : 'text-[#0F2942] group-hover:text-[#1D70B8]'
                    }`}>
                      {c.name}
                    </h3>
                    <span className="text-[9px] text-slate-400 font-semibold line-clamp-1 mt-0.5">
                      {c.day ? `${c.day}` : c.code}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* ISOLATION NOTICE IF NOT ASSIGNED */}
        {!isUserAssignedToActiveCourse && activeCourse && (
          <div className="sscasn-card p-3.5 bg-[#F8FAFC] flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2.5">
            <div className="flex items-center space-x-2.5">
              <div className="w-9 h-9 rounded-xl bg-slate-200/80 text-slate-600 flex items-center justify-center shrink-0">
                <Lock className="w-4 h-4" />
              </div>
              <div>
                <h3 className="text-xs font-extrabold text-[#0F2942]">
                  Akses Terkunci: Anda bukan PJ untuk {activeCourse.name}
                </h3>
                <p className="text-[11px] text-slate-500">
                  Silakan pilih mata kuliah yang ditugaskan kepada Anda pada daftar di atas.
                </p>
              </div>
            </div>
            {myAssignedCourses.length > 0 && (
              <button
                type="button"
                onClick={() => setActiveCourseId(myAssignedCourses[0].id)}
                className="btn-sscasn-primary px-3.5 py-1.5 rounded-full text-xs font-bold flex items-center space-x-1.5 shrink-0"
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>Buka MK Saya</span>
              </button>
            )}
          </div>
        )}

        {/* MAIN CONTENT FOR AUTHORIZED USER (Compact & Responsive Layout) */}
        {isUserAssignedToActiveCourse && activeCourse && (
          <div className="space-y-3">
            {/* Compact Active Course Overview Card */}
            <div className="sscasn-profile-card p-3.5 sm:p-4 flex flex-col md:flex-row md:items-center justify-between gap-3">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="text-[10px] sm:text-[11px] font-mono font-bold px-2 py-0.5 rounded-full bg-[#EBF5FF] text-[#1D70B8] border border-[#D0E4F7]">
                    {activeCourse.code} • {activeCourse.sks} SKS
                  </span>
                  <span className="text-[10px] sm:text-[11px] text-slate-500 font-bold">
                    Sem {activeCourse.semester}
                  </span>
                  {isCourseDayToday ? (
                    <span className="inline-flex items-center space-x-1 text-[10px] sm:text-[11px] font-bold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
                      <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                      <span>Hari Ini ({activeCourse.day})</span>
                    </span>
                  ) : (
                    <span className="inline-flex items-center space-x-1 text-[10px] sm:text-[11px] font-semibold px-2 py-0.5 rounded-full bg-slate-100 text-slate-600 border border-slate-200">
                      <Clock className="w-3 h-3 text-slate-500" />
                      <span>Jadwal: {activeCourse.day}</span>
                    </span>
                  )}
                </div>

                <h2 className="text-base sm:text-lg font-extrabold text-[#0F2942] mt-1 leading-snug">
                  {activeCourse.name}
                </h2>
                <div className="flex flex-wrap items-center gap-y-0.5 gap-x-2.5 text-[11px] text-slate-600 mt-0.5">
                  <span>
                    Dosen: <strong className="text-[#0F2942]">{activeCourse.dosen}</strong>
                  </span>
                  <span className="text-slate-300">•</span>
                  <span className="flex items-center space-x-1 text-[#E11D48] font-semibold">
                    <Clock className="w-3 h-3" />
                    <span>{activeCourse.time}</span>
                  </span>
                  <span className="text-slate-300">•</span>
                  <span className="flex items-center space-x-1">
                    <MapPin className="w-3 h-3 text-[#1D70B8]" />
                    <span>{activeCourse.room}</span>
                  </span>
                </div>
              </div>

              {/* Compact Top Toolbar Actions */}
              <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={handleOpenEnrollModal}
                  className="btn-sscasn-secondary px-3 py-1.5 rounded-full text-[11px] sm:text-xs font-bold flex items-center space-x-1"
                >
                  <Users className="w-3.5 h-3.5 text-[#1D70B8] shrink-0" />
                  <span>Peserta ({enrolledCourseStudents.length})</span>
                </button>

                <button
                  type="button"
                  onClick={() =>
                    exportMatrixAttendanceCsv(
                      activeCourse,
                      activeCourseSessions,
                      enrolledCourseStudents,
                      records
                    )
                  }
                  title="Download Rekapitulasi Presensi Semester"
                  className="px-3 py-1.5 bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 rounded-full text-[11px] sm:text-xs font-bold transition-colors flex items-center space-x-1"
                >
                  <Download className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                  <span>Rekap Excel</span>
                </button>

                {isAdmin && (
                  <button
                    type="button"
                    onClick={() => {
                      const next = !adminSimulateOpen;
                      setAdminSimulateOpen(next);
                      showToast(
                        next
                          ? 'Mode Simulasi Admin: Form absensi dibuka paksa.'
                          : 'Mode Simulasi Admin: Dinonaktifkan.'
                      );
                    }}
                    className={`px-3 py-1.5 rounded-full text-[11px] sm:text-xs font-bold transition-all flex items-center space-x-1 border ${
                      adminSimulateOpen
                        ? 'bg-[#1D70B8] text-white border-[#1D70B8]'
                        : 'bg-[#0B3B66] text-white border-[#0B3B66] hover:bg-[#0F2942]'
                    }`}
                  >
                    <Unlock className="w-3 h-3" />
                    <span>{adminSimulateOpen ? 'Simulasi Aktif' : 'Simulasi Buka'}</span>
                  </button>
                )}
              </div>
            </div>

            {/* COMPACT PILL TAB SWITCHER */}
            <div className="bg-slate-200/75 p-1 rounded-xl border border-slate-200/80 grid grid-cols-3 gap-1 text-xs font-bold">
              <button
                type="button"
                onClick={() => setActiveTab('ABSENSI')}
                className={`py-1.5 px-2 rounded-lg transition-all flex items-center justify-center space-x-1.5 ${
                  activeTab === 'ABSENSI'
                    ? 'bg-white text-[#1D70B8] shadow-2xs'
                    : 'text-slate-600 hover:text-[#0F2942]'
                }`}
              >
                <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                <span className="truncate">Presensi</span>
                {isCourseDayToday && (
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-ping shrink-0"></span>
                )}
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('ARSIP')}
                className={`py-1.5 px-2 rounded-lg transition-all flex items-center justify-center space-x-1.5 ${
                  activeTab === 'ARSIP'
                    ? 'bg-white text-[#1D70B8] shadow-2xs'
                    : 'text-slate-600 hover:text-[#0F2942]'
                }`}
              >
                <Calendar className="w-3.5 h-3.5 shrink-0" />
                <span className="truncate">Arsip ({activeCourseSessions.length})</span>
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('MATERI')}
                className={`py-1.5 px-2 rounded-lg transition-all flex items-center justify-center space-x-1.5 ${
                  activeTab === 'MATERI'
                    ? 'bg-white text-[#1D70B8] shadow-2xs'
                    : 'text-slate-600 hover:text-[#0F2942]'
                }`}
              >
                <FolderDown className="w-3.5 h-3.5 shrink-0" />
                <span className="truncate">Materi ({materials.filter((m) => m.courseId === activeCourse.id).length})</span>
              </button>
            </div>

            {/* TAB 1: ABSENSI MAHASISWA */}
            {activeTab === 'ABSENSI' && (
              <div className="space-y-3">
                {!isAttendanceUnlocked ? (
                  <div className="sscasn-card p-5 sm:p-7 text-center space-y-2.5">
                    <div className="w-11 h-11 rounded-2xl bg-[#EBF5FF] text-[#1D70B8] mx-auto flex items-center justify-center border border-[#D0E4F7]">
                      <Lock className="w-5 h-5" />
                    </div>
                    <div className="max-w-md mx-auto space-y-1">
                      <span className="text-[10px] font-extrabold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-[#EBF5FF] text-[#1D70B8] border border-[#D0E4F7]">
                        Presensi Terkunci
                      </span>
                      <h3 className="text-sm font-extrabold text-[#0F2942] pt-1">
                        Dibuka Hari {activeCourse.day} ({activeCourse.time})
                      </h3>
                      <p className="text-xs text-slate-500 leading-relaxed">
                        Jadwal perkuliahan di Ruang {activeCourse.room}. Hari ini adalah hari {todayDayName}.
                      </p>

                      {(isAdmin || isUserAssignedToActiveCourse) && (
                        <div className="pt-2 flex flex-wrap items-center justify-center gap-2">
                          <button
                            type="button"
                            onClick={() => {
                              setPjManualOverride(true);
                              showToast('Presensi dibuka untuk sesi kuliah pengganti / tambahan.');
                            }}
                            className="btn-sscasn-primary px-3.5 py-1.5 rounded-full text-xs font-bold inline-flex items-center space-x-1.5"
                          >
                            <Unlock className="w-3.5 h-3.5" />
                            <span>Buka Presensi (Kuliah Pengganti)</span>
                          </button>
                          {isAdmin && (
                            <button
                              type="button"
                              onClick={() => {
                                setAdminSimulateOpen(true);
                                showToast('Mode Uji Coba Admin diaktifkan!');
                              }}
                              className="px-3.5 py-1.5 bg-[#0B3B66] hover:bg-[#0F2942] text-white text-xs font-bold rounded-full transition-all inline-flex items-center space-x-1.5"
                            >
                              <Unlock className="w-3.5 h-3.5 text-sky-300" />
                              <span>Simulasi Admin</span>
                            </button>
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {/* Compact Attendance Session Header & Controls */}
                    <div className="sscasn-card p-3 sm:p-4 space-y-2.5">
                      <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-slate-100">
                        <div className="flex items-center gap-1.5">
                          <span className="inline-flex items-center space-x-1 px-2.5 py-1 rounded-full text-[11px] font-extrabold bg-[#EBF5FF] text-[#1D70B8] border border-[#D0E4F7]">
                            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></span>
                            <span>Pertemuan Ke-{currentSession ? currentSession.meetingNumber : activeCourseSessions.length + 1}</span>
                          </span>
                          {currentSession && (
                            <div className="inline-flex items-center space-x-1 px-2 py-1 rounded-full bg-[#F4F7FA] border border-slate-200 text-[#0F2942] text-[11px] font-bold">
                              <Calendar className="w-3 h-3 text-[#1D70B8]" />
                              <input
                                type="date"
                                value={currentSession.date}
                                onChange={(e) => {
                                  if (e.target.value) {
                                    appStore.updateSession(currentSession.id, { date: e.target.value });
                                    showToast(`Tanggal sesi diubah menjadi ${e.target.value}`);
                                  }
                                }}
                                className="bg-transparent text-[11px] font-bold text-[#0F2942] focus:outline-none cursor-pointer"
                                title="Ubah tanggal pertemuan"
                              />
                            </div>
                          )}
                        </div>

                        <div className="flex flex-wrap items-center gap-1.5">
                          {currentSession && (
                            <>
                              <button
                                type="button"
                                onClick={() => setShowPrintModal(true)}
                                className="px-2.5 py-1 bg-[#0B3B66] hover:bg-[#0F2942] text-white text-[11px] font-bold rounded-full transition-all flex items-center space-x-1"
                                title="Cetak Berita Acara & Absensi Resmi (PDF)"
                              >
                                <Printer className="w-3 h-3 text-sky-300 shrink-0" />
                                <span>Cetak PDF</span>
                              </button>
                              <button
                                type="button"
                                onClick={() =>
                                  exportSingleSessionCsv(
                                    activeCourse,
                                    currentSession,
                                    enrolledCourseStudents,
                                    currentRecords
                                  )
                                }
                                className="btn-sscasn-secondary px-2.5 py-1 text-[11px] font-bold rounded-full flex items-center space-x-1"
                                title="Unduh Data CSV"
                              >
                                <Download className="w-3 h-3 text-emerald-600 shrink-0" />
                                <span>CSV</span>
                              </button>
                            </>
                          )}
                          <button
                            type="button"
                            onClick={() => {
                              if (isCreatingSessionInline) {
                                setIsCreatingSessionInline(false);
                              } else {
                                handleOpenInlineNewSession();
                              }
                            }}
                            className={`px-2.5 py-1 text-[11px] font-bold rounded-full flex items-center space-x-1 transition-all ${
                              isCreatingSessionInline
                                ? 'bg-[#EBF5FF] text-[#1D70B8] border border-[#1D70B8]'
                                : 'btn-sscasn-secondary'
                            }`}
                            title="Buka atau Jadwalkan Sesi Baru Manual"
                          >
                            <Plus className="w-3 h-3 text-[#1D70B8]" />
                            <span>{isCreatingSessionInline ? 'Tutup' : 'Sesi Manual'}</span>
                          </button>
                        </div>
                      </div>

                      {/* FORM SESI MANUAL INLINE */}
                      {renderInlineNewSessionForm()}

                      {/* Slim 5 Status Counters + Tandai Semua Hadir */}
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                        <div className="grid grid-cols-5 gap-1.5 flex-1 text-center">
                          <div className="py-1 px-1 rounded-lg bg-emerald-50 text-emerald-800 border border-emerald-200 flex flex-col sm:flex-row items-center justify-center sm:gap-1.5">
                            <span className="text-[10px] font-semibold text-emerald-700">Hadir</span>
                            <strong className="text-xs font-extrabold">{hadirCount}</strong>
                          </div>
                          <div className="py-1 px-1 rounded-lg bg-[#EBF5FF] text-[#1D70B8] border border-[#D0E4F7] flex flex-col sm:flex-row items-center justify-center sm:gap-1.5">
                            <span className="text-[10px] font-semibold">Izin</span>
                            <strong className="text-xs font-extrabold">{izinCount}</strong>
                          </div>
                          <div className="py-1 px-1 rounded-lg bg-amber-50 text-amber-800 border border-amber-200 flex flex-col sm:flex-row items-center justify-center sm:gap-1.5">
                            <span className="text-[10px] font-semibold text-amber-700">Sakit</span>
                            <strong className="text-xs font-extrabold">{sakitCount}</strong>
                          </div>
                          <div className="py-1 px-1 rounded-lg bg-purple-50 text-purple-800 border border-purple-200 flex flex-col sm:flex-row items-center justify-center sm:gap-1.5">
                            <span className="text-[10px] font-semibold text-purple-700">Disp</span>
                            <strong className="text-xs font-extrabold">{dispensasiCount}</strong>
                          </div>
                          <div className="py-1 px-1 rounded-lg bg-[#FFF1F2] text-[#E11D48] border border-rose-200 flex flex-col sm:flex-row items-center justify-center sm:gap-1.5">
                            <span className="text-[10px] font-semibold">Alfa</span>
                            <strong className="text-xs font-extrabold">{alpaCount}</strong>
                          </div>
                        </div>

                        <button
                          type="button"
                          onClick={handleMarkAllHadir}
                          className="btn-sscasn-primary py-1.5 px-3.5 rounded-full font-bold text-[11px] sm:text-xs flex items-center justify-center space-x-1 shrink-0"
                        >
                          <Check className="w-3.5 h-3.5 stroke-[2.5]" />
                          <span>Tandai Semua Hadir</span>
                        </button>
                      </div>
                    </div>

                    {/* DAFTAR MAHASISWA & TOMBOL STATUS */}
                    <div className="sscasn-card overflow-hidden">
                      <div className="p-2.5 sm:p-3.5 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                        <div className="relative w-full sm:w-64">
                          <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                          <input
                            type="text"
                            placeholder="Cari nama atau NIM..."
                            value={searchStudent}
                            onChange={(e) => setSearchStudent(e.target.value)}
                            className="w-full pl-8 pr-3 py-1.5 text-xs rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-[#1D70B8] bg-[#F8FAFC] focus:bg-white text-[#0F2942]"
                          />
                        </div>
                        <span className="text-[11px] text-slate-500 font-semibold">
                          Total <strong className="text-[#0F2942]">{filteredStudents.length}</strong> Mahasiswa Peserta
                        </span>
                      </div>

                      {/* MOBILE COMPACT CARD VIEW */}
                      <div className="block md:hidden divide-y divide-slate-100">
                        {filteredStudents.map((st, idx) => {
                          const rec = currentRecords.find(
                            (r) => String(r.studentNim).trim() === String(st.nim).trim()
                          );
                          const currentStatus: AttendanceStatus = rec ? rec.status : 'HADIR';

                          return (
                            <div key={st.nim} className="p-2.5 space-y-1.5 hover:bg-[#F8FAFC] transition-colors">
                              <div className="flex items-center justify-between gap-2">
                                <div className="min-w-0">
                                  <div className="flex items-center space-x-1.5">
                                    <span className="text-[11px] font-mono font-bold text-slate-400">
                                      {idx + 1}.
                                    </span>
                                    <h4 className="text-xs font-extrabold text-[#0F2942] truncate">{st.name}</h4>
                                  </div>
                                  <p className="text-[10px] font-mono text-slate-500">
                                    {st.nim} • {st.gender}
                                  </p>
                                </div>
                                <div className="shrink-0">
                                  <AttendanceBadge status={currentStatus} />
                                </div>
                              </div>

                              <div className="grid grid-cols-5 gap-1">
                                <button
                                  type="button"
                                  onClick={() => handleStatusChange(st.nim, 'HADIR')}
                                  className={`py-1 text-[10px] font-bold rounded-md transition-all ${
                                    currentStatus === 'HADIR'
                                      ? 'bg-emerald-600 text-white shadow-2xs'
                                      : 'bg-slate-50 hover:bg-emerald-50 text-emerald-700 border border-emerald-200'
                                  }`}
                                >
                                  Hadir
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleStatusChange(st.nim, 'IZIN')}
                                  className={`py-1 text-[10px] font-bold rounded-md transition-all ${
                                    currentStatus === 'IZIN'
                                      ? 'bg-[#1D70B8] text-white shadow-2xs'
                                      : 'bg-slate-50 hover:bg-[#EBF5FF] text-[#1D70B8] border border-[#D0E4F7]'
                                  }`}
                                >
                                  Izin
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleStatusChange(st.nim, 'SAKIT')}
                                  className={`py-1 text-[10px] font-bold rounded-md transition-all ${
                                    currentStatus === 'SAKIT'
                                      ? 'bg-amber-500 text-white shadow-2xs'
                                      : 'bg-slate-50 hover:bg-amber-50 text-amber-700 border border-amber-200'
                                  }`}
                                >
                                  Sakit
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleStatusChange(st.nim, 'DISPENSASI')}
                                  className={`py-1 text-[10px] font-bold rounded-md transition-all ${
                                    currentStatus === 'DISPENSASI'
                                      ? 'bg-purple-600 text-white shadow-2xs'
                                      : 'bg-slate-50 hover:bg-purple-50 text-purple-700 border border-purple-200'
                                  }`}
                                >
                                  Dispen
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleStatusChange(st.nim, 'ALPA')}
                                  className={`py-1 text-[10px] font-bold rounded-md transition-all ${
                                    currentStatus === 'ALPA'
                                      ? 'bg-[#E11D48] text-white shadow-2xs'
                                      : 'bg-slate-50 hover:bg-[#FFF1F2] text-[#E11D48] border border-rose-200'
                                  }`}
                                >
                                  Alfa
                                </button>
                              </div>
                            </div>
                          );
                        })}
                      </div>

                      {/* DESKTOP COMPACT TABLE VIEW */}
                      <div data-lenis-prevent className="hidden md:block overflow-x-auto">
                        <table className="w-full text-left text-xs border-collapse">
                          <thead>
                            <tr className="bg-[#F4F7FA] border-b border-slate-200 text-[#0F2942] font-extrabold uppercase text-[10px]">
                              <th className="py-2 px-3 text-center w-10">No</th>
                              <th className="py-2 px-3 w-28">NIM</th>
                              <th className="py-2 px-3">Nama Mahasiswa</th>
                              <th className="py-2 px-2 text-center w-10">L/P</th>
                              <th className="py-2 px-3 text-center">Status Kehadiran</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-100">
                            {filteredStudents.map((st, idx) => {
                              const rec = currentRecords.find(
                                (r) => String(r.studentNim).trim() === String(st.nim).trim()
                              );
                              const currentStatus: AttendanceStatus = rec ? rec.status : 'HADIR';

                              return (
                                <tr
                                  key={st.nim}
                                  className={`hover:bg-[#F8FAFC] transition-colors ${
                                    currentStatus === 'HADIR'
                                      ? 'bg-white'
                                      : currentStatus === 'ALPA'
                                      ? 'bg-[#FFF1F2]/30'
                                      : 'bg-slate-50/40'
                                  }`}
                                >
                                  <td className="py-2 px-3 text-center text-slate-400 font-mono text-[11px]">
                                    {idx + 1}
                                  </td>
                                  <td className="py-2 px-3">
                                    <span className="font-mono font-bold text-[#1D70B8] bg-[#EBF5FF] px-2 py-0.5 rounded text-[11px]">
                                      {st.nim}
                                    </span>
                                  </td>
                                  <td className="py-2 px-3 font-bold text-[#0F2942]">
                                    {st.name}
                                  </td>
                                  <td className="py-2 px-2 text-center text-slate-500 font-semibold text-[11px]">
                                    {st.gender}
                                  </td>

                                  <td className="py-1.5 px-3 text-center">
                                    <div className="inline-flex rounded-lg p-0.5 bg-[#F4F7FA] border border-slate-200 gap-0.5">
                                      <button
                                        type="button"
                                        onClick={() => handleStatusChange(st.nim, 'HADIR')}
                                        className={`px-2.5 py-1 rounded-md text-[11px] font-bold transition-all ${
                                          currentStatus === 'HADIR'
                                            ? 'bg-emerald-600 text-white shadow-2xs'
                                            : 'text-slate-600 hover:bg-white'
                                        }`}
                                      >
                                        Hadir
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() => handleStatusChange(st.nim, 'IZIN')}
                                        className={`px-2.5 py-1 rounded-md text-[11px] font-bold transition-all ${
                                          currentStatus === 'IZIN'
                                            ? 'bg-[#1D70B8] text-white shadow-2xs'
                                            : 'text-slate-600 hover:bg-white'
                                        }`}
                                      >
                                        Izin
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() => handleStatusChange(st.nim, 'SAKIT')}
                                        className={`px-2.5 py-1 rounded-md text-[11px] font-bold transition-all ${
                                          currentStatus === 'SAKIT'
                                            ? 'bg-amber-500 text-white shadow-2xs'
                                            : 'text-slate-600 hover:bg-white'
                                        }`}
                                      >
                                        Sakit
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() => handleStatusChange(st.nim, 'DISPENSASI')}
                                        className={`px-2.5 py-1 rounded-md text-[11px] font-bold transition-all ${
                                          currentStatus === 'DISPENSASI'
                                            ? 'bg-purple-600 text-white shadow-2xs'
                                            : 'text-slate-600 hover:bg-white'
                                        }`}
                                      >
                                        Dispensasi
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() => handleStatusChange(st.nim, 'ALPA')}
                                        className={`px-2.5 py-1 rounded-md text-[11px] font-bold transition-all ${
                                          currentStatus === 'ALPA'
                                            ? 'bg-[#E11D48] text-white shadow-2xs'
                                            : 'text-slate-600 hover:bg-white'
                                        }`}
                                      >
                                        Alfa
                                      </button>
                                    </div>
                                  </td>
                                </tr>
                              );
                            })}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* TAB 2: ARSIP PERTEMUAN SEBELUMNYA */}
            {activeTab === 'ARSIP' && (
              <div className="space-y-3">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div>
                    <h3 className="text-xs sm:text-sm font-extrabold text-[#0F2942] uppercase tracking-wider">
                      Riwayat Pertemuan ({activeCourseSessions.length})
                    </h3>
                    <p className="text-[11px] text-slate-500 mt-0.5">
                      Arsip presensi pertemuan mata kuliah {activeCourse.name}.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      if (isCreatingSessionInline) {
                        setIsCreatingSessionInline(false);
                      } else {
                        handleOpenInlineNewSession();
                      }
                    }}
                    className="btn-sscasn-primary px-3 py-1.5 rounded-full text-[11px] sm:text-xs font-bold flex items-center space-x-1 w-fit"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>{isCreatingSessionInline ? 'Tutup Form' : 'Tambah Pertemuan Manual'}</span>
                  </button>
                </div>

                {/* FORM SESI MANUAL INLINE DI TAB ARSIP */}
                {renderInlineNewSessionForm()}

                {activeCourseSessions.length === 0 ? (
                  <div className="sscasn-card p-8 border-dashed text-center space-y-2">
                    <Calendar className="w-7 h-7 text-slate-400 mx-auto" />
                    <p className="text-xs text-slate-500">
                      Belum ada riwayat pertemuan perkuliahan untuk mata kuliah ini.
                    </p>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                    {activeCourseSessions.map((sess) => {
                      const sessRecs = records.filter((r) => r.sessionId === sess.id);
                      const hC = sessRecs.length === 0
                        ? enrolledCourseStudents.length
                        : sessRecs.filter((r) => r.status === 'HADIR').length;
                      const iC = sessRecs.filter((r) => r.status === 'IZIN').length;
                      const sC = sessRecs.filter((r) => r.status === 'SAKIT').length;
                      const dC = sessRecs.filter((r) => r.status === 'DISPENSASI').length;
                      const aC = sessRecs.filter((r) => r.status === 'ALPA').length;

                      return (
                        <div
                          key={sess.id}
                          className="sscasn-card p-3.5 space-y-2 hover:border-[#1D70B8]/50 transition-colors"
                        >
                          <div className="flex items-start justify-between">
                            <div>
                              <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-[#EBF5FF] text-[#1D70B8] border border-[#D0E4F7]">
                                Pertemuan {sess.meetingNumber}
                              </span>
                              <p className="text-[11px] font-mono text-[#E11D48] font-semibold mt-1">
                                {sess.date} ({sess.startTime} - {sess.endTime})
                              </p>
                            </div>
                            <button
                              type="button"
                              onClick={() => handleDeleteSession(sess.id)}
                              title="Hapus sesi ini"
                              className="p-1 text-slate-400 hover:text-[#E11D48] rounded-lg hover:bg-[#FFF1F2]"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>

                          <p className="text-xs text-[#0F2942] font-bold line-clamp-1">
                            &quot;{sess.topic}&quot;
                          </p>

                          <div className="flex flex-wrap gap-1 text-[10px] font-bold">
                            <span className="px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700">
                              {hC} Hadir
                            </span>
                            <span className="px-2 py-0.5 rounded-full bg-[#EBF5FF] text-[#1D70B8]">
                              {iC} Izin
                            </span>
                            <span className="px-2 py-0.5 rounded-full bg-amber-50 text-amber-700">
                              {sC} Sakit
                            </span>
                            <span className="px-2 py-0.5 rounded-full bg-purple-50 text-purple-700">
                              {dC} Dispen
                            </span>
                            <span className="px-2 py-0.5 rounded-full bg-[#FFF1F2] text-[#E11D48]">
                              {aC} Alpa
                            </span>
                          </div>

                          <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-xs">
                            <button
                              type="button"
                              onClick={() => {
                                setActiveSessionId(sess.id);
                                setShowPrintModal(true);
                              }}
                              className="text-[#1D70B8] hover:underline font-bold flex items-center space-x-1"
                            >
                              <Printer className="w-3.5 h-3.5" />
                              <span>Cetak PDF</span>
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                exportSingleSessionCsv(activeCourse, sess, enrolledCourseStudents, records)
                              }
                              className="text-slate-600 hover:text-[#0F2942] font-bold flex items-center space-x-1"
                            >
                              <Download className="w-3.5 h-3.5" />
                              <span>Excel</span>
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            )}

            {/* TAB 3: BERKAS MATERI & TUGAS */}
            {activeTab === 'MATERI' && (
              <div className="space-y-3">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div>
                    <h3 className="text-xs sm:text-sm font-extrabold text-[#0F2942] uppercase tracking-wider">
                      Repositori Berkas & Tugas ({materials.filter((m) => m.courseId === activeCourse.id).length})
                    </h3>
                    <p className="text-[11px] text-slate-500 mt-0.5">
                      Modul, RPS, materi presentasi, dan berkas tugas untuk {activeCourse.name}.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setShowAddMaterialModal(true)}
                    className="btn-sscasn-primary px-3 py-1.5 rounded-full text-[11px] sm:text-xs font-bold flex items-center space-x-1 w-fit"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Unggah Berkas Baru</span>
                  </button>
                </div>

                {materials.filter((m) => m.courseId === activeCourse.id).length === 0 ? (
                  <div className="sscasn-card p-8 border-dashed text-center space-y-2">
                    <FolderDown className="w-7 h-7 text-slate-400 mx-auto" />
                    <p className="text-xs text-slate-500">
                      Belum ada berkas atau materi yang diunggah untuk mata kuliah ini.
                    </p>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    {materials
                      .filter((m) => m.courseId === activeCourse.id)
                      .map((mat) => (
                        <div
                          key={mat.id}
                          className="sscasn-card p-3.5 flex items-start justify-between gap-3 hover:border-[#1D70B8]/50 transition-colors"
                        >
                          <div className="space-y-1">
                            <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-[#EBF5FF] text-[#1D70B8] border border-[#D0E4F7]">
                              {mat.type}
                            </span>
                            <h4 className="text-xs sm:text-sm font-bold text-[#0F2942] pt-0.5">{mat.title}</h4>
                            {mat.description && (
                              <p className="text-xs text-slate-500">{mat.description}</p>
                            )}
                            <p className="text-[10px] text-slate-400">
                              Diupload: {mat.uploadedAt} • Oleh: {mat.uploadedBy}
                            </p>
                          </div>
                          <a
                            href={mat.url}
                            target="_blank"
                            rel="noreferrer"
                            className="btn-sscasn-primary px-3 py-1.5 rounded-full text-xs font-bold flex items-center space-x-1 shrink-0"
                          >
                            <span>Buka</span>
                            <ExternalLink className="w-3 h-3" />
                          </a>
                        </div>
                      ))}
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {/* Modal: Tambah Materi / Tugas */}
        {showAddMaterialModal && activeCourse && (
          <div className="fixed inset-0 z-50 bg-[#0F2942]/55 backdrop-blur-xs flex items-center justify-center p-4">
            <div className="bg-white rounded-2xl max-w-md w-full p-5 shadow-2xl border border-slate-200 animate-in fade-in zoom-in-95 duration-150">
              <h3 className="text-sm sm:text-base font-extrabold text-[#0F2942]">Unggah Materi / Berkas Perkuliahan</h3>
              <p className="text-xs text-slate-500 mt-0.5 mb-3.5">
                Mata Kuliah: <span className="font-bold text-[#1D70B8]">{activeCourse.name}</span>
              </p>

              <form onSubmit={handleAddMaterial} className="space-y-3 text-xs">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Judul Dokumen / Materi</label>
                  <input
                    type="text"
                    placeholder="Contoh: Makalah Kelompok 1 - Algoritma"
                    value={matTitle}
                    onChange={(e) => setMatTitle(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 focus:ring-2 focus:ring-[#1D70B8]"
                    required
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">Jenis Materi</label>
                  <select
                    value={matType}
                    onChange={(e) => setMatType(e.target.value as any)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 focus:ring-2 focus:ring-[#1D70B8]"
                  >
                    <option value="MODUL">Modul Bahan Ajar</option>
                    <option value="MAKALAH">Makalah Kelompok</option>
                    <option value="PPT">Slide Presentasi (PPT)</option>
                    <option value="RPS">RPS & Silabus</option>
                    <option value="TUGAS">Penugasan / Studi Kasus</option>
                    <option value="LINK">Tautan Sumber Belajar</option>
                  </select>
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    Tautan File / Google Drive Link
                  </label>
                  <input
                    type="url"
                    placeholder="https://drive.google.com/..."
                    value={matUrl}
                    onChange={(e) => setMatUrl(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 focus:ring-2 focus:ring-[#1D70B8]"
                    required
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">Deskripsi Singkat</label>
                  <input
                    type="text"
                    placeholder="Keterangan tambahan atau nama pemateri..."
                    value={matDesc}
                    onChange={(e) => setMatDesc(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 focus:ring-2 focus:ring-[#1D70B8]"
                  />
                </div>

                <div className="pt-2 flex items-center space-x-2">
                  <button
                    type="button"
                    onClick={() => setShowAddMaterialModal(false)}
                    className="btn-sscasn-secondary w-1/3 py-2 rounded-full font-bold"
                  >
                    Batal
                  </button>
                  <button
                    type="submit"
                    className="btn-sscasn-primary w-2/3 py-2 rounded-full font-bold"
                  >
                    Simpan Materi
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* Modal: Atur Peserta Mahasiswa MK */}
        {showEnrollModal && activeCourse && (
          <div className="fixed inset-0 z-50 bg-[#0F2942]/55 backdrop-blur-xs flex items-center justify-center p-4">
            <div className="bg-white rounded-2xl max-w-xl w-full max-h-[90vh] overflow-hidden flex flex-col shadow-2xl border border-slate-200 animate-in fade-in zoom-in-95 duration-150">
              <div className="sscasn-hero-bg p-4 sm:p-5 text-white flex items-start justify-between">
                <div>
                  <span className="text-[11px] font-mono bg-white/15 border border-white/25 px-2.5 py-0.5 rounded-full text-white font-bold">
                    {activeCourse.code} • {activeCourse.sks} SKS
                  </span>
                  <h3 className="text-sm sm:text-base font-extrabold mt-1.5 leading-snug">
                    Atur Mahasiswa Peserta: {activeCourse.name}
                  </h3>
                  <p className="text-[11px] sm:text-xs text-sky-100 mt-0.5">
                    Centang mahasiswa yang mengontrak mata kuliah ini.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setShowEnrollModal(false)}
                  className="bg-white/95 hover:bg-white text-[#0F2942] w-7 h-7 rounded-lg flex items-center justify-center"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div data-lenis-prevent className="p-4 sm:p-5 overflow-y-auto flex-1 text-xs space-y-3.5">
                <div className="space-y-2.5 bg-[#F4F7FA] p-3 rounded-xl border border-slate-200">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <div className="flex items-center space-x-2">
                      <span className="font-bold text-[#0F2942] text-xs">Peserta Terpilih:</span>
                      <span className="px-2 py-0.5 rounded-full bg-[#EBF5FF] text-[#1D70B8] font-mono font-bold text-[11px] border border-[#D0E4F7]">
                        {enrollStudentNims.length} / {students.length} Mhs
                      </span>
                    </div>

                    <div className="flex items-center space-x-1.5 self-end sm:self-auto">
                      <button
                        type="button"
                        onClick={handleSelectAllEnrollStudents}
                        className="px-2.5 py-1 bg-white hover:bg-slate-100 text-[#0F2942] font-bold rounded-lg border border-slate-200 text-[11px]"
                      >
                        Pilih Semua ({students.length})
                      </button>
                      <button
                        type="button"
                        onClick={handleDeselectAllEnrollStudents}
                        className="px-2.5 py-1 bg-white hover:bg-[#FFF1F2] text-[#E11D48] font-bold rounded-lg border border-slate-200 text-[11px]"
                      >
                        Batalkan Semua
                      </button>
                    </div>
                  </div>

                  <div className="relative">
                    <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                    <input
                      type="text"
                      placeholder="Cari nama atau NIM mahasiswa..."
                      value={searchEnrollQuery}
                      onChange={(e) => setSearchEnrollQuery(e.target.value)}
                      className="w-full pl-9 pr-3 py-1.5 text-xs bg-white rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-[#1D70B8]"
                    />
                  </div>
                </div>

                <div data-lenis-prevent className="space-y-1.5 max-h-72 overflow-y-auto pr-1">
                  {students
                    .filter((s) =>
                      s.name.toLowerCase().includes(searchEnrollQuery.toLowerCase()) ||
                      s.nim.includes(searchEnrollQuery)
                    )
                    .map((st) => {
                      const isSelected = enrollStudentNims.includes(st.nim);
                      return (
                        <label
                          key={st.nim}
                          onClick={() => handleToggleEnrollStudent(st.nim)}
                          className={`flex items-center justify-between p-2 rounded-xl border cursor-pointer transition-all ${
                            isSelected
                              ? 'bg-[#EBF5FF]/60 border-[#1D70B8]/40'
                              : 'bg-white border-slate-200 hover:bg-slate-50 opacity-70'
                          }`}
                        >
                          <div className="flex items-center space-x-2.5">
                            <input
                              type="checkbox"
                              checked={isSelected}
                              onChange={() => {}}
                              className="w-4 h-4 rounded text-[#1D70B8] focus:ring-[#1D70B8] cursor-pointer"
                            />
                            <div>
                              <p className="font-bold text-[#0F2942] text-xs flex items-center space-x-1.5">
                                <span>{st.name}</span>
                                <span className="text-[10px] text-slate-400 font-normal">({st.gender})</span>
                              </p>
                              <p className="text-[10px] font-mono text-slate-500">{st.nim}</p>
                            </div>
                          </div>

                          <div>
                            {isSelected ? (
                              <span className="px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 font-bold text-[10px]">
                                Mengambil MK
                              </span>
                            ) : (
                              <span className="px-2 py-0.5 rounded-full bg-slate-100 text-slate-500 font-medium text-[10px]">
                                Tidak Mengambil
                              </span>
                            )}
                          </div>
                        </label>
                      );
                    })}
                </div>
              </div>

              <div className="p-3.5 sm:p-4 bg-[#F4F7FA] border-t border-slate-200 flex items-center justify-between gap-2">
                <p className="text-[11px] text-slate-500">
                  Data presensi dan PDF cetak langsung terupdate.
                </p>
                <div className="flex items-center space-x-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => setShowEnrollModal(false)}
                    className="btn-sscasn-secondary px-3.5 py-1.5 rounded-full font-bold text-xs"
                  >
                    Batal
                  </button>
                  <button
                    type="button"
                    onClick={handleSaveEnrollment}
                    className="btn-sscasn-primary px-3.5 py-1.5 rounded-full font-bold text-xs flex items-center space-x-1"
                  >
                    <Check className="w-3.5 h-3.5" />
                    <span>Simpan ({enrollStudentNims.length})</span>
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Printable Sheet Official View Modal */}
      {showPrintModal && activeCourse && currentSession && (
        <AttendanceSheetPrint
          course={activeCourse}
          session={currentSession}
          students={enrolledCourseStudents}
          records={currentRecords}
          onClose={() => setShowPrintModal(false)}
        />
      )}
    </>
  );
}