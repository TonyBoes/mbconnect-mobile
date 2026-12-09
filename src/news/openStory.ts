import { openSafeUrl } from '../html/openUrl';
import { isLinkOnly, type NewsItem } from '../domain/news';

/** What tapping a story does. Shared by the News list and Home. */
export type StoryAction =
  | { kind: 'detail'; id: string }
  | { kind: 'link'; url: string }
  | { kind: 'pdf'; url: string };

export function storyAction(item: NewsItem): StoryAction {
  if (!isLinkOnly(item)) return { kind: 'detail', id: item.id };
  return item.linkType === 'pdf' ? { kind: 'pdf', url: item.link! } : { kind: 'link', url: item.link! };
}

/** Does what `storyAction` says: opens the link or the PDF (through `openPdf`), or goes to the detail page through `goToDetail`. */
export function openStory(item: NewsItem, goToDetail: (id: string) => void, openPdf: (url: string) => void): void {
  const a = storyAction(item);
  if (a.kind === 'link') void openSafeUrl(a.url);
  else if (a.kind === 'pdf') openPdf(a.url);
  else goToDetail(a.id);
}
