/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['./src/**/*.{js,jsx}', './App.js'],
  theme: {
    extend: {
      colors: {
        primary: '#5B5FEF',
        secondary: '#00C2A8',
        health: '#22C55E',
        wealth: '#F59E0B',
        relationship: '#EC4899',
        background: {
          light: '#F7F8FA',
          dark: '#0D0F14',
        },
        surface: {
          light: '#FFFFFF',
          dark: '#161A22',
        },
      },
      borderRadius: {
        xl2: '28px',
      },
    },
  },
  plugins: [],
};
