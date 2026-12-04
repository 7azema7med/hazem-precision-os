// Recomputes each coach option from ingredients (per-100g table) and compares with the PDF's stated numbers.
// Food table: USDA FoodData Central / Egyptian food composition approximations. [kcal,P,C,F,fiber]
const F={egg:[143,12.6,.7,9.5,0],qar:[95,12,3.5,3.5,0],bal:[260,9,53,1.5,5],oat:[389,16.9,66,6.9,10],chk:[120,22.5,0,2.6,0],thigh:[121,19.7,0,4.5,0],liver:[119,17,.7,4.8,0],beef:[137,21,0,5,0],tuna:[116,26,0,1,0],fish:[130,24,0,3,0],
 rice:[360,7,79,.6,1.3],ricec:[130,2.7,28,.3,.4],pot:[77,2,17,.1,2.2],pasta:[358,12.5,74,1.5,3],ful:[110,7.6,19,.5,5.4],lentil:[352,25,60,1.1,11],gy:[73,10,4,2,0],ly:[45,4,6,.5,0],milk:[46,3.4,4.8,1.5,0],pea:[567,25.8,16,49,8.5],oil:[884,0,0,100,0],
 ban:[89,1.1,23,.3,2.6],app:[52,.3,14,.2,2.4],straw:[32,.7,7.7,.3,2],date:[282,2.5,75,.4,8],veg:[20,1,4,.2,2],tjuice:[17,.8,4,.1,.4],tpaste:[82,4.3,19,.5,4],cocoa:[228,19.6,58,13.7,33],pb:[588,25,20,50,6],dchoc:[598,7.8,46,43,11]};
const S=(items)=>{const t=[0,0,0,0,0];items.forEach(([id,g])=>F[id].forEach((v,i)=>t[i]+=v*g/100));return t};
// [id, name, stated kcal,P,C,F, ingredients]
const O={
B:[['B1','أومليت',575,41,48,23,[['egg',150],['qar',150],['veg',100],['bal',80]]],
 ['B2','شكشوكة',585,38,54,23,[['egg',150],['veg',200],['oil',5],['qar',100],['bal',80]]],
 ['B3','شوفان باللبن',530,31,62,17,[['oat',60],['milk',250],['app',75],['egg',100]]],
 ['B4','فول',605,36,82,16,[['ful',200],['veg',150],['oil',5],['egg',100],['bal',80]]],
 ['B5','ساندوتش قريش',525,34,64,14,[['qar',200],['milk',30],['oil',5],['veg',100],['bal',80],['app',120]]],
 ['B6','بان كيك مالح',515,38,36,22,[['oat',50],['egg',150],['qar',100]]]],
L:[['L1','مكرونة+صدور',665,57,76,12,[['pasta',90],['tjuice',150],['tpaste',15],['chk',200],['oil',5],['veg',150]]],
 ['L2','مكرونة+كبدة',690,53,77,17,[['pasta',90],['tjuice',150],['tpaste',15],['liver',220],['oil',5],['veg',100]]],
 ['L3','فراخ تكا+أرز',675,56,82,12,[['chk',220],['ly',20],['rice',100],['oil',5],['veg',150]]],
 ['L4','فاهيتا+أرز',685,56,86,12,[['chk',220],['veg',150],['oil',5],['rice',100]]],
 ['L5','وراك+بطاطس',610,51,64,16,[['thigh',220],['pot',350],['veg',250],['oil',3]]],
 ['L6','كفتة+أرز',670,55,85,11,[['chk',220],['veg',50],['oat',8],['rice',100],['oil',5],['veg',100]]],
 ['L7','مفرومة+مكرونة',650,49,72,16,[['beef',180],['pasta',90],['tjuice',150],['veg',50]]],
 ['L8','تونة+مكرونة',580,50,68,10,[['tuna',140],['pasta',90],['ly',30],['veg',150]]],
 ['L9','سمك جاهز+أرز',665,66,72,10,[['fish',250],['ricec',250],['veg',150]]]],
D:[['D1','قريش كريمي',500,35,50,18,[['qar',200],['milk',30],['oil',10],['bal',80],['veg',150]]],
 ['D2','أومليت',530,39,46,21,[['egg',150],['qar',100],['veg',100],['bal',80]]],
 ['D3','صدور مشوحة+بطاطس',440,41,44,10,[['chk',160],['oil',5],['pot',250],['veg',100]]],
 ['D4','تونة',455,43,46,10,[['tuna',140],['oil',5],['veg',150],['bal',80]]],
 ['D5','شوربة عدس+بيض',520,35,68,13,[['lentil',80],['veg',150],['egg',100],['bal',40]]],
 ['D6','ساندوتش فراخ',430,42,45,8,[['chk',150],['ly',30],['bal',80],['veg',100]]]],
S:[['S2','جيلي+زبادي+فراولة',180,18,16,3,[['gy',170],['straw',100]]],
 ['S3','زبادي+موز+سوداني',330,22,33,13,[['gy',170],['ban',100],['pea',20]]],
 ['S4','بودنج كاكاو',265,21,31,6,[['gy',170],['oat',30],['cocoa',5]]],
 ['S5','بان كيك موز',335,16,46,9,[['oat',50],['egg',50],['ban',60],['milk',60]]],
 ['S6','تشيز كيك قريش',205,21,15,6,[['qar',150],['milk',45],['straw',100]]],
 ['S7','سموذي شوكولاتة موز',320,23,39,8,[['milk',250],['qar',100],['ban',100],['cocoa',5]]],
 ['S8','تمر+زبدة فول',165,3,26,7,[['date',25],['pb',10]]]]};
const at=(p,c,f)=>p*4+c*4+f*9;
console.log('id  stated(kcal P C F) | Atwater(stated macros) | recomputed from ingredients | flags');
const rows=[];
for(const k in O)for(const [id,n,kc,p,c,f,ing] of O[k]){
 const r=S(ing),a=at(p,c,f);
 const flags=[];
 if(Math.abs(a-kc)/kc>.06)flags.push('stated kcal vs macros '+Math.round(a-kc));
 if(Math.abs(r[0]-kc)/kc>.08)flags.push('ingredients kcal '+Math.round(r[0]-kc));
 if(Math.abs(r[1]-p)>5)flags.push('P '+Math.round(r[1]-p));
 if(Math.abs(r[2]-c)>8)flags.push('C '+Math.round(r[2]-c));
 if(Math.abs(r[3]-f)>4)flags.push('F '+Math.round(r[3]-f));
 console.log(id.padEnd(3),`${kc} ${p} ${c} ${f}`.padEnd(16),'|',Math.round(a),'|',r.slice(0,4).map(Math.round).join(' '),'F='+Math.round(r[4])+'g fiber |',flags.join('; '));
 rows.push({id,k,kc,p,c,f,rk:Math.round(r[0]),rp:Math.round(r[1]),rc:Math.round(r[2]),rf:Math.round(r[3]),fib:Math.round(r[4]),flags});
}
// Daily envelope: one of each meal + one dessert
const rng=(g,key)=>O[g].map(o=>o[key]);
const sum=(key)=>['B','L','D','S'].map(g=>[Math.min(...rng(g,key)),Math.max(...rng(g,key))]).reduce((a,b)=>[a[0]+b[0],a[1]+b[1]],[0,0]);
console.log('\nDaily envelope (B+L+D+one dessert), stated: kcal',sum(2),'P',sum(3),'C',sum(4),'F',sum(5));
const avg=(g,i)=>O[g].reduce((a,o)=>a+o[i],0)/O[g].length;
console.log('Average day: kcal',['B','L','D','S'].reduce((a,g)=>a+avg(g,2),0).toFixed(0),'P',['B','L','D','S'].reduce((a,g)=>a+avg(g,3),0).toFixed(0));
// Liver vitamin A
console.log('\nLiver: 220g chicken liver vit A (USDA raw 3296 ug RAE/100g)=',Math.round(3296*2.2),'ug RAE ; UL adults 3000 ug/day (EFSA 3000 / IOM 3000)');
// energy
const w=86,h=180,a=22,bmr=10*w+6.25*h-5*a+5;console.log('BMR',bmr,'TDEE@1.35',Math.round(bmr*1.35),'@1.45',Math.round(bmr*1.45),'@1.55',Math.round(bmr*1.55));
for(const af of [1.35,1.45,1.55]){const d=bmr*af-2050;console.log('af',af,'deficit',Math.round(d),'kg/wk',(d*7/7700).toFixed(2),'%BW/wk',(d*7/7700/w*100).toFixed(2))}
console.log('protein g/kg',(160/86).toFixed(2));
require('fs').writeFileSync(__dirname+'/recompute.json',JSON.stringify(rows,null,1));
