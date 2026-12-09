import { describe, expect, it, jest } from '@jest/globals';
import { AppState } from 'react-native';

import { bindToAppState } from '../data/appLifecycle';

describe('bindToAppState', () => {
  it('resumes when the app is active, pauses otherwise, and stops listening when released', () => {
    let handler: (s: string) => void = () => {};
    const remove = jest.fn();
    const spy = jest.spyOn(AppState, 'addEventListener').mockImplementation(((_: string, h: (s: string) => void) => {
      handler = h;
      return { remove };
    }) as never);
    const calls: string[] = [];
    const release = bindToAppState({ pause: () => calls.push('pause'), resume: () => calls.push('resume') });

    handler('background');
    handler('inactive');
    handler('active');
    expect(calls).toEqual(['pause', 'pause', 'resume']);

    release();
    expect(remove).toHaveBeenCalled();
    expect(calls[calls.length - 1]).toBe('pause');
    spy.mockRestore();
  });
});
