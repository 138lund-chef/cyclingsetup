import { climbingEstimate, relativeTyrePressure } from "./calculations.mjs";
import { trainers } from "./data.mjs";
import { getProfile, getFtp, saveProfile, clearProfile } from "./profile.mjs";
import { language } from "./i18n.mjs";

const format = (n,d=1) => new Intl.NumberFormat(language,{maximumFractionDigits:d,minimumFractionDigits:d}).format(n);
const numbers = input => Object.fromEntries(Object.entries(input).map(([k,v])=>[k,v === "" ? NaN : Number(v)]));
const optional = html => html.replace(" required "," ");
const inputText = (name,label) => `<label class="field">${label}<input type="text" name="${name}" maxlength="100" autocomplete="off"></label>`;
const freehubs = [["","Not specified"],["xdr","SRAM XDR"],["hg","Shimano HG"],["xd","SRAM XD"],["other","Other freehub"],["unknown","Not sure"]];
const axles = [["","Not specified"],["qr","130/135 mm quick release"],["142","12 × 142 mm thru-axle"],["148","12 × 148 mm thru-axle"],["unknown","Not sure or other standard"]];
const trainerOptions = [["","Not specified"],...Object.entries(trainers).map(([id,t])=>[id,t.name]),["other","Other trainer"]];
export function extraTools({number,select,link,value,table}) {
  const err = "<p>Check the input values and try again.</p>";
  return {
    profile:{
      title:"My Cycling Setup",
      intro:"Save the numbers and equipment you use most. No account needed.",
      fields:inputText("bike","Bike model") +
        optional(number("ftp","FTP (W)","",20,1000))+
        optional(number("weight","Rider weight (kg)","",15,350,0.1))+
        optional(number("bikeWeight","Bike and gear weight (kg)","",3,35,0.1))+
        optional(number("chainring","Chainring (teeth)","",20,70))+
        optional(number("sprocket","Rear sprocket (teeth)","",9,60))+
        optional(number("tyreWidth","Measured tyre width (mm)","",20,65,0.1))+
        select("freehub","Installed freehub",freehubs)+select("axle","Bike rear axle",axles)+select("trainer","Smart trainer",trainerOptions)+
        '<button type="button" class="button secondary" data-clear-profile>Clear saved setup</button>',
      button:"Save setup",
      empty:"Your setup stays on this device. Save it to reuse your values across the tools.",
      note:`Your setup is stored in this browser, not in an online account. Clear it at any time. See ${link("/privacy","Privacy & cookies")}.`,
      configure:form=>{
        const profile = {...getProfile(),ftp:getFtp()};
        for (const [k,v] of Object.entries(profile)) if (form.elements[k] && v != null) form.elements[k].value = v;
        form.querySelector("[data-clear-profile]").addEventListener("click",()=>{
          const cleared=clearProfile();
          form.reset();
          for(const input of form.querySelectorAll("input")) input.value="";
          for(const input of form.querySelectorAll("select")) input.selectedIndex=0;
          form.dispatchEvent(new CustomEvent("profile-cleared",{bubbles:true,detail:cleared}));
        });
      },
      render:input=>saveProfile(input) ? value("Saved","Your setup is ready")+
        `<div class="result-actions">${link("/cycling-training-zone-calculator","Training Zones")}${link("/cycling-training-plan-builder","Training Plan Builder")}${link("/smart-trainer-finder","Smart Trainer Finder")}</div>`
        : "<p>Storage is not available in this browser. Your setup could not be saved.</p>"
    },
    climbing:{
      title:"Climbing Calculator",
      intro:"Estimate speed and time on a steady climb using your power and total system weight.",
      fields:number("watts","Power (W)",250,20,1500)+number("totalKg","Rider, bike and gear (kg)",85,25,400,0.1)+
        number("gradient","Average gradient (%)",6,0,30,0.1)+number("distanceKm","Climb distance (km)",5,0.1,100,0.1)+
        number("cda","Drag area (m²)",0.32,0.15,0.8,0.01)+number("crr","Rolling resistance (Crr)",0.004,0.002,0.02,0.001),
      button:"Estimate climb",
      note:`Assumes steady power, no wind or stops, standard air density and 97.5% drivetrain efficiency. Real times vary. ${link("https://ocw.mit.edu/courses/es-010-chemistry-of-sports-spring-2013/359e8791459643970a1c4bdbd563f465_MITES_010S13_lec6.pdf","Cycling power model")}.`,
      render:input=>{
        const result=climbingEstimate(numbers(input));
        if(!result) return err;
        return '<div class="metric-grid">'+value("Estimated speed",format(result.kmh)+" km/h")+value("Estimated time",format(result.minutes)+" min")+value("Elevation gain",format(result.elevationM,0)+" m")+'</div>';
      }
    },
    pressure:{
      title:"Tyre Pressure Calculator",
      intro:"Adjust a verified manufacturer pressure for a small change in total system weight on the same setup.",
      fields:number("totalKg","Rider, bike and gear (kg)",85,30,180,0.1)+number("referenceKg","Reference total weight (kg)","",30,180,0.1)+
        number("tyreWidth","Measured tyre width (mm)",28,23,40,0.1)+
        select("tyreType","Tyre and rim setup",[["hooked","Hooked rim, with tube"],["tubeless","Hooked rim, tubeless"],["hookless","Hookless rim, approved tubeless"]])+
        select("surface","Riding surface",[["smooth","Smooth asphalt"],["rough","Rough asphalt"],["wet","Wet road"]])+
        number("frontBar","Manufacturer reference front (bar)","",1,10,0.01)+number("rearBar","Manufacturer reference rear (bar)","",1,10,0.01)+
        number("minBar","Highest permitted minimum (bar)","",0.5,10,0.01)+number("maxBar","Lowest permitted maximum (bar)","",0.5,10,0.01)+
        '<label class="field reference-confirm"><input type="checkbox" name="confirmed" required value="yes"><span>I confirmed the reference matches this tyre, rim, surface and load distribution.</span></label>',
      button:"Estimate pressure",
      empty:"Enter the equipment-specific reference pressures and limits first.",
      note:`Use a reference for the same measured width, tyre casing, rim, surface and load distribution; confirm compatibility and pressure limits for both tyres and rims. This proportional estimate is not a universal recommendation. If unsure, use the ${link("https://www.sram.com/en/zipp/campaigns/know-your-tire-pressure","Zipp pressure guide")} or ${link("https://www.schwalbe.com/en/technology-faq/tire-pressure/","Schwalbe pressure guidance")}.`,
      render:input=>{
        // Hookless maximum: never exceed the user's equipment-specific limit or 5 bar.
        const data=numbers(input);
        if(input.confirmed!=="yes")return err;
        if(input.tyreType==="hookless") data.maxBar=Math.min(data.maxBar,5);
        const result=relativeTyrePressure(data);
        if(!result) return "<p>No estimate: check the reference, tyre/rim limits and weight change. A change greater than 20% requires new equipment-specific guidance.</p>";
        // Display enough decimals to avoid rounding over a user-entered limit.
        return table(["Wheel","Pressure (bar)","Pressure (psi)"],[
          ["Front",format(result.frontBar,2),format(result.frontPsi,1)],
          ["Rear",format(result.rearBar,2),format(result.rearPsi,1)]
        ])+"<p>Verify the result against your manufacturer's guidance before riding.</p>";
      }
    },
    upgrades:{
      title:"Bike Upgrade Finder",
      intro:"Prioritise upgrades based on your current setup, riding problem and budget.",
      fields:select("goal","Main priority",[["comfort","Comfort"],["grip","Grip and reliability"],["climbing","Easier climbing"],["indoor","Indoor training"],["speed","Speed and efficiency"]])+
        select("current","Current condition",[["worn","Worn or due for service"],["standard","Working standard equipment"],["upgraded","Already upgraded"]])+
        select("group","Drivetrain",[["unknown","Not sure"],["shimano","Shimano road"],["sram","SRAM road AXS"],["other","Other drivetrain"]])+
        number("budget","Available budget",150,1,10000)+select("currency","Currency",[["DKK","DKK"],["EUR","EUR"],["USD","USD"],["GBP","GBP"]]),
      configure:form=>{form.elements.currency.value=language==="da"?"DKK":"EUR";},
      button:"Find upgrades",
      empty:"Choose your priorities and budget to see a suggested allocation.",
      note:`Budget allocations are planning suggestions, not shop prices. Inspect worn or damaged parts before riding and verify component fit. See ${link("/guides/budget-bike-upgrades","Budget road bike upgrades")}.`,
      render:input=>{
        const suggestions={
          comfort:[["Check bike fit and contact points","Adjust existing setup before buying."],["Handlebar tape and contact comfort","Choose compatible materials and fit."],["Tyres and pressure","Check clearance and permitted pressure."]],
          grip:[["Inspect tyres, brakes and drivetrain","Replace worn or damaged safety-critical parts first."],["Repair kit","Carry suitable spares for your setup."],["Tyre condition and pressure","Verify rim compatibility and clearance."]],
          climbing:[["Review current gearing","Compare cadence and speed before changing parts."],["Compatible cassette or chainring","Check derailleur capacity, chain length and freehub."],["Drivetrain service","Check wear before replacing components."]],
          indoor:[["Trainer compatibility","Check axle, freehub and cassette first."],["Fan and mat","Prioritise cooling and a stable setup."],["Sensors or adapters","Only buy parts required for your bike."]],
          speed:[["Tyre condition and rolling resistance","Check fit and pressure before buying."],["Drivetrain service","Clean and inspect worn parts."],["Riding position","Prioritise a comfortable sustainable position."]]
        };
        let items=suggestions[input.goal]; if(!items) return err;
        if(input.current==="worn" && input.goal!=="grip") items=[["Inspect tyres, brakes and drivetrain","Replace worn or damaged safety-critical parts first."],...items.slice(0,2)];
        const fractions=input.current==="upgraded"?[0.4,0.35,0.25]:[0.6,0.25,0.15];
        const money=new Intl.NumberFormat(language,{style:"currency",currency:input.currency,maximumFractionDigits:0});
        const budget=Number(input.budget), parts=[Math.floor(budget*fractions[0]),Math.floor(budget*fractions[1])];parts.push(budget-parts[0]-parts[1]);
        const follow=input.goal==="climbing"?link("/bike-gear-ratio-calculator","Bike Gear Ratio Calculator"):input.goal==="indoor"?link("/smart-trainer-finder","Smart Trainer Finder"):link("/tyre-pressure-calculator","Tyre Pressure Calculator");
        return table(["Suggested priority","Budget allocation","What to check"],items.map(([a,b],i)=>[a,money.format(parts[i]),b]))+
          (input.group==="sram"?`<p>${link("/sram-cassette-compatibility-checker","Cassette Compatibility")}</p>`:"")+`<p>${follow}</p>`;
      }
    },
    finder:{
      title:"Smart Trainer Finder",
      intro:"Compare the two supported direct-drive trainers against your axle, drivetrain and actual shop offers.",
      fields:select("axle","Bike rear axle",axles.slice(1))+select("freehub","Required freehub",freehubs.slice(1))+
        select("cassette","Cassette range",[["unknown","Not sure"],["30","10–30 T"],["36","10–36 T"],["other","Other cassette"]])+
        select("derailleur","SRAM road AXS rear derailleur",[["unknown","Unknown model"],["33","33 T max (supported road model)"],["36","36 T max (supported road model)"]])+
        select("currency","Currency",[["DKK","DKK"],["EUR","EUR"],["USD","USD"],["GBP","GBP"]])+
        number("budget","Available budget",500,1,100000)+optional(number("corePrice","CORE 2 total offer (incl. required parts)","",0.01,100000,0.01))+
        optional(number("suitoPrice","Suito-T total offer (incl. required parts)","",0.01,100000,0.01)),
      button:"Find trainers",
      empty:"Enter your bike details and actual offers if you have them.",
      note:`Compatibility is conditional on the exact bike, axle, freehub, cassette, derailleur and bundle. Prices are your own offers, not live shop prices. Check manufacturer specifications before buying.`,
      configure:form=>{form.elements.axle.value=getProfile().axle||"unknown";form.elements.freehub.value=getProfile().freehub||"unknown";form.elements.currency.value=language==="da"?"DKK":"EUR";},
      render:input=>{
        const money=new Intl.NumberFormat(language,{style:"currency",currency:input.currency,maximumFractionDigits:2});
        const rows=Object.entries(trainers).map(([id,t])=>{
          const price=Number(id==="core2"?input.corePrice:input.suitoPrice);
          const validPrice=price>0;
          let status=input.axle==="unknown"||!input.axle||input.freehub==="unknown"||!input.freehub?"Exact fit unverified":"Check exact fit";
          if(input.freehub==="other"||input.freehub==="xd") status="Verify available freehub";
          if(input.freehub==="xdr"&&input.cassette==="36"&&input.derailleur==="33") status="Selected cassette exceeds derailleur capacity";
          const checks=[t.adapters[input.axle]??"Verify the exact rear axle with the trainer manufacturer.",input.freehub==="xdr"?t.xdr:"Verify cassette and freehub against your exact drivetrain."];
          return [t.name,status,checks.join("<br>"),validPrice?money.format(price)+"<br>"+(price<=Number(input.budget)?"Within budget":"Over budget"):"Offer not entered",link(t.source,"Manufacturer specifications")];
        });
        return table(["Trainer","Fit assessment","Hardware checks","Budget","Source"],rows)+`<p>${link("/smart-trainer-comparison","Smart Trainer Comparison")} · ${link("/sram-cassette-compatibility-checker","Cassette Compatibility")}</p>`;
      }
    }
  };
}
