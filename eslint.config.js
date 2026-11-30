import ts from 'typescript-eslint';
import hooks from 'eslint-plugin-react-hooks';
import a11y from 'eslint-plugin-jsx-a11y';
export default ts.config(
  {
    ignores: [
      'node_modules/**',
      '.local/**',
      'dist/**',
      'playwright-report/**',
      'test-results/**',
    ],
  },
  ...ts.configs.recommended,
  {
    files: ['src/**/*.{ts,tsx}'],
    plugins: { 'react-hooks': hooks, 'jsx-a11y': a11y },
    rules: {
      ...hooks.configs.recommended.rules,
      ...a11y.configs.recommended.rules,
      'no-console': 'error',
      '@typescript-eslint/no-explicit-any': 'error',
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            {
              group: ['**/lanes'],
              message:
                'Only localRaw and cloudBoundary may access inference lanes.',
            },
          ],
        },
      ],
    },
  },
  {
    files: ['src/ai/localRaw.ts', 'src/ai/cloudBoundary.ts'],
    rules: { 'no-restricted-imports': 'off' },
  },
  // Scrollable document regions must be keyboard-focusable (WCAG 2.1.1).
  // Keep the rule enabled for all other noninteractive elements.
  {
    files: [
      'src/ui/screens/FlightCheck.tsx',
      'src/ui/screens/ProofOfPrivacy.tsx',
      'src/ui/screens/Results.tsx',
    ],
    rules: {
      'jsx-a11y/no-noninteractive-tabindex': [
        'error',
        { tags: ['pre'], roles: ['tabpanel'] },
      ],
    },
  },
);
