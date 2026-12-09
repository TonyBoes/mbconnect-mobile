# Standing rules

Rules the owner has set that always apply. One line each, in the owner's words, newest first. This file is loaded into every session, so keep it under 30 lines.

- I handle distribution myself, manually and locally (store builds, ship dates, the update flag). You're just helping me code the thing: don't ask me about release timing.
- Keep an artifact of every open question for me, tabbed Blocking / Upcoming / On hold, with links at the top to the emulated dashboard and a button under each question for anything I need to look at. (How: CLAUDE.md, "Open questions page".)
- This isn't an app people open to browse the news: a few stories a week, the ones we consider more important; the quantity of articles is not important. The large sponsor slide on the meeting Home is part of what we sell to sponsors.
- Everything needs to be standardized and unified: the same spacing, font sizes and rule set throughout. Don't treat the home page or how news stories are displayed as settled design: the port caught mbc-app mid-refresh of its front page. Design frameworks may be suggested, but no massive dependency lists; keep it simple to maintain.
- No Expo account, EAS token or build credentials in this sandbox. Native builds and store releases are stop gates.
- The Firestore data shapes and security rules belong to mbconnect-dashboard, the sibling port, which you can't see. Read them from the snapshot; don't change a stored shape or a rule here. If the app needs a change, write it up as a question for me.
- Hosting and backend are an open decision. Develop against the Firebase emulators.
- Don't add a dependency unless it's truly needed. The stack (Expo SDK 58, TypeScript, Expo Router, pnpm), and what its own setup installs, is approved. Anything else: say why the existing stack can't do it and ask me first.
- The app should look close to mbc-app as it currently exists, but suggest improvements and best practices for design. (Replaces the earlier rule that the snapshot was never a design reference, and the idea of matching mbconnect-dashboard's design; 2026-12-08.)
- Keep cdp.expo.dev, reactnative.directory and firebase-public.firebaseio.com blocked.
- If anything is blocked (Expo's own servers included) or a hook refuses something, stop and report the host rather than working around it.
- Commit as you go and never push.
