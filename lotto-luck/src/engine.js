// Exact weighted sampling and scoring for the 5/70 + 1/24 game.
// Each training slice ends BEFORE the outcome being scored.
const GAME = {whites:70, gold:24, count:5, prior:28, halfLife:12, warmup:30};
const bundled = __DRAW_DATA__;
const modes = [
 {id:"blend",name:"History blend",icon:"waves",note:"Give frequent and recently drawn numbers more weight."},
 {id:"cold",name:"Cold numbers",icon:"snow",note:"Favor numbers that appeared less often, especially lately."},
 {id:"random",name:"Quick Pick",icon:"dice",note:"Choose uniformly at random, with no history involved."},
 {id:"bayes",name:"Bayesian",icon:"test",note:"Learn from every draw how far to trust each theory. So far it trusts “fair.”"},
 {id:"solo",name:"Fewer splits",icon:"split",note:"Lean away from birthdays, so a jackpot is less likely to be shared."}
];
const modeById = id => modes.find(m=>m.id===id);
const listN = n => Array.from({length:n},(_,i)=>i+1);
const byNumber = (a,b)=>a-b;
const whiteNums=listN(GAME.whites),goldNums=listN(GAME.gold);
const population = (n,k)=>{let s=1; for(let i=1;i<=k;i++) s=s*(n-i+1)/i; return s;};
const possibilities=population(GAME.whites,5)*GAME.gold;
const zeroPool=n=>({count:new Float64Array(n+1), recent:new Float64Array(n+1)});
// evidence[i] is the running log Bayes factor of theory i against a fair machine.
const freshStats=()=>({size:0,mass:0,white:zeroPool(GAME.whites),gold:zeroPool(GAME.gold),evidence:theories.map(()=>0)});
// The Bayesian picker's rival explanations. "Fair" starts with half the belief and
// the six biased theories split the rest. Each one bets on every drawing using
// earlier results only, and belief moves toward whichever bet best.
const theories=[
 {name:"Fair machine",prior:1/2,weights:s=>weightsFor(s,"random")},
 {name:"Hot streaks (History blend)",prior:1/12,weights:s=>weightsFor(s,"blend")},
 {name:"Cold numbers are due",prior:1/12,weights:s=>weightsFor(s,"cold")},
 {name:"Some balls strongly favored",prior:1/12,weights:s=>biasWeights(s,28,false)},
 {name:"Some balls slightly favored",prior:1/12,weights:s=>biasWeights(s,200,false)},
 {name:"Overdue balls strongly favored",prior:1/12,weights:s=>biasWeights(s,28,true)},
 {name:"Overdue balls slightly favored",prior:1/12,weights:s=>biasWeights(s,200,true)}
];
function biasWeights(stats,prior,due){
 const f=(pool,p)=>Array.from(pool.count,hits=>{
   const v=(hits/p+prior)/(stats.size+prior);return due?1/v:v;
 });
 return {w:f(stats.white,5/70),g:f(stats.gold,1/24)};
}
// Posterior belief in each theory.
function beliefs(stats){
 const logs=theories.map((t,i)=>Math.log(t.prior)+stats.evidence[i]),top=Math.max(...logs);
 const raw=logs.map(v=>Math.exp(v-top)),total=raw.reduce((a,b)=>a+b,0);
 return raw.map(v=>v/total);
}
// Belief-weighted average of the theories' weights, each scaled to a mean of 1.
function bayesWeights(stats){
 const b=beliefs(stats),out={w:[1,...new Array(70).fill(0)],g:[1,...new Array(24).fill(0)]};
 theories.forEach((t,i)=>{
   const x=t.weights(stats);
   for(const [k,nums] of [['w',whiteNums],['g',goldNums]]){
     const mean=nums.reduce((s,n)=>s+x[k][n],0)/nums.length;
     for(const n of nums)out[k][n]+=b[i]*x[k][n]/mean;
   }
 });
 return out;
}
// Studies of real lottery tickets find small, birthday-range numbers overplayed.
// The sizes below are a judgment call, not a measurement of Mega Millions players.
const soloWeights=()=>({w:Array.from({length:71},(_,n)=>n>31?3:n>12?1:0.6),g:new Array(25).fill(1)});
const decay = Math.pow(0.5,1/GAME.halfLife);
function observe(stats,draw){
 theories.forEach((t,i)=>{if(i)stats.evidence[i]+=score(t.weights(stats),draw.slice(1)).log;});
 stats.size++; stats.mass=1+decay*stats.mass;
 for (const pool of [stats.white,stats.gold]) for(let i=1;i<pool.recent.length;i++) pool.recent[i]*=decay;
 for(let i=1;i<=6;i++){
   const pool=i===6?stats.gold:stats.white;
   pool.count[draw[i]]++; pool.recent[draw[i]]++;
 }
 return stats;
}
function statsFor(rows){return rows.reduce(observe,freshStats());}
function weightsFor(stats,id){
 if(id==="bayes")return bayesWeights(stats);
 if(id==="solo")return soloWeights();
 function weights(pool,p){
   return Array.from(pool.count,(hits,i)=>{
     if(id==="random")return 1;
     const full=(hits/p+GAME.prior)/(stats.size+GAME.prior);
     const recent=(pool.recent[i]/p+GAME.prior)/(stats.mass+GAME.prior);
     const mix=(full+recent)*0.5;
     return id==="cold"?1/mix:mix;
   });
 }
 return {w:weights(stats.white,5/70),g:weights(stats.gold,1/24)};
}
// A small buffer keeps the browser's random source fast, including in the simulator.
const randomWords=new Uint32Array(1024);
let wordPos=randomWords.length;
function word(){
 if(wordPos===randomWords.length){
   globalThis.crypto.getRandomValues(randomWords);wordPos=0;
 }
 return randomWords[wordPos++];
}
function unit(){return ((word()>>>5)*67108864+(word()>>>6))/9007199254740992;}
function uniformInt(n){
 const limit=Math.floor(4294967296/n)*n;
 let v;do{v=word();}while(v>=limit);
 return v%n;
}
function uniformSample(pool,k){
 const xs=pool.slice();
 for(let i=0;i<k;i++){
   const j=i+uniformInt(xs.length-i);
   [xs[i],xs[j]]=[xs[j],xs[i]];
 }
 return xs.slice(0,k);
}
// E[i][j] sums products of weights over all j-subsets in pool[i..].
// Include the current number with its exact conditional probability.
// In particular, holding a ball fixes membership, not its sorted position.
function weightedSample(pool,k,weights){
 if(k===0)return [];
 const n=pool.length,e=Array.from({length:n+1},()=>new Float64Array(k+1));
 e[n][0]=1;
 for(let i=n-1;i>=0;i--){
   e[i][0]=1;
   for(let j=1;j<=Math.min(k,n-i);j++) e[i][j]=e[i+1][j]+weights[pool[i]]*e[i+1][j-1];
 }
 const chosen=[];
 for(let i=0;i<n&&k>0;i++){
   if(n-i===k||unit()*e[i][k]<weights[pool[i]]*e[i+1][k-1]){
     chosen.push(pool[i]);k--;
   }
 }
 return chosen;
}
function sampleLine(id,weights,held=[],heldMB=0){
 const draw=(pool,k,w)=>id==="random"?uniformSample(pool,k):weightedSample(pool,k,w);
 const pool=whiteNums.filter(n=>!held.includes(n));
 const white=held.concat(draw(pool,5-held.length,weights?.w)).sort(byNumber);
 const mb=heldMB||draw(goldNums,1,weights?.g)[0];
 return [...white,mb];
}
function validLine(a){
 return Array.isArray(a)&&a.length===6&&new Set(a.slice(0,5)).size===5
 &&a.every((n,i)=>Number.isInteger(n)&&n>=1&&n<=(i===5?24:70));
}
function lineKey(a){return a.join('-');}
function match(a,b){
 let w=0;
 for(let j=0;j<5;j++)if(b.indexOf(a[j])>=0&&b.indexOf(a[j])<5)w++;
 const mb=a[5]===b[5];
 return {w,mb,prize:mb||w>=3,jackpot:w===5&&mb};
}
// The coefficient of x^j in the product of (1 + weight_i*x).
function sums(pool,w){
 const e=[1,0,0,0,0,0];
 for(const n of pool)for(let j=5;j>=1;j--)e[j]+=e[j-1]*w[n];
 return e;
}
// Split the pool into the five hits and the 65 misses. Their coefficients
// give the exact match distribution with no Monte Carlo sampling error.
function score(weights,outcome){
 const hits=outcome.slice(0,5), miss=whiteNums.filter(n=>!hits.includes(n));
 const yes=sums(hits,weights.w),no=sums(miss,weights.w);
 const q=yes.map((value,k)=>value*no[5-k]);
 const den=q.reduce((a,b)=>a+b,0);
 const probs=q.map(x=>x/den);
 const white=probs.reduce((s,v,i)=>s+v*i,0);
 const gold=weights.g[outcome[5]]/goldNums.reduce((s,n)=>s+weights.g[n],0);
 const prize=gold+(1-gold)*(probs[3]+probs[4]+probs[5]);
 const all=probs[5]*gold;
 return {white,gold,prize,all,log:Math.log(all*possibilities),probs};
}
function evaluatePast(rows){
 const out=[],stats=freshStats();
 for(let i=0;i<rows.length;i++){
   const row=rows[i];
   if(i>=GAME.warmup){
     const result={row,index:i};
     for(const m of modes)result[m.id]=score(weightsFor(stats,m.id),row.slice(1));
     out.push(result);
   }
   observe(stats,row);
 }
 return out;
}
function summarize(results,id){
 const data={};
 for(const name of ['white','gold','prize','log']){
   data[name]=results.reduce((s,r)=>s+r[id][name],0)/results.length;
 }
 data.relative=Math.exp(data.log);
 return data;
}
function drawDateOK(day){
 if(!/^\d{4}-\d{2}-\d{2}$/.test(day))return false;
 const d=new Date(day+'T00:00:00Z');
 return isFinite(d)&&d.toISOString().slice(0,10)===day&&[2,5].includes(d.getUTCDay());
}
function succeeding(day){
 const d=new Date(day+'T12:00:00Z');
 d.setUTCDate(d.getUTCDate()+(d.getUTCDay()===2?3:4));
 return d.toISOString().slice(0,10);
}
function checkRows(rows){
 return Array.isArray(rows)&&rows.every((r,i)=>Array.isArray(r)&&validLine(r.slice(1))&&drawDateOK(r[0])&&
    r.slice(1,6).every((n,k)=>!k||r[k]<n)&&(!i||r[0]===succeeding(rows[i-1][0])));
}
function centralNow(){
 const parts=new Intl.DateTimeFormat('en-US',{timeZone:'America/Chicago',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',hourCycle:'h23'}).formatToParts(new Date());
 const p=Object.fromEntries(parts.map(x=>[x.type,x.value]));
 return {date:p.year+'-'+p.month+'-'+p.day,hour:Number(p.hour)};
}
function nextDraw(){
 const now=centralNow(), d=new Date(now.date+'T12:00:00Z');
 if(now.hour>=22)d.setUTCDate(d.getUTCDate()+1);
 while(![2,5].includes(d.getUTCDay()))d.setUTCDate(d.getUTCDate()+1);
 return d.toISOString().slice(0,10);
}
// Accept only official-format records in the current game era. Imports cannot
// silently change bundled results. Validate every new date before committing.
function parseTexas(text,base,today=centralNow()){
 const byDate=new Map(base.map(r=>[r[0],r]));
 let recognized=0;
 for(const raw of text.replace(/^\uFEFF/,'').split(/\r\n|\r|\n/)){
   if(!raw.trim())continue;
   const f=raw.split(',').map(v=>v.trim().replace(/^"|"$/g,'').trim());
   if(/^game( name)?$/i.test(f[0])&&/^month$/i.test(f[1]))continue;
   if(!/^mega\s*millions$/i.test(f[0])||!f.slice(1,4).every(n=>/^\d+$/.test(n))||f.length<10)throw Error('Choose the Texas Lottery Mega Millions CSV with the game name, date and six numbers.');
   const dt=f[3]+'-'+f[1].padStart(2,'0')+'-'+f[2].padStart(2,'0');
   if(dt<bundled[0][0])continue;
   const nums=f.slice(4,10).map(Number);
   if(!drawDateOK(dt)||!validLine(nums)||!f.slice(4,10).every(n=>/^\d+$/.test(n)))throw Error('Invalid date or numbers in the current game format.');
   if(dt>today.date||(dt===today.date&&today.hour<22))throw Error('The file includes a drawing that has not taken place.');
   recognized++;
   const row=[dt,...nums.slice(0,5).sort(byNumber),nums[5]];
   if(byDate.has(dt)&&byDate.get(dt).join()!==row.join())throw Error('Results disagree for '+dt+'. Check the official file before updating.');
   byDate.set(dt,row);
 }
 if(!recognized)throw Error('No current-format Mega Millions results found.');
 const merged=[...byDate.values()].sort((a,b)=>a[0].localeCompare(b[0]));
 if(!checkRows(merged))throw Error('There is a gap in the drawing dates. Use the complete Texas Lottery CSV.');
 return merged;
}
