/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        cat: {
          yellow: '#f5b800',
          amber: '#ff9e00',
          steel: '#26292e',
          dark: '#141619',
        },
      },
    },
  },
  plugins: [],
};
