/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        page: '#F8FAFC',
        ink: '#172033',
        muted: '#64748B',
        line: '#E5EAF0',
        accent: { DEFAULT: '#356AE6', dark: '#2A55BC', soft: '#EAF0FD' },
      },
      fontFamily: { sans: ['Inter', 'ui-sans-serif', 'system-ui', '-apple-system', 'Segoe UI', 'Roboto', 'sans-serif'] },
      boxShadow: { card: '0 1px 2px rgba(23,32,51,0.04)' },
    },
  },
  plugins: [],
};
