import { afterEach, describe, expect, it, jest } from '@jest/globals';
import { Linking } from 'react-native';

import { openSafeUrl } from '../html/openUrl';

afterEach(() => {
  jest.restoreAllMocks();
});

describe('openSafeUrl', () => {
  it('opens https, mailto and tel', () => {
    const open = jest.spyOn(Linking, 'openURL').mockClear().mockResolvedValue(undefined as never);
    openSafeUrl('https://mobaptist.org/');
    openSafeUrl('mailto:a@b.org');
    openSafeUrl('tel:5736360400');
    expect(open.mock.calls.map((c) => c[0])).toEqual(['https://mobaptist.org/', 'mailto:a@b.org', 'tel:5736360400']);
  });

  it.each(['javascript:alert(1)', 'http://mobaptist.org', 'data:text/html,x', 'file:///etc/passwd', '', ' javascript:alert(1)'])('refuses %p', (url) => {
    const open = jest.spyOn(Linking, 'openURL').mockClear().mockResolvedValue(undefined as never);
    openSafeUrl(url);
    expect(open).not.toHaveBeenCalled();
  });

  it('httpsOnly refuses mailto and tel', () => {
    const open = jest.spyOn(Linking, 'openURL').mockClear().mockResolvedValue(undefined as never);
    openSafeUrl('mailto:a@b.org', { httpsOnly: true });
    openSafeUrl('https://apps.apple.com/x', { httpsOnly: true });
    expect(open.mock.calls.map((c) => c[0])).toEqual(['https://apps.apple.com/x']);
  });
});
