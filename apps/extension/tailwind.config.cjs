/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['./webview/**/*.{ts,tsx,html}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['"Geist"', 'ui-sans-serif', 'system-ui', 'sans-serif'],
        mono: ['"Geist Mono"', 'ui-monospace', 'SFMono-Regular', 'monospace'],
      },
      colors: {
        cf: {
          bg: '#0b0e14',
          surface: '#111620',
          elevated: '#171d2b',
          border: '#232b3d',
          text: '#e6edf3',
          muted: '#8b949e',
          accent: '#38bdf8',
          accentHover: '#0ea5e9',
          success: '#34d399',
          warning: '#fbbf24',
          danger: '#f87171',
        },
      },
    },
  },
  plugins: [],
};
