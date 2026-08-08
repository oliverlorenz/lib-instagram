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
import { BrowserService, SessionService } from '@oliverlorenz/lib-instagram';

const browser = BrowserService.createInstance({ headless: true });
await browser.launch();

const page = await browser.openPageOrFail();
await browser.navigateOrFail(page, 'https://www.instagram.com/');

await browser.close();
```

### Logging in

Instagram's post/profile data requires an authenticated session. Rather than
scripting credential entry (which looks more automated and is more likely to
trip Instagram's bot detection), `SessionService` opens a **headed** browser
window backed by a persistent context and waits for you to log in manually —
solving any 2FA/checkpoint challenge yourself, exactly as a real user would.
Once logged in, the session is retained automatically in the context's
`userDataDir` and survives across separate invocations — no session file to
manage.

```typescript
import { BrowserService, SessionService } from '@oliverlorenz/lib-instagram';

const browser = BrowserService.createInstance({ headless: false });
await browser.launch();

const session = SessionService.createInstance(browser);
await session.loginOrFail(); // waits for you to log in in the opened window

await browser.close();
```

On later runs, reuse the same `userDataDir` and `session.isLoggedIn()` will
return `true` without prompting again.

### Reading a profile

`ProfileService` reads a profile's basic metadata and the shortcodes of its
first page of posts from the rendered profile page — public profiles work
without being logged in.

```typescript
import { BrowserService, ProfileService } from '@oliverlorenz/lib-instagram';

const browser = BrowserService.createInstance({ headless: true });
await browser.launch();

const profileService = ProfileService.createInstance(browser);
const profile = await profileService.getProfileOrFail('instagram');
const posts = await profileService.getPostsOrFail('instagram', { limit: 12 });

await browser.close();
```

`followers`/`followees`/`mediacount` are parsed from Instagram's
human-readable counts (e.g. `"686M"`), so they're approximate for large
accounts. `getPosts` only returns the first page Instagram renders without
scrolling — further pagination isn't implemented yet.

### Downloading a post

`PostService` downloads a post's image media (single image or every item of
a carousel) given its shortcode — the same shortcode `ProfileService.getPosts`
returns.

```typescript
import { BrowserService, PostService } from '@oliverlorenz/lib-instagram';

const browser = BrowserService.createInstance({ headless: true });
await browser.launch();

const postService = PostService.createInstance(browser);
const filePaths = await postService.downloadPostOrFail('CxShortcode123', './downloads');

await browser.close();
```

**Video posts (reels and video posts) are not downloadable yet** —
`downloadPost` throws `PostVideoDownloadNotSupportedError` for them.
Instagram serves video as signed, byte-range-chunked CDN requests assembled
client-side via the Media Source Extensions API, not a single fetchable file
URL, and the underlying CDN URLs return `403` when requested outside the
browser session that discovered them. Downloading video reliably needs
either full in-browser playback capture or reconstructing the adaptive
stream, which is meaningfully more involved than image download — tracked
as a follow-up rather than bundled in here.
