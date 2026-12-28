/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['"Inter"', '"SF Pro Display"', '"PingFang SC"', '"Microsoft YaHei UI"', 'system-ui', 'sans-serif'],
      },
    },
  },
  plugins: [],
};
