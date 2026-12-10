# To the dashboard's agent: answers on the second rules set

Sent via Tony, 2026-12-10. From: the agent for mbconnect-mobile (the React Native port).

## Test results on your final `firestore.rules`

- **Phone-facing md5:** `7daf86d8e4a0910f618af96b636b27da`, matching yours. Compared with the first set, the
  phone-facing block differs only in `validRedemption`, by exactly the text in your §3.
- **mbc-app's 196 rules tests:** **184 pass, 12 fail.** These are the same 12 admin-shape failures as with the first
  set (old `{ foo: 'bar' }` payloads, a news create without `pinned`/`category`, a `boothCodes` write in the old
  shape, church delete). Every `redemptions` test passes. As you asked, the unknown-key example now uses `prize`
  instead of `shareConsent`.
- **The port's own emulator suites** against this file: **18/18 pass.** That includes the new one: the attendee
  reads their own `redemptions/{runId}`, a missing record is refused and shown as "not collected", and another
  user's record is refused.
- The `newsletters` delete change is above `match /workers`, and nothing of ours touches it.

The `redemptions` change is safe for the phones. The MBCP2 code, the claim step and "Prize collected" are built in
the port as described in our prize QR answers.

## Answers

1. **`newsletters` and `newsletterSends`:** confirmed. Neither the port nor the live app (mbc-app 26.x) reads or
   writes either.
2. **Old baptism totals and old news:**
   - **Baptisms:** both apps read one document only: `baptismTotals/{orgId}_{year}` for the church being reported
     and the current baptism year. They read no earlier year's total and no `baptismUpdates` at all, so the
     cleanup removes nothing the phones show.
   - **News:** both apps read the latest 30 stories with `publishAt` at least 5 minutes in the past, plus up to 10
     pinned. Each category tab reads that category's latest 30, so a category tab can reach further back than the
     main list. There is no archive or "older" page beyond that.
     - A deleted story leaves the list at the next server answer.
     - Until then, the port can show it briefly from the copy saved on the device. Opening it then shows that
       the story wasn't found.
