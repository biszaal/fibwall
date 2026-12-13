# Fibwall

Fibwall is a pass-the-phone bluffing game for two people, or a hot seat of three to six. You sit either side of a wall — a book, a box, a cushion — each with something hidden. The phone is the referee: it decides who tells the truth and who fibs, suggests a cover, deals question cards, runs a clock, hides the calls until everyone has locked one, and keeps the score.

It works offline. There are no accounts, adverts, or purchases. Names and anything you type stay in memory for the game, then they go.

Bundle id / Android package: `com.biszaal.fibwall`.

## Run it

This is a development build, not Expo Go.

```bash
npm ci
npx expo start --dev-client
```

Build and install on a phone:

```bash
npx eas build --profile development --platform ios
npx eas build --profile development --platform android
```

`preview` is an internal build without the dev client. `production` is the store build. The iOS image pin is `macos-tahoe-26.6-xcode-27.1`. If EAS rejects that image, use the `xcode-26.6` image and note it in `docs/DECISIONS.md`.

## Checks

```bash
npm test
npx tsc --noEmit
npm run lint
npx expo-doctor
npx expo export --platform ios
npx expo export --platform android
```

`npm test` runs the game-logic suite and the content and dependency scripts.

## Edit the pack

The app reads `src/content/objects.json`, `interrogation.json`, and `fetch.json`. To change the words, edit the lists in `scripts/build-content.mjs`, then:

```bash
node scripts/build-content.mjs
npm test
```

Rules and the blocklist are in `src/content/RULES.md` and `src/content/blocklist.json`. British spelling. Every family needs at least five objects.

## Still to do on a real phone

- [ ] Hold-to-reveal actually hides the role at a real table
- [ ] A first Duel takes about 2–4 minutes
- [ ] The clock, haptics, and keep-awake behave on both phones
- [ ] Fib covers feel believable in a real room
- [ ] The share card posts to TikTok, Instagram Stories, and WhatsApp, and cancel returns cleanly
- [ ] It is more fun than playing with no phone
- [ ] iPad portrait, landscape, rotation mid-round, Split View, and Filming mode (see the full list)

The full device list is in `docs/DEVICE_TEST_CHECKLIST.md`. Store copy is in `docs/STORE_LISTING.md`. Decisions made while Bishal was away are in `docs/DECISIONS.md`.

Fill in `STORE_URL` in `src/share/links.ts` before submission. The privacy page is `site/privacy/index.html`; pushing a change to it on `main` republishes https://biszaal.github.io/fibwall/privacy/. The support page, `site/support/index.html`, publishes the same way to https://biszaal.github.io/fibwall/support/. Store submission is a separate, manual step.
