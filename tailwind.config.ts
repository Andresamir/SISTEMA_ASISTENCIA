
/** @type {import('tailwindcss').Config} */
export default {
    content: [
      "./index.html",
      "./src/**/*.{js,ts,jsx,tsx}",
    ],
    theme: {
      extend: {
        colors: {
          school: {
            navy: '#0A1F5C',
            'navy-dark': '#071544',
            'navy-light': '#1A3580',
            gold: '#D4A017',
            'gold-light': '#F0C040',
            'gold-dark': '#A87C10',
            red: '#C0392B',
            'red-light': '#E74C3C',
            'red-dark': '#922B21',
          }
        },
        fontFamily: {
          sans: ['Nunito', 'sans-serif'],
        }
      },
    },
    plugins: [],
  }
