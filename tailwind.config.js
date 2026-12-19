/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        editorial: ['"Playfair Display"', 'Georgia', '"Times New Roman"', 'serif'],
        display: ['"Unbounded"', '"Plus Jakarta Sans"', 'system-ui', 'sans-serif'],
        sans: ['"Plus Jakarta Sans"', 'system-ui', '-apple-system', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'ui-monospace', 'SFMono-Regular', 'monospace'],
      },
      colors: {
        /* Collecto Night/Day semantic tokens via CSS variables */
        ink: 'rgb(var(--c-ink) / <alpha-value>)',
        'ink-2': 'rgb(var(--c-ink-2) / <alpha-value>)',
        panel: 'rgb(var(--c-panel) / <alpha-value>)',
        'panel-2': 'rgb(var(--c-panel-2) / <alpha-value>)',
        line: 'rgb(var(--c-line) / <alpha-value>)',
        'line-2': 'rgb(var(--c-line-2) / <alpha-value>)',
        paper: 'rgb(var(--c-ink) / <alpha-value>)',
        foreground: 'rgb(var(--c-text) / <alpha-value>)',
        muted: 'rgb(var(--c-muted) / <alpha-value>)',
        dim: 'rgb(var(--c-dim) / <alpha-value>)',
        gold: 'rgb(var(--c-gold) / <alpha-value>)',
        'gold-2': 'rgb(var(--c-gold-2) / <alpha-value>)',
        plum: '#7A0B4A',
        berry: '#C2185B',
        rose: '#FF3D8B',
        leaf: '#166534',
        good: 'rgb(var(--c-good) / <alpha-value>)',
        bad: 'rgb(var(--c-bad) / <alpha-value>)',
        info: 'rgb(var(--c-info) / <alpha-value>)',
        snow: '#FFFFFF',
      },
      boxShadow: {
        card: '0 2px 6px rgba(0,0,0,0.18), 0 14px 36px -18px rgba(0,0,0,0.45)',
        drawer: '0 -18px 56px -10px rgba(0,0,0,0.55), 0 -2px 12px rgba(255,176,32,0.08)',
        dock: '0 14px 44px -10px rgba(0,0,0,0.58), 0 0 0 1px rgba(255,255,255,0.08)',
      },
    },
  },
  plugins: [],
};
