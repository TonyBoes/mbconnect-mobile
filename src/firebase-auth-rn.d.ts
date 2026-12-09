// firebase/auth's default types omit getReactNativePersistence; it exists only in the react-native build, which
// Metro (and Jest's native platform) resolve at runtime. Declared here so authPersistence.native.ts type-checks.
import type { Persistence } from 'firebase/auth';

declare module 'firebase/auth' {
  export function getReactNativePersistence(storage: {
    setItem(key: string, value: string): Promise<void>;
    getItem(key: string): Promise<string | null>;
    removeItem(key: string): Promise<void>;
  }): Persistence;
}
