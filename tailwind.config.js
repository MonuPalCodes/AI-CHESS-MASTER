/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        navy: {
          950: '#070B14',
          900: '#0B1120',
          850: '#101829',
          800: '#162033',
          700: '#1F2D47',
          600: '#2B3E5F',
        },
        gold: {
          300: '#FDE68A',
          400: '#F5C451',
          500: '#D4A024',
          600: '#B07D12',
        },
        emerald: {
          400: '#34D399',
          500: '#10B981',
          600: '#059669',
        },
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'Segoe UI', 'Roboto', 'sans-serif'],
        display: ['Plus Jakarta Sans', 'Inter', 'system-ui', 'sans-serif'],
        mono: ['JetBrains Mono', 'ui-monospace', 'SFMono-Regular', 'monospace'],
      },
      boxShadow: {
        premium: '0 10px 30px -10px rgba(0, 0, 0, 0.55)',
        gold: '0 0 24px -4px rgba(212, 160, 36, 0.35)',
        emerald: '0 0 24px -4px rgba(16, 185, 129, 0.3)',
      },
    },
  },
  plugins: [],
};
