/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,css}'],
  theme: {
    extend: {
      colors: {
        navy: {
          950: '#050C17',
          900: '#0A1628',
          800: '#0E1D33',
          700: '#16283F',
          600: '#243A54',
        },
        gold: {
          DEFAULT: '#C9A227',
          light: '#E3C15A',
          deep: '#8A6A12',
        },
        ivory: {
          DEFAULT: '#F5F5F0',
          dim: '#E9E7DE',
        },
        muted: '#8A8A80',
      },
      fontFamily: {
        display: ['"Playfair Display"', 'Georgia', 'serif'],
        sans: ['Inter', 'system-ui', 'sans-serif'],
      },
      maxWidth: {
        frame: '1560px',
      },
      transitionTimingFunction: {
        silk: 'cubic-bezier(0.16, 1, 0.3, 1)',
      },
      screens: {
        xs: '420px',
      },
    },
  },
  plugins: [],
};
