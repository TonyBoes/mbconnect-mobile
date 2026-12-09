import { afterEach, describe, expect, it, jest } from '@jest/globals';
import { Linking, Platform } from 'react-native';

import { meetingLocation, navigateToMeeting } from '../maps/navigation';

const ADDRESS = '1%20Convention%20Center%20Plaza%2C%20St.%20Charles%2C%20MO%2063303%2C%20USA';
const original = Platform.OS;
afterEach(() => {
  Platform.OS = original;
  jest.restoreAllMocks();
});

describe('navigateToMeeting', () => {
  it('asks Apple Maps for driving directions on iOS', async () => {
    Platform.OS = 'ios';
    const open = jest.spyOn(Linking, 'openURL').mockResolvedValue(undefined as never);
    await navigateToMeeting();
    expect(open).toHaveBeenCalledWith(`maps://?daddr=${ADDRESS}&dirflg=d`);
  });

  it('starts Google navigation on Android', async () => {
    Platform.OS = 'android';
    const open = jest.spyOn(Linking, 'openURL').mockResolvedValue(undefined as never);
    await navigateToMeeting();
    expect(open).toHaveBeenCalledWith(`google.navigation:q=${ADDRESS}`);
  });

  it('opens the stored link on the web', async () => {
    Platform.OS = 'web';
    const open = jest.spyOn(Linking, 'openURL').mockResolvedValue(undefined as never);
    await navigateToMeeting();
    expect(open).toHaveBeenCalledWith(meetingLocation.link);
  });

  it('falls back to the stored link when the maps app cannot be launched', async () => {
    Platform.OS = 'ios';
    const open = jest.spyOn(Linking, 'openURL').mockRejectedValueOnce(new Error('no app')).mockResolvedValue(undefined as never);
    await navigateToMeeting();
    expect(open).toHaveBeenLastCalledWith(meetingLocation.link);
  });
});
