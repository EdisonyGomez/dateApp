import js from "@eslint/js";
import globals from "globals";
import reactHooks from "eslint-plugin-react-hooks";
import reactRefresh from "eslint-plugin-react-refresh";
import tseslint from "typescript-eslint";

const WORDS = "/[a-záéíóúñ]{2,}/i";
const message = "Los textos visibles van en el diccionario (texts.ts) para que salgan en español y en inglés.";
const looseTexts = [
  `JSXText[value=${WORDS}]`,
  `JSXAttribute[name.name=/^(aria-label|title|placeholder|alt)$/] > Literal[value=${WORDS}]`,
  `JSXElement > JSXExpressionContainer > :matches(ConditionalExpression, LogicalExpression) > Literal[value=${WORDS}]`,
  `CallExpression[callee.object.name="toast"] > Literal[value=${WORDS}]`,
  `CallExpression[callee.name="toast"] > Literal[value=${WORDS}]`,
].map((selector) => ({ selector, message }));

export default tseslint.config(
  { ignores: ["dist"] },
  {
    extends: [js.configs.recommended, ...tseslint.configs.recommended],
    files: ["**/*.{ts,tsx}"],
    languageOptions: {
      ecmaVersion: 2020,
      globals: globals.browser,
    },
    plugins: {
      "react-hooks": reactHooks,
      "react-refresh": reactRefresh,
    },
    rules: {
      ...reactHooks.configs.recommended.rules,
      "react-refresh/only-export-components": [
        "warn",
        { allowConstantExport: true },
      ],
      "@typescript-eslint/no-unused-vars": "off",
      // la app llega hasta iOS 15.4 y el compilador no traduce las funciones del navegador
      "no-restricted-properties": [
        "error",
        { property: "roundRect", message: "No existe antes de iOS 16: usa roundRect de lib/album/art/shapes o arcTo." },
      ],
    },
  },
  {
    files: ["src/**/*.{ts,tsx}"],
    ignores: [
      "src/components/ui/**",
      // nadie las usa: si vuelven, que sea con sus textos traducidos
      "src/components/LoveNoteModal.tsx",
      "src/components/HandwritingPreview.tsx",
      "src/pages/ImageModal.tsx",
    ],
    rules: { "no-restricted-syntax": ["error", ...looseTexts] },
  }
);
