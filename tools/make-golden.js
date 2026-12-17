const fs=require('fs'),vm=require('vm'),path=require('path');
const ROOT='/home/user/spirit-town-board';
const ctx={window:{},Math,Map,Set,console,Object,Array,JSON,Number,performance:{now:()=>0}};
vm.createContext(ctx);
for(const f of ['src/input/input-interface.js','src/game/config.js','src/game/rng.js','src/game/ride.js','src/game/scenery.js','src/game/rhythm.js','src/game/beatmaps-data.js','src/game/unlock.js'])
  vm.runInContext(fs.readFileSync(path.join(ROOT,f),'utf8'),ctx,{filename:f});
const ST=ctx.window.SpiritTown;
const out={};
// rng
const r=ST.makeRng(1); out.rng1=[r(),r(),r(),r(),r()]; const r2=ST.makeRng(12345); out.rng12345=[r2(),r2(),r2()];
// ride script
function script(boost, choice){
  const ride=new ST.Ride(); if(boost) ride.setBoost(boost); if(choice) ride.setChoice(choice);
  const ev=[]; let lane=1;
  for(let i=0;i<5400;i++){
    if(i%97===0) lane=(lane+1)%3;
    const speed=Math.sin(i/200);
    const grab=(i%7)<2;
    ride.update(1/60,{speed,lane,grab},true);
    for(const e of ride.events) if(e.startsWith('route')||e==='spawn:routeKey'||e==='spawn:boostKey') ev.push(i+':'+e);
  }
  return {counts:ride.counts,collected:ride.collected,tunnels:ride.tunnelsDone,distance:ride.distance,route:ride.route,pickups:ride.pickups.length,events:ev};
}
out.ride=script();
out.rideBoost=script({keysAt:ST.CONFIG.firstRun.cartKeysAt,weights:ST.CONFIG.firstRun.cartWeights});
out.rideChoice=script(null,{route:'alt',lantern:'pink'});
// scenery
const sc=ST.Scenery.build(1); out.scenery={main:sc.main.length,alt:sc.alt.length,first:sc.main.slice(0,5),altFirst:sc.alt.slice(0,3)};
// rhythm
function hash(str){let h=2166136261;for(let i=0;i<str.length;i++){h^=str.charCodeAt(i);h=Math.imul(h,16777619);}return h>>>0;}
out.hashMain=hash('main-theme');
const map=ST.BEATMAPS['main-theme'];
const quick=ST.Rhythm.buildChart(map,{level:0,every:4,seed:hash('main-theme'),sparseGapSec:2});
out.quick={n:quick.notes.length,source:quick.source,first:quick.notes.slice(0,24).map(n=>[n.t,n.lane])};
const tut=ST.Rhythm.buildTutorialChart(map,ST.CONFIG.rhythmTutorial);
out.tut={n:tut.notes.length,duration:tut.duration,repeats:tut.repeats,first:tut.notes.slice(0,30).map(n=>[n.t,n.lane]),last:tut.notes.slice(-5).map(n=>[n.t,n.lane])};
const k='maple_leaf_rag/rock'; const m2=ST.BEATMAPS[k];
const ch2=ST.Rhythm.buildChart(m2,{level:0,seed:hash(k),sparseGapSec:2});
out.rock={key:k,hash:hash(k),n:ch2.notes.length,source:ch2.source,first:ch2.notes.slice(0,12).map(n=>[n.t,n.lane])};
const ch3=ST.Rhythm.buildChart(ST.BEATMAPS['the_entertainer/piano'],{level:2,seed:hash('the_entertainer/piano')});
out.hard={n:ch3.notes.length,first:ch3.notes.slice(0,12).map(n=>[n.t,n.lane])};
// session
const s=new ST.Rhythm.RhythmSession(quick,{goodSec:0.18,starEvery:5});
const res=[];for(const n of quick.notes.slice(0,12)){ s.update(n.t-0.01); res.push(s.press(n.lane,n.t+0.05)); }
out.session={res,rewards:s.rewards,streak:s.streak,lit:s.lit};
fs.writeFileSync('golden.json',JSON.stringify(out,null,1));
// beatmaps json for kotlin
const bm={};for(const [key,v] of Object.entries(ST.BEATMAPS)){bm[key]=Object.assign({},v,{audio:v.audio.replace(/^assets\//,'')});}
fs.writeFileSync('beatmaps.json',JSON.stringify(bm));
console.log(JSON.stringify(out).slice(0,1500));
