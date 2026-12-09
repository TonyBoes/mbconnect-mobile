import type { ImageSourcePropType } from 'react-native';

export interface Speaker {
  name: string;
  title: string;
  company: string;
  location: string;
  image: ImageSourcePropType;
  /** HTML, drawn by the in-house renderer. */
  bio: string;
  year: number;
  event: string;
}
