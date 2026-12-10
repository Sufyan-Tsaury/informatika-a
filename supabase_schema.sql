-- ==========================================================
-- SKEMA BASIS DATA SUPABASE UNTUK PORTAL INFORMATIKA A
-- IT Competition 2026 — HIMATIF Politeknik Negeri Indramayu
-- ==========================================================

-- 1. Tabel Mahasiswa (Whitelist, Auth PIN, & Profil Kemampuan)
CREATE TABLE IF NOT EXISTS students (
  nim VARCHAR(20) PRIMARY KEY,
  name VARCHAR(150) NOT NULL,
  gender VARCHAR(2) DEFAULT 'L',
  pin VARCHAR(10),
  is_pin_set BOOLEAN DEFAULT FALSE,
  phone VARCHAR(25),
  status VARCHAR(20) DEFAULT 'AKTIF',
  primary_skill VARCHAR(30) DEFAULT 'UMUM',
  skill_level INT DEFAULT 2,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE students ADD COLUMN IF NOT EXISTS primary_skill VARCHAR(30) DEFAULT 'UMUM';
ALTER TABLE students ADD COLUMN IF NOT EXISTS skill_level INT DEFAULT 2;

-- 2. Tabel 11 Mata Kuliah
CREATE TABLE IF NOT EXISTS courses (
  id VARCHAR(50) PRIMARY KEY,
  code VARCHAR(20) NOT NULL,
  name VARCHAR(150) NOT NULL,
  dosen VARCHAR(150) NOT NULL,
  sks INT NOT NULL,
  semester INT DEFAULT 3,
  day VARCHAR(20) NOT NULL,
  time VARCHAR(50) NOT NULL,
  room VARCHAR(100) NOT NULL,
  pj_nims TEXT[] DEFAULT '{}',
  description TEXT,
  drive_link TEXT,
  rps_link TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 3. Tabel Sesi Pertemuan Presensi
CREATE TABLE IF NOT EXISTS attendance_sessions (
  id VARCHAR(60) PRIMARY KEY,
  course_id VARCHAR(50) REFERENCES courses(id) ON DELETE CASCADE,
  meeting_number INT NOT NULL,
  date DATE NOT NULL,
  start_time VARCHAR(10) NOT NULL,
  end_time VARCHAR(10) NOT NULL,
  topic TEXT NOT NULL,
  dosen_present BOOLEAN DEFAULT TRUE,
  is_open_for_self_checkin BOOLEAN DEFAULT FALSE,
  checkin_code VARCHAR(10),
  created_by_nim VARCHAR(20),
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 4. Tabel Rekam Kehadiran Mahasiswa
CREATE TABLE IF NOT EXISTS attendance_records (
  id VARCHAR(60) PRIMARY KEY,
  session_id VARCHAR(60) REFERENCES attendance_sessions(id) ON DELETE CASCADE,
  course_id VARCHAR(50) REFERENCES courses(id) ON DELETE CASCADE,
  student_nim VARCHAR(20) REFERENCES students(nim) ON DELETE CASCADE,
  status VARCHAR(15) NOT NULL CHECK (status IN ('HADIR', 'IZIN', 'SAKIT', 'ALPA', 'DISPENSASI')),
  notes TEXT,
  verified_by VARCHAR(30) DEFAULT 'PJ',
  timestamp TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(session_id, student_nim)
);

-- 5. Tabel Repositori Berkas & Materi Kuliah
CREATE TABLE IF NOT EXISTS course_materials (
  id VARCHAR(60) PRIMARY KEY,
  course_id VARCHAR(50) REFERENCES courses(id) ON DELETE CASCADE,
  title VARCHAR(200) NOT NULL,
  type VARCHAR(20) NOT NULL CHECK (type IN ('RPS', 'MODUL', 'MAKALAH', 'PPT', 'TUGAS', 'LINK')),
  url TEXT NOT NULL,
  description TEXT,
  uploaded_by VARCHAR(100),
  uploaded_at DATE DEFAULT CURRENT_DATE
);

-- 6. Tabel Papan Pengumuman Kelas
CREATE TABLE IF NOT EXISTS announcements (
  id VARCHAR(60) PRIMARY KEY,
  title VARCHAR(200) NOT NULL,
  content TEXT NOT NULL,
  category VARCHAR(20) NOT NULL,
  author VARCHAR(100) NOT NULL,
  date DATE DEFAULT CURRENT_DATE,
  pinned BOOLEAN DEFAULT FALSE
);

-- 7. Tabel Pustaka Kelas (Library Items)
CREATE TABLE IF NOT EXISTS library_items (
  id VARCHAR(60) PRIMARY KEY,
  course_id VARCHAR(50),
  course_name VARCHAR(150),
  semester INT DEFAULT 3,
  title VARCHAR(200) NOT NULL,
  category VARCHAR(30) DEFAULT 'MAKALAH',
  authors VARCHAR(200),
  file_url TEXT NOT NULL,
  file_type VARCHAR(20) DEFAULT 'LINK',
  file_size VARCHAR(30),
  description TEXT,
  uploaded_by_nim VARCHAR(20),
  uploaded_by_name VARCHAR(100),
  uploaded_at DATE DEFAULT CURRENT_DATE
);

-- 8. Tabel Sesi Pembagian Kelompok Belajar Otomatis
CREATE TABLE IF NOT EXISTS group_sessions (
  id VARCHAR(60) PRIMARY KEY,
  course_id VARCHAR(50) REFERENCES courses(id) ON DELETE CASCADE,
  title VARCHAR(200) NOT NULL,
  strategy VARCHAR(20) NOT NULL DEFAULT 'BALANCED',
  group_count INT NOT NULL DEFAULT 4,
  groups JSONB NOT NULL DEFAULT '[]'::jsonb,
  created_by_nim VARCHAR(20),
  is_published BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Aktifkan Row Level Security (RLS)
ALTER TABLE students ENABLE ROW LEVEL SECURITY;
ALTER TABLE courses ENABLE ROW LEVEL SECURITY;
ALTER TABLE attendance_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE attendance_records ENABLE ROW LEVEL SECURITY;
ALTER TABLE course_materials ENABLE ROW LEVEL SECURITY;
ALTER TABLE announcements ENABLE ROW LEVEL SECURITY;
ALTER TABLE library_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE group_sessions ENABLE ROW LEVEL SECURITY;

-- Izin PostgreSQL untuk role anon & authenticated (WAJIB agar REST API tidak 401 / 42501)
GRANT USAGE ON SCHEMA public TO anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO anon, authenticated;
GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO anon, authenticated;
ALTER DEFAULT PRIVILEGES IN SCHEMA public
  GRANT SELECT, INSERT, UPDATE, DELETE ON TABLES TO anon, authenticated;

-- Kebijakan Akses Publik (Read & Insert/Update untuk Portal Informatika A)
DROP POLICY IF EXISTS "Public read all students" ON students;
DROP POLICY IF EXISTS "Public update students" ON students;
DROP POLICY IF EXISTS "Public access students" ON students;
CREATE POLICY "Public access students" ON students FOR ALL USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "Public read all courses" ON courses;
DROP POLICY IF EXISTS "Public update courses" ON courses;
DROP POLICY IF EXISTS "Public access courses" ON courses;
CREATE POLICY "Public access courses" ON courses FOR ALL USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "Public read all sessions" ON attendance_sessions;
DROP POLICY IF EXISTS "Public access sessions" ON attendance_sessions;
CREATE POLICY "Public access sessions" ON attendance_sessions FOR ALL USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "Public read all records" ON attendance_records;
DROP POLICY IF EXISTS "Public access records" ON attendance_records;
CREATE POLICY "Public access records" ON attendance_records FOR ALL USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "Public read all materials" ON course_materials;
DROP POLICY IF EXISTS "Public access materials" ON course_materials;
CREATE POLICY "Public access materials" ON course_materials FOR ALL USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "Public read all announcements" ON announcements;
DROP POLICY IF EXISTS "Public access announcements" ON announcements;
CREATE POLICY "Public access announcements" ON announcements FOR ALL USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "Public access library_items" ON library_items;
CREATE POLICY "Public access library_items" ON library_items FOR ALL USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "Public access group_sessions" ON group_sessions;
CREATE POLICY "Public access group_sessions" ON group_sessions FOR ALL USING (true) WITH CHECK (true);
