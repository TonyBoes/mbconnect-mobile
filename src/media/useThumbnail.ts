import { useEffect, useState } from 'react';

import { vimeoId, type Media } from '../domain/media';
import { vimeoThumbnails } from './vimeoDefault';

/** The picture URL for a media item: its own `thumb`, else Vimeo's default for its video; null while unknown or when there is none. */
export function useThumbnail(item: Media): string | null {
  const own = item.thumb && item.thumb.startsWith('https://') ? item.thumb : '';
  const id = own || !item.videoLink ? '' : vimeoId(item.videoLink);
  const [fetched, setFetched] = useState<{ id: string; url: string | null } | null>(null);
  useEffect(() => {
    if (!id) return;
    let live = true;
    void vimeoThumbnails.resolve(id).then((url) => live && setFetched({ id, url }));
    return () => {
      live = false;
    };
  }, [id]);
  if (own) return own;
  return fetched && fetched.id === id ? fetched.url : null;
}
