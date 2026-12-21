import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const config = [
  {
    ignores: [
      ".next/**",
      ".open-next/**",
      ".wrangler/**",
      "node_modules/**",
      "drizzle/**",
      "playwright-report/**",
      "test-results/**",
      "next-env.d.ts",
    ],
  },
  ...nextVitals,
  ...nextTs,
  {
    rules: {
      "@typescript-eslint/no-explicit-any": "error",
      "no-restricted-imports": [
        "error",
        {
          paths: [
            {
              name: "three",
              message:
                "three.js may only be imported inside components/configurator/** and lib/configurator/** (AGENTS.md §5, COMPONENTS.md §8).",
            },
            {
              name: "@react-three/fiber",
              message:
                "@react-three/fiber may only be imported inside components/configurator/** and lib/configurator/**.",
            },
            {
              name: "@react-three/drei",
              message:
                "@react-three/drei may only be imported inside components/configurator/** and lib/configurator/**.",
            },
          ],
          patterns: ["three/*"],
        },
      ],
    },
  },
  {
    files: ["components/configurator/**", "lib/configurator/**", "tests/**"],
    rules: {
      "no-restricted-imports": "off",
    },
  },
  {
    files: ["components/brand/FlowBackground.tsx"],
    rules: {
      "@next/next/no-img-element": "off",
    },
  },
];

export default config;
