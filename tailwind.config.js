/** @type {import('tailwindcss').Config} */
module.exports = {
  darkMode: 'class',
  content: ['./app/**/*.{js,jsx}', './components/**/*.{js,jsx}', './lib/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        navy: {
          50: '#eef3fa',
          100: '#d6e0f0',
          200: '#adc1e1',
          300: '#7f9dcc',
          400: '#4f74b0',
          500: '#2f5590',
          600: '#1f4173',
          700: '#13315C',
          800: '#0B2545',
          900: '#071a33',
          950: '#040f1f',
        },
        sea: {
          400: '#38c3dc',
          500: '#1ea7c5',
          600: '#1689a3',
        },
      },
      fontFamily: {
        sans: ['Inter', 'ui-sans-serif', 'system-ui', 'sans-serif'],
      },
    },
  },
  plugins: [],
};
