import test from "node:test";
import assert from "node:assert/strict";
globalThis.location=new URL("https://cyclingsetup.com/"+(process.env.TEST_LANG&&process.env.TEST_LANG!=="en"?process.env.TEST_LANG+"/":"")+"tools");
globalThis.NodeFilter={SHOW_TEXT:4};
globalThis.document={
  documentElement:{lang:""},title:"Cycling Setup",
  querySelector:()=>null,createTreeWalker:()=>({nextNode:()=>null}),
  body:{querySelectorAll:()=>[]}
};
const storage=()=>{const m=new Map();return{getItem:k=>m.get(k)??null,setItem:(k,v)=>m.set(k,v),removeItem:k=>m.delete(k)}};
globalThis.window={localStorage:storage(),sessionStorage:storage()};
const {extraTools}=await import("../dist/extra-tools.mjs");
const {language,translate}=await import("../dist/i18n.mjs");
const tools=extraTools({
  number:(name,label,v,min,max,step=1)=>`<label>${label}<input required name="${name}" type="number" value="${v}" min="${min}" max="${max}" step="${step}"></label>`,
  select:(name,label,options)=>`<label>${label}<select name="${name}">${options.map(([k,v])=>`<option value="${k}">${v}</option>`).join("")}</select></label>`,
  link:(url,label)=>`<a href="${url}">${label}</a>`,
  value:(label,answer)=>`<strong>${label}: ${answer}</strong>`,
  table:(columns,rows)=>JSON.stringify({columns,rows})
});
test("new tool configuration is complete and translated",()=>{
  assert.equal(Object.keys(tools).length,5);
  for(const tool of Object.values(tools)){
    assert.ok(tool.title&&tool.intro&&tool.fields&&tool.button&&tool.note);
    if(language!=="en"){
      for(const field of ["title","intro","button"])assert.notEqual(translate(tool[field]),tool[field],`${language}: ${tool[field]}`);
      for(const label of [...tool.fields.matchAll(/<label>([^<]+)<(?:input|select)/g)].map(x=>x[1])){
        // A handful of international acronyms are intentionally identical.
        if(!["FTP (W)","Currency","Budget"].includes(label))assert.ok(translate(label).length>0,label);
      }
    }
  }
});
test("new tool render results include calculated values and guardrails",()=>{
  assert.match(tools.climbing.render({watts:"250",totalKg:"85",gradient:"6",distanceKm:"5",cda:".32",crr:".004"}),/km\/h/);
  const reference={totalKg:"85",referenceKg:"80",frontBar:"4",rearBar:"4.2",minBar:"3",maxBar:"5",confirmed:"yes",tyreType:"hooked"};
  assert.match(tools.pressure.render(reference),/Pressure \(bar\)/);
  assert.match(tools.pressure.render({...reference,confirmed:""}),/Check the input/);
  assert.match(tools.pressure.render({...reference,totalKg:"130"}),/No estimate/);
  assert.match(tools.pressure.render({...reference,tyreType:"hookless",maxBar:"7",frontBar:"5",rearBar:"5.1"}),/No estimate/);
  const upgrade=tools.upgrades.render({goal:"climbing",current:"worn",group:"sram",budget:"500",currency:"DKK"});
  assert.match(upgrade,/Inspect tyres, brakes and drivetrain/);assert.match(upgrade,/Bike Gear Ratio Calculator/);
  const finder=tools.finder.render({axle:"148",freehub:"xdr",cassette:"36",derailleur:"33",currency:"EUR",budget:"500",corePrice:"450",suitoPrice:"600"});
  assert.match(finder,/Selected cassette exceeds derailleur capacity/);assert.match(finder,/Within budget/);assert.match(finder,/Over budget/);
  assert.match(finder,/separately sold Elite 12/);
  assert.match(tools.profile.render({ftp:"285",weight:"75",bike:"My bike"}),/Your setup is ready/);
});
