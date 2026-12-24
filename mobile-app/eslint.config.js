const { defineConfig } = require("eslint/config");
const expo = require("eslint-config-expo/flat");

module.exports = defineConfig([
  expo,
  { ignores: ["dist/*", "public/vendor/*", ".expo/*", ".shots/*", "src/contract/*"] },
  { files: ["**/*.ts", "**/*.tsx"], rules: { "@typescript-eslint/no-unused-vars": ["error", { argsIgnorePattern: "^_" }], "import/no-named-as-default-member": "off" } },
]);
