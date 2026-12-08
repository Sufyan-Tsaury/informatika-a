import type { Config } from "tailwindcss";

const config: Config = {
  darkMode: ["class"],
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        sscasn: {
          primary: "#1D70B8",    // Biru utama tombol & highlight SSCASN
          hover: "#155A96",      // Biru hover tombol
          dark: "#0B3B66",       // Biru tua hero banner & header teks
          navy: "#0F2942",       // Teks judul utama
          soft: "#EBF5FF",       // Latar badge / pill aktif lembut
          border: "#D0E4F7",     // Garis tepi kartu & badge biru muda
          surface: "#F4F7FA",    // Latar belakang halaman abu-abu kebiruan bersih
          card: "#FFFFFF",       // Putih bersih untuk card
          danger: "#E11D48",     // Merah aksen tanggal jadwal & tombol hapus
          dangerSoft: "#FFF1F2", // Latar lembut tombol hapus
        },
        // Alias kompatibilitas agar halaman lama tetap jalan mulus saat transisi
        uin: {
          primary: "#1D70B8",
          50: "#F4F7FA",
          100: "#EBF5FF",
          200: "#D0E4F7",
          300: "#93C5FD",
          400: "#38BDF8",
          500: "#1D70B8",
          600: "#155A96",
          700: "#0F4C81",
          800: "#0B3B66",
          900: "#0F2942",
          950: "#081A2C",
          accent: "#0284C7",
          cream: "#F8FAFC",
          sand: "#F1F5F9",
          card: "#FFFFFF",
        },
      },
      fontFamily: {
        sans: ["var(--font-jakarta)", "Plus Jakarta Sans", "system-ui", "-apple-system", "sans-serif"],
        serif: ["var(--font-serif)", "Georgia", "serif"],
      },
      boxShadow: {
        "sscasn-card": "0 4px 20px -2px rgba(15, 41, 66, 0.05), 0 1px 3px 0 rgba(15, 41, 66, 0.03)",
        "sscasn-pill": "0 2px 10px -1px rgba(29, 112, 184, 0.14)",
      },
      keyframes: {
        "fade-up": {
          "0%": { opacity: "0", transform: "translateY(14px)" },
          "100%": { opacity: "1", transform: "translateY(0)" },
        },
        "fade-in": {
          "0%": { opacity: "0" },
          "100%": { opacity: "1" },
        },
        "scale-up": {
          "0%": { opacity: "0", transform: "scale(0.97)" },
          "100%": { opacity: "1", transform: "scale(1)" },
        },
      },
      animation: {
        "fade-up": "fade-up 0.5s cubic-bezier(0.16, 1, 0.3, 1) forwards",
        "fade-in": "fade-in 0.4s ease-out forwards",
        "scale-up": "scale-up 0.35s cubic-bezier(0.16, 1, 0.3, 1) forwards",
      },
    },
  },
  plugins: [],
};
export default config;
