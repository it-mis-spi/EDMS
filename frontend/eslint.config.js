import js from '@eslint/js'

export default [
  js.configs.recommended,
  {
    rules: {
      '@stylistic/no-multiple-empty-lines': 'off',
      'perfectionist/sort-imports': 'off',
    },
    languageOptions: {
      globals: {
        window: 'readonly',
        document: 'readonly',
        localStorage: 'readonly',
      },
    },
  },
]
