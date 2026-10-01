import nextCoreWebVitals from "eslint-config-next/core-web-vitals";
import nextTypescript from "eslint-config-next/typescript";

const eslintConfig = [
  ...nextCoreWebVitals,
  ...nextTypescript,
  {
    ignores: [".next/**", "out/**", "build/**", "next-env.d.ts"],
  },
  {
    rules: {
      "@typescript-eslint/no-explicit-any": "warn",
      "no-restricted-imports": [
        "error",
        {
          patterns: [
            {
              group: ["antd/es/typography/*", "antd/lib/typography/*"],
              message:
                "Please import Typography components from '@/shared/components/ui' instead of directly from antd",
            },
          ],
        },
      ],
    },
  },
];

export default eslintConfig;
