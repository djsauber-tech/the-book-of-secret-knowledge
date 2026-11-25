const c = (name) => `rgb(var(--${name}) / <alpha-value>)`;

export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        bg: c('bg'),
        surface: c('surface'),
        line: c('line'),
        ink: c('ink'),
        teal: c('teal'),
        tealmd: c('tealmd'),
        tealdk: c('tealdk'),
        orange: c('orange'),
      },
      fontFamily: {
        comfortaa: ['Comfortaa', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'ui-monospace', 'monospace'],
      },
    },
  },
  plugins: [],
};
