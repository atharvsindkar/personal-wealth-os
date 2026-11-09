/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        background: {
          light: '#F8F9FA',
          dark: '#0B0F17',
        },
        surface: {
          light: '#FFFFFF',
          dark: '#141A23',
        },
        surfaceSubtle: {
          light: '#F1F3F5',
          dark: '#1C2430',
        },
        border: {
          light: '#E5E7EB',
          dark: '#262F3D',
        },
        primaryText: {
          light: '#111827',
          dark: '#F3F4F6',
        },
        secondaryText: {
          light: '#6B7280',
          dark: '#9CA3AF',
        },
        accent: {
          DEFAULT: '#0F172A',
          hover: '#1E293B',
          dark: '#38BDF8',
        },
        positive: '#10B981',
        negative: '#EF4444',
      },
      fontFamily: {
        sans: ['Inter', '-apple-system', 'BlinkMacSystemFont', 'sans-serif'],
      },
      boxShadow: {
        subtle: '0 1px 3px 0 rgba(0, 0, 0, 0.04), 0 1px 2px 0 rgba(0, 0, 0, 0.02)',
        card: '0 4px 6px -1px rgba(0, 0, 0, 0.03), 0 2px 4px -1px rgba(0, 0, 0, 0.02)',
        floating: '0 10px 15px -3px rgba(0, 0, 0, 0.05), 0 4px 6px -2px rgba(0, 0, 0, 0.025)',
      },
    },
  },
  plugins: [],
};
