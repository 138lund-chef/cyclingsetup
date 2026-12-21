const rideDays = {
  2: ["Tuesday", "Saturday"],
  3: ["Tuesday", "Thursday", "Saturday"],
  4: ["Tuesday", "Thursday", "Saturday", "Sunday"]
};

const goals = {
  "five": { name: "5-minute power", effort: 5 },
  "ten": { name: "10-minute power", effort: 10 },
  "ftp": { name: "Raise FTP", effort: 20 },
  "endurance": { name: "Build endurance" }
};

const warmup = 15;
const cooldown = 10;
const easyMinimum = 25;

function wattRange(ftp, low, high) {
  return `${Math.round(ftp * low)}–${Math.round(ftp * high)} W`;
}

function intervalSession(ftp, effort, progression, availableMinutes) {
  const intervalLength = Math.round(Math.min(effort, 20) * (0.65 + 0.35 * progression));
  const easyBetween = Math.min(7, Math.max(3, Math.round(intervalLength / 2)));
  const maxAdditionalReps = effort <= 6 ? 2 : effort <= 14 ? 1 : 0;
  const plannedReps = (effort <= 6 ? 3 : 2) + Math.floor(progression * maxAdditionalReps);
  const fittingReps = Math.floor((availableMinutes - warmup - cooldown + easyBetween) / (intervalLength + easyBetween));
  const reps = Math.min(plannedReps, fittingReps);
  const intensity = effort <= 6 ? [1.06, 1.12] : effort <= 11 ? [1, 1.06] : [0.93, 1.00];
  const recovery = reps > 1 ? ` ${easyBetween} min easy between efforts.` : "";
  return {
    name: "Intervals",
    minutes: warmup + cooldown + reps * intervalLength + (reps - 1) * easyBetween,
    target: `${reps} × ${intervalLength} min at ${wattRange(ftp, ...intensity)}.${recovery} Include ${warmup} min warm-up and ${cooldown} min cool-down. Start at the lower end.`
  };
}

function weekRides({ftp, days, minutes, effort, progression, recovery}) {
  const hasIntervals = !recovery && Boolean(effort);
  const intervals = hasIntervals
    ? intervalSession(ftp, effort, progression, minutes - easyMinimum * (days.length - 1))
    : null;
  const easyDays = days.length - Number(hasIntervals);
  const easyMinutes = minutes - (intervals?.minutes ?? 0);
  const baseRide = Math.round(easyMinutes * (recovery ? 0.28 : 0.24));
  const shortRide = Math.max(20, Math.min(baseRide, Math.floor(easyMinutes / easyDays)));
  const longRide = easyMinutes - shortRide * (easyDays - 1);

  return days.map(day => {
    if (day === "Tuesday" && intervals) return { day, ...intervals };
    if (recovery || day === "Sunday") {
      return { day, name: "Easy spin", minutes: day === "Saturday" ? longRide : shortRide, target: `Keep pressure light, around ${wattRange(ftp, 0.45, 0.55)}.` };
    }
    return {
      day,
      name: day === "Saturday" ? "Long endurance ride" : "Endurance ride",
      minutes: day === "Saturday" ? longRide : shortRide,
      target: `Ride at ${wattRange(ftp, 0.56, 0.70)}. Keep the effort conversational.`
    };
  });
}

export function createTrainingPlan(input) {
  const ftp = Number(input.planFtp);
  const days = rideDays[input.rideDays];
  const weeklyHours = Number(input.weekHours);
  const length = Number(input.planWeeks);
  const customEffort = Number(input.effortMinutes);
  const goal = input.goal === "custom" && Number.isInteger(customEffort) && customEffort >= 3 && customEffort <= 30
    ? { name: `${customEffort}-minute power`, effort: customEffort }
    : Object.hasOwn(goals, input.goal) ? goals[input.goal] : null;
  if (!goal || !Array.isArray(days) || !Number.isInteger(ftp) || ftp < 60 || ftp > 650
    || !Number.isFinite(weeklyHours) || weeklyHours < 2.5 || weeklyHours > 12
    || ![4, 6, 8].includes(length)) return null;

  const maxMinutes = Math.round(weeklyHours * 60);
  const recoveryWeeks = week => week === length || week % 4 === 0;
  const buildCount = Array.from({length}, (_, index) => index + 1).filter(week => !recoveryWeeks(week)).length;
  let buildIndex = 0;
  const weeks = Array.from({length}, (_, index) => {
    const week = index + 1;
    const recovery = recoveryWeeks(week);
    const progression = recovery ? 0 : buildIndex / (buildCount - 1);
    if (!recovery) buildIndex += 1;
    const fraction = recovery ? 0.7 : 0.85 + progression * 0.15;
    // Allow enough time for a warm-up, at least one effort and the other planned rides.
    const floor = recovery ? 20 * days.length : 150;
    const minutes = Math.max(floor, Math.round(maxMinutes * fraction));
    return { week, recovery, minutes, rides: weekRides({ftp, days, minutes, effort: goal.effort, progression, recovery}) };
  });
  return { goal: goal.name, ftp, days: days.length, weeklyHours, weeks };
}

export function trainingPlanCsv(plan, translate = value => value) {
  const rows = [["Week", "Phase", "Day", "Session", "Minutes", "Instructions"]];
  for (const week of plan.weeks) {
    for (const ride of week.rides) {
      rows.push([week.week, week.recovery ? "Recovery" : "Build", ride.day, ride.name, ride.minutes, ride.target]);
    }
  }
  return rows.map(row => row.map(value => `"${String(translate(value)).replaceAll('"', '""')}"`).join(",")).join("\r\n");
}
