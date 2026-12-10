import React from 'react';

import type { NewsCategory, NewsItem } from '../domain/news';
import { resolveNewsImage, resolveNewsImageAlt } from '../domain/news';
import { Photo } from '../ui';

// Bundled last resort: a story with no usable image of its own or from its category.
const placeholder = require('../../assets/images/news-placeholder.jpg');

export function NewsImage({ item, categories, kind, describe }: { item: NewsItem; categories: NewsCategory[]; kind?: 'wide' | 'thumb'; describe?: boolean }) {
  const url = resolveNewsImage(item, categories);
  return <Photo src={url ? { uri: url } : placeholder} kind={kind} label="" alt={describe ? (resolveNewsImageAlt(item, categories) ?? undefined) : undefined} />;
}
