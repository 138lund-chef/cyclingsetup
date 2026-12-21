import { trainers } from "./data.mjs";

export function estimateFtp(twentyMinuteWatts) {
  return twentyMinuteWatts * 0.95;
}

export function powerToWeight(watts, weight, unit) {
  return watts / (unit === "lb" ? weight * 0.45359237 : weight);
}

export function powerZones(ftp) {
  // Floor each cut-off so adjacent whole-watt targets have no gaps.
  const boundaries = [55, 75, 90, 105, 120].map(percent => Math.floor(ftp * percent / 100));
  return [
    ["1 · Active recovery", "Up to " + boundaries[0] + " W"],
    ["2 · Endurance", (boundaries[0] + 1) + "–" + boundaries[1] + " W"],
    ["3 · Tempo", (boundaries[1] + 1) + "–" + boundaries[2] + " W"],
    ["4 · Lactate threshold", (boundaries[2] + 1) + "–" + boundaries[3] + " W"],
    ["5 · VO₂ max", (boundaries[3] + 1) + "–" + boundaries[4] + " W"],
    ["6 · Anaerobic capacity", (boundaries[4] + 1) + "+ W"],
    ["7 · Neuromuscular power", "No fixed FTP target"]
  ];
}

export function cassetteCompatibility(freehub, size, derailleur, mount = "wheel", axle = "unknown") {
  const trainer = Object.hasOwn(trainers, mount) ? trainers[mount] : null;
  const axleAdvice = trainer?.adapters[axle] ?? "Verify the exact rear axle with the trainer manufacturer.";
  const checks = [];
  const derailleurMismatch = size === "36" && derailleur === "33";
  if (derailleurMismatch) checks.push("A 10–36 T cassette exceeds the 33 T limit on the selected derailleur.");
  if (derailleur === "unknown") checks.push("Identify your rear derailleur and verify its supported range in SRAM’s documentation.");

  if (freehub !== "xdr") {
    checks.push(freehub === "unknown" ? "Identify the installed freehub. The XG-1250 requires XDR." : "The installed freehub cannot accept the XG-1250. This cassette requires XDR.");
    checks.push(trainer ? trainer.xdr + "." : "Check whether your wheel manufacturer offers a compatible XDR body.");
  } else {
    checks.push("The XG-1250 fits the XDR interface. Confirm that the installed body is the correct part for your equipment.");
  }

  if (trainer) checks.push(axleAdvice, "Check frame clearance and the exact trainer bundle before buying.");
  checks.push("Confirm the supported drivetrain, chain length and fit using the manufacturer’s instructions.");

  if (derailleurMismatch) return ["Incompatible with selected derailleur", checks];
  if (freehub === "unknown") return ["Freehub unverified", checks];
  if (freehub !== "xdr") return [trainer ? "XDR body required" : "Incompatible with installed freehub", checks];
  if (derailleur === "unknown") return ["XDR fits · derailleur unverified", checks];
  if (mount === "suito" && axle === "148") return ["Separate axle adapter required", checks];
  if (trainer && !Object.hasOwn(trainer.adapters, axle)) return ["Cassette interface matches · axle unverified", checks];
  return ["Selected specifications match", checks];
}

// One crank revolution turns the wheel chainring/sprocket times.
export function gearSpeed(chainring, sprocket, circumferenceMm, cadence) {
  const ratio = chainring / sprocket;
  const development = ratio * circumferenceMm / 1000;
  const kmh = development * cadence * 60 / 1000;
  return { ratio, development, kmh, mph: kmh / 1.609344 };
}
