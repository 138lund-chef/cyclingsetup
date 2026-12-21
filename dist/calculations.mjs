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

// Constant-gradient, still-air estimate: wheel power balances gravity,
// rolling resistance and aerodynamic drag. No acceleration or drafting.
export function climbingEstimate({watts, totalKg, gradient, distanceKm, cda = 0.32, crr = 0.004, efficiency = 0.975, airDensity = 1.225}) {
  const values = [watts,totalKg,gradient,distanceKm,cda,crr,efficiency,airDensity];
  if (!values.every(Number.isFinite) || watts <= 0 || totalKg <= 0 || gradient < 0 || gradient > 30 || distanceKm <= 0 || cda <= 0 || crr < 0 || efficiency <= 0 || efficiency > 1 || airDensity <= 0) return null;
  const theta = Math.atan(gradient / 100);
  const constant = totalKg * 9.80665 * (Math.sin(theta) + crr * Math.cos(theta));
  const drag = 0.5 * airDensity * cda;
  let low = 0, high = Math.cbrt(watts * efficiency / drag);
  for (let i=0;i<80;i++) {
    const speed = (low + high) / 2;
    if (constant * speed + drag * speed ** 3 < watts * efficiency) low = speed;
    else high = speed;
  }
  const speed = (low + high) / 2;
  return { kmh: speed * 3.6, minutes: distanceKm * 1000 / speed / 60, elevationM: distanceKm * 1000 * Math.sin(theta) };
}

// Relative load adjustment ONLY for unchanged tyres/rims, surface, casing and
// front/rear weight distribution. Reference must be supplied by the user from
// their equipment-specific guidance. No invented universal pressure curve.
export function relativeTyrePressure({totalKg, referenceKg, frontBar, rearBar, minBar, maxBar}) {
  if (![totalKg,referenceKg,frontBar,rearBar,minBar,maxBar].every(Number.isFinite) ||
      totalKg <= 0 || referenceKg <= 0 || minBar <= 0 || maxBar < minBar ||
      [frontBar,rearBar].some(v=>v < minBar || v > maxBar)) return null;
  const factor = totalKg / referenceKg;
  if (factor < 0.8 || factor > 1.2) return null;
  const front = frontBar * factor, rear = rearBar * factor;
  if ([front,rear].some(v => v < minBar || v > maxBar)) return null;
  return {frontBar:front, rearBar:rear, frontPsi:front*14.5037738, rearPsi:rear*14.5037738};
}
