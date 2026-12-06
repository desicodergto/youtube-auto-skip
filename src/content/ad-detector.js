(() => {
  /** Selects native and button-like elements that may receive clicks. */
  const controlSelector = "button, [role='button'], [tabindex]";

  /** Checks whether a control is attached, visible, enabled, and clickable. */
  function isVisibleAndEnabled(control) {
    if (!control || !control.isConnected || control.disabled) return false;
    if (control.getAttribute("aria-disabled") === "true") return false;
    const style = window.getComputedStyle(control);
    return style.display !== "none" && style.visibility !== "hidden" &&
      style.pointerEvents !== "none" && control.getClientRects().length > 0;
  }

  /** Finds the first visible control under root that satisfies matcher. */
  function findControl(root, matcher) {
    /** Collects possible controls below the search root. */
    const controls = [...root.querySelectorAll(controlSelector)];
    if (root.matches?.(controlSelector)) controls.unshift(root);
    return controls.find((control) => isVisibleAndEnabled(control) && matcher(control)) || null;
  }

  /** Returns the active YouTube player element, when present. */
  function findPlayer() {
    return document.querySelector("#movie_player, .html5-video-player");
  }

  /** Finds the ad module or an active player marked as showing an ad. */
  function findAdRoot() {
    /** Uses the legacy and current ad-module selectors. */
    const module = document.querySelector(".ytp-ad-module, .video-ads");
    if (module) return module;
    /** Falls back to the player when YouTube only exposes ad state on it. */
    const player = findPlayer();
    return player?.classList.contains("ad-showing") || player?.classList.contains("ad-interrupting")
      ? player
      : null;
  }

  /** Finds a visible skip-ad control inside the active ad area. */
  function findSkipControl() {
    const adModule = findAdRoot();
    if (!adModule) return null;
    return findControl(adModule, window.YouTubeControlMatcher.matchesSkipControl);
  }

  /** Finds a visible Next control inside the active player. */
  function findNextControl() {
    const player = findPlayer();
    if (!player) return null;
    return findControl(player, window.YouTubeControlMatcher.matchesNextControl);
  }

  /** Finds a visible survey-entry control inside the active ad area. */
  function findSurveyControl() {
    const adModule = findAdRoot();
    if (!adModule) return null;
    return findControl(adModule, window.YouTubeControlMatcher.matchesSurveyControl);
  }

  /** Finds the first enabled action allowed by the current settings. */
  function findAvailableControl(settings, preferredAction = null) {
    /** Defines action priority and the setting that enables each action. */
    const candidates = [
      { action: "skip", enabled: settings.autoSkipAds, find: findSkipControl },
      { action: "next", enabled: settings.autoNext, find: findNextControl },
      { action: "survey", enabled: settings.autoSurvey, find: findSurveyControl }
    ];
    /** Restricts detection to the action requested by the service worker. */
    const activeCandidates = preferredAction
      ? candidates.filter((entry) => entry.action === preferredAction)
      : candidates;
    /** Resolves each enabled detector once to avoid stale DOM lookups. */
    const candidate = activeCandidates
      .map((entry) => ({ ...entry, button: entry.enabled ? entry.find() : null }))
      .find((entry) => entry.button);
    /** Returns detector metadata even when no control is currently available. */
    return candidate ? { action: candidate.action, button: candidate.button, adModuleFound: true } : {
      action: null,
      button: null,
      adModuleFound: Boolean(findAdRoot()),
      playerFound: Boolean(findPlayer())
    };
  }

  /** Finds an enabled YouTube action control matching the active settings. */
  window.YouTubeAdDetector = { findAvailableControl };
})();
