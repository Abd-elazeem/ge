let winId = null;
chrome.action.onClicked.addListener(async () => {
  if (winId !== null) {
    try { await chrome.windows.update(winId, { focused: true }); return; } catch (e) { winId = null; }
  }
  const w = await chrome.windows.create({
    url: chrome.runtime.getURL("control.html"),
    type: "popup", width: 360, height: 640
  });
  winId = w.id;
});
chrome.windows.onRemoved.addListener((id) => { if (id === winId) winId = null; });

chrome.runtime.onMessage.addListener(async (msg) => {
  if (msg.type !== "gesture") return;
  const tabs = await chrome.tabs.query({ url: "*://*.youtube.com/*" });
  // prefer the audible tab, else the first YouTube tab
  const target = tabs.find(t => t.audible) || tabs[0];
  if (!target) return;
  try {
    await chrome.tabs.sendMessage(target.id, msg);
  } catch (e) {
    // content script not injected yet (tab was open before install) -> inject then retry
    try {
      await chrome.scripting.executeScript({ target: { tabId: target.id }, files: ["content.js"] });
      await chrome.tabs.sendMessage(target.id, msg);
    } catch (e2) { console.error("gesture send failed", e2); }
  }
});
