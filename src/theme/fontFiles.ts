import type { FontFamily } from './tokens';

// Every bundled face, keyed by the family name the Text primitive uses.
export const fontFiles: Record<FontFamily, number> = {
  Roboto_300Light: require('../../assets/fonts/Roboto_300Light.ttf'),
  Roboto_400Regular: require('../../assets/fonts/Roboto_400Regular.ttf'),
  Roboto_500Medium: require('../../assets/fonts/Roboto_500Medium.ttf'),
  Roboto_700Bold: require('../../assets/fonts/Roboto_700Bold.ttf'),
};
