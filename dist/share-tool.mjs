// Share only the dedicated tool URL. Never share query parameters, profile or form data.
export function toolShareUrl(href) {
  const url = new URL(href, "https://cyclingsetup.com");
  const path = url.pathname.replace(/\.html$/, "");
  if (!/^\/(?:[a-z]{2}\/)?[a-z0-9-]+$/.test(path)) return null;
  return new URL(path, "https://cyclingsetup.com").href;
}
