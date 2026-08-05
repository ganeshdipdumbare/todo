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
        },
      },
      boxShadow: {
        card: '0 10px 30px -12px rgba(79, 70, 229, 0.25), 0 4px 12px -6px rgba(15, 23, 42, 0.12)',
        'card-dark': '0 20px 45px -18px rgba(0, 0, 0, 0.65), 0 6px 16px -8px rgba(0, 0, 0, 0.5)',
        glow: '0 0 0 1px rgba(99, 102, 241, 0.12), 0 18px 40px -18px rgba(99, 102, 241, 0.35)',
      },
      backgroundImage: {
        mesh:
          'radial-gradient(at 20% 20%, rgba(99, 102, 241, 0.18) 0px, transparent 55%), radial-gradient(at 80% 0%, rgba(168, 85, 247, 0.16) 0px, transparent 50%), radial-gradient(at 90% 90%, rgba(56, 189, 248, 0.16) 0px, transparent 50%)',
        'mesh-dark':
          'radial-gradient(at 20% 20%, rgba(99, 102, 241, 0.28) 0px, transparent 55%), radial-gradient(at 80% 0%, rgba(168, 85, 247, 0.22) 0px, transparent 50%), radial-gradient(at 90% 90%, rgba(56, 189, 248, 0.18) 0px, transparent 50%)',
      },
      keyframes: {
        'fade-in': {
          from: { opacity: '0', transform: 'translateY(6px)' },
          to: { opacity: '1', transform: 'translateY(0)' },
        },
        'toast-in': {
          from: { opacity: '0', transform: 'translateX(24px)' },
          to: { opacity: '1', transform: 'translateX(0)' },
        },
        'toast-out': {
          from: { opacity: '1', transform: 'translateX(0)' },
          to: { opacity: '0', transform: 'translateX(24px)' },
        },
        'check-pop': {
          '0%': { transform: 'scale(0.6)' },
          '60%': { transform: 'scale(1.15)' },
          '100%': { transform: 'scale(1)' },
        },
        float: {
          '0%, 100%': { transform: 'translateY(0)' },
          '50%': { transform: 'translateY(-6px)' },
        },
      },
      animation: {
        'fade-in': 'fade-in 0.4s ease-out both',
        'toast-in': 'toast-in 0.25s ease-out both',
        'toast-out': 'toast-out 0.25s ease-in forwards',
        'check-pop': 'check-pop 0.3s ease-out',
        float: 'float 3.5s ease-in-out infinite',
      },
    },
  },
  plugins: [],
};
