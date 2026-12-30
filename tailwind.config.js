/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Inter', 'Noto Sans Devanagari', 'Noto Sans Kannada', 'system-ui', 'sans-serif'],
      },
      colors: {
        civic: {
          indigo: '#1E3A8A',
          'indigo-hover': '#1E40AF',
          'indigo-soft': '#EFF6FF',
          emerald: '#059669',
          'emerald-soft': '#ECFDF5',
          amber: '#B45309',
          'amber-soft': '#FFFBEB',
          'amber-border': '#FDE68A',
          crimson: '#DC2626',
          'crimson-soft': '#FEF2F2',
        },
      },
    },
  },
  plugins: [],
};
