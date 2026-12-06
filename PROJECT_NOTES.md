# YouTube Auto Skip — Project Notes

## Purpose

This is a local Chrome extension that clicks YouTube's own skip-ad control after YouTube makes it available. It does not try to bypass an ad that has no skip control.

## Current features

- Automatically click a visible, enabled skip-ad control in the YouTube video player.
- Detect current skip classes, button-like wrappers, and visible labels inside the active ad player.
- Optionally click an unambiguous Next video control; disabled by default.
- Optionally open an explicitly labeled survey-entry control; disabled by default and never selects an answer.
- Turn the extension and ad skipping on or off separately in the popup.
- Store preferences and the automatic-click count in `chrome.storage.local`.
- Show the most recently reported YouTube content-script status in the popup.
- Observe changing player DOM so detection continues through YouTube's single-page navigation.

## How it works

1. Chrome loads the Manifest V3 service worker and injects the content scripts on `https://www.youtube.com/*`.
2. The content script reads `enabled` and `autoSkipAds` from local extension storage.
3. A `MutationObserver` queues a scan when YouTube changes the page. A 250 ms scan also catches controls that become visible without a child element being added.
4. The detector searches the active ad module for current skip classes, button-like wrappers, or visible skip labels. It separately checks the player for Next and the ad module for a labeled survey entry.
5. When a control is found, the service worker asks the content script for its latest viewport coordinates immediately before dispatching the click.
6. The service worker uses Chrome's debugger API to dispatch one browser-level mouse move, press, and release at that point, then detaches from the tab.
7. The service worker increments the action-specific click-dispatch count only after the input sequence succeeds and saves the latest content-script status. The popup reads those values from local storage.

## Popup status and counter

- **Running · waiting for a skip button**: the content script is running and has not found an available skip control.
- **Running · waiting for YouTube's ad module**: no ad module is currently in the player.
- **Ad module found · no visible skip button**: the ad module exists, but YouTube has not exposed a visible skip button.
- **Skip/Next/Survey button found · browser click sent**: Chrome accepted the browser-level input dispatch. This does not independently verify the action completed.
- **Click failed**: the suffix identifies an attached debugger, policy block, missing control, input failure, or unknown error.
- **Paused**: the extension-wide or ad-skipping switch is off.
- **Auto skip clicks** counts actions issued by the extension. A manual click does not increase this count, and an issued click does not prove YouTube completed the skip.

The status represents the latest report received from a YouTube tab. Open or refresh a YouTube page after changing extension files to load the current content script.

## Storage keys

- `enabled` — extension-wide enable switch; defaults to `true`.
- `autoSkipAds` — automatic ad-skip switch; defaults to `true`.
- `autoNext` — automatic Next control switch; defaults to `false`.
- `autoSurvey` — automatic survey-entry switch; defaults to `false`.
- `adsSkipped` — count of automatic skip-button click attempts; defaults to `0`.
- `nextClicks` — count of Next click attempts; defaults to `0`.
- `surveyClicks` — count of survey-entry click attempts; defaults to `0`.
- `contentStatus` — latest status reported by an active YouTube content script.

All values are stored locally with `chrome.storage.local`. There is no backend, account access, or external service used by this extension.

The `debugger` permission is required for browser-level input dispatch and triggers a broad Chrome warning. This code checks that the sender is a YouTube tab before attaching, sends only the skip-button click sequence, and detaches immediately afterward.

## Project layout

- `manifest.json` — extension metadata, permissions, content-script match rules, popup, and service worker.
- `src/background/service-worker.js` — initializes settings and handles status/counter messages.
- `src/content/ad-detector.js` — finds a usable skip-ad control in the video player.
- `src/content/control-matcher.js` — shared selector and label matching rules used by the detector and tests.
- `src/content/skip-controller.js` — issues the click and reports it to the service worker.
- `src/content/content.js` — loads settings, observes YouTube DOM changes, and coordinates scans.
- `src/popup/` — extension switches, status, and automatic-click counter.
- `assets/icons/` — reserved for extension icon files.
- `tests/control-matcher.test.js` — dependency-free Node tests for skip, Next, survey, and label matching.

## Known limitations

- YouTube changes its player markup; selectors and labels may need maintenance.
- The extension can only click a control that YouTube has made available. It cannot skip unskippable ads or the required wait before a skip control appears. A player move after the final position check can still cause a missed click.
- Browser-level click dispatch can fail if Chrome blocks debugger attachment, including when DevTools or another debugger is already attached.
- The counter reflects successful input dispatches, not manual skips or verified ad completion.
- The extension has not yet been validated across all YouTube layouts, languages, Shorts, playlists, and survey variants.

## Planned work

1. Manually verify the extension on regular videos and skippable ads; use popup status to isolate selector issues.
2. Add focused tests for detector and counter behavior.
3. Consider intro/outro skipping only after the ad-skip flow is reliable and settings are designed for it.
4. Add packaged icon assets and prepare release documentation.

## Investigation notes — Chrome 158 / current behavior

Checked on 2026-11-27 before changing application code.

### Verification result

- After the detector fallback update, automatic skipping was confirmed working again.
- The successful path uses the player-level `ad-showing` / `ad-interrupting` fallback when YouTube does not expose the older `.ytp-ad-module` container.
- Reload the unpacked extension and refresh the YouTube tab after future code changes so the current content scripts are injected.

### Environment and update check

- Local browser version: Chrome `158.0.8127.88` on macOS.
- Chrome's current extension documentation still supports Manifest V3 `chrome.debugger.attach()` and the `Input` CDP domain used by this project.
- Chrome's Chrome 155 enterprise restriction for `chrome.debugger` was rolled back by default in Chrome 158. It should not break an unmanaged personal profile, but a managed profile, blocked-host policy, DLP policy, or an existing DevTools/debugger session can still make attach fail.
- The service worker currently collapses every debugger failure into `click-failed`; the next update should preserve the actual error category in status/debug data so policy, attachment, and selector failures can be distinguished.

### Most likely current failure

The detector implementation was narrower than the documentation claimed. The update now searches `.ytp-ad-skip-button`, `.ytp-ad-skip-button-modern`, `.ytp-skip-ad-button`, button-like wrappers, and visible labels. It also falls back to the player when YouTube marks it `ad-showing` or `ad-interrupting`, and adds separate, opt-in detectors for Next and survey-entry controls.

The existing `attemptedButtons` `WeakSet` is also a reliability risk: if YouTube reuses one DOM button node and only changes its state, that node can become permanently ineligible after one failed attempt. Detection and click throttling should be based on the current control/state, not only object identity.

### Requested controls: Next and survey

These should be treated as separate, explicitly named actions rather than folded into ad skipping:

1. **Next** — detect the player’s end-of-video or “next video” control only when it is visible, enabled, and unambiguous. Do not click recommendation/end-screen cards or playlist navigation accidentally. Add a separate setting and status/counter.
2. **Survey** — detect YouTube ad-survey/interstitial controls only when the visible label explicitly identifies a survey action (including localized labels after a language strategy is chosen). Do not auto-submit a survey or choose an answer. The safe first version should only expose/prepare the button action, with an opt-in setting and a confirmation requirement if it would submit user feedback.

### Update order for the next implementation pass

1. Capture the current DOM and popup status from a real YouTube tab, if available, to confirm whether the failure is selector-side or debugger-side.
2. Expand detector candidates and visibility checks for current skip controls, including non-`button` clickable wrappers and localized ARIA labels, while retaining the ad-player boundary.
3. Improve debugger error reporting and add a safe fallback to the page's trusted user-event path only if it can be verified on the current markup.
4. Add Next and survey detectors behind independent opt-in settings; keep survey handling non-submitting by default.
5. Add detector tests and manually verify regular videos, skippable ads, end screens, playlists, and ad interstitials.
