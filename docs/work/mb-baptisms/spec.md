# MB Baptisms

## Problem
MB Baptisms is a "coming soon" placeholder. Churches can't send their baptism counts from the new app.

## Outcome
When `flags.baptismUpdates` is on, anyone can open MB Baptisms from the menu or Home, pick their church (or type it
when it isn't listed), see this year's total for a listed church, and send a count. The app signs in anonymously
and invisibly to do it, exactly as mbc-app does; nobody sees a sign-in.

## Behaviours
1. Invisible anonymous sign-in on first send; the uid is kept on the phone across restarts and updates.
2. Church picker ("Church Information"): search the church list locally (accent and punctuation insensitive, word
   starts ranked first, up to 25 results, 150 ms debounce), or "Manual Entry" (name 1-160, city 1-100), "Church
   Search" to go back. If the list can't load, only manual entry shows. Texts as mbc-app.
3. Form ("Share your baptisms"): church box ("Tap to provide church information" / name, city, Change); for a listed
   church the totals card ("So far in {year}, …", "Last update received: …", "No baptisms have been shared …",
   load error text); within 14 days of the last update the "Recent update received" warning and the required
   "These baptisms are new." checkbox; for a typed church the review note. "Your name" (1-100) and "Baptism Amount"
   (1-500 digits, "Enter a whole number from 1 to 500."). "Send update" enabled only when everything is valid.
4. Send: one transaction exactly as mbc-app (update id reused on retry; existing update means done; cooldown read;
   totals read for a listed church; then write update, submitter, totals). 15 s timeouts. Messages: cooldown
   ("You just sent an update. Please wait about N minute(s) before sending another."), offline ("You need an
   internet connection to send this update."), other ("We couldn't send your update. Please try again.").
5. Sent: "Thank you! Your update has been received.", photos text, "Email photos & videos" (mailto
   webmaster@mobaptist.org, subject "Church Baptism Update", body as mbc-app; address shown as text too), "Done" to Home.

## Decisions
- Auth: Firebase JS SDK `firebase/auth`, `initializeAuth` with `getReactNativePersistence` over the existing kv store
  on native, browser persistence on web; Auth emulator on 8350 with the same host rule as Firestore.
- Church list: one read of `churches`, cached on the device for 24 h (mbc-app re-read all ~1,690 docs every
  session; the cache saves those reads). Inactive dropped, sorted by name.
- Shapes and rules unchanged; the transaction writes exactly the fields the rules require.
- Emulator seed: churches from the snapshot's church list CSV; a `baptismTotals` doc for one church with a recent
  update so the warning can be seen.

## Test seams
- Jest + RNTL for the form, picker, validation and messages, with the data layer faked.
- Emulator tests (rules on) for the transaction: a listed-church send, a typed-church send, a retry with the same id,
  the cooldown refusal; anonymous sign-in against the Auth emulator.
- Web screenshots light, dark, 200%.
- Misses: auth persistence across a real app restart on a phone (on the device list).

## Out of scope
Passport. Any change to the dashboard's review of typed churches.

## Assumptions
- [confirmed by owner] Invisible anonymous sign-in (Q1).
- [coordinator's call] 24 h device cache for the church list.
