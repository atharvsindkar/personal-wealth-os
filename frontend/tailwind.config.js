/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        background: {
          light: '#F3EFE6',
          dark: '#0A0D14',
        },
        surface: {
          light: 'rgba(255, 255, 255, 0.72)',
          dark: 'rgba(20, 25, 38, 0.76)',
        },
        surfaceSubtle: {
          light: 'rgba(255, 255, 255, 0.50)',
          dark: 'rgba(30, 38, 56, 0.60)',
        },
        border: {
          light: '#111827',
          dark: '#334155',
        },
        primaryText: {
          light: '#0F172A',
          dark: '#F8FAFC',
        },
        secondaryText: {
          light: '#475569',
          dark: '#94A3B8',
        },
        accent: {
          DEFAULT: '#111827',
          hover: '#1E293B',
          dark: '#A3E635',
          lime: '#A3E635',
          cobalt: '#3B82F6',
          amber: '#FACC15',
          violet: '#8B5CF6',
        },
        positive: '#10B981',
        negative: '#EF4444',
      },
      fontFamily: {
        sans: ['Inter', '-apple-system', 'BlinkMacSystemFont', 'sans-serif'],
        display: ['"Space Grotesk"', 'Inter', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'monospace'],
      },
      boxShadow: {
        brutal: '4px 4px 0px 0px #111827',
        'brutal-sm': '2px 2px 0px 0px #111827',
        'brutal-lg': '6px 6px 0px 0px #111827',
        'brutal-lime': '4px 4px 0px 0px #A3E635',
        subtle: '4px 4px 0px 0px rgba(17, 24, 39, 0.9)',
        card: '4px 4px 0px 0px #111827',
        floating: '8px 8px 0px 0px #111827',
      },
    },
  },
  plugins: [],
};
