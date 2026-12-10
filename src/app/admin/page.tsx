'use client';

import React, { useState, useEffect, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import {
  Users,
  UserPlus,
  Upload,
  Trash2,
  Edit2,
  Download,
  RotateCcw,
  CheckCircle2,
  AlertCircle,
  Search,
  Plus,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Printer,
  Save,
  Check,
  ExternalLink,
  Menu,
  X,
} from 'lucide-react';
import { appStore } from '@/lib/store';
import {
  Course,
  Student,
  Announcement,
  AuthSession,
  Gender,
  AttendanceSession,
  AttendanceRecord,
  AttendanceStatus,
  GroupSession,
} from '@/lib/types';
import { parsePdfRoster, parseCsvRoster } from '@/lib/pdfParser';
import AttendanceSheetPrint from '@/components/attendance/AttendanceSheetPrint';
import GroupGeneratorPanel from '@/components/groups/GroupGeneratorPanel';
import { exportSingleSessionCsv } from '@/lib/exportUtils';

const AVAILABLE_COURSE_ICONS = [
  { label: 'Otomatis Sesuai Nama MK', value: '' },
  { label: 'Struktur Data & Algoritma', value: '/Struktur Data & Algoritma.webp' },
  { label: 'Sistem Basis Data', value: '/Sistem Basis Data.webp' },
  { label: 'Pemrograman Web Lanjut', value: '/Pemrograman Web Lanjut.webp' },
  { label: 'Jaringan Komputer', value: '/Jaringan Komputer.webp' },
  { label: 'Sistem Operasi', value: '/Sistem Operasi.webp' },
  { label: 'Rekayasa Perangkat Lunak', value: '/Rekayasa Perangkat Lunak.webp' },
  { label: 'Pengantar Kecerdasan Buatan', value: '/Pengantar Kecerdasan Buatan.webp' },
  { label: 'Interaksi Manusia & Komputer', value: '/Interaksi Manusia & Komputer.webp' },
  { label: 'Dasar Keamanan Siber', value: '/Dasar Keamanan Siber.webp' },
  { label: 'Etika Profesi & Literasi Digital', value: '/Etika Profesi & Literasi Digital.webp' },
  { label: 'Logo Informatika A (Default)', value: '/logo.webp' },
];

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

export default function AdminDashboard() {
  const router = useRouter();
  const [auth, setAuth] = useState<AuthSession | null>(null);
  const [activeTab, setActiveTab] = useState<'PJ' | 'REVISI_ABSENSI' | 'STUDENTS' | 'KELOMPOK' | 'ANNOUNCEMENTS' | 'SETTINGS'>('PJ');
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState<boolean>(false);

  const [courses, setCourses] = useState<Course[]>([]);
  const [students, setStudents] = useState<Student[]>([]);
  const [announcements, setAnnouncements] = useState<Announcement[]>([]);
  const [adminPin, setAdminPin] = useState<string>('');
  const [sessions, setSessions] = useState<AttendanceSession[]>([]);
  const [records, setRecords] = useState<AttendanceRecord[]>([]);
  const [groupSessions, setGroupSessions] = useState<GroupSession[]>([]);
  const [activeSemester, setActiveSemester] = useState<number>(appStore.getActiveSemester());
  const [semesterNotice, setSemesterNotice] = useState<string | null>(null);

  // Helper local date string YYYY-MM-DD
  const getLocalDateString = (d: Date = new Date()): string => {
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  };

  // Calendar & Attendance Intervention State
  const [calendarMonth, setCalendarMonth] = useState<Date>(new Date());
  const [selectedRevDate, setSelectedRevDate] = useState<string>(getLocalDateString());
  const [selectedRevCourseId, setSelectedRevCourseId] = useState<string>('');
  const [searchRevStudent, setSearchRevStudent] = useState<string>('');
  const [toastRev, setToastRev] = useState<string | null>(null);
  const [showRevPrintModal, setShowRevPrintModal] = useState<boolean>(false);

  // Inline Edit Session State
  const [isEditingSessionInline, setIsEditingSessionInline] = useState<boolean>(false);
  const [editSessMeetingNumber, setEditSessMeetingNumber] = useState<number>(1);
  const [editSessStartTime, setEditSessStartTime] = useState<string>('08:00');
  const [editSessEndTime, setEditSessEndTime] = useState<string>('09:40');
  const [editSessTopic, setEditSessTopic] = useState<string>('');
  const [editSessDosenPresent, setEditSessDosenPresent] = useState<boolean>(true);

  // Active course and session for revision and print modal
  const revDateParts = selectedRevDate.split('-').map(Number);
  const selDateObj =
    revDateParts.length === 3 ? new Date(revDateParts[0], revDateParts[1] - 1, revDateParts[2]) : new Date();
  const INDO_DAYS = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];
  const selDayName = INDO_DAYS[selDateObj.getDay()];

  const dateSessions = sessions.filter((s) => s.date === selectedRevDate);
  const relevantCourses = courses.filter(
    (c) =>
      c.day.toLowerCase().trim() === selDayName.toLowerCase().trim() ||
      dateSessions.some((s) => s.courseId === c.id)
  );

  const activeRevCourse =
    relevantCourses.find((c) => c.id === selectedRevCourseId) ||
    relevantCourses[0] ||
    courses[0] ||
    null;

  const revCourseStudents = useMemo(() => {
    if (!activeRevCourse) return students;
    if (activeRevCourse.enrolledStudentNims && activeRevCourse.enrolledStudentNims.length > 0) {
      const cleanSet = new Set(activeRevCourse.enrolledStudentNims.map((n) => (n || '').trim()));
      return students.filter((s) => cleanSet.has((s?.nim || '').trim()));
    }
    return students;
  }, [activeRevCourse, students]);

  const activeRevSession =
    dateSessions.find((s) => s.courseId === activeRevCourse?.id) || null;

  const activeRevRecords = activeRevSession
    ? records.filter((r) => r.sessionId === activeRevSession.id)
    : [];

  // Reset inline edit mode when date or course changes
  useEffect(() => {
    setIsEditingSessionInline(false);
  }, [selectedRevDate, selectedRevCourseId]);

  // Modals & Form States
  const [searchStudent, setSearchStudent] = useState('');
  const [showAddStudentModal, setShowAddStudentModal] = useState(false);
  const [newNim, setNewNim] = useState('');
  const [newName, setNewName] = useState('');
  const [newGender, setNewGender] = useState<Gender>('L');

  // PJ Assignment Modal
  const [selectedCourseForPj, setSelectedCourseForPj] = useState<Course | null>(null);
  const [pjModalSearch, setPjModalSearch] = useState('');

  // PDF / CSV Upload Modal
  const [showUploadModal, setShowUploadModal] = useState(false);
  const [isParsing, setIsParsing] = useState(false);
  const [parsedPreview, setParsedPreview] = useState<Student[]>([]);
  const [uploadError, setUploadError] = useState<string | null>(null);

  // Announcement Form Modal
  const [showAnnModal, setShowAnnModal] = useState(false);
  const [annTitle, setAnnTitle] = useState('');
  const [annContent, setAnnContent] = useState('');
  const [annCategory, setAnnCategory] = useState<'PENTING' | 'AKADEMIK' | 'TUGAS' | 'UMUM'>('AKADEMIK');

  // Change Admin Pin
  const [newMasterPin, setNewMasterPin] = useState('');
  const [pinNotice, setPinNotice] = useState<string | null>(null);

  // Course Edit Modal State
  const [editingCourse, setEditingCourse] = useState<Course | null>(null);
  const [editCourseCode, setEditCourseCode] = useState('');
  const [editCourseName, setEditCourseName] = useState('');
  const [editCourseDosen, setEditCourseDosen] = useState('');
  const [editCourseDay, setEditCourseDay] = useState('Senin');
  const [editCourseTime, setEditCourseTime] = useState('');
  const [editCourseRoom, setEditCourseRoom] = useState('');
  const [editCourseSks, setEditCourseSks] = useState<number>(2);
  const [editCourseSemester, setEditCourseSemester] = useState<number>(3);
  const [editCourseIcon, setEditCourseIcon] = useState('');
  const [editCourseDrive, setEditCourseDrive] = useState('');
  const [editCourseMeetingUrl, setEditCourseMeetingUrl] = useState('');
  const [courseEditNotice, setCourseEditNotice] = useState<string | null>(null);

  // Add Course Modal State
  const [showAddCourseModal, setShowAddCourseModal] = useState(false);
  const [newCourseCode, setNewCourseCode] = useState('');
  const [newCourseName, setNewCourseName] = useState('');
  const [newCourseDosen, setNewCourseDosen] = useState('');
  const [newCourseDay, setNewCourseDay] = useState('Senin');
  const [newCourseTime, setNewCourseTime] = useState('07:30 - 09:10 WIB');
  const [newCourseRoom, setNewCourseRoom] = useState('G 204');
  const [newCourseSks, setNewCourseSks] = useState<number>(2);
  const [newCourseSemester, setNewCourseSemester] = useState<number>(4);
  const [newCourseIcon, setNewCourseIcon] = useState('');
  const [newCourseDrive, setNewCourseDrive] = useState('');
  const [newCourseMeetingUrl, setNewCourseMeetingUrl] = useState('');

  const handleOpenEditCourse = (course: Course) => {
    setEditingCourse(course);
    setEditCourseCode(course.code || '');
    setEditCourseName(course.name || '');
    setEditCourseDosen(course.dosen || '');
    setEditCourseDay(course.day || 'Senin');
    setEditCourseTime(course.time || '');
    setEditCourseRoom(course.room || '');
    setEditCourseSks(course.sks !== undefined && course.sks !== null ? course.sks : 2);
    setEditCourseSemester(course.semester || 3);
    setEditCourseIcon(course.icon || '');
    setEditCourseDrive(course.driveLink || '');
    setEditCourseMeetingUrl(course.meetingUrl || '');
    setCourseEditNotice(null);
  };

  const handleSaveCourse = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingCourse) return;

    appStore.updateCourse(editingCourse.id, {
      code: editCourseCode.trim() || editingCourse.code,
      name: editCourseName.trim(),
      dosen: editCourseDosen.trim(),
      day: editCourseDay,
      time: editCourseTime.trim(),
      room: editCourseRoom.trim(),
      sks: Number(editCourseSks),
      semester: Number(editCourseSemester) || 3,
      icon: editCourseIcon.trim() || undefined,
      driveLink: editCourseDrive.trim(),
      meetingUrl: editCourseMeetingUrl.trim() || undefined,
    });

    setCourseEditNotice(`Data mata kuliah "${editCourseName}" berhasil disimpan!`);

    setTimeout(() => {
      setEditingCourse(null);
      setCourseEditNotice(null);
    }, 1000);
  };

  const handleCreateCourse = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCourseName.trim() || !newCourseCode.trim()) {
      alert('Nama dan Kode Mata Kuliah wajib diisi!');
      return;
    }

    const baseSlug = newCourseName
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '');
    const courseId = baseSlug || `mk-${Date.now()}`;

    const newCourse: Course = {
      id: courseId,
      code: newCourseCode.trim().toUpperCase(),
      name: newCourseName.trim(),
      dosen: newCourseDosen.trim() || '-',
      day: newCourseDay,
      time: newCourseTime.trim() || '07:30 - 09:10 WIB',
      room: newCourseRoom.trim() || 'G 204',
      sks: Number(newCourseSks),
      semester: Number(newCourseSemester) || 4,
      icon: newCourseIcon.trim() || undefined,
      pjNims: [],
      description: `Mata kuliah ${newCourseName.trim()} Semester ${newCourseSemester || 4}`,
      driveLink: newCourseDrive.trim() || '',
      meetingUrl: newCourseMeetingUrl.trim() || undefined,
      enrolledStudentNims: students.map((s) => s.nim),
    };

    const success = appStore.addCourse(newCourse);
    if (success) {
      setShowAddCourseModal(false);
      setNewCourseCode('');
      setNewCourseName('');
      setNewCourseDosen('');
      setNewCourseIcon('');
      setNewCourseDrive('');
      setNewCourseMeetingUrl('');
      alert(`Mata kuliah "${newCourse.name}" (${newCourse.code}) berhasil ditambahkan!`);
    } else {
      alert(`Gagal: Mata kuliah dengan ID "${courseId}" sudah terdaftar.`);
    }
  };

  const handleDeleteCourse = (course: Course) => {
    const confirmation = confirm(
      `Apakah Anda yakin ingin MENGHAPUS mata kuliah "${course.name}" (${course.code})?\n\nPERHATIAN:\nSeluruh riwayat presensi, sesi pertemuan, dan materi terkait mata kuliah ini akan ikut terhapus secara permanen.`
    );
    if (!confirmation) return;

    appStore.deleteCourse(course.id);
    alert(`Mata kuliah "${course.name}" berhasil dihapus.`);
  };

  // Course Enrollment Modal State (KRS / Peserta MK)
  const [enrollCourse, setEnrollCourse] = useState<Course | null>(null);
  const [selectedStudentNims, setSelectedStudentNims] = useState<string[]>([]);
  const [searchEnrollQuery, setSearchEnrollQuery] = useState('');
  const [enrollNotice, setEnrollNotice] = useState<string | null>(null);

  const handleOpenEnrollModal = (crs: Course) => {
    setEnrollCourse(crs);
    if (crs.enrolledStudentNims && crs.enrolledStudentNims.length > 0) {
      setSelectedStudentNims([...crs.enrolledStudentNims]);
    } else {
      setSelectedStudentNims(students.map((s) => s.nim));
    }
    setSearchEnrollQuery('');
    setEnrollNotice(null);
  };

  const handleToggleEnrollStudent = (nim: string) => {
    setSelectedStudentNims((prev) =>
      prev.includes(nim) ? prev.filter((n) => n !== nim) : [...prev, nim]
    );
  };

  const handleSelectAllEnrollStudents = () => {
    setSelectedStudentNims(students.map((s) => s.nim));
  };

  const handleDeselectAllEnrollStudents = () => {
    setSelectedStudentNims([]);
  };

  const handleSaveEnrollment = (e: React.FormEvent) => {
    e.preventDefault();
    if (!enrollCourse) return;
    appStore.setCourseEnrolledStudents(enrollCourse.id, selectedStudentNims);
    setEnrollNotice(`Peserta mata kuliah "${enrollCourse.name}" berhasil disimpan (${selectedStudentNims.length} mahasiswa).`);
    setTimeout(() => {
      setEnrollCourse(null);
      setEnrollNotice(null);
    }, 1200);
  };

  useEffect(() => {
    const update = () => {
      const currentAuth = appStore.getAuth();
      if (!currentAuth || currentAuth.role !== 'ADMIN') {
        router.push('/login');
        return;
      }
      setAuth(currentAuth);
      setCourses(appStore.getCourses());
      setStudents(appStore.getStudents());
      setAnnouncements(appStore.getAnnouncements());
      setAdminPin(appStore.getAdminPin());
      setSessions(appStore.getSessions());
      setRecords(appStore.getRecords());
      setGroupSessions(appStore.getGroupSessions());
      setActiveSemester(appStore.getActiveSemester());
    };

    update();
    const unsub = appStore.subscribe(update);
    return () => unsub();
  }, [router]);

  if (!auth) {
    return (
      <div className="min-h-[70vh] flex items-center justify-center bg-[#F4F7FA]">
        <div className="w-8 h-8 border-4 border-[#1D70B8] border-t-transparent rounded-full animate-spin"></div>
      </div>
    );
  }

  // Handle Add Student
  const handleAddStudent = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newNim || !newName) return;

    const success = appStore.addStudent({
      nim: newNim.trim(),
      name: newName.trim(),
      gender: newGender,
      isPinSet: false,
      status: 'AKTIF',
      createdAt: new Date().toISOString().split('T')[0],
    });

    if (success) {
      setShowAddStudentModal(false);
      setNewNim('');
      setNewName('');
    } else {
      alert('NIM sudah terdaftar di sistem!');
    }
  };

  // Handle Reset PIN
  const handleResetPin = (student: Student) => {
    if (confirm(`Reset PIN untuk ${student.name} (${student.nim})? Mahasiswa akan diminta membuat PIN baru saat login berikutnya.`)) {
      appStore.updateStudent(student.nim, {
        pin: undefined,
        isPinSet: false,
      });
    }
  };

  // Handle Delete Student
  const handleDeleteStudent = (student: Student) => {
    if (confirm(`Hapus ${student.name} (${student.nim}) dari Whitelist kelas? Tindakan ini akan mencabut akses login mahasiswa ini.`)) {
      appStore.deleteStudent(student.nim);
    }
  };

  // Toggle PJ assignment for a student on selected course
  const handleTogglePj = (courseId: string, studentNim: string) => {
    const crs = courses.find((c) => c.id === courseId);
    if (!crs) return;

    let updatedPjs = [...crs.pjNims];
    if (updatedPjs.includes(studentNim)) {
      updatedPjs = updatedPjs.filter((p) => p !== studentNim);
    } else {
      updatedPjs.push(studentNim);
    }

    appStore.assignPj(courseId, updatedPjs);
  };

  // Handle PDF File Upload
  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsParsing(true);
    setUploadError(null);

    try {
      if (file.type === 'application/pdf' || file.name.endsWith('.pdf')) {
        const res = await parsePdfRoster(file);
        if (res.success && res.data.length > 0) {
          setParsedPreview(res.data);
        } else {
          setUploadError(res.error || 'Tidak dapat membaca tabel mahasiswa dari PDF.');
        }
      } else {
        const text = await file.text();
        const res = parseCsvRoster(text);
        if (res.length > 0) {
          setParsedPreview(res);
        } else {
          setUploadError('Format berkas CSV tidak memuat kolom NIM dan Nama yang valid.');
        }
      }
    } catch (err: any) {
      setUploadError(err?.message || 'Gagal memproses berkas.');
    } finally {
      setIsParsing(false);
    }
  };

  const handleApplyImport = (replace: boolean) => {
    if (parsedPreview.length === 0) return;
    appStore.importStudents(parsedPreview, replace);
    setShowUploadModal(false);
    setParsedPreview([]);
  };

  // Handle Create Announcement
  const handleCreateAnnouncement = (e: React.FormEvent) => {
    e.preventDefault();
    if (!annTitle || !annContent) return;

    appStore.addAnnouncement({
      title: annTitle,
      content: annContent,
      category: annCategory,
      author: 'Administrator Informatika A',
      pinned: true,
    });

    setShowAnnModal(false);
    setAnnTitle('');
    setAnnContent('');
  };

  // Filtered students for student list (sorted by NIM ascending)
  const filteredStudents = students
    .filter(
      (s) =>
        s.name.toLowerCase().includes(searchStudent.toLowerCase()) ||
        s.nim.includes(searchStudent)
    )
    .sort((a, b) => a.nim.trim().localeCompare(b.nim.trim(), undefined, { numeric: true }));

  const activePjCourse = selectedCourseForPj
    ? courses.find((c) => c.id === selectedCourseForPj.id) || selectedCourseForPj
    : null;

  return (
    <>
      <div className={`min-h-screen bg-[#F4F7FA] flex flex-col md:flex-row text-[#0F2942] ${showRevPrintModal ? 'print:hidden' : ''}`}>
        {/* MOBILE TOPBAR (Visible only on mobile/tablet) */}
        <div className="md:hidden bg-white border-b border-slate-200 px-4 py-3 flex items-center justify-between sticky top-0 z-30 shadow-2xs">
          <div className="flex items-center space-x-2.5">
            <img
              src="/logo.webp"
              alt="Logo Informatika A"
              className="w-8 h-8 object-contain flex-shrink-0"
            />
            <div>
              <h1 className="text-xs font-extrabold text-[#0F2942] leading-none">Informatika A Admin</h1>
              <span className="text-[10px] text-slate-500 font-medium">Teknik Informatika</span>
            </div>
          </div>
          <div className="flex items-center space-x-2">
            <Link
              href="/"
              className="px-2.5 py-1.5 text-[11px] font-bold text-[#1D70B8] hover:underline"
            >
              Lihat Web
            </Link>
            <button
              type="button"
              onClick={() => setMobileSidebarOpen(!mobileSidebarOpen)}
              className="p-1.5 rounded-lg text-slate-700 hover:bg-slate-100 transition-colors"
              aria-label="Toggle Menu"
            >
              {mobileSidebarOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* SIDEBAR KIRI */}
        {mobileSidebarOpen && (
          <div
            className="fixed inset-0 bg-[#0F2942]/40 z-40 md:hidden backdrop-blur-xs transition-opacity"
            onClick={() => setMobileSidebarOpen(false)}
          />
        )}

        <aside
          className={`fixed inset-y-0 left-0 z-50 w-64 bg-white border-r border-slate-200/80 flex flex-col justify-between transition-transform duration-200 ease-in-out md:translate-x-0 md:static md:h-screen md:sticky md:top-0 shrink-0 select-none print:hidden ${
            mobileSidebarOpen ? 'translate-x-0' : '-translate-x-full'
          }`}
        >
          <div>
            {/* Header Brand */}
            <div className="px-6 py-5 border-b border-slate-100 flex items-center justify-between">
              <div className="flex items-center space-x-3">
                <img
                  src="/logo.webp"
                  alt="Logo Informatika A"
                  className="w-9 h-9 object-contain flex-shrink-0"
                />
                <div>
                  <h2 className="text-sm font-extrabold text-[#0F2942] tracking-tight leading-none">
                    Informatika A
                  </h2>
                  <p className="text-[11px] text-slate-500 mt-1 font-medium leading-tight">
                    Program Studi Teknik Informatika
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setMobileSidebarOpen(false)}
                className="md:hidden text-xs font-bold text-slate-400 hover:text-slate-700 px-1.5 py-1"
              >
                Tutup
              </button>
            </div>

            {/* Navigasi Sidebar */}
            <div className="px-6 py-6 space-y-7">
              <div>
                <div className="pb-2.5 text-[10px] font-bold text-slate-400 uppercase tracking-widest">
                  Manajemen Kelas
                </div>
                <nav className="space-y-1">
                  <button
                    type="button"
                    onClick={() => {
                      setActiveTab('PJ');
                      setMobileSidebarOpen(false);
                    }}
                    className={`w-full text-left py-2 pl-3 border-l-2 text-xs transition-colors ${
                      activeTab === 'PJ'
                        ? 'border-[#1D70B8] text-[#1D70B8] font-extrabold'
                        : 'border-transparent text-slate-600 hover:text-[#0F2942] hover:border-slate-300 font-semibold'
                    }`}
                  >
                    Mata Kuliah & PJ
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setActiveTab('REVISI_ABSENSI');
                      setMobileSidebarOpen(false);
                    }}
                    className={`w-full text-left py-2 pl-3 border-l-2 text-xs transition-colors ${
                      activeTab === 'REVISI_ABSENSI'
                        ? 'border-[#1D70B8] text-[#1D70B8] font-extrabold'
                        : 'border-transparent text-slate-600 hover:text-[#0F2942] hover:border-slate-300 font-semibold'
                    }`}
                  >
                    Kalender Presensi
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setActiveTab('STUDENTS');
                      setMobileSidebarOpen(false);
                    }}
                    className={`w-full text-left py-2 pl-3 border-l-2 text-xs transition-colors ${
                      activeTab === 'STUDENTS'
                        ? 'border-[#1D70B8] text-[#1D70B8] font-extrabold'
                        : 'border-transparent text-slate-600 hover:text-[#0F2942] hover:border-slate-300 font-semibold'
                    }`}
                  >
                    Whitelist Mahasiswa
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setActiveTab('KELOMPOK');
                      setMobileSidebarOpen(false);
                    }}
                    className={`w-full text-left py-2 pl-3 border-l-2 text-xs transition-colors ${
                      activeTab === 'KELOMPOK'
                        ? 'border-[#1D70B8] text-[#1D70B8] font-extrabold'
                        : 'border-transparent text-slate-600 hover:text-[#0F2942] hover:border-slate-300 font-semibold'
                    }`}
                  >
                    Kelompok Belajar
                  </button>
                </nav>
              </div>

              <div>
                <div className="pb-2.5 text-[10px] font-bold text-slate-400 uppercase tracking-widest">
                  Komunikasi & Sistem
                </div>
                <nav className="space-y-1">
                  <button
                    type="button"
                    onClick={() => {
                      setActiveTab('ANNOUNCEMENTS');
                      setMobileSidebarOpen(false);
                    }}
                    className={`w-full text-left py-2 pl-3 border-l-2 text-xs transition-colors ${
                      activeTab === 'ANNOUNCEMENTS'
                        ? 'border-[#1D70B8] text-[#1D70B8] font-extrabold'
                        : 'border-transparent text-slate-600 hover:text-[#0F2942] hover:border-slate-300 font-semibold'
                    }`}
                  >
                    Papan Pengumuman
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setActiveTab('SETTINGS');
                      setMobileSidebarOpen(false);
                    }}
                    className={`w-full text-left py-2 pl-3 border-l-2 text-xs transition-colors ${
                      activeTab === 'SETTINGS'
                        ? 'border-[#1D70B8] text-[#1D70B8] font-extrabold'
                        : 'border-transparent text-slate-600 hover:text-[#0F2942] hover:border-slate-300 font-semibold'
                    }`}
                  >
                    Pengaturan & Backup
                  </button>
                </nav>
              </div>

              {/* Tautan Mode PJ */}
              <div className="pt-4 border-t border-slate-100">
                <Link
                  href="/pj"
                  className="block py-1.5 pl-3 text-xs font-bold text-[#1D70B8] hover:text-[#0B3B66] transition-colors"
                >
                  Mode PJ Presensi
                </Link>
              </div>
            </div>
          </div>

          {/* Footer Sidebar */}
          <div className="px-6 py-4 border-t border-slate-100 flex items-center justify-between">
            <span className="text-xs font-bold text-[#0F2942]">Administrator</span>
            <Link
              href="/"
              className="text-xs font-semibold text-slate-400 hover:text-[#1D70B8] transition-colors"
            >
              Keluar
            </Link>
          </div>
        </aside>

        {/* MAIN CONTENT AREA (Kanan) */}
        <main className="flex-1 min-w-0 flex flex-col bg-[#F4F7FA]">
          {/* Topbar Minimalis */}
          <header className="h-16 bg-white border-b border-slate-200/80 px-4 sm:px-8 flex items-center justify-between sticky top-0 z-20 shadow-[0_1px_3px_rgba(15,41,66,0.03)]">
            <div className="flex items-center space-x-3">
              <nav className="flex items-center space-x-2 text-xs text-slate-500 font-medium">
                <span className="text-slate-400">Portal Admin</span>
                <span className="text-slate-300">/</span>
                <span className="font-bold text-[#0F2942]">
                  {activeTab === 'PJ' && 'Mata Kuliah & PJ'}
                  {activeTab === 'REVISI_ABSENSI' && 'Intervensi Presensi'}
                  {activeTab === 'STUDENTS' && 'Whitelist Mahasiswa'}
                  {activeTab === 'KELOMPOK' && 'Kelompok Belajar'}
                  {activeTab === 'ANNOUNCEMENTS' && 'Papan Pengumuman'}
                  {activeTab === 'SETTINGS' && 'Pengaturan & Backup'}
                </span>
              </nav>
            </div>

            <div className="flex items-center space-x-2.5">
              <span className="hidden sm:inline-flex text-[11px] font-bold px-3 py-1 rounded-lg bg-[#EBF5FF] text-[#1D70B8] border border-[#D0E4F7]">
                Semester {activeSemester} ({activeSemester % 2 === 1 ? 'Ganjil' : 'Genap'})
              </span>
              <Link
                href="/"
                className="px-3.5 py-1.5 rounded-lg border border-slate-200 hover:border-[#1D70B8] text-slate-700 hover:text-[#1D70B8] text-xs font-bold hover:bg-[#EBF5FF]/50 flex items-center space-x-1.5 transition-all"
              >
                <span>Lihat Web</span>
                <ExternalLink className="w-3 h-3 text-slate-400" />
              </Link>
            </div>
          </header>

          {/* Body Content Container */}
          <div className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto space-y-6">

            {/* TAB 1: PENUGASAN PJ & KELOLA MATA KULIAH */}
            {activeTab === 'PJ' && (
              <div className="space-y-5">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div>
                    <h1 className="text-xl sm:text-2xl font-extrabold text-[#0F2942] tracking-tight">
                      Mata Kuliah & Penugasan PJ
                    </h1>
                    <p className="text-xs text-slate-500 mt-0.5 font-medium">
                      Semester {activeSemester} ({activeSemester % 2 === 1 ? 'Ganjil' : 'Genap'}) • {courses.length} Mata Kuliah Terdaftar
                    </p>
                  </div>
                  <button
                    onClick={() => setShowAddCourseModal(true)}
                    className="btn-sscasn-primary px-4 py-2.5 text-xs font-bold rounded-xl flex items-center space-x-2 active:scale-95 w-fit"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Tambah Mata Kuliah</span>
                  </button>
                </div>

                {/* 3 Metric Cards Ringkas */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
                  <div className="bg-white px-4 py-3.5 rounded-2xl border border-slate-200/80 shadow-2xs">
                    <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
                      Total MK
                    </span>
                    <div className="text-lg font-extrabold text-[#0F2942] mt-0.5 leading-tight">
                      {courses.length} MK
                    </div>
                  </div>

                  <div className="bg-white px-4 py-3.5 rounded-2xl border border-slate-200/80 shadow-2xs">
                    <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
                      Total SKS
                    </span>
                    <div className="text-lg font-extrabold text-[#0F2942] mt-0.5 leading-tight">
                      {courses.reduce((acc, c) => acc + (c.sks || 0), 0)} SKS
                    </div>
                  </div>

                  <div className="bg-white px-4 py-3.5 rounded-2xl border border-slate-200/80 shadow-2xs">
                    <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
                      Mahasiswa Terdaftar
                    </span>
                    <div className="text-lg font-extrabold text-[#0F2942] mt-0.5 leading-tight">
                      {students.length} Mahasiswa
                    </div>
                  </div>
                </div>

                {/* Simple Course Cards Grid */}
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
                  {courses.map((crs) => {
                    const iconSrc = crs.icon && crs.icon.trim() ? crs.icon : getCourseIconSrc(crs.name);

                    return (
                      <div
                        key={crs.id}
                        className="bg-white p-3.5 rounded-2xl border border-slate-200/80 shadow-2xs hover:border-[#1D70B8]/60 hover:shadow-sm transition-all flex flex-col justify-between gap-3 group"
                      >
                        <div className="flex items-center gap-3">
                          <Link
                            href={`/mata-kuliah/${crs.id}`}
                            title={`Buka halaman ${crs.name}`}
                            className="w-10 h-10 rounded-xl bg-[#F4F7FA] border border-slate-200/70 p-1.5 flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform"
                          >
                            <img
                              src={iconSrc}
                              alt={crs.name}
                              loading="lazy"
                              onError={(e) => {
                                e.currentTarget.src = '/logo.webp';
                              }}
                              className="w-full h-full object-contain"
                            />
                          </Link>

                          <Link
                            href={`/mata-kuliah/${crs.id}`}
                            className="font-extrabold text-[13px] leading-snug text-[#0F2942] group-hover:text-[#1D70B8] transition-colors line-clamp-2 flex-1"
                            title={crs.name}
                          >
                            {crs.name}
                          </Link>
                        </div>

                        <div className="pt-2.5 border-t border-slate-100 grid grid-cols-4 gap-1.5">
                          <button
                            type="button"
                            onClick={() => handleOpenEditCourse(crs)}
                            className="py-1.5 px-2 rounded-lg bg-[#1D70B8] hover:bg-[#155996] text-white text-[11px] font-bold flex items-center justify-center gap-1 transition-colors active:scale-95"
                          >
                            <Edit2 className="w-3 h-3 shrink-0" />
                            <span>Edit</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => setSelectedCourseForPj(crs)}
                            className="py-1.5 px-2 rounded-lg bg-[#F4F7FA] hover:bg-[#EBF5FF] text-slate-700 hover:text-[#1D70B8] border border-slate-200/80 text-[11px] font-bold flex items-center justify-center gap-1 transition-colors"
                          >
                            <UserPlus className="w-3 h-3 shrink-0" />
                            <span>PJ</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => handleOpenEnrollModal(crs)}
                            className="py-1.5 px-2 rounded-lg bg-[#F4F7FA] hover:bg-[#EBF5FF] text-slate-700 hover:text-[#1D70B8] border border-slate-200/80 text-[11px] font-bold flex items-center justify-center gap-1 transition-colors"
                          >
                            <Users className="w-3 h-3 shrink-0" />
                            <span>Mhs</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => handleDeleteCourse(crs)}
                            className="py-1.5 px-2 rounded-lg bg-[#F4F7FA] hover:bg-rose-50 text-slate-600 hover:text-[#E11D48] border border-slate-200/80 text-[11px] font-bold flex items-center justify-center gap-1 transition-colors"
                          >
                            <Trash2 className="w-3 h-3 shrink-0" />
                            <span>Hapus</span>
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* TAB 2: INTERVENSI KALENDER ABSENSI */}
            {activeTab === 'REVISI_ABSENSI' && (() => {
              const calYear = calendarMonth.getFullYear();
              const calMonth = calendarMonth.getMonth();
              const MONTH_NAMES_ID = [
                'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
                'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'
              ];
              const DAY_NAMES_SHORT = ['Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab', 'Min'];
              const daysInMonth = new Date(calYear, calMonth + 1, 0).getDate();
              const firstDayIdx = (new Date(calYear, calMonth, 1).getDay() + 6) % 7;

              const parts = selectedRevDate.split('-').map(Number);
              const selDateObj = parts.length === 3 ? new Date(parts[0], parts[1] - 1, parts[2]) : new Date();
              const INDO_DAYS = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];
              const selDayName = INDO_DAYS[selDateObj.getDay()];
              const selDateFormatted = `${selDayName}, ${String(selDateObj.getDate()).padStart(2, '0')} ${MONTH_NAMES_ID[selDateObj.getMonth()]} ${selDateObj.getFullYear()}`;

              const dateSessions = sessions.filter((s) => s.date === selectedRevDate);

              const relevantCourses = courses.filter(
                (c) =>
                  c.day.toLowerCase().trim() === selDayName.toLowerCase().trim() ||
                  dateSessions.some((s) => s.courseId === c.id)
              );

              const activeRevCourse =
                relevantCourses.find((c) => c.id === selectedRevCourseId) ||
                relevantCourses[0] ||
                courses[0];

              const activeRevSession =
                dateSessions.find((s) => s.courseId === activeRevCourse?.id) || null;

              const activeRevRecords = activeRevSession
                ? records.filter((r) => r.sessionId === activeRevSession.id)
                : [];

              const activeCourseStudents = (() => {
                if (!activeRevCourse) return students;
                if (activeRevCourse.enrolledStudentNims && activeRevCourse.enrolledStudentNims.length > 0) {
                  const cleanSet = new Set(activeRevCourse.enrolledStudentNims.map((n) => (n || '').trim()));
                  return students.filter((s) => cleanSet.has((s?.nim || '').trim()));
                }
                return students;
              })();

              let hadirCount = 0;
              let izinCount = 0;
              let sakitCount = 0;
              let dispensasiCount = 0;
              let alpaCount = 0;

              activeCourseStudents.forEach((st) => {
                const r = activeRevRecords.find((rec) => rec.studentNim.trim() === st.nim.trim());
                const stt = r ? r.status : 'ALPA';
                if (stt === 'HADIR') hadirCount++;
                else if (stt === 'IZIN') izinCount++;
                else if (stt === 'SAKIT') sakitCount++;
                else if (stt === 'DISPENSASI') dispensasiCount++;
                else alpaCount++;
              });

              const handlePrevMonth = () => {
                setCalendarMonth(new Date(calYear, calMonth - 1, 1));
              };

              const handleNextMonth = () => {
                setCalendarMonth(new Date(calYear, calMonth + 1, 1));
              };

              const handleJumpToday = () => {
                const now = new Date();
                setCalendarMonth(now);
                setSelectedRevDate(getLocalDateString(now));
              };

              const handleStatusClick = (studentNim: string, newStatus: AttendanceStatus, notes?: string) => {
                if (!activeRevSession || !activeRevCourse) return;
                appStore.setAttendanceRecord(
                  activeRevSession.id,
                  activeRevCourse.id,
                  studentNim,
                  newStatus,
                  'ADMIN (Revisi)',
                  notes
                );
                setToastRev(`Presensi NIM ${studentNim} direvisi menjadi ${newStatus}!`);
                setTimeout(() => setToastRev(null), 3000);
              };

              const handleMarkAllHadir = () => {
                if (!activeRevSession || !activeRevCourse) return;
                appStore.batchMarkAll(activeRevSession.id, activeRevCourse.id, 'HADIR', 'ADMIN (Revisi)');
                setToastRev(`Semua ${activeCourseStudents.length} mahasiswa ditandai HADIR!`);
                setTimeout(() => setToastRev(null), 3000);
              };

              const handleCreateSessionForDate = () => {
                if (!activeRevCourse) return;
                const nextMeetingNumber = 1;
                const timeParts = activeRevCourse.time.replace('WIB', '').replace(/\./g, ':').split('-');
                const startTime = timeParts[0]?.trim() || '08:00';
                const endTime = timeParts[1]?.trim() || '09:40';

                const created = appStore.createSession({
                  courseId: activeRevCourse.id,
                  meetingNumber: nextMeetingNumber,
                  date: selectedRevDate,
                  startTime,
                  endTime,
                  topic: `Perkuliahan Pertemuan ke-${nextMeetingNumber}`,
                  dosenPresent: true,
                  isOpenForSelfCheckin: false,
                  createdByNim: auth.nim || 'ADMIN',
                });

                appStore.batchMarkAll(created.id, activeRevCourse.id, 'HADIR', 'ADMIN (Revisi)');
                setSelectedRevCourseId(activeRevCourse.id);
                setToastRev(`Sesi pertemuan ke-${nextMeetingNumber} berhasil dibuat untuk tanggal ${selectedRevDate}!`);
                setTimeout(() => setToastRev(null), 3000);
              };

              const handleStartInlineEditSession = () => {
                if (!activeRevSession) return;
                setEditSessMeetingNumber(activeRevSession.meetingNumber || 1);
                setEditSessStartTime(activeRevSession.startTime || '08:00');
                setEditSessEndTime(activeRevSession.endTime || '09:40');
                setEditSessTopic(activeRevSession.topic || '');
                setEditSessDosenPresent(Boolean(activeRevSession.dosenPresent));
                setIsEditingSessionInline(true);
              };

              const handleSaveInlineSession = (e: React.FormEvent) => {
                e.preventDefault();
                if (!activeRevSession) return;
                const safeMeeting = Math.max(1, Number(editSessMeetingNumber) || 1);
                const cleanTopic =
                  editSessTopic.trim() || `Perkuliahan Pertemuan ke-${safeMeeting}`;

                appStore.updateSession(activeRevSession.id, {
                  meetingNumber: safeMeeting,
                  startTime: editSessStartTime.trim() || '08:00',
                  endTime: editSessEndTime.trim() || '09:40',
                  topic: cleanTopic,
                  dosenPresent: editSessDosenPresent,
                });

                setIsEditingSessionInline(false);
                setToastRev(`Detail Pertemuan ke-${safeMeeting} berhasil diperbarui!`);
                setTimeout(() => setToastRev(null), 3000);
              };

              const handleDeleteRevSession = () => {
                if (!activeRevSession) return;
                if (confirm(`Hapus sesi pertemuan tanggal ${selectedRevDate} untuk mata kuliah ${activeRevCourse.name}?`)) {
                  appStore.deleteSession(activeRevSession.id);
                  setIsEditingSessionInline(false);
                  setToastRev('Sesi pertemuan berhasil dihapus.');
                  setTimeout(() => setToastRev(null), 3000);
                }
              };

              const filteredRevStudents = activeCourseStudents
                .filter(
                  (s) =>
                    s.name.toLowerCase().includes(searchRevStudent.toLowerCase()) ||
                    s.nim.includes(searchRevStudent)
                )
                .sort((a, b) => a.nim.trim().localeCompare(b.nim.trim(), undefined, { numeric: true }));

              return (
                <div className="space-y-6">
                  {/* Toast Feedback */}
                  {toastRev && (
                    <div className="p-4 bg-emerald-600 text-white rounded-2xl shadow-lg flex items-center justify-between text-xs font-bold animate-fade-in">
                      <div className="flex items-center space-x-2">
                        <CheckCircle2 className="w-4 h-4 text-emerald-200" />
                        <span>{toastRev}</span>
                      </div>
                      <button onClick={() => setToastRev(null)} className="text-white/80 hover:text-white">✕</button>
                    </div>
                  )}

                  {/* Header */}
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div>
                      <h1 className="text-2xl font-extrabold text-[#0F2942] tracking-tight">
                        Kalender Intervensi Presensi
                      </h1>
                      <p className="text-xs text-slate-500 mt-0.5 font-medium">
                        Pilih tanggal untuk melihat jadwal dan mengoreksi data presensi perkuliahan.
                      </p>
                    </div>

                    <div className="flex items-center">
                      <button
                        type="button"
                        onClick={handleJumpToday}
                        className="px-4 py-2 bg-white hover:bg-[#EBF5FF] text-[#1D70B8] border border-slate-200 hover:border-[#1D70B8] text-xs font-bold rounded-xl transition-colors active:scale-95"
                      >
                        Lompat ke Hari Ini
                      </button>
                    </div>
                  </div>

                  {/* Layout Grid: Left Calendar Widget + Right Intervention Workspace */}
                  <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                    {/* LEFT COLUMN: INTERACTIVE MONTHLY CALENDAR */}
                    <div className="lg:col-span-5 bg-white rounded-2xl p-5 sm:p-6 border border-slate-200/90 shadow-2xs space-y-4">
                      <div className="flex items-center justify-between">
                        <div>
                          <h3 className="text-base font-extrabold text-[#0F2942]">
                            {MONTH_NAMES_ID[calMonth]} {calYear}
                          </h3>
                          <p className="text-[11px] text-slate-400 font-medium">Pilih tanggal perkuliahan</p>
                        </div>
                        <div className="flex items-center space-x-1">
                          <button
                            onClick={handlePrevMonth}
                            className="p-2 rounded-xl hover:bg-[#EBF5FF] text-slate-600 hover:text-[#1D70B8] transition-colors"
                            title="Bulan Sebelumnya"
                          >
                            <ChevronLeft className="w-4 h-4" />
                          </button>
                          <button
                            onClick={handleNextMonth}
                            className="p-2 rounded-xl hover:bg-[#EBF5FF] text-slate-600 hover:text-[#1D70B8] transition-colors"
                            title="Bulan Berikutnya"
                          >
                            <ChevronRight className="w-4 h-4" />
                          </button>
                        </div>
                      </div>

                      <div className="grid grid-cols-7 gap-1 text-center font-bold text-[11px] text-slate-400 py-1 border-b border-slate-100">
                        {DAY_NAMES_SHORT.map((dn, idx) => (
                          <div key={idx} className={idx >= 5 ? 'text-rose-500' : ''}>{dn}</div>
                        ))}
                      </div>

                      <div className="grid grid-cols-7 gap-1.5 pt-1">
                        {Array.from({ length: firstDayIdx }).map((_, i) => (
                          <div key={`empty-${i}`} className="h-10 rounded-xl bg-slate-50/70" />
                        ))}

                        {Array.from({ length: daysInMonth }).map((_, i) => {
                          const dayNum = i + 1;
                          const dateStr = `${calYear}-${String(calMonth + 1).padStart(2, '0')}-${String(dayNum).padStart(2, '0')}`;
                          const isSelected = dateStr === selectedRevDate;
                          const isToday = dateStr === getLocalDateString();
                          const daySessions = sessions.filter((s) => s.date === dateStr);
                          const hasSession = daySessions.length > 0;

                          return (
                            <button
                              key={dateStr}
                              onClick={() => {
                                setSelectedRevDate(dateStr);
                                setSelectedRevCourseId('');
                              }}
                              className={`h-11 rounded-xl flex flex-col items-center justify-center relative transition-all text-xs font-bold ${
                                isSelected
                                  ? 'bg-[#1D70B8] text-white shadow-md shadow-[#1D70B8]/25 scale-105 z-10'
                                  : isToday
                                  ? 'bg-[#EBF5FF] text-[#1D70B8] border-2 border-[#1D70B8] hover:bg-sky-100'
                                  : hasSession
                                  ? 'bg-emerald-50 text-emerald-900 hover:bg-emerald-100 border border-emerald-200'
                                  : 'hover:bg-slate-100 text-slate-700'
                              }`}
                            >
                              <span>{dayNum}</span>
                              {hasSession && (
                                <span
                                  className={`w-1.5 h-1.5 rounded-full mt-0.5 ${
                                    isSelected ? 'bg-sky-200' : 'bg-emerald-600'
                                  }`}
                                  title={`${daySessions.length} sesi absensi`}
                                />
                              )}
                            </button>
                          );
                        })}
                      </div>

                      <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between text-[11px] text-slate-500 gap-2 font-medium">
                        <div className="flex items-center space-x-1.5">
                          <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" />
                          <span>Ada Sesi Absensi</span>
                        </div>
                        <div className="flex items-center space-x-1.5">
                          <span className="w-2.5 h-2.5 rounded-md border-2 border-[#1D70B8] bg-[#EBF5FF]" />
                          <span>Hari Ini</span>
                        </div>
                        <div className="flex items-center space-x-1.5">
                          <span className="w-2.5 h-2.5 rounded-md bg-[#1D70B8]" />
                          <span>Terpilih</span>
                        </div>
                      </div>
                    </div>

                    {/* RIGHT COLUMN: ATTENDANCE REVISION WORKSPACE */}
                    <div className="lg:col-span-7 min-w-0 space-y-5">
                      {/* Active Date Header Card */}
                      <div className="bg-white rounded-2xl p-5 sm:p-6 border border-slate-200/90 shadow-2xs space-y-4">
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-100">
                          <div>
                            <div className="flex items-center gap-2 text-[11px] font-bold text-[#1D70B8]">
                              <span>Jadwal & Presensi</span>
                              <span className="text-slate-300">•</span>
                              <span className="text-slate-500 font-semibold">
                                {dateSessions.length} Sesi Terbuka
                              </span>
                            </div>
                            <h3 className="text-base sm:text-lg font-extrabold text-[#0F2942] mt-0.5 whitespace-nowrap">
                              {selDateFormatted}
                            </h3>
                          </div>

                          <div className="flex items-center gap-2 shrink-0">
                            <label
                              htmlFor="rev-date-input"
                              className="text-xs text-slate-500 font-semibold whitespace-nowrap"
                            >
                              Ubah Tanggal:
                            </label>
                            <input
                              id="rev-date-input"
                              type="date"
                              value={selectedRevDate}
                              onChange={(e) => {
                                if (e.target.value) {
                                  setSelectedRevDate(e.target.value);
                                  setSelectedRevCourseId('');
                                }
                              }}
                              className="bg-[#F4F7FA] border border-slate-200 rounded-xl px-3 py-1.5 text-xs font-bold text-[#0F2942] focus:outline-none focus:border-[#1D70B8] focus:bg-white transition-colors"
                            />
                          </div>
                        </div>

                        {/* Course Selector for Selected Day */}
                        {relevantCourses.length === 0 ? (
                          <div className="p-4 rounded-xl bg-[#F4F7FA] border border-slate-200/80 text-xs text-slate-600 leading-relaxed">
                            Tidak ada jadwal kuliah reguler pada hari <strong className="text-[#0F2942]">{selDayName}</strong>. Anda dapat menggunakan mata kuliah yang ditampilkan di bawah jika mengadakan kelas pengganti.
                          </div>
                        ) : (
                          <div className="space-y-2.5">
                            <span className="text-xs font-bold text-slate-700 block">
                              Pilih Mata Kuliah Hari {selDayName}:
                            </span>
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                              {relevantCourses.map((c) => {
                                const isCur = c.id === activeRevCourse?.id;
                                const hasSess = dateSessions.some((s) => s.courseId === c.id);

                                return (
                                  <button
                                    key={c.id}
                                    type="button"
                                    onClick={() => setSelectedRevCourseId(c.id)}
                                    className={`px-3.5 py-2.5 rounded-xl text-xs transition-all flex items-center justify-between gap-2 text-left bg-white ${
                                      isCur
                                        ? 'border-2 border-[#1D70B8] text-[#1D70B8] font-extrabold shadow-2xs'
                                        : 'border border-slate-200 hover:border-slate-300 text-slate-700 hover:text-[#0F2942] font-bold'
                                    }`}
                                  >
                                    <span className="truncate">{c.name}</span>
                                    <span
                                      className={`px-2 py-0.5 rounded-md text-[10px] font-bold shrink-0 border ${
                                        hasSess
                                          ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                          : 'bg-[#F4F7FA] text-slate-500 border-slate-200'
                                      }`}
                                    >
                                      {hasSess ? 'Sesi Ada' : 'Kosong'}
                                    </span>
                                  </button>
                                );
                              })}
                            </div>
                          </div>
                        )}
                      </div>

                      {/* ACTIVE COURSE INTERVENTION WORKSPACE */}
                      {activeRevCourse && (
                        <div className="bg-white rounded-2xl p-5 sm:p-6 border border-slate-200/90 shadow-2xs space-y-5">
                          {/* Course Details & Actions Header */}
                          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-100">
                            <div>
                              <div className="flex flex-wrap items-center gap-2">
                                <span className="text-xs font-mono font-bold px-2.5 py-0.5 rounded-md bg-[#EBF5FF] text-[#1D70B8] border border-[#D0E4F7]">
                                  {activeRevCourse.code} • {activeRevCourse.sks} SKS
                                </span>
                                <span className="text-xs text-slate-500 font-mono font-semibold">
                                  {activeRevCourse.time} • {activeRevCourse.room}
                                </span>
                              </div>
                              <h4 className="text-base font-extrabold text-[#0F2942] mt-1.5">
                                {activeRevCourse.name}
                              </h4>
                              <p className="text-xs text-slate-500">
                                Dosen Pengampu: <strong className="text-slate-700">{activeRevCourse.dosen}</strong>
                              </p>
                            </div>

                            {/* Export / Print Actions if session exists */}
                            {activeRevSession && (
                              <div className="flex flex-wrap items-center gap-2 shrink-0">
                                <button
                                  type="button"
                                  onClick={() => setShowRevPrintModal(true)}
                                  className="px-3.5 py-2 bg-[#1D70B8] hover:bg-[#155996] text-white text-xs font-bold rounded-xl transition-all flex items-center space-x-1.5 shadow-2xs active:scale-95"
                                >
                                  <Printer className="w-3.5 h-3.5" />
                                  <span>Cetak PDF</span>
                                </button>
                                <button
                                  type="button"
                                  onClick={() =>
                                    exportSingleSessionCsv(
                                      activeRevCourse,
                                      activeRevSession,
                                      activeCourseStudents,
                                      activeRevRecords
                                    )
                                  }
                                  className="px-3.5 py-2 bg-white hover:bg-[#F4F7FA] text-slate-700 border border-slate-200 hover:border-slate-300 text-xs font-bold rounded-xl flex items-center space-x-1.5 transition-colors"
                                >
                                  <Download className="w-3.5 h-3.5 text-emerald-600" />
                                  <span>Unduh CSV</span>
                                </button>
                              </div>
                            )}
                          </div>

                          {/* CASE 1: SESSION EXISTS */}
                          {activeRevSession ? (
                            <div className="space-y-4">
                              {/* Session Metadata Banner + Inline Edit Form */}
                              <div className="p-4 rounded-xl bg-[#F4F7FA] border border-slate-200/80 text-xs">
                                {!isEditingSessionInline ? (
                                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                                    <div>
                                      <div className="font-extrabold text-[#0F2942] text-xs sm:text-sm">
                                        Pertemuan Ke-{activeRevSession.meetingNumber} — {activeRevSession.topic}
                                      </div>
                                      <p className="text-slate-500 text-[11px] mt-1 font-medium">
                                        Waktu: {activeRevSession.startTime} - {activeRevSession.endTime} WIB • Dosen Hadir: {activeRevSession.dosenPresent ? 'Ya' : 'Tidak'}
                                      </p>
                                    </div>

                                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                                      <button
                                        type="button"
                                        onClick={handleStartInlineEditSession}
                                        className="px-3.5 py-2 text-[#1D70B8] bg-white hover:bg-[#EBF5FF] border border-slate-200 hover:border-[#1D70B8] rounded-xl text-xs font-bold transition-colors flex items-center space-x-1.5"
                                        title="Ubah nomor pertemuan, jam, atau topik"
                                      >
                                        <Edit2 className="w-3.5 h-3.5" />
                                        <span>Edit Sesi</span>
                                      </button>
                                      <button
                                        type="button"
                                        onClick={handleDeleteRevSession}
                                        className="px-3.5 py-2 text-[#E11D48] bg-white hover:bg-rose-50 border border-rose-200 rounded-xl text-xs font-bold transition-colors flex items-center space-x-1.5"
                                        title="Hapus sesi ini"
                                      >
                                        <Trash2 className="w-3.5 h-3.5" />
                                        <span>Hapus Sesi</span>
                                      </button>
                                    </div>
                                  </div>
                                ) : (
                                  <form onSubmit={handleSaveInlineSession} className="space-y-3">
                                    <div className="flex items-center justify-between border-b border-slate-200 pb-2">
                                      <span className="font-extrabold text-[#0F2942] text-xs">
                                        Pengaturan Sesi Perkuliahan
                                      </span>
                                      <button
                                        type="button"
                                        onClick={() => setIsEditingSessionInline(false)}
                                        className="text-slate-400 hover:text-slate-700 font-bold text-xs"
                                      >
                                        Batal
                                      </button>
                                    </div>

                                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                                      <div>
                                        <label className="block text-[11px] font-bold text-slate-600 mb-1">
                                          Pertemuan Ke-
                                        </label>
                                        <input
                                          type="number"
                                          min={1}
                                          max={32}
                                          value={editSessMeetingNumber}
                                          onChange={(e) => {
                                            const val = Number(e.target.value);
                                            setEditSessMeetingNumber(val);
                                            if (/^Perkuliahan Pertemuan ke-\d+$/i.test(editSessTopic.trim())) {
                                              setEditSessTopic(`Perkuliahan Pertemuan ke-${val || 1}`);
                                            }
                                          }}
                                          className="w-full px-3 py-1.5 rounded-lg bg-white border border-slate-300 text-xs font-bold text-[#0F2942] focus:outline-none focus:border-[#1D70B8]"
                                          required
                                        />
                                      </div>

                                      <div>
                                        <label className="block text-[11px] font-bold text-slate-600 mb-1">
                                          Jam Mulai
                                        </label>
                                        <input
                                          type="text"
                                          placeholder="08:00"
                                          value={editSessStartTime}
                                          onChange={(e) => setEditSessStartTime(e.target.value)}
                                          className="w-full px-3 py-1.5 rounded-lg bg-white border border-slate-300 text-xs font-mono font-bold text-[#0F2942] focus:outline-none focus:border-[#1D70B8]"
                                          required
                                        />
                                      </div>

                                      <div>
                                        <label className="block text-[11px] font-bold text-slate-600 mb-1">
                                          Jam Selesai
                                        </label>
                                        <input
                                          type="text"
                                          placeholder="09:40"
                                          value={editSessEndTime}
                                          onChange={(e) => setEditSessEndTime(e.target.value)}
                                          className="w-full px-3 py-1.5 rounded-lg bg-white border border-slate-300 text-xs font-mono font-bold text-[#0F2942] focus:outline-none focus:border-[#1D70B8]"
                                          required
                                        />
                                      </div>
                                    </div>

                                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                                      <div className="sm:col-span-2">
                                        <label className="block text-[11px] font-bold text-slate-600 mb-1">
                                          Materi / Topik Perkuliahan
                                        </label>
                                        <input
                                          type="text"
                                          placeholder="Masukkan materi atau topik pertemuan..."
                                          value={editSessTopic}
                                          onChange={(e) => setEditSessTopic(e.target.value)}
                                          className="w-full px-3 py-1.5 rounded-lg bg-white border border-slate-300 text-xs font-semibold text-[#0F2942] focus:outline-none focus:border-[#1D70B8]"
                                          required
                                        />
                                      </div>

                                      <div>
                                        <label className="block text-[11px] font-bold text-slate-600 mb-1">
                                          Kehadiran Dosen
                                        </label>
                                        <select
                                          value={editSessDosenPresent ? 'YA' : 'TIDAK'}
                                          onChange={(e) => setEditSessDosenPresent(e.target.value === 'YA')}
                                          className="w-full px-3 py-1.5 rounded-lg bg-white border border-slate-300 text-xs font-bold text-[#0F2942] focus:outline-none focus:border-[#1D70B8]"
                                        >
                                          <option value="YA">Dosen Hadir (Ya)</option>
                                          <option value="TIDAK">Tidak Hadir (Tidak)</option>
                                        </select>
                                      </div>
                                    </div>

                                    <div className="flex items-center justify-end gap-2 pt-1">
                                      <button
                                        type="button"
                                        onClick={() => setIsEditingSessionInline(false)}
                                        className="px-3.5 py-1.5 rounded-lg bg-white border border-slate-300 text-slate-700 hover:bg-slate-50 text-xs font-bold"
                                      >
                                        Batal
                                      </button>
                                      <button
                                        type="submit"
                                        className="px-4 py-1.5 rounded-lg bg-[#1D70B8] hover:bg-[#155996] text-white text-xs font-bold flex items-center space-x-1.5"
                                      >
                                        <Save className="w-3.5 h-3.5" />
                                        <span>Simpan Perubahan</span>
                                      </button>
                                    </div>
                                  </form>
                                )}
                              </div>

                              {/* Status Summary Counters & Bulk Mark Hadir */}
                              <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 p-3.5 rounded-xl bg-[#F4F7FA] border border-slate-200/80">
                                <div className="flex flex-wrap items-center gap-1.5 text-xs">
                                  <span className="font-bold text-slate-600 mr-1 text-[11px]">Rekap:</span>
                                  <span className="px-2.5 py-1 rounded-lg bg-emerald-100 text-emerald-900 font-bold text-[11px]">
                                    Hadir: {hadirCount}
                                  </span>
                                  <span className="px-2.5 py-1 rounded-lg bg-sky-100 text-sky-900 font-bold text-[11px]">
                                    Izin: {izinCount}
                                  </span>
                                  <span className="px-2.5 py-1 rounded-lg bg-amber-100 text-amber-900 font-bold text-[11px]">
                                    Sakit: {sakitCount}
                                  </span>
                                  <span className="px-2.5 py-1 rounded-lg bg-purple-100 text-purple-900 font-bold text-[11px]">
                                    Dispen: {dispensasiCount}
                                  </span>
                                  <span className="px-2.5 py-1 rounded-lg bg-rose-100 text-rose-900 font-bold text-[11px]">
                                    Alfa: {alpaCount}
                                  </span>
                                </div>

                                <button
                                  type="button"
                                  onClick={handleMarkAllHadir}
                                  className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold transition-all shadow-2xs flex items-center space-x-1.5 shrink-0 self-start md:self-auto active:scale-95"
                                >
                                  <Check className="w-3.5 h-3.5" />
                                  <span>Tandai Semua Hadir</span>
                                </button>
                              </div>

                              {/* Student Search */}
                              <div className="relative">
                                <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                                <input
                                  type="text"
                                  placeholder="Cari nama atau NIM mahasiswa yang ingin direvisi..."
                                  value={searchRevStudent}
                                  onChange={(e) => setSearchRevStudent(e.target.value)}
                                  className="w-full pl-9 pr-4 py-2 rounded-xl bg-[#F4F7FA] border border-slate-200 text-xs focus:bg-white focus:border-[#1D70B8] focus:outline-none"
                                />
                              </div>

                              {/* Student Attendance List Table with Horizontal & Vertical Scroll */}
                              <div className="border border-slate-200 rounded-2xl overflow-hidden">
                                <div data-lenis-prevent className="max-h-96 overflow-x-auto overflow-y-auto">
                                  <table className="w-full min-w-[680px] text-left text-xs">
                                    <thead className="bg-[#F4F7FA] text-slate-600 font-bold uppercase tracking-wider text-[10px] sticky top-0 z-10 border-b border-slate-200">
                                      <tr>
                                        <th className="py-2.5 px-3 text-center w-10">No</th>
                                        <th className="py-2.5 px-3 w-28">NIM</th>
                                        <th className="py-2.5 px-3 min-w-[180px]">Nama Mahasiswa</th>
                                        <th className="py-2.5 px-3 text-center w-12">L/P</th>
                                        <th className="py-2.5 px-3 text-center min-w-[260px]">Intervensi Status</th>
                                      </tr>
                                    </thead>
                                    <tbody className="divide-y divide-slate-100 bg-white">
                                      {filteredRevStudents.map((st, index) => {
                                        const rec = activeRevRecords.find(
                                          (r) => r.studentNim.trim() === st.nim.trim()
                                        );
                                        const curStatus = rec ? rec.status : 'ALPA';

                                        return (
                                          <tr key={st.nim} className="hover:bg-[#F8FAFC] transition-colors">
                                            <td className="py-2.5 px-3 text-center text-slate-400 text-[11px]">
                                              {index + 1}
                                            </td>
                                            <td className="py-2.5 px-3 font-mono text-[#1D70B8] font-bold whitespace-nowrap">
                                              {st.nim}
                                            </td>
                                            <td className="py-2.5 px-3 font-semibold text-[#0F2942]">
                                              <div>{st.name}</div>
                                              {rec?.verifiedBy && (
                                                <span className="text-[10px] font-normal text-slate-400">
                                                  Oleh: {rec.verifiedBy}
                                                </span>
                                              )}
                                            </td>
                                            <td className="py-2.5 px-3 text-center text-slate-500 font-semibold text-[11px]">
                                              {st.gender}
                                            </td>
                                            <td className="py-2 px-3 text-center whitespace-nowrap">
                                              <div className="inline-flex items-center gap-1 bg-[#F4F7FA] p-1 rounded-xl border border-slate-200">
                                                {(['HADIR', 'IZIN', 'SAKIT', 'DISPENSASI', 'ALPA'] as AttendanceStatus[]).map((statusOption) => {
                                                  const isSelected = curStatus === statusOption;
                                                  return (
                                                    <button
                                                      key={statusOption}
                                                      onClick={() => handleStatusClick(st.nim, statusOption, rec?.notes)}
                                                      className={`px-2 py-1 rounded-lg text-[10px] font-extrabold transition-all ${
                                                        isSelected
                                                          ? statusOption === 'HADIR'
                                                            ? 'bg-emerald-600 text-white shadow-2xs'
                                                            : statusOption === 'IZIN'
                                                            ? 'bg-[#1D70B8] text-white shadow-2xs'
                                                            : statusOption === 'SAKIT'
                                                            ? 'bg-amber-500 text-white shadow-2xs'
                                                            : statusOption === 'DISPENSASI'
                                                            ? 'bg-purple-600 text-white shadow-2xs'
                                                            : 'bg-[#E11D48] text-white shadow-2xs'
                                                          : 'text-slate-600 hover:text-[#0F2942] hover:bg-white'
                                                      }`}
                                                    >
                                                      {statusOption === 'DISPENSASI' ? 'DISPEN' : statusOption}
                                                    </button>
                                                  );
                                                })}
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
                          ) : (
                            /* CASE 2: NO SESSION YET FOR THIS COURSE ON SELECTED DATE */
                            <div className="p-6 sm:p-8 rounded-xl border border-dashed border-slate-300 bg-[#F8FAFC] flex flex-col items-center text-center gap-4">
                              <div className="w-11 h-11 rounded-xl bg-white text-[#1D70B8] border border-slate-200 flex items-center justify-center shadow-2xs">
                                <CalendarDays className="w-5 h-5" />
                              </div>
                              <div className="space-y-1 max-w-md">
                                <h4 className="text-sm sm:text-base font-extrabold text-[#0F2942]">
                                  Belum Ada Sesi Presensi Tercatat
                                </h4>
                                <p className="text-xs text-slate-500 leading-relaxed">
                                  Mata kuliah <strong className="text-[#0F2942]">{activeRevCourse.name}</strong> belum memiliki daftar hadir pada tanggal <strong className="text-[#0F2942]">{selDateFormatted}</strong>.
                                </p>
                              </div>
                              <button
                                type="button"
                                onClick={handleCreateSessionForDate}
                                className="px-5 py-2.5 bg-[#1D70B8] hover:bg-[#155996] text-white text-xs font-bold rounded-xl inline-flex items-center justify-center gap-2 shadow-2xs transition-colors active:scale-95"
                              >
                                <Plus className="w-4 h-4 shrink-0" />
                                <span>Buat Sesi Presensi untuk Tanggal Ini</span>
                              </button>
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              );
            })()}

            {/* TAB 3: WHITELIST MAHASISWA & UPLOAD PDF */}
            {activeTab === 'STUDENTS' && (
              <div className="space-y-6">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div>
                    <h1 className="text-2xl font-extrabold text-[#0F2942] tracking-tight">
                      Whitelist Mahasiswa
                    </h1>
                    <p className="text-xs text-slate-500 mt-0.5 font-medium">
                      Total {students.length} Mahasiswa Terdaftar di Informatika A
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2.5">
                    <button
                      onClick={() => setShowUploadModal(true)}
                      className="btn-sscasn-secondary px-4 py-2.5 text-xs font-bold rounded-xl flex items-center space-x-1.5 active:scale-95"
                    >
                      <Upload className="w-4 h-4 text-[#1D70B8]" />
                      <span>Unggah PDF / CSV</span>
                    </button>

                    <button
                      onClick={() => setShowAddStudentModal(true)}
                      className="btn-sscasn-primary px-4 py-2.5 text-xs font-bold rounded-xl flex items-center space-x-1.5 active:scale-95"
                    >
                      <Plus className="w-4 h-4" />
                      <span>Tambah Mahasiswa</span>
                    </button>
                  </div>
                </div>

                {/* Student Table Card */}
                <div className="bg-white rounded-2xl border border-slate-200/90 shadow-2xs overflow-hidden">
                  <div className="p-4 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="relative w-full sm:w-72">
                      <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                      <input
                        type="text"
                        placeholder="Cari nama atau NIM mahasiswa..."
                        value={searchStudent}
                        onChange={(e) => setSearchStudent(e.target.value)}
                        className="w-full pl-9 pr-3 py-2 text-xs rounded-xl bg-[#F4F7FA] border border-slate-200 focus:bg-white focus:outline-none focus:border-[#1D70B8]"
                      />
                    </div>
                    <span className="text-xs text-slate-500 font-medium">
                      Total: <strong className="text-[#0F2942]">{students.length} Mahasiswa</strong> Terdaftar
                    </span>
                  </div>

                  <div data-lenis-prevent className="overflow-x-auto">
                    <table className="w-full text-left text-xs border-collapse">
                      <thead>
                        <tr className="bg-[#F4F7FA] border-b border-slate-200 text-slate-600 font-bold uppercase text-[11px]">
                          <th className="py-3 px-3 text-center w-12">No</th>
                          <th className="py-3 px-3 w-32">NIM</th>
                          <th className="py-3 px-3">Nama Lengkap</th>
                          <th className="py-3 px-3 text-center w-14">L/P</th>
                          <th className="py-3 px-3 text-center w-28">Status PIN</th>
                          <th className="py-3 px-3">PJ Mata Kuliah</th>
                          <th className="py-3 px-3 text-center w-36">Tindakan</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {filteredStudents.map((st, idx) => {
                          const pjForCourses = courses.filter((c) => c.pjNims.includes(st.nim));

                          return (
                            <tr key={st.nim} className="hover:bg-[#EBF5FF]/40 transition-colors">
                              <td className="py-3 px-3 text-center text-slate-400 font-mono">
                                {idx + 1}
                              </td>
                              <td className="py-3 px-3 font-mono font-bold text-[#1D70B8]">
                                {st.nim}
                              </td>
                              <td className="py-3 px-3 font-bold text-[#0F2942]">
                                {st.name}
                              </td>
                              <td className="py-3 px-3 text-center text-slate-500 font-semibold">
                                {st.gender}
                              </td>
                              <td className="py-3 px-3 text-center">
                                {st.isPinSet ? (
                                  <span className="px-2.5 py-0.5 rounded-md text-[10px] font-bold bg-emerald-100 text-emerald-800">
                                    PIN Aktif
                                  </span>
                                ) : (
                                  <span className="px-2.5 py-0.5 rounded-md text-[10px] font-semibold bg-slate-100 text-slate-500">
                                    Belum Dibuat
                                  </span>
                                )}
                              </td>
                              <td className="py-3 px-3">
                                {pjForCourses.length === 0 ? (
                                  <span className="text-slate-400 text-[11px]">-</span>
                                ) : (
                                  <div className="flex flex-wrap gap-1">
                                    {pjForCourses.map((c) => (
                                      <span
                                        key={c.id}
                                        className="px-2.5 py-0.5 bg-[#EBF5FF] text-[#1D70B8] border border-[#D0E4F7] rounded-md text-[10px] font-bold"
                                      >
                                        {c.name}
                                      </span>
                                    ))}
                                  </div>
                                )}
                              </td>
                              <td className="py-3 px-3 text-center">
                                <div className="inline-flex items-center space-x-1.5">
                                  {st.isPinSet && (
                                    <button
                                      onClick={() => handleResetPin(st)}
                                      title="Reset PIN Keamanan (Beri kesempatan mahasiswa buat PIN baru)"
                                      className="p-1.5 text-slate-500 hover:text-[#1D70B8] hover:bg-[#EBF5FF] rounded-lg transition-colors"
                                    >
                                      <RotateCcw className="w-3.5 h-3.5" />
                                    </button>
                                  )}
                                  <button
                                    onClick={() => handleDeleteStudent(st)}
                                    title="Hapus dari Whitelist"
                                    className="p-1.5 text-slate-400 hover:text-[#E11D48] hover:bg-rose-50 rounded-lg transition-colors"
                                  >
                                    <Trash2 className="w-3.5 h-3.5" />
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

            {/* TAB 4: PENGUMUMAN KELAS */}
            {activeTab === 'ANNOUNCEMENTS' && (
              <div className="space-y-6">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div>
                    <h1 className="text-2xl font-extrabold text-[#0F2942] tracking-tight">
                      Papan Pengumuman Kelas
                    </h1>
                    <p className="text-xs text-slate-500 mt-0.5 font-medium">
                      {announcements.length} Pengumuman Terbit
                    </p>
                  </div>
                  <button
                    onClick={() => setShowAnnModal(true)}
                    className="btn-sscasn-primary px-4 py-2.5 text-xs font-bold rounded-xl flex items-center space-x-1.5 active:scale-95 w-fit"
                  >
                    <Plus className="w-4 h-4" />
                    <span>Buat Pengumuman Baru</span>
                  </button>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {announcements.map((ann) => (
                    <div
                      key={ann.id}
                      className="bg-white rounded-2xl p-5 border border-slate-200/90 shadow-2xs flex flex-col justify-between"
                    >
                      <div>
                        <div className="flex items-center justify-between text-xs mb-2.5">
                          <span className="font-bold px-2.5 py-0.5 rounded-md text-[10px] bg-[#EBF5FF] text-[#1D70B8] border border-[#D0E4F7]">
                            {ann.category}
                          </span>
                          <span className="text-slate-400 font-mono text-[11px]">{ann.date}</span>
                        </div>
                        <h3 className="font-extrabold text-sm text-[#0F2942] mb-1.5">{ann.title}</h3>
                        <p className="text-xs text-slate-600 leading-relaxed">{ann.content}</p>
                      </div>
                      <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-500">
                        <span>Diposting oleh: {ann.author}</span>
                        <button
                          onClick={() => appStore.deleteAnnouncement(ann.id)}
                          className="text-slate-400 hover:text-[#E11D48] p-1 rounded-lg hover:bg-rose-50 transition-colors"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* TAB: KELOMPOK BELAJAR OTOMATIS */}
            {activeTab === 'KELOMPOK' && (
              <div className="space-y-4">
                <div>
                  <h1 className="text-xl sm:text-2xl font-extrabold text-[#0F2942] tracking-tight">
                    Manajemen Kelompok Belajar
                  </h1>
                  <p className="text-xs text-slate-500 mt-0.5 font-medium">
                    Buat dan kelola pembagian kelompok otomatis dengan filter pemerataan kemampuan di semua mata kuliah.
                  </p>
                </div>
                <GroupGeneratorPanel
                  courses={courses}
                  students={students}
                  allowCourseSelect
                  createdByNim="ADMIN"
                  existingSessions={groupSessions}
                  onChanged={() => setGroupSessions(appStore.getGroupSessions())}
                />
              </div>
            )}

            {/* TAB 5: PENGATURAN & BACKUP */}
            {activeTab === 'SETTINGS' && (
              <div className="space-y-6">
                <div>
                  <h1 className="text-xl sm:text-2xl font-extrabold text-[#0F2942] tracking-tight">
                    Pengaturan & Pencadangan Data
                  </h1>
                  <p className="text-xs text-slate-500 mt-0.5 font-medium">
                    Kelola semester akademik berjalan, keamanan password admin, dan pencadangan basis data.
                  </p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-stretch">
                  {/* Kartu 1: Pengaturan Semester Akademik */}
                  <div className="bg-white rounded-2xl p-6 border border-slate-200/90 shadow-2xs flex flex-col justify-between gap-5">
                    <div className="space-y-4">
                      <div className="pb-3.5 border-b border-slate-100">
                        <h3 className="text-base font-extrabold text-[#0F2942]">
                          Pengaturan Semester Akademik
                        </h3>
                      </div>

                      {semesterNotice && (
                        <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-xl text-xs text-emerald-800 font-semibold flex items-center gap-2">
                          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                          <span>{semesterNotice}</span>
                        </div>
                      )}

                      <div className="space-y-1.5 text-xs">
                        <label htmlFor="select-active-semester" className="block font-bold text-[#0F2942]">
                          Pilih Semester Berjalan
                        </label>
                        <select
                          id="select-active-semester"
                          value={activeSemester}
                          onChange={(e) => setActiveSemester(Number(e.target.value))}
                          className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 focus:border-[#1D70B8] focus:outline-none text-[#0F2942] font-semibold bg-white"
                        >
                          {[1, 2, 3, 4, 5, 6, 7, 8].map((sem) => (
                            <option key={sem} value={sem}>
                              Semester {sem} {sem === 3 ? '(Semester Sekarang)' : ''}
                            </option>
                          ))}
                        </select>
                        <p className="text-[11px] text-slate-400 leading-relaxed pt-0.5">
                          Mengubah semester di sini otomatis memperbarui statistik beranda dan header website.
                        </p>
                      </div>
                    </div>

                    <div className="pt-4 border-t border-slate-100 flex justify-end">
                      <button
                        type="button"
                        onClick={async () => {
                          await appStore.setActiveSemester(activeSemester);
                          setSemesterNotice(`Semester berhasil diubah menjadi Semester ${activeSemester}!`);
                          setTimeout(() => setSemesterNotice(null), 3500);
                        }}
                        className="w-full sm:w-auto btn-sscasn-primary px-5 py-2.5 text-xs font-bold rounded-xl inline-flex items-center justify-center gap-2 active:scale-95"
                      >
                        <Save className="w-3.5 h-3.5" />
                        <span>Simpan Semester Aktif</span>
                      </button>
                    </div>
                  </div>

                  {/* Kartu 2: Ganti Password Master Admin */}
                  <div className="bg-white rounded-2xl p-6 border border-slate-200/90 shadow-2xs flex flex-col justify-between gap-5">
                    <div className="space-y-4">
                      <div className="pb-3.5 border-b border-slate-100 flex items-start justify-between gap-3">
                        <div>
                          <h3 className="text-base font-extrabold text-[#0F2942]">
                            Ganti Password Master Admin
                          </h3>
                          <p className="text-xs text-slate-500 mt-0.5">
                            Perbarui kode akses masuk ke halaman Portal Admin.
                          </p>
                        </div>
                        <code className="shrink-0 bg-[#F4F7FA] border border-slate-200 px-2.5 py-1 rounded-lg font-mono text-[11px] font-bold text-[#0F2942]">
                          {adminPin}
                        </code>
                      </div>

                      {pinNotice && (
                        <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-xl text-xs text-emerald-800 font-semibold flex items-center gap-2">
                          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                          <span>{pinNotice}</span>
                        </div>
                      )}

                      <div className="space-y-1.5 text-xs">
                        <label htmlFor="new-master-pin-input" className="block font-bold text-[#0F2942]">
                          Password Admin Baru
                        </label>
                        <input
                          id="new-master-pin-input"
                          type="text"
                          placeholder="Masukkan password baru (min. 4 karakter)..."
                          value={newMasterPin}
                          onChange={(e) => setNewMasterPin(e.target.value)}
                          className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 focus:border-[#1D70B8] focus:outline-none font-mono text-[#0F2942]"
                        />
                        <p className="text-[11px] text-slate-400 leading-relaxed pt-0.5">
                          Gunakan kombinasi huruf dan angka yang mudah diingat namun aman.
                        </p>
                      </div>
                    </div>

                    <div className="pt-4 border-t border-slate-100 flex justify-end">
                      <button
                        type="button"
                        onClick={() => {
                          if (newMasterPin.trim().length < 4) {
                            alert('Password admin minimal 4 karakter.');
                            return;
                          }
                          appStore.setAdminPin(newMasterPin.trim());
                          setPinNotice('Password Admin Master berhasil diperbarui!');
                          setNewMasterPin('');
                          setTimeout(() => setPinNotice(null), 3500);
                        }}
                        className="w-full sm:w-auto btn-sscasn-primary px-5 py-2.5 text-xs font-bold rounded-xl inline-flex items-center justify-center gap-2 active:scale-95"
                      >
                        <Save className="w-3.5 h-3.5" />
                        <span>Simpan Password Baru</span>
                      </button>
                    </div>
                  </div>

                  {/* Kartu 3: Pencadangan & Pemulihan Data */}
                  <div className="md:col-span-2 bg-white rounded-2xl p-6 border border-slate-200/90 shadow-2xs flex flex-col lg:flex-row lg:items-center justify-between gap-5">
                    <div className="space-y-1 max-w-xl">
                      <h3 className="text-base font-extrabold text-[#0F2942]">
                        Pencadangan & Pemulihan Data
                      </h3>
                      <p className="text-xs text-slate-500 leading-relaxed">
                        Unduh salinan seluruh basis data (daftar mahasiswa, penugasan PJ, rekap presensi, dan materi) ke format JSON, atau kembalikan data ke pengaturan bawaan awal.
                      </p>
                    </div>

                    <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 shrink-0 text-xs">
                      <button
                        type="button"
                        onClick={() => {
                          const data = appStore.exportJson();
                          const blob = new Blob([data], { type: 'application/json' });
                          const url = URL.createObjectURL(blob);
                          const a = document.createElement('a');
                          a.href = url;
                          a.download = `Backup_Informatika_A_${new Date().toISOString().split('T')[0]}.json`;
                          a.click();
                        }}
                        className="px-4 py-2.5 rounded-xl bg-[#EBF5FF] hover:bg-[#D8ECFF] text-[#1D70B8] border border-[#C2E0FA] font-bold inline-flex items-center justify-center gap-2 transition-colors active:scale-95"
                      >
                        <Download className="w-4 h-4 shrink-0" />
                        <span>Unduh Cadangan (JSON)</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          if (confirm('PERINGATAN: Reset ke data bawaan awal mahasiswa Informatika A? Perubahan manual akan dikembalikan ke kondisi awal.')) {
                            appStore.resetToDefault();
                            alert('Basis data berhasil direset ke data default.');
                          }
                        }}
                        className="px-4 py-2.5 rounded-xl bg-[#FFF1F2] hover:bg-rose-100 text-[#E11D48] border border-rose-200 font-bold inline-flex items-center justify-center gap-2 transition-colors active:scale-95"
                      >
                        <RotateCcw className="w-4 h-4 shrink-0" />
                        <span>Reset Data Awal</span>
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* MODAL: ASSIGN PJ FOR A COURSE */}
            {activePjCourse && (
              <div className="fixed inset-0 z-50 bg-[#0F2942]/50 backdrop-blur-xs flex items-center justify-center p-4">
                <div className="bg-white rounded-3xl max-w-lg w-full max-h-[85vh] overflow-hidden flex flex-col shadow-2xl border border-slate-200 animate-in fade-in zoom-in-95 duration-150">
                  <div className="sscasn-hero-bg p-5 text-white flex items-start justify-between">
                    <div>
                      <span className="text-xs font-mono bg-white/15 border border-white/25 px-2.5 py-0.5 rounded-md text-sky-100 font-bold">
                        {activePjCourse.code}
                      </span>
                      <h3 className="text-base font-extrabold mt-1.5">
                        Penugasan PJ: {activePjCourse.name}
                      </h3>
                      <p className="text-xs text-sky-100/90 mt-0.5">
                        Centang mahasiswa dari daftar di bawah untuk menjadikannya PJ mata kuliah ini.
                      </p>
                    </div>
                    <button
                      onClick={() => setSelectedCourseForPj(null)}
                      className="bg-white/95 hover:bg-white text-[#0F2942] w-8 h-8 rounded-xl flex items-center justify-center"
                    >
                      ✕
                    </button>
                  </div>

                  <div className="p-3 border-b border-slate-200 bg-[#F4F7FA]">
                    <div className="relative">
                      <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                      <input
                        type="text"
                        placeholder="Cari mahasiswa untuk ditugaskan..."
                        value={pjModalSearch}
                        onChange={(e) => setPjModalSearch(e.target.value)}
                        className="w-full pl-9 pr-3 py-2 text-xs rounded-xl border border-slate-200 focus:outline-none focus:border-[#1D70B8] bg-white"
                      />
                    </div>
                  </div>

                  <div data-lenis-prevent className="p-4 overflow-y-auto flex-1 space-y-1.5">
                    {students
                      .filter(
                        (s) =>
                          s.name.toLowerCase().includes(pjModalSearch.toLowerCase()) ||
                          s.nim.includes(pjModalSearch)
                      )
                      .sort((a, b) => a.nim.trim().localeCompare(b.nim.trim(), undefined, { numeric: true }))
                      .map((st) => {
                        const isChecked = activePjCourse.pjNims.includes(st.nim);

                        return (
                          <label
                            key={st.nim}
                            className={`flex items-center justify-between p-3 rounded-2xl border cursor-pointer transition-all ${
                              isChecked
                                ? 'bg-[#EBF5FF]/80 border-[#1D70B8] text-[#0F2942]'
                                : 'bg-white border-slate-200 hover:bg-slate-50 text-slate-700'
                            }`}
                          >
                            <div className="flex items-center space-x-3">
                              <input
                                type="checkbox"
                                checked={isChecked}
                                onChange={() => handleTogglePj(activePjCourse.id, st.nim)}
                                className="w-4 h-4 rounded text-[#1D70B8] focus:ring-[#1D70B8]"
                              />
                              <div>
                                <p className="font-bold text-xs">{st.name}</p>
                                <p className="text-[10px] text-slate-400 font-mono">NIM: {st.nim}</p>
                              </div>
                            </div>
                            {isChecked && (
                              <span className="text-[10px] font-bold px-2.5 py-0.5 rounded-md bg-[#1D70B8] text-white">
                                Ditugaskan PJ
                              </span>
                            )}
                          </label>
                        );
                      })}
                  </div>

                  <div className="p-4 bg-[#F4F7FA] border-t border-slate-200 flex justify-end">
                    <button
                      onClick={() => setSelectedCourseForPj(null)}
                      className="btn-sscasn-primary px-6 py-2 rounded-xl text-xs font-bold"
                    >
                      Selesai
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* MODAL: UNGGAH PDF / CSV ROSTER */}
            {showUploadModal && (
              <div className="fixed inset-0 z-50 bg-[#0F2942]/50 backdrop-blur-xs flex items-center justify-center p-4">
                <div className="bg-white rounded-3xl max-w-xl w-full max-h-[85vh] overflow-hidden flex flex-col shadow-2xl border border-slate-200">
                  <div className="sscasn-hero-bg p-5 text-white flex items-center justify-between">
                    <div>
                      <h3 className="text-base font-extrabold">Unggah PDF Daftar Kelas / SK Mahasiswa</h3>
                      <p className="text-xs text-sky-100/90 mt-0.5">
                        Sistem otomatis mengekstrak NIM dan Nama mahasiswa langsung di browser.
                      </p>
                    </div>
                    <button
                      onClick={() => {
                        setShowUploadModal(false);
                        setParsedPreview([]);
                        setUploadError(null);
                      }}
                      className="bg-white/95 hover:bg-white text-[#0F2942] w-8 h-8 rounded-xl flex items-center justify-center"
                    >
                      ✕
                    </button>
                  </div>

                  <div data-lenis-prevent className="p-6 overflow-y-auto space-y-4 flex-1 text-xs">
                    <div className="border-2 border-dashed border-slate-300 hover:border-[#1D70B8] rounded-2xl p-6 text-center transition-colors bg-[#F8FAFC]">
                      <Upload className="w-8 h-8 text-[#1D70B8] mx-auto mb-2" />
                      <p className="font-bold text-[#0F2942]">
                        Pilih file PDF atau CSV (Daftar Mahasiswa)
                      </p>
                      <p className="text-[11px] text-slate-500 mt-1 mb-3">
                        Mendukung berkas SK, pembagian kelompok, atau daftar absensi resmi UIN SSC.
                      </p>
                      <input
                        type="file"
                        accept=".pdf,.csv,.txt"
                        onChange={handleFileUpload}
                        className="block mx-auto text-xs text-slate-500 file:mr-4 file:py-2 file:px-4 file:rounded-xl file:border-0 file:text-xs file:font-bold file:bg-[#1D70B8] file:text-white hover:file:bg-[#155a96]"
                      />
                    </div>

                    {isParsing && (
                      <div className="text-center py-4 text-xs text-slate-500 font-medium">
                        Sedang membaca berkas dan mengekstrak tabel mahasiswa...
                      </div>
                    )}

                    {uploadError && (
                      <div className="p-3 bg-rose-50 border border-rose-200 text-rose-800 rounded-xl text-xs flex items-center space-x-2">
                        <AlertCircle className="w-4 h-4 flex-shrink-0 text-rose-600" />
                        <span>{uploadError}</span>
                      </div>
                    )}

                    {parsedPreview.length > 0 && (
                      <div className="space-y-3">
                        <div className="flex items-center justify-between">
                          <span className="font-bold text-[#0F2942]">
                            Pratinjau Hasil Pembacaan: {parsedPreview.length} Mahasiswa
                          </span>
                          <span className="text-[11px] text-emerald-700 font-bold">
                            Berhasil diurai
                          </span>
                        </div>

                        <div data-lenis-prevent className="max-h-48 overflow-y-auto border border-slate-200 rounded-xl divide-y divide-slate-100">
                          {parsedPreview.map((st, i) => (
                            <div key={i} className="p-2.5 flex items-center justify-between text-xs">
                              <span className="font-mono text-[#1D70B8] font-bold">{st.nim}</span>
                              <span className="font-semibold text-[#0F2942]">{st.name}</span>
                              <span className="text-slate-400">{st.gender}</span>
                            </div>
                          ))}
                        </div>

                        <div className="flex items-center space-x-2 pt-2">
                          <button
                            onClick={() => handleApplyImport(false)}
                            className="w-1/2 py-2.5 btn-sscasn-primary rounded-xl font-bold"
                          >
                            Gabungkan (Merge)
                          </button>
                          <button
                            onClick={() => handleApplyImport(true)}
                            className="w-1/2 py-2.5 bg-[#0B3B66] hover:bg-[#092d4f] text-white rounded-xl font-bold"
                          >
                            Gantikan Semua (Replace)
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            )}

            {/* MODAL: TAMBAH MAHASISWA MANUAL */}
            {showAddStudentModal && (
              <div className="fixed inset-0 z-50 bg-[#0F2942]/50 backdrop-blur-xs flex items-center justify-center p-4">
                <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl border border-slate-200">
                  <h3 className="text-base font-extrabold text-[#0F2942]">Tambah Mahasiswa ke Whitelist</h3>
                  <p className="text-xs text-slate-500 mb-4">
                    Mahasiswa baru ini akan langsung diizinkan login menggunakan NIM-nya.
                  </p>

                  <form onSubmit={handleAddStudent} className="space-y-3 text-xs">
                    <div>
                      <label className="block font-bold text-slate-700 mb-1">Nomor Induk Mahasiswa (NIM)</label>
                      <input
                        type="text"
                        placeholder="Contoh: 2530311090"
                        value={newNim}
                        onChange={(e) => setNewNim(e.target.value.replace(/\D/g, ''))}
                        className="w-full px-3 py-2 rounded-xl border border-slate-300 focus:border-[#1D70B8] font-mono"
                        required
                      />
                    </div>

                    <div>
                      <label className="block font-bold text-slate-700 mb-1">Nama Lengkap</label>
                      <input
                        type="text"
                        placeholder="Contoh: Ahmad Zakaria"
                        value={newName}
                        onChange={(e) => setNewName(e.target.value)}
                        className="w-full px-3 py-2 rounded-xl border border-slate-300 focus:border-[#1D70B8]"
                        required
                      />
                    </div>

                    <div>
                      <label className="block font-bold text-slate-700 mb-1">Jenis Kelamin</label>
                      <select
                        value={newGender}
                        onChange={(e) => setNewGender(e.target.value as Gender)}
                        className="w-full px-3 py-2 rounded-xl border border-slate-300 focus:border-[#1D70B8] bg-white"
                      >
                        <option value="L">Laki-laki (L)</option>
                        <option value="P">Perempuan (P)</option>
                      </select>
                    </div>

                    <div className="pt-2 flex items-center space-x-2">
                      <button
                        type="button"
                        onClick={() => setShowAddStudentModal(false)}
                        className="w-1/3 py-2 btn-sscasn-secondary rounded-xl font-bold"
                      >
                        Batal
                      </button>
                      <button
                        type="submit"
                        className="w-2/3 py-2 btn-sscasn-primary font-bold rounded-xl"
                      >
                        Simpan Mahasiswa
                      </button>
                    </div>
                  </form>
                </div>
              </div>
            )}

            {/* MODAL: BUAT PENGUMUMAN */}
            {showAnnModal && (
              <div className="fixed inset-0 z-50 bg-[#0F2942]/50 backdrop-blur-xs flex items-center justify-center p-4">
                <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl border border-slate-200">
                  <h3 className="text-base font-extrabold text-[#0F2942]">Buat Pengumuman Baru</h3>
                  <p className="text-xs text-slate-500 mb-4">
                    Pemberitahuan untuk seluruh anggota kelas Informatika A.
                  </p>

                  <form onSubmit={handleCreateAnnouncement} className="space-y-3 text-xs">
                    <div>
                      <label className="block font-bold text-slate-700 mb-1">Judul Pengumuman</label>
                      <input
                        type="text"
                        placeholder="Contoh: Perubahan Jadwal Ujian Tengah Semester"
                        value={annTitle}
                        onChange={(e) => setAnnTitle(e.target.value)}
                        className="w-full px-3 py-2 rounded-xl border border-slate-300 focus:border-[#1D70B8]"
                        required
                      />
                    </div>

                    <div>
                      <label className="block font-bold text-slate-700 mb-1">Kategori</label>
                      <select
                        value={annCategory}
                        onChange={(e) => setAnnCategory(e.target.value as any)}
                        className="w-full px-3 py-2 rounded-xl border border-slate-300 focus:border-[#1D70B8] bg-white"
                      >
                        <option value="PENTING">Penting</option>
                        <option value="AKADEMIK">Akademik</option>
                        <option value="TUGAS">Tugas</option>
                        <option value="UMUM">Umum</option>
                      </select>
                    </div>

                    <div>
                      <label className="block font-bold text-slate-700 mb-1">Isi Pengumuman</label>
                      <textarea
                        rows={3}
                        placeholder="Rincian informasi atau pengumuman..."
                        value={annContent}
                        onChange={(e) => setAnnContent(e.target.value)}
                        className="w-full px-3 py-2 rounded-xl border border-slate-300 focus:border-[#1D70B8]"
                        required
                      />
                    </div>

                    <div className="pt-2 flex items-center space-x-2">
                      <button
                        type="button"
                        onClick={() => setShowAnnModal(false)}
                        className="w-1/3 py-2 btn-sscasn-secondary rounded-xl font-bold"
                      >
                        Batal
                      </button>
                      <button
                        type="submit"
                        className="w-2/3 py-2 btn-sscasn-primary font-bold rounded-xl"
                      >
                        Publikasikan
                      </button>
                    </div>
                  </form>
                </div>
              </div>
            )}

            {/* MODAL: SETTING MATA KULIAH */}
            {editingCourse && (
              <div className="fixed inset-0 z-50 bg-[#0F2942]/50 backdrop-blur-xs flex items-center justify-center p-4">
                <div className="bg-white rounded-3xl max-w-lg w-full max-h-[90vh] overflow-hidden flex flex-col shadow-2xl border border-slate-200 animate-in fade-in zoom-in-95 duration-150">
                  <div className="sscasn-hero-bg p-5 text-white flex items-start justify-between">
                    <div>
                      <span className="text-xs font-mono bg-white/15 border border-white/25 px-2.5 py-0.5 rounded-md text-sky-100 font-bold">
                        {editingCourse.code}
                      </span>
                      <h3 className="text-base font-extrabold mt-1.5">
                        Setting Mata Kuliah: {editingCourse.name}
                      </h3>
                      <p className="text-xs text-sky-100/90 mt-0.5">
                        Ubah nama mata kuliah, ikon, dosen, hari, jam perkuliahan, dan ruang kelas.
                      </p>
                    </div>
                    <button
                      onClick={() => setEditingCourse(null)}
                      className="bg-white/95 hover:bg-white text-[#0F2942] w-8 h-8 rounded-xl flex items-center justify-center"
                    >
                      ✕
                    </button>
                  </div>

                  <form data-lenis-prevent onSubmit={handleSaveCourse} className="p-6 overflow-y-auto space-y-3.5 flex-1 text-xs">
                    {courseEditNotice && (
                      <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-xl text-emerald-800 flex items-center space-x-2 font-semibold">
                        <Check className="w-4 h-4 text-emerald-600" />
                        <span>{courseEditNotice}</span>
                      </div>
                    )}

                    <div className="grid grid-cols-3 gap-3">
                      <div className="col-span-1">
                        <label className="block font-bold text-slate-700 mb-1">Kode MK</label>
                        <input
                          type="text"
                          value={editCourseCode}
                          onChange={(e) => setEditCourseCode(e.target.value)}
                          className="w-full px-3 py-2 rounded-xl border border-slate-300 focus:border-[#1D70B8] font-mono uppercase"
                          required
                        />
                      </div>
                      <div className="col-span-2">
                        <label className="block font-bold text-slate-700 mb-1">Nama Mata Kuliah</label>
                        <input
                          type="text"
                          value={editCourseName}
                          onChange={(e) => setEditCourseName(e.target.value)}
                          className="w-full px-3 py-2 rounded-xl border border-slate-300 focus:border-[#1D70B8]"
                          required
                        />
                      </div>
                    </div>

                    {/* Pemilih & Pratinjau Ikon Mata Kuliah */}
                    <div>
                      <label className="block font-bold text-slate-700 mb-1">Ikon Mata Kuliah</label>
                      <div className="flex items-center gap-3">
                        <div className="w-11 h-11 rounded-xl bg-[#F4F7FA] border border-slate-200 p-1.5 flex items-center justify-center shrink-0">
                          <img
                            src={editCourseIcon.trim() || getCourseIconSrc(editCourseName)}
                            alt="Pratinjau Ikon"
                            onError={(e) => {
                              e.currentTarget.src = '/logo.webp';
                            }}
                            className="w-full h-full object-contain"
                          />
                        </div>
                        <select
                          value={editCourseIcon}
                          onChange={(e) => setEditCourseIcon(e.target.value)}
                          className="flex-1 px-3 py-2 rounded-xl border border-slate-300 focus:border-[#1D70B8] bg-white font-semibold"
                        >
                          {AVAILABLE_COURSE_ICONS.map((opt) => (
                            <option key={opt.value || 'auto'} value={opt.value}>
                              {opt.label}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>

                    <div>
                      <label className="block font-bold text-slate-700 mb-1">Dosen Pengampu</label>
                      <input
                        type="text"
                        placeholder="Contoh: Dr. H. Ahmad Dahlan, M.Ag."
                        value={editCourseDosen}
                        onChange={(e) => setEditCourseDosen(e.target.value)}
                        className="w-full px-3 py-2 rounded-xl border border-slate-300 focus:border-[#1D70B8]"
                        required
                      />
                    </div>

                    <div className="grid grid-cols-3 gap-3">
                      <div>
                        <label className="block font-bold text-slate-700 mb-1">Semester</label>
                        <input
                          type="number"
                          min={1}
                          max={8}
                          value={editCourseSemester}
                          onChange={(e) => setEditCourseSemester(Number(e.target.value))}
                          className="w-full px-3 py-2 rounded-xl border border-slate-300 focus:border-[#1D70B8]"
                          required
                        />
                      </div>

                      <div>
                        <label className="block font-bold text-slate-700 mb-1">Bobot SKS</label>
                        <input
                          type="number"
                          min={0}
                          max={6}
                          value={editCourseSks}
                          onChange={(e) => setEditCourseSks(Number(e.target.value))}
                          className="w-full px-3 py-2 rounded-xl border border-slate-300 focus:border-[#1D70B8]"
                          required
                        />
                        <p className="text-[10px] text-slate-400 mt-0.5">Bisa 0 SKS</p>
                      </div>

                      <div>
                        <label className="block font-bold text-slate-700 mb-1">Hari Perkuliahan</label>
                        <select
                          value={editCourseDay}
                          onChange={(e) => setEditCourseDay(e.target.value)}
                          className="w-full px-3 py-2 rounded-xl border border-slate-300 focus:border-[#1D70B8] bg-white font-semibold"
                        >
                          <option value="Senin">Senin</option>
                          <option value="Selasa">Selasa</option>
                          <option value="Rabu">Rabu</option>
                          <option value="Kamis">Kamis</option>
                          <option value="Jumat">Jumat</option>
                          <option value="Sabtu">Sabtu</option>
                        </select>
                      </div>
                    </div>

                    <div>
                      <label className="block font-bold text-slate-700 mb-1">
                        Jam Perkuliahan
                      </label>
                      <input
                        type="text"
                        placeholder="Contoh: 07.30 - 09.10 WIB"
                        value={editCourseTime}
                        onChange={(e) => setEditCourseTime(e.target.value)}
                        className="w-full px-3 py-2 rounded-xl border border-slate-300 focus:border-[#1D70B8] font-mono"
                        required
                      />
                    </div>

                    <div>
                      <label className="block font-bold text-slate-700 mb-1">
                        Ruang Perkuliahan
                      </label>
                      <input
                        type="text"
                        placeholder="Contoh: Lab Komputasi 1 / Ruang Teori TI-02"
                        value={editCourseRoom}
                        onChange={(e) => setEditCourseRoom(e.target.value)}
                        className="w-full px-3 py-2 rounded-xl border border-slate-300 focus:border-[#1D70B8]"
                        required
                      />
                    </div>

                    <div>
                      <label className="block font-bold text-slate-700 mb-1">
                        Tautan Google Drive / RPS (Opsional)
                      </label>
                      <input
                        type="url"
                        placeholder="https://drive.google.com/..."
                        value={editCourseDrive}
                        onChange={(e) => setEditCourseDrive(e.target.value)}
                        className="w-full px-3 py-2 rounded-xl border border-slate-300 focus:border-[#1D70B8]"
                      />
                    </div>

                    <div>
                      <label className="block font-bold text-slate-700 mb-1">
                        Tautan Kuliah Online Resmi (Google Meet / Zoom)
                      </label>
                      <input
                        type="url"
                        placeholder="https://meet.google.com/... atau https://zoom.us/..."
                        value={editCourseMeetingUrl}
                        onChange={(e) => setEditCourseMeetingUrl(e.target.value)}
                        className="w-full px-3 py-2 rounded-xl border border-slate-300 focus:border-[#1D70B8] font-mono"
                      />
                    </div>

                    <div className="pt-3 flex items-center space-x-2 border-t border-slate-100">
                      <button
                        type="button"
                        onClick={() => setEditingCourse(null)}
                        className="w-1/3 py-2.5 btn-sscasn-secondary rounded-xl font-bold"
                      >
                        Batal
                      </button>
                      <button
                        type="submit"
                        className="w-2/3 py-2.5 btn-sscasn-primary font-bold rounded-xl flex items-center justify-center space-x-1.5"
                      >
                        <Save className="w-4 h-4" />
                        <span>Simpan Perubahan</span>
                      </button>
                    </div>
                  </form>
                </div>
              </div>
            )}

            {/* MODAL: TAMBAH MATA KULIAH BARU */}
            {showAddCourseModal && (
              <div className="fixed inset-0 z-50 bg-[#0F2942]/50 backdrop-blur-xs flex items-center justify-center p-4">
                <div className="bg-white rounded-3xl max-w-lg w-full max-h-[90vh] overflow-hidden flex flex-col shadow-2xl border border-slate-200 animate-in fade-in zoom-in-95 duration-150">
                  <div className="sscasn-hero-bg p-5 text-white flex items-start justify-between">
                    <div>
                      <span className="text-xs font-mono bg-white/15 border border-white/25 px-2.5 py-0.5 rounded-md text-sky-100 uppercase font-bold">
                        Mata Kuliah Baru
                      </span>
                      <h3 className="text-base font-extrabold mt-1.5">
                        Tambah Mata Kuliah Baru
                      </h3>
                      <p className="text-xs text-sky-100/90 mt-0.5">
                        Tambahkan mata kuliah baru untuk semester ini atau semester depan.
                      </p>
                    </div>
                    <button
                      onClick={() => setShowAddCourseModal(false)}
                      className="bg-white/95 hover:bg-white text-[#0F2942] w-8 h-8 rounded-xl flex items-center justify-center"
                    >
                      ✕
                    </button>
                  </div>

                  <form data-lenis-prevent onSubmit={handleCreateCourse} className="p-6 overflow-y-auto space-y-3.5 flex-1 text-xs">
                    <div className="grid grid-cols-3 gap-3">
                      <div className="col-span-1">
                        <label className="block font-bold text-slate-700 mb-1">Kode MK</label>
                        <input
                          type="text"
                          placeholder="TIF-401"
                          value={newCourseCode}
                          onChange={(e) => setNewCourseCode(e.target.value)}
                          className="w-full px-3 py-2 rounded-xl border border-slate-300 focus:border-[#1D70B8] font-mono uppercase"
                          required
                        />
                      </div>
                      <div className="col-span-2">
                        <label className="block font-bold text-slate-700 mb-1">Nama Mata Kuliah</label>
                        <input
                          type="text"
                          placeholder="Contoh: Pemrograman Mobile"
                          value={newCourseName}
                          onChange={(e) => setNewCourseName(e.target.value)}
                          className="w-full px-3 py-2 rounded-xl border border-slate-300 focus:border-[#1D70B8]"
                          required
                        />
                      </div>
                    </div>

                    {/* Pemilih & Pratinjau Ikon Mata Kuliah Baru */}
                    <div>
                      <label className="block font-bold text-slate-700 mb-1">Ikon Mata Kuliah</label>
                      <div className="flex items-center gap-3">
                        <div className="w-11 h-11 rounded-xl bg-[#F4F7FA] border border-slate-200 p-1.5 flex items-center justify-center shrink-0">
                          <img
                            src={newCourseIcon.trim() || getCourseIconSrc(newCourseName)}
                            alt="Pratinjau Ikon"
                            onError={(e) => {
                              e.currentTarget.src = '/logo.webp';
                            }}
                            className="w-full h-full object-contain"
                          />
                        </div>
                        <select
                          value={newCourseIcon}
                          onChange={(e) => setNewCourseIcon(e.target.value)}
                          className="flex-1 px-3 py-2 rounded-xl border border-slate-300 focus:border-[#1D70B8] bg-white font-semibold"
                        >
                          {AVAILABLE_COURSE_ICONS.map((opt) => (
                            <option key={opt.value || 'auto'} value={opt.value}>
                              {opt.label}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>

                    <div>
                      <label className="block font-bold text-slate-700 mb-1">Dosen Pengampu</label>
                      <input
                        type="text"
                        placeholder="Contoh: Dr. H. Ahmad Dahlan, M.Ag."
                        value={newCourseDosen}
                        onChange={(e) => setNewCourseDosen(e.target.value)}
                        className="w-full px-3 py-2 rounded-xl border border-slate-300 focus:border-[#1D70B8]"
                        required
                      />
                    </div>

                    <div className="grid grid-cols-3 gap-3">
                      <div>
                        <label className="block font-bold text-slate-700 mb-1">Semester</label>
                        <input
                          type="number"
                          min={1}
                          max={8}
                          value={newCourseSemester}
                          onChange={(e) => setNewCourseSemester(Number(e.target.value))}
                          className="w-full px-3 py-2 rounded-xl border border-slate-300 focus:border-[#1D70B8]"
                          required
                        />
                      </div>
                      <div>
                        <label className="block font-bold text-slate-700 mb-1">Bobot SKS</label>
                        <input
                          type="number"
                          min={0}
                          max={6}
                          value={newCourseSks}
                          onChange={(e) => setNewCourseSks(Number(e.target.value))}
                          className="w-full px-3 py-2 rounded-xl border border-slate-300 focus:border-[#1D70B8]"
                          required
                        />
                        <p className="text-[10px] text-slate-400 mt-0.5">Bisa 0 SKS</p>
                      </div>
                      <div>
                        <label className="block font-bold text-slate-700 mb-1">Hari Kuliah</label>
                        <select
                          value={newCourseDay}
                          onChange={(e) => setNewCourseDay(e.target.value)}
                          className="w-full px-3 py-2 rounded-xl border border-slate-300 focus:border-[#1D70B8] bg-white font-semibold"
                        >
                          <option value="Senin">Senin</option>
                          <option value="Selasa">Selasa</option>
                          <option value="Rabu">Rabu</option>
                          <option value="Kamis">Kamis</option>
                          <option value="Jumat">Jumat</option>
                          <option value="Sabtu">Sabtu</option>
                        </select>
                      </div>
                    </div>

                    <div>
                      <label className="block font-bold text-slate-700 mb-1">
                        Jam Perkuliahan
                      </label>
                      <input
                        type="text"
                        placeholder="Contoh: 07.30 - 09.10 WIB"
                        value={newCourseTime}
                        onChange={(e) => setNewCourseTime(e.target.value)}
                        className="w-full px-3 py-2 rounded-xl border border-slate-300 focus:border-[#1D70B8] font-mono"
                        required
                      />
                    </div>

                    <div>
                      <label className="block font-bold text-slate-700 mb-1">
                        Ruang Perkuliahan
                      </label>
                      <input
                        type="text"
                        placeholder="Contoh: Lab Komputasi 1 / Ruang Teori TI-02"
                        value={newCourseRoom}
                        onChange={(e) => setNewCourseRoom(e.target.value)}
                        className="w-full px-3 py-2 rounded-xl border border-slate-300 focus:border-[#1D70B8]"
                        required
                      />
                    </div>

                    <div>
                      <label className="block font-bold text-slate-700 mb-1">
                        Tautan Google Drive / RPS (Opsional)
                      </label>
                      <input
                        type="url"
                        placeholder="https://drive.google.com/..."
                        value={newCourseDrive}
                        onChange={(e) => setNewCourseDrive(e.target.value)}
                        className="w-full px-3 py-2 rounded-xl border border-slate-300 focus:border-[#1D70B8]"
                      />
                    </div>

                    <div>
                      <label className="block font-bold text-slate-700 mb-1">
                        Tautan Kuliah Online Resmi (Google Meet / Zoom)
                      </label>
                      <input
                        type="url"
                        placeholder="https://meet.google.com/... atau https://zoom.us/..."
                        value={newCourseMeetingUrl}
                        onChange={(e) => setNewCourseMeetingUrl(e.target.value)}
                        className="w-full px-3 py-2 rounded-xl border border-slate-300 focus:border-[#1D70B8] font-mono"
                      />
                    </div>

                    <div className="pt-3 flex items-center space-x-2 border-t border-slate-100">
                      <button
                        type="button"
                        onClick={() => setShowAddCourseModal(false)}
                        className="w-1/3 py-2.5 btn-sscasn-secondary rounded-xl font-bold"
                      >
                        Batal
                      </button>
                      <button
                        type="submit"
                        className="w-2/3 py-2.5 btn-sscasn-primary font-bold rounded-xl flex items-center justify-center space-x-1.5"
                      >
                        <Plus className="w-4 h-4" />
                        <span>Tambah Mata Kuliah</span>
                      </button>
                    </div>
                  </form>
                </div>
              </div>
            )}

            {/* MODAL: ATUR MAHASISWA PESERTA MATA KULIAH */}
            {enrollCourse && (
              <div className="fixed inset-0 z-50 bg-[#0F2942]/50 backdrop-blur-xs flex items-center justify-center p-4">
                <div className="bg-white rounded-3xl max-w-xl w-full max-h-[90vh] overflow-hidden flex flex-col shadow-2xl border border-slate-200 animate-in fade-in zoom-in-95 duration-150">
                  <div className="sscasn-hero-bg p-5 text-white flex items-start justify-between">
                    <div>
                      <span className="text-xs font-mono bg-white/15 border border-white/25 px-2.5 py-0.5 rounded-md text-sky-100 font-bold">
                        {enrollCourse.code} • {enrollCourse.sks} SKS
                      </span>
                      <h3 className="text-base font-extrabold mt-1.5 leading-snug">
                        Atur Mahasiswa Peserta: {enrollCourse.name}
                      </h3>
                      <p className="text-xs text-sky-100/90 mt-0.5">
                        Tentukan mahasiswa yang mengontrak mata kuliah ini sesuai beban SKS semester masing-masing.
                      </p>
                    </div>
                    <button
                      onClick={() => setEnrollCourse(null)}
                      className="bg-white/95 hover:bg-white text-[#0F2942] w-8 h-8 rounded-xl flex items-center justify-center"
                    >
                      ✕
                    </button>
                  </div>

                  <div data-lenis-prevent className="p-5 overflow-y-auto flex-1 text-xs space-y-4">
                    {enrollNotice && (
                      <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-xl text-emerald-800 flex items-center space-x-2 font-semibold">
                        <Check className="w-4 h-4 text-emerald-600 flex-shrink-0" />
                        <span>{enrollNotice}</span>
                      </div>
                    )}

                    <div className="space-y-3 bg-[#F4F7FA] p-3.5 rounded-2xl border border-slate-200/80">
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                        <div className="flex items-center space-x-2">
                          <span className="font-bold text-[#0F2942] text-xs">Peserta Terpilih:</span>
                          <span className="px-2.5 py-0.5 rounded-md bg-[#EBF5FF] text-[#1D70B8] font-mono font-bold text-xs border border-[#D0E4F7]">
                            {selectedStudentNims.length} / {students.length} Mahasiswa
                          </span>
                        </div>

                        <div className="flex items-center space-x-1.5 self-end sm:self-auto">
                          <button
                            type="button"
                            onClick={handleSelectAllEnrollStudents}
                            className="px-2.5 py-1 bg-white hover:bg-slate-100 text-slate-700 font-bold rounded-lg border border-slate-200 text-[11px] transition-colors"
                          >
                            Pilih Semua ({students.length})
                          </button>
                          <button
                            type="button"
                            onClick={handleDeselectAllEnrollStudents}
                            className="px-2.5 py-1 bg-white hover:bg-rose-50 text-[#E11D48] font-bold rounded-lg border border-slate-200 text-[11px] transition-colors"
                          >
                            Batalkan Semua
                          </button>
                        </div>
                      </div>

                      <div className="relative">
                        <Search className="w-3.5 h-3.5 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                        <input
                          type="text"
                          placeholder="Cari nama atau NIM mahasiswa..."
                          value={searchEnrollQuery}
                          onChange={(e) => setSearchEnrollQuery(e.target.value)}
                          className="w-full pl-9 pr-3 py-1.5 text-xs bg-white rounded-xl border border-slate-200 focus:outline-none focus:border-[#1D70B8]"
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
                          const isSelected = selectedStudentNims.includes(st.nim);
                          return (
                            <label
                              key={st.nim}
                              onClick={() => handleToggleEnrollStudent(st.nim)}
                              className={`flex items-center justify-between p-2.5 rounded-xl border cursor-pointer transition-all ${
                                isSelected
                                  ? 'bg-[#EBF5FF]/60 border-[#D0E4F7] shadow-2xs'
                                  : 'bg-white border-slate-200 hover:bg-slate-50 opacity-70'
                              }`}
                            >
                              <div className="flex items-center space-x-3">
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
                                  <span className="px-2.5 py-0.5 rounded-md bg-emerald-100 text-emerald-800 font-bold text-[10px]">
                                    Mengambil MK
                                  </span>
                                ) : (
                                  <span className="px-2.5 py-0.5 rounded-md bg-slate-100 text-slate-500 font-semibold text-[10px]">
                                    Tidak Mengambil
                                  </span>
                                )}
                              </div>
                            </label>
                          );
                        })}
                    </div>
                  </div>

                  <div className="p-4 bg-[#F4F7FA] border-t border-slate-200 flex items-center justify-between gap-3">
                    <p className="text-[11px] text-slate-500">
                      Pencetakan PDF dan rekap absensi MK ini akan otomatis menyesuaikan mahasiswa terpilih.
                    </p>
                    <div className="flex items-center space-x-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => setEnrollCourse(null)}
                        className="px-4 py-2 btn-sscasn-secondary rounded-xl font-bold text-xs"
                      >
                        Batal
                      </button>
                      <button
                        type="button"
                        onClick={handleSaveEnrollment}
                        className="px-4 py-2 btn-sscasn-primary font-bold rounded-xl text-xs flex items-center space-x-1.5 active:scale-95"
                      >
                        <Save className="w-3.5 h-3.5" />
                        <span>Simpan Peserta ({selectedStudentNims.length})</span>
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        </main>
      </div>

      {/* Print Official Sheet Modal */}
      {showRevPrintModal && activeRevCourse && activeRevSession && (
        <AttendanceSheetPrint
          course={activeRevCourse}
          session={activeRevSession}
          students={revCourseStudents}
          records={activeRevRecords}
          onClose={() => setShowRevPrintModal(false)}
        />
      )}
    </>
  );
}