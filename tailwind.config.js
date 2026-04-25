/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    './src/pages/**/*.{js,ts,jsx,tsx,mdx}',
    './src/components/**/*.{js,ts,jsx,tsx,mdx}',
    './src/app/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        primary: '#10b981',
        secondary: '#059669',
        success: '#10b981',
        danger: '#ef4444',
        warning: '#f59e0b',
        accent: '#FCD34D',
      },
      boxShadow: {
        'card': '0 4px 20px rgba(0, 0, 0, 0.08)',
        'card-hover': '0 12px 24px rgba(0, 0, 0, 0.15)',
        'card-dark': '0 4px 20px rgba(0, 0, 0, 0.3)',
        'card-hover-dark': '0 12px 24px rgba(0, 0, 0, 0.4)',
        'intense': '0 10px 40px rgba(16, 185, 129, 0.25)',
        'intense-dark': '0 10px 40px rgba(16, 185, 129, 0.4)',
      },
    },
  },
  plugins: [],
};
