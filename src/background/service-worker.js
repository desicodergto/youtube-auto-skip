/** Defines default preferences and counters for new installations. */
const defaultSettings = {
  enabled: true,
  autoSkipAds: true,
  autoNext: false,
  autoSurvey: false,
  adsSkipped: 0,
  nextClicks: 0,
  surveyClicks: 0
};

/** Adapts callback-based Chrome APIs to promises with lastError handling. */
function callDebuggerApi(action) {
  return new Promise((resolve, reject) => {
    action(() => {
      const error = chrome.runtime.lastError;
      if (error) return reject(new Error(error.message));
      resolve();
    });
  });
}

/** Sends one Chrome DevTools Protocol command through chrome.debugger. */
function sendDebuggerCommand(target, method, params) {
  return callDebuggerApi((callback) => chrome.debugger.sendCommand(target, method, params, callback));
}

/** Converts raw debugger failures into stable UI-facing error categories. */
function classifyError(error) {
  /** Extracts the browser-provided message when available. */
  const message = error?.message || "unknown";
  if (/already attached|another debugger|DevTools/i.test(message)) return "debugger-attached";
  if (/policy|restricted|permission|not allowed/i.test(message)) return "debugger-blocked";
  if (/position|current control|message/i.test(message)) return "control-missing";
  if (/Input\.dispatchMouseEvent/i.test(message)) return "input-failed";
  return "unknown";
}

/** Attaches to a tab, dispatches a browser-level click, and detaches safely. */
async function dispatchBrowserClick(tabId, action) {
  /** Identifies the tab receiving the DevTools Protocol input events. */
  const target = { tabId };
  /** Tracks whether cleanup must release a pressed mouse button. */
  let mousePressed = false;
  /** Stores the latest control coordinates for input and cleanup. */
  let clickPosition = null;
  await callDebuggerApi((callback) => chrome.debugger.attach(target, "1.3", callback));
  try {
    clickPosition = await requestFreshControlPosition(tabId, action);
    await sendDebuggerCommand(target, "Input.dispatchMouseEvent", {
      type: "mouseMoved", x: clickPosition.x, y: clickPosition.y, button: "none"
    });
    await sendDebuggerCommand(target, "Input.dispatchMouseEvent", {
      type: "mousePressed", x: clickPosition.x, y: clickPosition.y, button: "left", clickCount: 1
    });
    mousePressed = true;
    await sendDebuggerCommand(target, "Input.dispatchMouseEvent", {
      type: "mouseReleased", x: clickPosition.x, y: clickPosition.y, button: "left", clickCount: 1
    });
    mousePressed = false;
  } finally {
    if (mousePressed && clickPosition) {
      await sendDebuggerCommand(target, "Input.dispatchMouseEvent", {
        type: "mouseReleased", x: clickPosition.x, y: clickPosition.y, button: "left", clickCount: 1
      }).catch(() => {});
    }
    await callDebuggerApi((callback) => chrome.debugger.detach(target, callback)).catch(() => {});
  }
}

/** Increments the counter associated with a completed action. */
function incrementActionCount(action) {
  /** Maps action names to their local storage counter keys. */
  const countKey = { skip: "adsSkipped", next: "nextClicks", survey: "surveyClicks" }[action];
  if (!countKey) return Promise.resolve();
  return new Promise((resolve) => {
    chrome.storage.local.get({ [countKey]: 0 }, (stored) => {
      chrome.storage.local.set({ [countKey]: stored[countKey] + 1 }, resolve);
    });
  });
}

/** Requests fresh control coordinates from the content script. */
function requestFreshControlPosition(tabId, action) {
  return new Promise((resolve, reject) => {
    chrome.tabs.sendMessage(tabId, { type: "GET_CONTROL_POSITION", action }, (response) => {
      const error = chrome.runtime.lastError;
      if (error) return reject(new Error(error.message));
      if (!response?.found || response.action !== action ||
        !Number.isFinite(response.x) || !Number.isFinite(response.y)) {
        return reject(new Error("No current control position"));
      }
      resolve(response);
    });
  });
}

/** Validates a content-script request and starts its browser click. */
function handleControlClick(message, sender, sendResponse) {
  /** Reads the originating YouTube tab identifier. */
  const tabId = sender.tab?.id;
  /** Reads the requested action type. */
  const action = message.action;
  if (!Number.isInteger(tabId) || !["skip", "next", "survey"].includes(action)) {
    sendResponse({ clicked: false, error: "invalid-request" });
    return;
  }
  dispatchBrowserClick(tabId, action)
    .then(() => incrementActionCount(action))
    .then(() => sendResponse({ clicked: true, action }))
    .catch((error) => sendResponse({ clicked: false, error: classifyError(error) }));
}

/** Initializes missing settings while preserving existing local values. */
chrome.runtime.onInstalled.addListener(async () => {
  const stored = await chrome.storage.local.get(defaultSettings);
  await chrome.storage.local.set({ ...defaultSettings, ...stored });
});

/** Routes status and control-click messages from YouTube content scripts. */
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (!sender.tab?.url?.startsWith("https://www.youtube.com/")) return;
  if (message?.type === "CONTENT_STATUS") {
    chrome.storage.local.set({ contentStatus: message.status });
    return;
  }
  if (message?.type !== "CONTROL_CLICK") return;
  handleControlClick(message, sender, sendResponse);
  return true;
});
