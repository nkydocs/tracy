/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        serif: ['"Instrument Serif"', 'Georgia', 'serif'],
        sans: ['"Plus Jakarta Sans"', 'system-ui', '-apple-system', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'ui-monospace', 'SFMono-Regular', 'monospace'],
      },
      colors: {
        paper: '#F6F3EC',
        stone: {
          50: '#FAF8F3',
          100: '#EFECE3',
          200: '#E3DEC9',
          300: '#CFC8B4',
        },
        ink: {
          DEFAULT: '#17171A',
          soft: '#4B4A46',
          muted: '#73716B',
        },
        terra: {
          DEFAULT: '#D4573A',
          deep: '#B64228',
          soft: '#FCEBE6',
        },
        pattern: {
          DEFAULT: '#0F766E',
          soft: '#E6F4F2',
        },
        turn: {
          DEFAULT: '#B45309',
          soft: '#FEF3E2',
        },
        blind: {
          DEFAULT: '#BE123C',
          soft: '#FDE8EE',
        },
      },
      boxShadow: {
        card: '0 1px 2px rgba(23,23,26,0.04), 0 8px 24px -12px rgba(23,23,26,0.08)',
        drawer: '0 -12px 48px -8px rgba(23,23,26,0.22), 0 -2px 10px rgba(23,23,26,0.06)',
        dock: '0 12px 40px -10px rgba(23,23,26,0.22), 0 2px 8px rgba(23,23,26,0.06)',
      },
    },
  },
  plugins: [],
};
