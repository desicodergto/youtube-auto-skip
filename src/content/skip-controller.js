(() => {
  /** Tracks the most recent attempt for each DOM control without retaining it. */
  const attemptedButtons = new WeakMap();
  /** Defines the minimum retry interval for one reused DOM control. */
  const retryDelayMs = 2000;

  /** Sends a message safely when the extension context is still available. */
  function sendExtensionMessage(message) {
    try {
      if (!chrome.runtime?.id) return Promise.resolve(null);
      return chrome.runtime.sendMessage(message).catch(() => null);
    } catch {
      return Promise.resolve(null);
    }
  }

  /** Provides the content script's safe message transport. */
  window.YouTubeExtensionMessenger = { send: sendExtensionMessage };

  /** Issues one browser click attempt for a current YouTube action control. */
  window.YouTubeSkipController = {
    /** Requests one click and returns the background response. */
    clickControl(button, action) {
      /** Reads the last attempt time for this reused DOM node. */
      const lastAttempt = attemptedButtons.get(button) || 0;
      if (!button?.isConnected || button.disabled || Date.now() - lastAttempt < retryDelayMs) {
        return Promise.resolve({ clicked: false, error: "already-attempted" });
      }
      attemptedButtons.set(button, Date.now());
      return window.YouTubeExtensionMessenger.send({ type: "CONTROL_CLICK", action })
        .then((response) => response || { clicked: false, error: "no-response" });
    }
  };
})();
