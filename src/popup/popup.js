/** Lists popup controls that persist as local preferences. */
const controls = ["enabled", "autoSkipAds", "autoNext", "autoSurvey"];
/** Maps internal statuses to readable popup text. */
const statusLabels = {
  waiting: "Running · waiting for a skip button",
  "waiting-module": "Running · waiting for YouTube's ad module",
  "waiting-control": "Running · waiting for an enabled control",
  "skip-click-sent": "Skip button found · browser click sent",
  "next-click-sent": "Next button found · browser click sent",
  "survey-click-sent": "Survey button found · browser click sent",
  "click-failed-debugger-attached": "Click failed · another debugger is attached",
  "click-failed-debugger-blocked": "Click failed · debugger access is blocked",
  "click-failed-control-missing": "Click failed · control disappeared",
  "click-failed-input-failed": "Click failed · browser input was rejected",
  "click-failed-unknown": "Click failed · inspect the extension error",
  disabled: "Paused · skipping is disabled"
};

/** Renders the latest content-script status and indicator state. */
function renderStatus(status) {
  const statusElement = document.querySelector(".status");
  statusElement.dataset.state = status === "disabled" ? "disabled" : "active";
  document.getElementById("contentStatus").textContent = statusLabels[status] || "Open YouTube to check status";
}

/** Loads saved preferences and the lifetime skip count into the popup. */
/** Loads saved preferences and counters into the popup. */
function loadPopup() {
  chrome.storage.local.get({ enabled: true, autoSkipAds: true, autoNext: false, autoSurvey: false, adsSkipped: 0, contentStatus: "" }, (stored) => {
    /** Applies each stored preference to its checkbox. */
    controls.forEach((key) => {
      document.getElementById(key).checked = stored[key];
    });
    document.getElementById("adsSkipped").textContent = stored.adsSkipped;
    renderStatus(stored.contentStatus);
  });
}

/** Saves a preference whenever its checkbox changes. */
/** Saves a changed checkbox preference to local storage. */
function savePreference(event) {
  chrome.storage.local.set({ [event.currentTarget.id]: event.currentTarget.checked });
}

/** Connects each preference checkbox to the save handler. */
controls.forEach((key) => document.getElementById(key).addEventListener("change", savePreference));
/** Refreshes the popup status while it remains open. */
chrome.storage.onChanged.addListener((changes, area) => {
  if (area === "local" && changes.contentStatus) renderStatus(changes.contentStatus.newValue);
});
loadPopup();
