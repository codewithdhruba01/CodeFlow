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
          bg: '#090b10',
          surface: '#0f131a',
          elevated: '#161c26',
          border: '#1e2633',
          text: '#f0f6fc',
          muted: '#7d8590',
          accent: '#38bdf8',
          accentHover: '#7dd3fc',
          success: '#34d399',
          warning: '#fbbf24',
          danger: '#f87171',
        },
      },
    },
  },
  plugins: [],
};
