# Portal Informatika A

Platform Akademik, Literasi Materi Digital, Presensi Pintar, dan Kolaborasi Kelompok Belajar untuk Program Studi Teknik Informatika.

> Dikembangkan untuk **IT Competition 2026 — HIMATIF Politeknik Negeri Indramayu (Polindra)**  
> **Cabang:** Web Development | **Tema:** *Empowering Innovation Through Technology* | **Subtema:** Pendidikan dan Literasi

---

## Latar Belakang & Solusi

Di lingkungan perkuliahan, informasi kelas sering kali terfragmentasi di grup chat sehingga pengumuman dan perubahan jadwal mudah tenggelam, materi perkuliahan menumpuk sebagai file pasif tanpa pemantauan literasi, mahasiswa tidak menyadari batas minimal kehadiran (75%), dan pembagian kelompok tugas sering timpang karena mahasiswa dengan kemampuan yang sama berkumpul di satu kelompok.

**Portal Informatika A** hadir sebagai pusat koordinasi kelas berbasis peran (**Admin, PJ Mata Kuliah, dan Mahasiswa**) yang mengintegrasikan:

1. **Pemberdayaan Peran PJ (Penanggung Jawab) Mata Kuliah:** Sinkronisasi jadwal mingguan, materi kuliah, sesi presensi, dan pengumuman terverifikasi.
2. **Pembagi Kelompok Otomatis (Skill-Balanced Grouping):** Algoritma *Snake Draft* berbasis keahlian utama (`Frontend`, `Backend`, `UI/UX`, `Riset/Penulisan`, `Presentasi`) dan tingkat penguasaan (`Pemula`, `Menengah`, `Mahir`) untuk mencegah penumpukan kemampuan yang sama dalam satu kelompok, lengkap dengan opsi tukar anggota manual sebelum publikasi.
3. **Literasi Materi & Pustaka Kelas:** Pelacakan progres baca materi (*"Tandai Dipelajari"*) per mata kuliah serta repositori pustaka kelas.
4. **Presensi Pintar & Peringatan Batas Kehadiran:** Mendukung kode check-in mandiri, cetak berita acara presensi, ekspor CSV, serta indikator status kehadiran mahasiswa (`Aman UAS >= 80%`, `Waspada 75–79%`, `Kritis < 75%`).
5. **Manajemen Akses & Arsitektur Dual-Mode:** Mendukung sinkronisasi real-time **Supabase** sekaligus fallback otomatis ke `localStorage` sehingga tetap dapat dijalankan secara lokal/demo tanpa konfigurasi tambahan.

---

## Tech Stack

- **Framework:** Next.js 15 (App Router) & React 19
- **Bahasa:** TypeScript 5
- **Styling:** Tailwind CSS 3.4 & Lucide Icons
- **Database & Realtime:** Supabase (`@supabase/supabase-js`) dengan fallback `localStorage`
- **Utilitas Tambahan:** `pdfjs-dist` (impor daftar mahasiswa dari PDF/CSV), `livekit-client` & `livekit-server-sdk` (kuliah daring), `canvas-confetti`

---

## Akun Demo (Untuk Pengujian)

Gunakan kredensial berikut di halaman `/login` (atau klik tombol **Akun Demo Cepat** pada halaman Login):

| Peran | Username / NIM | PIN / Password |
| :--- | :--- | :--- |
| **PJ Matkul** | `2510110001` | `123456` |
| **Mahasiswa** | `2510110002` | `123456` |
| **Administrator** | `admin` | `adminif2026` *(atau klik "Isi default")* |

---

## Petunjuk Instalasi Lokal

### 1. Prasyarat
- Node.js versi **18.18+** atau **20+**
- npm / pnpm / yarn

### 2. Clone & Install Dependencies
```bash
git clone <url-repositori-anda>
cd informatika-a
npm install
```

### 3. Konfigurasi Environment (Opsional)
Salin file `.env.local.example` menjadi `.env.local` jika ingin menghubungkan ke proyek Supabase dan LiveKit Anda sendiri:
```bash
cp .env.local.example .env.local
```
Isi variabel berikut di `.env.local`:
```env
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
```
> **Catatan:** Aplikasi tetap berjalan normal tanpa konfigurasi `.env.local` karena sudah dilengkapi data awal (*seed*) dan penyimpanan lokal (`localStorage`).

### 4. Setup Skema Database Supabase (Jika Menggunakan Supabase Sendiri)
Jalankan seluruh perintah SQL pada file `supabase_schema.sql` melalui **SQL Editor** di dashboard Supabase Anda. Skema sudah mencakup tabel `students`, `courses`, `attendance_sessions`, `attendance_records`, `course_materials`, `announcements`, `library_items`, dan `group_sessions` beserta kebijakan *Row Level Security (RLS)*.

### 5. Jalankan Aplikasi
```bash
# Mode pengembangan
npm run dev

# Build & jalankan mode produksi
npm run build
npm start
```
Buka `http://localhost:3000` di browser Anda.

---

## Struktur Direktori Utama

```text
src/
├── app/
│   ├── admin/             # Dashboard Administrator (Kelola MK, PJ, Whitelist, Kelompok, Backup)
│   ├── pj/                # Dashboard PJ Matkul (Presensi, Arsip, Materi, Pembagi Kelompok)
│   ├── mahasiswa/         # Dashboard Mahasiswa (Presensi, Alert Kehadiran, Kelompok Saya, Profil Skill)
│   ├── mata-kuliah/[id]/  # Detail Mata Kuliah & Progress Literasi Materi
│   ├── login/             # Autentikasi Multi-Role + Akun Demo Cepat
│   └── api/livekit/       # Endpoint token ruang kuliah daring
├── components/
│   ├── attendance/        # Komponen cetak daftar hadir resmi
│   ├── auth/              # Modal pengaturan PIN perdana
│   ├── groups/            # Panel Pembagi Kelompok Otomatis (Skill-Balanced)
│   └── layout/            # Navbar & Footer responsif
└── lib/
    ├── groupingUtils.ts   # Algoritma Snake Draft & evaluasi keseimbangan skill kelompok
    ├── store.ts           # Manajemen state dual-mode (Supabase + localStorage)
    ├── initialData.ts     # Data contoh mahasiswa, matkul, materi, dan sesi kelompok
    └── types.ts           # Definisi tipe TypeScript
```
