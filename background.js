// background.js — Manifest V3 service worker
//
// Because the extension's "action" has no default_popup configured,
// Chrome fires chrome.action.onClicked whenever the toolbar icon is clicked.
// We use that event to open calculator.html in a real, standalone,
// user-movable OS window (type: "popup") instead of the docked
// extension popup that closes on outside click.

const WINDOW_WIDTH = 520;
const WINDOW_HEIGHT = 660;

chrome.action.onClicked.addListener(async () => {
  // Prevent duplicate windows piling up: if one is already open, focus it.
  const { calcWindowId } = await chrome.storage.session.get("calcWindowId");

  if (calcWindowId) {
    try {
      const existing = await chrome.windows.get(calcWindowId);
      if (existing) {
        await chrome.windows.update(calcWindowId, { focused: true });
        return;
      }
    } catch (e) {
      // Window no longer exists — fall through and create a new one.
    }
  }

  const newWindow = await chrome.windows.create({
    url: chrome.runtime.getURL("calculator.html"),
    type: "popup",       // no address bar / tabs — a clean floating tool window
    width: WINDOW_WIDTH,
    height: WINDOW_HEIGHT,
    focused: true
  });

  await chrome.storage.session.set({ calcWindowId: newWindow.id });
});

// Clean up the stored window id once the user closes the calculator.
chrome.windows.onRemoved.addListener(async (closedId) => {
  const { calcWindowId } = await chrome.storage.session.get("calcWindowId");
  if (closedId === calcWindowId) {
    await chrome.storage.session.remove("calcWindowId");
  }
});
