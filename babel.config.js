module.exports = function (api) {
  api.cache(true);
  return {
    presets: [['babel-preset-expo', { jsxImportSource: 'nativewind' }], 'nativewind/babel'],
    // Reanimated 4 : le plugin worklets remplace react-native-reanimated/plugin (doit rester en dernier)
    plugins: ['react-native-worklets/plugin'],
  };
};
