const supported = new Set(["en", "de", "es", "da"]);
const url = new URL(location.href);
const query = url.searchParams.get("lang");
const prefix = url.pathname.match(/^\/(de|es|da)(?=\/|$)/)?.[1];
const basePath = prefix ? url.pathname.slice(3) || "/" : url.pathname;
const englishOnly = new Set(['/guides/28mm-vs-30mm-road-bike-tyres', '/guides/sram-rival-axs-vs-shimano-105-di2', '/guides/how-to-improve-cycling-ftp']);
function translatedPath(lang, path = basePath) {
  const normalized = path.replace(/\.html$/, "").replace(/\/index$/, "/");
  return lang === "en" ? normalized : `/${lang}${englishOnly.has(normalized) ? "/guides" : normalized}`;
}
export const language = supported.has(query) ? query : prefix || "en";
if (supported.has(query)) {
  url.pathname = translatedPath(language); url.searchParams.delete("lang");
  if (url.href !== location.href) location.replace(url.href);
}
const copy = language === "en" ? "" : (await import("./locale-copy.mjs")).copy;
const column = ["en", "de", "es", "da"].indexOf(language);
const dictionary = new Map();
const templates = [];
const escapePattern = text => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

for (const row of copy.trim().split("\n")) {
  const [english, ...translations] = row.split("¦");
  if (!english || column === 0) continue;
  const translated = translations[column - 1];
  if (!english.includes("{")) {
    dictionary.set(english, translated);
    continue;
  }
  const segments = english.split(/\{(\d+)\}/);
  const keys = segments.filter((_, index) => index % 2 === 1);
  const pattern = segments.map((piece, index) => index % 2 ? "([\\d.,]+)" : escapePattern(piece)).join("");
  templates.push({pattern:new RegExp(`^${pattern}$`), keys, translated});
}

export function translate(value) {
  if (language === "en" || typeof value !== "string") return value;
  const exact = dictionary.get(value);
  if (exact !== undefined) return exact;
  for (const {pattern, keys, translated} of templates) {
    const match = value.match(pattern);
    if (match) return translated.replace(/\{(\d+)\}/g, (_, key) => match[keys.indexOf(key) + 1]);
  }
  return value;
}

export function localize(root) {
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    if (node.parentElement.closest("script, style, [data-language]")) continue;
    const original = node.data.trim();
    if (original) node.data = node.data.replace(original, translate(original));
  }
  for (const attribute of ["aria-label", "alt"]) {
    for (const element of root.querySelectorAll(`[${attribute}]`)) {
      element.setAttribute(attribute, translate(element.getAttribute(attribute)));
    }
  }
  if (language === "en") return;
  for (const anchor of root.querySelectorAll("a[href]")) {
    const href = anchor.getAttribute("href");
    if (href.startsWith("#") || anchor.hasAttribute("download")) continue;
    const target = new URL(href, location.href);
    if (target.origin === location.origin && target.protocol === location.protocol) {
      if (/\.(?:webp|png|jpg|svg|csv|pdf|js|mjs|css)$/i.test(target.pathname)) continue;
      if (anchor.closest(".language-links") || anchor.hasAttribute("data-english-guide")) continue;
      const unprefixed = target.pathname.replace(/^\/(de|es|da)(?=\/|$)/, "") || "/";
      target.pathname = translatedPath(language, unprefixed);
      target.searchParams.delete("lang");
      anchor.href = target.href;
    }
  }
}

document.documentElement.lang = language;
document.title = translate(document.title);
const description = document.querySelector('meta[name="description"]');
if (description) description.content = translate(description.content);
localize(document.body);
const selector = document.querySelector("[data-language]");
if (selector) {
  selector.value = language;
  selector.addEventListener("change", () => {
    const target = new URL(location.href);
    target.pathname = translatedPath(selector.value);
    target.searchParams.delete("lang");
    location.assign(target);
  });
}
