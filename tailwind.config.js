/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Inter', 'ui-sans-serif', 'system-ui', '-apple-system', 'BlinkMacSystemFont', 'sans-serif'],
      },
      colors: {
        brand: {
          coral: '#f43f5e',
          ember: '#f97316',
          amber: '#f59e0b',
          mint: '#10b981',
          obsidian: '#09090b',
        },
      },
      boxShadow: {
        soft: '0 2px 12px -2px rgba(9, 9, 11, 0.06), 0 1px 3px 0 rgba(9, 9, 11, 0.04)',
        card: '0 6px 24px -6px rgba(9, 9, 11, 0.1), 0 2px 6px 0 rgba(9, 9, 11, 0.04)',
        'glow-coral': '0 0 24px -4px rgba(244, 63, 94, 0.38)',
        'glow-emerald': '0 0 24px -4px rgba(16, 185, 129, 0.34)',
      },
    },
  },
  plugins: [],
};
