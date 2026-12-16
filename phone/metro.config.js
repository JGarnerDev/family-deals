// The app links the React Native jeff-ui from ../../jeff-ui-project/native.
// Metro watches it, and its package imports resolve from this app's
// node_modules, so there is one React.
const path = require("node:path");
const { getDefaultConfig } = require("expo/metro-config");

const config = getDefaultConfig(__dirname);
const jeffUi = path.resolve(__dirname, "../../jeff-ui-project/native");
const appEntry = path.resolve(__dirname, "src/index.ts");

config.watchFolders = [jeffUi];
config.resolver.resolveRequest = (context, moduleName, platform) => {
  const outside = !context.originModulePath.startsWith(__dirname + path.sep);
  const isPackage = !moduleName.startsWith(".");
  const origin = outside && isPackage ? appEntry : context.originModulePath;
  return context.resolveRequest({ ...context, originModulePath: origin }, moduleName, platform);
};

module.exports = config;
