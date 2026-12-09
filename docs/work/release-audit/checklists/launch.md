# Launch checklist

For the person who will be called when it breaks. Run this before a first release and before any release that changes data, auth or infrastructure.

## Before deploying

- [ ] Full verify is green on the exact commit being released
- [ ] No debug logging or unresolved TODOs in the release
- [ ] Production configuration and secrets are set, and differ from development
- [ ] Any data migration has been run against a copy of real data
- [ ] The release has a tag and a short, human-readable changelog entry

## Rollback plan, written before the deploy

- [ ] What triggers a rollback (see thresholds below)
- [ ] The exact steps, and how long they take
- [ ] What happens to data written after the deploy if the code is rolled back
- [ ] If rollback is impossible (a one-way door), the owner has said yes to that in writing

## Being able to see it

- [ ] Error reporting is on in production and reaches the owner
- [ ] The two to four questions the owner will ask when something is wrong are written down, with where each is answered ("are sign-ins failing?", "did the nightly job run?")
- [ ] Logs are structured, carry a request or run id, and contain no secrets or personal data
- [ ] Alerts fire on what users feel (errors, failed sign-ins, slow pages), not on machine load
- [ ] Each alert says what to check first

## Data changes

- [ ] Shipped as expand, backfill, switch, contract. Additive steps first; drops and renames last, alone, in a later release
- [ ] Old and new code both work against the data at every step
- [ ] Each migration has a tested way back

## Unfinished or risky features

- [ ] Behind a flag that defaults to off, with a date to remove it

## First hour after launch

- [ ] The main user flow works on production, checked by hand
- [ ] Error rate compared with before the release
- [ ] Logs and error reports are arriving

Roll back when the error rate more than doubles, the main flow fails, pages slow by half or more, or any data looks wrong.
