import { GroupingStrategy, SkillLevel, Student, StudentSkill, StudyGroup } from './types';

export const SKILL_OPTIONS: {
  value: StudentSkill;
  label: string;
  shortLabel: string;
  badgeClass: string;
}[] = [
  {
    value: 'FRONTEND',
    label: 'Frontend & Web UI',
    shortLabel: 'Frontend',
    badgeClass: 'bg-sky-50 text-sky-700 border-sky-200',
  },
  {
    value: 'BACKEND',
    label: 'Backend & Database',
    shortLabel: 'Backend',
    badgeClass: 'bg-indigo-50 text-indigo-700 border-indigo-200',
  },
  {
    value: 'UI_UX',
    label: 'UI/UX & Desain',
    shortLabel: 'UI/UX',
    badgeClass: 'bg-purple-50 text-purple-700 border-purple-200',
  },
  {
    value: 'RISET_PENULISAN',
    label: 'Riset & Penulisan',
    shortLabel: 'Riset/Tulis',
    badgeClass: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  },
  {
    value: 'PUBLIC_SPEAKING',
    label: 'Presentasi & Komunikasi',
    shortLabel: 'Presenter',
    badgeClass: 'bg-amber-50 text-amber-700 border-amber-200',
  },
  {
    value: 'UMUM',
    label: 'Umum / Fleksibel',
    shortLabel: 'Umum',
    badgeClass: 'bg-slate-100 text-slate-700 border-slate-200',
  },
];

export const SKILL_LEVEL_LABELS: Record<SkillLevel, string> = {
  1: 'Pemula',
  2: 'Menengah',
  3: 'Mahir',
};

export function getSkillMeta(skill?: StudentSkill) {
  return SKILL_OPTIONS.find((opt) => opt.value === skill) ?? SKILL_OPTIONS[SKILL_OPTIONS.length - 1];
}

function shuffleArray<T>(items: T[]): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

/**
 * Membagi mahasiswa ke dalam `groupCount` kelompok.
 * - `BALANCED`: mengelompokkan mahasiswa per `primarySkill`, mengurutkan dari `skillLevel` tertinggi,
 *   lalu mendistribusikan dengan pola Snake Draft agar kemampuan yang sama tidak menumpuk di satu kelompok.
 * - `RANDOM`: mengacak seluruh mahasiswa secara merata (Fisher-Yates).
 */
export function generateStudyGroups(
  students: Student[],
  requestedGroupCount: number,
  strategy: GroupingStrategy
): StudyGroup[] {
  const activeStudents = students.filter((s) => s.status !== 'NONAKTIF');
  if (activeStudents.length === 0) return [];

  const safeCount = Math.max(1, Math.min(requestedGroupCount, activeStudents.length));
  const buckets: string[][] = Array.from({ length: safeCount }, () => []);

  if (strategy === 'RANDOM') {
    const shuffled = shuffleArray(activeStudents);
    shuffled.forEach((student, idx) => {
      buckets[idx % safeCount].push(student.nim);
    });
  } else {
    const skillMap = new Map<StudentSkill, Student[]>();
    for (const opt of SKILL_OPTIONS) {
      skillMap.set(opt.value, []);
    }

    for (const student of activeStudents) {
      const skill = student.primarySkill || 'UMUM';
      const list = skillMap.get(skill) || [];
      list.push(student);
      skillMap.set(skill, list);
    }

    // Urutkan bucket skill dari yang paling banyak anggotanya agar konflik sebaran diminimalkan
    const orderedBuckets = Array.from(skillMap.entries())
      .filter(([, list]) => list.length > 0)
      .sort((a, b) => b[1].length - a[1].length)
      .map(([, list]) =>
        shuffleArray(list).sort((a, b) => (b.skillLevel || 2) - (a.skillLevel || 2))
      );

    const flattened = orderedBuckets.flat();

    // Snake draft: putaran genap 0..N-1, putaran ganjil N-1..0 agar total level kemampuan seimbang
    flattened.forEach((student, index) => {
      const round = Math.floor(index / safeCount);
      const pos = index % safeCount;
      const targetGroupIdx = round % 2 === 0 ? pos : safeCount - 1 - pos;
      buckets[targetGroupIdx].push(student.nim);
    });
  }

  return buckets.map((memberNims, idx) => ({
    id: `grp-${idx + 1}-${Date.now().toString(36)}`,
    name: `Kelompok ${idx + 1}`,
    memberNims,
  }));
}

export function evaluateGroupBalance(group: StudyGroup, studentsByNim: Map<string, Student>) {
  const skills = new Set<StudentSkill>();
  let duplicateSkillCount = 0;
  const seenCount = new Map<StudentSkill, number>();
  let totalLevel = 0;

  for (const nim of group.memberNims) {
    const student = studentsByNim.get(nim.trim());
    const skill = student?.primarySkill || 'UMUM';
    const level = student?.skillLevel || 2;
    totalLevel += level;
    skills.add(skill);
    const prev = seenCount.get(skill) || 0;
    if (prev >= 1 && skill !== 'UMUM') {
      duplicateSkillCount += 1;
    }
    seenCount.set(skill, prev + 1);
  }

  return {
    uniqueSkills: skills.size,
    duplicateSkillCount,
    avgLevel: group.memberNims.length > 0 ? Number((totalLevel / group.memberNims.length).toFixed(1)) : 0,
    isBalanced: duplicateSkillCount === 0,
  };
}
