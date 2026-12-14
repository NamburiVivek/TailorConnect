/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        navy: {
          DEFAULT: '#00131E',
          900: '#00131E',
          800: '#041521',
          700: '#07131E',
          btn: '#020E18',
        },
        gold: {
          DEFAULT: '#E1A031',
          light: '#F5CE75',
          soft: '#CC984A',
          pale: '#FDF5E2',
        },
        bronze: {
          DEFAULT: '#AE6223',
          dark: '#8C4D19',
        },
        cream: {
          DEFAULT: '#FAF3EA',
          light: '#FDF6EF',
          card: '#F3EEEB',
        },
        sand: {
          DEFAULT: '#D7CFC4',
          light: '#E9E2D8',
        },
        success: {
          DEFAULT: '#89AE78',
          light: '#C6E4D0',
          dark: '#1E5231',
        },
        status: {
          pending: '#FDE3DA',
          'pending-text': '#8C2D19',
          cutting: '#CADDEC',
          'cutting-text': '#1A4971',
          stitching: '#FDE3B3',
          'stitching-text': '#7A4E0B',
          finishing: '#E6D6F6',
          'finishing-text': '#4E2A75',
          qc: '#D6DFFA',
          'qc-text': '#2B3F7D',
          production: '#E3D9F9',
          'production-text': '#4A2B82',
          completed: '#C6E4D0',
          'completed-text': '#1E5231',
          cancelled: '#F5D5D5',
          'cancelled-text': '#7D2020',
        },
      },
      fontFamily: {
        serif: ['"Cormorant Garamond"', 'Georgia', 'serif'],
        sans: ['"Plus Jakarta Sans"', 'system-ui', '-apple-system', 'sans-serif'],
      },
      boxShadow: {
        card: '0 4px 20px -2px rgba(0, 19, 30, 0.06)',
        elevated: '0 12px 32px -4px rgba(0, 19, 30, 0.12)',
        gold: '0 4px 14px -2px rgba(225, 160, 49, 0.28)',
      },
      backgroundImage: {
        'gold-active': 'linear-gradient(90deg, rgba(225, 160, 49, 0.30) 0%, rgba(204, 152, 74, 0.08) 100%)',
        'gold-gradient': 'linear-gradient(135deg, #F5CE75 0%, #E1A031 60%, #CC984A 100%)',
        'navy-banner': 'linear-gradient(115deg, #00131E 0%, #07131E 60%, #0B2233 100%)',
      },
    },
  },
  plugins: [],
};
