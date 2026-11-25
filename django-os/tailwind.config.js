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
        raised: c('raised'),
        muted: c('muted'),
        strong: c('strong'),
        orange: c('orange'),
      },
      fontFamily: {
        comfortaa: ['Inter', 'system-ui', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'ui-monospace', 'monospace'],
      },
    },
  },
  plugins: [],
};
