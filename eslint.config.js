import eslint from '@eslint/js';
import prettier from 'eslint-config-prettier';
import globals from 'globals';
import tseslint from 'typescript-eslint';

const seeded = { object: 'Math', property: 'random', message: 'Use the seeded RNG in src/sim/rng.ts.' };

export default tseslint.config(
  {
    ignores: [
      '.playwright-mcp',
      'dist/',
      'artifacts/',
      'node_modules/',
      '.claude/',
      '.private/',
      'public/',
      'test-results/',
      'playwright-report/',
    ],
  },
  eslint.configs.recommended,
  ...tseslint.configs.recommended,
  {
    files: ['**/*.ts'],
    languageOptions: { globals: { ...globals.browser, ...globals.es2022 } },
    rules: {
      '@typescript-eslint/no-unused-vars': ['error', { argsIgnorePattern: '^_' }],
      'no-console': ['warn', { allow: ['warn', 'error'] }],
      eqeqeq: ['error', 'always'],
      'max-lines': ['warn', { max: 200, skipBlankLines: true, skipComments: true }],
      'no-restricted-properties': ['error', seeded],
    },
  },
  {
    // The simulation is pure: no renderer, DOM, network, audio, timers or wall clock.
    files: ['src/sim/**/*.ts'],
    rules: {
      'no-restricted-imports': [
        'error',
        { patterns: ['pixi.js', 'peerjs', '../render/*', '../net/*', '../audio/*', '../ui/*', '../input/*', '../game/*'] },
      ],
      'no-restricted-globals': [
        'error',
        ...['window', 'document', 'navigator', 'setTimeout', 'setInterval', 'requestAnimationFrame', 'performance'],
      ],
      'no-restricted-properties': ['error', seeded, { object: 'Date', property: 'now', message: 'The sim runs on its own clock.' }],
    },
  },
  { files: ['scripts/**/*.mjs', 'tools/**/*.mjs', '*.config.*'], languageOptions: { globals: globals.node } },
  { files: ['relay/**/*.js'], languageOptions: { globals: globals.worker } },
  prettier,
);
