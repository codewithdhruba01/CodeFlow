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
          bg: '#191A1B',
          surface: '#202224',
          elevated: '#282A2D',
          border: '#2F3236',
          text: '#FFFFFF',
          muted: '#9A9DA2',
          accent: '#FFFFFF',
          accentHover: '#E4E4E7',
          success: '#34D399',
          warning: '#FBBF24',
          danger: '#F87171',
        },
      },
    },
  },
  plugins: [],
};
