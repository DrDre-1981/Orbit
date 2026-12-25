// Ticket sets, prize money and the split-avoiding weights.
//
// One ticket: every line has the same chance, so no picker can improve it.
// Several tickets: overlap wastes coverage. Giving each ticket its own Mega Ball
// and its own white balls is the part of the game where an algorithm does help.

const SET_SIZES=[2,3,5,10,24];

// n lines (2-14, or 24) in the chosen strategy's taste.
// Every line has a different Mega Ball. Up to 14 lines share no white ball at all
// (14 x 5 = 70). With 24 lines, a second pass deals the last 10 from a fresh pool.
function ticketSet(n,id,weights){
 if(!Number.isInteger(n)||n<1||(n>14&&n!==24))throw new RangeError('Use 1 to 14 tickets, or 24.');
 const take=(pool,k,w)=>uniformSample(id==='random'?uniformSample(pool,k):weightedSample(pool,k,w),k);
 const first=Math.min(n,14);
 const deal=[...take(whiteNums,first*5,weights?.w)];
 if(n>first)deal.push(...take(whiteNums,(n-first)*5,weights?.w));
 const gold=take(goldNums,n,weights?.g);
 const lines=gold.map((g,i)=>[...deal.slice(i*5,i*5+5).sort(byNumber),g]);
 return lines;
}

const WHITE_SETS=population(70,5);
// Ways for five drawn whites to hit k of a ticket's five.
const waysWhite=k=>population(5,k)*population(65,5-k);
const THREE_PLUS=(waysWhite(3)+waysWhite(4)+waysWhite(5))/WHITE_SETS;
const ONE_PRIZE=1/24+23/24*THREE_PLUS;

// Exact chance that at least one ticket in a spread set wins something.
// n Mega Balls are covered outright. Otherwise a ticket needs 3+ whites, and two
// tickets with no white in common cannot both do that with five balls drawn.
function setChance(n){
 if(n===24)return 1;
 if(n>14)throw new RangeError('Exact formula covers 1 to 14 tickets, or 24.');
 return n/24+(24-n)/24*n*THREE_PLUS;
}
// The same number of independent Quick Picks, which can overlap.
const quickPickChance=n=>1-Math.pow(1-ONE_PRIZE,n);

// Prize money. Every $5 ticket has a random 2X, 3X, 4X, 5X or 10X multiplier with
// odds of 15, 10, 4, 2 and 1 in 32, so the average is exactly 3X.
// Key: white matches, then 1 if the Mega Ball matched. Base prize before multiplier.
const TICKET_COST=5,AVG_MULTIPLIER=(2*15+3*10+4*4+5*2+10)/32;
const BASE_PRIZE={'5,0':1e6,'4,1':10000,'4,0':500,'3,1':200,'3,0':10,'2,1':10,'1,1':7,'0,1':5};
const SMALL_PRIZES=Object.entries(BASE_PRIZE).reduce((s,[key,base])=>{
 const [w,g]=key.split(',').map(Number);
 return s+base*AVG_MULTIPLIER*waysWhite(w)/WHITE_SETS*(g?1/24:23/24);
},0);
// Average money back per ticket, before tax and assuming nobody shares the jackpot.
const averageBack=cash=>SMALL_PRIZES+cash/possibilities;
const breakEvenCash=(TICKET_COST-SMALL_PRIZES)*possibilities;
