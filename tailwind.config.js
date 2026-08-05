/** @type {import('tailwindcss').Config} */
module.exports = {
  darkMode: 'class',
  content: ['./public/**/*.{html,js}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Inter', 'ui-sans-serif', 'system-ui', 'sans-serif'],
      },
      colors: {
        accent: {
          50: '#eef2ff',
          100: '#e0e7ff',
          200: '#c7d2fe',
          300: '#a5b4fc',
          400: '#818cf8',
          500: '#6366f1',
          600: '#4f46e5',
          700: '#4338ca',
          800: '#3730a3',
          900: '#312e81',
          950: '#1e1b4b',
        },
      },
      boxShadow: {
        card: '0 1px 2px rgba(15, 23, 42, 0.04), 0 12px 32px -12px rgba(79, 70, 229, 0.25), 0 24px 48px -24px rgba(15, 23, 42, 0.25)',
        glow: '0 0 0 1px rgba(99, 102, 241, 0.12), 0 20px 60px -20px rgba(99, 102, 241, 0.35)',
      },
      keyframes: {
        'check-pop': {
          '0%': { transform: 'scale(0.6)', opacity: '0' },
          '60%': { transform: 'scale(1.15)', opacity: '1' },
          '100%': { transform: 'scale(1)', opacity: '1' },
        },
        'toast-in': {
          from: { opacity: '0', transform: 'translateY(12px) scale(0.98)' },
          to: { opacity: '1', transform: 'translateY(0) scale(1)' },
        },
        'toast-out': {
          from: { opacity: '1', transform: 'translateY(0) scale(1)' },
          to: { opacity: '0', transform: 'translateY(8px) scale(0.98)' },
        },
        'bg-drift': {
          '0%, 100%': { transform: 'translate3d(0, 0, 0) scale(1)' },
          '50%': { transform: 'translate3d(0, -3%, 0) scale(1.08)' },
        },
      },
      animation: {
        'check-pop': 'check-pop 0.28s ease-out',
        'toast-in': 'toast-in 0.25s ease-out',
        'toast-out': 'toast-out 0.2s ease-in forwards',
        'bg-drift': 'bg-drift 18s ease-in-out infinite',
      },
    },
  },
  safelist: [
    // Filter pill active/inactive states toggled from app.js
    'bg-white',
    'shadow-sm',
    'text-accent-600',
    'text-slate-500',
    'dark:bg-slate-700',
    'dark:text-accent-300',
    'dark:text-slate-400',
    // Toast type variants built in app.js
    'border-emerald-200',
    'border-red-200',
    'text-emerald-600',
    'text-red-600',
    'dark:border-emerald-900',
    'dark:border-red-900',
    'dark:text-emerald-400',
    'dark:text-red-400',
  ],
  plugins: [],
};
