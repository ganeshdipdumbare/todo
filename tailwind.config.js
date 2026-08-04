/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['./public/**/*.{html,js}'],
  darkMode: 'class',
  theme: {
    extend: {
      fontFamily: {
        sans: ['Inter', 'ui-sans-serif', 'system-ui', 'sans-serif'],
      },
      colors: {
        // Distinct violet-leaning accent instead of generic indigo.
        accent: {
          50: '#f5f3ff',
          100: '#ede9fe',
          200: '#ddd6fe',
          300: '#c4b5fd',
          400: '#a78bfa',
          500: '#8b5cf6',
          600: '#7c3aed',
          700: '#6d28d9',
          800: '#5b21b6',
          900: '#4c1d95',
        },
        success: {
          50: '#ecfdf5',
          100: '#d1fae5',
          500: '#10b981',
          600: '#059669',
        },
        danger: {
          50: '#fef2f2',
          100: '#fee2e2',
          500: '#ef4444',
          600: '#dc2626',
        },
      },
      boxShadow: {
        // Layered, soft depth for the main card.
        card: '0 1px 2px 0 rgb(15 23 42 / 0.04), 0 12px 32px -8px rgb(76 29 149 / 0.18), 0 4px 12px -4px rgb(15 23 42 / 0.08)',
        'card-dark':
          '0 1px 2px 0 rgb(0 0 0 / 0.4), 0 16px 40px -12px rgb(0 0 0 / 0.6)',
        toast: '0 10px 30px -8px rgb(15 23 42 / 0.28)',
      },
      keyframes: {
        'todo-enter': {
          from: { opacity: '0', transform: 'translateY(-4px)' },
          to: { opacity: '1', transform: 'translateY(0)' },
        },
        'todo-leave': {
          from: { opacity: '1', transform: 'translateX(0)' },
          to: { opacity: '0', transform: 'translateX(12px)' },
        },
        'toast-in': {
          from: { opacity: '0', transform: 'translateY(12px) scale(0.98)' },
          to: { opacity: '1', transform: 'translateY(0) scale(1)' },
        },
        'toast-out': {
          from: { opacity: '1', transform: 'translateY(0) scale(1)' },
          to: { opacity: '0', transform: 'translateY(8px) scale(0.98)' },
        },
        'check-pop': {
          '0%': { transform: 'scale(0.6)', opacity: '0' },
          '60%': { transform: 'scale(1.15)', opacity: '1' },
          '100%': { transform: 'scale(1)', opacity: '1' },
        },
      },
      animation: {
        'todo-enter': 'todo-enter 0.2s ease-out',
        'todo-leave': 'todo-leave 0.2s ease-in forwards',
        'toast-in': 'toast-in 0.25s cubic-bezier(0.22, 1, 0.36, 1)',
        'toast-out': 'toast-out 0.2s ease-in forwards',
        'check-pop': 'check-pop 0.25s ease-out',
      },
    },
  },
  plugins: [],
};
