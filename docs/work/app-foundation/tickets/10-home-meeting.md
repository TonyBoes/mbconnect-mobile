# 10: Meeting Home (M1) and carousel
Status: done
Blocked by: 02, 03, 05
Spec: ../spec.md
## What to build
Meeting Home as round-2 M1: carousel (banner slide, then one full-size white card per bundled sponsor with level chip; autoplay 5 s; no autoplay when Reduce Motion is on; stops while touched; sponsor tap opens its link), unread banner, two-column tiles (Watch Live and Scavenger Hunts and MB Baptisms per their flags as placeholders, Schedule, Documents, Maps, Events, Speakers, Media, admin buttons, Sponsors). Also reachable as /meeting with a back button.
## Acceptance criteria
- [x] Tests: autoplay advances with a fake timer; does not when Reduce Motion is reported on; toggling Reduce Motion stops/starts it
- [x] Web screenshots: banner slide and sponsor slide, light/dark/200%
## Test seam
Jest with fake timers and a mocked AccessibilityInfo; web screenshots.
## Notes
- 8b12bb4. Verified by coordinator: 335 tests, typecheck, lint; dark sponsor slide viewed. Banner + 25 sponsor slides (26 small dots). Scavenger Hunts hidden until Passport exists (mbc-app shows it only when hunts are known). Watch Live is an icon tile. Placeholder routes: schedule, documents, maps, events, speakers, sponsors.
