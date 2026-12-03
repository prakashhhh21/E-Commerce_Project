/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        night: {
          950: '#070B10',
          900: '#0B0F14',
          800: '#121924',
          700: '#1A2432',
          600: '#243146',
          500: '#314259',
        },
        mint: {
          300: '#7CF0CD',
          400: '#4AE3B5',
          500: '#2DD4A7',
          600: '#1FB892',
        },
        ice: {
          300: '#8ED8FA',
          400: '#57C2F5',
          500: '#2BA8E0',
        },
        mist: {
          100: '#EDF3F8',
          200: '#C9D6E3',
          300: '#9FB3C6',
          400: '#788CA1',
          500: '#5B6E82',
        },
      },
      fontFamily: {
        display: ['Sora', 'ui-sans-serif', 'system-ui', 'sans-serif'],
        body: ['Inter', 'ui-sans-serif', 'system-ui', 'sans-serif'],
      },
      keyframes: {
        'fade-in': {
          from: { opacity: '0', transform: 'translateY(8px)' },
          to: { opacity: '1', transform: 'translateY(0)' },
        },
      },
      animation: {
        'fade-in': 'fade-in 0.35s ease-out both',
      },
    },
  },
  plugins: [],
};
