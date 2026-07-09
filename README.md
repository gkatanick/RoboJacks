# RoboJack's

A browser Blackjack game where you play against RoboJack, a robot dealer. It started as a JavaScript API demo: every card is dealt live from the Deck of Cards API, so the deck is really shuffled server-side and drawn one card at a time.

Built with JavaScript and jQuery. Card data and images come from the [Deck of Cards API](https://deckofcardsapi.com/); the robot and player avatars come from [Dicebear](https://www.dicebear.com/). There is no build step.

## Quick start

Open `index.html` in a browser. It needs an internet connection, since it calls the Deck of Cards API for the deck and card images.

If you prefer a local server:

```bash
npx http-server -p 8081
# then open http://localhost:8081
```

## How to play

1. Click **New Game** to deal. You get two cards face up; RoboJack shows one card and keeps one face down.
2. Get as close to 21 as you can without going over.
3. **Hit** draws another card. **Hold** ends your turn.
4. A 21 on the deal wins immediately. Going over 21 is a bust and loses.
5. When you hold, RoboJack draws until reaching 17 or more, then the hands are compared. Ties go to you.

## How it works

Game state lives in a handful of module-level variables: the player and dealer hands, the current `deck_id`, and the running counts. Each action makes a jQuery `$.getJSON` call to the Deck of Cards API. The shared `deck_id` means every draw comes from the same shuffled deck until it runs low, at which point the game requests a fresh one. The card images shown on the table are the API's own PNGs, so no card art ships with this repo.

```
index.html          the table, layout, and styles
game.js             game logic and Deck of Cards API calls
tests/game.spec.ts  Playwright end-to-end tests (API mocked)
```

## Tests

The game has a Playwright end-to-end suite (14 tests) that drives a real browser:

```bash
npx playwright test
```

The suite mocks the Deck of Cards API so the hands are deterministic, which makes otherwise random outcomes testable. It covers: dealing two player cards and one dealer up card, the player hand total, an instant blackjack, busting on a hit, hitting without busting, holding while the dealer draws to 17, win/loss/tie resolution, keeping the dealer hole card hidden until the round ends, starting a fresh round off the same deck, and the absence of console errors. One test also asserts the card back and avatars load from their current https endpoints rather than the original dead and insecure URLs.

## Roadmap

- Soft-ace handling, so an ace counts as 1 or 11 based on the whole hand rather than the current simplified rule
- Betting with a chip balance carried across rounds
- Split and double-down actions
- Bundle jQuery and a card-back image locally so the table still renders if a CDN is unavailable
- Keyboard and screen-reader accessibility

## Credits

- Deck and card images: [Deck of Cards API](https://deckofcardsapi.com/)
- Avatars: [Dicebear](https://www.dicebear.com/) (Bottts, by Pablo Stanley)
- Originally built with guidance from Professor Landon Kearns

## License

RoboJack's is released under the MIT License. See [LICENSE](LICENSE).
