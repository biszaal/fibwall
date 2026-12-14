# Fibwall decisions

Written while Bishal is away, 30 Nov 2026. The Notion plan and the build brief agree. These are the calls made while building the MVP.

## Stack

- Expo **58.1.0**, React Native **0.88.1**, Reanimated **4.7.1**. Clockblind is on Expo 58.0.26. `npx expo install --check` asks for the 58.1 patch, so this repo follows that and keeps the same React Native and Reanimated pins.
- `babel-preset-expo` is a direct dependency so Jest can resolve it. It is nested under `expo` otherwise.
- Reanimated and the Worklets babel plugin are installed so a development build matches the sister app. The hold control uses `Pressable` and `requestAnimationFrame`. The timing rule itself is a pure function with tests.
- Development builds, not Expo Go. `expo-dev-client` is installed. EAS profiles: `development`, `preview`, `production`.
- iOS image is `macos-tahoe-26.6-xcode-27.1` on every profile. If EAS rejects that image, switch it to the `xcode-26.6` image and note the date here.
- Light theme only. The paper-and-ink screens stay readable, and a dark theme can wait. Tablet layout is described under 10 Dec 2026.
- No sound. The brief does not ask for it, and an audio module is out of bounds.

## Game

- Hot seat, fetch cards, the bonus point, and endless mode are in. The acceptance tests require them, and cutting them would fail the brief.
- Each asker is scored on their own. A correct call is +1 to that asker. A fib they believe is +1 to the hider. Naming the real object is +1 to that asker. In a hot seat, three believers means three points to the hider.
- Duel: each player judges the other. Hot seat: everyone except the hider judges that one person. One call each.
- The hot seat moves in list order and wraps.
- A hider taps the real object from the pack. That is how the three cover suggestions stay in the same family. Nothing is typed unless they choose to jot a claim. A typed claim is capped at 80 characters, kept in memory, and shown on a share card only if they share.
- Picking a suggested cover clears a typed claim, so the card does not keep a note they abandoned.
- A truth round’s card says the player told the truth. A fib says “got away with it” when at least one asker believed it, and “got caught” when nobody did.
- You can end a finite game early from the scoreboard. Endless mode ends only from that button.
- The question pack is one shared deck for the whole game. A card is not dealt again until the pack has been used. Separately, each player may draw at most three cards in a round.
- Fetch cards work the same way. “Can’t find one, draw again” puts the current card aside.
- Battery objects such as a torch, a remote, or a calculator are in the pack. Anything that has to be plugged in is not.

## Secrets

- Roles, covers, the real object, typed claims, and verdicts are not route params and are not in the shared snapshot until the reveal.
- Every secret step is a pass screen, then hold-to-reveal. Hide sends it back to the pass screen.
- If the app is not active (background or the app switcher), the secret step remounts at the pass screen. A notification shade does this too. That is the safer call.
- The interrogation clock pauses while the app is not active, and resumes with the time that was left.
- The screen stays awake for the whole play session, not only during the clock. A pass-the-phone game dies if the screen sleeps between players.
- Names and typed claims are not written to AsyncStorage. The haptics toggle and the last setup options are. Leaving a game drops the names and the score.

## Share, privacy, analytics

- `STORE_URL` in `src/share/links.ts` is empty until the store listing exists; an empty store link is omitted from the card. `PRIVACY_POLICY_URL` points at https://biszaal.github.io/fibwall/privacy/, published from `site/` by GitHub Pages (11 Dec 2026). The support page for the store listing is https://biszaal.github.io/fibwall/support/ (13 Dec 2026); both pages give biszaalgames@gmail.com as the contact. Only `site/` is published, so the notes in `docs/` stay out of the website.
- Share-card type does not scale. The PNG is a fixed 1080×1920 bitmap. On-screen type does scale.
- PostHog is not installed. `src/analytics` allowlists the events from the brief and no-ops while `ANALYTICS_ENABLED` is false. Names and typed text are not properties.
- Do not put the banned television-segment name, “Lie Detector”, or “TikTok” in the app name, the icon, or the store title. The content checker rejects those phrases.

## Content

- The app reads `src/content/*.json`, each with `"locale": "en-GB"`, so another language can be a second file later.
- Edit `scripts/build-content.mjs` and run `node scripts/build-content.mjs`. Then `npm test`.
- The word “lighter” is not blocked on its own, because a fetch card says “lighter than a mug”. A cigarette lighter is blocked as a phrase. “A rolling pin” was renamed to “a short wooden roller” so the word “pin” can stay blocked.

## Tablet, filming, and sharing (10 Dec 2026)

- `ios.supportsTablet` stays true. `ios.requireFullScreen` is false so iPad Split View and Slide Over can resize the window. The layout uses `useWindowDimensions`, so a narrower split reflows.
- Phones stay portrait. `app.json` orientation is `default` so a tablet is allowed to rotate, and `expo-screen-orientation` locks a phone to `PORTRAIT_UP` at runtime. A tablet, including an Android tablet whose shorter side is at least 600 points, is locked to `ALL`, which includes upside down.
- The iPad is not drawn as two upside-down halves. A secret on one half would face the other player. Landscape is the wide layout: home and setup use two columns from 768 points, secret screens stay one column, and the person whose turn it is turns the iPad toward themselves. That is the face-to-face setup without showing both secrets at once.
- Breakpoints are compact under 768, regular from 768, expanded from 1024. The centred column is 520, 720, or 960 points. Type scale is 1, 1.2, and 1.35 from the width. Touch targets are 44, 52, and 64 points, and nothing is under 44. From 14 Dec 2026 a short window can take the lower step; see below.
- Only Filming mode keeps clear of the TikTok overlay zones (top 8%, right 15%, bottom 20% of the frame). Normal play uses the device safe area with at least 16 points of padding on both sides. Bishal decided this on 12 Dec 2026 after the first TestFlight build: reserving the zones all the time left the home screen, reveal and final score off-centre and half-empty, and the home intro spilled under the status bar.
- Filming mode, in Settings, hides the round header on the reveal and the final score, enlarges the type (at least 1.45×), and letterboxes a 9:16 frame inside those overlay zones. It does not open the camera or record. No new permissions.
- The reveal and the final score stay on screen until someone taps. They do not advance on a timer.
- Share result still captures a 1080×1920 PNG with `react-native-view-shot` and `expo-sharing`, and deletes the file afterwards. If the image sheet is unavailable, the same result is offered as plain text through the system share sheet. Cancel does not fall through to text.
- `result_shared` `{card, method}` and `filming_mode_toggled` `{enabled}` are allowlisted on the existing analytics wrapper. The wrapper still no-ops. Session replay and autocapture stay off, and `posthog-react-native` is still not installed.
- The first-run clock stays 90 seconds and the round count stays 5, as in the original brief. A filmed round can be set to 30 or 60 seconds. Bishal can change the default if a short clock should be the one new players see.

## Short landscape type (14 Dec 2026)

- The width steps stay 1, 1.2, and 1.35. Passing the window height takes the lower of that and a height step: 1.2 below 744 points, and 1.35 from 744. The height step does not fall to 1, because a phone in landscape is shorter than a 7-inch tablet and is already at 1 or 1.2 from its width.
- 744 points is an iPad mini in landscape, so an iPad keeps its width scale. A 10-inch tablet is about 800 points tall on its side (1280×800), and an iPad 10.2-inch is 810, so those keep the width scale too. Phones in portrait and landscape are unchanged.
- A 7-inch tablet in landscape is about 1097×617. Width alone used 1.35, which pushed the player name to the top of the reveal card and cut off "Tap to go on". That window now uses 1.2. The card gives each line a fixed line height, uses slightly tighter padding only when the height has lowered the scale, and scrolls if the column is still too short.
