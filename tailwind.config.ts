import type { Config } from 'tailwindcss';

/**
 * Srushti colours — "Sunset Coral":
 *   #351016 deep wine · #A52E36 wine red · #E25454 coral red · #FF806A coral · #FFB29D peach · #FFE5DE blush
 *
 * Text and buttons use the darker shades (wine-900 text, coral-500 buttons) so everything stays readable;
 * the brighter corals are used for accents and backgrounds only.
 * forest / gold / cream / charcoal are kept as aliases because the admin console uses those names.
 */
const wine = {
  50: '#fff5f2',
  100: '#ffe5de',
  200: '#ffcdbf',
  300: '#e8a39a',
  400: '#c45a5f',
  500: '#a52e36',
  600: '#8a2530',
  700: '#6b1f29',
  800: '#4a1820',
  900: '#351016',
  950: '#24090e',
};
const blush = { 100: '#fff1ec', 200: '#ffe5de', 300: '#ffb29d', 400: '#ff9a84' };
const coral = { 100: '#ffe5de', 200: '#ffb29d', 300: '#ff806a', 400: '#e25454', 500: '#a52e36', 600: '#8a2530', 700: '#6e1d26' };
const peach = { 200: '#ffe5de', 300: '#ffb29d', 400: '#ff806a' };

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
        cream: { 50: '#fffaf8', 100: '#fff4f0', 200: '#ffe5de' },
        charcoal: { 700: '#3a1c21', 800: '#2a1418', 900: '#1d0d10' },
        laterite: '#8a3b2a',
      },
      fontFamily: {
        serif: ['var(--font-display)', 'var(--font-display-mr)', 'Georgia', 'serif'],
        sans: ['var(--font-body)', 'var(--font-body-mr)', 'system-ui', 'sans-serif'],
      },
      letterSpacing: { widest2: '0.18em' },
      borderRadius: { '4xl': '1rem', '5xl': '1.25rem' },
      boxShadow: {
        glass: '0 4px 18px -6px rgba(53,16,22,0.18)',
        soft: '0 1px 2px rgba(53,16,22,.06), 0 8px 24px -12px rgba(53,16,22,.18)',
        glow: '0 4px 14px -4px rgba(165,46,54,.45)',
      },
      keyframes: {
        'scroll-dot': {
          '0%': { transform: 'translateY(0)', opacity: '1' },
          '80%': { transform: 'translateY(14px)', opacity: '0' },
          '100%': { transform: 'translateY(0)', opacity: '0' },
        },
      },
      animation: {
        'scroll-dot': 'scroll-dot 1.8s ease-in-out infinite',
      },
    },
  },
  plugins: [],
};

export default config;
