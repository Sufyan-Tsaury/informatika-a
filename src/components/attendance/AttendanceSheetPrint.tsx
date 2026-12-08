'use client';

import React, { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { Course, AttendanceSession, AttendanceRecord, Student } from '@/lib/types';
import { Printer, Download, X } from 'lucide-react';
import { exportSingleSessionCsv } from '@/lib/exportUtils';

interface AttendanceSheetPrintProps {
  course: Course;
  session: AttendanceSession;
  students: Student[];
  records: AttendanceRecord[];
  onClose: () => void;
}

export default function AttendanceSheetPrint({
  course,
  session,
  students,
  records,
  onClose,
}: AttendanceSheetPrintProps) {
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
    document.body.classList.add('print-sheet-active');
    return () => {
      document.body.classList.remove('print-sheet-active');
    };
  }, []);

  // CRITICAL: Filter only records for THIS specific session!
  const sessionRecords = records.filter(
    (r) => !r.sessionId || r.sessionId === session.id
  );

  // Filter only students enrolled in this course (if enrolledStudentNims is defined and has elements)
  const courseStudents =
    course.enrolledStudentNims && course.enrolledStudentNims.length > 0
      ? students.filter((s) => {
          const cleanSet = new Set(course.enrolledStudentNims!.map((n) => (n || '').trim()));
          return cleanSet.has((s?.nim || '').trim());
        })
      : students;

  // Strictly sort students by NIM ascending (e.g. 03, 04, 05, etc.)
  const sortedStudents = [...courseStudents].sort((a, b) =>
    a.nim.trim().localeCompare(b.nim.trim(), undefined, { numeric: true })
  );

  let hadirCount = 0;
  let izinCount = 0;
  let sakitCount = 0;
  let alpaCount = 0;
  let dispensasiCount = 0;

  sortedStudents.forEach((st) => {
    const rec = sessionRecords.find((r) => r.studentNim.trim() === st.nim.trim());
    const status = rec ? rec.status : 'ALPA';
    if (status === 'HADIR') hadirCount++;
    else if (status === 'IZIN') izinCount++;
    else if (status === 'SAKIT') sakitCount++;
    else if (status === 'DISPENSASI') dispensasiCount++;
    else alpaCount++;
  });

  const total = sortedStudents.length;
  const pct = total > 0 ? (((hadirCount + dispensasiCount) / total) * 100).toFixed(1) : '0';

  const handlePrint = () => {
    window.print();
  };

  const handleCsvDownload = () => {
    exportSingleSessionCsv(course, session, sortedStudents, sessionRecords);
  };

  const cleanCourseName = (course.name || '').replace(/[’‘]/g, "'");
  const cleanCourseCode = (course.code || '').replace(/[–—]/g, "-");

  const formattedDate = (() => {
    try {
      const parts = session.date.split('-');
      const d =
        parts.length === 3
          ? new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]))
          : new Date(session.date);
      if (isNaN(d.getTime())) return `${course.day}, ${session.date}`;
      const dayName = course.day || d.toLocaleDateString('id-ID', { weekday: 'long' });
      const dayNum = String(d.getDate()).padStart(2, '0');
      const monthName = d.toLocaleDateString('id-ID', { month: 'long' });
      const yearNum = d.getFullYear();
      return `${dayName}, ${dayNum} ${monthName} ${yearNum}`;
    } catch {
      return `${course.day}, ${session.date}`;
    }
  })();

  if (!mounted) return null;

  return createPortal(
    <div
      id="printable-attendance-sheet-wrapper"
      data-lenis-prevent
      className="fixed inset-0 z-50 bg-[#0F2942]/60 backdrop-blur-xs overflow-y-auto p-4 sm:p-6 flex justify-center items-start print:static print:p-0 print:m-0 print:bg-white print:overflow-visible print:w-full print:h-auto print:block"
    >
      {/* Strict inline print stylesheet to guarantee desktop portrait orientation */}
      <style
        dangerouslySetInnerHTML={{
          __html: `
            @page {
              size: A4 portrait;
              margin: 10mm 12mm 10mm 12mm;
            }
            @media print {
              @page {
                size: A4 portrait;
                margin: 10mm 12mm 10mm 12mm;
              }
              body.print-sheet-active > *:not(#printable-attendance-sheet-wrapper) {
                display: none !important;
                visibility: hidden !important;
              }
            }
          `,
        }}
      />
      <div
        id="printable-attendance-sheet"
        className="bg-white text-slate-900 w-full max-w-4xl rounded-2xl shadow-2xl overflow-hidden border border-slate-200 my-6 print:m-0 print:p-0 print:w-[186mm] print:max-w-[186mm] print:shadow-none print:border-none print:rounded-none print:overflow-visible"
      >
        {/* Action Header - Hidden when printing */}
        <div className="no-print bg-[#F4F7FA] p-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center space-x-2.5">
            <span className="text-xs font-extrabold uppercase tracking-wider text-[#0F2942]">
              Pratinjau Cetak Daftar Hadir
            </span>
            <span className="text-[11px] px-2.5 py-1 rounded-lg bg-[#EBF5FF] text-[#1D70B8] font-bold border border-[#D0E4F7]">
              Siap Cetak / Simpan PDF
            </span>
          </div>
          <div className="flex items-center space-x-2">
            <button
              onClick={handleCsvDownload}
              className="flex items-center space-x-1.5 px-3.5 py-2 rounded-xl bg-white border border-slate-300 text-slate-700 hover:bg-slate-50 hover:border-slate-400 text-xs font-bold shadow-2xs transition-colors"
            >
              <Download className="w-3.5 h-3.5 text-[#1D70B8]" />
              <span>Unduh Excel (CSV)</span>
            </button>
            <button
              onClick={handlePrint}
              className="flex items-center space-x-1.5 px-4 py-2 rounded-xl bg-[#1D70B8] hover:bg-[#155996] text-white text-xs font-bold shadow-sm transition-all active:scale-95"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>Cetak / Simpan PDF</span>
            </button>
            <button
              onClick={onClose}
              className="p-2 text-slate-400 hover:text-[#0F2942] hover:bg-slate-200/70 rounded-xl transition-colors ml-1"
              title="Tutup Pratinjau"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Printable Document Content (Simpel & Bersih Tanpa Kop Surat dan Tanda Tangan) */}
        <div className="p-6 sm:p-10 print:p-0 font-sans text-slate-900">
          {/* Document Title */}
          <div className="text-center pb-3 mb-4 border-b-2 border-slate-900">
            <h1 className="text-base sm:text-lg font-black uppercase tracking-wider text-slate-950">
              DAFTAR HADIR PERKULIAHAN
            </h1>
            <p className="text-xs font-semibold text-slate-700 mt-0.5 tracking-wide">
              PROGRAM STUDI TEKNIK INFORMATIKA — KELAS INFORMATIKA A
            </p>
          </div>

          {/* Metadata Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 print:grid-cols-2 gap-x-6 gap-y-1.5 text-xs bg-slate-50/70 print:bg-transparent p-3.5 print:p-0 rounded-lg border border-slate-200 print:border-none mb-4">
            <div className="flex items-center">
              <span className="w-32 text-slate-600 font-medium">Mata Kuliah</span>
              <span className="font-bold text-slate-900">: {cleanCourseName} ({cleanCourseCode})</span>
            </div>
            <div className="flex items-center">
              <span className="w-32 text-slate-600 font-medium">Pertemuan Ke</span>
              <span className="font-bold text-slate-900">: Ke-{session.meetingNumber}</span>
            </div>
            <div className="flex items-center">
              <span className="w-32 text-slate-600 font-medium">Dosen Pengampu</span>
              <span className="font-bold text-slate-900">: {course.dosen}</span>
            </div>
            <div className="flex items-center">
              <span className="w-32 text-slate-600 font-medium">Hari / Tanggal</span>
              <span className="text-slate-900 font-medium">: {formattedDate}</span>
            </div>
            <div className="flex items-center">
              <span className="w-32 text-slate-600 font-medium">Bobot SKS / Ruang</span>
              <span className="text-slate-900 font-medium">: {course.sks} SKS / {course.room}</span>
            </div>
            <div className="flex items-center">
              <span className="w-32 text-slate-600 font-medium">Waktu Perkuliahan</span>
              <span className="text-slate-900 font-medium">: {session.startTime} - {session.endTime} WIB</span>
            </div>
            <div className="sm:col-span-2 print:col-span-2 flex mt-1 pt-1.5 border-t border-slate-200 print:border-slate-300">
              <span className="w-32 text-slate-600 font-medium flex-shrink-0">Materi / Topik</span>
              <span className="text-slate-900 font-medium">: {session.topic}</span>
            </div>
          </div>

          {/* Attendance Table */}
          <table className="w-full text-left border-collapse border border-slate-700 font-sans text-[11px] mb-4">
            <thead>
              <tr className="bg-slate-100 print:bg-slate-200/80 text-slate-900">
                <th className="border border-slate-600 px-2 py-1.5 text-center w-10">No</th>
                <th className="border border-slate-600 px-2 py-1.5 text-center w-32 font-mono">NIM</th>
                <th className="border border-slate-600 px-2.5 py-1.5">Nama Mahasiswa</th>
                <th className="border border-slate-600 px-2 py-1.5 text-center w-12">L/P</th>
                <th className="border border-slate-600 px-2 py-1.5 text-center w-32">Status</th>
              </tr>
            </thead>
            <tbody>
              {sortedStudents.map((st, index) => {
                const rec = sessionRecords.find((r) => r.studentNim.trim() === st.nim.trim());
                const status = rec ? rec.status : 'ALPA';

                return (
                  <tr
                    key={st.nim}
                    className={index % 2 === 0 ? 'bg-white' : 'bg-slate-50/40 print:bg-transparent'}
                  >
                    <td className="border border-slate-400 px-2 py-1 text-center text-slate-700">{index + 1}</td>
                    <td className="border border-slate-400 px-2 py-1 text-center font-mono text-slate-800">{st.nim}</td>
                    <td className="border border-slate-400 px-2.5 py-1 font-semibold text-slate-900">{st.name}</td>
                    <td className="border border-slate-400 px-2 py-1 text-center text-slate-700">{st.gender}</td>
                    <td className="border border-slate-400 px-2 py-1 text-center font-bold">
                      {status === 'HADIR' && <span className="text-emerald-800">HADIR</span>}
                      {status === 'IZIN' && <span className="text-blue-800">IZIN</span>}
                      {status === 'SAKIT' && <span className="text-amber-800">SAKIT</span>}
                      {status === 'DISPENSASI' && <span className="text-purple-800">DISPENSASI</span>}
                      {status === 'ALPA' && <span className="text-red-800">ALPA</span>}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>

          {/* Summary Box */}
          <div className="font-sans text-xs border border-slate-400 p-3 rounded-lg bg-slate-50/50 print:bg-transparent flex flex-wrap items-center justify-between">
            <div className="space-x-1">
              <span className="font-bold text-slate-900">Rekapitulasi: </span>
              <span>Total: <strong>{total} Mahasiswa</strong> | </span>
              <span className="text-emerald-800 font-bold">Hadir: {hadirCount}</span> |{' '}
              <span className="text-blue-800 font-bold">Izin: {izinCount}</span> |{' '}
              <span className="text-amber-800 font-bold">Sakit: {sakitCount}</span> |{' '}
              <span className="text-purple-800 font-bold">Dispensasi: {dispensasiCount}</span> |{' '}
              <span className="text-red-800 font-bold">Alpa: {alpaCount}</span>
            </div>
            <div className="font-bold text-slate-900 mt-1 sm:mt-0">
              Persentase Kehadiran: <span className="text-[#1D70B8] print:text-slate-950 font-black">{pct}%</span>
            </div>
          </div>
        </div>
      </div>
    </div>,
    document.body
  );
}
