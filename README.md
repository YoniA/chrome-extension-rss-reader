# Quiet RSS

A minimal, dark RSS and Atom reader for Chrome. All source code is included; no build, npm install, account, external fonts, or hosted service is required.

## Install locally

1. Extract the ZIP to a permanent folder on your computer.
2. Open `chrome://extensions` in Chrome.
3. Turn on **Developer mode** (top right).
4. Click **Load unpacked** and select the **quiet-rss** folder containing `manifest.json`.
5. Open Chrome's extensions menu (the puzzle piece), pin **Quiet RSS**, and click its icon.
6. Choose **Add a feed**, paste a blog's RSS or Atom feed URL, and click **Subscribe**.

Keep the extracted folder in place. Chrome loads the extension from that folder. No Chrome Web Store publishing is needed.

## Daily use

- Clicking the toolbar icon opens the reader in a tab.
- Feeds are checked roughly every 30 minutes while Chrome is running, and on Chrome startup. Sleeping computers or a closed browser cannot collect posts; refresh on return.
- The toolbar badge shows the total unread count.
- The initial subscription adds up to 200 posts currently supplied by the blog, marked unread. Use **Mark shown as read** to clear the initial backlog.
- Click an article title to open the original blog post and mark it read. You can also toggle read status manually.
- Select a blog in the sidebar, switch between unread/all posts, or search titles and excerpts.
- **Mark shown as read** applies only to the current feed/filter/search results.
- Use **Refresh** for an immediate check. A feed marked `!` failed its latest check; select it for the reason. Existing posts remain available.
- Remove a feed with its `×` button. Confirmation is required; its locally saved posts are removed too.

## Feed URLs

Paste the actual RSS/Atom XML address, not the blog homepage. Look for an RSS or Subscribe link on the blog. Some common paths are `/feed`, `/feed.xml`, `/rss.xml`, and `/atom.xml`, but the correct path depends on the blog. Homepage autodiscovery is not included. Blogs without feeds cannot be subscribed to.

Supports RSS 2.0, Atom, and basic RSS 1.0/RDF. Excerpts are displayed as plain text. Images and embedded HTML do not load. Public feeds only; requests omit cookies and embedded URL credentials are rejected. Some publishers block automated requests.

## Privacy and permissions

All subscriptions, posts and read status are kept in Chrome's local extension storage. There is no cloud sync, analytics, tracking, backend, or account. Requests go directly to the blogs you subscribe to, which can see your network address as with normal browsing. Opening a post visits that publisher's website.

Chrome requests HTTP/HTTPS site access so the extension can fetch feeds from any blog. It has no content scripts and does not inspect your open tabs or browsing history. Restricting its site access in Chrome can prevent background feed fetching. The other permissions are:

- `storage`: keep subscriptions and read status.
- `unlimitedStorage`: allow the local article cache to exceed Chrome's default quota.
- `alarms`: schedule periodic feed checks.
- `offscreen`: parse feed XML with Chrome's DOM parser while the reader is closed.

## Limits and persistence

Requires Chrome 116 or later. Up to 50 subscriptions; up to 500 cached posts per feed, with the oldest discarded. Each response is limited to 3 MB and 200 entries. This is a reading inbox, not a permanent archive. Posts that appear and disappear from a publisher's feed between checks may be missed. Read status survives page reloads and browser restarts. Uninstalling the extension deletes its storage; there is no backup/export feature in this version.

## Files

`manifest.json` configures Chrome. `background.js` handles fetching, storage, alarms and badge counts. `offscreen.html`, `offscreen.js`, and `parser.js` parse XML. `reader.html`, `reader.css`, and `reader.js` provide the interface. `icon*.png` are bundled icons. No runtime dependencies.

## Validation

All JavaScript files passed syntax checks. Background behavior passed a mocked Chrome API integration test covering subscription, duplicate prevention, read-state persistence across refresh, unread badges, network-failure retention, mark-all, feed removal, URL protocol validation, and alarm scheduling. Full browser integration and visual verification could not be completed in the build environment because the Chromium download failed. RSS/Atom parsing therefore still needs live-browser verification.
