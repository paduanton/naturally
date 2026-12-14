import js from '@eslint/js';
import tseslint from 'typescript-eslint';
import angular from 'angular-eslint';
export default tseslint.config(
  { ignores: ['src/app/generated/**', 'tools/contracts/node_modules/**'] },
  { files: ['src/**/*.ts'], extends: [js.configs.recommended, ...tseslint.configs.recommended, ...angular.configs.tsRecommended], processor: angular.processInlineTemplates,
    rules: { '@angular-eslint/prefer-inject': 'error', '@typescript-eslint/no-explicit-any': 'error' } },
  { files: ['**/*.html'], extends: [...angular.configs.templateRecommended, ...angular.configs.templateAccessibility] },
);

