import { kvStore } from './kvStore';
import { createPassportStore } from './passportStore';

/** The one passport store the app uses. */
export const passportStore = createPassportStore(kvStore);
