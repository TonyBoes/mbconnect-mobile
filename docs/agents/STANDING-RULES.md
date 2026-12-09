# Standing rules

Rules the owner has set that always apply. One line each, in the owner's words, newest first. This file is loaded into every session, so keep it under 30 lines.

- No Expo account, EAS token or build credentials in this sandbox. Native builds and store releases are stop gates.
- The Firestore data shapes and security rules belong to mbconnect-dashboard, the sibling port, which you can't see. Read them from the snapshot; don't change a stored shape or a rule here. If the app needs a change, write it up as a question for me.
- Hosting and backend are an open decision. Develop against the Firebase emulators.
- Don't add a dependency unless it's truly needed. The stack (Expo SDK 58, TypeScript, Expo Router, pnpm), and what its own setup installs, is approved. Anything else: say why the existing stack can't do it and ask me first.
- The mbc-app snapshot is a reference for behaviour, data shapes and rules only. Never use its screens, components, styling or Ionic patterns as a design reference.
- Keep cdp.expo.dev, reactnative.directory and firebase-public.firebaseio.com blocked.
- If anything is blocked (Expo's own servers included) or a hook refuses something, stop and report the host rather than working around it.
- Commit as you go and never push.
