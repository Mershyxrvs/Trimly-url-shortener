import js from "@eslint/js";
import globals from "globals";
import react from "eslint-plugin-react";
import reactHooks from "eslint-plugin-react-hooks";
import reactRefresh from "eslint-plugin-react-refresh";

// Flat-config successor to .eslintrc.cjs (ESLint 9). Rules/env are the same:
// browser + node globals, react recommended + jsx-runtime, hooks recommended,
// prop-types off, fast-refresh warning only. See AGENTS.md lint conventions.
export default [
  {
    ignores: ["dist/**", "node_modules/**"],
  },
  {
    settings: {react: {version: "18.2"}},
  },
  js.configs.recommended,
  react.configs.flat.recommended,
  react.configs.flat["jsx-runtime"],
  {
    files: ["src/**/*.{js,jsx}"],
    languageOptions: {
      ecmaVersion: "latest",
      sourceType: "module",
      globals: globals.browser,
    },
    settings: {react: {version: "18.2"}},
    plugins: {
      "react-hooks": reactHooks,
      "react-refresh": reactRefresh,
    },
    rules: {
      // Preserve ESLint 8 semantics: _-prefixed catch bindings are intentional ignores
      "no-unused-vars": ["error", {
        argsIgnorePattern: "^_",
        caughtErrorsIgnorePattern: "^_",
        varsIgnorePattern: "^_",
      }],
      // Classic hooks recommended pair (v7's recommended-latest adds
      // React-Compiler rules this codebase does not follow yet)
      "react-hooks/rules-of-hooks": "error",
      "react-hooks/exhaustive-deps": "warn",
      "react/jsx-no-target-blank": "off",
      "react/prop-types": "off",
      "react-refresh/only-export-components": [
        "warn",
        {allowConstantExport: true},
      ],
    },
  },
  {
    // Build/tooling config files run in Node (CommonJS + ESM mix)
    files: ["*.config.js", "*.config.cjs", "tailwind.config.js", "vite.config.js"],
    languageOptions: {
      ecmaVersion: "latest",
      sourceType: "module",
      globals: globals.node,
    },
    rules: {
      "react-refresh/only-export-components": "off",
    },
  },
];
