import type { Config } from 'tailwindcss'

// Colors come from CSS variables in app/globals.css (RGB channels → supports /alpha)
const token = (name: string) => `rgb(var(--c-${name}) / <alpha-value>)`

const config: Config = {
  darkMode: 'class',
  content: [
    './pages/**/*.{ts,tsx}',
    './components/**/*.{ts,tsx}',
    './app/**/*.{ts,tsx}',
    './lib/**/*.{ts,tsx}',
    './hooks/**/*.{ts,tsx}',
    './contexts/**/*.{ts,tsx}',
  ],
  theme: {
    extend: {
      colors: {
        // Semantic tokens — use these in new code
        background: token('background'),
        surface: { DEFAULT: token('surface'), elevated: token('surface-elevated') },
        chat: token('chat'),
        primary: { DEFAULT: token('primary'), strong: token('primary-strong') },
        'on-primary': token('on-primary'),
        fg: { DEFAULT: token('text'), secondary: token('text-secondary') },
        muted: token('muted'),
        line: token('border'),
        bubble: { me: token('bubble-me'), 'me-text': token('bubble-me-text'), them: token('bubble-them') },
        info: token('info'),
        success: token('success'),
        warning: token('warning'),
        danger: token('danger'),
        // Legacy aliases (same tokens) — being migrated screen by screen
        wa: {
          dark: token('background'),
          dark2: token('surface'),
          dark3: token('surface-elevated'),
          header: token('surface'),
          green: token('primary'),
          teal: token('primary-strong'),
          bg: token('chat'),
          sent: token('bubble-me'),
          blue: token('info'),
          sub: token('muted'),
          border: token('border'),
        },
      },
      // Fluid type scale — body never below 16px
      fontSize: {
        caption: ['clamp(0.75rem, 0.72rem + 0.15vw, 0.8125rem)', { lineHeight: '1.35' }],
        footnote: ['clamp(0.875rem, 0.85rem + 0.1vw, 0.9375rem)', { lineHeight: '1.4' }],
        body: ['clamp(1rem, 0.97rem + 0.15vw, 1.0625rem)', { lineHeight: '1.5' }],
        'body-lg': ['clamp(1.0625rem, 1rem + 0.3vw, 1.1875rem)', { lineHeight: '1.5' }],
        title: ['clamp(1.125rem, 1.05rem + 0.4vw, 1.375rem)', { lineHeight: '1.3', fontWeight: '600' }],
        headline: ['clamp(1.375rem, 1.2rem + 0.8vw, 1.75rem)', { lineHeight: '1.25', fontWeight: '700' }],
        display: ['clamp(2rem, 1.6rem + 2vw, 3rem)', { lineHeight: '1.1', fontWeight: '700' }],
      },
      // Spacing: Tailwind's default 4px scale (1=4px … 12=48px); prefer 1,2,3,4,6,8,12
      borderRadius: {
        control: '12px',   // inputs, buttons
        card: '16px',
        sheet: '24px',
      },
      boxShadow: {
        'elev-1': '0 1px 2px rgb(0 0 0 / 0.4)',
        'elev-2': '0 4px 12px rgb(0 0 0 / 0.45)',
        'elev-3': '0 12px 32px rgb(0 0 0 / 0.55)',
      },
      transitionDuration: { fast: '120ms', base: '200ms', slow: '300ms' },
      transitionTimingFunction: {
        standard: 'cubic-bezier(0.2, 0, 0, 1)',
        emphasized: 'cubic-bezier(0.3, 0, 0, 1)',
      },
      zIndex: { nav: '10', header: '20', sheet: '40', modal: '50', call: '60', toast: '70' },
      minHeight: { touch: '44px' },
      minWidth: { touch: '44px' },
    },
  },
  plugins: [],
}
export default config
