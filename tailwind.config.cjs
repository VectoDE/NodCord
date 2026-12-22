/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    './src/client/views/**/*.ejs',
    './src/client/**/*.ts',
    './src/assets/js/**/*.ts',
    './src/assets/template/**/*.{ejs,html}',
  ],
  theme: {
    extend: {},
  },
  plugins: [],
};
