'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import {
  ArrowLeft,
  BookOpen,
  Calendar,
  MapPin,
  FileText,
  CheckCircle2,
  Upload,
  Trash2,
  Download,
  Lock,
  User,
  ExternalLink,
  Users,
} from 'lucide-react';
import { appStore } from '@/lib/store';
import { Course, Student, CourseMaterial, AuthSession } from '@/lib/types';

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

export default function CourseDetailPage() {
  const params = useParams();
  const router = useRouter();
  const courseId = typeof params?.id === 'string' ? decodeURIComponent(params.id) : '';

  const [courses, setCourses] = useState<Course[]>([]);
  const [students, setStudents] = useState<Student[]>([]);
  const [materials, setMaterials] = useState<CourseMaterial[]>([]);
  const [auth, setAuth] = useState<AuthSession | null>(null);
  const [readMaterialIds, setReadMaterialIds] = useState<string[]>([]);
  const [isLoaded, setIsLoaded] = useState(false);

  const [isUploading, setIsUploading] = useState(false);
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  useEffect(() => {
    const updateData = () => {
      setCourses(appStore.getCourses());
      setStudents(appStore.getStudents());
      setMaterials(appStore.getMaterials());
      const currentAuth = appStore.getAuth();
      setAuth(currentAuth);
      setReadMaterialIds(appStore.getReadMaterialIds(currentAuth?.nim || 'guest'));
      setIsLoaded(true);
    };

    updateData();
    const unsub = appStore.subscribe(updateData);
    return () => unsub();
  }, []);

  const showToast = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(null), 3500);
  };

  const course = courses.find((c) => c.id === courseId);

  const getPjNames = (pjNims?: string[]) => {
    if (!pjNims || !Array.isArray(pjNims) || pjNims.length === 0) return 'Belum ditugaskan';
    const pjs = (students || []).filter((s) => s?.nim && pjNims.includes(s.nim.trim()));
    if (pjs.length === 0) return 'Belum ditugaskan';
    return pjs.map((p) => p.name || p.nim).join(', ');
  };

  const handleDirectFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!auth) {
      alert('Akses Ditolak: Anda harus login sebagai Mahasiswa, PJ, atau Admin untuk mengunggah berkas.');
      e.target.value = '';
      return;
    }

    const file = e.target.files?.[0];
    if (!file || !course) return;

    setIsUploading(true);
    const sizeInMb = (file.size / (1024 * 1024)).toFixed(2);
    const fileSizeStr = `${sizeInMb} MB`;
    const cleanFileName = file.name;

    const reader = new FileReader();
    reader.onload = (event) => {
      const result = event.target?.result as string;
      appStore.addMaterial({
        courseId: course.id,
        title: cleanFileName,
        type: 'TUGAS',
        url: result,
        uploadedBy: auth?.role === 'ADMIN' ? 'Admin' : auth?.name || 'Mahasiswa',
        fileSize: fileSizeStr,
      });
      setIsUploading(false);
      showToast(`Berkas "${cleanFileName}" berhasil diunggah!`);
      e.target.value = '';
    };
    reader.onerror = () => {
      setIsUploading(false);
      alert('Gagal membaca berkas. Silakan coba lagi.');
    };
    reader.readAsDataURL(file);
  };

  const handleDeleteMaterial = (id: string, title: string) => {
    if (!auth) {
      alert('Akses Ditolak: Anda harus login untuk menghapus berkas.');
      return;
    }
    if (confirm(`Hapus berkas "${title}"? Tindakan ini akan menghapus berkas secara permanen.`)) {
      appStore.deleteMaterial(id);
      showToast(`Berkas "${title}" berhasil dihapus.`);
    }
  };

  if (isLoaded && !course) {
    return (
      <div className="min-h-screen bg-[#F4F7FA] flex flex-col items-center justify-center px-4 text-center pb-24">
        <BookOpen className="w-12 h-12 text-slate-300 mb-3" />
        <h1 className="font-display text-xl font-bold text-[#0F2942]">
          Mata Kuliah Tidak Ditemukan
        </h1>
        <p className="text-xs sm:text-sm text-slate-500 mt-1 max-w-md">
          Data mata kuliah yang Anda cari tidak tersedia atau telah diperbarui.
        </p>
        <Link
          href="/#matakuliah"
          className="mt-5 px-5 py-2.5 rounded-full bg-[#1D70B8] hover:bg-[#155996] text-white font-bold text-xs inline-flex items-center gap-2 transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Kembali ke Daftar Mata Kuliah</span>
        </Link>
      </div>
    );
  }

  if (!course) {
    return (
      <div className="min-h-screen bg-[#F4F7FA] flex items-center justify-center pb-24">
        <p className="text-xs font-semibold text-slate-400">Memuat informasi mata kuliah...</p>
      </div>
    );
  }

  const courseMaterials = materials.filter((m) => m.courseId === course.id);
  const iconSrc = course.icon && course.icon.trim() ? course.icon : getCourseIconSrc(course.name);

  return (
    <div className="min-h-screen bg-[#F4F7FA] pb-28 md:pb-16">
      {/* Header Banner Mata Kuliah */}
      <div className="sscasn-hero-bg text-white -mt-16 sm:-mt-[76px] pt-24 sm:pt-28 pb-10 px-4 sm:px-6 lg:px-8">
        <div className="max-w-4xl mx-auto">
          <button
            type="button"
            onClick={() => router.back()}
            className="inline-flex items-center gap-2 text-xs font-bold text-sky-200 hover:text-white mb-6 transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Kembali</span>
          </button>

          <div className="flex flex-col sm:flex-row sm:items-center gap-5">
            <div className="w-20 h-20 sm:w-24 sm:h-24 rounded-3xl bg-white/10 backdrop-blur-xs border border-white/15 p-3 flex items-center justify-center shrink-0">
              <img
                src={iconSrc}
                alt={course.name}
                onError={(e) => {
                  e.currentTarget.src = '/logo.webp';
                }}
                className="w-full h-full object-contain drop-shadow-md"
              />
            </div>

            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2 text-xs font-mono font-bold text-sky-200">
                <span>{course.code}</span>
                <span>•</span>
                <span>{course.sks} SKS</span>
              </div>

              <h1 className="font-display text-2xl sm:text-3xl font-bold text-white tracking-tight mt-1 leading-snug">
                {course.name}
              </h1>

              <p className="text-xs sm:text-sm text-sky-100/90 mt-1.5">
                Dosen Pengampu: <span className="font-semibold text-white">{course.dosen}</span>
              </p>
            </div>
          </div>

          {/* Info Jadwal, Ruangan & PJ */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mt-7 pt-6 border-t border-white/15 text-xs">
            <div className="flex items-center gap-2.5 text-sky-100">
              <Calendar className="w-4 h-4 text-sky-300 shrink-0" />
              <div>
                <span className="text-sky-200/75 block text-[10px] uppercase font-bold tracking-wider">
                  Hari & Waktu
                </span>
                <span className="font-semibold text-white">
                  {course.day}, {course.time}
                </span>
              </div>
            </div>

            <div className="flex items-center gap-2.5 text-sky-100">
              <MapPin className="w-4 h-4 text-sky-300 shrink-0" />
              <div>
                <span className="text-sky-200/75 block text-[10px] uppercase font-bold tracking-wider">
                  Ruang Perkuliahan
                </span>
                <span className="font-semibold text-white">{course.room}</span>
              </div>
            </div>

            <div className="flex items-center gap-2.5 text-sky-100">
              <Users className="w-4 h-4 text-sky-300 shrink-0" />
              <div className="min-w-0">
                <span className="text-sky-200/75 block text-[10px] uppercase font-bold tracking-wider">
                  Penanggung Jawab (PJ)
                </span>
                <span className="font-semibold text-white truncate block">
                  {getPjNames(course.pjNims)}
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Konten Utama Halaman Mata Kuliah */}
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 pt-8 space-y-6">
        {/* Deskripsi & Silabus */}
        <section className="sscasn-card p-6 sm:p-7">
          <h2 className="font-sans font-bold text-[#0F2942] uppercase tracking-[0.08em] text-[11px] mb-2">
            Deskripsi & Silabus Mata Kuliah
          </h2>
          <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
            {course.description || 'Deskripsi silabus perkuliahan untuk mata kuliah ini.'}
          </p>
        </section>

        {/* Repositori Berkas Materi & Tugas */}
        <section className="sscasn-card p-6 sm:p-7">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-slate-100">
            <div>
              <h2 className="font-display font-bold text-[#0F2942] text-base sm:text-lg">
                Berkas Materi & Tugas Kuliah
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                {auth
                  ? `Tersedia ${courseMaterials.length} berkas tersimpan pada mata kuliah ini.`
                  : 'Login diperlukan untuk mengunggah atau mengunduh berkas.'}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {auth ? (
                <label
                  className={`cursor-pointer px-4 py-2.5 rounded-full font-bold text-xs flex items-center gap-2 transition-all ${
                    isUploading
                      ? 'bg-slate-400 text-white cursor-not-allowed'
                      : 'bg-[#1D70B8] hover:bg-[#155996] text-white hover:-translate-y-0.5'
                  }`}
                >
                  <Upload className="w-4 h-4" />
                  <span>{isUploading ? 'Mengunggah Berkas...' : 'Upload File / Tugas'}</span>
                  <input
                    type="file"
                    onChange={handleDirectFileUpload}
                    disabled={isUploading}
                    className="hidden"
                  />
                </label>
              ) : (
                <Link
                  href={`/login?redirect=/mata-kuliah/${course.id}`}
                  className="px-4 py-2.5 rounded-full border border-slate-200 hover:border-[#1D70B8] text-[#0F2942] font-bold text-xs flex items-center gap-1.5 transition-colors"
                >
                  <Lock className="w-3.5 h-3.5 text-[#1D70B8]" />
                  <span>Login untuk Upload</span>
                </Link>
              )}

              {course.driveLink && auth && (
                <a
                  href={course.driveLink}
                  target="_blank"
                  rel="noreferrer"
                  className="px-4 py-2.5 rounded-full border border-slate-200 hover:border-[#1D70B8] text-[#0F2942] font-bold text-xs flex items-center gap-1.5 transition-colors"
                >
                  <span>Google Drive</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              )}
            </div>
          </div>

          {courseMaterials.length === 0 ? (
            <div className="text-center py-12 text-slate-500 space-y-2">
              <FileText className="w-9 h-9 mx-auto text-slate-300" />
              <p className="font-semibold text-sm text-[#0F2942]">
                Belum ada berkas atau tugas yang diunggah.
              </p>
              {!auth && (
                <p className="text-xs text-slate-400">
                  Silakan login terlebih dahulu untuk menambahkan materi atau tugas kuliah.
                </p>
              )}
            </div>
          ) : (
            <div className="space-y-3 mt-2">
              {(() => {
                const readSet = new Set(readMaterialIds);
                const readCount = courseMaterials.filter((m) => readSet.has(m.id)).length;
                const pct = Math.round((readCount / courseMaterials.length) * 100);
                return (
                  <div className="p-3.5 rounded-xl bg-[#F8FAFC] border border-slate-200/80 space-y-2">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-bold text-[#0F2942]">
                        Progress Literasi Materi
                      </span>
                      <span className="font-extrabold text-[#1D70B8]">
                        {readCount} / {courseMaterials.length} Dipelajari ({pct}%)
                      </span>
                    </div>
                    <div className="w-full h-2 rounded-full bg-slate-200 overflow-hidden">
                      <div
                        className="h-full bg-[#1D70B8] rounded-full transition-all duration-300"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                );
              })()}

              <div className="divide-y divide-slate-100">
                {courseMaterials.map((mat) => {
                  const isRead = readMaterialIds.includes(mat.id);
                  return (
                <div
                  key={mat.id}
                  className="py-4 first:pt-3 last:pb-1 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div className="flex items-start gap-3 min-w-0">
                    <FileText className="w-5 h-5 text-[#1D70B8] shrink-0 mt-0.5" />
                    <div className="min-w-0 flex-1">
                      <p className="font-bold text-[#0F2942] text-xs sm:text-sm break-words">
                        {mat.title}
                      </p>
                      <div className="text-[11px] text-slate-500 mt-1 flex flex-wrap items-center gap-1.5">
                        <span className="inline-flex items-center gap-1 font-semibold text-[#1D70B8]">
                          <User className="w-3 h-3" />
                          <span>{mat.uploadedBy || 'Mahasiswa'}</span>
                        </span>
                        <span>•</span>
                        <span>{mat.uploadedAt}</span>
                        {mat.fileSize && (
                          <>
                            <span>•</span>
                            <span className="font-mono text-slate-500">{mat.fileSize}</span>
                          </>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 self-end sm:self-center shrink-0 flex-wrap justify-end">
                    <button
                      type="button"
                      onClick={() => {
                        const nowRead = appStore.toggleMaterialRead(auth?.nim || 'guest', mat.id);
                        setReadMaterialIds(appStore.getReadMaterialIds(auth?.nim || 'guest'));
                        showToast(nowRead ? 'Materi ditandai sudah dipelajari.' : 'Status baca dibatalkan.');
                      }}
                      className={`px-3 py-1.5 rounded-full border text-xs font-bold flex items-center gap-1.5 transition-colors ${
                        isRead
                          ? 'bg-emerald-50 border-emerald-200 text-emerald-700'
                          : 'bg-white border-slate-200 text-slate-600 hover:border-[#1D70B8] hover:text-[#1D70B8]'
                      }`}
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>{isRead ? 'Sudah Dipelajari' : 'Tandai Dipelajari'}</span>
                    </button>

                    {auth ? (
                      <a
                        href={mat.url}
                        download={mat.title}
                        target="_blank"
                        rel="noreferrer"
                        className="px-4 py-1.5 rounded-full border border-slate-200 hover:bg-[#1D70B8] text-[#1D70B8] hover:text-white font-bold text-xs flex items-center gap-1.5 transition-colors"
                      >
                        <Download className="w-3.5 h-3.5" />
                        <span>Unduh / Buka</span>
                      </a>
                    ) : (
                      <Link
                        href={`/login?redirect=/mata-kuliah/${course.id}`}
                        className="px-3.5 py-1.5 rounded-full border border-slate-200 text-[#0F2942] font-bold text-xs flex items-center gap-1.5"
                      >
                        <Lock className="w-3.5 h-3.5 text-[#1D70B8]" />
                        <span>Login untuk Unduh</span>
                      </Link>
                    )}

                    {auth && (
                      <button
                        type="button"
                        onClick={() => handleDeleteMaterial(mat.id, mat.title)}
                        title="Hapus berkas ini"
                        aria-label={`Hapus berkas ${mat.title}`}
                        className="p-2 rounded-full text-[#E11D48] hover:bg-rose-50 transition-colors"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                </div>
                  );
                })}
              </div>
            </div>
          )}
        </section>
      </div>

      {/* Floating Toast Notification */}
      {toastMsg && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-24 md:bottom-6 right-4 md:right-6 z-50 bg-[#092B4E] text-white px-5 py-3 rounded-full shadow-xl flex items-center gap-2 text-xs font-semibold"
        >
          <CheckCircle2 className="w-4 h-4 text-emerald-400" />
          <span>{toastMsg}</span>
        </div>
      )}
    </div>
  );
}