// Recompute the NEWER Gemini file's MEAL_OPTIONS from its own ingredient text, using Gemini's own food table values (per 100 g).
const F={chk:[120,22.5,0,2.6],thigh:[145,19.7,0,7],liver:[119,17,.7,4.8],beef:[176,20,0,10],egg:[143,12.6,.7,9.5],qar:[98,11.5,3.4,4.3],tuna:[116,25.5,0,.8],fish:[128,26.2,0,2.7],
 yog:[61,3.5,4.7,3.3],gy:[73,10,3.8,1.9],milk:[46,3.3,4.8,1.5],ful:[110,7.6,19.6,.4],lentil:[352,24.6,63,1.1],lupin:[119,15.6,9.9,2.9],pasta:[371,13,75,1.5],rice:[360,7,79,.6],pot:[87,1.9,20.1,.1],oat:[389,16.9,66.3,6.9],bal:[250,9,50,1.5],toast:[247,12.5,41.3,3.4],
 jelly:[10,1.2,.5,0],ban:[89,1.1,22.8,.3],app:[52,.3,13.8,.2],straw:[32,.7,7.7,.3],orange:[47,.9,11.8,.1],pea:[567,25.8,16.1,49.2],pb:[588,25,20,50],oil:[884,0,0,100],cocoa:[228,19.6,57.9,13.7],veg:[20,1,4,.2],salad:[20,1,4,.2],sauce:[30,1.2,6,.3]};
const sum=a=>a.reduce((t,[id,g])=>t.map((v,i)=>v+F[id][i]*g/100),[0,0,0,0]).map(Math.round);
const G=[ // [id, stated kcal,P,C,F, ingredients]
['b1',530,35,56,18,[['egg',150],['qar',100],['bal',60],['app',100],['veg',100]]],
['b2',435,25,48,16,[['egg',150],['veg',100],['bal',60],['app',100]]],
['b3',520,33,68,13,[['ful',200],['egg',100],['bal',60],['salad',100]]],
['b4',515,31,64,15,[['oat',50],['milk',200],['egg',100],['ban',100]]],
['b5',410,33,38,14,[['qar',200],['toast',60],['veg',100],['pea',10]]],
['l1',635,56,76,10,[['pasta',85],['chk',200],['sauce',150],['salad',150]]],
['l2',620,52,72,12,[['chk',200],['rice',85],['veg',150],['oil',5]]],
['l3',650,44,72,20,[['pasta',85],['beef',150],['sauce',150],['salad',150]]],
['l4',540,47,68,8,[['pasta',80],['tuna',140],['sauce',150],['salad',100]]],
['l5',645,71,75,7,[['fish',250],['rice',90],['salad',150]]],
['l6',610,42,72,16,[['liver',100],['egg',100],['pasta',85],['sauce',150]]],
['l7',555,44,54,18,[['thigh',200],['pot',250],['salad',150]]],
['d1',515,41,40,21,[['qar',250],['egg',50],['bal',60],['oil',5],['salad',100]]],
['d2',425,39,48,8,[['chk',150],['pot',220],['salad',150]]],
['d3',375,41,34,8,[['tuna',140],['bal',60],['salad',200],['oil',5]]],
['d4',380,36,10,21,[['qar',200],['egg',100],['veg',150]]],
['d5',410,30,46,11,[['lentil',70],['egg',100],['salad',150]]],
['s1',345,13,41,15,[['jelly',150],['yog',170],['pea',20],['ban',100]]],
['s2',195,19,20,4,[['jelly',150],['gy',170],['straw',100]]],
['s3',315,14,49,8,[['oat',40],['ban',100],['egg',50]]],
['s4',265,14,36,8,[['yog',170],['cocoa',15],['oat',30]]],
['s5',190,17,24,3,[['jelly',150],['lupin',100],['orange',150]]],
['s6',260,10,31,12,[['yog',170],['pb',15],['app',150]]]];
console.log('id   stated(k P C F) | Atwater | recomputed (k P C F) | flags');
let bad=0;
for(const [id,k,p,c,f,ing] of G){const r=sum(ing),a=Math.round(p*4+c*4+f*9),fl=[];
 if(Math.abs(a-k)/k>.07)fl.push('macros->kcal '+(a-k));
 if(Math.abs(r[0]-k)/k>.1)fl.push('kcal '+(r[0]-k));if(Math.abs(r[1]-p)>6)fl.push('P '+(r[1]-p));if(Math.abs(r[2]-c)>9)fl.push('C '+(r[2]-c));
 if(fl.length)bad++;console.log(id.padEnd(3),`${k} ${p} ${c} ${f}`.padEnd(14),'|',a,'|',r.join(' '),'|',fl.join('; '));}
console.log('flagged',bad,'of',G.length);
const grp=(pre)=>G.filter(g=>g[0][0]===pre);
const env=i=>['b','l','d','s'].map(pre=>grp(pre).map(g=>g[i])).map(a=>[Math.min(...a),Math.max(...a)]).reduce((a,b)=>[a[0]+b[0],a[1]+b[1]]);
console.log('Gemini-v4 daily envelope kcal',env(1),'P',env(2),'C',env(3),'F',env(4));
const avg=i=>['b','l','d','s'].map(pre=>{const a=grp(pre).map(g=>g[i]);return a.reduce((x,y)=>x+y)/a.length}).reduce((x,y)=>x+y);
console.log('Gemini average day: kcal',Math.round(avg(1)),'P',Math.round(avg(2)),'C',Math.round(avg(3)),'F',Math.round(avg(4)));
console.log('Default day (b1,l1,d1,s1) =',530+635+515+345,'kcal',35+56+41+13,'P');
// groceries: Gemini weekly
const gro=[1.5*210,160,90,125,2*55,7*12,45,2.5*32,10*3,3*28,4*18,85];console.log('Gemini groceries weekly total',gro.reduce((a,b)=>a+b),'(PDF says 1375)');
