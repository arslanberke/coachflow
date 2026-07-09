/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['./src/**/*.{ts,tsx}'],
  presets: [require('nativewind/preset')],
  theme: {
    extend: {
      colors: {
        // Brand palette. Change these values to re-theme the whole app.
        primary: {
          DEFAULT: '#0A84FF',
          dark: '#0066CC',
          light: '#E5F1FF',
        },
        surface: '#FFFFFF',
        background: '#F5F5F7',
        ink: {
          DEFAULT: '#1C1C1E',
          secondary: '#6E6E73',
          tertiary: '#AEAEB2',
        },
        danger: '#FF3B30',
        success: {
          DEFAULT: '#34C759',
          light: '#E4F8EA',
        },
        warning: {
          DEFAULT: '#FF9500',
          light: '#FFF3E0',
        },
      },
      borderRadius: {
        card: '20px',
        button: '14px',
      },
    },
  },
  plugins: [],
};
