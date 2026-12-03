const vEl = document.getElementById("v"), cv = document.getElementById("c"), ctx = cv.getContext("2d"), st = document.getElementById("s");
const d = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

// ---- settings (saved locally) ----
const S = Object.assign({ enabled: true, hold: 600, step: 5 }, JSON.parse(localStorage.getItem("ytg") || "{}"));
const $ = (id) => document.getElementById(id);
function bind() {
  $("en").checked = S.enabled; $("hold").value = S.hold; $("step").value = S.step;
  $("hv").textContent = S.hold; $("sv").textContent = S.step;
  $("en").onchange = () => { S.enabled = $("en").checked; save(); };
  $("hold").oninput = () => { S.hold = +$("hold").value; $("hv").textContent = S.hold; save(); };
  $("step").oninput = () => { S.step = +$("step").value; $("sv").textContent = S.step; save(); };
}
const save = () => localStorage.setItem("ytg", JSON.stringify(S));
bind();

// ---- gesture classification ----
function fingers(lm) {
  const w = lm[0];
  const ext = (tip, pip) => d(lm[tip], w) > d(lm[pip], w) * 1.1;
  const thumb = d(lm[4], lm[17]) > d(lm[3], lm[17]) * 1.05 && d(lm[4], lm[5]) > d(lm[2], lm[5]) * 0.9;
  return { thumb, idx: ext(8, 6), mid: ext(12, 10), ring: ext(16, 14), pnk: ext(20, 18) };
}
function classify(lm) {
  const f = fingers(lm);
  const n = [f.idx, f.mid, f.ring, f.pnk].filter(Boolean).length;
  if (n === 4) return "palm";
  if (f.idx && f.mid && f.ring && !f.pnk) return "three";
  if (f.idx && f.mid && !f.ring && !f.pnk) return "peace";
  if (f.idx && !f.mid && !f.ring && !f.pnk) {
    const dx = lm[8].x - lm[5].x; // raw camera x: user's right = smaller x
    if (dx < -0.08) return "pointF";  // user's right -> forward
    if (dx > 0.08) return "pointB";
    return null;
  }
  if (f.pnk && f.thumb && !f.idx && !f.mid && !f.ring) return "shaka";
  if (n === 0 && f.thumb) {
    const dy = lm[4].y - lm[0].y;
    if (dy < -0.12) return "up";
    if (dy > 0.12) return "down";
    return null;
  }
  if (n === 0 && !f.thumb) return "fist";
  return null;
}

const MAP = {
  palm:   { label: "✋ تشغيل/إيقاف", action: "toggle" },
  peace:  { label: "✌️ الفيديو التالي", action: "next" },
  three:  { label: "🤟 وضع المسرح", action: "theater" },
  shaka:  { label: "🤙 الترجمة", action: "captions" },
  fist:   { label: "✊ كتم", action: "mute" },
  up:     { label: "👍 صوت أعلى", action: "volup", repeat: 250, hold: 400 },
  down:   { label: "👎 صوت أوطى", action: "voldown", repeat: 250, hold: 400 },
  pointF: { label: "☝️ تقديم 10s", action: "seekf", repeat: 1000 },
  pointB: { label: "☝️ تأخير 10s", action: "seekb", repeat: 1000 },
};

let cur = null, since = 0, lastFire = 0, fired = false;
function fire(a) { chrome.runtime.sendMessage({ type: "gesture", action: a.action, step: S.step }); }
function handle(g) {
  const now = performance.now();
  if (g !== cur) { cur = g; since = now; fired = false; lastFire = 0; }
  if (!S.enabled) { st.textContent = "🔒 التحكم متوقف"; return; }
  if (!g) { st.textContent = "👀 مستني حركة"; return; }
  const a = MAP[g], held = now - since, need = a.hold || S.hold;
  st.textContent = a.label;
  if (held < need) return;
  if (a.repeat) {
    if (now - lastFire > a.repeat) { lastFire = now; fire(a); }
  } else if (!fired) { fired = true; fire(a); }
}

async function main() {
  const hands = new Hands({ locateFile: (f) => "mp/" + f });
  hands.setOptions({ maxNumHands: 1, modelComplexity: 0, minDetectionConfidence: 0.7, minTrackingConfidence: 0.6 });
  hands.onResults((r) => {
    ctx.clearRect(0, 0, cv.width, cv.height);
    const lm = r.multiHandLandmarks && r.multiHandLandmarks[0];
    if (lm) {
      ctx.fillStyle = "#0f0";
      lm.forEach(p => { ctx.beginPath(); ctx.arc(p.x * cv.width, p.y * cv.height, 3, 0, 7); ctx.fill(); });
      handle(classify(lm));
    } else handle(null);
  });
  try {
    vEl.srcObject = await navigator.mediaDevices.getUserMedia({ video: { width: 640, height: 480 } });
  } catch (e) { st.textContent = "❌ مفيش صلاحية للكاميرا"; return; }
  await vEl.play();
  setInterval(async () => { if (vEl.readyState >= 2) await hands.send({ image: vEl }); }, 100);
  st.textContent = "👀 جاهز";
}
main();
