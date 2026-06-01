/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        navy: {
          950: '#02060f',
          900: '#071026',
          800: '#0b1721',
        },
      },
      animation: {
        'float':         'float 3s ease-in-out infinite',
        'glow-pulse':    'glowPulse 2s ease-in-out infinite',
        'slide-up':      'slideUp 0.6s ease-out both',
        'zoom-in':       'zoomIn 0.5s ease-out both',
        'confetti-fall': 'confettiFall linear forwards',
        'trophy-bounce': 'trophyBounce 1s ease-in-out infinite',
        'shimmer':       'shimmer 2s linear infinite',
      },
      keyframes: {
        float: {
          '0%,100%': { transform: 'translateY(0px)' },
          '50%':     { transform: 'translateY(-12px)' },
        },
        glowPulse: {
          '0%,100%': { boxShadow: '0 0 20px rgba(251,191,36,0.3)' },
          '50%':     { boxShadow: '0 0 60px rgba(251,191,36,0.8), 0 0 100px rgba(251,191,36,0.4)' },
        },
        slideUp: {
          from: { opacity: '0', transform: 'translateY(40px)' },
          to:   { opacity: '1', transform: 'translateY(0)' },
        },
        zoomIn: {
          from: { opacity: '0', transform: 'scale(0.8)' },
          to:   { opacity: '1', transform: 'scale(1)' },
        },
        confettiFall: {
          '0%':   { transform: 'translateY(-20px) rotate(0deg)',   opacity: '1' },
          '100%': { transform: 'translateY(100vh) rotate(720deg)', opacity: '0' },
        },
        trophyBounce: {
          '0%,100%': { transform: 'translateY(0) rotate(-5deg)' },
          '50%':     { transform: 'translateY(-16px) rotate(5deg)' },
        },
        shimmer: {
          '0%':   { backgroundPosition: '-200% 0' },
          '100%': { backgroundPosition: '200% 0' },
        },
        firework: {
          '0%':   { transform: 'translateY(0) scaleY(1)',   opacity: '1' },
          '50%':  { transform: 'translateY(-40px) scaleY(1.2)', opacity: '1' },
          '100%': { transform: 'translateY(-80px) scaleY(0)', opacity: '0' },
        },
      },
    },
  },
  plugins: [],
}
