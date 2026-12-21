// Device-only, explicitly saved bicycle setup; session FTP is shared by tools.
const PROFILE_KEY = "cycling-setup.profile.v1";
const SESSION_KEY = "cycling-setup.session-ftp.v1";
const read = (storage, key) => {
  try { return JSON.parse(window[storage].getItem(key) ?? "null"); } catch { return null; }
};
const write = (storage, key, value) => {
  try { window[storage].setItem(key, JSON.stringify(value)); return true; } catch { return false; }
};
const remove = (storage, key) => {
  try { window[storage].removeItem(key); return true; } catch { return false; }
};
function bounded(value, min, max) {
  const n = Number(value);
  return value !== "" && value != null && Number.isFinite(n) && n >= min && n <= max ? n : null;
}
export function normalizeProfile(input = {}) {
  const p = input && typeof input === "object" ? input : {};
  const pick = (key, values) => values.includes(p[key]) ? p[key] : "";
  return {
    ftp: bounded(p.ftp, 20, 1000), weight: bounded(p.weight, 15, 350),
    bikeWeight: bounded(p.bikeWeight, 3, 35), chainring: bounded(p.chainring, 20, 70),
    sprocket: bounded(p.sprocket, 9, 60), tyreWidth: bounded(p.tyreWidth, 20, 65),
    bike: typeof p.bike === "string" ? p.bike.trim().slice(0, 100) : "",
    trainer: pick("trainer", ["core2", "suito", "other"]),
    freehub: pick("freehub", ["xdr","hg","xd","other","unknown"]),
    axle: pick("axle", ["qr","142","148","unknown"])
  };
}
export function getProfile() { return normalizeProfile(read("localStorage", PROFILE_KEY)); }
export function getFtp() { return bounded(read("sessionStorage", SESSION_KEY), 20, 1000) ?? getProfile().ftp; }
export function rememberFtp(ftp) {
  const n = bounded(Math.round(ftp), 20, 1000);
  return n !== null && write("sessionStorage", SESSION_KEY, n);
}
export function saveProfile(input) {
  const profile = normalizeProfile(input);
  const saved = write("localStorage", PROFILE_KEY, profile);
  if (saved) {
    if (profile.ftp != null) rememberFtp(profile.ftp);
    else remove("sessionStorage", SESSION_KEY);
  }
  return saved;
}
export function clearProfile() {
  const a = remove("localStorage", PROFILE_KEY);
  const b = remove("sessionStorage", SESSION_KEY);
  return a && b;
}
