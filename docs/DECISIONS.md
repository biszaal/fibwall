# Fibwall decisions

Written while Bishal is away, 30 Nov 2026. The Notion plan and the build brief agree. These are the calls made while building the MVP.

## Stack

- Expo **58.1.0**, React Native **0.88.1**, Reanimated **4.7.1**. Clockblind is on Expo 58.0.26. `npx expo install --check` asks for the 58.1 patch, so this repo follows that and keeps the same React Native and Reanimated pins.
- `babel-preset-expo` is a direct dependency so Jest can resolve it. It is nested under `expo` otherwise.
- Reanimated and the Worklets babel plugin are installed so a development build matches the sister app. The hold control uses `Pressable` and `requestAnimationFrame`. The timing rule itself is a pure function with tests.
- Development builds, not Expo Go. `expo-dev-client` is installed. EAS profiles: `development`, `preview`, `production`.
- iOS image is `macos-tahoe-26.6-xcode-27.1` on every profile. If EAS rejects that image, switch it to the `xcode-26.6` image and note the date here.
- Light theme only. The paper-and-ink screens stay readable, and a dark theme can wait. Tablets are supported; the column stays at 520 points so a large screen still reads as a phone passed around a table.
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

- `STORE_URL` and `PRIVACY_POLICY_URL` in `src/share/links.ts` are empty until Bishal has real pages. An empty store link is omitted from the card. Settings shows an in-app privacy note instead of a dead link.
- Share-card type does not scale. The PNG is a fixed 1080×1920 bitmap. On-screen type does scale.
- PostHog is not installed. `src/analytics` allowlists the events from the brief and no-ops while `ANALYTICS_ENABLED` is false. Names and typed text are not properties.
- Do not put the banned television-segment name, “Lie Detector”, or “TikTok” in the app name, the icon, or the store title. The content checker rejects those phrases.

## Content

- The app reads `src/content/*.json`, each with `"locale": "en-GB"`, so another language can be a second file later.
- Edit `scripts/build-content.mjs` and run `node scripts/build-content.mjs`. Then `npm test`.
- The word “lighter” is not blocked on its own, because a fetch card says “lighter than a mug”. A cigarette lighter is blocked as a phrase. “A rolling pin” was renamed to “a short wooden roller” so the word “pin” can stay blocked.
