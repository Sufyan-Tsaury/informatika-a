import { Course, AttendanceSession, AttendanceRecord, Student } from './types';

export function exportSingleSessionCsv(
  course: Course,
  session: AttendanceSession,
  students: Student[],
  records: AttendanceRecord[]
) {
  const dateStr = session.date;
  const title = `REKAPITULASI PRESENSI KELAS INFORMATIKA A`;
  const subTitle = `PROGRAM STUDI TEKNIK INFORMATIKA`;

  const metaRows = [
    [title],
    [subTitle],
    ['Mata Kuliah', course.name],
    ['Kode MK / SKS', `${course.code} / ${course.sks} SKS`],
    ['Dosen Pengampu', course.dosen],
    ['Pertemuan Ke', `Pertemuan ke-${session.meetingNumber}`],
    ['Hari / Tanggal', (() => {
      try {
        const parts = session.date.split('-');
        const d = parts.length === 3
          ? new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]))
          : new Date(session.date);
        const dayName = course.day || d.toLocaleDateString('id-ID', { weekday: 'long' });
        const dayNum = String(d.getDate()).padStart(2, '0');
        const monthName = d.toLocaleDateString('id-ID', { month: 'long' });
        const yearNum = d.getFullYear();
        return `${dayName}, ${dayNum} ${monthName} ${yearNum}`;
      } catch {
        return `${course.day}, ${session.date}`;
      }
    })()],
    ['Waktu Perkuliahan', `${session.startTime} - ${session.endTime} WIB`],
    ['Ruang Perkuliahan', course.room],
    ['Materi / Topik', `"${session.topic.replace(/"/g, '""')}"`],
    [''],
    ['NO', 'NIM', 'NAMA MAHASISWA', 'JK', 'STATUS KEHADIRAN', 'WAKTU ABSEN', 'METODE', 'CATATAN'],
  ];

  let hadirCount = 0;
  let izinCount = 0;
  let sakitCount = 0;
  let alpaCount = 0;
  let dispensasiCount = 0;

  const sessionRecords = records.filter(
    (r) => !r.sessionId || r.sessionId === session.id
  );

  const courseStudents =
    course.enrolledStudentNims && course.enrolledStudentNims.length > 0
      ? students.filter((s) => {
          const cleanSet = new Set(course.enrolledStudentNims!.map((n) => (n || '').trim()));
          return cleanSet.has((s?.nim || '').trim());
        })
      : students;

  const sortedStudents = [...courseStudents].sort((a, b) =>
    a.nim.trim().localeCompare(b.nim.trim(), undefined, { numeric: true })
  );

  const studentRows = sortedStudents.map((st, idx) => {
    const rec = sessionRecords.find((r) => r.studentNim.trim() === st.nim.trim());
    const status = rec ? rec.status : 'ALPA';
    if (status === 'HADIR') hadirCount++;
    else if (status === 'IZIN') izinCount++;
    else if (status === 'SAKIT') sakitCount++;
    else if (status === 'DISPENSASI') dispensasiCount++;
    else alpaCount++;

    const time = rec?.timestamp ? new Date(rec.timestamp).toLocaleTimeString('id-ID') : '-';
    const method = rec?.verifiedBy === 'MANDIRI' ? 'Presensi Mandiri' : 'Verifikasi PJ';
    const notes = rec?.notes || '-';

    return [
      (idx + 1).toString(),
      `'${st.nim}`, // prevent Excel scientific notation
      st.name,
      st.gender,
      status,
      time,
      method,
      `"${notes.replace(/"/g, '""')}"`,
    ];
  });

  const total = students.length;
  const presentPct = total > 0 ? (((hadirCount + dispensasiCount) / total) * 100).toFixed(1) : '0';

  const summaryRows = [
    [''],
    ['RINGKASAN KEHADIRAN'],
    ['Total Mahasiswa Terdaftar', total.toString()],
    ['Hadir', hadirCount.toString()],
    ['Izin', izinCount.toString()],
    ['Sakit', sakitCount.toString()],
    ['Dispensasi', dispensasiCount.toString()],
    ['Alpa / Tanpa Keterangan', alpaCount.toString()],
    ['Persentase Kehadiran (Hadir + Dispensasi)', `${presentPct}%`],
  ];

  const allRows = [...metaRows, ...studentRows, ...summaryRows];
  const csvContent = '\uFEFF' + allRows.map((r) => r.join(',')).join('\r\n');

  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.setAttribute('href', url);
  link.setAttribute(
    'download',
    `Presensi_Informatika_A_${course.name.replace(/\s+/g, '_')}_P${session.meetingNumber}_${dateStr}.csv`
  );
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}

export function exportMatrixAttendanceCsv(
  course: Course,
  sessions: AttendanceSession[],
  students: Student[],
  records: AttendanceRecord[]
) {
  const sortedSessions = [...sessions].sort((a, b) => a.meetingNumber - b.meetingNumber);

  const headerRow = [
    'NO',
    'NIM',
    'NAMA MAHASISWA',
    ...sortedSessions.map((s) => `P${s.meetingNumber} (${s.date})`),
    'HADIR',
    'IZIN',
    'SAKIT',
    'DISPENSASI',
    'ALPA',
    '% KEHADIRAN',
  ];

  const courseStudents =
    course.enrolledStudentNims && course.enrolledStudentNims.length > 0
      ? students.filter((s) => {
          const cleanSet = new Set(course.enrolledStudentNims!.map((n) => (n || '').trim()));
          return cleanSet.has((s?.nim || '').trim());
        })
      : students;

  const sortedStudents = [...courseStudents].sort((a, b) =>
    a.nim.trim().localeCompare(b.nim.trim(), undefined, { numeric: true })
  );

  const dataRows = sortedStudents.map((st, idx) => {
    let hadir = 0;
    let izin = 0;
    let sakit = 0;
    let alpa = 0;
    let dispensasi = 0;

    const sessionStatuses = sortedSessions.map((sess) => {
      const r = records.find((rec) => rec.sessionId === sess.id && rec.studentNim.trim() === st.nim.trim());
      const stt = r ? r.status : 'ALPA';
      if (stt === 'HADIR') hadir++;
      else if (stt === 'IZIN') izin++;
      else if (stt === 'SAKIT') sakit++;
      else if (stt === 'DISPENSASI') dispensasi++;
      else alpa++;
      return stt === 'DISPENSASI' ? 'D' : stt[0]; // H, I, S, D, A
    });

    const totalSessions = sortedSessions.length;
    const pct = totalSessions > 0 ? (((hadir + dispensasi) / totalSessions) * 100).toFixed(1) + '%' : '0%';

    return [
      (idx + 1).toString(),
      `'${st.nim}`,
      st.name,
      ...sessionStatuses,
      hadir.toString(),
      izin.toString(),
      sakit.toString(),
      dispensasi.toString(),
      alpa.toString(),
      pct,
    ];
  });

  const allRows = [
    [`REKAPITULASI PRESENSI SEMESTER KELAS INFORMATIKA A`],
    [`PROGRAM STUDI TEKNIK INFORMATIKA`],
    [`Mata Kuliah: ${course.name} (${course.code}) | Dosen: ${course.dosen}`],
    [''],
    headerRow,
    ...dataRows,
  ];

  const csvContent = '\uFEFF' + allRows.map((r) => r.join(',')).join('\r\n');
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.setAttribute('href', url);
  link.setAttribute(
    'download',
    `Rekap_Semester_Informatika_A_${course.name.replace(/\s+/g, '_')}.csv`
  );
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}
