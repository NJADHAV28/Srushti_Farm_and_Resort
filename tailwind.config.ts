import type { Config } from 'tailwindcss';

/**
 * Srushti colours — farmhouse brown, cream and gold:
 *   #43250C / #4F2D0E deep brown (top bar, buttons) · #F7ECDE cream (header) · #C9A063 gold (accents)
 *
 * The scale names (wine / coral / blush / peach) are kept from the earlier palette so every component
 * picks up the new colours without changes. forest / gold / cream / charcoal are aliases for the admin console.
 */
const wine = {
  50: '#fbf6ef',
  100: '#f5ead8',
  200: '#ead7bb',
  300: '#d6b48a',
  400: '#a9784a',
  500: '#7a4a22',
  600: '#63391a',
  700: '#4f2d0e',
  800: '#43250c',
  900: '#3a1f0a',
  950: '#261405',
};
const blush = { 100: '#fbf4ea', 200: '#f3e4cc', 300: '#dfc08e', 400: '#c9a063' };
const coral = { 100: '#f5ead8', 200: '#e8cfa6', 300: '#d4a862', 400: '#b8863f', 500: '#4f2d0e', 600: '#43250c', 700: '#3a1f0a' };
const peach = { 200: '#f3e4cc', 300: '#dfc08e', 400: '#c9a063' };

const config: Config = {
  darkMode: ['class', '[data-theme="dark"]'],
  content: ['./app/**/*.{ts,tsx}', './components/**/*.{ts,tsx}', './lib/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        // Semantic tokens backed by CSS variables (see app/globals.css) so light/dark swap cleanly.
        bg: 'rgb(var(--bg) / <alpha-value>)',
        surface: 'rgb(var(--surface) / <alpha-value>)',
        paper: 'rgb(var(--paper) / <alpha-value>)',
        ink: 'rgb(var(--ink) / <alpha-value>)',
        muted: 'rgb(var(--muted) / <alpha-value>)',
        line: 'rgb(var(--line) / <alpha-value>)',
        accent: 'rgb(var(--accent) / <alpha-value>)',
        wine,
        blush,
        coral,
        peach,
        // Aliases used by the admin console
        forest: { 50: wine[50], 100: wine[100], 300: wine[300], 500: wine[500], 700: wine[700], 800: wine[800], 900: wine[900] },
        gold: { 200: coral[200], 300: coral[300], 400: coral[400], 500: coral[500], 600: coral[600] },
        cream: { 50: '#fffaf2', 100: '#f7ecde', 200: '#efe0c8' },
        charcoal: { 700: '#3d2a1a', 800: '#2b1c10', 900: '#1f1308' },
        laterite: '#8a3b2a',
      },
      fontFamily: {
        serif: ['var(--font-display)', 'var(--font-display-mr)', 'Georgia', 'serif'],
        caps: ['var(--font-caps)', 'var(--font-display-mr)', 'Georgia', 'serif'],
        script: ['var(--font-script)', 'var(--font-display-mr)', 'Georgia', 'serif'],
        sans: ['var(--font-body)', 'var(--font-body-mr)', 'system-ui', 'sans-serif'],
      },
      letterSpacing: { widest2: '0.18em' },
      borderRadius: { '4xl': '1rem', '5xl': '1.25rem' },
      boxShadow: {
        glass: '0 4px 18px -6px rgba(58,31,10,0.18)',
        soft: '0 1px 2px rgba(58,31,10,.06), 0 8px 24px -12px rgba(58,31,10,.18)',
        glow: '0 6px 16px -6px rgba(67,37,12,.55)',
      },
      keyframes: {
        'fade-in': { from: { opacity: '0' } },
        'fade-up': { from: { opacity: '0', transform: 'translateY(16px)' } },
        'scroll-dot': {
          '0%': { transform: 'translateY(0)', opacity: '1' },
          '80%': { transform: 'translateY(14px)', opacity: '0' },
          '100%': { transform: 'translateY(0)', opacity: '0' },
        },
      },
      animation: {
        'fade-in': 'fade-in .3s ease-out',
        'fade-up': 'fade-up .35s ease-out',
        'scroll-dot': 'scroll-dot 1.8s ease-in-out infinite',
      },
    },
  },
  plugins: [],
};

export default config;
