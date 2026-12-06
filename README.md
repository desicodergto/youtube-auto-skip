# YouTube Auto Skip

[![Version](https://img.shields.io/badge/version-0.3.0-2563eb.svg)](manifest.json)
[![Manifest](https://img.shields.io/badge/Chrome-Manifest%20V3-34a853.svg)](manifest.json)

A lightweight Chrome Manifest V3 extension that clicks YouTube's available skip-ad control and, when explicitly enabled, an unambiguous Next or survey-entry control. It does not bypass unskippable ads or submit survey answers. Settings and action counts are stored locally with `chrome.storage.local`.

## Project information

- **Version:** `0.3.0`
- **Author:** Kumar
- **License:** [MIT](LICENSE)
- **Package:** `youtube-auto-skip`

## Features

- Automatically attempts to click a visible, enabled skip-ad control in the player.
- Optionally clicks a visible, unambiguous Next video control. This is off by default.
- Optionally opens a clearly labeled survey-entry control. This is off by default and does not select or submit survey answers.
- Toggles the extension and ad skipping separately from the popup.
- Shows whether the content script is waiting, paused, or has sent a click.
- Keeps local counts of automatic click attempts and preferences.
- Re-scans when YouTube changes its page and on a short interval.

## Requirements

- Google Chrome with Manifest V3 support
- A YouTube account is not required
- No external services or runtime dependencies

## Installation

1. Open `chrome://extensions` in Chrome.
2. Turn on **Developer mode**.
3. Select **Load unpacked** and choose this project folder.
4. Open a YouTube video and use the extension popup to enable or disable skipping.

The project has no build step or runtime dependencies. After changing files, reload the extension and refresh the YouTube tab. Chrome may ask you to accept the debugger permission when loading this version.

## Development

Project metadata and the dependency-free test command are available in `package.json`. Install packages only if future development adds dependencies.

Run the test suite with:

```sh
npm test
```

## Tests

Run the dependency-free detector tests with:

```sh
node --test tests/control-matcher.test.js
```

## Troubleshooting

After reloading the extension, refresh the YouTube tab. In that tab's DevTools console, check:

```js
document.documentElement.dataset.youtubeAutoSkipLoaded
document.documentElement.dataset.youtubeAutoSkipStatus
document.documentElement.dataset.youtubeAutoSkipLastButton
document.documentElement.dataset.youtubeAutoSkipClickCount
document.documentElement.dataset.youtubeAutoSkipAdModuleFound
document.documentElement.dataset.youtubeAutoSkipCandidateFound
```

`loaded` should be `true`; `waiting-module` means no active player module was found; `waiting-control` means no enabled configured control was found; `*-click-sent` means the extension attempted that action. A `click-failed-*` status identifies the broad failure category.

The current detector also uses YouTube's player-level `ad-showing` and `ad-interrupting` states when the older `.ytp-ad-module` container is absent. This fallback has been verified working after the Chrome 158 update.

If the page or player is scrolling when a control appears, an automatic click can still miss if YouTube moves the player between the final position check and the browser click. The extension refreshes the position immediately before dispatch. A `*-click-sent` status records an attempt, not confirmation that the action completed. Pause scrolling briefly and try again if this happens.

## How it works

The content script loads saved preferences and watches for changes to YouTube's player. It searches the active ad module for current skip classes, button-like wrappers, and labeled controls, then separately checks the player for Next and the ad module for a labeled survey entry. When asked to click, it re-detects the requested control and sends its current viewport position to the service worker, which dispatches a browser-level mouse move, press, and release, then detaches from the tab. This avoids relying on a synthetic page `.click()` event. A player move after the final position check can still make the click miss. The service worker updates action counts and reports categorized debugger failures to the popup.

Chrome's `debugger` permission is broad and triggers a warning. The extension uses it only for the detected YouTube skip-button click, but Chrome describes the permission as access to the page debugger backend and site data. An existing debugger connection, such as DevTools, may prevent attachment; the popup reports a click failure in that case.

See [PROJECT_NOTES.md](PROJECT_NOTES.md) for the component layout, storage keys, status meanings, and known limitations. Intro/outro skipping is planned work, not an active feature.

## Release

The current release is `v0.3.0`. The extension version is maintained in both `manifest.json` and `package.json`.

To create a local release package for distribution:

```sh
zip -r youtube-auto-skip-v0.3.0.zip manifest.json src assets README.md PROJECT_NOTES.md
```

The `v0.3.0` git tag identifies this release in version control.
