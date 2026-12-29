import type { Config } from 'tailwindcss';

const config: Config = {
  content: ['./src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        ink: '#130E4A',
        paper: '#F0F0F0',
        accent: { DEFAULT: '#4B39FF', light: '#BCC8FF' }
      },
      fontFamily: {
        sans: ['var(--font-inter)', 'system-ui', 'sans-serif']
      },
      boxShadow: {
        glow: '0 10px 28px -8px rgba(75,57,255,0.5), inset 0 1px 0 rgba(255,255,255,0.5)',
        soft: '0 10px 32px -14px rgba(75,57,255,0.3)'
      }
    }
  },
  plugins: []
};

export default config;
