/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['./app/**/*.{js,jsx,ts,tsx}', './components/**/*.{js,jsx,ts,tsx}'],
  presets: [require('nativewind/preset')],
  theme: {
    extend: {
      colors: {
        primary: '#FF6B35',
        primaryLight: '#FF8C5A',
        secondary: '#7C3AED',
        background: '#F7F7F5',
        surface: '#FFFFFF',
        border: '#E0E0E0',
        obsidian: '#1A1A1A',
        stone: '#AAAAAA',
        copilotBg: '#1A0533',
      },
      fontFamily: {
        title: ['Inter', 'sans-serif'],
        body: ['Inter', 'sans-serif'],
      },
    },
  },
  plugins: [],
};
