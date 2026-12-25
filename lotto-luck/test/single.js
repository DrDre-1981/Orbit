// Checks for the original single-line engine. All synthetic dates are parser test fixtures.
const near=(a,b,t=1e-10)=>assert.ok(Math.abs(a-b)<t,a+' vs '+b);
assert.equal(possibilities,290472336);assert.ok(checkRows(bundled));
assert.equal(bundled.length,179);
const stats=statsFor(bundled);
let back=evaluatePast(bundled);
for (const m of modes){
 const wt=weightsFor(stats,m.id);
 assert.ok(wt.w.every(w=>w>0)&&wt.g.every(w=>w>0));
 for(let i=0;i<3000;i++){
  const held=[1,2,26,53,70].slice(0,i%6),gold=i%7===0?1:0;
  const a=sampleLine(m.id,wt,held,gold);
  assert.ok(validLine(a));assert.ok(held.every(n=>a.slice(0,5).includes(n)));if(gold)assert.equal(a[5],gold);
  assert.ok(a.slice(1,5).every((v,k)=>a[k]<v));
 }
 for(let t of back){
  const s=t[m.id];near(s.probs.reduce((a,b)=>a+b,0),1);
  if(m.id==='random'){
    near(s.all,1/290472336,1e-22);near(s.white,25/70);near(s.gold,1/24);
    for(let k=0;k<6;k++)near(s.probs[k],population(5,k)*population(65,5-k)/population(70,5));
  }
  assert.ok(s.prize>=s.gold&&s.gold>s.all&&s.prize<=1);
 }
 console.log(m.name,summarize(back,m.id));
}
assert.deepEqual(evaluatePast(bundled.slice(0,113)),back.slice(0,83));
let mod=bundled.slice();mod[71]=[mod[71][0],1,2,3,4,5,1];
assert.deepEqual(evaluatePast(mod).slice(0,41),back.slice(0,41));
assert.deepEqual(match([1,3,5,8,12,7],[1,3,5,8,12,7]),{w:5,mb:true,prize:true,jackpot:true});
assert.deepEqual(match([1,2,3,4,5,6],[6,7,8,9,10,1]),{w:0,mb:false,prize:false,jackpot:false});
assert.deepEqual(match([1,2,3,4,5,6],[6,7,8,9,10,6]),{w:0,mb:true,prize:true,jackpot:false});
assert.equal(match([1,2,3,4,5,6],[1,2,3,6,7,8]).prize,true);
assert.equal(match([1,2,3,4,5,6],[1,2,6,7,8,9]).prize,false);
const mk=r=>{const [yr,mo,d]=r[0].split('-');return ['Mega Millions',mo,d,yr,...r.slice(1)].join(',');};
const csv=['Mega Millions,2,14,2025,2,3,4,5,6,25,3',...bundled.map(mk)].join('\n');
const fake={date:'2026-12-30',hour:22};
assert.deepEqual(parseTexas(csv,bundled,fake),bundled);
// Fictional test record for the next available date, never used in the app.
const addition='Mega Millions,12,25,2026,66,12,13,9,7,9';
assert.equal(parseTexas(csv+'\n'+addition,bundled,fake).length,180);
for (const bad of ['bad text',addition.replace(',25,',',29,'),addition.replace(',25,',',28,'),addition.replace('66','71'),addition.replace('66','12'),addition.replace(',25,',',22,'),addition+'99']){
 assert.throws(()=>parseTexas(bad,bundled,fake));
}
assert.throws(()=>parseTexas(addition,bundled,{date:'2026-12-25',hour:18}));
