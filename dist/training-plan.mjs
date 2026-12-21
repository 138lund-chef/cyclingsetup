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
    blocks: [
      {type:"Warmup", minutes:warmup, low:0.45, high:0.75},
      ...Array.from({length:reps}, (_,i)=>[
        {type:"SteadyState", minutes:intervalLength, power:intensity[0]},
        ...(i < reps-1 ? [{type:"SteadyState", minutes:easyBetween, power:0.5}] : [])
      ]).flat(),
      {type:"Cooldown", minutes:cooldown, low:0.6, high:0.4}
    ],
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
      return { day, name: "Easy spin", minutes: day === "Saturday" ? longRide : shortRide, blocks:[{type:"SteadyState", minutes:day === "Saturday" ? longRide : shortRide, power:0.50}], target: `Keep pressure light, around ${wattRange(ftp, 0.45, 0.55)}.` };
    }
    return {
      day,
      name: day === "Saturday" ? "Long endurance ride" : "Endurance ride",
      minutes: day === "Saturday" ? longRide : shortRide,
      blocks:[{type:"SteadyState",minutes:day === "Saturday" ? longRide : shortRide,power:0.63}],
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

export function workoutZwo(ride, week, translate = x => x) {
  const escape = value => String(value).replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&apos;"})[c]);
  const name = `${translate("Week")} ${week} - ${translate(ride.day)} - ${translate(ride.name)}`;
  const blocks = ride.blocks.map(b => b.type === "SteadyState"
    ? `<SteadyState Duration="${b.minutes*60}" Power="${b.power}"/>`
    : `<${b.type} Duration="${b.minutes*60}" PowerLow="${b.low}" PowerHigh="${b.high}"/>`).join("\n");
  return `<?xml version="1.0" encoding="UTF-8"?>\n<workout_file><author>Cycling Setup</author><name>${escape(name)}</name><description>${escape(translate(ride.target))}</description><sportType>bike</sportType><workout>\n${blocks}\n</workout></workout_file>`;
}

// Small uncompressed ZIP writer for the plan's text workout files. Keeping
// it dependency-free avoids a third-party CDN or build step.
export function workoutZip(plan, translate = x => x) {
  const encoder=new TextEncoder(), chunks=[], central=[];
  let offset=0, centralSize=0;
  const crc32=bytes=>{
    let crc=0xffffffff;
    for(const byte of bytes){
      crc^=byte;
      for(let bit=0;bit<8;bit++)crc=(crc>>>1)^((crc&1)?0xedb88320:0);
    }
    return (crc^0xffffffff)>>>0;
  };
  const make=size=>{const bytes=new Uint8Array(size);return [bytes,new DataView(bytes.buffer)];};
  for(const week of plan.weeks)for(const ride of week.rides){
    const name=encoder.encode(`cycling-setup-week-${week.week}-${ride.day.toLowerCase()}.zwo`);
    const data=encoder.encode(workoutZwo(ride,week.week,translate));
    const crc=crc32(data);
    const [local,l]=make(30+name.length);
    l.setUint32(0,0x04034b50,true);l.setUint16(4,20,true);l.setUint16(6,0x0800,true);
    l.setUint16(12,33,true);l.setUint32(14,crc,true);l.setUint32(18,data.length,true);l.setUint32(22,data.length,true);l.setUint16(26,name.length,true);
    local.set(name,30);
    const [entry,c]=make(46+name.length);
    c.setUint32(0,0x02014b50,true);c.setUint16(4,20,true);c.setUint16(6,20,true);c.setUint16(8,0x0800,true);
    c.setUint16(14,33,true);c.setUint32(16,crc,true);c.setUint32(20,data.length,true);c.setUint32(24,data.length,true);c.setUint16(28,name.length,true);c.setUint32(42,offset,true);
    entry.set(name,46);central.push(entry);centralSize+=entry.length;
    chunks.push(local,data);offset+=local.length+data.length;
  }
  const [end,e]=make(22);
  e.setUint32(0,0x06054b50,true);e.setUint16(8,central.length,true);e.setUint16(10,central.length,true);e.setUint32(12,centralSize,true);e.setUint32(16,offset,true);
  const bytes=new Uint8Array(offset+centralSize+end.length);
  let pos=0;for(const part of [...chunks,...central,end]){bytes.set(part,pos);pos+=part.length;}
  return bytes;
}
