// Populate only with the owner's approved product-specific URLs after joining
// an affiliate programme. No tracking links, identifiers or revenue claims
// are included by default. Disclosure and rel=sponsored appear when enabled.
export const offers = Object.freeze({});
const escape = s => String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"})[c]);
export function affiliateLink(productId) {
  const offer = offers[productId];
  if (!offer || typeof offer.url !== "string") return "";
  try {
    const url = new URL(offer.url);
    if(url.protocol!=="https:"||url.username||url.password)return "";
    return `<a href="${escape(url.href)}" rel="sponsored noopener noreferrer" target="_blank">Check current offer</a>`;
  } catch { return ""; }
}
export function affiliateDisclosure() {
  return "<p class=\"note\">We may earn a commission from affiliate links. Prices and availability are set by the retailer.</p>";
}
