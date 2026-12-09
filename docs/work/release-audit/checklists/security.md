# Security checklist

Start by asking, for each changed feature: how would I misuse this? Who could pretend to be someone else, change data they shouldn't, read data they shouldn't, or knock it over?

## All projects

- [ ] No secrets in the repo or its history: keys, tokens, passwords, service-account files
- [ ] Secrets come from the environment or a secret store, and aren't logged
- [ ] The package manager's audit is clean, or each remaining advisory is understood
- [ ] New dependencies are ones the project needs, from maintained sources; install scripts reviewed
- [ ] Files and input from outside are parsed defensively: size limits, type checks, no path built from raw input
- [ ] Destructive operations (delete, overwrite, migrate) can't be pointed at an unintended path or record

## Web and API

- [ ] Every external input is validated at the boundary, on the server
- [ ] Client-side checks are never the only check
- [ ] Every endpoint and data read enforces who may call it: authentication, then authorisation per record
- [ ] Queries are parameterised; no user input concatenated into a query, command or template
- [ ] Output is escaped by the framework; no raw HTML insertion or `eval` on user-supplied data
- [ ] Sessions use httpOnly, secure, sameSite cookies; auth tokens aren't kept in localStorage
- [ ] Security headers are set: CSP, HSTS, X-Content-Type-Options, frame protection
- [ ] CORS allows only the origins that need it
- [ ] Uploads: type and size limits, stored outside the web root, served with safe content types
- [ ] Server-side fetches of user-supplied URLs are restricted (no internal addresses)
- [ ] Rate limits on sign-in, sign-up, password reset and anything costly
- [ ] Errors shown to users carry no stack traces or internal detail
- [ ] Security-relevant events are logged, without sensitive values

## Personal data

- [ ] Each personal field has a stated purpose; nothing is collected "in case"
- [ ] Personal data stays out of logs, analytics and error reports
- [ ] There is a working way to export and delete one person's data
- [ ] Sharing personal data with a third party (analytics, email, AI vendor) is deliberate and disclosed

## Firebase (if used)

- [ ] Firestore and Storage rules deny by default; each allow names who and which documents
- [ ] Rules are tested in the emulator, including a signed-out user and a signed-in user reading someone else's data
- [ ] No rule relies on a field the client can write to grant itself access
- [ ] Privileged work runs in Cloud Functions or a server with the Admin SDK, never in the client
- [ ] Callable and HTTP functions check auth and validate input themselves
- [ ] App Check is on for the products that support it
- [ ] The web API key is restricted to the app's domains and needed APIs; service-account keys are not in the client or repo

## AI features (if used)

- [ ] Model output is treated as untrusted input: never passed to a query, shell, file path or raw HTML unchecked
- [ ] Untrusted text in a prompt (user messages, fetched pages, files) can't trigger privileged actions
- [ ] Secrets and other users' data stay out of prompts
