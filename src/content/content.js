(() => {
  /** Stores extension preferences loaded from local storage. */
  let settings = { enabled: true, autoSkipAds: true, autoNext: false, autoSurvey: false };
  /** Records the last successful browser click time for throttling. */
  let lastClickAt = 0;
  /** Prevents duplicate delayed scans from being scheduled. */
  let scanQueued = false;
  /** Stores the last status sent to the service worker. */
  let lastStatus = "";
  /** Prevents overlapping asynchronous click requests. */
  let clickInProgress = false;
  document.documentElement.dataset.youtubeAutoSkipLoaded = "true";

  /** Sends a status update only when the status has changed. */
  const reportStatus = (status) => {
    if (status === lastStatus) return;
    lastStatus = status;
    document.documentElement.dataset.youtubeAutoSkipStatus = status;
    window.YouTubeExtensionMessenger.send({ type: "CONTENT_STATUS", status });
  };

  /** Returns whether at least one automatic action is enabled. */
  const getEnabledActions = () => settings.enabled &&
    (settings.autoSkipAds || settings.autoNext || settings.autoSurvey);

  /** Scans YouTube for an enabled control and requests a browser click. */
  const scan = async () => {
    scanQueued = false;
    if (!getEnabledActions()) {
      reportStatus("disabled");
      return;
    }
    if (Date.now() - lastClickAt < 1200 || clickInProgress) return;
    /** Captures the latest control and player state for diagnostics. */
    const detection = window.YouTubeAdDetector.findAvailableControl(settings);
    document.documentElement.dataset.youtubeAutoSkipAdModuleFound = String(detection.adModuleFound !== false);
    document.documentElement.dataset.youtubeAutoSkipPlayerFound = String(Boolean(detection.playerFound || detection.adModuleFound));
    document.documentElement.dataset.youtubeAutoSkipCandidateFound = String(Boolean(detection.button));
    if (!detection.button) {
      reportStatus(detection.adModuleFound || settings.autoNext ? "waiting-control" : "waiting-module");
      return;
    }
    document.documentElement.dataset.youtubeAutoSkipLastButton = detection.button.className.toString();
    clickInProgress = true;
    /** Sends the current control position to the background click handler. */
    const result = await window.YouTubeSkipController.clickControl(detection.button, detection.action);
    clickInProgress = false;
    if (!result.clicked) {
      reportStatus(result.error === "already-attempted" ? "waiting-control" : `click-failed-${result.error}`);
      return;
    }
    lastClickAt = Date.now();
    reportStatus(`${detection.action}-click-sent`);
  };

  /** Schedules one scan after YouTube has settled its DOM changes. */
  const queueScan = () => {
    if (scanQueued) return;
    scanQueued = true;
    window.setTimeout(scan, 250);
  };

  /** Loads saved settings and starts the first scan. */
  chrome.storage.local.get(settings, (stored) => {
    settings = { ...settings, ...stored };
    queueScan();
  });

  /** Applies changed preferences and schedules a fresh scan. */
  chrome.storage.onChanged.addListener((changes, area) => {
    if (area !== "local") return;
    Object.keys(settings).forEach((key) => {
      if (changes[key]) settings[key] = changes[key].newValue;
    });
    queueScan();
  });

  /** Responds to the service worker's request for a fresh control position. */
  chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
    if (message?.type !== "GET_CONTROL_POSITION") return;
    if (!getEnabledActions()) {
      sendResponse({ found: false });
      return;
    }
    const detection = window.YouTubeAdDetector.findAvailableControl(settings, message.action);
    if (!detection.button || detection.action !== message.action) {
      sendResponse({ found: false });
      return;
    }
    /** Reads the current viewport bounds immediately before dispatch. */
    const bounds = detection.button.getBoundingClientRect();
    sendResponse({ action: detection.action, found: true, x: bounds.left + bounds.width / 2, y: bounds.top + bounds.height / 2 });
  });

  /** Watches YouTube's single-page DOM for control changes. */
  const observer = new MutationObserver(queueScan);
  observer.observe(document.documentElement, { childList: true, subtree: true });
  window.setInterval(scan, 250);
})();
