'use client';

import React, { useMemo, useState } from 'react';
import {
  Users,
  Shuffle,
  Sparkles,
  CheckCircle2,
  Trash2,
  Eye,
  EyeOff,
  ArrowRightLeft,
  ShieldCheck,
} from 'lucide-react';
import { appStore } from '@/lib/store';
import { Course, GroupingStrategy, GroupSession, Student, StudyGroup } from '@/lib/types';
import {
  evaluateGroupBalance,
  generateStudyGroups,
  getSkillMeta,
  SKILL_LEVEL_LABELS,
} from '@/lib/groupingUtils';

interface GroupGeneratorPanelProps {
  courses: Course[];
  students: Student[];
  defaultCourseId?: string;
  allowCourseSelect?: boolean;
  createdByNim: string;
  existingSessions: GroupSession[];
  onChanged?: () => void;
}

export default function GroupGeneratorPanel({
  courses,
  students,
  defaultCourseId,
  allowCourseSelect = false,
  createdByNim,
  existingSessions,
  onChanged,
}: GroupGeneratorPanelProps) {
  const [selectedCourseId, setSelectedCourseId] = useState<string>(
    defaultCourseId || courses[0]?.id || ''
  );
  const [title, setTitle] = useState<string>('Tugas Kelompok Kolaboratif');
  const [groupCount, setGroupCount] = useState<number>(4);
  const [strategy, setStrategy] = useState<GroupingStrategy>('BALANCED');
  const [previewGroups, setPreviewGroups] = useState<StudyGroup[] | null>(null);
  const [feedbackMsg, setFeedbackMsg] = useState<string | null>(null);

  const activeCourseId = allowCourseSelect
    ? selectedCourseId || courses[0]?.id || ''
    : defaultCourseId || selectedCourseId;

  const activeCourse = courses.find((c) => c.id === activeCourseId);

  const targetStudents = useMemo(() => {
    const enrolled = activeCourse?.enrolledStudentNims;
    if (enrolled && enrolled.length > 0) {
      const set = new Set(enrolled.map((n) => n.trim()));
      const filtered = students.filter((s) => set.has(s.nim.trim()));
      if (filtered.length > 0) return filtered;
    }
    return students;
  }, [activeCourse, students]);

  const studentsByNim = useMemo(() => {
    const map = new Map<string, Student>();
    students.forEach((s) => map.set(s.nim.trim(), s));
    return map;
  }, [students]);

  const handleGenerate = () => {
    const generated = generateStudyGroups(targetStudents, groupCount, strategy);
    setPreviewGroups(generated);
    setFeedbackMsg(null);
  };

  const handleMoveMember = (fromGroupIdx: number, nim: string, toGroupIdx: number) => {
    if (!previewGroups || fromGroupIdx === toGroupIdx) return;
    const next = previewGroups.map((grp, idx) => {
      if (idx === fromGroupIdx) {
        return { ...grp, memberNims: grp.memberNims.filter((n) => n !== nim) };
      }
      if (idx === toGroupIdx) {
        return { ...grp, memberNims: [...grp.memberNims, nim] };
      }
      return grp;
    });
    setPreviewGroups(next);
  };

  const handleSaveSession = () => {
    if (!previewGroups || previewGroups.length === 0 || !activeCourseId) return;
    appStore.saveGroupSession({
      courseId: activeCourseId,
      title: title.trim() || 'Tugas Kelompok',
      strategy,
      groupCount: previewGroups.length,
      groups: previewGroups,
      createdByNim,
      isPublished: true,
    });
    setPreviewGroups(null);
    setFeedbackMsg('Pembagian kelompok berhasil disimpan dan dipublikasikan ke dashboard mahasiswa.');
    onChanged?.();
  };

  const handleTogglePublish = (session: GroupSession) => {
    appStore.saveGroupSession({
      ...session,
      isPublished: !session.isPublished,
    });
    onChanged?.();
  };

  const handleDeleteSession = (id: string) => {
    appStore.deleteGroupSession(id);
    onChanged?.();
  };

  const filteredSessions = useMemo(() => {
    if (allowCourseSelect) return existingSessions;
    return existingSessions.filter((s) => s.courseId === activeCourseId);
  }, [existingSessions, allowCourseSelect, activeCourseId]);

  return (
    <div className="space-y-4">
      {/* Form Konfigurasi Pembagi Kelompok */}
      <div className="sscasn-card p-4 sm:p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-100 pb-3">
          <div className="flex items-center space-x-2.5">
            <div className="w-9 h-9 rounded-xl bg-[#EBF5FF] text-[#1D70B8] flex items-center justify-center shrink-0">
              <Users className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-sm font-extrabold text-[#0F2942]">
                Pembagi Kelompok Otomatis (Skill-Balanced)
              </h3>
              <p className="text-[11px] text-slate-500">
                Menyebar mahasiswa berdasarkan keahlian utama agar kemampuan yang sama tidak menumpuk di satu kelompok.
              </p>
            </div>
          </div>
          <span className="text-[11px] font-bold px-2.5 py-1 rounded-lg bg-slate-100 text-slate-600 self-start sm:self-auto">
            {targetStudents.length} Mahasiswa Aktif
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
          {allowCourseSelect && (
            <div>
              <label className="block font-bold text-slate-600 mb-1">Mata Kuliah</label>
              <select
                value={activeCourseId}
                onChange={(e) => {
                  setSelectedCourseId(e.target.value);
                  setPreviewGroups(null);
                }}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white text-[#0F2942] font-semibold focus:outline-none focus:ring-2 focus:ring-[#1D70B8]/25"
              >
                {courses.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>
          )}

          <div className={allowCourseSelect ? '' : 'sm:col-span-2'}>
            <label className="block font-bold text-slate-600 mb-1">Judul Tugas / Proyek</label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Misal: Proyek Akhir Pertemuan 7"
              className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white text-[#0F2942] font-semibold focus:outline-none focus:ring-2 focus:ring-[#1D70B8]/25"
            />
          </div>

          <div>
            <label className="block font-bold text-slate-600 mb-1">Jumlah Kelompok</label>
            <input
              type="number"
              min={2}
              max={Math.max(2, targetStudents.length)}
              value={groupCount}
              onChange={(e) => setGroupCount(Math.max(2, Number(e.target.value) || 2))}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white text-[#0F2942] font-semibold focus:outline-none focus:ring-2 focus:ring-[#1D70B8]/25"
            />
          </div>

          <div>
            <label className="block font-bold text-slate-600 mb-1">Mode Filter Kemampuan</label>
            <select
              value={strategy}
              onChange={(e) => setStrategy(e.target.value as GroupingStrategy)}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white text-[#0F2942] font-semibold focus:outline-none focus:ring-2 focus:ring-[#1D70B8]/25"
            >
              <option value="BALANCED">Sebar Kemampuan (Anti-Skill-Sama)</option>
              <option value="RANDOM">Acak Biasa</option>
            </select>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
          <p className="text-[11px] text-slate-500">
            {strategy === 'BALANCED'
              ? 'Algoritma Snake Draft mengelompokkan per keahlian (Frontend, Backend, UI/UX, Riset, Presenter) lalu menyebarnya merata.'
              : 'Seluruh mahasiswa diacak merata tanpa mempertimbangkan keahlian.'}
          </p>
          <button
            type="button"
            onClick={handleGenerate}
            disabled={targetStudents.length === 0}
            className="inline-flex items-center space-x-1.5 px-4 py-2 rounded-xl bg-[#1D70B8] hover:bg-[#155a96] text-white text-xs font-bold transition-colors disabled:opacity-50"
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>{previewGroups ? 'Acak Ulang Preview' : 'Generate Kelompok'}</span>
          </button>
        </div>

        {feedbackMsg && (
          <div className="flex items-center space-x-2 p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs font-semibold">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{feedbackMsg}</span>
          </div>
        )}
      </div>

      {/* Preview Hasil Pembagian Sebelum Disimpan */}
      {previewGroups && (
        <div className="sscasn-card p-4 sm:p-5 space-y-4 border-[#1D70B8]/35 bg-[#F8FAFC]">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h4 className="text-sm font-extrabold text-[#0F2942]">
                Preview Pembagian: {title || 'Tugas Kelompok'}
              </h4>
              <p className="text-[11px] text-slate-500">
                Periksa distribusi keahlian di bawah. Anda masih bisa menukar anggota secara manual sebelum menyimpan.
              </p>
            </div>
            <div className="flex items-center space-x-2">
              <button
                type="button"
                onClick={handleGenerate}
                className="inline-flex items-center space-x-1 px-3 py-1.5 rounded-lg border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 text-xs font-bold"
              >
                <Shuffle className="w-3.5 h-3.5" />
                <span>Acak Ulang</span>
              </button>
              <button
                type="button"
                onClick={handleSaveSession}
                className="inline-flex items-center space-x-1.5 px-3.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold"
              >
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>Simpan & Publikasikan</span>
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {previewGroups.map((group, gIdx) => {
              const stats = evaluateGroupBalance(group, studentsByNim);
              return (
                <div key={group.id} className="bg-white rounded-xl border border-slate-200 p-3.5 space-y-2.5">
                  <div className="flex items-center justify-between border-b border-slate-100 pb-2">
                    <span className="text-xs font-extrabold text-[#0F2942]">
                      {group.name} ({group.memberNims.length} orang)
                    </span>
                    <span
                      className={`inline-flex items-center space-x-1 text-[10px] font-bold px-2 py-0.5 rounded-full border ${
                        stats.isBalanced
                          ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                          : 'bg-amber-50 text-amber-700 border-amber-200'
                      }`}
                    >
                      <ShieldCheck className="w-3 h-3" />
                      <span>
                        {stats.isBalanced ? `${stats.uniqueSkills} Skill Unik` : `${stats.uniqueSkills} Skill • ${stats.duplicateSkillCount} Duplikat`}
                      </span>
                    </span>
                  </div>

                  <div className="space-y-1.5">
                    {group.memberNims.map((nim) => {
                      const stu = studentsByNim.get(nim.trim());
                      const meta = getSkillMeta(stu?.primarySkill);
                      const levelLabel = SKILL_LEVEL_LABELS[stu?.skillLevel || 2];
                      return (
                        <div
                          key={nim}
                          className="flex items-center justify-between gap-2 text-xs py-1 px-2 rounded-lg bg-slate-50 border border-slate-100"
                        >
                          <div className="min-w-0">
                            <p className="font-bold text-[#0F2942] truncate">{stu?.name || nim}</p>
                            <div className="flex items-center space-x-1.5 mt-0.5">
                              <span
                                className={`text-[10px] font-bold px-1.5 py-0.2 rounded border ${meta.badgeClass}`}
                              >
                                {meta.shortLabel}
                              </span>
                              <span className="text-[10px] text-slate-400 font-medium">
                                Lv. {levelLabel}
                              </span>
                            </div>
                          </div>

                          <div className="flex items-center space-x-1 shrink-0">
                            <ArrowRightLeft className="w-3 h-3 text-slate-400" />
                            <select
                              aria-label={`Pindahkan ${stu?.name || nim}`}
                              value={gIdx}
                              onChange={(e) => handleMoveMember(gIdx, nim, Number(e.target.value))}
                              className="text-[11px] font-semibold bg-white border border-slate-200 rounded-md px-1.5 py-1 text-slate-700"
                            >
                              {previewGroups.map((targetGrp, tIdx) => (
                                <option key={targetGrp.id} value={tIdx}>
                                  {targetGrp.name}
                                </option>
                              ))}
                            </select>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Daftar Sesi Kelompok Tersimpan */}
      <div className="sscasn-card p-4 sm:p-5 space-y-3">
        <div className="flex items-center justify-between">
          <h4 className="text-xs font-extrabold uppercase tracking-wider text-slate-500">
            Riwayat Pembagian Kelompok ({filteredSessions.length})
          </h4>
        </div>

        {filteredSessions.length === 0 ? (
          <p className="text-xs text-slate-500 py-4 text-center">
            Belum ada pembagian kelompok tersimpan untuk mata kuliah ini.
          </p>
        ) : (
          <div className="space-y-3">
            {filteredSessions.map((session) => {
              const course = courses.find((c) => c.id === session.courseId);
              return (
                <div
                  key={session.id}
                  className="rounded-xl border border-slate-200 bg-white p-3.5 space-y-3"
                >
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <div>
                      <div className="flex items-center flex-wrap gap-1.5">
                        <span className="text-xs font-extrabold text-[#0F2942]">{session.title}</span>
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-[#EBF5FF] text-[#1D70B8]">
                          {session.strategy === 'BALANCED' ? 'Skill-Balanced' : 'Acak'}
                        </span>
                        <span
                          className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                            session.isPublished
                              ? 'bg-emerald-50 text-emerald-700'
                              : 'bg-slate-100 text-slate-500'
                          }`}
                        >
                          {session.isPublished ? 'Dipublikasikan' : 'Draft'}
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-500 mt-0.5">
                        {course?.name || session.courseId} • {session.groups.length} Kelompok
                      </p>
                    </div>

                    <div className="flex items-center space-x-1.5">
                      <button
                        type="button"
                        onClick={() => handleTogglePublish(session)}
                        className="inline-flex items-center space-x-1 px-2.5 py-1 rounded-lg border border-slate-200 text-[11px] font-bold text-slate-600 hover:bg-slate-50"
                      >
                        {session.isPublished ? (
                          <>
                            <EyeOff className="w-3 h-3" />
                            <span>Sembunyikan</span>
                          </>
                        ) : (
                          <>
                            <Eye className="w-3 h-3" />
                            <span>Publikasikan</span>
                          </>
                        )}
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteSession(session.id)}
                        className="inline-flex items-center space-x-1 px-2.5 py-1 rounded-lg border border-rose-200 text-[11px] font-bold text-rose-600 hover:bg-rose-50"
                      >
                        <Trash2 className="w-3 h-3" />
                        <span>Hapus</span>
                      </button>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2">
                    {session.groups.map((grp) => (
                      <div key={grp.id} className="p-2.5 rounded-lg bg-slate-50 border border-slate-100 text-[11px]">
                        <p className="font-bold text-[#0F2942] mb-1.5">{grp.name}</p>
                        <ul className="space-y-1">
                          {grp.memberNims.map((nim) => {
                            const stu = studentsByNim.get(nim.trim());
                            const meta = getSkillMeta(stu?.primarySkill);
                            return (
                              <li key={nim} className="flex items-center justify-between gap-1">
                                <span className="truncate text-slate-700 font-medium">
                                  {stu?.name || nim}
                                </span>
                                <span className={`text-[9px] font-bold px-1.5 rounded border shrink-0 ${meta.badgeClass}`}>
                                  {meta.shortLabel}
                                </span>
                              </li>
                            );
                          })}
                        </ul>
                      </div>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
