import { openSafeUrl } from '../html/openUrl';
import { isLinkOnly, type NewsItem } from '../domain/news';

/** Said under anything that is a PDF, until PDF opening is built. */
export const PDF_UNAVAILABLE_NOTE = "PDFs can't be opened in the app yet.";

/** What tapping a story does. Shared by the News list and Home. */
export type StoryAction =
  | { kind: 'detail'; id: string }
  | { kind: 'link'; url: string }
  /** A PDF-only story: PDF opening is not built yet, so it is shown but cannot be opened. */
  | { kind: 'unavailable' };

export function storyAction(item: NewsItem): StoryAction {
  if (!isLinkOnly(item)) return { kind: 'detail', id: item.id };
  return item.linkType === 'pdf' ? { kind: 'unavailable' } : { kind: 'link', url: item.link! };
}

/** Does what `storyAction` says: opens the link, or goes to the detail page through `goToDetail`. */
export function openStory(item: NewsItem, goToDetail: (id: string) => void): void {
  const a = storyAction(item);
  if (a.kind === 'link') void openSafeUrl(a.url);
  else if (a.kind === 'detail') goToDetail(a.id);
}
