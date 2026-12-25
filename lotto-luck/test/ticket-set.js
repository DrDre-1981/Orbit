// Backtest numbers carried over from the first version must not move.
near(summarize(back,'blend').prize,0.04281178675224934);
near(summarize(back,'cold').prize,0.043777814032543556);
near(summarize(back,'random').prize,0.04333945247026889);
near(ONE_PRIZE,0.04333945247026889);

// Bayesian model: beliefs are a distribution, start at the prior, and favor "fair".
const b0=beliefs(freshStats()),b1=beliefs(stats);
b0.forEach((v,i)=>near(v,theories[i].prior));
near(b1.reduce((a,b)=>a+b,0),1);assert.ok(b1[0]>0.999);
// It must also be able to notice a rigged machine: 1-10 drawn 4 times as often.
const rig=Array.from({length:71},(_,n)=>n<=10?4:1);
const rigged=freshStats();
for(let i=0;i<400;i++)observe(rigged,['x',...weightedSample(whiteNums,5,rig),1+uniformInt(24)]);
assert.ok(beliefs(rigged)[0]<0.01,'should reject fair, got '+beliefs(rigged)[0]);

// Ticket sets: valid, distinct, no shared Mega Ball, no shared white up to 14.
for(const n of [1,...SET_SIZES,14])for(const m of modes)for(let t=0;t<60;t++){
 const set=ticketSet(n,m.id,weightsFor(stats,m.id));
 assert.equal(set.length,n);assert.ok(set.every(validLine));
 assert.equal(new Set(set.map(a=>a[5])).size,n);
 if(n<=14)assert.equal(new Set(set.flatMap(a=>a.slice(0,5))).size,5*n);
}
assert.throws(()=>ticketSet(20,'random'));
near(setChance(1),ONE_PRIZE);near(setChance(3),0.12958197850551936);
assert.equal(setChance(24),1);

// The exact formula agrees with simulated drawings (5 standard errors).
for(const n of [3,10]){
 const set=ticketSet(n,'random'),N=200000;let win=0;
 for(let i=0;i<N;i++){const d=sampleLine('random');if(set.some(a=>match(a,d).prize))win++;}
 const p=setChance(n);assert.ok(Math.abs(win/N-p)<5*Math.sqrt(p*(1-p)/N),n+': '+win/N+' vs '+p);
}
// Prize odds match the official table, and the average multiplier is 3X.
near(AVG_MULTIPLIER,3);
const oneIn=(w,g)=>1/(waysWhite(w)/WHITE_SETS*(g?1/24:23/24));
for(const [w,g,odds] of [[5,0,12629232],[4,1,893761],[4,0,38859],[3,1,13965],[3,0,607],[2,1,665],[1,1,86],[0,1,35]])
 assert.equal(Math.round(oneIn(w,g)),odds);
console.log({setChance:SET_SIZES.map(n=>[n,setChance(n),quickPickChance(n)]),SMALL_PRIZES,back377:averageBack(37.7e6),breakEvenCash,fair:b1[0]});
console.log('All checks passed.');
