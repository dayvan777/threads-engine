const path = require("node:path");

module.exports = function (api) {
  api.cache(true);
  return {
    presets: ["babel-preset-expo"],
    plugins: [
      [
        "module-resolver",
        {
          alias: {
            "@": path.resolve(__dirname, "../src"),
            "~": path.resolve(__dirname, "src"),
          },
        },
      ],
    ],
  };
};
