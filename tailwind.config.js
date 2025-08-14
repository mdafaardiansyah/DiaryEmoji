/** @type {import('tailwindcss').Config} */
export default {
  darkMode: ['class'],
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    container: {
      center: true,
      padding: "2rem",
      screens: {
        "2xl": "1400px",
      },
    },
    extend: {
      colors: {
        // Light mode colors (existing)
        primary: {
          50: '#F1FAEE',
          100: '#A8DADC', 
          500: '#E9C46A',
          600: '#D4B85A',
          700: '#BFA64B'
        },
        // Dark mode colors - calming and wellness-focused
        dark: {
          bg: {
            primary: '#0F1419',    // Deep charcoal for main background
            secondary: '#1A1F2E',  // Slightly lighter for cards
            tertiary: '#252B3A'    // For elevated elements
          },
          text: {
            primary: '#E8F4F8',    // Soft white with blue tint
            secondary: '#B8C5D1',  // Muted blue-gray for secondary text
            tertiary: '#8A9BA8'    // Subtle gray for hints/placeholders
          },
          accent: {
            primary: '#7FB3D3',    // Calming blue (darker version of #A8DADC)
            secondary: '#C5A572',  // Warm gold (darker version of #E9C46A)
            tertiary: '#9BB5A8'    // Sage green (darker version of #F1FAEE)
          },
          border: {
            primary: '#2D3748',    // Subtle borders
            secondary: '#4A5568',  // More prominent borders
            focus: '#7FB3D3'       // Focus states
          }
        }
      },
      fontFamily: {
        'sans': ['Inter', 'ui-sans-serif', 'system-ui', '-apple-system', 'BlinkMacSystemFont', '"Segoe UI"', 'Roboto', '"Helvetica Neue"', 'Arial', '"Noto Sans"', 'sans-serif'],
        'serif': ['Crimson Pro', 'ui-serif', 'Georgia', 'Cambria', '"Times New Roman"', 'Times', 'serif'],
        'display': ['Crimson Pro', 'ui-serif', 'Georgia', 'Cambria', '"Times New Roman"', 'Times', 'serif'],
      },
      fontSize: {
        'xs': ['0.75rem', { lineHeight: '1.4', letterSpacing: '0.025em' }],
        'sm': ['0.875rem', { lineHeight: '1.5', letterSpacing: '0.025em' }],
        'base': ['1rem', { lineHeight: '1.6' }],
        'lg': ['1.125rem', { lineHeight: '1.6' }],
        'xl': ['1.25rem', { lineHeight: '1.5' }],
        '2xl': ['1.5rem', { lineHeight: '1.3' }],
        '3xl': ['1.875rem', { lineHeight: '1.3', letterSpacing: '-0.025em' }],
        '4xl': ['2.25rem', { lineHeight: '1.2', letterSpacing: '-0.025em' }],
        '5xl': ['3rem', { lineHeight: '1.2', letterSpacing: '-0.025em' }],
      },
      fontWeight: {
        'light': '300',
        'normal': '400',
        'medium': '500',
        'semibold': '600',
        'bold': '700',
      },
      letterSpacing: {
        'tighter': '-0.05em',
        'tight': '-0.025em',
        'normal': '0',
        'wide': '0.025em',
        'wider': '0.05em',
      },
    },
  },
  plugins: [],
}
