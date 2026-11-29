import { Config } from "@remotion/cli/config";

Config.setEntryPoint("src/index.ts");
Config.setVideoImageFormat("jpeg");

// Remotion's esbuild loader defaults to the classic JSX runtime; this app uses react-jsx.
Config.overrideWebpackConfig((config) => ({
  ...config,
  module: {
    ...config.module,
    rules: config.module?.rules?.map((rule) => {
      if (!rule || typeof rule !== "object" || !Array.isArray(rule.use))
        return rule;
      return {
        ...rule,
        use: rule.use.map((entry) =>
          entry &&
          typeof entry === "object" &&
          typeof entry.loader === "string" &&
          /[\\/]esbuild-loader[\\/]/.test(entry.loader)
            ? {
                ...entry,
                options: { ...(entry.options as object), jsx: "automatic" },
              }
            : entry,
        ),
      };
    }),
  },
}));
