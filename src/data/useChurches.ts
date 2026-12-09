import { useEffect, useState } from 'react';

import type { ChurchList } from '../baptisms/ChurchPicker';
import { contentCache } from './cache';
import { createChurchList } from './churchesController';
import { firestoreChurchesSource } from './churchesSource';

const churchList = createChurchList({ source: firestoreChurchesSource, cache: contentCache });

/** The church list for the picker: loading, then ready, or error (the picker then offers manual entry only). */
export function useChurches(enabled: boolean): ChurchList {
  const [state, setState] = useState<ChurchList>({ status: 'loading' });
  useEffect(() => {
    if (!enabled) return;
    let live = true;
    churchList.load().then(
      (list) => live && setState(list.length > 0 ? { status: 'ready', list } : { status: 'error' }),
      () => live && setState({ status: 'error' }),
    );
    return () => void (live = false);
  }, [enabled]);
  return state;
}
