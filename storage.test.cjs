const src=require('fs').readFileSync('Travian.user.js','utf8'), assert=require('node:assert/strict');
const section=(a,b)=>src.slice(src.indexOf(a),src.indexOf(b,src.indexOf(a)));
const s={q:[],map:{}},bulkButton={},bulkGoal={value:6},location={pathname:'/resources'},village=()=>1,current=()=>false,siteConflict=()=>null,render=()=>{},snapshot=()=>{},buildTypes=new Map(),readSlotLevel=()=>5, say=console.log;
const document={querySelectorAll:()=>Array.from({length:18},(_,i)=>({dataset:{aid:i+1,gid:i%4+1},getClientRects:()=>[1]}))};
eval([section('const clean=t','\n'),section('function canonical','function fieldKey'),section('const rules={','function selectVillage'),section('function planQueue','function arrange'),section('function scanStep','scan.onclick'),section('bulkButton.onclick','function updateCount')].join('\n')+`
function addStore(g){s.map[g+10]={aid:g+10,gid:g,name:clean(names[g]),screen:'/dorf2.php',level:1}}
const save=()=>{},analyze=()=>{};
location.assign=path=>location.pathname=path;
bulkButton.onclick();assert.equal(location.pathname,'/village');
addStore(10);s.townAt=Date.now();scanStep();assert.equal(location.pathname,'/resources');
s.fieldsAt=Date.now();scanStep();assert.equal(s.q.length,0);
addStore(11);bulkButton.onclick();assert.equal(s.q.length,20);
assert.deepEqual(s.q.slice(0,2).map(gidOf),[10,11]);
s.q.splice(0,2);bulkButton.onclick();assert.equal(s.q.length,20);
bulkButton.onclick();assert.equal(s.q.length,20);
bulkGoal.value=7;bulkButton.onclick();assert.equal(s.q.length,39);
let w=1,c=1;
for(const j of s.q){
 const g=gidOf(j),cost=rules[g].cost[j.level];
 assert(Math.max(...cost.slice(0,3))<=caps[w]&&cost[3]<=caps[c]);
 if(g===10)w++;if(g===11)c++;
}
assert.equal(w,3);assert.equal(c,2);
s.q=[];s.map[20].level=3;s.map[21].level=2;
bulkButton.onclick();assert.equal(s.q.length,36);
`)
