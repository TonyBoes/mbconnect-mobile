# 02: Screen readers read the dashboard's picture descriptions
Status: done
Blocked by: none
Spec: ../handoff-2026-12-10/first-rules-set.md, item 14 (owner approved alt text in the dashboard, Q52 there)

## What to build
The dashboard now stores an optional text description beside each picture, a flat key named
`<pictureField>Alt`: `imageAlt` on `news`, `calendarEvents`, `newsCategories`, `menuButtons`, `booths`
and `hunts` (for `image`); `thumbAlt` on `alerts` and `media` (for `thumb`). It is absent, or text of
1 to 250 characters. This is read-only: the app never writes these keys and no stored shape changes.

With a screen reader on:
- Where a picture stands on its own (not inside a pressable card or button that already carries a label),
  and the document has a description, the picture is announced as an image with that description.
  Places: news story detail, calendar event detail, the alert card's thumbnail, the booth page, the
  passport completion page, and a story shown with its category's picture as a fallback (use the
  category's `imageAlt` then).
- With no description, each place behaves exactly as today: decorative pictures stay silent, and the
  booth page and completion page keep their current label (booth name, hunt name).
- Inside a pressable card or button (home news cards, news list, media cards, booth grid, hunt cards,
  menu tiles), nothing changes: the card's own label is what is read.
- Text that is only spaces counts as no description. Trim before use.
- The media thumbnail is inside its card today; if it is not, treat it like the alert thumbnail.

Read the new keys in the data sources that pick fields one by one (most drop unknown keys) and carry
them on the domain types. `hunts.badgeImageAlt` is not needed: the app does not show `badgeImage`.

## Acceptance criteria
- [x] Unit tests: for each "stands on its own" place, a document with a description renders the picture
      with that accessibility label and image role; without one, the rendered output is unchanged from
      today (same label or none)
- [x] Unit test: a description of only spaces is treated as absent
- [x] Source/parse tests: each collection above carries the alt key through to the domain object, and a
      document without it still parses
- [x] `pnpm typecheck && pnpm lint && pnpm test` pass

## Test seam
Component tests with React Native Testing Library on the screens and cards above; parse tests on the sources.

## Notes
Described (when the document has text): news detail (own image, else category's imageAlt), calendar event detail, alert thumbnail,
media card thumbnail (card holds only buttons, so the picture stands alone; only when the shown picture is the document's own thumb, not Vimeo's default),
booth page, completion page. Photo/BoothImage set accessible + role image when described.
Inside labelled pressables, unchanged: home news cards, news list rows, booth grid, menu tiles, hunt cards. Meeting speakers/events are bundled data, out of scope.
Booths and hunts, alerts already spread whole docs, so the keys carried through; only the types needed the field. Tests: picture-alt.test.tsx, picture-alt-sources.test.ts.
Verified 0eeca86: 23 targeted tests, full verify 842 pass, emulator suites 14/14. Review (both lenses): 0 must-fix, 0 should-fix, 3 cosmetic notes, left.
