// Stand-in for `react-native-reanimated/mock` in Jest (mapped in package.json). expo-router's testing library
// loads that mock; Reanimated's own build fails under Jest here (it loads web code that needs a DOM).
// The drawer needs only these few calls: values are plain objects, animations jump to their target and
// worklets run inline.
const { View } = require('react-native');

const shared = (value) => ({ value });

module.exports = {
  __esModule: true,
  default: { View, call: () => {}, createAnimatedComponent: (component) => component },
  ReduceMotion: { System: 'system', Never: 'never', Always: 'always' },
  interpolate: (x, input, output) => (x <= input[0] ? output[0] : output[output.length - 1]),
  runOnJS: (fn) => fn,
  runOnUI: (fn) => fn,
  useAnimatedProps: (fn) => fn(),
  useEvent: () => () => {},
  useHandler: () => ({ context: {}, doDependenciesDiffer: false }),
  useAnimatedStyle: (fn) => fn(),
  useDerivedValue: (fn) => shared(fn()),
  useSharedValue: shared,
  withSpring: (to) => to,
};
