/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{vue,js,ts,jsx,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['"Inter"', 'ui-sans-serif', 'system-ui', '-apple-system', 'BlinkMacSystemFont', '"Segoe UI"', 'sans-serif'],
        serif: ['"Inter"', 'ui-sans-serif', 'system-ui', '-apple-system', 'BlinkMacSystemFont', '"Segoe UI"', 'sans-serif'],
      },
      colors: {
        // Keep Tailwind's opacity modifiers and the original public-page palette.
        indigo: {
          50: 'rgb(var(--accent-50, 238 242 255) / <alpha-value>)',
          100: 'rgb(var(--accent-100, 224 231 255) / <alpha-value>)',
          200: 'rgb(var(--accent-200, 199 210 254) / <alpha-value>)',
          300: 'rgb(var(--accent-300, 165 180 252) / <alpha-value>)',
          400: 'rgb(var(--accent-400, 129 140 248) / <alpha-value>)',
          500: 'rgb(var(--accent-500, 99 102 241) / <alpha-value>)',
          600: 'rgb(var(--accent-600, 79 70 229) / <alpha-value>)',
          700: 'rgb(var(--accent-700, 67 56 202) / <alpha-value>)',
          800: 'rgb(var(--accent-800, 55 48 163) / <alpha-value>)',
          900: 'rgb(var(--accent-900, 49 46 129) / <alpha-value>)',
        },
        brand: {
          50:'#eef2ff',100:'#e0e7ff',200:'#c7d2fe',300:'#a5b4fc',
          400:'#818cf8',500:'#6366f1',600:'#4f46e5',700:'#4338ca',
          800:'#3730a3',900:'#312e81',
        },
      },
      boxShadow: {
        card:'0 1px 4px rgba(0,0,0,0.06)',
        'card-hover':'0 6px 24px rgba(0,0,0,0.10)',
        btn:'0 2px 8px rgb(var(--accent-600, 79 70 229) / 0.18)',
      },
    },
  },
  plugins: [],
}
