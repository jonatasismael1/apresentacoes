/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        dbe: {
          blue: '#0090D0',
          green: '#4BB65B',
          navy: '#235183',
          deepGreen: '#008743',
          dark: '#121216',
          darker: '#09090B',
          gray: '#1C1C22',
          lightGray: '#F5F5F5',
        }
      },
      fontFamily: {
        sans: ['"Plus Jakarta Sans"', 'system-ui', 'sans-serif'],
        display: ['Outfit', 'system-ui', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'monospace'],
      },
    },
  },
  plugins: [],
}
