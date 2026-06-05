/** @type {import('tailwindcss').Config} */

export default {
  darkMode: "class",
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    container: {
      center: true,
    },
    extend: {
      fontFamily: {
        sans: ['DM Sans', '-apple-system', 'BlinkMacSystemFont', 'Segoe UI', 'sans-serif'],
      },
      colors: {
        deep: '#0F172A',
        primary: '#3B82F6',
        secondary: '#06B6D4',
        amber: '#F59E0B',
        emerald: '#10B981',
        danger: '#EF4444',
      },
    },
  },
  plugins: [],
};
