# lib-instagram

TypeScript library for browsing and downloading Instagram profiles, posts, stories, and hashtags, driven by a real browser via [Playwright](https://playwright.dev/). Replaces [`@oliverlorenz/lib-instaloader`](https://github.com/oliverlorenz/lib-instaloader), which drives a Python `instaloader` subprocess.

## Installation

To install lib-instagram, use npm:

```bash
npm install @oliverlorenz/lib-instagram
npx playwright install chromium
```

## Usage

```typescript
import { BrowserService } from '@oliverlorenz/lib-instagram';

const browser = BrowserService.createInstance({ headless: true });
await browser.launch();

const page = await browser.openPageOrFail();
await browser.navigateOrFail(page, 'https://www.instagram.com/');

await browser.close();
```
