/** @type {import('tailwindcss').Config} */
// Gulafshan design tokens — botanika minimalizmi.
// Manba: design_handoff/tokens.css. Yashil faqat interaktiv elementlarda;
// fon doim oq/iliq oq; gradient yo'q.
module.exports = {
  content: ['./src/**/*.{html,ts}'],
  theme: {
    extend: {
      colors: {
        primary: {
          700: '#1B4332', // to'q yashil — asosiy tugmalar
          600: '#2D6A4F', // hover
          500: '#40916C', // ikkilamchi aksent
          100: '#D8F3DC', // yengil fon, badge
          50: '#F0F9F1', //  section foni
        },
        neutral: {
          900: '#1A1A1A', // sarlavhalar
          700: '#4A4A4A', // asosiy matn
          500: '#8A8A8A', // ikkilamchi matn
          200: '#E8E8E4', // border
          100: '#F5F5F2', // karta foni — iliq oq
          0: '#FFFFFF',
        },
        terracotta: '#C8553D', // chegirma, kam stok
        amber: '#E9C46A', //     rating yulduzi
        sage: '#95A985', //      care guide ikonka
        info: '#4A7BA6', //      admin: info/statistika ko'k
      },
      fontFamily: {
        serif: ['Lora', 'Georgia', 'serif'],
        sans: ['Inter', '-apple-system', 'Segoe UI', 'sans-serif'],
        logo: ['Prata', 'Lora', 'Georgia', 'serif'],
      },
      fontSize: {
        h1: ['32px', { lineHeight: '1.25', fontWeight: '500' }],
        h2: ['24px', { lineHeight: '1.3', fontWeight: '500' }],
        h3: ['18px', { lineHeight: '1.4', fontWeight: '600' }],
        body: ['15px', { lineHeight: '1.55', fontWeight: '400' }],
        small: ['13px', { lineHeight: '1.45', fontWeight: '400' }],
        price: ['18px', { lineHeight: '1.3', fontWeight: '700' }],
      },
      borderRadius: {
        sm: '6px',
        md: '10px',
        lg: '14px',
        full: '999px',
      },
      boxShadow: {
        card: '0 1px 2px rgba(26, 26, 26, 0.04)',
        hover: '0 6px 16px rgba(26, 26, 26, 0.08)',
        dropdown: '0 8px 24px rgba(26, 26, 26, 0.10)',
      },
      transitionDuration: {
        fast: '150ms',
        base: '220ms',
      },
      maxWidth: {
        container: '1440px',
      },
    },
  },
  plugins: [],
};
