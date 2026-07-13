import { test, expect, Page } from '@playwright/test';

// 1x1 transparent PNG so stubbed card/back images resolve without hitting the network.
const PNG = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==',
  'base64'
);

// Deterministic Deck of Cards API mock.
//   deal   - 4 card codes for the initial "new deck" deal (player0, player1, dealer0, dealer1)
//   deal2  - 4 card codes for a subsequent newGame() deal off the same deck (optional)
//   draws  - queue of single card codes returned for count=1 draws (hit / dealer)
//   remaining - value reported by the API (controls newGame's new-deck-vs-same-deck branch)
async function mockDeck(
  page: Page,
  opts: { deal: string[]; deal2?: string[]; draws?: string[]; remaining?: number }
) {
  const draws = [...(opts.draws ?? [])];
  const remaining = opts.remaining ?? 48;
  let drawIdx = 0;
  await page.route('**/deckofcardsapi.com/api/deck/**', async route => {
    const url = route.request().url();
    const cards = (codes: string[]) => codes.map(code => ({ code }));
    if (url.includes('/deck/new/')) {
      await route.fulfill({ json: { success: true, deck_id: 'testdeck', cards: cards(opts.deal), remaining } });
    } else if (url.includes('count=4')) {
      await route.fulfill({ json: { success: true, deck_id: 'testdeck', cards: cards(opts.deal2 ?? opts.deal), remaining } });
    } else {
      const code = draws[drawIdx++] ?? 'XX';
      await route.fulfill({ json: { success: true, cards: cards([code]), remaining } });
    }
  });
}

test.describe('RoboJacks Blackjack', () => {
  test.beforeEach(async ({ page }) => {
    // Keep image/avatar loads off the network so tests are fast and hermetic.
    await page.route('**/deckofcardsapi.com/static/img/**', r =>
      r.fulfill({ status: 200, contentType: 'image/png', body: PNG }));
    await page.route('**/api.dicebear.com/**', r =>
      r.fulfill({ status: 200, contentType: 'image/svg+xml', body: '<svg xmlns="http://www.w3.org/2000/svg"/>' }));
    await page.goto('/');
  });

  test('loads the table with title and a New Game button', async ({ page }) => {
    await expect(page).toHaveTitle("RoboJack's");
    await expect(page.locator('h1')).toContainText("RoboJack's");
    await expect(page.locator('button:has-text("New Game")')).toBeVisible();
  });

  test('uses live-equivalent assets, not the dead/insecure originals', async ({ page }) => {
    // Card back is now served from the Deck of Cards API over https, not the old http blog hotlink.
    await expect(page.locator('#cardback')).toHaveAttribute('src', /^https:\/\/deckofcardsapi\.com\/static\/img\/back\.png$/);
    // Avatars use Dicebear's current API host.
    for (const src of await page.locator('header img').evaluateAll(els => els.map(e => e.getAttribute('src')))) {
      expect(src).toMatch(/^https:\/\/api\.dicebear\.com\//);
    }
  });

  test('New Game deals two player cards and one dealer card', async ({ page }) => {
    await mockDeck(page, { deal: ['9H', '8S', 'KD', '5C'] });
    await page.click('button:has-text("New Game")');
    await expect(page.locator('.hand img')).toHaveCount(2);
    // table holds the face-down back plus the dealer's one up card
    await expect(page.locator('.table img')).toHaveCount(2);
    await expect(page.locator('button:has-text("Hit")')).toBeVisible();
    await expect(page.locator('button:has-text("Hold")')).toBeVisible();
    await expect(page.locator('#b')).toBeDisabled();
  });

  test('shows the player hand total', async ({ page }) => {
    await mockDeck(page, { deal: ['9H', '8S', 'KD', '5C'] });
    await page.click('button:has-text("New Game")');
    await expect(page.locator('.hand h6')).toHaveText('Count:17');
  });

  test('a blackjack on the deal wins immediately', async ({ page }) => {
    await mockDeck(page, { deal: ['AS', 'KD', '7H', '7C'] });
    await page.click('button:has-text("New Game")');
    await expect(page.locator('header')).toContainText('Congrats! You beat RoboJack!');
  });

  test('hitting into a bust loses', async ({ page }) => {
    await mockDeck(page, { deal: ['KS', '9D', '7H', '7C'], draws: ['5S'] });
    await page.click('button:has-text("New Game")');
    await page.click('button:has-text("Hit")');
    await expect(page.locator('header')).toContainText('You lost to RoboJack.');
  });

  test('hitting without busting keeps the game going and updates the count', async ({ page }) => {
    await mockDeck(page, { deal: ['5H', '6S', 'KD', '5C'], draws: ['4D'] });
    await page.click('button:has-text("New Game")');
    await page.click('button:has-text("Hit")');
    await expect(page.locator('.hand h6')).toHaveText('Count:15');
    await expect(page.locator('.hand img')).toHaveCount(3);
    await expect(page.locator('header')).not.toContainText('Congrats');
    await expect(page.locator('header')).not.toContainText('You lost');
    await expect(page.locator('button:has-text("Hit")')).toBeVisible();
  });

  test('holding lets the dealer draw to 17+, and a higher player total wins', async ({ page }) => {
    await mockDeck(page, { deal: ['KS', '9D', 'KH', '6C'], draws: ['2S'] });
    await page.click('button:has-text("New Game")');
    await page.click('button:has-text("Hold")');
    await expect(page.locator('header')).toContainText('Congrats! You beat RoboJack!');
  });

  test('holding against a stronger dealer hand loses', async ({ page }) => {
    await mockDeck(page, { deal: ['KS', '7D', 'KH', '9C'] });
    await page.click('button:has-text("New Game")');
    await page.click('button:has-text("Hold")');
    await expect(page.locator('header')).toContainText('You lost to RoboJack.');
  });

  test("keeps the dealer hole card hidden until the game ends", async ({ page }) => {
    await mockDeck(page, { deal: ['KS', '7D', 'KH', '9C'] });
    await page.click('button:has-text("New Game")');
    // during play the back is still shown
    await expect(page.locator('#cardback')).toHaveAttribute('src', /back\.png$/);
    await page.click('button:has-text("Hold")');
    await expect(page.locator('header')).toContainText('You lost to RoboJack.');
    // once resolved, the hole card (9C) is revealed
    await expect(page.locator('#cardback')).toHaveAttribute('src', /\/9C\.png$/);
  });

  test('game over re-enables New Game and clears the Hit/Hold buttons', async ({ page }) => {
    await mockDeck(page, { deal: ['AS', 'KD', '7H', '7C'] });
    await page.click('button:has-text("New Game")');
    await expect(page.locator('header')).toContainText('Congrats');
    await expect(page.locator('#b')).toBeEnabled();
    await expect(page.locator('button:has-text("Hit")')).toHaveCount(0);
    await expect(page.locator('button:has-text("Hold")')).toHaveCount(0);
  });

  test('New Game after a finished round deals a fresh hand', async ({ page }) => {
    await mockDeck(page, {
      deal: ['AS', 'KD', '7H', '7C'],       // first round: instant blackjack win
      deal2: ['9H', '8S', 'KD', '5C'],      // second round dealt off the same deck
    });
    await page.click('button:has-text("New Game")');
    await expect(page.locator('header')).toContainText('Congrats');
    await page.click('#b'); // now wired to newGame()
    await expect(page.locator('.hand img')).toHaveCount(2);
    await expect(page.locator('.hand h6')).toHaveText('Count:17');
    await expect(page.locator('header')).not.toContainText('Congrats');
  });

  test('no console errors on load', async ({ page }) => {
    const errors: string[] = [];
    page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
    await page.goto('/');
    await page.waitForTimeout(500);
    expect(errors.filter(e => !e.includes('favicon'))).toHaveLength(0);
  });

  test('no console errors through a deal and a hit', async ({ page }) => {
    const errors: string[] = [];
    page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
    await mockDeck(page, { deal: ['5H', '6S', 'KD', '5C'], draws: ['4D'] });
    await page.click('button:has-text("New Game")');
    await page.click('button:has-text("Hit")');
    await page.waitForTimeout(300);
    expect(errors.filter(e => !e.includes('favicon') && !e.includes('404'))).toHaveLength(0);
  });
});

test.describe('Mobile layout', () => {
  test.use({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 3 });

  test('no horizontal overflow and the panels stack on a phone', async ({ page }) => {
    await page.goto('/');
    const overflow = await page.evaluate(() => document.body.scrollWidth > window.innerWidth + 1);
    expect(overflow).toBe(false);
    const t = await page.locator('.table').boundingBox();
    const h = await page.locator('.hand').boundingBox();
    expect(h!.y).toBeGreaterThan(t!.y + t!.height - 5); // hand sits below the table, not beside it
  });
});
