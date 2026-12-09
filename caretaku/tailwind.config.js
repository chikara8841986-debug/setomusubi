/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        display: ['"Zen Kaku Gothic New"', '"Noto Sans JP"', 'sans-serif'],
        sans: ['"Noto Sans JP"', 'system-ui', 'sans-serif'],
      },
      colors: {
        // ケアタクの色。せとむすび（青緑）と一目で見分けられるよう、落ち着いた藍色にする
        brand: {
          50: '#eef2fb',
          100: '#dbe3f6',
          200: '#b7c6ec',
          500: '#3f5fb0',
          600: '#2f4c96',
          700: '#253d7a',
          800: '#1d305f',
        },
      },
    },
  },
  plugins: [],
}
