# Design follow-ups (owner sign-off, 2026-12-09)

## Problem
The owner signed off on the design except two things: on the meeting Home at large text (200%) the tile buttons in
the middle look bad and their labels spill beyond the buttons; on Sponsors, logos are small thumbnails and some
logo files are unreadable at that size.

## Outcome
1. Meeting Home tiles at every text size up to 200%: each label stays inside its tile (no overflow or clipping),
   tiles in a row keep equal height, and the grid stays tidy. At large text the tiles may switch to one column
   (full-width rows) if two columns can't hold the labels.
2. Sponsors: each sponsor shows its logo large (full card width, aspect kept, on a light backing so dark logos read
   in dark mode) stacked above its description, instead of a thumbnail beside it.

## Test seams
Jest at screen level (layout switch at the large-text threshold; logo above description); web screenshots at
390x844 light, dark and 200% (`?fs=2`), checked by eye.

## Out of scope
Other screens; the sponsor carousel on Home (unchanged, already full-size).

## Assumptions
- [coordinator's call] Switch to one column above the same 1.3x threshold the app already uses for stacking rows.
