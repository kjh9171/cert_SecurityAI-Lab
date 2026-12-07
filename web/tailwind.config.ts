import type { Config } from 'tailwindcss';
import rootConfig from '../tailwind.config';

export default {
  ...rootConfig,
  content: [
    './index.html',
    './src/**/*.{ts,tsx}',
    '../src/app/**/*.{ts,tsx}',
    '../src/components/**/*.{ts,tsx}',
  ],
} satisfies Config;
