import "./i18n.mjs";

const tools = new Set(["tools", "ftp", "power-weight", "power-zones", "plan", "cassette", "trainers", "gearing", "profile", "pressure", "climbing", "upgrades", "finder"]);
const fragment = location.hash.slice(1);
if (tools.has(fragment) || fragment === "guides") {
  const target = new URL(fragment === "guides" ? "./guides.html" : "./tools.html", location.href);
  target.search = location.search;
  if (fragment !== "guides" && fragment !== "tools") target.hash = fragment;
  location.replace(target);
}
