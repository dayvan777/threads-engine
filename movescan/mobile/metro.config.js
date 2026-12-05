const { getDefaultConfig } = require("expo/metro-config");
const path = require("node:path");

const projectRoot = __dirname;
const webRoot = path.resolve(projectRoot, "..");

const config = getDefaultConfig(projectRoot);

// Shared web code lives in ../src; node_modules come from mobile/ only.
config.watchFolders = [webRoot];
config.resolver.nodeModulesPaths = [path.resolve(projectRoot, "node_modules")];
config.resolver.disableHierarchicalLookup = true;

module.exports = config;
