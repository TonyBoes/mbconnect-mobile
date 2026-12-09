import type { FontFamily } from './tokens';

// Every bundled face, keyed by the family name the Text primitive uses. Keep app.json's expo-font list in step.
export const fontFiles: Record<FontFamily, number> = {
  Roboto_400Regular: require('../../assets/fonts/Roboto_400Regular.ttf'),
  Roboto_400Regular_Italic: require('../../assets/fonts/Roboto_400Regular_Italic.ttf'),
  Roboto_500Medium: require('../../assets/fonts/Roboto_500Medium.ttf'),
  Roboto_700Bold: require('../../assets/fonts/Roboto_700Bold.ttf'),
  Roboto_700Bold_Italic: require('../../assets/fonts/Roboto_700Bold_Italic.ttf'),
};
