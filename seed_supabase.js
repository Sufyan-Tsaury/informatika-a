const baseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

if (!baseUrl || !key) {
  console.error('Set NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY in environment variables first.');
  process.exit(1);
}

const url = baseUrl.replace(/\/+$/, '') + '/rest/v1';

const headers = {
  'Content-Type': 'application/json',
  apikey: key,
  Authorization: 'Bearer ' + key,
  Prefer: 'resolution=merge-duplicates',
};

const students = [
  { nim: '2510110001', name: 'Sufyan Tsaury', gender: 'L', is_pin_set: true, pin: '123456', status: 'AKTIF' },
  { nim: '2510110002', name: 'Aulia Putri Maharani', gender: 'P', is_pin_set: false, status: 'AKTIF' },
  { nim: '2510110003', name: 'Rizky Pratama Wijaya', gender: 'L', is_pin_set: false, status: 'AKTIF' },
  { nim: '2510110004', name: 'Nabila Azzahra', gender: 'P', is_pin_set: false, status: 'AKTIF' },
  { nim: '2510110005', name: 'Dimas Aditya Saputra', gender: 'L', is_pin_set: false, status: 'AKTIF' },
  { nim: '2510110006', name: 'Fajar Ramadhan', gender: 'L', is_pin_set: false, status: 'AKTIF' },
  { nim: '2510110007', name: 'Siti Nurhaliza', gender: 'P', is_pin_set: false, status: 'AKTIF' },
  { nim: '2510110008', name: 'Bagas Kurniawan', gender: 'L', is_pin_set: false, status: 'AKTIF' },
  { nim: '2510110009', name: 'Intan Permata Sari', gender: 'P', is_pin_set: false, status: 'AKTIF' },
  { nim: '2510110010', name: 'Muhammad Farhan', gender: 'L', is_pin_set: false, status: 'AKTIF' },
  { nim: '2510110011', name: 'Dewi Anggraini', gender: 'P', is_pin_set: false, status: 'AKTIF' },
  { nim: '2510110012', name: 'Ilham Maulana', gender: 'L', is_pin_set: false, status: 'AKTIF' },
  { nim: '2510110013', name: 'Putri Wulandari', gender: 'P', is_pin_set: false, status: 'AKTIF' },
  { nim: '2510110014', name: 'Reza Pahlevi', gender: 'L', is_pin_set: false, status: 'AKTIF' },
  { nim: '2510110015', name: 'Anisa Rahmawati', gender: 'P', is_pin_set: false, status: 'AKTIF' },
  { nim: '2510110016', name: 'Yoga Pratama', gender: 'L', is_pin_set: false, status: 'AKTIF' },
  { nim: '2510110017', name: 'Nadia Kusuma', gender: 'P', is_pin_set: false, status: 'AKTIF' },
  { nim: '2510110018', name: 'Hendra Wijaya', gender: 'L', is_pin_set: false, status: 'AKTIF' },
  { nim: '2510110019', name: 'Zahra Alifia', gender: 'P', is_pin_set: false, status: 'AKTIF' },
  { nim: '2510110020', name: 'Arif Hidayat', gender: 'L', is_pin_set: false, status: 'AKTIF' },
];

const courses = [
  {
    id: 'struktur-data-algoritma',
    code: 'TIF-301',
    name: 'Struktur Data & Algoritma',
    dosen: 'Dr. Hendra Gunawan, S.Kom., M.T.',
    sks: 3,
    semester: 3,
    day: 'Senin',
    time: '07:30 - 10:00 WIB',
    room: 'Lab Komputasi 1',
    pj_nims: ['2510110001', '2510110002'],
    description: 'Analisis kompleksitas algoritma, linked list, stack, queue, tree, graph, serta teknik sorting dan searching.',
  },
  {
    id: 'basis-data',
    code: 'TIF-302',
    name: 'Sistem Basis Data',
    dosen: 'Rina Marlina, S.T., M.Kom.',
    sks: 3,
    semester: 3,
    day: 'Senin',
    time: '10:15 - 12:45 WIB',
    room: 'Lab Basis Data 2',
    pj_nims: ['2510110003', '2510110004'],
    description: 'Perancangan ERD, normalisasi relasional, SQL lanjutan, indexing, transaksi ACID, dan pengantar NoSQL.',
  },
  {
    id: 'pemrograman-web',
    code: 'TIF-303',
    name: 'Pemrograman Web Lanjut',
    dosen: 'Ahmad Fauzi, S.Kom., M.Cs.',
    sks: 3,
    semester: 3,
    day: 'Selasa',
    time: '07:30 - 10:00 WIB',
    room: 'Lab Rekayasa Web',
    pj_nims: ['2510110001', '2510110005'],
    description: 'Arsitektur web modern, React & Next.js, RESTful API, autentikasi berbasis token, dan deployment cloud.',
  },
  {
    id: 'jaringan-komputer',
    code: 'TIF-304',
    name: 'Jaringan Komputer',
    dosen: 'Budi Santoso, S.T., M.Eng.',
    sks: 3,
    semester: 3,
    day: 'Selasa',
    time: '10:30 - 13:00 WIB',
    room: 'Lab Jaringan & Cisco',
    pj_nims: ['2510110006', '2510110007'],
    description: 'Model OSI & TCP/IP, subnetting IPv4/IPv6, routing statis dan dinamis, DNS, HTTP/HTTPS, serta keamanan dasar jaringan.',
  },
  {
    id: 'sistem-operasi',
    code: 'TIF-305',
    name: 'Sistem Operasi',
    dosen: 'Dr. Eko Prasetyo, M.Kom.',
    sks: 3,
    semester: 3,
    day: 'Rabu',
    time: '08:00 - 10:30 WIB',
    room: 'Ruang Teori TI-02',
    pj_nims: ['2510110008', '2510110009'],
    description: 'Manajemen proses dan thread, penjadwalan CPU, sinkronisasi, deadlock, manajemen memori, dan sistem berkas Linux.',
  },
  {
    id: 'rekayasa-perangkat-lunak',
    code: 'TIF-306',
    name: 'Rekayasa Perangkat Lunak',
    dosen: 'Siti Aminah, S.Kom., M.T.',
    sks: 3,
    semester: 3,
    day: 'Rabu',
    time: '13:00 - 15:30 WIB',
    room: 'Ruang Teori TI-04',
    pj_nims: ['2510110010', '2510110011'],
    description: 'Siklus hidup pengembangan perangkat lunak (SDLC), Agile/Scrum, pemodelan UML, pengujian, dan pemeliharaan sistem.',
  },
  {
    id: 'kecerdasan-buatan',
    code: 'TIF-307',
    name: 'Pengantar Kecerdasan Buatan',
    dosen: 'Prof. Dr. Irwan Setiawan, M.Sc.',
    sks: 3,
    semester: 3,
    day: 'Kamis',
    time: '07:30 - 10:00 WIB',
    room: 'Lab AI & Data Science',
    pj_nims: ['2510110012', '2510110013'],
    description: 'Pencarian heuristik, representasi pengetahuan, logika fuzzy, dan dasar-dasar machine learning.',
  },
  {
    id: 'interaksi-manusia-komputer',
    code: 'TIF-308',
    name: 'Interaksi Manusia & Komputer',
    dosen: 'Dian Pertiwi, S.Ds., M.Kom.',
    sks: 2,
    semester: 3,
    day: 'Kamis',
    time: '10:30 - 12:10 WIB',
    room: 'Studio Desain UI/UX',
    pj_nims: ['2510110014', '2510110015'],
    description: 'Prinsip usability, heuristik evaluasi antarmuka, aksesibilitas web, prototyping, dan riset pengalaman pengguna.',
  },
  {
    id: 'keamanan-siber',
    code: 'TIF-309',
    name: 'Dasar Keamanan Siber',
    dosen: 'Teguh Wijaya, S.Kom., M.T.I.',
    sks: 2,
    semester: 3,
    day: 'Jumat',
    time: '08:00 - 09:40 WIB',
    room: 'Lab Keamanan Siber',
    pj_nims: ['2510110016', '2510110017'],
    description: 'Kriptografi dasar, keamanan aplikasi web (OWASP Top 10), manajemen kerentanan, dan etika pengujian penetrasi.',
  },
  {
    id: 'etika-literasi-digital',
    code: 'TIF-310',
    name: 'Etika Profesi & Literasi Digital',
    dosen: 'Drs. Rahmat Hidayat, M.Hum.',
    sks: 2,
    semester: 3,
    day: 'Jumat',
    time: '13:30 - 15:10 WIB',
    room: 'Ruang Seminar TI',
    pj_nims: ['2510110018', '2510110019'],
    description: 'Etika rekayasa teknologi, hak kekayaan intelektual perangkat lunak, privasi data (UU PDP), dan literasi informasi.',
  },
];

const announcements = [
  {
    id: 'ann-1',
    title: 'Jadwal Perkuliahan Semester Ganjil 2026/2027',
    content: 'Seluruh mahasiswa Informatika A dimohon memeriksa jadwal 10 mata kuliah terbaru dan melakukan presensi mandiri di setiap sesi perkuliahan.',
    category: 'PENTING',
    author: 'Admin Informatika A',
    date: '2026-09-01',
    pinned: true,
  },
  {
    id: 'ann-2',
    title: 'Unggah Modul & Laporan Praktikum di E-Library',
    content: 'Mahasiswa dapat mengunggah ringkasan materi, modul praktikum, dan makalah literasi teknologi ke menu E-Library agar bisa dibaca bersama.',
    category: 'TUGAS',
    author: 'PJ Pemrograman Web Lanjut',
    date: '2026-09-03',
    pinned: true,
  },
];

async function seed() {
  const resStudents = await fetch(url + '/students', {
    method: 'POST',
    headers,
    body: JSON.stringify(students),
  });
  console.log('Students status:', resStudents.status);

  const resCourses = await fetch(url + '/courses', {
    method: 'POST',
    headers,
    body: JSON.stringify(courses),
  });
  console.log('Courses status:', resCourses.status);

  const resAnn = await fetch(url + '/announcements', {
    method: 'POST',
    headers,
    body: JSON.stringify(announcements),
  });
  console.log('Announcements status:', resAnn.status);
}

seed().catch(console.error);
