if (!window.__ytGestureLoaded) {
window.__ytGestureLoaded = true;
const player = () => document.getElementById("movie_player");
const video = () => document.querySelector("video");
function toast(t) {
  let el = document.getElementById("yt-gesture-toast");
  if (!el) {
    el = document.createElement("div");
    el.id = "yt-gesture-toast";
    el.style.cssText = "position:fixed;top:80px;right:20px;z-index:999999;background:rgba(0,0,0,.8);color:#fff;padding:10px 16px;border-radius:10px;font:600 16px sans-serif;transition:opacity .3s;pointer-events:none";
    document.body.appendChild(el);
  }
  el.textContent = t; el.style.opacity = 1;
  clearTimeout(el._t); el._t = setTimeout(() => el.style.opacity = 0, 900);
}
chrome.runtime.onMessage.addListener((msg) => {
  const v = video(), p = player();
  if (!v) return;
  switch (msg.action) {
    case "toggle":
      if (v.paused) { v.play(); toast("▶ Play"); } else { v.pause(); toast("⏸ Pause"); }
      break;
    case "next": {
      const b = document.querySelector(".ytp-next-button");
      if (b) { b.click(); toast("⏭ Next"); } else toast("No next video");
      break;
    }
    case "volup":
    case "voldown": {
      const d = (msg.action === "volup" ? 1 : -1) * (msg.step || 5);
      if (p && p.getVolume) {
        const nv = Math.max(0, Math.min(100, p.getVolume() + d));
        p.setVolume(nv); if (nv > 0 && p.isMuted()) p.unMute();
        toast("🔊 " + nv + "%");
      } else {
        v.volume = Math.max(0, Math.min(1, v.volume + d / 100));
        toast("🔊 " + Math.round(v.volume * 100) + "%");
      }
      break;
    }
    case "mute":
      if (p && p.isMuted) {
        if (p.isMuted()) { p.unMute(); toast("🔊 Unmuted"); } else { p.mute(); toast("🔇 Muted"); }
      } else { v.muted = !v.muted; toast(v.muted ? "🔇 Muted" : "🔊 Unmuted"); }
      break;
    case "seekf": v.currentTime += 10; toast("⏩ +10s"); break;
    case "seekb": v.currentTime -= 10; toast("⏪ -10s"); break;
    case "captions": {
      const b = document.querySelector(".ytp-subtitles-button");
      if (b) { b.click(); toast("💬 Captions"); } else toast("No captions");
      break;
    }
    case "theater": {
      const b = document.querySelector(".ytp-size-button");
      if (b) { b.click(); toast("🎬 Theater mode"); }
      break;
    }
  }
});
}
