const { getDefaultConfig } = require('expo/metro-config');

const config = getDefaultConfig(__dirname);
config.resolver.blockList = [/\/prototype-design\/.*/, /\/\.pnpm-store\/.*/];

module.exports = config;
