// Flat ESLint configuration. Browser, service worker and Node globals are scoped.
const checks = {
    'no-undef': 'error',
    'no-unused-vars': ['error', {caughtErrors: 'none'}],
    'no-unreachable': 'error',
    'no-dupe-keys': 'error',
    'no-redeclare': 'error',
    'no-constant-condition': 'error',
    'no-unsafe-finally': 'error',
    'no-invalid-regexp': 'error',
    'no-sparse-arrays': 'error',
    'eqeqeq': 'error',
    'no-var': 'error'
};
export default [
    {ignores: ['site/**', 'node_modules/**', 'playwright-report/**', 'test-results/**']},
    {files: ['**/*.mjs', '**/*.js'], languageOptions: {ecmaVersion: 2022, sourceType: 'module'}, rules: checks},
    {files: ['ui.mjs'], languageOptions: {globals: {document: 'readonly', window: 'readonly', navigator: 'readonly', console: 'readonly', URL: 'readonly', Blob: 'readonly'}}},
    {files: ['e2e/**/*.mjs'], languageOptions: {globals: {document: 'readonly', window: 'readonly', navigator: 'readonly', Buffer: 'readonly'}}},
    {files: ['sw.js'], languageOptions: {sourceType: 'script', globals: {self: 'readonly', caches: 'readonly', fetch: 'readonly', URL: 'readonly', Response: 'readonly'}}}
];
