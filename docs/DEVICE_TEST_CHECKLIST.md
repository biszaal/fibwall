# Device test checklist

These need a real iPhone and a real Android phone with a development build. They cannot be confirmed from the unit tests.

Build:

```bash
npx eas build --profile development --platform ios
npx eas build --profile development --platform android
```

Play a duel with two people who have not seen the app. Then a hot seat of three, and one of six if you can.

## Secrets

- [ ] The pass screen and hold-to-reveal actually stop the other person seeing a role or a call at the table.
- [ ] Hide, the Android back button, and sending the app to the app switcher all cover a secret and ask for the hold again.
- [ ] A verdict stays hidden until every asker has locked one.
- [ ] Names are gone after Leave, and they are not still there after the app is closed and opened.

## First play

- [ ] Two people can finish a duel without being talked through it.
- [ ] A duel round takes about 2 to 4 minutes.
- [ ] Hot seat with 3 players and with 6 players moves the seat in order.
- [ ] Endless mode can be ended from the scoreboard. A game of 3, 5, or 7 stops on its own.

## Clock and phone

- [ ] The clock matches 30, 60, 90, and 120 seconds, and Off shows no clock.
- [ ] The last ten seconds tick on the haptic motor, and Time is obvious at zero.
- [ ] Haptics off stays quiet.
- [ ] The screen stays awake through a round.
- [ ] Backgrounding the app during questions pauses the clock. Coming back continues it.
- [ ] Aeroplane mode: a whole game still works.

## Content

- [ ] Fib covers feel believable with real objects in a real room.
- [ ] Fetch cards are followable, and “Can’t find one, draw again” gives a different card.
- [ ] Nothing in a round asks anyone to fetch or handle anything unsafe.

## Share

- [ ] The round card and the final-scores card are a crisp 9:16 image.
- [ ] Each posts cleanly to TikTok, Instagram Stories, and WhatsApp.
- [ ] Cancelling the share sheet returns to the game with no error, and a second share still works.
- [ ] The temp image is not left in Photos.

## Accessibility and layout

- [ ] Large text does not break the setup, the hold button, or the clock.
- [ ] The hold control and the main buttons have a VoiceOver / TalkBack label.
- [ ] A tablet is not a stretched phone. Home and setup use two columns when the window is wide.

## iPad and Android tablet

- [ ] iPhone and a small Android phone stay in portrait, even if you turn them.
- [ ] iPad portrait and landscape both lay out. An Android tablet rotates as well.
- [ ] Turning the iPad mid-round does not show a secret, drop the score, or restart the round.
- [ ] Split View and Slide Over reflow. A narrow split goes back to one column. Widening it brings the second column back.
- [ ] An iPad laid flat can be turned toward either player, including upside down.
- [ ] Filming mode hides the extra header on the reveal and the final score, enlarges the type, and letterboxes to 9:16. It does not ask for the camera.
- [ ] The reveal and the final score stay up until you tap. They are readable on a screen recording and from a second phone filming both players. The caption, the right-hand buttons, and the top of the frame do not cover the result.
- [ ] Share result opens the share sheet on iOS and on Android. Cancel returns cleanly. If the image sheet cannot open, the result is offered as plain text.

## The real question

- [ ] After a few rounds, is this more fun than playing with no phone? That is the test the app is for.
