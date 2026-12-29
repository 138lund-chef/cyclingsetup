import "./i18n.mjs";
import { estimateFtp } from "./calculations.mjs";

const tools = new Set(["tools", "ftp", "power-weight", "power-zones", "plan", "cassette", "trainers", "gearing", "profile", "pressure", "climbing", "upgrades", "finder"]);
const fragment = location.hash.slice(1);
if (tools.has(fragment) || fragment === "guides") {
  const target = new URL(fragment === "guides" ? "./guides.html" : "./tools.html", location.href);
  target.search = location.search;
  if (fragment !== "guides" && fragment !== "tools") target.hash = fragment;
  location.replace(target);
}


// Decorative motion is opt-in on reduced-motion/data-saving devices.
const video = document.querySelector(".hero-video");
const toggle = document.querySelector(".hero-video-toggle");
if (video && toggle) {
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const saveData = navigator.connection?.saveData === true;
  let wantsMotion = !reduced.matches && !saveData;
  let inView = true;
  const refresh = () => {
    toggle.textContent = wantsMotion && !video.paused ? toggle.dataset.pause : toggle.dataset.play;
  };
  const sync = async () => {
    if (!wantsMotion || !inView || document.hidden) { video.pause(); refresh(); return; }
    if (!video.src) video.src = video.dataset.src;
    try { await video.play(); } catch { wantsMotion = false; }
    refresh();
  };
  video.addEventListener("play", refresh);
  video.addEventListener("pause", refresh);
  video.addEventListener("error", () => { wantsMotion = false; video.removeAttribute("src"); video.load(); toggle.hidden = true; }, {once:true});
  if (video.canPlayType("video/mp4")) {
    toggle.hidden = false;
    toggle.addEventListener("click", () => { wantsMotion = !wantsMotion; sync(); });
    reduced.addEventListener("change", event => { if (event.matches) { wantsMotion = false; sync(); } });
    document.addEventListener("visibilitychange", sync);
    if ("IntersectionObserver" in window) {
      new IntersectionObserver(([entry]) => { inView = entry.isIntersecting; sync(); }, {threshold:0.1}).observe(video);
    } else sync();
  }
}

// A real calculation on the home page, using the same formula and input bounds as the full tool.
const quickFtp = document.querySelector("#quick-ftp");
if (quickFtp) {
  const watts = quickFtp.querySelector("#quick-watts");
  const result = document.querySelector("#quick-ftp-result");
  quickFtp.addEventListener("submit", event => {
    event.preventDefault();
    if (!watts.checkValidity()) return;
    result.value = Math.round(estimateFtp(Number(watts.value))) + " W";
  });
  watts.addEventListener("input", () => { result.value = "— W"; });
}
