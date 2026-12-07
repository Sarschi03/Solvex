import { createRequire } from 'node:module'
const require = createRequire(new URL('./backend/package.json', import.meta.url))
const js = require('@eslint/js')
const ts = require('typescript-eslint')
const globals = require('globals')

// Additional changed-file analysis; existing application-specific lint still runs.
export default ts.config(
  { ignores: ['**/node_modules/**', '**/dist/**', '**/coverage/**', '**/.vercel/**', '**/playwright-report/**', '**/test-results/**', 'quality-reports/**', 'megalinter-reports/**', '.ci/fixtures/**'] },
  js.configs.recommended,
  ...ts.configs.recommended,
  {
    languageOptions: { globals: { ...globals.node, ...globals.browser } },
    rules: {
      'no-empty': ['error', { allowEmptyCatch: false }],
      'no-unreachable': 'error',
      'no-unsafe-finally': 'error',
      'no-constant-condition': 'error',
      'complexity': ['error', 100],
      'max-depth': ['error', 8],
    },
  },
)
