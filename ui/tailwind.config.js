/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    './src/app/**/*.{js,ts,jsx,tsx}',
    './src/components/**/*.{js,ts,jsx,tsx}'
  ],
  theme: {
    extend: {
      colors: {
        lab: {
          surface: '#0f172a',
          panel: '#111827',
          accent: '#3b82f6',
          accentSoft: '#60a5fa',
          text: '#e5e7eb'
        }
      },
      boxShadow: {
        glass: '0 25px 80px rgba(15, 23, 42, 0.25)'
      }
    }
  },
  plugins: []
};
