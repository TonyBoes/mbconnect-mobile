import { createContentCache } from './contentCache';
import { kvStore } from './kvStore';

/** The one content cache the app uses. */
export const contentCache = createContentCache(kvStore);
