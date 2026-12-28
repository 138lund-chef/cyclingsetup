import { language, localize, translate } from "./i18n.mjs";
import { createTrainingPlan, trainingPlanCsv, workoutZwo, workoutZip } from "./training-plan.mjs";
import { sources, trainers } from "./data.mjs";
import { estimateFtp, powerToWeight, powerZones, cassetteCompatibility, gearSpeed } from "./calculations.mjs";

import { getProfile, getFtp, rememberFtp } from "./profile.mjs";
import { extraTools } from "./extra-tools.mjs";
import { toolShareUrl } from "./share-tool.mjs";
import { affiliateLink, affiliateDisclosure } from "./affiliate-links.mjs";

const links = [...document.querySelectorAll("[data-tool]")];
const panel = document.querySelector("#tool-panel");
const defaultTool = panel.dataset.initialTool ?? "ftp";
const number = (name, label, value, min, max, step = 1) =>
  `<label class="field">${label}<input name="${name}" type="number" inputmode="decimal" required min="${min}" max="${max}" step="${step}" value="${value}"></label>`;
const select = (name, label, entries) =>
  `<label class="field">${label}<select name="${name}">${entries.map(([key,value]) => `<option value="${key}">${value}</option>`).join("")}</select></label>`;
const link = (url, label) => `<a href="${url}">${label}</a>`;
const value = (label, answer) => `<div class="value-label">${label}</div><strong class="value">${answer}</strong>`;
function table(columns, rows) {
  return `<div class="table-wrap" role="region" aria-label="Results table" tabindex="0"><table><thead><tr>${columns.map(c => `<th scope="col">${c}</th>`).join("")}</tr></thead><tbody>${rows.map(([label, ...cells]) => `<tr><th scope="row">${label}</th>${cells.map(c => `<td>${c}</td>`).join("")}</tr>`).join("")}</tbody></table></div>`;
}

function trainingPlanResult(input) {
  const plan = createTrainingPlan(input);
  if (!plan) return "<p>Check your FTP, weekly hours and goal, then build your plan again.</p>";
  const exportUrl = "data:text/csv;charset=utf-8," + encodeURIComponent(trainingPlanCsv(plan, translate));
  const zip = workoutZip(plan, translate);
  const zipUrl = "data:application/zip;base64," + btoa(Array.from(zip,b=>String.fromCharCode(b)).join(""));
  return value("Your plan", plan.goal) +
    `<p>${plan.weeks.length} weeks · ${plan.days} rides per week · up to ${new Intl.NumberFormat(language).format(plan.weeklyHours)} hours per week · ${plan.ftp} W FTP</p>
    <div class="result-actions"><a class="button plan-export" href="${exportUrl}" download="cycling-setup-training-plan.csv">Download CSV</a><a class="button secondary" href="${zipUrl}" download="cycling-setup-zwift-workouts.zip">Download all ZWO (ZIP)</a> <a href="https://support.zwift.com/en_us/-ryGOTVEPs">How to import ZWO workouts</a></div>
    <p class="note">Each ride has a ZWO download with power targets based on FTP. Check the FTP in Zwift before riding.</p>
    <div class="week-chart" aria-label="Weekly training minutes">${plan.weeks.map(week => `<div class="week-bar"><span>Week ${week.week}</span><div class="bar-track" aria-hidden="true"><span class="bar-fill ${week.recovery?"recovery":""}" style="width:${week.minutes/(plan.weeklyHours*60)*100}%"></span></div><strong>${week.minutes} min</strong></div>`).join("")}</div>
    <div class="plan-weeks">${plan.weeks.map(week => `<details${week.week === 1 ? " open" : ""}>
      <summary>Week ${week.week} <span>${week.recovery ? "Recovery" : "Build"} · ${week.minutes} min</span></summary>
      <ul class="plan-rides">${week.rides.map(ride => `<li><strong>${ride.day} · ${ride.name}</strong>
        <span>${ride.minutes} min</span><p>${ride.target}</p>
        <a class="ride-download" href="data:application/xml;charset=utf-8,${encodeURIComponent(workoutZwo(ride, week.week, translate))}" download="cycling-setup-week-${week.week}-${ride.day.toLowerCase()}.zwo">Download ZWO</a></li>`).join("")}</ul>
    </details>`).join("")}</div>`;
}

const tools = {
  ftp: {
    title:"FTP Calculator",
    intro:"Estimate functional threshold power from a 20-minute FTP test.",
    fields:number("watts","20-minute average power (W)",260,1,2000,0.1),
    button:"Calculate FTP",
    note:`Uses 95% of average power from a paced 20-minute test. See the ${link(sources.ftp,"Zwift FTP test protocol")}.`,
    render: input => value("Estimated FTP", `${Math.round(estimateFtp(Number(input.watts)))} W`) +
      `<div class="result-actions"><a class="button" href="/cycling-training-zone-calculator">Training Zones</a><a href="/cycling-training-plan-builder">Training Plan Builder</a><a href="/watts-per-kilogram-calculator">Watts per Kilogram</a></div><p class="note">Calculate FTP to carry the result to your other tools in this browser session.</p>`
  },
  plan: {
    title:"Cycling Training Plan Builder",
    intro:"Choose what you want to improve and how much time you have. Get a week-by-week cycling plan with watt targets.",
    fields:select("goal","Training goal",[["five","Improve 5-minute power"],["ten","Improve 10-minute power"],["ftp","Raise FTP"],["endurance","Build endurance"],["custom","Custom effort duration"]]) +
      number("effortMinutes","Target effort (min)",8,3,30) +
      number("planFtp","Current FTP (W)",250,60,650) +
      number("weekHours","Available hours per week",4,2.5,12,0.5) +
      select("rideDays","Rides per week",[["3","3 rides"],["2","2 rides"],["4","4 rides"]]) +
      select("planWeeks","Plan length",[["4","4 weeks"],["6","6 weeks"],["8","8 weeks"]]),
    configure: form => {
      const goal = form.elements.namedItem("goal");
      const effort = form.elements.namedItem("effortMinutes");
      const toggleEffort = () => {
        effort.disabled = goal.value !== "custom";
        effort.closest("label").hidden = effort.disabled;
      };
      toggleEffort();
      goal.addEventListener("change", toggleEffort);
    },
    button:"Build plan",
    empty:"Set your goal, then build your plan.",
    note:`Designed for riders already training regularly. The days are examples. Leave an easy day or rest day after intervals. Repeat a build week if it feels too demanding. Power targets use FTP as a reference, informed by ${link(sources.zones,"Coggan’s cycling power levels")}.`,
    render:trainingPlanResult
  },
  "power-weight": {
    title:"Watts per Kilogram",
    intro:"Compare cycling power relative to body weight using FTP or average power from a specific effort.",
    fields:number("watts","Power (W)",250,1,2500,0.1) + number("weight","Rider weight",75,1,1000,0.1) + select("unit","Weight unit",[["kg","kg"],["lb","lb"]]),
    button:"Calculate W/kg",
    note:"Use body weight alone. Compare efforts of the same duration.",
    render: input => {
      const kg = Number(input.weight) * (input.unit === "lb" ? 0.45359237 : 1);
      if (kg < 15 || kg > 350) return "<p>Enter a rider weight between 15 and 350 kg (about 33.1–771.6 lb).</p>";
      return value("Power-to-weight ratio", `${new Intl.NumberFormat(language,{minimumFractionDigits:2,maximumFractionDigits:2}).format(powerToWeight(Number(input.watts), Number(input.weight), input.unit))} W/kg`);
    }
  },
  "power-zones": {
    title:"Training Zone Calculator",
    intro:"Turn FTP into whole-watt training zones using Coggan’s seven-level framework.",
    fields:number("ftp","FTP (W)",247,20,1000),
    button:"Calculate zones",
    note:`Percentage cut-offs are rounded down so watt ranges are continuous. Sprint power has no fixed FTP target. See ${link(sources.zones,"Coggan’s training levels")}.`,
    render: input => {
      const zones=powerZones(Number(input.ftp));
      const ranges=["0–55%",">55–75%",">75–90%",">90–105%",">105–120%",">120%","—"];
      const ends=[55,75,90,105,120,150,0];
      return `<div class="zone-chart">${zones.map(([name,target],i)=>`<div class="zone-row"><strong>${name}</strong><span>${ranges[i]}</span><div class="bar-track" aria-hidden="true"><span class="bar-fill zone-${i+1}" style="width:${ends[i]/150*100}%"></span></div><span>${target}</span></div>`).join("")}</div>
        <p class="note">Bars show upper boundaries relative to 150% FTP. Zone 6 is open-ended and Zone 7 has no FTP target.</p>`;
    }
  },
  gearing: {
    title:"Bike Gear Ratio Calculator",
    intro:"Compare two rear sprockets at the same cadence and wheel size.",
    fields:number("chainring","Chainring (teeth)",35,20,70) +
      number("firstSprocket","First sprocket (teeth)",30,9,60) +
      number("secondSprocket","Second sprocket (teeth)",36,9,60) +
      number("circumference","Wheel circumference (mm)",2136,1000,3000) +
      number("cadence","Cadence (rpm)",90,20,160),
    button:"Compare gearing",
    note:"This is theoretical speed while pedalling; it does not estimate power demand, gradient or component compatibility.",
    render: input => {
      const first = gearSpeed(Number(input.chainring),Number(input.firstSprocket),Number(input.circumference),Number(input.cadence));
      const second = gearSpeed(Number(input.chainring),Number(input.secondSprocket),Number(input.circumference),Number(input.cadence));
      const f = (v, digits=2) => new Intl.NumberFormat(language,{minimumFractionDigits:digits,maximumFractionDigits:digits}).format(v);
      return table(["Metric",input.chainring + "/" + input.firstSprocket,input.chainring + "/" + input.secondSprocket],[
        ["Gear ratio",f(first.ratio),f(second.ratio)],
        ["Distance per pedal revolution (m)",f(first.development),f(second.development)],
        ["Speed (km/h)",f(first.kmh,1),f(second.kmh,1)],
        ["Speed (mph)",f(first.mph,1),f(second.mph,1)],
        ["Cadence at the first gear's speed (rpm)",f(Number(input.cadence),1),f(Number(input.cadence)*Number(input.secondSprocket)/Number(input.firstSprocket),1)]
      ]);
    }
  },
  cassette: {
    title:"Cassette Compatibility Checker",
    intro:"Check a SRAM Rival XG-1250 cassette on a rear wheel or a supported direct-drive trainer.",
    fields:select("mount","Where will it go?",[["wheel","Rear wheel"],...Object.entries(trainers).map(([id,trainer]) => [id,trainer.name])]) +
      select("freehub","Installed freehub",[["unknown","Not sure"],["xdr","SRAM XDR"],["hg","Shimano HG"],["xd","SRAM XD"],["other","Other freehub"]]) +
      select("size","Cassette range",[["30","10–30 T"],["36","10–36 T"]]) +
      select("derailleur","SRAM road AXS rear derailleur",[["unknown","Unknown model"],["33","33 T max (supported road model)"],["36","36 T max (supported road model)"]]) +
      select("axle","Bike rear axle",[["unknown","Not sure or other standard"],["qr","130/135 mm quick release"],["142","12 × 142 mm thru-axle"],["148","12 × 148 mm thru-axle"]]),
    configure: form => {
      const axle = form.elements.namedItem("axle");
      const mount = form.elements.namedItem("mount");
      const toggleAxle = () => {
        axle.disabled = mount.value === "wheel";
        axle.closest("label").hidden = axle.disabled;
      };
      toggleAxle();
      mount.addEventListener("change", toggleAxle);
    },
    button:"Check compatibility",
    note:`For the XG-1250 (CS-XG-1250-D1) and supported SRAM 12-speed road AXS derailleurs. See ${link(sources.cassette,"SRAM cassette specs")}, ${link(sources.derailleur,"SRAM derailleur limits")} and the ${link("./guides/sram-rival-xg-1250","XG-1250 setup guide")}.`,
    render: input => {
      const [status, messages] = cassetteCompatibility(input.freehub,input.size,input.derailleur,input.mount,input.axle);
      const trainer = Object.hasOwn(trainers,input.mount) ? trainers[input.mount] : null;
      const trainerSource = input.mount === "core2" ? sources.coreDrivetrain : trainer?.source;
      const reference = trainerSource ? `<p class="note">${link(trainerSource,"Trainer manufacturer compatibility details")}</p>` : "";
      return value("Compatibility",status) + `<ul class="checks">${messages.map(message => `<li>${message}</li>`).join("")}</ul>` + reference;
    }
  },
  trainers: {
    title:"Smart Trainer Comparison",
    intro:"Compare direct-drive trainer specifications and the hardware your bike needs.",
    fields:select("first","First trainer",Object.entries(trainers).map(([id,t]) => [id,t.name])) + select("second","Second trainer",Object.entries(trainers).reverse().map(([id,t]) => [id,t.name])),
    button:"Compare trainers",
    note:`Peak-power ratings may use different test speeds. For setup differences, see the ${link("./guides/kickr-core-2-vs-suito-t","KICKR CORE 2 vs Elite Suito-T guide")}.`,
    render: input => {
      if (input.first === input.second) return "<p>Choose two different trainers to compare.</p>";
      const a = trainers[input.first];
      const b = trainers[input.second];
      const offerA=affiliateLink(input.first),offerB=affiliateLink(input.second);
      return table(["Specification",a.name,b.name],[
        ["Maximum power",a.power,b.power],["Simulated gradient",a.grade,b.grade],["Claimed accuracy",a.accuracy,b.accuracy],
        ["Axle adapters",a.included,b.included],["Cassette in the box",a.cassette,b.cassette],["SRAM XDR",a.xdr,b.xdr],
        ["Source",link(a.source,"Manufacturer specifications"),link(b.source,"Manufacturer specifications")],
        ...(offerA||offerB ? [["Shop offer",offerA||"No offer",offerB||"No offer"]] : [])
      ])+(offerA||offerB?affiliateDisclosure():"");
    }
  },
  ...extraTools({number,select,link,value,table})
};

function mount(id, focusHeading = false) {
  const tool = tools[id];
  for (const linkElement of links) {
    if (linkElement.dataset.tool === id) linkElement.setAttribute("aria-current","true");
    else linkElement.removeAttribute("aria-current");
  }
  panel.innerHTML = `<h2 id="active-title" tabindex="-1">${tool.title}</h2><p class="intro">${tool.intro}</p>
    <form aria-labelledby="active-title">${tool.fields}<button class="button">${tool.button}</button></form>
    <div class="result" aria-live="polite">${tool.empty ? `<p>${tool.empty}</p>` : ""}</div><p class="note">${tool.note}</p>`;
  localize(panel);
  const form = panel.querySelector("form");
  const result = panel.querySelector(".result");
  tool.configure?.(form);
  const profile=getProfile(), ftp=getFtp();
  const prefill=(name,v)=>{const field=form.elements.namedItem(name);if(field && v!=null && v!=="" && (!field.min||v>=Number(field.min)) && (!field.max||v<=Number(field.max)))field.value=String(v);};
  if(id==="power-zones") prefill("ftp",ftp);
  if(id==="plan"){
    if(ftp!=null&&(ftp<60||ftp>650)){
      form.elements.planFtp.value="";
      result.innerHTML="<p>"+translate("Your stored FTP is outside the training plan's supported range. Enter an FTP between 60 and 650 W.")+"</p>";
    }else prefill("planFtp",ftp);
  }
  if(id==="power-weight"){prefill("watts",ftp);prefill("weight",profile.weight);}
  if(id==="climbing"||id==="pressure"){if(profile.weight&&profile.bikeWeight)prefill("totalKg",Number((profile.weight+profile.bikeWeight).toFixed(1)));}
  if(id==="climbing") prefill("watts",ftp);
  if(id==="pressure") prefill("tyreWidth",profile.tyreWidth);
  if(id==="gearing"){prefill("chainring",profile.chainring);prefill("firstSprocket",profile.sprocket);}
  if(id==="cassette"){prefill("freehub",profile.freehub);prefill("axle",profile.axle);}
  if(id==="trainers"&&["core2","suito"].includes(profile.trainer)){
    form.elements.first.value=profile.trainer;
    form.elements.second.value=profile.trainer==="core2"?"suito":"core2";
  }
  const selectedLink = links.find(link => link.dataset.tool === id);
  const shareUrl = selectedLink ? toolShareUrl(selectedLink.href) : null;
  if (shareUrl) {
    const share = document.createElement("div");
    share.className = "tool-share";
    const button = document.createElement("button");
    button.type = "button";
    button.textContent = translate("Copy tool link");
    const status = document.createElement("span");
    status.setAttribute("role", "status");
    const manual = document.createElement("input");
    manual.type = "url";
    manual.readOnly = true;
    manual.hidden = true;
    manual.value = shareUrl;
    manual.setAttribute("aria-label", translate("Tool link"));
    button.addEventListener("click", async () => {
      try {
        await navigator.clipboard.writeText(shareUrl);
        status.textContent = translate("Link copied.");
        manual.hidden = true;
      } catch {
        manual.hidden = false;
        manual.focus();
        manual.select();
        status.textContent = translate("Copy the selected link.");
      }
    });
    share.append(button, status, manual);
    panel.append(share);
  }
  const validation = document.createElement("p");
  validation.className="validation-message";validation.setAttribute("role","alert");validation.hidden=true;
  form.after(validation);
  form.addEventListener("invalid",event=>{
    event.target.setAttribute("aria-invalid","true");
    validation.textContent=translate("Check the highlighted field. Enter a value within the permitted range.");
    validation.hidden=false;
  },true);
  form.addEventListener("input",event=>{
    if(event.target.validity?.valid)event.target.removeAttribute("aria-invalid");
    if([...form.elements].every(el=>!el.validity||el.validity.valid))validation.hidden=true;
  });
  form.addEventListener("profile-cleared",event=>{
    result.innerHTML="<p>"+translate(event.detail?"Saved setup cleared.":"Storage is not available in this browser.")+"</p>";
  });
  const update = () => {
    result.innerHTML = tool.render(Object.fromEntries(new FormData(form)));
    localize(result);
  };
  form.addEventListener("submit", event => {
    event.preventDefault();
    let input=Object.fromEntries(new FormData(form));
    validation.hidden=true;
    update();
    if(id==="ftp") {
      const saved=rememberFtp(estimateFtp(Number(input.watts)));
      const note=result.querySelector(".note");
      if(note) note.textContent=translate(saved?"FTP carried to the other tools in this browser session.":"FTP cannot be carried to other tools (outside the supported range or storage unavailable).");
    }
  });
  if (!tool.empty) update();
  if (focusHeading) panel.querySelector("h2").focus({preventScroll:true});
}
const currentTool = () => {
  const hash = location.hash.slice(1);
  return Object.hasOwn(tools,hash) ? hash : null;
};
for (const linkElement of links) {
  if (!linkElement.getAttribute("href").startsWith("#")) continue;
  linkElement.addEventListener("click", event => {
    if (event.button || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    const id = linkElement.dataset.tool;
    if (currentTool() !== id) history.pushState(null,"",`#${id}`);
    mount(id,true);
    if (matchMedia("(max-width: 740px)").matches) panel.scrollIntoView({block:"start"});
  });
}
window.addEventListener("popstate",() => mount(currentTool() ?? defaultTool));
const initialTool = currentTool();
mount(initialTool ?? defaultTool);
if (initialTool) requestAnimationFrame(() => panel.scrollIntoView({block:"start",behavior:"instant"}));

// Keep the calculator in focus. Original explanatory sections remain in the DOM,
// with native disclosure controls so readers can choose when to see the detail.
const main = document.querySelector("main");
const guideSections = [...main.querySelectorAll(":scope > section.guide-content")];
if (guideSections.length) {
  const disclosure = document.createElement("details");
  disclosure.className = "wrap tool-details";
  const summary = document.createElement("summary");
  summary.textContent = translate(panel.dataset.initialTool ? "Calculation details" : "How to use the tools");
  disclosure.append(summary);
  guideSections[0].before(disclosure);
  for (const section of guideSections) disclosure.append(section);
}
const sidebar = document.querySelector(".tool-grid > .selector");
if (sidebar && panel.dataset.initialTool) {
  const mobile = matchMedia("(max-width:740px)");
  const disclosure = document.createElement("details");
  disclosure.className = "tool-mobile-menu";
  const summary = document.createElement("summary");
  summary.textContent = translate("More cycling tools");
  disclosure.append(summary);
  function updateToolMenu() {
    if (mobile.matches && !disclosure.isConnected) {
      panel.after(disclosure);
      disclosure.append(sidebar);
    } else if (!mobile.matches && disclosure.isConnected) {
      panel.before(sidebar);
      disclosure.remove();
    }
  }
  mobile.addEventListener("change", updateToolMenu);
  updateToolMenu();
}
