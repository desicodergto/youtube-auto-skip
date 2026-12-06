(() => {
  /** Combines accessible and visible text used to identify a control. */
  function getControlLabel(control) {
    return [control.getAttribute("aria-label"), control.getAttribute("title"), control.textContent]
      .filter(Boolean).join(" ").replace(/\s+/g, " ").trim();
  }

  /** Recognizes legacy, modern, and labeled skip-ad controls. */
  function matchesSkipControl(control) {
    return [".ytp-ad-skip-button", ".ytp-ad-skip-button-modern", ".ytp-skip-ad-button"]
      .some((selector) => control.matches(selector)) || /skip\s+(ad|this\s+time)/i.test(getControlLabel(control));
  }

  /** Recognizes YouTube's explicit Next video controls. */
  function matchesNextControl(control) {
    return control.matches(".ytp-next-button, .ytp-next-button-preview") ||
      /^(next|next video|play next)$/i.test(getControlLabel(control));
  }

  /** Recognizes survey-entry controls without matching generic answers. */
  function matchesSurveyControl(control) {
    return /(?:take|open|view|answer)?\s*survey|ad\s*survey/i.test(getControlLabel(control));
  }

  /** Exposes shared matchers to the extension and Node tests. */
  const matcher = { getControlLabel, matchesSkipControl, matchesNextControl, matchesSurveyControl };
  if (typeof module !== "undefined" && module.exports) {
    module.exports = matcher;
    return;
  }
  window.YouTubeControlMatcher = matcher;
})();
