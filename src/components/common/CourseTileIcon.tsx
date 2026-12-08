'use client';

import React from 'react';
import {
  BookOpen,
  ScrollText,
  Scale,
  Briefcase,
  PieChart,
  Globe,
  HeartHandshake,
  Sparkles,
  Gavel,
  MapPin,
  BookMarked,
} from 'lucide-react';

export function getCourseIcon(courseId: string, courseName: string) {
  const lower = (courseId + ' ' + courseName).toLowerCase();
  if (lower.includes('tafsir')) return BookOpen;
  if (lower.includes('tarikh') || lower.includes('tasyri')) return ScrollText;
  if (lower.includes('qowaid') || lower.includes('fiqhiyah')) return Scale;
  if (lower.includes('bisnis')) return Briefcase;
  if (lower.includes('kewarisan') || lower.includes('waris')) return PieChart;
  if (lower.includes('internasional')) return Globe;
  if (lower.includes('perkawinan')) return HeartHandshake;
  if (lower.includes('ibadah')) return Sparkles;
  if (lower.includes('perdata islam')) return Gavel;
  if (lower.includes('agraria')) return MapPin;
  if (lower.includes('hadits')) return BookMarked;
  return BookOpen;
}

interface CourseTileIconProps {
  courseId: string;
  courseName: string;
  isHighlighted?: boolean;
  badgeCount?: number;
  badgeLabel?: string;
}

export default function CourseTileIcon({
  courseId,
  courseName,
  isHighlighted = false,
  badgeCount = 0,
  badgeLabel,
}: CourseTileIconProps) {
  const Icon = getCourseIcon(courseId, courseName);

  return (
    <div className="relative inline-flex items-center justify-center">
      {/* Clean Soft-Blue Icon Box ala SSCASN */}
      <div
        className={`w-12 h-12 sm:w-14 sm:h-14 rounded-2xl flex items-center justify-center transition-all duration-200 group-hover:scale-105 ${
          isHighlighted
            ? 'bg-[#1D70B8] text-white border border-[#155A96] shadow-[0_6px_14px_-3px_rgba(29,112,184,0.38)]'
            : 'bg-[#EBF5FF] text-[#1D70B8] border border-[#D0E4F7] group-hover:bg-[#1D70B8] group-hover:text-white group-hover:border-[#1D70B8]'
        }`}
      >
        <Icon className="w-6 h-6 sm:w-7 sm:h-7 stroke-[2]" aria-hidden="true" />
      </div>

      {/* Top-right Badge */}
      {badgeCount > 0 ? (
        <span
          className="absolute -top-1.5 -right-2 min-w-[22px] h-[22px] px-1.5 rounded-full bg-[#E11D48] text-white font-extrabold text-[10px] flex items-center justify-center border-2 border-white shadow-xs"
          title={`${badgeCount} berkas tersedia`}
        >
          {badgeCount}
        </span>
      ) : badgeLabel ? (
        <span className="absolute -top-1.5 -right-2.5 px-2 py-0.5 rounded-full bg-emerald-600 text-white font-extrabold text-[9px] tracking-wide border-2 border-white shadow-xs">
          {badgeLabel}
        </span>
      ) : null}
    </div>
  );
}
