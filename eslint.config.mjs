import next from "eslint-config-next/core-web-vitals";
import ts from "eslint-config-next/typescript";

const config = [
  {
    ignores: [
      ".next/**",
      ".data*/**",
      "drizzle/**",
      "next-env.d.ts",
      "playwright-report/**",
      "test-results/**",
    ],
  },
  ...next,
  ...ts,
  {
    rules: {
      // A leading underscore marks a value that is dropped on purpose.
      "@typescript-eslint/no-unused-vars": [
        "warn",
        { argsIgnorePattern: "^_", varsIgnorePattern: "^_" },
      ],
      // Signing out must reload the whole page so that no private data stays in memory.
      "@next/next/no-location-assign-relative-destination": "off",
    },
  },
];
export default config;
