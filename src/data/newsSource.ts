import { collection, limit, onSnapshot, orderBy, query, Timestamp, where, type DocumentData, type QueryDocumentSnapshot } from 'firebase/firestore';

import { NEWS_PINNED_LIMIT, NEWS_RECENT_LIMIT, type NewsCategory, type NewsItem } from '../domain/news';
import { listenerReads, reportFirestoreError } from './diagnostics';
import { getDb } from './firebase';
import type { NewsSource } from './newsController';

const ms = (v: unknown): number | undefined => (v instanceof Timestamp ? v.toMillis() : undefined);

function toItem(d: QueryDocumentSnapshot<DocumentData>): NewsItem {
  const x = d.data();
  return {
    id: d.id,
    title: String(x.title ?? ''),
    summary: String(x.summary ?? ''),
    body: String(x.body ?? ''),
    publishAt: ms(x.publishAt) ?? 0,
    expiresAt: ms(x.expiresAt),
    image: x.image || undefined,
    imageAlt: x.imageAlt || undefined,
    link: x.link || undefined,
    linkLabel: x.linkLabel || undefined,
    linkType: x.linkType === 'pdf' ? 'pdf' : x.linkType === 'web' ? 'web' : undefined,
    category: x.category || undefined,
    pinned: x.pinned === true,
  };
}

/**
 * The app's news queries. Every one carries `publishAt <= bound` and a limit: the rules refuse a news query without
 * the bound, because scheduled stories must stay hidden until their time.
 */
export const firestoreNewsSource: NewsSource = {
  listen(q, bound, onData, onError) {
    const news = collection(getDb(), 'news');
    const at = where('publishAt', '<=', Timestamp.fromMillis(bound));
    const ref =
      q.kind === 'recent'
        ? query(news, at, orderBy('publishAt', 'desc'), limit(NEWS_RECENT_LIMIT))
        : q.kind === 'pinned'
          ? query(news, where('pinned', '==', true), at, orderBy('publishAt', 'desc'), limit(NEWS_PINNED_LIMIT))
          : query(news, where('category', '==', q.id), at, orderBy('publishAt', 'desc'), limit(NEWS_RECENT_LIMIT));
    const label = q.kind === 'category' ? 'news.category' : `news.${q.kind}`;
    const count = listenerReads(label);
    return onSnapshot(
      ref,
      { includeMetadataChanges: true },
      (snap) => {
        count(snap);
        onData({ items: snap.docs.map(toItem), fromCache: snap.metadata.fromCache });
      },
      (e) => {
        reportFirestoreError(label, e);
        onError(e);
      },
    );
  },
  listenCategories(onData, onError) {
    const count = listenerReads('news.categories');
    return onSnapshot(
      collection(getDb(), 'newsCategories'),
      { includeMetadataChanges: true },
      (snap) => {
        count(snap);
        onData({
          fromCache: snap.metadata.fromCache,
          categories: snap.docs.map((d): NewsCategory => {
            const x = d.data();
            return { id: d.id, name: String(x.name ?? ''), image: String(x.image ?? ''), imageAlt: x.imageAlt || undefined, order: Number(x.order ?? 0), active: x.active === true };
          }),
        });
      },
      (e) => {
        reportFirestoreError('news.categories', e);
        onError(e);
      },
    );
  },
};
