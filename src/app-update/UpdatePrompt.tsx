import { useEffect, useState } from 'react';
import { Platform } from 'react-native';

import type { Flags } from '../data/flags';
import { createUpdatePrompter } from './updatePrompter';

/** Renders nothing; asks the user to update once per launch when the flags say a newer version exists. */
export function UpdatePrompt({
  flags,
  check: injected,
}: {
  flags: Flags;
  check?: (flags: Flags) => Promise<void>;
}) {
  const [check] = useState(() => injected ?? createUpdatePrompter({ platform: Platform.OS === 'ios' ? 'ios' : 'android' }));
  useEffect(() => {
    void check(flags);
  }, [check, flags]);
  return null;
}
