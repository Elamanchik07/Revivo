/** @type {import('tailwindcss').Config} */
module.exports = {
  // NOTE: Update this to include the paths to all of your component files.
  content: ["./src/**/*.{js,jsx,ts,tsx}", "./app/**/*.{js,jsx,ts,tsx}"],
  presets: [require("nativewind/preset")],
  theme: {
    extend: {
      colors: {
        primary: {
          DEFAULT: '#E53935', // Revivo Red
          light: '#EF5350',
          dark: '#C62828',
        },
        background: '#F9FAFB', // Light gray background
        card: '#FFFFFF',
        text: {
          DEFAULT: '#111827', // Gray-900
          muted: '#6B7280', // Gray-500
          light: '#9CA3AF', // Gray-400
        },
        border: '#E5E7EB', // Gray-200
        success: '#10B981',
        warning: '#F59E0B',
        error: '#EF4444',
      },
      fontFamily: {
        inter: ['Inter-Regular'],
        'inter-medium': ['Inter-Medium'],
        'inter-semibold': ['Inter-SemiBold'],
        'inter-bold': ['Inter-Bold'],
      },
      borderRadius: {
        '2xl': '20px',
        '3xl': '30px',
      },
      boxShadow: {
        'soft': '0 4px 20px rgba(0, 0, 0, 0.05)',
        'medium': '0 8px 30px rgba(0, 0, 0, 0.08)',
      }
    },
  },
  plugins: [],
}
