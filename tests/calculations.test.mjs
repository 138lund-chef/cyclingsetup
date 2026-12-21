import test from "node:test";
import assert from "node:assert/strict";
import {estimateFtp,powerToWeight,powerZones,gearSpeed,cassetteCompatibility,climbingEstimate,relativeTyrePressure} from "../dist/calculations.mjs";
import {createTrainingPlan,trainingPlanCsv,workoutZwo} from "../dist/training-plan.mjs";
import {normalizeProfile,getProfile,getFtp,rememberFtp,saveProfile,clearProfile} from "../dist/profile.mjs";
import {affiliateLink} from "../dist/affiliate-links.mjs";

test("existing calculators preserve arithmetic, unit conversions and continuous zones",()=>{
  assert.equal(estimateFtp(300),285);
  assert.equal(powerToWeight(250,62.5,"kg"),4);
  assert.ok(Math.abs(powerToWeight(250,62.5/0.45359237,"lb")-4)<1e-10);
  assert.equal(powerZones(250)[1][1],"138–187 W");
  for(let ftp=20;ftp<=1000;ftp++){
    const zones=powerZones(ftp);
    let next=Number(zones[0][1].match(/\d+/)[0])+1;
    for(let i=1;i<=4;i++){
      const [start,end]=zones[i][1].match(/\d+/g).map(Number);
      assert.equal(start,next);assert.ok(end>=start);next=end+1;
    }
    assert.equal(Number(zones[5][1].match(/\d+/)[0]),next);
  }
  const gear=gearSpeed(50,25,2100,90);
  assert.equal(gear.ratio,2);assert.equal(gear.development,4.2);assert.ok(Math.abs(gear.kmh-22.68)<1e-9);
  assert.match(cassetteCompatibility("xdr","36","33")[0],/Incompatible/);
  assert.match(cassetteCompatibility("xdr","30","36","suito","148")[0],/adapter/);
});

test("climb estimate: balances power, slower with more weight or grade, guards invalid inputs",()=>{
  const base={watts:250,totalKg:85,gradient:6,distanceKm:5};
  const r=climbingEstimate(base);assert.ok(r.kmh>10&&r.kmh<20);assert.ok(r.minutes>15&&r.minutes<30);
  const theta=Math.atan(.06), v=r.kmh/3.6;
  assert.ok(Math.abs(85*9.80665*(Math.sin(theta)+.004*Math.cos(theta))*v+.5*1.225*.32*v**3-250*.975)<1e-7);
  assert.ok(climbingEstimate({...base,totalKg:95}).kmh<r.kmh);
  assert.ok(climbingEstimate({...base,gradient:10}).kmh<r.kmh);
  assert.ok(climbingEstimate({...base,watts:300}).kmh>r.kmh);
  assert.equal(climbingEstimate({...base,distanceKm:0}),null);
  assert.equal(climbingEstimate({...base,gradient:-5}),null);
  assert.equal(climbingEstimate({...base,watts:NaN}),null);
});

test("tyre pressure uses verified reference and refuses unsafe bounds or extrapolation",()=>{
  const base={totalKg:90,referenceKg:85,frontBar:4,rearBar:4.2,minBar:3,maxBar:5};
  const r=relativeTyrePressure(base);
  assert.ok(Math.abs(r.frontBar-4*90/85)<1e-9);
  assert.ok(Math.abs(r.rearPsi-r.rearBar*14.5037738)<1e-9);
  for(const input of [{totalKg:120},{maxBar:4.2},{minBar:4.1},{referenceKg:0},{frontBar:NaN},{minBar:5,maxBar:4}])assert.equal(relativeTyrePressure({...base,...input}),null);
});

test("training plans and ZWO durations: 1,080 representative valid combinations",()=>{
  let count=0;
  for(const planFtp of [60,250,650]) for(const weekHours of [2.5,3,4,8,12])
  for(const rideDays of [2,3,4]) for(const planWeeks of [4,6,8])
  for(const [goal,effortMinutes] of [["five",0],["ten",0],["ftp",0],["endurance",0],["custom",3],["custom",8],["custom",20],["custom",30]]){
    const p=createTrainingPlan({planFtp,weekHours,rideDays,planWeeks,goal,effortMinutes});
    assert.ok(p);assert.equal(p.weeks.length,planWeeks);
    for(const week of p.weeks){
      assert.ok(week.minutes<=weekHours*60);
      assert.equal(week.rides.length,rideDays);
      assert.equal(week.rides.reduce((n,r)=>n+r.minutes,0),week.minutes);
      assert.equal(week.recovery,week.week%4===0||week.week===planWeeks);
      if(week.recovery)assert.ok(week.rides.every(r=>r.name==="Easy spin"));
      for(const ride of week.rides){
        assert.ok(ride.minutes>=20);assert.equal(ride.blocks.reduce((n,b)=>n+b.minutes,0),ride.minutes);
        assert.ok(ride.blocks.every(b=>b.minutes>0));
        const zwo=workoutZwo(ride,week.week);
        assert.ok(zwo.includes("<sportType>bike</sportType>"));
        assert.equal([...zwo.matchAll(/Duration="(\d+)"/g)].reduce((n,m)=>n+Number(m[1]),0),ride.minutes*60);
      }
    }
    const csv=trainingPlanCsv(p);assert.equal(csv.split("\r\n").length,1+planWeeks*rideDays);
    count++;
  }
  assert.equal(count,1080);
});

test("training input guards and XML escaping",()=>{
  const base={planFtp:250,weekHours:4,rideDays:3,planWeeks:4,goal:"five"};
  for(const patch of [{planFtp:59},{weekHours:2},{weekHours:13},{rideDays:5},{planWeeks:5},{goal:"custom",effortMinutes:31},{goal:"bad"}])
    assert.equal(createTrainingPlan({...base,...patch}),null);
  const ride=createTrainingPlan(base).weeks[0].rides[0];
  const xml=workoutZwo(ride,1,()=>'<a>&"');
  assert.match(xml,/&lt;a&gt;&amp;&quot;/);
});

test("profile storage is opt-in, bounded, clearable and robust when storage fails",()=>{
  const makeStorage=()=>{const m=new Map();return{getItem:k=>m.get(k)??null,setItem:(k,v)=>m.set(k,v),removeItem:k=>m.delete(k)}};
  globalThis.window={localStorage:makeStorage(),sessionStorage:makeStorage()};
  assert.equal(getFtp(),null);
  assert.equal(rememberFtp(285),true);assert.equal(getFtp(),285);assert.equal(getProfile().ftp,null);
  assert.equal(saveProfile({ftp:320,weight:75,bikeWeight:8,freehub:"xdr",axle:"142",trainer:"core2",bike:"My road bike"}),true);
  assert.equal(getFtp(),320);assert.equal(getProfile().weight,75);
  assert.equal(rememberFtp(1001),false);
  assert.equal(normalizeProfile({weight:0,bike:"x".repeat(200),trainer:"unknown"}).weight,null);
  assert.equal(normalizeProfile({bike:"x".repeat(200)}).bike.length,100);
  assert.equal(clearProfile(),true);assert.equal(getFtp(),null);
  Object.defineProperty(globalThis.window,"localStorage",{get(){throw new Error("blocked")}});
  assert.equal(saveProfile({ftp:320}),false);assert.equal(getProfile().ftp,null);
  assert.equal(affiliateLink("core2"),"");
  delete globalThis.window;
});
