/** Loads Node's built-in test and assertion helpers. */
const test = require("node:test");
const assert = require("node:assert/strict");
/** Loads the production matcher under test. */
const matcher = require("../src/content/control-matcher.js");

/** Creates the minimal control double needed by matcher tests. */
function createControl({ ariaLabel = "", title = "", textContent = "", selectors = [] } = {}) {
  return {
    textContent,
    getAttribute(name) {
      return { "aria-label": ariaLabel, title }[name] || "";
    },
    matches(selector) {
      return selectors.some((candidate) => selector.split(", ").includes(candidate));
    }
  };
}

/** Verifies the supported skip-button class variants. */
test("matches legacy and modern skip selectors", () => {
  assert.equal(matcher.matchesSkipControl(createControl({ selectors: [".ytp-ad-skip-button"] })), true);
  assert.equal(matcher.matchesSkipControl(createControl({ selectors: [".ytp-ad-skip-button-modern"] })), true);
  assert.equal(matcher.matchesSkipControl(createControl({ selectors: [".ytp-skip-ad-button"] })), true);
});

/** Verifies skip labels independent of the exact DOM class. */
test("matches localized-independent skip labels", () => {
  assert.equal(matcher.matchesSkipControl(createControl({ ariaLabel: "Skip Ad" })), true);
  assert.equal(matcher.matchesSkipControl(createControl({ textContent: "Skip this time" })), true);
  assert.equal(matcher.matchesSkipControl(createControl({ textContent: "Learn more" })), false);
});

/** Verifies that only explicit Next controls match. */
test("matches explicit Next controls only", () => {
  assert.equal(matcher.matchesNextControl(createControl({ selectors: [".ytp-next-button"] })), true);
  assert.equal(matcher.matchesNextControl(createControl({ ariaLabel: "Next video" })), true);
  assert.equal(matcher.matchesNextControl(createControl({ ariaLabel: "Recommended video" })), false);
});

/** Verifies survey-entry labels without matching generic answer text. */
test("matches survey entry labels without matching unrelated controls", () => {
  assert.equal(matcher.matchesSurveyControl(createControl({ ariaLabel: "Take survey" })), true);
  assert.equal(matcher.matchesSurveyControl(createControl({ textContent: "Open ad survey" })), true);
  assert.equal(matcher.matchesSurveyControl(createControl({ textContent: "Submit answer" })), false);
});

/** Verifies accessible labels are normalized across attributes. */
test("combines accessible label sources", () => {
  const control = createControl({ ariaLabel: "Next", title: "video", textContent: "" });
  assert.equal(matcher.getControlLabel(control), "Next video");
});
