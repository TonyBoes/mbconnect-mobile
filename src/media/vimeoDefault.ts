import { contentCache } from '../data/cache';
import { createVimeoThumbnails } from './vimeoThumbnails';

/** The app's one thumbnail resolver: asks Vimeo once per video id and keeps the answer on the device. */
export const vimeoThumbnails = createVimeoThumbnails({ fetch: (url) => globalThis.fetch(url), cache: contentCache });
