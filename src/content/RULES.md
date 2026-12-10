# Content rules

Fibwall asks people to fetch a real object and do small things with it at the table. The pack stays inside these rules. `scripts/validate-content.mjs` checks the JSON against `blocklist.json`.

## Allowed

- Ordinary household objects a person can hold in one hand.
- British spelling (`en-GB`).
- Cover suggestions from the same “sounds like / feels like” family, so a fib is believable.

## Not allowed

- Anything sharp, hot, glass, or easy to shatter.
- Anything electrical that has to be plugged in.
- Food to eat, or drinks to drink.
- Medicines, vitamins, or cleaning chemicals.
- Pets, babies, or children as the subject of a card.
- A task that asks anyone to eat, drink, smell something, leave the room, or throw an object.
- Profanity, slurs, or sexual terms.
- The names of other lie-themed products, and the word TikTok, in the pack, the app name, or the icon.

Question cards stay at the table: tap, shake, describe, read, or mime. They do not send anyone out of the room.

## Adding a card

1. Edit `scripts/build-content.mjs`.
2. Run `node scripts/build-content.mjs`.
3. Run `npm test`.

Every object family needs at least five members, so three cover suggestions are always possible. Do not duplicate a name.
