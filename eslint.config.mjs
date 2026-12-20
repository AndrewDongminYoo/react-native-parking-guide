import { fixupConfigRules } from '@eslint/compat';
import { FlatCompat } from '@eslint/eslintrc';
import js from '@eslint/js';
import * as espree from 'espree';
import prettier from 'eslint-plugin-prettier';
import { defineConfig } from 'eslint/config';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const compat = new FlatCompat({
  baseDirectory: __dirname,
  recommendedConfig: js.configs.recommended,
  allConfig: js.configs.all,
});

// eslint-plugin-react-native@5.0.0 (the latest release, peers eslint ^9) loads
// its rules through context.getSourceCode(), which ESLint 10 removed, so none
// of its rules can run. @react-native/eslint-config enables only one of them
// (react-native/no-inline-styles), so drop the plugin. '@react-native/*' rules
// come from @react-native/eslint-plugin, a different package, and stay.
const dropReactNativePlugin = ({ plugins, rules, ...block }) => {
  if (plugins) {
    const { 'react-native': _dropped, ...kept } = plugins;
    block.plugins = kept;
  }
  if (rules) {
    block.rules = Object.fromEntries(
      Object.entries(rules).filter(
        ([name]) => !name.startsWith('react-native/'),
      ),
    );
  }
  return block;
};

export default defineConfig([
  {
    extends: fixupConfigRules(compat.extends('@react-native', 'prettier')).map(
      dropReactNativePlugin,
    ),
    plugins: { prettier },
    rules: {
      'react/react-in-jsx-scope': 'off',
      'prettier/prettier': 'error',
    },
  },
  {
    ignores: [
      'node_modules/',
      'lib/',
      'android/build/',
      'example/dist/',
      '.github/skills/',
    ],
  },
  {
    files: ['**/*.mjs'],
    languageOptions: {
      ecmaVersion: 'latest',
      sourceType: 'module',
    },
  },
  {
    // @react-native/eslint-config parses .js and .jsx files with
    // @babel/eslint-parser@7 (for Flow). Its eslint-scope@5 has no
    // addGlobals(), which ESLint 10 calls: "TypeError: scopeManager.addGlobals
    // is not a function". @babel/eslint-parser@8 fixes this but needs
    // @babel/core 8, which the Metro and Jest toolchain does not use yet, so
    // use ESLint's default parser. The .js files here are config files with no
    // Flow syntax. Re-check when the @babel/core 7 line supports ESLint 10.
    // The inherited parserOptions set an older ecmaVersion for espree, so set
    // it here to parse trailing commas in call arguments.
    files: ['**/*.js', '**/*.jsx'],
    languageOptions: {
      parser: espree,
      ecmaVersion: 'latest',
      parserOptions: { ecmaVersion: 'latest' },
    },
  },
  {
    // Keep last so it wins the settings merge over @react-native's config.
    settings: {
      react: {
        // eslint-plugin-react detects the version through
        // context.getFilename(), which ESLint 10 removed, so pin it.
        version: '19.2',
      },
    },
  },
]);
