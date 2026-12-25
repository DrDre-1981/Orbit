const $=id=>document.getElementById(id);
const icon=(name,cls="")=>`<svg class="ic ${cls}" aria-hidden="true"><use href="#shape-${name}"/></svg>`;
const micon=m=>`<span class="micon ${m.id}">${icon(m.icon)}</span>`;
const pad=n=>String(n).padStart(2,"0");
const pct=(v,d=2)=>(v*100).toFixed(d)+'%';
const belief=v=>v>=.0001?pct(v):v>0?'under 0.01%':'0%';
const money=v=>v>=100?'$'+Math.round(v).toLocaleString('en-US'):'$'+v.toFixed(2);
const number=n=>n.toLocaleString("en-US");
const fmt=(iso,opt={month:'short',day:'numeric',year:'numeric'})=>new Date(iso+'T12:00:00Z').toLocaleDateString('en-US',{...opt,timeZone:'UTC'});
const fmtShort=d=>fmt(d,{weekday:'short',month:'short',day:'numeric'});
const lineText=a=>a.slice(0,5).map(pad).join('  ')+'  +  Mega Ball '+pad(a[5]);
const selectHTML=(id,label,items,current)=>`<label class="select"><span class="sr">${label}</span><select id="${id}">${items.map(([val,name])=>`<option value="${val}"${String(val)===String(current)?' selected':''}>${name}</option>`).join('')}</select>${icon('right')}</label>`;
const drawsLink="https://www.texaslottery.com/export/sites/lottery/Games/Mega_Millions/Winning_Numbers/";
const sourceLink=(url,name)=>`<a href="${url}" target="_blank" rel="noopener noreferrer">${name}</a>`;
const storePrefix='lotto-luck-1-';
function readLocal(key){
 try{return JSON.parse(localStorage.getItem(storePrefix+key));}catch{return null;}
}
let storageOK=true;
function persist(key,val){
 try{localStorage.setItem(storePrefix+key,JSON.stringify(val));return true;}
 catch{storageOK=false;return false;}
}
let draws=bundled, currentStats, tests;
const extras=readLocal('extras');
if(Array.isArray(extras)&&checkRows(bundled.concat(extras)))draws=bundled.concat(extras);
let saved=readLocal('picks');
if(!Array.isArray(saved))saved=[];
saved=saved.filter(item=>item&&validLine(item.a)&&modeById(item.mode)&&typeof item.manual==='boolean');
let page='generator',mode='blend',line,locks=[],mbLock=0,manual=false,previous=[];
let timer,selectedDay,period=0,metric='prize',freqPeriod=0,freqPool='white',cell=0,hPage=0;
let comparison=null;
function freshData(){
 currentStats=statsFor(draws);tests=evaluatePast(draws);selectedDay=draws.length-1;hPage=0;
 $('footdata').textContent=draws.length+' draws  ·  '+fmt(draws[0][0])+' – '+fmt(draws[draws.length-1][0]);
}
function announce(msg){$('announce').textContent=msg;}
function notify(msg){
 clearTimeout(timer);$('toast').textContent=msg;$('toast').hidden=false;
 timer=setTimeout(()=>$('toast').hidden=true,2900);
}
function openDialog(title,body,kind=''){
 $('dialogTitle').textContent=title;$('dialog').className=kind;
 $('dcontent').innerHTML=body;
 if(!$('dialog').open)$('dialog').showModal();
 $('dialog').scrollTop=0;
}
const closeDlg=()=>$('dialog').close();
$('close').onclick=closeDlg;
$('dialog').addEventListener('click',e=>{
 const b=e.currentTarget.getBoundingClientRect();
 if(e.target===$('dialog')&&(e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom))closeDlg();
});
async function copyText(text){
 try{await navigator.clipboard.writeText(text);notify('Copied to clipboard');}
 catch{
   openDialog('Copy numbers','<p>Select the text below and use Copy on your device.</p><textarea id="manualcopy" readonly aria-label="Numbers to copy"></textarea>');
   $('manualcopy').value=text;$('manualcopy').focus();$('manualcopy').select();
 }
}
function route(next){
 page=next;
 for(const id of ['generator','backtest','history','saved'])$(id).hidden=id!==next;
 document.querySelectorAll('[data-route]').forEach(btn=>{
   if(btn.dataset.route===next)btn.setAttribute('aria-current','page');else btn.removeAttribute('aria-current');
 });
 if(next==='generator')renderPick();
 if(next==='backtest')renderTest();
 if(next==='history')renderHistory();
 if(next==='saved')renderSaved();
 window.scrollTo(0,0);
}
$('brand').onclick=()=>route('generator');
document.querySelectorAll('[data-route]').forEach(el=>el.onclick=()=>route(el.dataset.route));
const drawNew=(held=[],gold=0)=>sampleLine(mode,weightsFor(currentStats,mode),held,gold);
function remember(){
 previous.push({line:[...line],mode,manual,locks:[...locks],mbLock});
 if(previous.length>100)previous.shift();
}
function generate(nextMode=mode){
 remember();mode=nextMode;
 line=drawNew(locks,mbLock);manual=false;
 if(setMode!==mode){setMode=mode;dealSet();}
 renderPick(true);announce(modeById(mode).name+', '+lineText(line));
}
function refreshSaved(){
 const isSaved=saved.some(s=>lineKey(s.a)===lineKey(line));
 $('savedCount').textContent=saved.length;
 $('save').innerHTML=icon('save')+(isSaved?'Saved':'Save pick');
 $('save').setAttribute('aria-pressed',String(isSaved));
 $('save').title=isSaved?'Remove from saved picks':'Save this pick';
}
function toggleSave(){
 const idx=saved.findIndex(s=>lineKey(s.a)===lineKey(line));
 if(idx!==-1)saved.splice(idx,1);
 else saved.unshift({a:line.slice(),mode,manual});
 const ok=persist('picks',saved);
 notify((idx!==-1?'Pick removed':'Pick saved')+(ok?'':' for this session only'));
 refreshSaved();
}
function renderLocks(){
 const n=locks.length+Number(!!mbLock);
 $('balls').querySelectorAll('button').forEach((el,i)=>{
   const gold=i===5,held=gold?!!mbLock:locks.includes(line[i]);
   el.setAttribute('aria-pressed',String(held));
   el.setAttribute('aria-label',(held?'Unlock ':'Lock ')+(gold?'Mega Ball ':'white ball ')+line[i]);
   el.title=el.getAttribute('aria-label');
   el.querySelector('.pin').hidden=!held;
 });
 $('hint').innerHTML=n?`${icon('lock')}${n===6?'All six numbers locked':n+(n===1?' number':' numbers')+' locked'} <button id="unlock">Unlock all</button>`:`${icon('lock')} Tap a ball to lock it for the next pick`;
 if(n)$('unlock').onclick=()=>{locks=[];mbLock=0;renderLocks();announce('All numbers unlocked');};
 $('generate').disabled=n===6;
}
function renderPick(animate=false){
 const m=modeById(mode);
 $('pickLabel').innerHTML=icon(manual?'edit':m.icon)+(manual?'Custom pick':m.name);
 $('undo').hidden=!previous.length;
 $('balls').innerHTML=line.map((v,i)=>{
   const gold=i===5,held=gold?!!mbLock:locks.includes(v);
   return (gold?'<span class="plus" aria-hidden="true">+</span>':'')+
    `<button class="ball${gold?' mega':''}${animate&&!held?' fresh':''}" style="--index:${i}">${pad(v)}<span hidden class="pin">${icon('lock')}</span></button>`;
 }).join('');
 $('balls').querySelectorAll('button').forEach((el,i)=>{
   el.onclick=()=>{
     if(i===5)mbLock=mbLock?0:line[5];
     else if(locks.includes(line[i]))locks=locks.filter(n=>n!==line[i]);else locks.push(line[i]);
     renderLocks();
     announce((i===5?'Mega Ball ':'White ball ')+line[i]+(el.getAttribute('aria-pressed')==='true'?' locked':' unlocked'));
   };
   el.onanimationend=()=>el.classList.remove('fresh');
 });
 for(const btn of $('strategies').children)btn.setAttribute('aria-pressed',String(btn.dataset.id===mode));
 renderLocks();refreshSaved();
}
$('generate').onclick=()=>generate();
$('undo').onclick=()=>{
 if(!previous.length)return;
 ({line,mode,manual,locks,mbLock}=previous.pop());
 renderPick();announce('Restored '+lineText(line));
};
$('save').onclick=toggleSave;
$('copy').onclick=()=>copyText(lineText(line));
$('strategies').innerHTML=modes.map(m=>`<button class="choice" data-id="${m.id}">${micon(m)}<strong>${m.name}</strong><span class="radio"></span><span class="copy">${m.note}</span></button>`).join('');
for(const btn of $('strategies').children)btn.onclick=()=>{
 if(btn.dataset.id!==mode){generate(btn.dataset.id);if(locks.length===5&&mbLock)notify('All numbers are locked. Unlock a ball to change it.');}
};
// Ticket sets
let setMode=mode,setSize=3,setLines=[],cash=37.7;
const savedCash=readLocal('cash');
if(typeof savedCash==='number'&&savedCash>0&&savedCash<1e4)cash=savedCash;
function dealSet(){setLines=ticketSet(setSize,mode,weightsFor(currentStats,mode));renderSet();}
function renderSet(){
 for(const b of $('setsizes').children)b.setAttribute('aria-pressed',String(+b.value===setSize));
 const spread=setChance(setSize),plain=quickPickChance(setSize),cost=setSize*TICKET_COST;
 $('setstats').innerHTML=[
  ['Win any prize',pct(spread,1),'vs '+pct(plain,1)+' for '+setSize+' Quick Picks'],
  ['Cost',money(cost),setSize+' tickets at $5'],
  ['Average back',money(averageBack(cash*1e6)*setSize),'before tax, any numbers']
 ].map(([a,b,c])=>`<div><span>${a}</span><strong>${b}</strong><small>${c}</small></div>`).join('');
 $('setlist').innerHTML=setLines.map(a=>miniLine(a)).join('');
 $('setnote').textContent=setSize===24
  ?'Covers every Mega Ball, so one prize is guaranteed. The guarantee can be as small as $10 on $120 spent.'
  :'Each ticket has its own Mega Ball and shares no white balls, so none of them cover the same ground.';
 renderCash();
}
function renderCash(){
 const back=averageBack(cash*1e6);
 $('cashnote').innerHTML=`Each $5 ticket returns <strong>${money(back)}</strong> on average, or ${Math.round(back/TICKET_COST*100)}¢ per dollar. It would take a cash jackpot of about <strong>$${(breakEvenCash/1e9).toFixed(2)} billion</strong> to break even, before tax and with no one sharing it.`;
}
$('setsizes').innerHTML=SET_SIZES.map(n=>`<button value="${n}">${n}</button>`).join('');
for(const b of $('setsizes').children)b.onclick=()=>{setSize=+b.value;dealSet();announce(setSize+' tickets dealt');};
$('setdeal').onclick=()=>{dealSet();announce('New set dealt');};
$('setcopy').onclick=()=>copyText(setLines.map(lineText).join('\n'));
$('setsave').onclick=()=>{
 const known=new Set(saved.map(s=>lineKey(s.a)));
 const add=setLines.filter(a=>!known.has(lineKey(a))).map(a=>({a:a.slice(),mode,manual:false}));
 saved=[...add,...saved];const ok=persist('picks',saved);refreshSaved();
 notify((add.length?add.length+' tickets saved':'Already saved')+(ok?'':' for this session only'));
};
$('cash').oninput=e=>{const v=parseFloat(e.target.value);if(v>0&&v<1e4){cash=v;persist('cash',v);renderSet();}};
function miniLine(a,target=null){
 return `<div class="minirow${target?' compared':''}" role="img" aria-label="${lineText(a)}">`+a.map((v,i)=>{
   const hit=target&&(i===5?v===target[5]:target.slice(0,5).includes(v));
   return (i===5?'<span class="miniplus">+</span>':'')+`<span class="mini${i===5?' gold':''}${hit?' matched':''}">${pad(v)}</span>`;
 }).join('')+'</div>';
}
function editor(){
 let chosen=line.slice(0,5),g=line[5];
 const grid=(pool,gold)=>pool.map(n=>`<button class="num" value="${n}" aria-label="${gold?'Mega Ball':'White ball'} ${n}">${pad(n)}</button>`).join('');
 openDialog('Edit numbers',`<p>Choose your favorites. ${modeById(mode).name} will fill any empty spots.</p>
 <div class="between labelrow"><strong id="wcount"></strong><button class="link" id="clear">Clear all</button></div>
 <div class="numgrid" id="whitegrid">${grid(whiteNums,false)}</div>
 <div class="between labelrow"><strong id="gcount"></strong><span class="muted">Separate pool</span></div>
 <div class="numgrid goldgrid" id="goldgrid">${grid(goldNums,true)}</div>
 <div class="dactions"><button class="btn outline" id="cancel">Cancel</button><button class="btn primary" id="apply">Apply pick</button></div>`,'editdialog');
 function sync(){
   $('wcount').textContent='White balls  ·  '+chosen.length+' of 5';
   $('gcount').textContent='Mega Ball  ·  '+(g?1:0)+' of 1';
   for(const b of $('whitegrid').children){
     const on=chosen.includes(+b.value);
     b.setAttribute('aria-pressed',String(on));b.disabled=!on&&chosen.length===5;
   }
   for(const b of $('goldgrid').children)b.setAttribute('aria-pressed',String(+b.value===g));
   $('apply').textContent=chosen.length===5&&g?'Apply pick':(!chosen.length&&!g?'Generate pick':'Fill remaining');
 }
 $('whitegrid').onclick=e=>{
   if(!e.target.matches('button'))return;
   const n=+e.target.value;
   if(chosen.includes(n))chosen=chosen.filter(x=>x!==n);else if(chosen.length<5)chosen.push(n);
   sync();
 };
 $('goldgrid').onclick=e=>{if(e.target.matches('button')){const n=+e.target.value;g=g===n?0:n;sync();}};
 $('clear').onclick=()=>{chosen=[];g=0;sync();};
 $('cancel').onclick=closeDlg;
 $('apply').onclick=()=>{
   const a=drawNew(chosen,g);
   remember();
   locks=locks.filter(n=>chosen.includes(n));mbLock=(mbLock===g?g:0);
   manual=!!(chosen.length||g);
   line=a;closeDlg();renderPick(true);announce('Edited pick '+lineText(a));
 };
 sync();
}
$('edit').onclick=editor;
function explain(){
 const s=currentStats;
 openDialog('How it works',`<p>Choose a strategy to generate a new line. Tap any ball to keep its number through the next shuffle. Use <strong>Edit</strong> to choose numbers yourself.</p>
 <div class="methodlist">${modes.map(m=>`<div class="methoditem">${micon(m)}<div><h3>${m.name}</h3><p>${m.note}</p></div></div>`).join('')}</div>
 <h3>Inside this pick</h3><p>Each count comes from ${s.size} draws. The last column shows the weight used by ${modeById(mode).name} before any locks or manual edits. A weight of 1 is neutral.</p>
 <table class="weights"><thead><tr><th>Ball</th><th>Drawn</th><th>Last 20</th><th>Weight</th></tr></thead><tbody>
 ${line.map((n,i)=>{
   const gold=i===5,p=gold?s.gold:s.white,weight=weightsFor(s,mode)[gold?'g':'w'][n];
   return `<tr><td>${gold?'Gold ':'White '}${pad(n)}</td><td>${p.count[n]}</td><td>${draws.slice(-20).filter(r=>gold?r[6]===n:r.slice(1,6).includes(n)).length}</td><td>${weight.toFixed(2)}</td></tr>`;
 }).join('')}</tbody></table>
 <h3>What the Bayesian model believes</h3><p>It started at 50% “fair” and split the rest across six kinds of bias. After ${s.size} draws:</p>
 <table class="weights"><thead><tr><th>Theory</th><th>Start</th><th>Now</th></tr></thead><tbody>${theories.map((t,i)=>`<tr><td>${t.name}</td><td>${pct(t.prior,1)}</td><td>${belief(beliefs(s)[i])}</td></tr>`).join('')}</tbody></table>
 <details><summary>Selection math</summary>
 <p>For each number, start from its fair inclusion rate <em>p</em>, either 5/70 or 1/24. Compare its observed frequency with that rate using (hits + 28p) ÷ ((draws + 28)p). This adds 28 draws’ worth of neutral evidence to keep small samples from dominating.</p>
 <p>History blend averages that ratio with a recent version in which both hits and draws lose half their weight every 12 drawings. Cold numbers uses the reciprocal of the blend. These are fixed choices for the experiment.</p>
 <p>Bayesian runs seven theories side by side: a fair machine and six kinds of bias. Each theory bets on every drawing using earlier results, and Bayes’ rule shifts belief toward the ones that bet well. Its weights are the belief-weighted average. Fewer splits uses fixed weights of 0.6 for 1–12, 1 for 13–31 and 3 for 32–70. Those sizes are our guess at birthday picking.</p>
 <p>Each five-number set gets weight equal to the product of its five individual weights. A dynamic program adds the weights of all possible completions to sample a set without duplicates. Gold is sampled separately. Quick Pick uses uniform sampling without replacement for the whites. Randomness comes from the browser’s built-in random source.</p></details>
 <p class="notice">Weights change how often Lotto Luck picks a number. Every valid line still has the same chance in a fair drawing.</p>
 <div class="dactions"><button id="seetest" class="btn primary">${icon('test')} Compare strategies</button></div>`);
 $('seetest').onclick=()=>{closeDlg();route('backtest');};
}
$('method').onclick=explain;
$('rules').onclick=()=>openDialog('Rules & sources',`<h3>Mega Millions</h3>
 <p>Choose five distinct white balls from 1–70 and one gold Mega Ball from 1–24. The gold number can also appear among the whites. Drawings take place on Tuesdays and Fridays at 10 p.m. Central time.</p>
 <p>There are 12,103,014 possible sets of five whites. Multiply by 24 for <strong>290,472,336</strong> possible lines. For an independent, fair draw, every line has equal jackpot odds. Matching the Mega Ball or at least three white balls qualifies for a prize. A ticket costs $5 and includes a random 2X to 10X multiplier on every prize except the jackpot. California pays different amounts.</p>
 <p>${sourceLink("https://www.megamillions.com/how-to-play","Official rules and odds")} · ${sourceLink("https://www.megamillions.com/About/Security.aspx","Drawing procedures")}</p>
 <h3>Where the data comes from</h3><p>The built-in records cover ${bundled.length} drawings under the current rules, from ${fmt(bundled[0][0])} through ${fmt(bundled.at(-1)[0])}. ${draws.length>bundled.length?(draws.length-bundled.length)+' more came from your CSV. ':''}Use Draw history to import more results. The drawing schedule uses your device clock.</p>
 <p>Texas Lottery records for ${sourceLink(drawsLink+'print.html_160439026.html','2025')} and ${sourceLink(drawsLink+'index.html','past drawings')} · ${sourceLink(drawsLink+'download.html','CSV archive')}</p>
 <h3>Offline use</h3><p>Lotto Luck runs in your browser. Saved picks and added results stay in this browser when local storage is available. Private browsing, moving the file or clearing site data can remove access to them. Copy important lines somewhere safe.</p>
 <p class="notice">This independent experiment is for entertainment. It cannot predict a winning line, sell tickets or verify a claim. Check the official results for any real ticket.</p>`);
const metricNames={prize:'Any prize',white:'White matches',gold:'Mega Ball',relative:'All six'};
function renderTest(){
 $('backtest').innerHTML=`<div class="pageHead"><h1>Strategy backtest</h1>${selectHTML('period','Number of test drawings',[[0,'All '+tests.length+' draws'],[100,'Last 100 draws'],[50,'Last 50 draws'],[20,'Last 20 draws']],period)}</div>
 <article class="panel testpanel">
  <div class="between flow"><h2>How the picks compare</h2><button id="testinfo" class="link">${icon('info')} Test method</button></div>
  <p class="muted" id="testdates"></p>
  <div class="seg" id="metrics" aria-label="What to compare">${Object.entries(metricNames).map(([k,label])=>`<button value="${k}">${label}</button>`).join('')}</div>
  <div id="testchart"></div>
 </article>
 <div class="sectionhead flow"><h2>Replay a drawing</h2><div class="pager"><button class="square" id="prevday" aria-label="Previous drawing">${icon('right','flip')}</button><span id="selectday"></span><button class="square" id="nextday" aria-label="Next drawing">${icon('right')}</button></div></div>
 <article class="panel replay"><div class="starbg realrow"><strong>Actual numbers</strong><div id="actual"></div><span class="space"></span></div>
 <div id="replays"></div><div class="between playfoot"><p class="muted" id="playnote"></p><button class="btn outline" id="rerun">${icon('shuffle')} Resample</button></div></article>`;
 $('period').onchange=e=>{period=+e.target.value;selectedDay=draws.length-1;showTest();};
 for(const b of $('metrics').children)b.onclick=()=>{metric=b.value;showChart();};
 $('rerun').onclick=replay;
 $('prevday').onclick=()=>{selectedDay--;replay();};
 $('nextday').onclick=()=>{selectedDay++;replay();};
 $('testinfo').onclick=()=>openDialog('Test method',`<h3>One drawing at a time</h3><p>The first ${GAME.warmup} draws give the history-based methods a starting point. For each later draw, Lotto Luck calculates its weights using only earlier results. All ${modes.length} methods are scored on the same dates without locked balls. Choosing a shorter test period changes the dates scored and retains all available earlier history.</p>
 <h3>Why the results stay the same</h3><p>The chart averages across all the lines each strategy could have generated. For each real outcome, it adds the selection probabilities of every qualifying line. This removes the luck involved in testing just one random pick. You can still try one line per method in Replay.</p>
 <p>For example, if a method assigns 4% of its weight to lines that won any prize for that date, the score for that date is 4%. This measures overlap with the actual numbers. It doesn’t estimate future winnings.</p>
 <details><summary>Exact calculation</summary><p>Group the white balls by whether they were drawn. For each group, multiply the factors (1 + weight × x). The coefficient of xᵏ sums the weights of every subset of size k.</p><p>To score k matches, multiply the drawn group’s coefficient for k by the other group’s coefficient for 5 − k. Normalize the six totals to get a distribution. The Mega Ball match rate is its weight divided by the total gold weight.</p><p>For all six, the score is the geometric mean of the probabilities assigned to the exact drawn lines, divided by the uniform probability. This compares average log scores while keeping the reference at 1.00×.</p></details>
 <p class="notice">The strategies use chosen settings. Cold numbers scored 4.38% for any prize on the built-in draws against 4.33% for Quick Pick. When we replaced the real results with purely random ones 2,000 times, a gap that big or bigger appeared 36% of the time. Small differences over one set of past draws can occur by chance. No result establishes an advantage on a future fair draw.</p>`);
 showTest();
}
function tested(){return period?tests.slice(-period):tests;}
function showTest(){
 const set=tested();
 $('testdates').textContent=set.length+' test draws from '+fmt(set[0].row[0])+' to '+fmt(set.at(-1).row[0])+'. Each pick uses only earlier results.';
 $('selectday').innerHTML=selectHTML('replayDate','Replay date',set.slice().reverse().map(r=>[r.index,fmt(r.row[0])]),selectedDay);
 $('replayDate').onchange=e=>{selectedDay=+e.target.value;replay();};
 showChart();replay();
}
function showChart(){
 for(const b of $('metrics').children)b.setAttribute('aria-pressed',String(metric===b.value));
 const set=tested(),vals=modes.map(m=>summarize(set,m.id)[metric]);
 const F=v=>metric==='white'?v.toFixed(4):metric==='relative'?v.toFixed(3)+'×':pct(v);
 const max=metric==='white'?Math.max(.4,...vals)*1.06:metric==='relative'?Math.max(1,...vals)*1.08:Math.max(.05,...vals)*1.04;
 const descriptions={
  prize:'Share of possible picks that would have earned any prize, weighted by how often each strategy selects them.',
  white:'Average number of white balls matched per pick, out of five. White balls can match in any order.',
  gold:'Share of picks that matched the gold Mega Ball, regardless of how many white balls matched.',
  relative:'How much weight each strategy gave the actual six-number results, relative to Quick Pick. A score below 1.00× means less weight on the drawn lines by geometric average.'
 };
 $('testchart').innerHTML=`<p>${descriptions[metric]}</p>
 <div class="bars">${modes.map((m,i)=>`<div class="barrow"><span class="methodname">${micon(m)}${m.name}</span><span class="track"><span class="fill f${i}" style="width:${vals[i]/max*100}%"></span></span><strong>${F(vals[i])}</strong></div>`).join('')}</div>
 <div class="notice">${icon('info')}<span>These are exact averages over possible picks for past results. Differences can happen by chance. Every valid line still has a 1 in 290,472,336 chance of matching all six in a fair draw.</span></div>`;
}
function matchLabel(r){return r.jackpot?'All six matched':r.w+' white'+(r.mb?' + gold':'')+(r.prize?' · Prize':'');}
function replay(){
 const row=draws[selectedDay], outcome=row.slice(1), training=statsFor(draws.slice(0,selectedDay));
 $('prevday').disabled=selectedDay===tested()[0].index;$('nextday').disabled=selectedDay===draws.length-1;
 $('replayDate').value=selectedDay;
 $('actual').innerHTML=miniLine(outcome);
 $('replays').innerHTML=modes.map(m=>{
   const pick=sampleLine(m.id,weightsFor(training,m.id)),matches=match(pick,outcome);
   return `<div class="replayrow"><span class="methodname">${micon(m)}${m.name}</span>${miniLine(pick,outcome)}<span class="matchnote${matches.prize?' yes':''}">${matchLabel(matches)}</span></div>`;
 }).join('');
 $('playnote').textContent='One sample per strategy using '+selectedDay+' earlier draws. Rings mark matches. Resampling leaves the chart unchanged.';
}
function renderHistory(){
 $('history').innerHTML=`<div class="pageHead"><h1>Draw history</h1><button class="btn outline" id="import">${icon('upload')} Update draws</button></div>
 <article class="panel"><div class="between flow"><h2>Number frequency</h2>${selectHTML('freqperiod','Period for number frequency',[[0,'All '+draws.length+' draws'],[100,'Last 100 draws'],[50,'Last 50 draws'],[20,'Last 20 draws']],freqPeriod)}</div>
 <div class="between heathead"><div class="seg" id="pools" aria-label="Ball pool"><button value="white">White balls</button><button value="gold">Mega Ball</button></div>
 <div id="legend"></div></div>
 <div id="heatgrid"></div><div id="heatinfo" aria-live="polite"></div></article>
 <div class="sectionhead flow"><h2>Past drawings</h2><div class="pager"><span id="pageLabel"></span><button class="square" id="older" aria-label="Older results">${icon('right','flip')}</button><button class="square" id="newer" aria-label="Newer results">${icon('right')}</button></div></div>
 <article class="panel list" id="drawlist"></article>`;
 $('freqperiod').onchange=e=>{freqPeriod=+e.target.value;cell=0;heat();};
 $('import').onclick=importDialog;
 $('older').onclick=()=>{hPage++;drawPage();};
 $('newer').onclick=()=>{hPage--;drawPage();};
 for(const b of $('pools').children)b.onclick=()=>{freqPool=b.value;cell=0;heat();};
 heat();drawPage();
}
function heat(){
 for(const b of $('pools').children)b.setAttribute('aria-pressed',String(freqPool===b.value));
 const rows=freqPeriod?draws.slice(-freqPeriod):draws, gold=freqPool==='gold',nums=gold?goldNums:whiteNums;
 const count=statsFor(rows)[freqPool].count;
 const values=nums.map(n=>count[n]),max=Math.max(...values),min=Math.min(...values);
 if(!cell)cell=values.indexOf(max)+1;
 const colors=gold?['#fff5d7','#ffe99c','#ffda70','#fcc64d','#f2af26','#eb9a08']:['#f0efff','#dedafc','#c7bef9','#ac9ef5','#816de2','#5641c5'];
 $('legend').innerHTML='<span>'+min+'</span>'+colors.map(c=>`<i style="background:${c}"></i>`).join('')+'<span>'+max+' hits</span>';
 $('heatgrid').className=gold?'goldheat':'';
 $('heatgrid').innerHTML=nums.map(n=>{
   const level=Math.round(5*(count[n]-min)/Math.max(1,max-min));
   return `<button class="heat" value="${n}" aria-label="${gold?'Mega Ball':'White ball'} ${n} appeared ${count[n]} times" style="background:${colors[level]};color:${!gold&&level>=4?'#fff':'var(--ink)'}">${pad(n)}</button>`;
 }).join('');
 function show(){
   for(const b of $('heatgrid').children)b.setAttribute('aria-pressed',String(+b.value===cell));
   const last=rows.slice().reverse().find(r=>gold?r[6]===cell:r.slice(1,6).includes(cell));
   $('heatinfo').innerHTML=`<span class="mini${gold?' gold':''}">${pad(cell)}</span><div><strong>${count[cell]} of ${rows.length} draws (${pct(count[cell]/rows.length,1)})</strong> <span class="muted">${last?'Last seen '+fmt(last[0]):'No appearances in this period'}</span></div>`;
 }
 for(const b of $('heatgrid').children)b.onclick=()=>{cell=+b.value;show();};
 show();
}
function drawPage(){
 const start=hPage*8,rows=draws.slice().reverse().slice(start,start+8);
 $('older').disabled=start+8>=draws.length;$('newer').disabled=!hPage;
 $('pageLabel').textContent=(start+1)+'–'+(start+rows.length)+' of '+draws.length;
 $('drawlist').innerHTML=rows.map(row=>`<div class="historyrow"><strong>${fmt(row[0])}</strong>${miniLine(row.slice(1))}<button class="link" data-date="${row[0]}">Compare</button></div>`).join('');
 $('drawlist').querySelectorAll('button').forEach(b=>b.onclick=()=>{
   const r=draws.find(row=>row[0]===b.dataset.date),outcome=r.slice(1),result=match(line,outcome);
   openDialog(fmt(r[0]),`<h3>Actual numbers</h3>${miniLine(outcome)}<h3>Your current pick</h3>${miniLine(line,outcome)}<p><strong>${matchLabel(result)}</strong></p><p>Rings mark matching numbers. This compares your current line with a known result. Use Backtest to make picks with only the earlier results available.</p>`);
 });
}
function importDialog(){
 openDialog('Update draws',`<p>Lotto Luck includes ${draws.length} draws through <strong>${fmt(draws.at(-1)[0])}</strong>. To add newer results, download the Mega Millions CSV from the ${sourceLink(drawsLink+'download.html','Texas Lottery archive')} and choose it below.</p>
 <label class="picker">Texas Lottery CSV<input type="file" id="file" accept=".csv,text/csv,text/plain"></label>
 <p id="importmsg" role="status"></p>
 <p>Lotto Luck checks the date sequence and number ranges and ignores drawings before April 8, 2025. The file stays on this device. Import only the official, unedited archive.</p>
 ${draws.length>bundled.length?'<button class="link" id="reset">Restore built-in draw history</button>':''}
 <div class="dactions"><button class="btn outline" id="cancel">Cancel</button><button id="commit" class="btn primary" disabled>Add draws</button></div>`);
 let pending,token=0;
 $('cancel').onclick=closeDlg;
 $('file').onchange=async e=>{
   const file=e.target.files[0],nonce=++token,message=$('importmsg'),commit=$('commit');
   pending=null;commit.disabled=true;message.textContent='';
   if(!file)return;
   try{
     if(file.size>5e6)throw Error('This file is too large. Choose the official CSV, up to 5 MB.');
     const csv=await file.text();if(nonce!==token)return;
     const proposed=parseTexas(csv,draws);
     const delta=proposed.length-draws.length;
     if(!delta){message.textContent='Already up to date with this file.';return;}
     pending=proposed;commit.disabled=false;
     message.textContent=delta+' new draw'+(delta===1?'':'s')+' through '+fmt(proposed.at(-1)[0])+'.';
   }catch(err){message.textContent=err.message;}
 };
 function commit(rows){
   const ok=persist('extras',rows.slice(bundled.length));draws=rows;freshData();comparison=null;
   closeDlg();renderHistory();notify(ok?'Draw history updated':'Updated for this session only');
 }
 $('commit').onclick=()=>{if(pending)commit(pending);};
 if($('reset'))$('reset').onclick=()=>{
   openDialog('Restore original results?',`<p>This removes the ${draws.length-bundled.length} imported results from this browser. Your saved picks will stay here.</p><div class="dactions"><button class="btn outline" id="cancel">Cancel</button><button id="confirm" class="btn primary">Restore</button></div>`);
   $('cancel').onclick=closeDlg;$('confirm').onclick=()=>commit(bundled);
 };
}
function renderSaved(){
 const groups=saved.map(s=>lineText(s.a));
 $('saved').innerHTML=`<div class="pageHead"><h1>Saved picks</h1>${saved.length?'<button id="copyall" class="btn outline">'+icon('copy')+' Copy all</button>':''}</div>`+
 (!saved.length?`<article class="panel empty"><span class="micon blend">${icon('save')}</span><h2>No saved picks yet</h2><p>Choose Save pick on the generator to keep a line here. Then try a simulated draw or compare it with past results.</p><button id="return" class="btn primary">${icon('spark')} Open generator</button></article>`:
 `<article class="panel sim"><div class="between flow"><h2>Check your picks</h2><div class="pager">${selectHTML('against','Past draw to compare', [['off','Choose a past draw'],...draws.slice().reverse().map(r=>[r[0],fmt(r[0])])],comparison?.day||'off')}
 <button class="btn primary" id="simulate">${icon('dice')} Simulate draw</button></div></div>
 <div id="demoresult">${comparison?`<div class="starbg realrow"><strong>${comparison.day?fmt(comparison.day):'Simulated draw'}</strong>${miniLine(comparison.n)}<button id="dismiss" class="link">Clear</button></div><p>Rings mark matches. ${comparison.day?'This compares your picks with an already known result.':'Each simulated draw is independent and uses uniform random numbers.'}</p>`:'<p>Try a free random drawing or check all your saved picks against a past result.</p>'}</div></article>
 <div class="sectionhead"><h2>${saved.length} saved ${saved.length===1?'line':'lines'}</h2><span class="muted">${storageOK?'This browser only':'This session only'}</span></div>
 <article class="panel list savedlist">${saved.map((s,i)=>{
    const matches=comparison?match(s.a,comparison.n):null;
    return `<div class="savedrow"><div class="savedlabel"><strong>${s.manual?'Custom pick':modeById(s.mode).name}</strong>${matches?`<span class="matchnote${matches.prize?' yes':''}">${matchLabel(matches)}</span>`:''}</div>
    ${miniLine(s.a,comparison?.n)}<div class="pager"><button class="btn outline" data-load="${i}">Load</button><button class="square" data-copy="${i}" aria-label="Copy saved pick ${i+1}">${icon('copy')}</button><button class="square" data-remove="${i}" aria-label="Remove saved pick ${i+1}">${icon('trash')}</button></div></div>`;
 }).join('')}</article>`);
 if(!saved.length){$('return').onclick=()=>route('generator');return;}
 $('copyall').onclick=()=>copyText(groups.join('\n'));
 $('simulate').onclick=()=>{
   comparison={day:null,n:sampleLine('random')};renderSaved();$('simulate').focus({preventScroll:true});announce('Simulated draw '+lineText(comparison.n));
 };
 $('against').onchange=e=>{
   const day=e.target.value;
   comparison=day==='off'?null:{day,n:draws.find(r=>r[0]===day).slice(1)};
   renderSaved();
 };
 if($('dismiss'))$('dismiss').onclick=()=>{comparison=null;renderSaved();};
 $('saved').querySelectorAll('[data-copy]').forEach(b=>b.onclick=()=>copyText(groups[+b.dataset.copy]));
 $('saved').querySelectorAll('[data-load]').forEach(b=>b.onclick=()=>{
   const pick=saved[+b.dataset.load];remember();line=pick.a.slice();mode=pick.mode;manual=pick.manual;locks=[];mbLock=0;route('generator');announce('Loaded '+lineText(line));
 });
 $('saved').querySelectorAll('[data-remove]').forEach(b=>b.onclick=()=>{
   saved.splice(+b.dataset.remove,1);if(!saved.length)comparison=null;
   const ok=persist('picks',saved);refreshSaved();renderSaved();notify(ok?'Saved pick removed':'Removed for this session only');
 });
}
function schedule(){$('nextDate').textContent=fmtShort(nextDraw())+' · 10:00 PM CT';}
freshData();schedule();setInterval(schedule,60000);
$('cash').value=cash;line=drawNew();dealSet();route('generator');
