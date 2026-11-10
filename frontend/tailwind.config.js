/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        background: {
          light: '#F4F5F7',
          dark: '#0B0E14',
        },
        surface: {
          light: '#FFFFFF',
          dark: '#131720',
        },
        surfaceSubtle: {
          light: '#F8FAFC',
          dark: '#1A202C',
        },
        border: {
          light: '#E5E7EB',
          dark: '#1F2735',
        },
        primaryText: {
          light: '#0F172A',
          dark: '#F8FAFC',
        },
        secondaryText: {
          light: '#64748B',
          dark: '#94A3B8',
        },
        accent: {
          DEFAULT: '#0F172A',
          hover: '#1E293B',
          dark: '#3B82F6',
          cobalt: '#2563EB',
        },
        positive: '#10B981',
        negative: '#EF4444',
      },
      fontFamily: {
        sans: ['Inter', '-apple-system', 'BlinkMacSystemFont', 'sans-serif'],
        display: ['"Plus Jakarta Sans"', 'Inter', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'monospace'],
      },
      boxShadow: {
        subtle: '0 1px 2px 0 rgba(15, 23, 42, 0.04), 0 4px 12px -2px rgba(15, 23, 42, 0.03)',
        card: '0 2px 6px -1px rgba(15, 23, 42, 0.05), 0 10px 24px -4px rgba(15, 23, 42, 0.04)',
        floating: '0 18px 40px -8px rgba(15, 23, 42, 0.14), 0 4px 12px -2px rgba(15, 23, 42, 0.06)',
      },
    },
  },
  plugins: [],
};
