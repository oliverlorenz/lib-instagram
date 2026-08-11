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

### Browsing a hashtag

`HashtagService` extracts post/reel shortcodes from a hashtag's explore
page.

```typescript
import { BrowserService, HashtagService } from '@oliverlorenz/lib-instagram';

const browser = BrowserService.createInstance({ headless: false });
await browser.launch();

const hashtagService = HashtagService.createInstance(browser);
const posts = await hashtagService.getPostsOrFail('nature', { limit: 12 });

await browser.close();
```

**Hashtag pages require a logged-in session much more aggressively than
profile or post pages.** In testing, unauthenticated requests to hashtag
pages were inconsistently redirected to Instagram's login page — even for
popular, definitely-existing hashtags, and the gating got stricter after a
few requests in the same session. `getPosts`/`getPostsOrFail` throw
`HashtagLoginRequiredError` when this happens; log in with `SessionService`
(headed browser, same `userDataDir`) before calling this domain. This
matches the exact failure mode that motivated replacing
`lib-instaloader`'s API-based hashtag lookup in the first place.

### Listing a profile's story highlights

`StoryService.getHighlights` reads the title, ID, and cover image of each
highlight reel shown on a profile page — this works without being logged
in, the same as `ProfileService`.

```typescript
import { BrowserService, StoryService } from '@oliverlorenz/lib-instagram';

const browser = BrowserService.createInstance({ headless: true });
await browser.launch();

const storyService = StoryService.createInstance(browser);
const highlights = await storyService.getHighlightsOrFail('instagram');

await browser.close();
```

**Fetching actual story or highlight content (`getStories`) is not
implemented yet** — it always rejects with `StoryViewingNotSupportedError`.
Unlike every other domain in this library, Instagram serves *zero* story
content to an unauthenticated request (just a generic "log in to see this"
teaser), so there was no way to verify an authenticated story-viewer's DOM
structure well enough to implement extraction reliably. `getHighlights`
above is the one part of this domain that could be verified without a login
wall in the way.

### Browsing a location

`LocationService` extracts post/reel shortcodes from a location's explore
page. There's no location search/lookup here — the numeric location ID has
to come from Instagram directly (e.g. from a post's location tag).

```typescript
import { BrowserService, LocationService } from '@oliverlorenz/lib-instagram';

const browser = BrowserService.createInstance({ headless: false });
await browser.launch();

const locationService = LocationService.createInstance(browser);
const posts = await locationService.getPostsOrFail('212988663', { limit: 12 }); // New York City

await browser.close();
```

**Location pages require a logged-in session.** In testing, even popular
locations (New York City, London, Los Angeles) rendered a page shell with
zero posts and zero images when not logged in — no redirect or error, just
an empty grid. `getPosts` returns `undefined` in that case, same as for a
genuinely nonexistent location ID (also verified: invalid IDs render a
distinct "page couldn't load" state). Log in with `SessionService` first.
This matches `lib-instaloader`'s own experience with its location endpoint.
