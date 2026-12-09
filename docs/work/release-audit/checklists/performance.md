# Performance checklist

Measure first. Report a number and where it came from; don't flag code as slow on instinct.

## Targets (web, at the 75th percentile on mobile)

- Largest Contentful Paint: 2.5 s or less
- Interaction to Next Paint: 200 ms or less
- Cumulative Layout Shift: 0.1 or less

## Loading

- [ ] Lighthouse or equivalent was run on the changed pages; scores and the three metrics are recorded
- [ ] The main bundle didn't grow without a reason; large dependencies are justified or lazy-loaded
- [ ] Routes and heavy components that aren't needed at first paint are loaded on demand
- [ ] Images are sized for their slot, in a modern format, with width and height set; below-the-fold images lazy-load
- [ ] Fonts don't block text from showing
- [ ] Static assets are cached with long lifetimes and content-hashed names

## Runtime

- [ ] No layout shift from late-loading images, ads, embeds or injected banners
- [ ] Long lists are paginated or virtualised
- [ ] Expensive work isn't repeated on every render, keystroke or scroll event
- [ ] Listeners, timers and subscriptions are cleaned up when a view goes away

## Data

- [ ] No query-per-item loops (N+1); related data is fetched together
- [ ] Queries are limited and paginated; nothing reads a whole collection to show a few rows
- [ ] Queries that filter or sort have the indexes they need
- [ ] With a pay-per-read database such as Firestore: listeners are scoped narrowly and detached when unused, and read counts for the main screens are known

## Reporting

For each finding give the measurement, the page or query, and the expected gain. Leave out anything you can't measure.

## When fixing

Change one thing, then measure again the same way as the baseline. Keep the change only if the gain is larger than the run-to-run noise and the tests are still green. No measurable change means revert it. Note every attempt, kept or reverted, with its numbers, so a dead idea isn't tried twice.
