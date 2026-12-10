import type { Config } from 'tailwindcss';

const config: Config = {
  content: ['./src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        fm: {
          surface: '#FFFFFF',
          bg: '#F8FAFC',
          emerald: '#059669',
          emeraldHover: '#047857',
          mint: '#D1FAE5',
          text: '#0F172A',
          secondary: '#64748B',
          border: '#E2E8F0',
          error: '#DC2626',
          warning: '#F59E0B',
          info: '#2563EB',
          nodePurple: '#6366F1',
        },
      },
      borderRadius: {
        card: '12px',
        btn: '8px',
      },
      fontFamily: {
        sans: ['var(--font-inter)', 'system-ui', 'sans-serif'],
      },
    },
  },
  plugins: [],
};

export default config;
