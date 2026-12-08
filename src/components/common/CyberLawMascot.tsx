'use client';

import React, { useEffect, useRef } from 'react';

export type MascotMood = 'idle' | 'covering' | 'peeking' | 'error' | 'success';

interface CyberLawMascotProps {
  /** Apakah pengguna sedang fokus / mengetik di kolom PIN atau Sandi */
  isCoveringEyes?: boolean;
  /** Apakah tombol tampilkan sandi (mata) sedang aktif */
  isPeeking?: boolean;
  /** Status ekspresi tambahan */
  mood?: MascotMood;
  /** Ukuran lebar komponen dalam pixel (default 210) */
  size?: number;
  className?: string;
}

export default function CyberLawMascot({
  isCoveringEyes = false,
  isPeeking = false,
  mood = 'idle',
  size = 210,
  className = '',
}: CyberLawMascotProps) {
  const svgRef = useRef<SVGSVGElement | null>(null);
  const eyesGroupRef = useRef<SVGGElement | null>(null);
  const faceGroupRef = useRef<SVGGElement | null>(null);

  const effectiveMood: MascotMood = isCoveringEyes
    ? isPeeking
      ? 'peeking'
      : 'covering'
    : mood;

  // Pelacakan kursor (desktop) & sentuhan/klik (mobile) berbasis rAF tanpa re-render React
  useEffect(() => {
    let rafId: number | null = null;
    let targetX = 0;
    let targetY = 0;
    let currentX = 0;
    let currentY = 0;

    const updateEyePosition = (clientX: number, clientY: number) => {
      if (!svgRef.current) return;
      const rect = svgRef.current.getBoundingClientRect();
      const centerX = rect.left + rect.width / 2;
      const centerY = rect.top + rect.height / 2;

      const deltaX = clientX - centerX;
      const deltaY = clientY - centerY;
      const distance = Math.hypot(deltaX, deltaY);

      // Batasi jarak gerak pupil maksimal 7.5px di dalam layar wajah
      const maxOffset = 7.5;
      const clampedDist = Math.min(distance / 28, maxOffset);
      const angle = Math.atan2(deltaY, deltaX);

      targetX = Math.cos(angle) * clampedDist;
      targetY = Math.sin(angle) * clampedDist;
    };

    const onPointerMove = (e: PointerEvent) => {
      updateEyePosition(e.clientX, e.clientY);
    };

    const onPointerDown = (e: PointerEvent) => {
      updateEyePosition(e.clientX, e.clientY);
    };

    const animate = () => {
      // Interpolasi lembut (lerp) agar gerakan mata terasa organik
      currentX += (targetX - currentX) * 0.18;
      currentY += (targetY - currentY) * 0.18;

      if (eyesGroupRef.current) {
        eyesGroupRef.current.setAttribute(
          'transform',
          `translate(${currentX.toFixed(2)}, ${currentY.toFixed(2)})`
        );
      }

      if (faceGroupRef.current) {
        faceGroupRef.current.setAttribute(
          'transform',
          `translate(${(currentX * 0.35).toFixed(2)}, ${(currentY * 0.35).toFixed(2)})`
        );
      }

      rafId = requestAnimationFrame(animate);
    };

    window.addEventListener('pointermove', onPointerMove, { passive: true });
    window.addEventListener('pointerdown', onPointerDown, { passive: true });
    rafId = requestAnimationFrame(animate);

    return () => {
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerdown', onPointerDown);
      if (rafId !== null) cancelAnimationFrame(rafId);
    };
  }, []);

  const isCovered = effectiveMood === 'covering';
  const isPeek = effectiveMood === 'peeking';
  const isError = effectiveMood === 'error';
  const isSuccess = effectiveMood === 'success';

  return (
    <div
      className={`relative inline-flex items-center justify-center select-none ${className}`}
      style={{ width: size, height: size }}
      aria-hidden="true"
    >
      <style>{`
        @keyframes mascotFloat {
          0%, 100% { transform: translateY(0px); }
          50% { transform: translateY(-6px); }
        }
        @keyframes mascotShadow {
          0%, 100% { transform: scale(1); opacity: 0.22; }
          50% { transform: scale(0.9); opacity: 0.14; }
        }
        @keyframes mascotBlink {
          0%, 94%, 100% { transform: scaleY(1); }
          97% { transform: scaleY(0.1); }
        }
        .mascot-float-body {
          animation: mascotFloat 3.6s ease-in-out infinite;
        }
        .mascot-floor-shadow {
          transform-origin: 120px 218px;
          animation: mascotShadow 3.6s ease-in-out infinite;
        }
        .mascot-eye-blink {
          transform-origin: center;
          transform-box: fill-box;
          animation: mascotBlink 4.8s infinite;
        }
      `}</style>

      <svg
        ref={svgRef}
        viewBox="0 0 240 240"
        className="w-full h-full overflow-visible"
        role="img"
        aria-label="Maskot Robot Siber Informatika A"
      >
        <defs>
          {/* Gradasi Tubuh Putih-Biru Halus */}
          <linearGradient id="hkaBodyGrad" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#FFFFFF" />
            <stop offset="70%" stopColor="#F1F6FC" />
            <stop offset="100%" stopColor="#DCE8F8" />
          </linearGradient>

          {/* Gradasi Bingkai Biru Royal */}
          <linearGradient id="hkaRoyalGrad" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#2B7CE9" />
            <stop offset="100%" stopColor="#0B3B66" />
          </linearGradient>

          {/* Gradasi Layar Wajah Navy Gelap */}
          <linearGradient id="hkaScreenGrad" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#071E36" />
            <stop offset="100%" stopColor="#0F2942" />
          </linearGradient>

          {/* Efek Cahaya Mata Siber */}
          <filter id="cyberGlow" x="-30%" y="-30%" width="160%" height="160%">
            <feGaussianBlur stdDeviation="2.8" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>

        {/* Bayangan Lantai */}
        <ellipse
          cx="120"
          cy="218"
          rx="48"
          ry="8"
          fill="#0F2942"
          className="mascot-floor-shadow"
        />

        {/* Grup Tubuh Utama Melayang */}
        <g className="mascot-float-body">
          {/* Topi Toga Akademik Mini + Antena Siber di Atas Kepala */}
          <g transform="translate(120, 44)">
            {/* Tiang Antena */}
            <line
              x1="0"
              y1="0"
              x2="14"
              y2="-18"
              stroke="#1D70B8"
              strokeWidth="3.5"
              strokeLinecap="round"
            />
            {/* Bola Cahaya Antena */}
            <circle
              cx="16"
              cy="-20"
              r="5.5"
              fill="#38BDF8"
              filter="url(#cyberGlow)"
            />
            <circle cx="14.5" cy="-21.5" r="1.8" fill="#FFFFFF" />

            {/* Papan Toga Mini */}
            <polygon
              points="-24,4 0,-4 24,4 0,12"
              fill="#0F2942"
              stroke="#1D70B8"
              strokeWidth="1.5"
            />
            <path
              d="M-13,7 L-13,14 C-13,17 13,17 13,14 L13,7"
              fill="#0B3B66"
            />
            {/* Rumbai Emas Toga */}
            <path
              d="M0,4 L18,10 L18,18"
              fill="none"
              stroke="#FBBF24"
              strokeWidth="1.8"
              strokeLinecap="round"
            />
            <circle cx="18" cy="19" r="2" fill="#FBBF24" />
          </g>

          {/* Aksen Sayap Siber Kiri */}
          <g transform="translate(46, 128)">
            <path
              d="M0,0 C-16,-8 -26,-2 -24,8 C-22,16 -10,16 0,10 Z"
              fill="url(#hkaRoyalGrad)"
            />
            <path
              d="M-4,12 C-16,12 -22,20 -16,26 C-11,30 -3,24 0,18 Z"
              fill="#38BDF8"
              opacity="0.85"
            />
          </g>

          {/* Aksen Sayap Siber Kanan */}
          <g transform="translate(194, 128)">
            <path
              d="M0,0 C16,-8 26,-2 24,8 C22,16 10,16 0,10 Z"
              fill="url(#hkaRoyalGrad)"
            />
            <path
              d="M4,12 C16,12 22,20 16,26 C11,30 3,24 0,18 Z"
              fill="#38BDF8"
              opacity="0.85"
            />
          </g>

          {/* Kaki Melayang Kiri & Kanan */}
          <g>
            {/* Kaki Kiri */}
            <line
              x1="92"
              y1="176"
              x2="86"
              y2="192"
              stroke="#94A3B8"
              strokeWidth="4"
              strokeLinecap="round"
            />
            <ellipse
              cx="84"
              cy="195"
              rx="12"
              ry="7"
              fill="url(#hkaRoyalGrad)"
              stroke="#E2E8F0"
              strokeWidth="2"
            />

            {/* Kaki Kanan */}
            <line
              x1="148"
              y1="176"
              x2="154"
              y2="192"
              stroke="#94A3B8"
              strokeWidth="4"
              strokeLinecap="round"
            />
            <ellipse
              cx="156"
              cy="195"
              rx="12"
              ry="7"
              fill="url(#hkaRoyalGrad)"
              stroke="#E2E8F0"
              strokeWidth="2"
            />
          </g>

          {/* Badan Kapsul Utama */}
          <circle
            cx="120"
            cy="122"
            r="64"
            fill="url(#hkaBodyGrad)"
            stroke="#CBD5E1"
            strokeWidth="2.5"
          />

          {/* Ring Aksen Biru di Sekeliling Helm */}
          <path
            d="M66,94 A60,60 0 0,1 174,94"
            fill="none"
            stroke="#1D70B8"
            strokeWidth="4"
            strokeLinecap="round"
          />

          {/* Bingkai Visor / Layar Wajah */}
          <rect
            x="72"
            y="88"
            width="96"
            height="66"
            rx="33"
            fill="url(#hkaScreenGrad)"
            stroke="#1D70B8"
            strokeWidth="3.5"
          />

          {/* Kilau Kaca Layar Wajah */}
          <path
            d="M88,96 Q120,91 152,96"
            fill="none"
            stroke="#38BDF8"
            strokeWidth="2"
            strokeLinecap="round"
            opacity="0.35"
          />

          {/* Lencana Timbangan Keadilan Mini di Sisi Kanan Helm */}
          <g transform="translate(178, 122)">
            <circle
              cx="0"
              cy="0"
              r="11"
              fill="#FFFFFF"
              stroke="#1D70B8"
              strokeWidth="2.5"
            />
            {/* Ikon Neraca Minimalis */}
            <line x1="0" y1="-5" x2="0" y2="5" stroke="#0F2942" strokeWidth="1.6" strokeLinecap="round" />
            <line x1="-5" y1="-3" x2="5" y2="-3" stroke="#1D70B8" strokeWidth="1.6" strokeLinecap="round" />
            <circle cx="-5" cy="1" r="1.8" fill="#38BDF8" />
            <circle cx="5" cy="1" r="1.8" fill="#38BDF8" />
          </g>

          {/* GRUP WAJAH (MATA & MULUT) */}
          <g ref={faceGroupRef}>
            {/* GRUP MATA YANG MENGIKUTI KURSOR */}
            <g ref={eyesGroupRef}>
              {isSuccess ? (
                /* Mata Tersenyum Bahagia (^ ^) */
                <g
                  fill="none"
                  stroke="#38BDF8"
                  strokeWidth="3.5"
                  strokeLinecap="round"
                  filter="url(#cyberGlow)"
                >
                  <path d="M93,118 Q100,109 107,118" />
                  <path d="M133,118 Q140,109 147,118" />
                </g>
              ) : isError ? (
                /* Mata Terkejut / Salah PIN (> <) */
                <g
                  fill="none"
                  stroke="#FB7185"
                  strokeWidth="3.2"
                  strokeLinecap="round"
                  filter="url(#cyberGlow)"
                >
                  <path d="M94,111 L104,116 L94,121" />
                  <path d="M146,111 L136,116 L146,121" />
                </g>
              ) : (
                /* Mata Normal Berkilau Mengikuti Kursor */
                <g className="mascot-eye-blink">
                  {/* Mata Kiri */}
                  <circle
                    cx="100"
                    cy="116"
                    r="8.5"
                    fill="#38BDF8"
                    filter="url(#cyberGlow)"
                  />
                  <circle cx="97.5" cy="113.5" r="2.8" fill="#FFFFFF" />

                  {/* Mata Kanan */}
                  <circle
                    cx="140"
                    cy="116"
                    r="8.5"
                    fill="#38BDF8"
                    filter="url(#cyberGlow)"
                  />
                  <circle cx="137.5" cy="113.5" r="2.8" fill="#FFFFFF" />
                </g>
              )}
            </g>

            {/* Mulut Robot */}
            {isError ? (
              <path
                d="M113,136 Q120,131 127,136"
                fill="none"
                stroke="#FB7185"
                strokeWidth="2.6"
                strokeLinecap="round"
              />
            ) : (
              <path
                d="M112,133 Q120,140 128,133"
                fill="none"
                stroke="#38BDF8"
                strokeWidth="2.8"
                strokeLinecap="round"
                filter="url(#cyberGlow)"
              />
            )}
          </g>

          {/* KEDUA TANGAN INTERAKTIF (NAIK MENUTUP MATA SAAT MENGETIK PIN/SANDI) */}
          {/* Tangan Kiri */}
          <g
            style={{
              transform: isCovered || isPeek
                ? 'translate(22px, -34px) rotate(-14deg)'
                : 'translate(0px, 0px) rotate(0deg)',
              transformOrigin: '76px 148px',
              transition: 'transform 0.34s cubic-bezier(0.22, 1, 0.36, 1)',
            }}
          >
            <rect
              x="64"
              y="136"
              width="24"
              height="28"
              rx="12"
              fill="#FFFFFF"
              stroke="#1D70B8"
              strokeWidth="2.5"
            />
            <line
              x1="71"
              y1="145"
              x2="81"
              y2="145"
              stroke="#93C5FD"
              strokeWidth="2"
              strokeLinecap="round"
            />
          </g>

          {/* Tangan Kanan (Turun sedikit saat mode 'peeking' / mengintip) */}
          <g
            style={{
              transform: isCovered
                ? 'translate(-22px, -34px) rotate(14deg)'
                : isPeek
                ? 'translate(-12px, -16px) rotate(8deg)'
                : 'translate(0px, 0px) rotate(0deg)',
              transformOrigin: '164px 148px',
              transition: 'transform 0.34s cubic-bezier(0.22, 1, 0.36, 1)',
            }}
          >
            <rect
              x="152"
              y="136"
              width="24"
              height="28"
              rx="12"
              fill="#FFFFFF"
              stroke="#1D70B8"
              strokeWidth="2.5"
            />
            <line
              x1="159"
              y1="145"
              x2="169"
              y2="145"
              stroke="#93C5FD"
              strokeWidth="2"
              strokeLinecap="round"
            />
          </g>
        </g>
      </svg>
    </div>
  );
}
