/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        sweety: {
          bg: '#FCFBFE',
          pink: {
            50: '#FDF2F8',
            100: '#FCE7F3',
            200: '#FBCFE8',
            500: '#EC4899',
            600: '#DB2777',
          },
          lavender: {
            50: '#F5F3FF',
            100: '#EDE9FE',
            200: '#DDD6FE',
            500: '#8B5CF6',
            600: '#7C3AED',
          },
        },
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'Segoe UI', 'Roboto', 'sans-serif'],
      },
      boxShadow: {
        soft: '0 4px 20px -4px rgba(139, 92, 246, 0.08), 0 2px 8px -2px rgba(236, 72, 153, 0.05)',
        card: '0 2px 12px -2px rgba(15, 23, 42, 0.05)',
      },
    },
  },
  plugins: [],
};
