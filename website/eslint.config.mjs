import next from "eslint-config-next/core-web-vitals";
import ts from "eslint-config-next/typescript";
export default [
  ...next, ...ts,
  { ignores: [".next/**", ".data/**", "public/**", "drizzle/**", "next-env.d.ts", "playwright-report/**", "test-results/**"] },
  { rules: { "@typescript-eslint/no-unused-vars": ["error", { argsIgnorePattern: "^_", varsIgnorePattern: "^_", ignoreRestSiblings: true }],
    // These rules prepare code for the React Compiler, which this project does not use. Scenes change their objects every frame, forms read refs in callbacks, and saved choices are read once after mounting.
    "react-hooks/immutability": "off", "react-hooks/refs": "off", "react-hooks/purity": "off", "react-hooks/set-state-in-effect": "off", "react-hooks/preserve-manual-memoization": "off",
    // Signing in or out must reload the page, so nothing from the previous account stays in memory. Private files need their session cookie, so they cannot go through the image optimiser.
    "@next/next/no-location-assign-relative-destination": "off", "@next/next/no-img-element": "off" } },
];
