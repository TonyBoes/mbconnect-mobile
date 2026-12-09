import { describe, expect, it, jest } from '@jest/globals';
import { render } from '@testing-library/react-native';

import { UpdatePrompt } from '../app-update/UpdatePrompt';
import { createUpdatePrompter } from '../app-update/updatePrompter';
import { APP_VERSION_CODE } from '../app-update/version';
import { initFlags, type Flags } from '../data/flags';

const flags = (over: Partial<Flags>): Flags => ({
  ...initFlags,
  linkIOS: 'https://store.example/ios',
  linkAndroid: 'https://store.example/android',
  ...over,
});

const setup = (platform: 'ios' | 'android', answer: 'yes' | 'no' = 'no') => {
  const prompt = jest.fn(async () => answer === 'yes');
  const openUrl = jest.fn(async (_url: string) => {});
  const check = createUpdatePrompter({ platform, prompt, openUrl });
  return { prompt, openUrl, check };
};

describe('forced update prompter', () => {
  it('compiles in 27.0.0 as 270000', () => {
    expect(APP_VERSION_CODE).toBe(270000);
  });

  it('prompts when the iOS version is higher', async () => {
    const { prompt, check } = setup('ios');
    await check(flags({ versionIOS: '270001' }));
    expect(prompt).toHaveBeenCalledTimes(1);
  });

  it('prompts when the Android version is higher, and ignores the iOS one', async () => {
    const { prompt, check } = setup('android');
    await check(flags({ versionIOS: '999999', versionAndroid: '270000' }));
    expect(prompt).not.toHaveBeenCalled();
    await check(flags({ versionAndroid: '270001' }));
    expect(prompt).toHaveBeenCalledTimes(1);
  });

  it.each(['270000', '262000', '', '  ', 'abc', '27.0.1x'])('does not prompt for %j', async (v) => {
    const { prompt, check } = setup('ios');
    await check(flags({ versionIOS: v }));
    expect(prompt).not.toHaveBeenCalled();
  });

  it('prompts when the version is stored as a number', async () => {
    const { prompt, check } = setup('ios');
    await check(flags({ versionIOS: 270100 as unknown as string }));
    expect(prompt).toHaveBeenCalledTimes(1);
  });

  it.each([NaN, -5, 270000.5, Infinity])('does not prompt for the number %j', async (v) => {
    const { prompt, check } = setup('ios');
    await check(flags({ versionIOS: v as unknown as string }));
    expect(prompt).not.toHaveBeenCalled();
  });

  it('prompts only once per process', async () => {
    const { prompt, check } = setup('ios');
    await check(flags({ versionIOS: '280000' }));
    await check(flags({ versionIOS: '290000' }));
    expect(prompt).toHaveBeenCalledTimes(1);
  });

  it('Yes opens the platform store link', async () => {
    const ios = setup('ios', 'yes');
    await ios.check(flags({ versionIOS: '280000' }));
    expect(ios.openUrl).toHaveBeenCalledWith('https://store.example/ios');
    const and = setup('android', 'yes');
    await and.check(flags({ versionAndroid: '280000' }));
    expect(and.openUrl).toHaveBeenCalledWith('https://store.example/android');
  });

  it('No opens nothing', async () => {
    const { openUrl, check } = setup('ios', 'no');
    await check(flags({ versionIOS: '280000' }));
    expect(openUrl).not.toHaveBeenCalled();
  });
});

describe('UpdatePrompt', () => {
  it('checks the flags it is given', async () => {
    const check = jest.fn(async (_f: Flags) => {});
    const f = flags({ versionIOS: '280000' });
    await render(<UpdatePrompt flags={f} check={check} />);
    expect(check).toHaveBeenCalledWith(f);
  });
});
