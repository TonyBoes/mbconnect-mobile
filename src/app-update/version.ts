import app from '../../app.json';

/** "27.0.0" -> 270000: major*10000 + minor*100 + patch. */
export function versionCodeOf(version: string): number {
  const [major, minor, patch] = version.split('.').map(Number);
  return major * 10000 + minor * 100 + patch;
}

/** The app's compiled-in version code, compared with flags `versionIOS` / `versionAndroid`. Derived from app.json's version. */
export const APP_VERSION_CODE = versionCodeOf(app.expo.version);
