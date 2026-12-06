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

### Quick checks

1. Reload the extension from `chrome://extensions`.
2. Refresh the YouTube tab.
3. Confirm the extension and **Auto-skip ads** switches are enabled.
4. If the issue continues, open the YouTube tab's DevTools console and check:

```js
document.documentElement.dataset.youtubeAutoSkipLoaded
document.documentElement.dataset.youtubeAutoSkipStatus
document.documentElement.dataset.youtubeAutoSkipLastButton
document.documentElement.dataset.youtubeAutoSkipClickCount
document.documentElement.dataset.youtubeAutoSkipAdModuleFound
document.documentElement.dataset.youtubeAutoSkipCandidateFound
```

### Status meanings

| Status or value | Meaning |
| --- | --- |
| `loaded: true` | The content script loaded successfully. |
| `waiting-module` | No active YouTube player or ad module was found. |
| `waiting-control` | The player is available, but no enabled control is visible. |
| `*-click-sent` | The extension dispatched a browser click attempt. |
| `click-failed-*` | The click failed; the suffix identifies the failure category. |

### Common issues

- **The status stays at `waiting-module`:** Confirm that a YouTube video is open and refresh the tab after reloading the extension.
- **The status stays at `waiting-control`:** YouTube may not have exposed a visible skip control yet. Unskippable ads cannot be skipped.
- **The status shows `click-failed-debugger-attached`:** Close DevTools or another extension that is using the tab debugger, then reload the YouTube tab.
- **The click misses while scrolling:** Pause scrolling briefly. YouTube can move the player between the final position check and the browser click.
- **The status shows `*-click-sent`, but the ad remains:** This records an input attempt, not confirmation that YouTube completed the action.

The detector also uses YouTube's player-level `ad-showing` and `ad-interrupting` states when the older `.ytp-ad-module` container is absent.

The extension requires Chrome's `debugger` permission for browser-level input dispatch. Chrome displays a broad permission warning for this API. The extension uses it only for detected YouTube control clicks and detaches immediately afterward.

## How it works

1. The content script loads saved preferences from `chrome.storage.local`.
2. A `MutationObserver` and short polling interval watch for YouTube player changes.
3. The detector searches the active player for:
   - visible skip-ad controls;
   - an explicitly labeled Next control, when enabled; and
   - an explicitly labeled survey-entry control, when enabled.
4. Before clicking, the content script re-detects the requested control and reads its current viewport position.
5. The service worker attaches to the YouTube tab through Chrome's debugger API.
6. Chrome receives a browser-level mouse move, press, and release at that position.
7. The service worker detaches immediately, updates the local action counter, and reports the result to the popup.

The extension uses browser-level input instead of a synthetic page `.click()` event. A player move after the final position check can still cause an attempted click to miss.

An existing debugger connection, such as DevTools, may prevent attachment. The popup reports this as `click-failed-debugger-attached`.

See [PROJECT_NOTES.md](PROJECT_NOTES.md) for the component layout, storage keys, status meanings, and known limitations. Intro/outro skipping is planned work, not an active feature.

## Release

The current release is `v0.3.0`. The extension version is maintained in both `manifest.json` and `package.json`.

To create a local release package for distribution:

```sh
zip -r youtube-auto-skip-v0.3.0.zip manifest.json src assets README.md PROJECT_NOTES.md
```

The `v0.3.0` git tag identifies this release in version control.
