// ==UserScript==
// @name         Travian TS9 • Lịch nâng cấp
// @version      1.1.58
// @match        https://ts9.x1.asia.travian.com/*
// @match        https://ts8.x1.international.travian.com/*
// @match        https://tlr.x2.europe.travian.com/*
// @match        https://ts2.x1.europe.travian.com/*
// @match        https://lobby.legends.travian.com/account*
// @grant        GM_openInTab
// @grant        GM_getValue
// @grant        GM_setValue
// @run-at       document-idle
// @noframes
// @grant        GM_registerMenuCommand
// @updateURL    https://raw.githubusercontent.com/vietnamthink4u/travian-script/main/Travian.user.js
// @downloadURL  https://raw.githubusercontent.com/vietnamthink4u/travian-script/main/Travian.user.js
// ==/UserScript==
(() => {
'use strict';
const lobbyOrigin='https://lobby.legends.travian.com';
const lobbyKey=id=>'travian.lobby.request.'+id;
if(location.origin===lobbyOrigin){
 const helper=location.hash.match(/^#resume-(ts[289]|tlr)$/)?.[1].toUpperCase();
 const note=document.createElement('div');
 note.style.cssText='position:fixed;bottom:16px;left:16px;background:#16372f;color:white;padding:14px;z-index:2147483647;border-radius:10px';
 const show=t=>{note.textContent=t;if(!note.isConnected)document.body.append(note)};
 const norm=t=>String(t||'').normalize('NFC').replace(/\s+/g,' ').trim().toLowerCase();
 function cards(){
  const matches={TS2:[],TS9:[],TS8:[],TLR:[]};
  const play=[...document.querySelectorAll('button,a,[role=button],input[type=button],input[type=submit],div,span')]
   .filter(e=>e.childElementCount<5&&/^(chơi ngay|play now)$/.test(norm(e.textContent||e.value))&&e.getClientRects().length);
  const buttons=new Set(play.map(e=>e.closest('button,a,[role=button]')||e));
  for(const b of buttons){
   if(b.matches(':disabled,[aria-disabled=true],.disabled')||b.closest('form [type=password]'))continue;
   for(let card=b.parentElement;card&&card!==document.body;card=card.parentElement){
    if([...buttons].some(x=>x!==b&&card.contains(x)&&!x.contains(b)&&!b.contains(x)))break;
    const text=norm(card.innerText);
    if(/đang xóa|đang xoá|deletion|deleting/.test(text))break;
    const id=/\btlr\b/.test(text)||card.querySelector('a[href^="https://tlr.x2.europe.travian.com/"]')?'TLR':/\beurope\s+2\b/.test(text)?'TS2':/\basia\s+9\b/.test(text)?'TS9':/\binternational\s+8\b/.test(text)?'TS8':'';
    if(id){matches[id].push(b);break}
   }
  }
  return matches;
 }
 const started=Date.now();
 function check(){
  if(!/^\/account\/?$/.test(location.pathname))return;
  const found=cards(),ids=(helper?[helper]:['TS2','TS9','TS8','TLR']).filter(id=>found[id].length===1);
  if(ids.length<(helper?1:2)&&Date.now()-started<12000)return setTimeout(check,750);
  const todo=ids.filter(id=>Date.now()-Number(localStorage.getItem(lobbyKey(id)))>120000);
  if(!todo.length)return show(ids.length?'Đã thử mở máy chủ gần đây. Kiểm tra các tab game.':'Chưa nhận diện được nút Chơi ngay của TS2, TS9, TS8 hoặc TLR.');
  const id=todo[0],b=found[id][0];
  for(const extra of todo.slice(1))GM_openInTab(lobbyOrigin+'/account#resume-'+extra.toLowerCase(),{active:false,insert:true});
  const now=Date.now();
  localStorage.setItem(lobbyKey(id),String(now));
  GM_setValue(lobbyKey(id),now);
  show('Đã chọn Chơi ngay · '+id+'. Nếu Edge chặn tab mới, hãy cho phép cửa sổ bật lên cho Lobby.');
  if(b.matches('a[target="_blank"]'))b.target='_self';
  b.click();
 }
 setTimeout(check,1200);
 return;
}
const worlds={'ts2.x1.europe.travian.com':'TS2','ts8.x1.international.travian.com':'TS8','ts9.x1.asia.travian.com':'TS9','tlr.x2.europe.travian.com':'TLR'},server=worlds[location.hostname];
if(!server)return;
const worldSpeed=server==='TLR'?2:1;
const base=server.toLowerCase()+'.queue.v2';
const pinKey=base+'.profile',tabKey=base+'.active';
const numberId=x=>/^[1-9]\d{0,14}$/.test(x||'')?String(x):'';
const nameKey=base+'.playerLabel';
const profilePin=()=>{
 const x=localStorage.getItem(pinKey)||'';
 return numberId(x)||(/^n[0-9a-f]{2,256}$/.test(x)?x:'');
};
const labelText=e=>e?.textContent?.trim().normalize('NFC').replace(/\s+/g,' ')||'';
const labelId=n=>'n'+Array.from(new TextEncoder().encode(n),x=>x.toString(16).padStart(2,'0')).join('');
const ownArea='#sidebarBoxHero,#sidebarBoxPlayer,#sidebarBoxVillagelist,#sidebarBoxVillage,.playerInfo,.playerVillage,.villageInfo,.villageHeader,.accountInfo,.playerBox,.playerDetails,.sidebarBoxPlayer';
const blocked='.report,.message,.ranking,.allianceMembers,#travian-identity-note,#ts9-control,form,.dialog,.chat,.playerList';
function labelNode(sel){
 if(!sel)return;
 const items=[...document.querySelectorAll(sel)].filter(e=>!e.closest(blocked)&&e.getClientRects().length);
 if(items.length===1)return items[0];
}
const sidebarNames=':is('+ownArea+',#sidebarBoxVillageInfo,#sidebarBoxVillageName,.villageNameBox,.villageDetails,.villageBox,.villageInformation) :is(.playerName,.playername,.player-name,.accountName,.userName,.username,.avatarName,[data-player-name],a[href="/profile"],a[href="/profile/overview"]),:is(#sidebarBoxVillage,.villageInfo,.playerVillage,.villageHeader,#sidebarBoxVillageInfo) .player,#sidebarBoxPlayer .name,#playerName,.playerInfo > .name';
function sidebarLabel(){
 const names=new Set();
 function collect(e){
  if(!e||!e.getClientRects().length||getComputedStyle(e).visibility==='hidden'||
     e.closest(blocked+',.listEntry,#villageNameField,.villageName,.villageList,button,[contenteditable]'))return;
  const n=labelText(e);
  if(n&&n.length<=32&&!/[<>@|:]/.test(n)&&!/^(profile|hồ sơ|dân số|population|loyalty|lòng trung thành|village|làng)$/i.test(n))names.add(n);
 }
 for(const e of document.querySelectorAll(sidebarNames+',#sidebarBoxVillage .playerName,#sidebarBoxActiveVillage .playerName,#sidebarBoxActiveVillage .player,#sidebarBoxActiveVillage .accountName,#sidebarBoxActiveVillage .avatarName,#sidebarBoxVillageName .player'))collect(e);
 // Some layouts put an unmarked owner line directly before the village editor.
 const village=labelNode('#villageNameField')||labelNode(':is(#sidebarBoxActiveVillage,#sidebarBoxVillage,.villageInfo,.playerVillage) .villageName');
 if(village){
  const box=village.getBoundingClientRect();
  for(let row=village,i=0;row&&row!==document.body&&i<3;row=row.parentElement,i++){
   const prev=row.previousElementSibling;
   if(!prev||!labelText(prev))continue;
   const r=prev.getBoundingClientRect();
   if(r.bottom<=box.top+3&&box.top-r.bottom<16&&Math.abs(r.left-box.left)<32&&
      !prev.querySelector('button,input,select,svg,br')&&String(prev.innerText||'').trim().split('\n').length===1)collect(prev);
   break;
  }
 }
 return names.size===1?[...names][0]:'';
}
function userLabel(){
 const saved=localStorage.getItem(nameKey);
 if(saved===sidebarNames)return sidebarLabel();
 return labelText(labelNode(saved))||sidebarLabel();
}
function choosePlayer(){
 notice('Bấm vào tên người chơi của bạn ở thanh bên phía trên tên làng. Không chọn tên làng.','Hủy',()=>location.reload());
 function pick(e){
  if(!e.isTrusted||e.target.closest('#travian-identity-note'))return;
  e.preventDefault();e.stopImmediatePropagation();
  document.removeEventListener('click',pick,true);
  const n=labelText(e.target);
  if(!n||n.length>32||e.target.closest(blocked+',.listEntry,#villageNameField,input,textarea,button')||/[<>@|]/.test(n))return notice('Chưa chọn được tên người chơi.','Chọn lại',choosePlayer);
  let sel='';
  for(let a=e.target;a&&a!==document.body;a=a.parentElement){
   const part=a.id?'#'+CSS.escape(a.id):a.localName+[...a.classList].filter(c=>/^[a-zA-Z_-]+$/.test(c)).map(c=>'.'+CSS.escape(c)).join('');
   sel=part+(sel?' > '+sel:'');
   if((sel.includes('.')||sel.includes('#'))&&labelNode(sel)===e.target)break;
  }
  if(labelNode(sel)!==e.target||!/[.#]/.test(sel))return notice('Không xác định được vị trí cố định của tên.','Chọn lại',choosePlayer);
  if(!confirm('Đây là tên người chơi của bạn trên '+server+'?\n'+n+'\nMỗi lần tải trang sẽ kiểm tra lại tên này.'))return choosePlayer();
  if(localStorage.getItem(pinKey)||labelText(labelNode(sel))!==n)return location.reload();
  localStorage.setItem(nameKey,sel);localStorage.setItem(pinKey,labelId(n));location.reload();
 }
 document.addEventListener('click',pick,true);
}
function uid(numericOnly=false){
 if(!numericOnly&&profilePin().startsWith('n')){
  const n=userLabel();return n?labelId(n):'';
 }
 const found=new Set();
 const clues=document.querySelectorAll('body[data-player-id],body[data-uid],[data-current-player-id],#sidebarBoxPlayer[data-player-id],#sidebarBoxHero [data-player-id],#sidebarBoxVillage [data-player-id],.playerInfo[data-player-id],.playerName[data-uid],.playerName[data-player-id],a[href*="profile"],a[href*="spieler"],a[href*="/player/"]');
 for(const e of clues){
  if(e.closest(blocked))continue;
  const own=e.closest(ownArea+',#header,.playerName,.playerProfile,.playerAccount,.ownPlayer,a.profile');
  if(!own&&!e.matches('body,[data-current-player-id]'))continue;
  const id=numberId(e.dataset.currentPlayerId||e.dataset.playerId||e.dataset.uid);
  if(id)found.add(id);
  if(!e.href)continue;
  const u=new URL(e.href,location.href);
  if(u.origin!==location.origin)continue;
  const n=numberId(u.pathname.match(/^\/(?:profile|player|spieler)(?:\/overview)?\/(\d+)(?:\/|$)/i)?.[1]||(/^\/(?:spieler|profile|player)(?:\.php)?\/?$/i.test(u.pathname)?['uid','playerId','player_id','id'].map(k=>u.searchParams.get(k)).find(Boolean):''));
  if(n)found.add(n);
 }
 return found.size===1?[...found][0]:'';
}
const ownLinks='#sidebarBoxVillagelist a[href*="newdid="],.villageList a[href*="newdid="],.listEntry a[href*="newdid="]';
function linkId(a){
 const u=new URL(a.href,location.href);
 return u.origin===location.origin?numberId(u.searchParams.get('newdid')):'';
}
function did(){
 const ids=new Set();
 for(const e of document.querySelectorAll('[data-current-village-id],body[data-village-id],#villageNameField[data-did],#sidebarBoxVillagelist .active[data-did],.listEntry.active[data-village-id]')){
  const n=numberId(e.dataset.currentVillageId||e.dataset.villageId||e.dataset.did);
  if(n)ids.add(n);
 }
 for(const e of document.querySelectorAll('#sidebarBoxVillagelist .active[data-village-id],.villageList .active[data-did],.listEntry.active[data-did],#villageNameField[data-village-id],.villageList [aria-current=true][data-village-id]')){
  const n=numberId(e.dataset.did||e.dataset.villageId);if(n)ids.add(n);
 }
 const links=[...document.querySelectorAll(ownLinks)];
 for(const a of links)if(a.closest('.active,[aria-current=true],[aria-current=page]')&&linkId(a))ids.add(linkId(a));
 if(!ids.size){
  const rows=[...document.querySelectorAll('#sidebarBoxVillagelist .listEntry,.villageList .listEntry,.villageList .village,.villageList .villageEntry,#sidebarBoxVillagelist .villageEntry')];
  const selected=rows.filter(e=>e.matches('.active,[aria-current=true]'));
  if(selected.length>1)return '';
  const row=selected[0]||(!links.length&&rows.length===1?rows[0]:null);
  if(!row&&rows.length>1)return '';
  const n=numberId(row?.dataset.did||row?.dataset.villageId);
  if(n)ids.add(n);
  const m=labelText(row).replace(/[\u200e\u200f\u202a-\u202e]/g,'').replace(/−/g,'-').match(/\(?\s*(-?\d{1,3})\s*\|\s*(-?\d{1,3})\s*\)?$/);
  if(!n&&m)return 'xy'+Number(m[1])+'_'+Number(m[2]);
 }
 if(!ids.size&&links.length===1&&linkId(links[0]))ids.add(linkId(links[0]));
 return ids.size===1?[...ids][0]:'';
}
const loginPage=()=>!!document.querySelector('input[type=password]')?.getClientRects().length||/^\/login(?:\.php)?\/?$/i.test(location.pathname);
function notice(text,action,fn){
 let box=document.getElementById('travian-identity-note');
 if(!box){
  box=document.createElement('aside');box.id='travian-identity-note';
  box.style.cssText='position:fixed;bottom:16px;left:16px;max-width:335px;background:#16372f;color:white;font:15px/1.5 Arial;z-index:2147483647;padding:16px;border-radius:12px';
  document.body.append(box);
 }
 box.textContent=server+' · '+text;
 if(action){
  const b=document.createElement('button');b.textContent=action;b.style.cssText='display:block;margin-top:10px;padding:6px';
  b.onclick=e=>{if(e.isTrusted)fn()};box.append(b);
 }
}
function readTab(){try{return JSON.parse(sessionStorage.getItem(tabKey)||'null')}catch{return null}}
const queueKey=(u,d)=>base+'.u'+u+'.v'+d;
function pause(k){
 try{const a=JSON.parse(sessionStorage.getItem(k));if(a){a.run=false;a.explore=false;delete a.tripAuto;delete a.tripPending;delete a.tripAt;sessionStorage.setItem(k,JSON.stringify(a))}}catch{}
}
if(typeof GM_registerMenuCommand==='function')GM_registerMenuCommand('Gỡ liên kết tài khoản '+server,()=>{
 if(confirm('Dừng lịch và gỡ liên kết trên Profile này? Hàng chờ cũ vẫn được giữ theo ID.')){
  const old=readTab();if(old)pause(queueKey(old.u,old.d));
  localStorage.removeItem(nameKey);localStorage.removeItem(pinKey);sessionStorage.removeItem(tabKey);location.reload();
 }
});
function boot(attempt=0,previousName=""){
 const old=readTab(),pin=profilePin(),u=uid(),d=did();
 const candidate=!pin&&!u&&d&&!loginPage()&&/^\/(resources|village|village\/resources|dorf[12]\.php)\/?$/.test(location.pathname)?sidebarLabel():'';
 const retry=()=>setTimeout(()=>boot(attempt+1,candidate),500);
 if(candidate&&candidate===previousName&&attempt>=2&&(!old||old.u===labelId(candidate))&&!localStorage.getItem(pinKey)){
  localStorage.setItem(nameKey,sidebarNames);
  localStorage.setItem(pinKey,labelId(candidate));
  return boot();
 }
 if(loginPage()){
  if(!pin||old?.u!==pin||!(numberId(old.d)||/^xy-?\d{1,3}_-?\d{1,3}$/.test(old.d)))return notice('Đăng nhập thủ công để xác nhận tài khoản của Profile.');
  const key=queueKey(pin,old.d);
  const state=JSON.parse(sessionStorage.getItem(key)||'null');
  if(!state?.run&&!state?.tripAuto&&!state?.explore)return notice('Lịch đang dừng. Đăng nhập để mở lại đúng làng.');
  sessionStorage.setItem(key+'.return','1');
  return launch(pin,old.d,true);
 }
 if(!u||!d){
  if(attempt<16)return retry();
  if(!u&&!pin)return notice('Không thấy ID số. Chọn tên tài khoản của bạn ở thanh bên để liên kết Profile này.','Chọn tên người chơi',choosePlayer);
  if(!u&&pin.startsWith('n'))return notice('Không thấy tên đã liên kết. Mở lại trang Tài nguyên.','Đọc lại',()=>boot());
  return notice('Tạm dừng. Chưa đọc được '+(!u?'ID người chơi':'ID làng')+'. Mở trang Tài nguyên hoặc trung tâm làng rồi thử lại.','Đọc lại',()=>boot());
 }
 if(!pin){
  return notice('Người chơi #'+u+' · làng #'+d+'. Chỉ liên kết nếu đây là tài khoản dành cho Profile Edge này.','Liên kết tài khoản #'+u,()=>{
   if(uid()!==u||did()!==d||localStorage.getItem(pinKey))return location.reload();
   localStorage.setItem(pinKey,u);location.reload();
  });
 }
 if(u!==pin){
  if(old?.u===pin)pause(queueKey(pin,old.d));
  if(pin.startsWith('n'))return notice('Sai tài khoản. Tên người chơi đã thay đổi. Đã dừng lịch.');
  return notice('Sai tài khoản. Profile đã liên kết #'+pin+', hiện là #'+u+'. Đã dừng. Hãy đăng nhập đúng tài khoản.');
 }
 if(old?.u===u&&old.d!==d){
  const k=queueKey(u,old.d);
  if(sessionStorage.getItem(k+'.return')==='1'&&JSON.parse(sessionStorage.getItem(k)||'null')?.run){
   const target=[...document.querySelectorAll(ownLinks)].find(a=>linkId(a)===old.d);
   if(!target&&attempt<12)return retry();
   if(target){
    sessionStorage.setItem(k+'.return','attempted');
    location.assign('/resources?newdid='+old.d);return;
   }
  }
  sessionStorage.removeItem(k+".tour");
  pause(k);
  if(sessionStorage.getItem(k+'.return')){
   sessionStorage.removeItem(k+'.return');
   return notice('Không trở lại được làng #'+old.d+'. Đã dừng lịch. Chọn lại làng trong game.');
  }
 }
 sessionStorage.setItem(tabKey,JSON.stringify({u,d}));
 sessionStorage.removeItem(queueKey(u,d)+'.return');
 document.getElementById('travian-identity-note')?.remove();
 launch(u,d,false);
}
boot();
function launch(account,home,wasLogin){
const key=queueKey(account,home);
const raidTabKey='travian.raidTab50';
const ticket=location.hash.match(/^#raid-([a-f0-9-]{36})$/i);
if(ticket){
 const token=raidTabKey+'.'+ticket[1];
 if(localStorage.getItem(token)!==key||sessionStorage.getItem(key))return notice('Không mở được tab Raid riêng. Mở lại từ đúng làng.');
 localStorage.removeItem(token);
 sessionStorage.setItem(raidTabKey,key);
 history.replaceState(history.state,'',location.pathname+location.search);
}
const raidOnly=sessionStorage.getItem(raidTabKey)===key;
if(sessionStorage.getItem(raidTabKey)&&!raidOnly)return notice('Tab Raid đã đổi làng hoặc tài khoản. Đóng tab và mở lại từ làng gốc.');
const valid=()=>localStorage.getItem(pinKey)===account&&uid()===account&&did()===home&&!loginPage();


let s={q:[]},warning='';
try{
 const backup=key+'.lobby';
 if(!raidOnly&&!wasLogin&&valid()&&typeof GM_getValue==='function'){
  const requested=Number(GM_getValue(lobbyKey(server),0));
  const copy=JSON.parse(localStorage.getItem(backup)||'null');
  if(copy&&sessionStorage.getItem(key))localStorage.removeItem(backup);
  if(copy&&requested>=copy.at&&Date.now()-requested<120000&&requested-copy.at<1800000){
   if(!sessionStorage.getItem(key))sessionStorage.setItem(key,copy.data);
   localStorage.removeItem(backup);
  }
 }
 window.addEventListener('pagehide',()=>{
  if(raidOnly||wasLogin||profilePin()!==account)return;
  const data=sessionStorage.getItem(key);
  if(data&&(s.run||s.explore||s.tripAuto))localStorage.setItem(backup,JSON.stringify({at:Date.now(),data}));
  else localStorage.removeItem(backup);
 });
 const data=JSON.parse(sessionStorage.getItem(key)||'{"q":[]}');
 if(data.owner&&data.owner!==home||data.account&&data.account!==account||!Array.isArray(data.q)||!data.q.every(j=>j&&j.v===home&&typeof j.title==='string'))throw Error();
 s=data;
}catch{warning='Không đọc được lịch cũ. Kiểm tra bộ nhớ trang.'}
var tripStatus,refreshEta;
function save(){
 s.account=account;s.owner=home;
 if(typeof statusLine!=='undefined')statusLine.textContent=s.run?((s.fast?'● Chơi ngay · ':'● Đang chạy · ')+s.q.length+' mục'):'○ Đã dừng · '+s.q.length+' mục';
 if(refreshEta)try{refreshEta()}catch{eta.textContent="Chưa tính được thời gian."}
 if(tripStatus)tripStatus.textContent=s.explore?'● Đang kiểm tra thám hiểm':s.tripPending?'● Thám hiểm đang chờ thao tác xây hoàn tất':s.tripAuto?'● Tự thám hiểm · '+(s.tripAt?new Date(s.tripAt).toLocaleTimeString('vi-VN'):'Sắp quét'):'○ Thám hiểm đã tắt';
 try{sessionStorage.setItem(key,JSON.stringify(s))}
 catch{warning='Không lưu được lịch. Kiểm tra quyền lưu dữ liệu trang.'}
}
const one=x=>document.querySelector(x);
const clean=t=>String(t??"").normalize('NFD').replace(/\p{M}|[\u200e\u200f\u202a-\u202e]/gu,'').replace(/[đĐ]/g,'d').replace(/\s+/g,' ').trim().toLowerCase();
const num=e=>{
 const v=clean(e?.textContent||'').replace(/[.,\s]/g,'');
 return /^\d+$/.test(v)?Number(v):NaN;
};
function paidAction(e){
 const fee='.gold,.premium,.goldIcon,[data-gold],[data-gold-cost],[data-price],.npcMerchant,[class*="gold" i]';
 return !!(e.closest(fee)||e.querySelector(fee)||/\b(npc|gold|vang|premium|master builder|tho xay bac thay|trao doi tai nguyen)\b/.test(clean([e.innerText,e.title,e.getAttribute('aria-label'),e.getAttribute('href'),e.getAttribute('onclick')].join(' '))));
}
const active=e=>e.getClientRects().length&&!e.matches(':disabled,.disabled,[aria-disabled=true]')&&!e.closest('.disabled,.gold,.premium,:disabled,[aria-disabled=true]')&&!/gold|vang|premium|master builder|tho xay bac thay/.test(clean([e.innerText,e.title,e.className,e.getAttribute('aria-label')].join(' ')))&&!e.querySelector('.gold,[class*="Gold"],[class*="gold"]');
const find=(root,re)=>{
 const a=[...root.querySelectorAll('button,a,[role=button],.button,input[type=button],input[type=submit]')].filter(e=>active(e)&&!paidAction(e)&&re.test(clean(e.innerText||e.value||"")));
 const buttons=(re===normal||re===buildFree)?a.filter(x=>!a.some(y=>y!==x&&(y.contains(x)&&y.matches('button,a,[role=button]')||x.contains(y)&&!x.matches('button,a,[role=button]')))):a;
 return buttons.length===1?buttons[0]:null;
};
function village(){return valid()?home:null}
const popupIds=new WeakMap();
let popupRoot, serial=0;
const normal=/^(upgrade to level|nang (?:cap )?(?:toi|len) cap|nang cap (len )?(cap (do )?)?)\s*\d+$/;
function needsCrop(root){
 return !!root&&/thieu luong thuc|nang cap ruong lua truoc|not enough free crop|upgrade (?:a |the )?cropland first/.test(clean(root.innerText||''));
}
function prioritizeCrop(){
 const blocked=s.q.findIndex(j=>j.cropBlocked);
 if(blocked<0)return false;
 const field=s.q.findIndex(j=>/^(ruong lua|cropland)$/.test(j.name)&&!j.cropBlocked&&!j.sent&&j.v===s.q[blocked].v);
 if(field<0)return false;
 if(field>blocked)s.q.splice(blocked,0,s.q.splice(field,1)[0]);
 return true;
}
function mixedTitle(title){
 return (clean(title).match(/(?:cap(?: do)?|level)\s*\d+/g)||[]).length>1;
}
function wrongRallySlot(j){
 const field=j.field||(j.popup?'':'aid:'+j.id+':slot');
 const rally=clean(j.name)==='binh truong';
 if(rally)return !/^aid:39:(slot|0|16)$/.test(field)||j.kind==='Xây mới'&&j.level!==0;
 return /^aid:39:/.test(field)||field==='buildingSlot39';
}
function badRow(){return s.q.findIndex(j=>mixedTitle(j.title)||wrongRallySlot(j)||j.kind==='Xây mới'&&excludedSite(j.name))}
function popup(){
 const priority='.contentTitle,h1,h2,h3,[role=heading],.title,.titleInHeader';
 const nodes=new Set([...document.querySelectorAll('.contentTitle,.contentTitle h1,.contentTitle h2'),...document.querySelectorAll(priority),...document.querySelectorAll('div,span,strong')]);
 for(const h of nodes){
  if(h.closest('.requirements,.prerequisites,[data-requirements]'))continue;
  const group=h.closest('div,li,p,td');
  if(group&&group.innerText?.length<120&&mixedTitle(group.innerText)&&group.innerText.includes(',')&&!h.matches(priority))continue;
  if(h.childElementCount>5||!h.getClientRects().length||h.textContent.length>90)continue;
  const title=(h.innerText||h.textContent||"").trim();
  if(mixedTitle(title)||title.includes(","))continue;
  const m=clean(title).match(/^(.{2,55}?)\s*(?:cap(?: do)?|level)\s*(\d+)$/);
  if(!m||/^(nang |upgrade |san xuat|dang )/.test(m[1]))continue;
  for(let root=h.parentElement;root&&root!==document.body;root=root.parentElement){
   const text=clean(root.innerText||root.textContent||"");
   if(!needsCrop(root)&&!/thieu tai nguyen|khong du tai nguyen|trao doi tai nguyen|not enough resources|nang (?:cap )?(?:toi|len) cap|nang cap \d+|upgrade to level|nang cap \d+%|du tai nguyen luc|xay voi kien truc su truong/.test(text))continue;
   if(!popupIds.has(h))popupIds.set(h,'view-'+Date.now()+'-'+(++serial));
   popupRoot=root;
   return {popup:true,id:popupIds.get(h),name:m[1].trim(),title,level:+m[2],v:village()||'popup'};
  }
 }
 // Khi tiêu đề dùng thành phần riêng, giữ chính nút đang hiển thị làm định danh.
 const target=find(document.body,normal);
 if(!target)return;
 const level=Number(clean(target.innerText||target.value).match(/\d+$/)[0])-1;
 if(level<0)return;
 if(!popupIds.has(target))popupIds.set(target,'btn-'+Date.now()+'-'+(++serial));
 popupRoot=target.parentElement;
 return {popup:true,id:popupIds.get(target),name:'open',title:'Ô đang mở · Cấp '+level,level,v:village()||'popup'};
}
function newSite(){
 return /xay kien truc moi|construct new building/.test(clean(document.body.innerText));
}
const buildTypes=new Map();
const sections=['Cơ sở hạ tầng','Quân đội','Tài nguyên'];
const catalog=[
 'Nhà kho|Kho Lúa|Chợ|Đại sứ quán|Lâu đài|Cung điện|Tòa thị chính|Kho báu|Hầm ngầm|Hầm trú ẩn|Văn phòng giao dịch|Nhà kho lớn|Kho lúa lớn|Xưởng đá|Nhà bia',
 'Binh trường|Tường Thành|Tường Rào|Tường Đất|Hố bẫy|Trại lính|Doanh trại|Học viện|Lò rèn|Chuồng ngựa|Xưởng chế tạo|Xưởng|Trại lính lớn|Chuồng ngựa lớn|Đấu trường|Bệnh viện|Lò luyện kim',
 'Xưởng cưa|Lò gạch|Xưởng đúc sắt|Lò luyện sắt|Cối xay gió|Cối xay lúa|Lò bánh mì'
];
const excludedSite=n=>/^(bay|trap|traps|nha chinh|diem tap ket|main building|rally point)$/.test(n);
for(const [i,names] of catalog.entries())for(const label of names.split('|')){
 const name=clean(label);
 buildTypes.set(name,[label,({'binh truong':'rally point','kho lua':'granary','nha kho':'warehouse','ho bay':'trapper','tuong thanh':'city wall','tuong rao':'palisade','tuong dat':'earth wall'})[name]||name,i]);
}
function categoryLink(i){
 if(!sections[i])return null;
 const tabs='a,button,[role=tab],[role=button],li,.tabItem,.tab';
 const links=new Set();
 for(const node of document.querySelectorAll(tabs+',.contentPage span,.contentPage div')){
  if(node.textContent.length>60||!node.getClientRects().length||clean(node.innerText)!==clean(sections[i]))continue;
  const x=node.closest('a,button,[role=tab],[role=button]')||node.closest('li,.tabItem,.tab')||node;
  if(!active(x)||x.closest('.requirements,.prerequisites,.buildingListItem'))continue;
  if(!x.matches('a,button,[role=tab],[role=button]')&&!sections.every(t=>clean(x.parentElement?.parentElement?.innerText).includes(clean(t))))continue;
  links.add(x);
 }
 const unique=[...links].filter(x=>![...links].some(y=>x!==y&&x.contains(y)));
 return unique.length===1?unique[0]:null;
}
const wallTribes=new Map([['tuong thanh','Romans'],['tuong dat','Teutons'],['tuong rao','Gauls']]);
const walls=[...wallTribes.keys()];
function wallLabel(name,label){
 return wallTribes.has(name)?buildTypes.get(name)[0]+' ('+wallTribes.get(name)+')':label;
}
function switchCategory(j){
 if(walls.includes(j?.name))return false;
 if(j?.kind!=='Xây mới'||!newSite()||s.resume?.id!==j.id||s.resume.switched||siteCard(j.name))return false;
 const group=buildTypes.get(j.name)?.[2]??j.category;
 const link=categoryLink(group);
 if(!link||link.closest('.active,[aria-selected=true]')||link.href&&new URL(link.href,location.href).origin!==location.origin)return false;
 s.resume.switched=true;s.resume.at=Date.now();j.category=group;save();say("Đang mở "+sections[group]+" để tìm "+j.title);link.click();return true;
}
function siteCard(name){
 if(!buildTypes.has(name))return null;
 const matches=x=>[name,buildTypes.get(name)[1]].includes(clean(x.innerText??x.textContent));
 const headings=[...document.querySelectorAll('h1,h2,h3,h4,.title,.name,.buildingName,div,span,strong,b')].filter(h=>
  h.textContent.length<35&&h.getClientRects().length&&!h.closest('.requirements,.prerequisites,[data-requirements],button,a')&&matches(h));
 const cards=new Set();
 for(const h of headings){
  for(let r=h.parentElement;r&&r!==document.body;r=r.parentElement){
   const text=clean(r.innerText);
   if((walls.includes(name)||name==='binh truong')&&/^(xay kien truc moi|construct new building)/.test(text)){
    if(r.querySelector('button,[role=button],.button,a')&&text.replace(/^(xay kien truc moi|construct new building)\s*/,'').startsWith(name)&&!r.querySelector('.buildingList')&&[...r.querySelectorAll('h1,h2,h3,h4')].every(x=>matches(x)||/^(xay kien truc moi|construct new building)$/.test(clean(x.innerText))))cards.add(r);
    break;
   }
   if(/xay kien truc moi|construct new building/.test(text))break;
   if(!r.querySelector('button,[role=button],.button,a')||!/(xay|build|construct|trao doi tai nguyen|du tai nguyen luc)/.test(text))continue;
   if([...r.querySelectorAll('h1,h2,h3,h4,.buildingName,.title,.name')].some(x=>x.getClientRects().length&&!matches(x)&&!x.closest('button,a,.requirements,.prerequisites')))break;
   if(!text.startsWith(name)&&!text.startsWith(buildTypes.get(name)[1]))break;
   cards.add(r);break;
  }
 }
 return cards.size===1?[...cards][0]:null;
}
function newBuilding(name){
 if(!buildTypes.has(name))discoverTypes();
 const card=siteCard(name);
 if(!card)return;
 if(!popupIds.has(card))popupIds.set(card,crypto.randomUUID());
 popupRoot=card;
 return {id:popupIds.get(card),name,title:buildTypes.get(name)[0]+' Cấp 0',level:0,kind:'Xây mới',popup:true,v:village()||'popup'};
}
function current(){
 if(newSite())return s.run&&s.q[0]?.kind==='Xây mới'?newBuilding(s.q[0].name):null;
 const id=new URLSearchParams(location.search).get('id');
 const h=one('#build h1, h1.titleInHeader, #content h1');
 const title=h?.innerText?.trim()||'';
 if(mixedTitle(title))return popup();
 const m=clean(title).match(/(?:level|cap(?: do)?)\s*(\d+)/);
 if(location.pathname!='/build.php'||!/^\d+$/.test(id)||!m||!village())return popup();
 return {id,title,level:+m[1],name:clean(title).split(/(?:level|cap(?: do)?)\s*\d+/)[0].trim(),v:village()};
}
const panel=document.createElement('div');
panel.id='ts9-control';
function showPanel(){
 panel.style.cssText='all:initial!important;display:block!important;position:fixed!important;inset:auto auto 12px 12px!important;z-index:2147483647!important;max-height:95vh!important;overflow:auto!important';
 panel.removeAttribute('hidden');
 if(!panel.isConnected)document.documentElement.append(panel);
 if(panel.showPopover){
  panel.popover='manual';
  if(!panel.matches(':popover-open'))panel.showPopover();
 }
}
const ui=panel.attachShadow({mode:'closed'});
function add(parent,tag,text=''){
 const node=document.createElement(tag);
 node.textContent=text;
 parent.append(node);
 return node;
}
add(ui,'style',`section{width:310px;background:#16372f;color:white;padding:14px;border-radius:14px;font:14px/1.5 system-ui;box-shadow:0 4px 20px #0004}button{border:0;border-radius:6px;background:#c9eea4;color:#17362a;padding:7px;margin:3px;cursor:pointer}li .actions{display:flex;gap:6px;margin:3px 0 7px}li button{padding:2px 6px;margin:0}ol{max-height:210px;overflow:auto;padding-left:24px}p{color:#ffdf97;white-space:pre-line}`);
const section=add(ui,'section');
add(section,'b',server+' · Lịch nâng cấp · 1.1.58');
const collapse=add(section,'button','−');
collapse.type='button';collapse.title='Thu gọn hoặc mở bảng';collapse.style.float='right';
add(ui,'style','section.compact > :not(b):not(button.foldControl){display:none!important}section.compact{width:190px}');
collapse.className='foldControl';
collapse.onclick=()=>{collapse.textContent=section.classList.toggle('compact')?'+':'−'};
const statusLine=add(section,'div');
const identityLine=add(section,'small');
const playerTitle=account.startsWith('n')?userLabel():'#'+account;
const villagePanel='#sidebarBoxVillagelist,.villageList,#sidebarBoxActiveVillage,#sidebarBoxVillage,.villageInfo,.playerVillage,#villageNameField';
function villageLabel(){
 const link=[...document.querySelectorAll(ownLinks)].find(a=>linkId(a)===home);
 const row=link?.closest('.listEntry,.villageEntry,li,.village')||link||
  document.querySelector(':is(#sidebarBoxVillagelist,.villageList) :is(.listEntry,.villageEntry,.village):is(.active,[aria-current=true])')||
  labelNode(':is(#sidebarBoxVillagelist,.villageList) .listEntry');
 const cleanRow=e=>labelText(e).replace(/[\u200e\u200f\u202a-\u202e\u2066-\u2069]/g,'');
 const coords=/\(?\s*([−-]?\d{1,3})\s*\|\s*([−-]?\d{1,3})\s*\)?\s*$/;
 const raw=cleanRow(row),xy=raw.match(coords)||home.match(/^xy(-?\d+)_(-?\d+)$/);
 const header=document.querySelector('#villageNameField,:is(#sidebarBoxActiveVillage,#sidebarBoxVillage,.villageInfo,.playerVillage) .villageName');
 const name=labelText(header?.querySelector('.name,.villageName'))||header?.value||labelText(header)||
  cleanRow(row?.querySelector('.name,.villageName,.villageTitle')||row).replace(coords,'').trim();
 return {name:name.replace(coords,'').trim(),xy:xy||name.match(coords)};
}
function queueFileName(){
 const {name,xy}=villageLabel();
 const safe=Array.from(name.normalize('NFC').replace(/[<>:"/\\|?*\x00-\x1f\u200e\u200f\u202a-\u202e\u2066-\u2069]+/g,'-').replace(/\s+/g,' ').trim()).slice(0,44).join('').replace(/[. ]+$/,'');
 const position=xy?' ('+xy[1]+', '+xy[2]+')':'';
 return server+' - '+(safe||'Làng')+(position?position.replace(/−/g,'-'):' - V'+home)+'.json';
}
function villageTitle(){
 const {name,xy}=villageLabel();
 return (name||'Làng hiện tại')+(xy?' ('+xy[1]+'|'+xy[2]+')':'');
}
function displayVillage(){
 if(!valid()){
  identityLine.textContent='Tài khoản '+playerTitle+' · Chưa xác nhận làng';
  return;
 }
 identityLine.textContent='Tài khoản '+playerTitle+' · '+villageTitle();
 identityLine.title='ID làng '+home;
}
displayVillage();
const villageObserver=new MutationObserver(displayVillage);
for(const node of document.querySelectorAll(villagePanel))villageObserver.observe(node,{childList:true,characterData:true,subtree:true,attributes:true,attributeFilter:['class','aria-current','data-did','data-village-id']});
add(section,'ol');
const runHelp=add(section,'div','Cả hai nút đều bật tự thám hiểm mỗi 30–60 phút. Chơi chờ 2–200 giây trước khi mở ô. Chơi ngay bỏ qua thời gian chờ này.');
const extra=add(section,'div');
delete s.exchange;
add(extra,'small','Chỉ xây miễn phí. Thiếu tài nguyên sẽ chờ hoặc bù từ túi Tướng.');
add(section,'p');
showPanel();
if(typeof GM_registerMenuCommand==='function')GM_registerMenuCommand('Hiện bảng '+server,showPanel);
window.addEventListener('keydown',e=>{if(e.altKey&&e.shiftKey&&e.code==='KeyT')showPanel()});
new MutationObserver(()=>{if(!panel.isConnected)showPanel()}).observe(document.documentElement,{childList:true});
const el=x=>ui.querySelector(x), say=t=>el('p').textContent=t;
let timer,pendingStep=null;
function render(){
 for(const j of s.q)if(/^tieu phu/.test(j.name))j.kind="Mỏ";
 updateCount();
 el('ol').replaceChildren(...s.q.map(j=>{const li=document.createElement('li');li.textContent=(j.kind||'Ô')+' · '+(walls.includes(j.name)?wallLabel(j.name)+' Cấp '+j.level:j.title)+' → '+(j.level+1)+(j.field?.startsWith('aid:')?' · Ô '+j.field.split(':')[1]:j.point?' · Vị trí tạm '+(j.point.index+1):j.locator||j.field||j.detail?' · ✓':'');
 const actions=add(li,'div');actions.className='actions';
 if(j.popup){
  const bind=add(actions,'button','Gắn');bind.hidden=!!j.field?.startsWith('aid:')&&!/gan|khop|xac minh|thay doi|mo o/.test(clean(s.reason));
  bind.onclick=()=>bindSlot(j);
  if(j.field?.startsWith('aid:'))add(actions,'button','Nối').onclick=()=>appendLevels(j,j.level+1);
 }
 const topButton=add(actions,'button','⤒');
 topButton.title='Đưa lên đầu hàng chờ';
 topButton.setAttribute('aria-label',topButton.title);
 topButton.disabled=s.q[0]===j;
 topButton.onclick=()=>{
  if(s.run)return say('Bấm Dừng trước khi sửa thứ tự.');
  if(!s.q.includes(j))return;
  const first=s.q.filter(x=>x===j||(x.level<j.level&&x.name===j.name&&x.v===j.v&&
   (j.field?sameSite(x,j):!j.popup&&x.id===j.id))).sort((a,b)=>a.level-b.level);
  s.q=[...first,...s.q.filter(x=>!first.includes(x))];
  delete s.arm;
  render();el('ol').scrollTop=0;
  say('Đã đưa '+j.title+' → '+(j.level+1)+' lên đầu'+(first.length>1?' cùng '+(first.length-1)+' lượt cấp thấp hơn của cùng ô.':'.'));
 };
 for(const [symbol,delta] of [['↑',-1],['↓',1],['×',0]]){
  const b=add(actions,'button',symbol);
  b.title=delta===0?'Xóa mục':delta<0?'Đưa lên':'Đưa xuống';
  b.onclick=()=>{
   if(s.run)return say('Bấm Dừng trước khi sửa thứ tự.');
   const i=s.q.indexOf(j);
   if(i<0||i+delta<0||i+delta>=s.q.length)return;
   s.q.splice(i,1);
   if(delta)s.q.splice(i+delta,0,j);else slots.delete(j);
   render();say('Đã cập nhật hàng đợi.');
  };
 }
 return li}));
 save();
}
function stop(msg){if(s.q.length)endTour();else finishVillage();delete s.checkPrereqs;delete s.productionTask;delete s.buildWake;delete s.buildFinish;delete s.buildUnknown;delete s.transfer;if(s.q[0]){delete s.q[0].openAt;delete s.q[0].openDelay;}s.reason=msg;delete s.resume;delete s.afterBuild;opening=false;if(!s.explore)cancelStep();s.run=false;render();say(msg)}
function button(label,fn){
 const b=document.createElement('button');b.textContent=label;b.type='button';
 b.addEventListener('click',async e=>{
  e.stopPropagation();
  try{await fn()}catch(err){stop(label+' gặp lỗi '+String(err).slice(0,130))}
 });el('section').append(b);
}
// Chỉ dùng lại phần tử đã mở mỏ trong tab hiện tại.
const slots=new Map();
function mapKey(t){
 if(t.matches('div.buildingSlot[data-aid],.wall[data-aid="40"],.cityWall[data-aid="40"]')){
  const aid=t.dataset.aid,gid=(t.dataset.gid||'').trim();
  if(!/^(?:19|[23]\d|4[01])$/.test(aid))return '';
  const cls=[...t.classList].find(c=>/^a\d+$/.test(c));
  if(cls&&cls!=='a'+aid)return '';
  if(!gid||/^(0|null|undefined|-1)$/.test(gid))return 'aid:'+aid+':slot';
  return /^\d+$/.test(gid)?'aid:'+aid+':'+gid:'';
 }
 const link=t.closest('a[href],area[href]');
 if(!link||!link.hasAttribute('href'))return '';
 const url=new URL(link.getAttribute('href'),location.href);
 const parent=link.closest('[data-aid],[data-building-slot],[data-slot-id]');
 const aid=link.dataset.aid||parent?.dataset.aid||parent?.dataset.buildingSlot||parent?.dataset.slotId||url.searchParams.get('aid')||url.searchParams.get('id');
 const gid=link.dataset.gid||link.closest('[data-gid]')?.dataset.gid||url.searchParams.get('gid');
 if(!/^\d+$/.test(aid))return '';
 if(!gid&&Number(aid)>=19&&Number(aid)<=41&&url.origin===location.origin&&url.pathname==='/building'&&
 [...url.searchParams].every(([key,value])=>['id','aid','slot','buildingId'].includes(key)&&value===aid))return 'aid:'+aid+':slot';
 if(!/^\d+$/.test(gid))return '';
 const u=new URL(link.getAttribute('href'),location.href);
 if(u.origin!==location.origin||u.pathname!=='/building'||u.username||u.password)return '';
 for(const [k,v] of u.searchParams){
  if(/^(action|cmd|upgrade|cancel|confirm|buy|gold|newdid)$/i.test(k))return '';
  if((k==='aid'&&v!==aid)||(k==='gid'&&v!==gid))return '';
 }
 return 'aid:'+aid+':'+gid;
}
function resourceLink(field){
 const n=/^buildingSlot([1-9]|1[0-8])$/.exec(field||'')?.[1];
 if(!n)return;
 const links=[...document.querySelectorAll('.village1 a[data-aid="'+n+'"][data-gid][href]')]
  .filter(a=>active(a)&&mapKey(a).startsWith('aid:'+n+':'));
 if(links.length===1)return links[0];
}
function canonical(field){
 const n=/^buildingSlot([1-9]|1[0-8]|40)$/.exec(field||'')?.[1]||/^aid:(\d+):/.exec(field||'')?.[1];
 return n?'aid:'+n:field;
}
function fieldKey(t){
 const stable=mapKey(t);
 if(stable)return stable;
 const link=t.closest('a[href],area[href]');
 if(link){
  const url=new URL(link.getAttribute('href'),location.href);
  if(url.pathname!=='/build.php'&&buildingHref(link)&&/\d/.test(url.pathname+url.search)&&!url.hash)return 'route:'+url.pathname+url.search;
  const id=url.searchParams.get('id');
  if(url.origin===location.origin&&url.pathname==='/build.php'&&/^\d+$/.test(id))return 'build-'+id;
 }
 for(let x=t;x&&x!==document.body;x=x.parentElement){
  const token=[...x.classList].find(c=>/^(?:buildingSlot|slot|field|buildingPosition|resourceField|aid)[_-]?\d+$/i.test(c));
  if(token)return token;
 }
 return '';
}
// Giữ đường dẫn trong nhóm ô cùng loại, kiểm tra cả vị trí tương đối.
function mapPoint(t){
 const path=[];
 for(let x=t;x&&x.parentElement&&x!==document.body&&path.length<7;x=x.parentElement){
  const parent=x.parentElement;
  const peers=[...parent.children].filter(n=>n.localName===x.localName);
  const r=parent.getBoundingClientRect(),p=x.getBoundingClientRect();
  if(peers.length>=2&&r.width>0&&r.height>0&&p.width>0&&p.height>0){
   const cx=(p.left+p.width/2-r.left)/r.width,cy=(p.top+p.height/2-r.top)/r.height;
   if(peers.some(n=>{const q=n.getBoundingClientRect();return Math.abs(q.left-p.left)+Math.abs(q.top-p.top)>5})){
    return {tag:x.localName,parent:parent.localName,group:parent.id||[...parent.classList].sort().join(' '),
     total:peers.length,index:peers.indexOf(x),cx,cy,path:path.join('/')};
   }
  }
  path.push(x.localName+':'+peers.indexOf(x));
 }
}
function samePoint(a,b){
 return a&&b&&a.tag===b.tag&&a.parent===b.parent&&a.group===b.group&&a.total===b.total&&
 a.index===b.index&&a.path===b.path&&Math.abs(a.cx-b.cx)<0.025&&Math.abs(a.cy-b.cy)<0.025;
}
function byPoint(j){
 if(!j.point||!j.shape||j.name==='open')return;
 const [tag,classes,label]=j.shape.split('|');
 if(!/^(span|div|button|img|a|li|i|strong|b|svg|path|circle|polygon|g|text|use)$/.test(tag))return;
 const hits=[...document.getElementsByTagName(tag)].filter(t=>
  clean(t.innerText||'').slice(0,60)===label&&active(t)&&
  (!classes||classes.split(/\s+/).some(k=>k&&t.classList.contains(k)))&&
  samePoint(j.point,mapPoint(t))&&!t.closest('form,.premium,.gold,[type=submit]')&&
  !/gold|vang|mua|video|trao doi|hoan tat/.test(clean([t.title,t.innerText,t.className].join(' ')))&&
  buildingHref(t.closest('a')||t));
 if(hits.length===1)return {target:hits[0],signature:signature(hits[0])};
}
function remember(j,slot){
 if(slot.target)slots.set(j,slot);else slots.delete(j);
 Object.assign(j,{point:slot.point,locator:slot.locator,screen:slot.screen,field:slot.field,shape:slot.shape});
}
function shape(t){
 return [t.localName,t.classList.value,clean(t.innerText||'').slice(0,60),t.getAttribute('title'),t.getAttribute('aria-label')].join('|');
}
const wallGids=[31,32,33,42,43];
const wallSelector='[data-aid="40"],[data-building-slot="40"],[data-slot-id="40"],.buildingSlot40,#buildingSlot40,.buildingSlot.a40,.buildingSlot.g33,.buildingSlot.g31,.buildingSlot.g32,.wall,.cityWall,#wall,.palisade,.village3 .g33,.village3 .g31,.village3 .g32,a[href*="aid=40"],a[href*="id=40"],area[href*="id=40"]';
function wallSlot(){
 if(!/^\/(village(?:\/center)?|dorf2\.php)\/?$/.test(location.pathname))return null;
 const parts=[],gids=new Set(),levels=new Set();
 for(const e of document.querySelectorAll(wallSelector)){
  if(e.closest('form,.buildingQueue,.buildingList,.premium,.gold,.dialog,[role=dialog],#sidebarAfterContent,.tooltip'))continue;
  const a=e.closest('a[href],area[href]');
  const url=a&&new URL(a.getAttribute('href'),location.href);
  if(url&&(url.origin!==location.origin||!/^\/(building|build\.php)$/.test(url.pathname)||
   [...url.searchParams].some(([k,v])=>k==='gid'?!/^\d+$/.test(v):!['id','aid','slot'].includes(k)||v!=='40')))continue;
  const aid=e.closest('[data-aid]')?.dataset.aid||e.dataset.buildingSlot||e.dataset.slotId||url?.searchParams.get('aid')||url?.searchParams.get('id');
  if(aid&&aid!=='40')continue;
  const cls=e.getAttribute('class')||'';
  const name=clean([e.dataset.name,e.title,e.getAttribute('aria-label'),e.dataset.tooltip].join(' '));
  const gid=Number(e.dataset.gid||url?.searchParams.get('gid')||cls.match(/\b(?:gid|g)(31|32|33|42|43)\b/)?.[1]||0);
  if(gid>0&&!wallGids.includes(gid))continue;
  if(!active(e)&&!e.querySelector('svg,path,.level,.labelLayer'))continue;
  if(e.closest('.buildingSlot')?.dataset.aid&&e.closest('.buildingSlot').dataset.aid!=='40')continue;
  if(gid>0)gids.add(gid);
  if(/\b(tuong rao|palisade)\b/.test(name)||e.matches('.palisade'))gids.add(33);
  if(/\b(tuong thanh|city wall)\b/.test(name))gids.add(31);
  if(/\b(tuong dat|earth wall)\b/.test(name))gids.add(32);
  if(!e.closest('.underConstruction,.under-construction')&&!e.querySelector('.underConstruction,.under-construction')){
   const n=readSlotLevel(e,false);
   if(n!==null&&n>=0&&n<=20)levels.add(n);
  }
  const pick=sel=>[...e.querySelectorAll(sel)].find(el=>active(el)&&!el.closest('a,form,.premium,.gold'));
  const target=a||pick('svg.buildingShape path,svg path')||pick('.buildingShape,.labelLayer,.level')||e;
  if(active(target)&&!target.closest('form,.gold,.premium'))parts.push({target,rank:a?4:target.matches('path')?3:target!==e?2:1});
 }
 if(!parts.length)return null;
 return {target:parts.sort((a,b)=>b.rank-a.rank)[0].target,gid:[...gids][0],conflict:gids.size>1,level:levels.size===1?[...levels][0]:null};
}
function wallJob(j){
 return j.popup&&wallGids.includes(gidOf({name:j.name}))&&(!j.field||canonical(j.field)==='aid:40'||j.field==='buildingSlot40');
}
function restore(j){
 if(wallJob(j)){
  const wall=wallSlot();
  if(wall&&!wall.conflict&&(!wall.gid||wall.gid===gidOf({name:j.name})))return {target:wall.target,signature:signature(wall.target)};
  return;
 }
 let candidates=[];
 if(j.field?.startsWith('aid:')){
  candidates=[...document.querySelectorAll('a[href],area[href]')].filter(t=>mapKey(t)===j.field&&active(t));
  const tiles=[...document.querySelectorAll('div.buildingSlot[data-aid],.wall[data-aid="40"],.cityWall[data-aid="40"]')].filter(t=>mapKey(t)===j.field&&active(t));
  if(tiles.length)candidates=tiles;
  if(candidates.length>1&&candidates.every(t=>t.href)&&candidates.every(t=>t.href===candidates[0].href))candidates=[candidates[0]];
 }else if(j.field?.startsWith('route:')){
  candidates=[...document.querySelectorAll('a[href],area[href]')].filter(t=>fieldKey(t)===j.field&&active(t));
 }else if(j.field&&/^[a-z_-]+\d+$/i.test(j.field)){
  candidates=j.field.startsWith('build-')?[...document.querySelectorAll('a[href],area[href]')].filter(t=>fieldKey(t)===j.field):[...document.getElementsByClassName(j.field)];
 }else if(j.locator&&/^[a-z]+\[(data-slot-id|data-building-slot|data-field-id|data-aid|id)="[a-z0-9_-]+"\]$/i.test(j.locator)){
  candidates=[...document.querySelectorAll(j.locator)];
 }else if(j.shape&&/field|resource|building|slot/i.test(j.shape.split('|')[1])){
  candidates=[...document.querySelectorAll('button,[role=button],div,span,img')].filter(x=>x.localName===j.shape.split('|')[0]&&shape(x)===j.shape&&active(x));
 }
 if(candidates.length!==1)return;
 const t=candidates[0];
 if(t.closest('form,.premium,.gold')||/gold|vang|video|mua|hoan tat/.test(clean(t.innerText||'')))return;
 if(!buildingHref(t.closest('a[href],area[href]')||t))return;
 return {target:t,signature:signature(t)};
}

let picked=null, opening=false;
const pickKey=key+'.selection';
function clearPick(){picked=null;sessionStorage.removeItem(pickKey)}
function readPick(){
 const record=JSON.parse(sessionStorage.getItem(pickKey)||'null');
 if(record&&Date.now()-record.time<120000)picked=record;
 else clearPick();
}
readPick();
function buildingHref(t){
 if(mapKey(t))return true;
 const href=t.getAttribute('href');
 if(!href||href==='#')return true;
 const u=new URL(href,location.href);
 return u.origin===location.origin&&/^\/(build\.php|(?:village\/)?(?:building|build|field|resource)(?:s)?(?:\/\d+)?)(?:\/)?$/.test(u.pathname)&&
 [...u.searchParams].every(([k,v])=>/^(id|gid|slot|fieldId|buildingId)$/.test(k)&&/^\d+$/.test(v));
}
function tap(t){
 if(t.matches('div.buildingSlot[data-aid],.wall[data-aid="40"],.cityWall[data-aid="40"]'))t=t.querySelector('svg.buildingShape path')||t.querySelector('svg.buildingShape')||t;
 if(typeof t.click==='function')t.click();
 else t.dispatchEvent(new MouseEvent('click',{bubbles:true,cancelable:true,composed:true}));
}

const debugBox=add(section,'details');
add(debugBox,'summary','Chẩn đoán ô');
const out=add(debugBox,'div');
out.style='overflow-wrap:anywhere;white-space:pre-line;font-size:12px';
const logKey=key+'.diag';
function report(event){
 const lines=(sessionStorage.getItem(logKey)||'').split('\n').filter(Boolean);
 lines.push(event);
 out.textContent=lines.slice(-6).join('\n');
 sessionStorage.setItem(logKey,out.textContent);
}
out.textContent=sessionStorage.getItem(logKey)||'Chưa thấy cú bấm ngoài bảng.';
function route(){
 const u=new URL(location.href);
 if(!/^\/(?:build\.php|(?:village\/)?(?:building|field|resource|build)s?(?:\/\d+)?)$/.test(u.pathname))return;
 const id=u.searchParams.get('id');
 if(/\/\d+$/.test(u.pathname)&&!u.search)return u.pathname;
 if(/^\d+$/.test(id)&&[...u.searchParams.keys()].every(k=>['id','gid'].includes(k)))return u.pathname+'?id='+id;
}
function useRoute(j){
 const path=route();
 if(!path||j.name==='open')return false;
 j.detail=path;
 report('Đã lưu đường dẫn ô '+path);
 return true;
}
window.addEventListener('pointerdown',e=>{
 if(!e.isTrusted||e.composedPath().includes(panel))return;
 if(s.run&&!s.explore&&s.q[0]?.popup)stop('Đã tạm dừng vì bạn thao tác trong game.');
 if(e.target.closest('a.buildingView,a.resourceView,a.village[href="/village"],a.village[href="/resources"]')){clearPick();return}
 if(e.target.closest('.contentTitleButton,.buildingList,.confirmationDialog'))return;
 const ring=e.target.closest(wallSelector)?wallSlot():null;
 const tile=e.target.closest('div.buildingSlot[data-aid],.wall[data-aid="40"],.cityWall[data-aid="40"]')||ring?.target;
 if(tile||location.pathname==='/resources')snapshot();
 if(!tile&&(newSite()||(!s.arm&&current())))return;
 if(tile)report('Ô '+tile.dataset.aid+' · gid '+(tile.dataset.gid||'trống')+' · '+(tile.dataset.name||'').slice(0,35));
 clearPick();
 const trace=e.composedPath().filter(x=>x.localName).slice(0,4).map(x=>x.localName+'.'+[...x.classList].slice(0,2).join('.')+'['+x.getAttributeNames().filter(n=>n.startsWith('data-')).slice(0,4).join(',')+']').join(' > ');
 report(trace.slice(0,220));
 const target=tile||resourceLink([...e.target.classList].find(c=>/^buildingSlot[0-9]+$/.test(c)))||e.target.closest('[data-slot-id],[data-field-id],[data-building-slot],[data-aid],a[href],button,[role=button],area')||e.target;
 if(target.matches('body,html,canvas,input,button[type=submit]')||
 target.closest('form,.gold,.premium')||/gold|vang|video|mua|hoan tat/.test(clean(target.innerText||'')))return;
 if(!buildingHref(target)){report('Đường dẫn bị loại · '+new URL(target.getAttribute('href'),location.href).pathname.slice(0,60));say('Liên kết chưa hỗ trợ · '+target.localName+' · '+new URL(target.href||location.href,location.href).pathname.slice(0,60));return}
 let locator;
 for(const attr of ['data-slot-id','data-building-slot','data-field-id','data-aid','id']){
  const value=target.getAttribute(attr);
  if(!value||!/^[a-z0-9_-]+$/i.test(value))continue;
  const sel=target.localName+'['+attr+'="'+value+'"]';
  if(document.querySelectorAll(sel).length===1){locator=sel;break}
 }
 picked={target,constructing:!!target.closest('.underConstruction,.buildingUnderConstruction,.under-construction'),point:mapPoint(target),locator,field:ring&&!ring.conflict?'aid:40:'+(ring.gid||'slot'):fieldKey(target),shape:shape(target),screen:location.pathname,time:Date.now(),signature:signature(target)};
 const {target:omit,...record}=picked;
 sessionStorage.setItem(pickKey,JSON.stringify(record));
 if(mapKey(target))report('Đã ghi '+mapKey(target));
 else report('Vị trí '+(picked.point?'có':'thiếu')+' · mã '+(locator||picked.field?'có':'thiếu'));
 if(s.arm)say('Đã ghi cú bấm. Đang kiểm tra tên và cấp…');
},true);
function signature(t){
 return [t.id,t.getAttribute('href'),t.dataset.slotId,t.dataset.fieldId,t.dataset.aid].join('|');
}
function waitingToOpen(j){
 if(s.fast)return false;
 if(!j.openAt){
  j.openDelay=2+Math.floor(Math.random()*199);
  j.openAt=Date.now()+j.openDelay*1000;
  save();
 }
 const left=j.openAt-Date.now();
 if(left<=0)return false;
 say('Chờ '+j.openDelay+' giây trước khi mở '+j.title+'. Còn '+Math.ceil(left/1000)+' giây.');
 function countdown(){
  const ms=j.openAt-Date.now();
  if(ms<=0)return j.popup?advance():tick();
  say('Chờ '+j.openDelay+' giây trước khi mở '+j.title+'. Còn '+Math.ceil(ms/1000)+' giây.');
  later(countdown,Math.min(1000,ms));
 }
 later(countdown,Math.min(1000,left));
 return true;
}
function reopen(j){
 if(!wallJob(j)&&j.detail&&/^\/(?:build\.php\?id=\d+|(?:village\/)?(?:building|field|resource|build)s?(?:\/|\?id=)\d+)$/.test(j.detail)){
  if((village()||'popup')!==j.v||route()===j.detail)return stop('Kiểm tra làng và đường dẫn ô.');
  if(waitingToOpen(j))return;
  s.resume={id:j.id,at:Date.now()};save();location.assign(j.detail);return;
 }
 let slot=slots.get(j);
 // Khôi phục mục cũ khi chỉ có một ô đúng loại.
 const gid=({'lau dai':25,'residence':25,'nha kho':10,'kho lua':11,'nha chinh':15})[j.name];
 if(j.kind==='Công trình'&&gid&&!j.field?.startsWith('aid:')&&location.pathname==='/village'){
  const links=[...document.querySelectorAll('a[href],area[href]')].filter(t=>mapKey(t).endsWith(':'+gid)&&active(t));
  const keys=new Set(links.map(mapKey));
  if(!keys.size){
   const named=[...document.querySelectorAll('a[href],area[href]')].filter(t=>{
    const label=clean(t.getAttribute('title')||t.getAttribute('aria-label')||'');
    return mapKey(t).endsWith(':slot')&&active(t)&&label===j.name+' cap '+j.level;
   });
   if(named.length===1){links.push(named[0]);keys.add(mapKey(named[0]))}
  }
  if(keys.size===1){
   j.field=mapKey(links[0]);j.screen='/village';delete j.point;delete j.locator;
   report('Tìm lại '+j.title+' · '+j.field);render();
  }
 }
 if(slot?.target?.matches('.buildingView,.resourceView'))slot=null;
 if(j.screen&&j.screen!==location.pathname){
  const link=[...document.links].find(a=>a.origin===location.origin&&a.pathname===j.screen&&!a.search&&!a.hash&&active(a));
  if(!link&&!j.switching&&['/resources','/village'].includes(j.screen)){j.switching=true;save();location.assign(j.screen);return}
  if(!link||!/^\/(dorf[12]\.php|village|village\/center|village\/resources|resources)$/.test(j.screen)||j.switching){
   delete j.switching;
   return stop('Mở màn hình '+j.kind+' rồi bấm Chơi.');
  }
  j.switching=true;save();link.click();return later(tick,2000);
 }
 delete j.switching;
 if(j.chain&&j.kind==='Công trình'&&!wallJob(j)){
  const aid=canonical(j.field)?.split(':')[1];
  if(!/^\d+$/.test(aid))return stop('Thiếu mã ô trong lịch nâng cấp.');
  const candidates=[...document.querySelectorAll('div.buildingSlot[data-aid],a[href],area[href],.wall[data-aid],.cityWall[data-aid]')].filter(t=>active(t)&&mapKey(t).startsWith('aid:'+aid+':'));
  const keys=[...new Set(candidates.map(mapKey))].filter(k=>!k.endsWith(':slot')&&!k.endsWith(':0'));
  if(keys.length===1){
   const expected=gidOf({name:j.name});
   if(expected>0&&+keys[0].split(':')[2]!==expected)return stop('Ô '+aid+' đã đổi loại công trình. Kiểm tra hàng chờ.');
   j.field=keys[0];save()
  }
 }
 const link=resourceLink(j.field);
 if(link){j.field=mapKey(link);delete j.point;delete j.locator;save()}
 if(wallJob(j)||j.kind==='Xây mới'||j.field?.startsWith('aid:')||!slot||!slot.target.isConnected||!active(slot.target)||signature(slot.target)!==slot.signature){
  slot=restore(j);
  if(j.kind!=='Xây mới'&&!j.field?.startsWith('aid:')&&(!slot||!active(slot.target)))slot=byPoint(j);
  if(slot)slots.set(j,slot);
 }
 if(slot?.target?.closest('.buildingView,.resourceView'))slot=null;
 if(!slot||!slot.target.isConnected||signature(slot.target)!==slot.signature||!active(slot.target)||(village()||'popup')!==j.v){
  if(!j.retries)report('Tìm lại · '+(!slot?'không thấy ô':!active(slot.target)?'ô ẩn':(village()||'popup')!==j.v?'khác làng':'mã thay đổi'));
  if((j.retries||0)<10){
   j.retries=(j.retries||0)+1;
   say('Đang tìm lại '+j.title+' ('+j.retries+'/10)…');
   return later(advance,1000);
  }
  delete j.retries;
  const why=(village()||'popup')!==j.v?'Làng không khớp':!slot?(j.point?'Vị trí ô thay đổi hoặc trùng':'Thiếu vị trí ô'):'Ô đang ẩn hoặc chưa sẵn sàng';
  debugBox.open=true;return stop(why+' · '+j.title+'. Mở ô rồi bấm Gắn ở dòng tương ứng.');
 }
 delete j.retries;
 if(opening||waitingToOpen(j))return;
 opening=true;
 say('Đang mở '+j.title);
 s.resume={id:j.id,at:Date.now()};save();
 tap(slot.target);
 let tries=0;
 function check(){
  if(switchCategory(j))return later(check,750);
  const c=current();
  if(!c&&++tries<12)return later(check,500);
  opening=false;
  if(c&&c.v===j.v&&c.name===j.name&&confirmedLevel(j,c.level))return;
  if(!c||c.v!==j.v||c.name!==j.name||c.level!==j.level){
   const msg=!c?'Không đọc được chi tiết sau khi mở':c.v!==j.v?'Làng không khớp':'Đã mở '+c.title+' thay vì '+j.title;
   report(msg+' · '+(j.field||'thiếu mã ô'));debugBox.open=true;return stop(msg+'. Kiểm tra Chẩn đoán ô.');
  }
  delete s.resume;j.id=c.id;save();tick();
 }
 later(check,500);
}
// Đọc đồng hồ hàng xây, tránh giờ máy chủ và đồng hồ hành quân.
function buildSeconds(){
 const parse=text=>{
  const m=clean(text).split(/hoan thanh luc|finished at|completion at/)[0].match(/(?:^|[^\d:])(\d{1,3})\s*:\s*([0-5]\d)\s*:\s*([0-5]\d)(?!\d)/);
  return m?3600*Number(m[1])+60*Number(m[2])+Number(m[3]):null;
 };
 const visible=e=>e.getClientRects().length&&getComputedStyle(e).visibility==='visible';
 let busy=false;
 for(const box of document.querySelectorAll('.buildingList,#buildingList,.buildingQueue,#buildingQueue,.constructionQueue')){
  if(!visible(box))continue;
  const text=clean(box.innerText);
  if(/tiep vien|troop movements|quan doi dang/.test(text))continue;
  for(const t of box.querySelectorAll('.timer,time,[data-seconds]')){
   if(!visible(t)||t.closest('.troopMovements,#movements,.finishTime,.completionTime'))continue;
   const n=parse(t.innerText);
   if(n!==null){if(n>0)return n;continue}
   const v=t.dataset.seconds||t.getAttribute('value');
   if(/^\d+$/.test(v)&&+v>0&&+v<31536000)return +v;
  }
  if(/(?:cap|level)\s*\d+/.test(text)&&/hoan thanh luc|finished at|completion at|hoan tat cong trinh ngay lap tuc/.test(text)){
   const n=parse(text);
   if(n>0)return n;
   if(n===null)busy=true;
  }
 }
 return busy?-1:null;
}
// One itinerary per account in this tab. Only the active village edits its own queue.
const tourKey=key+'.tour';
function getTour(){
 try{return JSON.parse(sessionStorage.getItem(tourKey))}catch{return null}
}
function endTour(){sessionStorage.removeItem(tourKey)}
function villageIds(){
 const ids=new Set([...document.querySelectorAll(ownLinks)].map(linkId));
 for(const e of document.querySelectorAll('#sidebarBoxVillagelist [data-did],#sidebarBoxVillagelist [data-village-id],.villageList .listEntry')){
  ids.add(numberId(e.dataset.did||e.dataset.villageId));
 }
 ids.delete('');ids.delete(home);
 return [...ids];
}
function nextVillage(wake=0){
 const tour=getTour();
 if(!tour||tour.arriving||!valid()||s.explore||s.transfer||s.productionTask||s.scanning||raidActive())return false;
 const now=Date.now(),choices=[];
 for(const d of villageIds()){
  try{
   const a=JSON.parse(sessionStorage.getItem(queueKey(account,d)));
   if(a?.account!==account||a.owner!==d||!a.q?.length||!a.q.every(j=>j.v===d&&j.title)||
      a.transfer||a.productionTask||a.explore||a.scanning)continue;
   choices.push({d,due:Math.max(a.buildWake||0,tour.wait[d]||0)});
  }catch{}
 }
 choices.sort((a,b)=>a.due-b.due);
 const to=choices[0];
 if(!to){if(!wake)endTour();return false}
 if(wake&&to.due>now){
  if(to.due>=wake)return false;
  say('Chuyển sang làng #'+to.d+' lúc '+new Date(to.due).toLocaleTimeString('vi-VN'));
  later(()=>nextVillage(wake)||resumeQueue(),to.due-now);
  return true;
 }
 if(wake)tour.wait[home]=wake;
 else delete tour.wait[home];
 tour.arriving=true;tour.from=home;tour.at=now;
 tour.tripAt=s.tripAt;tour.tripAuto=s.tripAuto;
 save();
 sessionStorage.setItem(queueKey(account,to.d)+'.tour',JSON.stringify(tour));
 endTour();cancelStep();clearTimeout(tripTimer);
 say('Đang chuyển sang làng #'+to.d+' để tiếp tục xây…');
 location.assign('/resources?newdid='+to.d);
 return true;
}
function arrive(tour){
 if(!valid()||Date.now()-tour.at>120000||!s.q.length||s.q.some(j=>j.v!==home)){
  endTour();return stop('Kiểm tra lại làng và hàng chờ sau khi chuyển.');
 }
 tour.arriving=false;
 const wake=Math.max(tour.wait[home]||0,s.buildWake||0);
 delete tour.wait[home];sessionStorage.setItem(tourKey,JSON.stringify(tour));
 s.fast=tour.fast;s.tripAuto=tour.tripAuto;s.tripAt=tour.tripAt;
 delete s.resume;delete s.afterBuild;
 s.run=true;save();armTrip();
 function begin(){
  if(!valid()||!getTour()||!s.run||s.explore)return;
  if(wake>Date.now()){
   say('Chờ đến '+new Date(wake).toLocaleTimeString('vi-VN')+' để kiểm tra lại làng.');
   return later(begin,wake-Date.now());
  }
  if(s.checkPrereqs)return checkPrereqs();
  s.run=false;save();startQueue(tour.fast);
 }
 begin();
}
function finishVillage(){
 if(getTour()&&!s.q.length)setTimeout(()=>{if(!s.q.length&&getTour())nextVillage()},2500);
}

function sleepUntilBuild(){
 if(s.buildUnknown&&buildSeconds()===null){
  delete s.buildUnknown;delete s.buildWake;delete s.buildFinish;delete s.clockRetry;save();return false;
 }
 const ms=s.buildWake-Date.now();
 if(!(ms>0)){
  if(s.buildWake&&s.buildFinish&&!s.buildUnknown&&Date.now()>s.buildFinish+15000&&
     !s.transfer&&!s.explore&&!s.resume&&/^\/(resources|village|dorf[12]\.php)\/?$/.test(location.pathname)&&
     Date.now()-(s.lastWakeRefresh||0)>120000){
   s.lastWakeRefresh=Date.now();delete s.buildWake;delete s.buildFinish;delete s.lastClock;save();
   say('Đã quá giờ xây. Đang tải lại để kiểm tra cấp thực tế…');
   location.reload();return true;
  }
  return false;
 }
 const j=s.q[0];
 if(!s.buildUnknown&&nextVillage(s.buildWake))return true;
 const clock=new Date(s.buildWake).toLocaleString('vi-VN',{hour12:false});
 say((s.buildUnknown?'Chưa đọc được đồng hồ.':'Đang xây.')+' Kiểm tra lại lúc '+clock+' (giờ máy).');
 later(()=>sleepUntilBuild()|| (j?.popup?advance():tick()),Math.min(ms,2147483000));
 return true;
}
function waitForConstruction(j){
 if(sleepUntilBuild())return true;
 const seconds=buildSeconds();
 delete s.buildWake;delete s.buildUnknown;
 if(seconds===null){delete s.clockProbe;delete s.clockRetry;delete s.lastClock;delete s.etaFinish;delete s.etaMain;delete s.buildFinish;return false}
 if(seconds<0&&s.clockProbe===j.id&&j.id)return false;
 const stale=seconds<0||(seconds===s.lastClock&&s.buildFinish<=Date.now()+11000&&seconds>0);
 if(stale){
  s.clockRetry=(s.clockRetry||0)+1;
  if(s.clockRetry===2){
   save();say('Đồng hồ chưa cập nhật. Đang tải lại để kiểm tra hàng xây…');
   later(()=>location.reload(),1200);return true;
  }
  if(s.clockRetry>2){
   s.clockProbe=j.id;delete s.clockRetry;delete s.lastClock;delete s.buildFinish;save();
   report('Đồng hồ chưa rõ sau tải lại. Kiểm tra trực tiếp ô đầu.');return false;
  }
 }else delete s.clockRetry;
 s.lastClock=seconds;
 delete j.openAt;delete j.openDelay;
 const now=Date.now();
 const finish=now+seconds*1000;
 const early=s.buildFinish&&Math.abs(finish-s.buildFinish)<3000;
 const offset=seconds===0&&s.buildFinish?10:early||seconds<=10?2:Math.floor(Math.random()*21)-10;
 s.buildUnknown=stale;
 s.buildWake=stale?now+5000:finish+offset*1000;
 if(!stale){s.etaFinish=finish;delete s.clockProbe}if(!stale||seconds<0)s.buildFinish=finish;
 save();
 return sleepUntilBuild();
}
function advance(){
 if(!s.q.length)return stop('Đã bấm hết các mục. Kiểm tra hàng xây trong game.');
 const opened=current();
 if(!opened&&s.afterBuild&&newSite()&&location.pathname==='/building'&&s.afterBuild.screen==='/village'){
  delete s.afterBuild;save();location.assign('/village');return;
 }
 if(opened){
  const prev=s.afterBuild;
  if(prev&&prev.name===opened.name&&Date.now()-prev.at<30000){
   if(Date.now()-prev.at<5000)return later(advance,1000);
   if(location.pathname==='/building'&&['/village','/dorf1.php','/dorf2.php','/resources','/village/center'].includes(prev.screen)){
    delete s.afterBuild;save();location.assign(prev.screen);return;
   }
   const close=one('.contentTitle a.contentTitleButton.close, .contentTitle a.contentTitleButton[href="/village"]');
   if(close&&active(close)){delete s.afterBuild;save();close.click();return later(advance,2000)}
  }
  return stop('Đóng cửa sổ vừa nâng rồi bấm Chơi để tiếp tục.');
 }
 delete s.afterBuild;save();
 tick();
}
function bindSlot(j,auto=false){
 const c=current();
 if(!auto&&!s.run&&j?.popup&&!c){
  clearPick();report('Chờ chọn ô');s.arm={index:s.q.indexOf(j),id:j.id,until:Date.now()+90000};save();
  say('Chọn '+j.title+' trên bản đồ trong 90 giây. Tool sẽ tự gắn.');
  return;
 }
 if(s.run||!j?.popup||!c?.popup||c.name!==j.name||c.level!==j.level||c.v!==j.v)return say('Dừng và mở đúng tên, cấp và làng của mục cần gắn.');
 if(!picked||(!picked.point&&!picked.locator&&!picked.field)){
  if(useRoute(j)){
   j.id=c.id;delete s.arm;clearPick();render();return say('Đã gắn bằng đường dẫn ô.');
  }
  report('Không có mã ô · '+location.pathname.slice(0,55)+' · '+(picked?'đã nhận bấm':'thiếu cú bấm'));
  debugBox.open=true;
  return say('Chưa gắn được. Xem Chẩn đoán ô bên dưới.');
 }
 if(!picked.point&&!picked.locator&&!picked.field)return say('Chưa có mã ô · '+picked.shape.slice(0,65));
 if(s.q.some(x=>x!==j&&x.level===j.level&&x.screen===picked.screen&&
  (picked.target&&slots.get(x)?.target===picked.target||picked.field&&canonical(x.field)===canonical(picked.field)||(!picked.field?.startsWith('aid:')&&samePoint(x.point,picked.point)))))return say('Ô này đã gắn với một dòng khác.');
 delete j.detail;j.id=c.id;remember(j,picked);clearPick();delete s.arm;render();say('Đã gắn '+j.title+'. Đóng cửa sổ trước khi chạy.');
}
setInterval(()=>{
 if(!s.arm||s.run)return;
 const j=s.q[s.arm.index]?.id===s.arm.id?s.q[s.arm.index]:s.q.find(x=>x.id===s.arm.id);
 if(!j||Date.now()>s.arm.until){delete s.arm;save();return}
 if((!picked&&!route())||!current())return;
 delete s.arm;save();bindSlot(j,true);
},400);
const goalLabel=add(section,'label','Nâng đến ');
const levelGoal=add(goalLabel,'select');
levelGoal.setAttribute('aria-label','Cấp đích');
add(levelGoal,'option','Một cấp').value='0';
for(let n=1;n<=20;n++)add(levelGoal,'option','Cấp '+n).value=n;
function sameSite(a,b){
 return a.v===b.v&&a.screen===b.screen&&canonical(a.field)===canonical(b.field);
}
function appendLevels(seed,from){
 const end=+levelGoal.value,field=canonical(seed.field);
 if(end>(rules[gidOf(seed)]?.max||20))return say('Công trình chỉ đạt tối đa cấp '+rules[gidOf(seed)].max+'.');
 if(!Number.isInteger(end)||end<1||end>20)return say('Chọn cấp đích từ 1 đến 20.');
 if(!/^aid:\d+$/.test(field)||!seed.popup||seed.name==='open')return say('Cần chọn lại đúng ô có mã và tên.');
 if(s.q.some(x=>x.v!==seed.v||!x.popup||sameSite(x,seed)&&x.name!==seed.name))return say('Khác làng hoặc ô đã được dùng cho nhà khác.');
 const label=seed.title.replace(/\s*(?:cấp(?: độ)?|level)\s*\d+\s*$/iu,'').trim();
 const related=s.q.filter(x=>sameSite(x,seed));
 const start=Math.max(from,...related.map(x=>x.level+1));
 if(start>=end)return say(label+' đã đạt hoặc đã lên lịch đến cấp '+start+'.');
 if(related.some((x,i)=>i&&x.level!==related[i-1].level+1))return say('Các cấp trong lịch bị thiếu hoặc đảo thứ tự. Kiểm tra lại.');
 for(let level=start;level<end;level++){
  s.q.push({popup:true,id:crypto.randomUUID(),v:seed.v,screen:seed.screen,field:seed.field,
   requires:level===seed.level?seed.requires:undefined,name:seed.name,kind:seed.kind==='Mỏ'?'Mỏ':'Công trình',level,title:label+' Cấp '+level,chain:true});
 }
 render();say('Đã thêm '+(end-start)+' lượt · '+label+' '+start+' → '+end+' · Ô '+field.split(':')[1]+'.');arrange();
}
function recentBuild(){
 const j=s.lastBuild;
 return j&&Date.now()-j.at<86400000&&j.v===(village()||'popup')?j:null;
}
function selectedChain(){
 if(!picked||Date.now()-picked.time>120000)return false;
 const seed={...picked,v:village()||'popup',popup:true};
 const prev=recentBuild();
 if(prev&&sameSite(prev,seed)){appendLevels(prev,prev.level+1);return true}
 const queued=s.q.find(x=>sameSite(x,seed));
 if(queued){appendLevels(queued,queued.level+1);return true}
 if(/^aid:\d+:10$/.test(seed.field)&&(/nha kho\s*cap\s*1\b/.test(clean(document.body.innerText))||picked.constructing||confirm('Nhà kho ô '+seed.field.split(':')[1]+' đang xây cấp 1? Xác nhận để xếp từ 1 → 2.'))){
  appendLevels({...seed,name:'nha kho',title:'Nhà kho Cấp 1',kind:'Công trình'},1);return true;
 }
 return false;
}
button('+ Thêm',()=>enqueue(false));

const types=[
 {label:'Lâu Đài',rx:/^(lau dai|residence)$/},
 {label:'Nhà kho',rx:/^(nha kho|kho tai nguyen|kho|warehouse)$/},
 {label:'Kho lúa',rx:/^(kho lua|kho thoc|kho luong|granary)$/},
 {label:'Nhà chính',rx:/^(nha chinh|main building)$/}
];
function scanTown(){
 const result=new Map();
 for(const node of document.querySelectorAll('[title],[aria-label],[data-tooltip]')){
  if(!node.getClientRects().length)continue;
  const text=clean(node.getAttribute('title')||node.getAttribute('aria-label')||node.dataset.tooltip||'');
  const m=text.match(/^(.+?)\s*(?:cap(?: do)?|level)\s*(\d+)$/);
  if(!m)continue;
  const index=types.findIndex(x=>x.rx.test(m[1].trim()));
  if(index<0)continue;
  const target=node.closest('[data-slot-id],[data-building-slot],[data-aid],a[href],button,[role=button],area')||node;
  if(!active(target)||typeof target.click!=='function'||target.closest('form,.premium,.gold')||target.closest('a[href],area[href]')&&!mapKey(target)&&!fieldKey(target).startsWith('build-'))continue;
  if(result.has(index)){
   if(result.get(index)?.target!==target)result.set(index,null);
   continue;
  }
  const locator=['data-slot-id','data-building-slot','data-aid','id'].map(attr=>{
   const value=target.getAttribute(attr);
   if(!value||!/^[a-z0-9_-]+$/i.test(value))return;
   const q=target.localName+'['+attr+'="'+value+'"]';
   if(document.querySelectorAll(q).length===1)return q;
  }).find(Boolean);
  result.set(index,{target,level:+m[2],name:m[1].trim(),locator,field:fieldKey(target),shape:shape(target),screen:location.pathname,signature:signature(target)});
 }
 return result;
}
// Travian Legends building statistics, standard worlds. https://knowledgebase.legends.travian.com/en-US/buildings
const rules={"1":{"needs":[],"max":25,"cost":[[40,100,50,60],[65,165,85,100],[110,280,140,165],[185,465,235,280],[310,780,390,465],[520,1300,650,780],[870,2170,1085,1300],[1450,3625,1810,2175],[2420,6050,3025,3630],[4040,10105,5050,6060],[6750,16870,8435,10125],[11270,28175,14090,16905],[18820,47055,23525,28230],[31430,78580,39290,47150],[52490,131230,65615,78740],[87660,219155,109575,131490],[146395,365985,182995,219590],[244480,611195,305600,366715],[408280,1020695,510350,612420],[681825,1704565,852280,1022740],[1138650,2846620,1423310,1707970],[1901540,4753855,2376925,2852315],[3175575,7938935,3969470,4763360],[5303210,13258025,6629015,7954815],[8856360,22140900,11070450,13284540]]},
"2":{"needs":[],"max":25,"cost":[[80,40,80,50],[135,65,135,85],[225,110,225,140],[375,185,375,235],[620,310,620,390],[1040,520,1040,650],[1735,870,1735,1085],[2900,1450,2900,1810],[4840,2420,4840,3025],[8080,4040,8080,5050],[13500,6750,13500,8435],[22540,11270,22540,14090],[37645,18820,37645,23525],[62865,31430,62865,39290],[104985,52490,104985,65615],[175320,87660,175320,109575],[292790,146395,292790,182995],[488955,244480,488955,305600],[816555,408280,816555,510350],[1363650,681825,1363650,852280],[2277295,1138650,2277295,1423310],[3803085,1901540,3803085,2376925],[6351150,3175575,6351150,3969470],[10606420,5303210,10606420,6629015],[17712720,8856360,17712720,11070450]]},
"3":{"needs":[],"max":25,"cost":[[100,80,30,60],[165,135,50,100],[280,225,85,165],[465,375,140,280],[780,620,235,465],[1300,1040,390,780],[2170,1735,650,1300],[3625,2900,1085,2175],[6050,4840,1815,3630],[10105,8080,3030,6060],[16870,13500,5060,10125],[28175,22540,8455,16905],[47055,37645,14115,28230],[78580,62865,23575,47150],[131230,104985,39370,78740],[219155,175320,65745,131490],[365985,292790,109795,219590],[611195,488955,183360,366715],[1020695,816555,306210,612420],[1704565,1363650,511370,1022740],[2846620,2277295,853985,1707970],[4753855,3803085,1426155,2852315],[7938935,6351150,2381680,4763360],[13258025,10606420,3977410,7954815],[22140900,17712720,6642270,13284540]]},
"4":{"needs":[],"max":25,"cost":[[70,90,70,20],[115,150,115,35],[195,250,195,55],[325,420,325,95],[545,700,545,155],[910,1170,910,260],[1520,1950,1520,435],[2535,3260,2535,725],[4235,5445,4235,1210],[7070,9095,7070,2020],[11810,15185,11810,3375],[19725,25360,19725,5635],[32940,42350,32940,9410],[55005,70720,55005,15715],[91860,118105,91860,26245],[153405,197240,153405,43830],[256190,329385,256190,73195],[427835,550075,427835,122240],[714485,918625,714485,204140],[1193195,1534105,1193195,340915],[1992635,2561960,1992635,569325],[3327700,4278470,3327700,950770],[5557255,7145045,5557255,1587785],[9280620,11932225,9280620,2651605],[15498630,19926810,15498630,4428180]]},
"5":{"needs":[[1,10],[15,5]],"max":5,"cost":[[520,380,290,90],[935,685,520,160],[1685,1230,940,290],[3035,2215,1690,525],[5460,3990,3045,945]]},
"6":{"needs":[[2,10],[15,5]],"max":5,"cost":[[440,480,320,50],[790,865,575,90],[1425,1555,1035,160],[2565,2800,1865,290],[4620,5040,3360,525]]},
"7":{"needs":[[3,10],[15,5]],"max":5,"cost":[[200,450,510,120],[360,810,920,215],[650,1460,1650,390],[1165,2625,2975,700],[2100,4725,5355,1260]]},
"8":{"needs":[[4,5]],"max":5,"cost":[[500,440,380,1240],[900,790,685,2230],[1620,1425,1230,4020],[2915,2565,2215,7230],[5250,4620,3990,13015]]},
"9":{"needs":[[4,10],[15,5],[8,5]],"max":5,"cost":[[1200,1480,870,1600],[2160,2665,1565,2880],[3890,4795,2820,5185],[7000,8630,5075,9330],[12595,15535,9135,16795]]},
"10":{"needs":[[15,1]],"max":20,"cost":[[130,160,90,40],[165,205,115,50],[215,260,145,65],[275,335,190,85],[350,430,240,105],[445,550,310,135],[570,705,395,175],[730,900,505,225],[935,1155,650,290],[1200,1475,830,370],[1535,1890,1065,470],[1965,2420,1360,605],[2515,3095,1740,775],[3220,3960,2230,990],[4120,5070,2850,1270],[5275,6490,3650,1625],[6750,8310,4675,2075],[8640,10635,5980,2660],[11060,13610,7655,3405],[14155,17420,9800,4355]]},
"11":{"needs":[[15,1]],"max":20,"cost":[[80,100,70,20],[100,130,90,25],[130,165,115,35],[170,210,145,40],[215,270,190,55],[275,345,240,70],[350,440,310,90],[450,565,395,115],[575,720,505,145],[740,920,645,185],[945,1180,825,235],[1210,1510,1060,300],[1545,1935,1355,385],[1980,2475,1735,495],[2535,3170,2220,635],[3245,4055,2840,810],[4155,5190,3635,1040],[5315,6645,4650,1330],[6805,8505,5955,1700],[8710,10890,7620,2180]]},
"13":{"needs":[[15,3],[22,1]],"max":20,"cost":[[180,250,500,160],[230,320,640,205],[295,410,820,260],[375,525,1050,335],[485,670,1340,430],[620,860,1720,550],[790,1100,2200,705],[1015,1405,2815,900],[1295,1800,3605,1155],[1660,2305,4610,1475],[2125,2950,5905,1890],[2720,3780,7555,2420],[3480,4835,9670,3095],[4455,6190,12380,3960],[5705,7925,15845,5070],[7300,10140,20280,6490],[9345,12980,25960,8310],[11965,16615,33230,10635],[15315,21270,42535,13610],[19600,27225,54445,17420]]},
"14":{"needs":[[16,15]],"max":20,"cost":[[1750,2250,1530,240],[2240,2880,1960,305],[2865,3685,2505,395],[3670,4720,3210,505],[4700,6040,4105,645],[6015,7730,5255,825],[7695,9895,6730,1055],[9850,12665,8615,1350],[12610,16215,11025,1730],[16140,20755,14110,2215],[20660,26565,18065,2835],[26445,34000,23120,3625],[33850,43520,29595,4640],[43330,55705,37880,5940],[55460,71305,48490,7605],[70990,91270,62065,9735],[90865,116825,79440,12460],[116305,149540,101685,15950],[148875,191410,130160,20415],[190560,245005,166600,26135]]},
"15":{"needs":[],"max":20,"cost":[[70,40,60,20],[90,50,75,25],[115,65,100,35],[145,85,125,40],[190,105,160,55],[240,135,205,70],[310,175,265,90],[395,225,340,115],[505,290,430,145],[645,370,555,185],[825,470,710,235],[1060,605,905,300],[1355,775,1160,385],[1735,990,1485,495],[2220,1270,1900,635],[2840,1625,2435,810],[3635,2075,3115,1040],[4650,2660,3990,1330],[5955,3405,5105,1700],[7620,4355,6535,2180]]},
"16":{"needs":[],"max":20,"cost":[[110,160,90,70],[140,205,115,90],[180,260,145,115],[230,335,190,145],[295,430,240,190],[380,550,310,240],[485,705,395,310],[620,900,505,395],[795,1155,650,505],[1015,1475,830,645],[1300,1890,1065,825],[1660,2420,1360,1060],[2130,3095,1740,1355],[2725,3960,2230,1735],[3485,5070,2850,2220],[4460,6490,3650,2840],[5710,8310,4675,3635],[7310,10635,5980,4650],[9360,13610,7655,5955],[11980,17420,9800,7620]]},
"17":{"needs":[[15,3],[10,1],[11,1]],"max":20,"cost":[[80,70,120,70],[100,90,155,90],[130,115,195,115],[170,145,250,145],[215,190,320,190],[275,240,410,240],[350,310,530,310],[450,395,675,395],[575,505,865,505],[740,645,1105,645],[945,825,1415,825],[1210,1060,1815,1060],[1545,1355,2320,1355],[1980,1735,2970,1735],[2535,2220,3805,2220],[3245,2840,4870,2840],[4155,3635,6230,3635],[5315,4650,7975,4650],[6805,5955,10210,5955],[8710,7620,13065,7620]]},
"18":{"needs":[[15,1]],"max":20,"cost":[[180,130,150,80],[230,165,190,100],[295,215,245,130],[375,275,315,170],[485,350,405,215],[620,445,515,275],[790,570,660,350],[1015,730,845,450],[1295,935,1080,575],[1660,1200,1385,740],[2125,1535,1770,945],[2720,1965,2265,1210],[3480,2515,2900,1545],[4455,3220,3715,1980],[5705,4120,4755,2535],[7300,5275,6085,3245],[9345,6750,7790,4155],[11965,8640,9970,5315],[15315,11060,12760,6805],[19600,14155,16335,8710]]},
"19":{"needs":[[16,1],[15,3]],"max":20,"cost":[[210,140,260,120],[270,180,335,155],[345,230,425,195],[440,295,545,250],[565,375,700,320],[720,480,895,410],[925,615,1145,530],[1180,790,1465,675],[1515,1010,1875,865],[1935,1290,2400,1105],[2480,1655,3070,1415],[3175,2115,3930,1815],[4060,2710,5030,2320],[5200,3465,6435,2970],[6655,4435,8240,3805],[8520,5680,10545,4870],[10905,7270,13500,6230],[13955,9305,17280,7975],[17865,11910,22120,10210],[22865,15245,28310,13065]]},
"20":{"needs":[[13,3],[22,5]],"max":20,"cost":[[260,140,220,100],[335,180,280,130],[425,230,360,165],[545,295,460,210],[700,375,590,270],[895,480,755,345],[1145,615,970,440],[1465,790,1240,565],[1875,1010,1585,720],[2400,1290,2030,920],[3070,1655,2595,1180],[3930,2115,3325,1510],[5030,2710,4255,1935],[6435,3465,5445,2475],[8240,4435,6970,3170],[10545,5680,8925,4055],[13500,7270,11425,5190],[17280,9305,14620,6645],[22120,11910,18715,8505],[28310,15245,23955,10890]]},
"21":{"needs":[[22,10],[15,5]],"max":20,"cost":[[460,510,600,320],[590,655,770,410],[755,835,985,525],[965,1070,1260,670],[1235,1370,1610,860],[1580,1750,2060,1100],[2025,2245,2640,1405],[2590,2870,3380,1800],[3315,3675,4325,2305],[4245,4705,5535,2950],[5430,6020,7085,3780],[6950,7705,9065,4835],[8900,9865,11605,6190],[11390,12625,14855,7925],[14580,16165,19015,10140],[18660,20690,24340,12980],[23885,26480,31155,16615],[30570,33895,39875,21270],[39130,43385,51040,27225],[50090,55535,65335,34845]]},
"22":{"needs":[[19,3],[15,3]],"max":20,"cost":[[220,160,90,40],[280,205,115,50],[360,260,145,65],[460,335,190,85],[590,430,240,105],[755,550,310,135],[970,705,395,175],[1240,900,505,225],[1585,1155,650,290],[2030,1475,830,370],[2595,1890,1065,470],[3325,2420,1360,605],[4255,3095,1740,775],[5445,3960,2230,990],[6970,5070,2850,1270],[8925,6490,3650,1625],[11425,8310,4675,2075],[14620,10635,5980,2660],[18715,13610,7655,3405],[23955,17420,9800,4355]]},
"23":{"needs":[],"max":10,"cost":[[40,50,30,10],[50,65,40,15],[65,80,50,15],[85,105,65,20],[105,135,80,25],[135,170,105,35],[175,220,130,45],[225,280,170,55],[290,360,215,70],[370,460,275,90]]},
"24":{"needs":[[15,10],[22,10]],"max":20,"cost":[[1250,1110,1260,600],[1600,1420,1615,770],[2050,1820,2065,985],[2620,2330,2640,1260],[3355,2980,3380,1610],[4295,3815,4330,2060],[5500,4880,5540,2640],[7035,6250,7095,3380],[9005,8000,9080,4325],[11530,10240,11620,5535],[14755,13105,14875,7085],[18890,16775,19040,9065],[24180,21470,24370,11605],[30950,27480,31195,14855],[39615,35175,39930,19015],[50705,45025,51110,24340],[64905,57635,65425,31155],[83075,73770,83740,39875],[106340,94430,107190,51040],[136115,120870,137200,65335]]},
"25":{"needs":[[15,5]],"max":20,"cost":[[580,460,350,180],[740,590,450,230],[950,755,575,295],[1215,965,735,375],[1555,1235,940,485],[1995,1580,1205,620],[2550,2025,1540,790],[3265,2590,1970,1015],[4180,3315,2520,1295],[5350,4245,3230,1660],[6845,5430,4130,2125],[8765,6950,5290,2720],[11220,8900,6770,3480],[14360,11390,8665,4455],[18380,14580,11090,5705],[23530,18660,14200,7300],[30115,23885,18175,9345],[38550,30570,23260,11965],[49340,39130,29775,15315],[63155,50090,38110,19600]]},
"26":{"needs":[[18,1],[15,5]],"max":20,"cost":[[550,800,750,250],[705,1025,960,320],[900,1310,1230,410],[1155,1680,1575,525],[1475,2145,2015,670],[1890,2750,2575,860],[2420,3520,3300,1100],[3095,4505,4220,1405],[3965,5765,5405,1800],[5075,7380,6920,2305],[6495,9445,8855,2950],[8310,12090,11335,3780],[10640,15475,14505,4835],[13615,19805,18570,6190],[17430,25355,23770,7925],[22310,32450,30425,10140],[28560,41540,38940,12980],[36555,53170,49845,16615],[46790,68055,63805,21270],[59890,87110,81670,27225]]},
"27":{"needs":[[15,10]],"max":20,"cost":[[2880,2740,2580,990],[3630,3450,3250,1245],[4570,4350,4095,1570],[5760,5480,5160,1980],[7260,6905,6505,2495],[9145,8700,8195,3145],[11525,10965,10325,3960],[14520,13815,13010,4990],[18295,17405,16390,6290],[23055,21930,20650,7925],[29045,27635,26020,9985],[36600,34820,32785,12580],[46115,43875,41310,15850],[58105,55280,52050,19975],[73210,69655,65585,25165],[92245,87760,82640,31710],[116230,110580,104125,39955],[146450,139330,131195,50340],[184530,175560,165305,63430],[232505,221205,208285,79925]]},
"28":{"needs":[[17,20],[20,10]],"max":20,"cost":[[1400,1330,1200,400],[1790,1700,1535,510],[2295,2180,1965,655],[2935,2790,2515,840],[3760,3570,3220,1075],[4810,4570,4125,1375],[6155,5850,5280,1760],[7880,7485,6755,2250],[10090,9585,8645,2880],[12915,12265,11070,3690],[16530,15700,14165,4720],[21155,20100,18135,6045],[27080,25725,23210,7735],[34660,32930,29710,9905],[44370,42150,38030,12675],[56790,53950,48680,16225],[72690,69060,62310,20770],[93045,88395,79755,26585],[119100,113145,102085,34030],[152445,144825,130670,43555]]},
"29":{"needs":[[19,20]],"max":20,"cost":[[630,420,780,360],[805,540,1000,460],[1030,690,1280,590],[1320,880,1635,755],[1690,1125,2095,965],[2165,1445,2680,1235],[2770,1845,3430,1585],[3545,2365,4390,2025],[4540,3025,5620,2595],[5810,3875,7195,3320],[7440,4960,9210,4250],[9520,6345,11785,5440],[12185,8125,15085,6965],[15600,10400,19310,8915],[19965,13310,24720,11410],[25555,17035,31640,14605],[32710,21810,40500,18690],[41870,27915,51840,23925],[53595,35730,66355,30625],[68600,45735,84935,39200]]},
"30":{"needs":[[20,20]],"max":20,"cost":[[780,420,660,300],[1000,540,845,385],[1280,690,1080,490],[1635,880,1385,630],[2095,1125,1770,805],[2680,1445,2270,1030],[3430,1845,2905,1320],[4390,2365,3715,1690],[5620,3025,4755,2160],[7195,3875,6085,2765],[9210,4960,7790,3540],[11785,6345,9975,4535],[15085,8125,12765,5805],[19310,10400,16340,7430],[24720,13310,20915,9505],[31640,17035,26775,12170],[40500,21810,34270,15575],[51840,27915,43865,19940],[66355,35730,56145,25520],[84935,45735,71870,32665]]},
"31":{"needs":[],"max":20,"cost":[[70,90,170,70],[90,115,220,90],[115,145,280,115],[145,190,355,145],[190,240,455,190],[240,310,585,240],[310,395,750,310],[395,505,955,395],[505,650,1225,505],[645,830,1570,645],[825,1065,2005,825],[1060,1360,2570,1060],[1355,1740,3290,1355],[1735,2230,4210,1735],[2220,2850,5390,2220],[2840,3650,6895,2840],[3635,4675,8825,3635],[4650,5980,11300,4650],[5955,7655,14460,5955],[7620,9800,18510,7620]]},
"32":{"needs":[],"max":20,"cost":[[120,200,0,80],[155,255,0,100],[195,330,0,130],[250,420,0,170],[320,535,0,215],[410,685,0,275],[530,880,0,350],[675,1125,0,450],[865,1440,0,575],[1105,1845,0,740],[1415,2360,0,945],[1815,3020,0,1210],[2320,3870,0,1545],[2970,4950,0,1980],[3805,6340,0,2535],[4870,8115,0,3245],[6230,10385,0,4155],[7975,13290,0,5315],[10210,17015,0,6805],[13065,21780,0,8710]]},
"33":{"needs":[],"max":20,"cost":[[160,100,80,60],[205,130,100,75],[260,165,130,100],[335,210,170,125],[430,270,215,160],[550,345,275,205],[705,440,350,265],[900,565,450,340],[1155,720,575,430],[1475,920,740,555],[1890,1180,945,710],[2420,1510,1210,905],[3095,1935,1545,1160],[3960,2475,1980,1485],[5070,3170,2535,1900],[6490,4055,3245,2435],[8310,5190,4155,3115],[10635,6645,5315,3990],[13610,8505,6805,5105],[17420,10890,8710,6535]]},
"34":{"needs":[[15,5]],"max":20,"cost":[[155,130,125,70],[200,165,160,90],[255,215,205,115],[325,275,260,145],[415,350,335,190],[535,445,430,240],[680,570,550,310],[875,730,705,395],[1115,935,900,505],[1430,1200,1155,645],[1830,1535,1475,825],[2340,1965,1890,1060],[3000,2515,2420,1355],[3840,3220,3095,1735],[4910,4120,3960,2220],[6290,5275,5070,2840],[8050,6750,6490,3635],[10300,8640,8310,4650],[13185,11060,10635,5955],[16880,14155,13610,7620]]},
"35":{"needs":[[11,20],[16,10]],"max":20,"cost":[[3210,2050,2750,3830],[3980,2540,3410,4750],[4935,3150,4230,5890],[6120,3910,5245,7300],[7590,4845,6500,9055],[9410,6010,8060,11230],[11670,7450,9995,13925],[14470,9240,12395,17265],[17940,11460,15370,21410],[22250,14210,19060,26545],[27590,17620,23635,32915],[34210,21845,29305,40815],[42420,27090,36340,50615],[52600,33590,45060,62760],[65225,41655,55875,77820],[80880,51650,69290,96500],[100290,64045,85915,119660],[124360,79420,106535,148375],[154205,98480,132105,183990],[191215,122115,163810,228145]]},
"36":{"needs":[[16,1]],"max":20,"cost":[[80,120,70,90],[100,155,90,115],[130,195,115,145],[170,250,145,190],[215,320,190,240],[275,410,240,310],[350,530,310,395],[450,675,395,505],[575,865,505,650],[740,1105,645,830],[945,1415,825,1065],[1210,1815,1060,1360],[1545,2320,1355,1740],[1980,2970,1735,2230],[2535,3805,2220,2850],[3245,4870,2840,3650],[4155,6230,3635,4675],[5315,7975,4650,5980],[6805,10210,5955,7655],[8710,13065,7620,9800]]},
"37":{"needs":[[15,3],[16,1]],"max":20,"cost":[[700,670,700,240],[930,890,930,320],[1240,1185,1240,425],[1645,1575,1645,565],[2190,2095,2190,750],[2915,2790,2915,1000],[3875,3710,3875,1330],[5155,4930,5155,1765],[6855,6560,6855,2350],[9115,8725,9115,3125],[12125,11605,12125,4155],[16125,15435,16125,5530],[21445,20525,21445,7350],[28520,27300,28520,9780],[37935,36310,37935,13005],[50450,48290,50450,17300],[67100,64225,67100,23005],[89245,85420,89245,30600],[118695,113605,118695,40695],[157865,151095,157865,54125]]},
"38":{"needs":[[15,10]],"max":20,"cost":[[650,800,450,200],[830,1025,575,255],[1065,1310,735,330],[1365,1680,945,420],[1745,2145,1210,535],[2235,2750,1545,685],[2860,3520,1980,880],[3660,4505,2535,1125],[4685,5765,3245,1440],[5995,7380,4150,1845],[7675,9445,5315,2360],[9825,12090,6800,3020],[12575,15475,8705,3870],[16095,19805,11140,4950],[20600,25355,14260,6340],[26365,32450,18255,8115],[33750,41540,23365,10385],[43200,53170,29910,13290],[55295,68055,38280,17015],[70780,87110,49000,21780]]},
"39":{"needs":[[15,10]],"max":20,"cost":[[400,500,350,100],[510,640,450,130],[655,820,575,165],[840,1050,735,210],[1075,1340,940,270],[1375,1720,1205,345],[1760,2200,1540,440],[2250,2815,1970,565],[2880,3605,2520,720],[3690,4610,3230,920],[4720,5905,4130,1180],[6045,7555,5290,1510],[7735,9670,6770,1935],[9905,12380,8665,2475],[12675,15845,11090,3170],[16225,20280,14200,4055],[20770,25960,18175,5190],[26585,33230,23260,6645],[34030,42535,29775,8505],[43555,54445,38110,10890]]},
"41":{"needs":[[20,20],[16,10]],"max":20,"cost":[[780,420,660,540],[1000,540,845,690],[1280,690,1080,885],[1635,880,1385,1130],[2095,1125,1770,1450],[2680,1445,2270,1855],[3430,1845,2905,2375],[4390,2365,3715,3040],[5620,3025,4755,3890],[7195,3875,6085,4980],[9210,4960,7790,6375],[11785,6345,9975,8160],[15085,8125,12765,10445],[19310,10400,16340,13370],[24720,13310,20915,17115],[31640,17035,26775,21905],[40500,21810,34270,28040],[51840,27915,43865,35890],[66355,35730,56145,45940],[84935,45735,71870,58800]]},
"42":{"needs":[],"max":20,"cost":[[110,160,70,60],[140,205,90,75],[180,260,115,100],[230,335,145,125],[295,430,190,160],[380,550,240,205],[485,705,310,265],[620,900,395,340],[795,1155,505,430],[1015,1475,645,555],[1300,1890,825,710],[1660,2420,1060,905],[2130,3095,1355,1160],[2725,3960,1735,1485],[3485,5070,2220,1900],[4460,6490,2840,2435],[5710,8310,3635,3115],[7310,10635,4650,3990],[9360,13610,5955,5105],[11980,17420,7620,6535]]},
"43":{"needs":[],"max":20,"cost":[[50,80,40,30],[65,100,50,40],[80,130,65,50],[105,170,85,65],[135,215,105,80],[170,275,135,105],[220,350,175,130],[280,450,225,170],[360,575,290,215],[460,740,370,275],[590,945,470,355],[755,1210,605,455],[965,1545,775,580],[1240,1980,990,745],[1585,2535,1270,950],[2030,3245,1625,1215],[2595,4155,2075,1560],[3325,5315,2660,1995],[4255,6805,3405,2550],[5445,8710,4355,3265]]},
"44":{"needs":[[15,5]],"max":20,"cost":[[1600,1250,1050,200],[1950,1525,1280,245],[2380,1860,1565,300],[2905,2270,1905,365],[3545,2770,2325,445],[4325,3380,2840,540],[5275,4120,3460,660],[6435,5030,4225,805],[7850,6135,5155,980],[9580,7485,6285,1195],[11685,9130,7670,1460],[14260,11140,9355,1780],[17395,13590,11415,2175],[21225,16580,13925,2655],[25890,20230,16990,3235],[31590,24680,20730,3950],[38535,30105,25290,4815],[47015,36730,30855,5875],[57360,44810,37640,7170],[69975,54670,45925,8745]]},
"45":{"needs":[[37,10]],"max":20,"cost":[[910,945,910,340],[1190,1240,1190,445],[1560,1620,1560,585],[2045,2125,2045,765],[2680,2785,2680,1000],[3510,3645,3510,1310],[4600,4775,4600,1720],[6025,6255,6025,2250],[7890,8195,7890,2950],[10340,10735,10340,3865],[13545,14065,13545,5060],[17745,18425,17745,6630],[23245,24135,23245,8685],[30450,31620,30450,11375],[39890,41420,39890,14905],[52255,54265,52255,19525],[68450,71085,68450,25575],[89670,93120,89670,33505],[117470,121985,117470,43890],[153885,159805,153885,57495]]},
"46":{"needs":[[15,10],[22,15]],"max":20,"cost":[[320,280,420,360],[410,360,540,460],[525,460,690,590],[670,585,880,755],[860,750,1125,965],[1100,960,1445,1235],[1405,1230,1845,1585],[1800,1575,2365,2025],[2305,2020,3025,2595],[2950,2585,3875,3320],[3780,3305,4960,4250],[4835,4230,6345,5440],[6190,5415,8125,6965],[7925,6930,10400,8915],[10140,8875,13310,11410],[12980,11360,17035,14605],[16615,14540,21810,18690],[21270,18610,27915,23925],[27225,23820,35730,30625],[34845,30490,45735,39200]]}};
const names='|Tiều Phu|Mỏ Đất Sét|Mỏ Sắt|Ruộng Lúa|Xưởng cưa|Lò gạch|Xưởng đúc sắt|Cối xay gió|Lò bánh mì|Nhà kho|Kho lúa||Lò rèn|Đấu trường|Nhà chính|Binh trường|Chợ|Đại sứ quán|Trại lính|Chuồng ngựa|Xưởng chế tạo|Học viện|Hầm ngầm|Tòa thị chính|Lâu đài|Cung điện|Kho báu|Văn phòng giao dịch|Trại lính lớn|Chuồng ngựa lớn|Tường Thành|Tường Đất|Tường Rào|Xưởng đá|Nhà bia|Hố bẫy|Dinh thự tướng|Nhà kho lớn|Kho lúa lớn||Máng nước|Tường đá|Tường tạm|Trung tâm chỉ huy|Nhà máy nước|Bệnh viện'.split('|');
const alias={...Object.fromEntries(Object.entries({"xưởng gỗ": 5, "lò luyện thép": 7, "nhà xay lúa": 8, "lò bánh": 9, "võ đài": 14, "xưởng": 21, "kho bạc": 27, "phòng thương mại": 28, "doanh trại lớn": 29, "trại ngựa": 30, "thợ xây đá": 34, "quán bia": 35, "lâu đài tướng": 37, "kho hàng lớn": 38, "kỳ quan": 40, "tàu ngựa": 41, "tường dã chiến": 43, "công trình nước": 45}).map(([n,g])=>[clean(n),g])),'lo luyen sat':7,'coi xay lua':8,'doanh trai':19,'xuong':21,'ham tru an':23,'diem tap ket':16,'residence':25,'warehouse':10,'granary':11,'main building':15,'rally point':16,'lo luyen kim':13,'toa thi sanh':24,'hoi truong':24,'dinh thu anh hung':37};
function gidOf(j){
 const g=+j.field?.split(':')[2];
 return g||alias[j.name]||names.findIndex(n=>n&&clean(n)===j.name);
}
const caps=[800,1200,1700,2300,3100,4000,5000,6300,7800,9600,11800,14400,17600,21400,25900,31300,37900,45700,55100,66400,80000];
function capLevel(n){const i=caps.findIndex(x=>x>=n);if(i<0)throw Error('Cần sức chứa trên 80.000. Kiểm tra thêm kho.');return i}
const liveVillage=()=>village()||'popup';
function selectVillage(){s.owner=home}
selectVillage();
function snapshot(){
 if(liveVillage()!==(s.owner||s.q[0]?.v||liveVillage()))return;
 const map=s.map??={};
 const cp=one('[data-culture-points],.culturePoints,.culturePointsOverview,#culturePoints');
 if(cp){
  const pair=cp.textContent.replace(/[.,\s]/g,'').match(/(\d+)\/(\d+)/);
  if(pair){s.cp=+pair[1];s.cpGoal=+pair[2]}
  else if(cp.dataset.culturePoints)s.cp=+cp.dataset.culturePoints;
 }
 const heroBag=[1,2,3,4].map(i=>num(one('.heroInventory [data-resource="r'+i+'"] .amount,.heroInventory .r'+i+' .amount')));
 if(heroBag.every(Number.isFinite))s.inventory=heroBag;
 const town=['/village','/dorf2.php','/village/center'].includes(location.pathname);
 const field=['/resources','/dorf1.php','/village/resources'].includes(location.pathname);
 if(!town&&!field)return;
 const found={};
 for(const e of document.querySelectorAll(town?'.buildingSlot[data-aid],.wall[data-aid],.cityWall[data-aid],a[data-aid][data-gid]':'a[data-aid][data-gid]')){
  const aid=+e.dataset.aid,gid=+e.dataset.gid;
  if(!Number.isInteger(aid)||aid<(town?19:1)||aid>(town?41:18))continue;
  if(!gid&&town&&e.matches('.buildingSlot')&&e.hasAttribute('data-gid')){delete map[aid];continue}
  if(!names[gid]||field&&gid>4)continue;
  if(town&&map[aid]?.gid!==gid)delete map[aid];
  const level=readSlotLevel(e,field);
  if(level===null)continue;
  const name=clean(e.dataset.name||'').replace(/\s*(cap|level)\s*\d+$/,'');
  found[aid]={aid,gid,level,name:name&&gidOf({name})===gid?name:clean(names[gid]),screen:location.pathname};
 }
 if(town)for(const [i,t] of scanTown()){
  if(!t)continue;
  const aid=+t.field?.split(':')[1],gid=[25,10,11,15][i];
  if(aid>=19&&aid<=41&&!found[aid])found[aid]={aid,gid,name:t.name,level:t.level,screen:location.pathname};
 }
 if(town){
  const wall=wallSlot();
  if(wall&&!wall.conflict&&wall.gid&&wall.level>0)found[40]={aid:40,gid:wall.gid,level:wall.level,name:clean(names[wall.gid]),screen:location.pathname};
 }
 Object.assign(map,found);
 if(field&&Object.keys(found).length===18)s.fieldsAt=Date.now();
 if(town&&Object.keys(found).length)s.townAt=Date.now();
 const tribe=one('.village1 [class*="tribe"],.village1[class*="tribe"],.buildingSlot[class*="tribe"]')?.className?.toString().match(/tribe([1236])\b/);
 if(tribe&&(tribe[1]!=='6'||server==='TS8')){s.tribe=+tribe[1];section.querySelector('[aria-label="Bộ tộc"]').value=s.tribe}
 for(const [k,sel] of Object.entries({cp:'[data-culture-points],.culturePoints .value',freeCrop:'#stockBarFreeCrop,.freeCrop .value',settlers:'.troops [data-unit="settler"] .num'})){
  const e=one(sel),n=num(e);if(e&&Number.isFinite(n))s[k]=n;
 }
 const production=[...document.querySelectorAll('#production .num,.production .num')].map(num);
 if(production.length===4&&production.every(Number.isFinite))s.production=production;
 save();
}
// Only a new building's own card describes its prerequisites.
// Existing building pages also list unrelated research and training requirements.
function isNewBuilding(j){
 return j?.kind==='Xây mới'&&j.level===0;
}
function requirementRows(root){
 const needs=new Map();
 if(!root)return [];
 for(const e of root.querySelectorAll('.requirements,.prerequisites,[data-requirements],.buildingRequirement')){
  const text=clean(e.innerText);
  for(const [g,n] of names.entries()){
   if(!n)continue;
   const m=text.match(new RegExp('(?:^|[,;: ]+)'+clean(n)+'\\s*(?:cap(?: do)?|level)\\s*(\\d+)\\b'));
   if(m&&+m[1]>0)needs.set(g,+m[1]);
  }
 }
 return [...needs];
}
// Share preferred positions across villages of this account on this world.
function strategyLayout(list){
 const storage=queueKey(account,'layout53');
 let saved={};
 try{saved=JSON.parse(localStorage.getItem(storage))||{}}catch{}
 const preferred={},used=new Set(),available=new Map(),planned=[],unread=new Set();
 const ordinary=n=>Number.isInteger(n)&&n>=19&&n<=38;
 for(const [g,n] of Object.entries(saved))if(ordinary(n)&&names[g])preferred[g]=n;
 function reserve(g,n){
  used.add(n);
  if(g>4&&ordinary(n)&&!preferred[g]&&!Object.values(preferred).includes(n))preferred[g]=n;
 }
 for(const t of list)reserve(t.gid,t.aid);
 for(const j of s.q)reserve(gidOf(j),Number(canonical(j.field)?.split(':')[1]));
 for(const e of document.querySelectorAll('div.buildingSlot[data-aid],a[data-aid][data-gid]')){
  const n=Number(e.dataset.aid);
  if(!ordinary(n)&&n!==39&&n!==40)continue;
  const field=mapKey(e);
  if(+e.dataset.gid>0&&!list.some(t=>t.aid===n&&t.gid===+e.dataset.gid))unread.add(+e.dataset.gid);
  if(+e.dataset.gid>0||e.matches('.underConstruction,.under-construction,.loading,[aria-busy=true]')||
     e.querySelector('[data-gid]:not([data-gid="0"]),.underConstruction,.under-construction')||
     readSlotLevel(e,false)>0||[...e.classList].some(c=>/^g[1-9]\d*$/.test(c))){used.add(n);continue}
  if(!active(e)||!['aid:'+n+':slot','aid:'+n+':0'].includes(field))continue;
  if(!e.hasAttribute('data-gid')&&!e.matches('.empty,.g0,.free,.buildingSlotEmpty')&&!/o trong|dat trong|empty|construction site/.test(clean(e.title||e.dataset.name)))continue;
  available.set(n,field);
 }
 function allocate(g){
  if(unread.has(g))throw Error('Đã thấy '+names[g]+' nhưng chưa rõ cấp. Phân tích lại làng.');
  const name=clean(names[g]),fixed=g===16?39:wallGids.includes(g)?40:null;
  if(!buildTypes.has(name)&&!fixed)return;
  const free=[...available.keys()].filter(n=>!used.has(n)&&(fixed?n===fixed:ordinary(n))).sort((a,b)=>a-b);
  const aid=free.includes(preferred[g])?preferred[g]:free.find(n=>!Object.values(preferred).includes(n))||free[0];
  if(!aid)return;
  reserve(g,aid);planned.push(names[g]+' ô '+aid);
  return {aid,gid:g,name,level:0,screen:'/village',seed:{field:available.get(aid)}};
 }
 return {allocate,preview:()=>planned.length?'Xây mới · '+planned.join(', ')+'.\n':'',
  commit:()=>localStorage.setItem(storage,JSON.stringify(preferred))};
}
function planQueue(input,targets=[],priority=false,layout=null){
 if(input.some(wrongRallySlot))throw Error('Kiểm tra vị trí Binh trường. Chỉ được xây Binh trường tại ô 39.');
 const v=liveVillage(),pool=Object.values(s.map||{}).map(t=>({...t})),result=[],missing=new Set(),busy=new Set();
 const aidOf=j=>Number(canonical(j.field)?.split(':')[1]);
 const original=input.filter(j=>j.v===v&&j.popup&&aidOf(j));
 const byAid=aid=>pool.find(t=>t.aid===aid);
 for(const j of original){
  const aid=aidOf(j),gid=gidOf(j);
  if(gid<1)continue;
  const t=byAid(aid);
  if(t&&j.kind==='Xây mới'&&t.gid!==gidOf({name:j.name}))throw Error('Ô đã có công trình khác.');
  if(!t)pool.push({aid,gid,name:j.name,level:j.level,screen:j.screen,seed:j});
  else if(t.gid!==gid)throw Error('Ô '+aid+' đã đổi loại. Kiểm tra trước khi lập lịch.');
  else if(t.seed)t.level=Math.min(t.level,j.level);
 }
 const best=g=>pool.filter(t=>t.gid===g).sort((a,b)=>b.level-a.level||a.aid-b.aid)[0];
 function need(g,end,rush,forced){
  if(!end)return;
  if([10,11].includes(g)&&!forced&&best(g+28)?.level>=end)return;
  let t=forced||best(g);
  if(!t&&layout&&g>4){
   t=layout.allocate(g);
   if(t)pool.push(t);
  }
  if(!t){missing.add(names[g]+' cấp '+end);return}
  if(t.level>=end)return;
  if(busy.has(t.aid))throw Error('Điều kiện vòng tại '+names[g]+'. Kiểm tra sức chứa kho.');
  const rule=rules[g];
  if(rule&&end>rule.max)throw Error(names[g]+' tối đa cấp '+rule.max+'.');
  if([25,26,44].includes(g)&&[25,26,44].some(h=>h!==g&&best(h)))throw Error('Lâu đài, Cung điện và Trung tâm chỉ huy không thể xây cùng làng.');
  busy.add(t.aid);
  while(t.level<end){
   const l=t.level;
   const requested=original.find(j=>aidOf(j)===t.aid&&j.level===l);
   if(l===0){
    const only={31:1,32:2,33:3,35:2,36:3,41:1};
    if(only[g]&&s.tribe&&s.tribe!==only[g])throw Error(names[g]+' không thuộc bộ tộc đã chọn.');
    for(const [id,n] of rule?.needs||[])need(id,n,rush);
   }
   if(isNewBuilding(requested)){
    for(const [id,n] of requested.requires||[])if(id!==g)need(id,n,rush);
   }
   // Keep both stores ready before the first level-six field, including old queues.
   if(g>=1&&g<=4&&l>=5){
    need(10,2,rush);
    need(11,2,rush);
   }
   const cost=rule?.cost[l];
   if(cost){
    const w=capLevel(Math.max(...cost.slice(0,3))),c=capLevel(cost[3]);
    if(w&&g!==10)need(10,w,rush);
    if(c&&g!==11)need(11,c,rush);
   }
   let row=requested;
   if(row?.requires&&!isNewBuilding(row)){
    row={...row};delete row.requires;
   }
   if(!row){
    const fresh=g>4&&l===0;
    if(fresh&&!t.seed&&![15,16].includes(g)){missing.add(names[g]+' cấp 1');break}
    row={id:crypto.randomUUID(),v,popup:true,screen:t.screen,field:t.seed?.field||'aid:'+t.aid+':'+g,name:t.name,level:l,
     title:names[g]+' Cấp '+l,kind:g<=4?'Mỏ':fresh?'Xây mới':'Công trình',chain:true,category:buildTypes.get(t.name)?.[2]};
   }
   result.push(rush?{...row,rush:true}:row);
   t.level++;
  }
  busy.delete(t.aid);
 }
 for(const [g,n,aid] of targets)need(g,n,priority,aid?byAid(aid):undefined);
 for(const j of input){
  const t=original.includes(j)&&byAid(aidOf(j));
  if(!t||gidOf(j)<1){result.push(j);continue}
  if(j.level+1<=(s.map?.[t.aid]?.level??0)&&s.map[t.aid].name!==j.name&&gidOf({name:j.name})!==t.gid)throw Error('Tên không khớp ở ô '+t.aid+'. Kiểm tra lại.');
  need(t.gid,j.level+1,j.rush,t);
 }
 return {result,missing:[...missing]};
}
function arrange(){
 if(s.run||!s.q.length)return;
 try{
  const latest=s.q.at(-1);
  const wanted=s.q.filter(j=>j.popup&&j.kind!=='Mỏ'&&(j===latest||sameSite(j,latest)||j.waitingSite));
  // Resolve dependencies when visiting the dependent row. Only explicit strategy targets take priority.
  if(siteConflict())return say(siteConflict());
  const {result,missing}=planQueue(s.q);
  for(const j of wanted)j.waitingSite=!!missing.length;
  save();
  if(missing.length)return say('Đã giữ yêu cầu. Chọn ô rồi dùng + Xây mới cho '+missing.join(', ')+'. Với mỏ, mở trang Tài nguyên để đọc cấp.');
  const diff=result.length-s.q.length;
  s.q=result;render();
  if(diff)say('Đã chèn điều kiện ngay trước mục cần xây · '+s.q.length+' lượt. Kiểm tra rồi bấm Chơi.');
 }catch(e){say(e.message)}
}
const strategy=add(section,'details');
add(strategy,'summary','Chiến thuật phát triển');
const selectors=add(strategy,'div');
selectors.style.cssText='display:grid;grid-template-columns:70px minmax(0,3fr) minmax(0,2fr);gap:6px';
function strategySelect(label){
 const field=add(selectors,'label',label);
 const select=add(field,'select');
 select.setAttribute('aria-label',label);
 select.style.cssText='display:block;width:100%;min-width:0';
 return select;
}
const world=strategySelect('Máy chủ');
for(const id of Object.values(worlds))add(world,'option',id==='TLR'?'TLR x2':id).value=id;
world.value=server;
const mode=strategySelect('Nhiệm vụ');
for(const [id,text] of [['2','7 ngày Làng 2'],['3','Lên làng 3'],['support','Làng 1 hỗ trợ làng 2']])add(mode,'option',text).value=id;
const gaulPlans={
 defense:{hint:'Hầm ngầm 10 · Tường rào 10 · Hố bẫy 5 · Trại lính 10',
  start:[[23,3],[16,1],[36,1],[33,2],[15,3],[19,1]],
  middle:[[10,3],[11,3],[19,3],[23,10],[36,5],[33,5]],
  finish:[[11,5],[10,5],[19,5],[33,10],[19,10]]}
};
if(server==='TS2')add(mode,'option','Phòng thủ').value='defense';
mode.value=({gaulDef:'defense'})[s.strategy]||s.strategy||'2';
function selectedGaulPlan(){
 return world.value==='TS2'&&tribe.value==='3' ? gaulPlans[mode.value] : null;
}
if(!mode.value)mode.value='2';
mode.onchange=()=>{if(world.value===server){s.strategy=mode.value;save()}analyze()};
const tribe=strategySelect('Bộ tộc');
for(const [i,t] of ['Bộ tộc…','Romans','Teutons','Gauls'].entries())add(tribe,'option',t).value=i;
if(server==='TS8')add(tribe,'option','Người Ai Cập (Egyptians)').value='6';
tribe.value=s.tribe||0;
tribe.onchange=()=>{if(world.value===server){s.tribe=+tribe.value;save()}analyze()};
const openWorld=add(strategy,'a');
openWorld.target='_blank';openWorld.rel='noopener noreferrer';openWorld.hidden=true;
openWorld.style.color='#ceffa8';
let localChoice=[mode.value,tribe.value];
world.onchange=()=>{
 const id=world.value;
 if(!scan.disabled)localChoice=[mode.value,tribe.value];
 mode.querySelector('[value="defense"]')?.remove();
 tribe.querySelector('[value="6"]')?.remove();
 if(id==='TS2')add(mode,'option','Phòng thủ').value='defense';
 if(id==='TS8')add(tribe,'option','Người Ai Cập (Egyptians)').value='6';
 if(id===server)[mode.value,tribe.value]=localChoice;
 openWorld.hidden=id===server;
 openWorld.textContent=id===server?'':'Mở '+id+' trong tab mới ↗';
 openWorld.href='https://'+Object.keys(worlds).find(host=>worlds[host]===id)+'/resources';
 analyze();
};
const summary=add(strategy,'div');summary.style.whiteSpace='pre-line';
const week=add(strategy,'details');
const weekTitle=add(week,'summary');
add(week,'div','Ngày 1–2 · Ưu tiên sản xuất cho Tướng, thám hiểm ngắn và nhận thưởng nhiệm vụ. Mỏ 1 → 2 → 4, hai kho lên 3.');
add(week,'div','Ngày 3–4 · Mỏ 5, ưu tiên đất sét và gỗ. Đánh dấu 2–3 ô 15c hoặc 9c có thưởng lúa 75–150%.');
add(week,'div','Ngày 5–6 · Lâu đài (Dinh thự) 10, hai kho đủ luyện từng dân. Bạn luyện lần lượt 3 dân định cư. Kiểm tra bảo hộ và chuẩn bị quân thủ.');
const weekGoal=add(week,'div');
add(week,'small','Hàng chờ chỉ xây dựng. Các mốc ngày phụ thuộc sản lượng. Không mua tăng sản lượng, không dùng NPC.');
const festival=add(strategy,'label'),partyOpt=add(festival,'input');
partyOpt.type='checkbox';partyOpt.checked=!!s.townHall;festival.append(' Thêm Tòa thị chính để mở lễ hội');
partyOpt.onchange=()=>{s.townHall=partyOpt.checked;save()};
const festivalBreak=add(strategy,'br');
const productionLabel=add(strategy,'label'),productionOpt=add(productionLabel,'input');
productionOpt.type='checkbox';productionOpt.checked=s.autoProduction!==false;
productionLabel.append(' Tướng sản xuất tài nguyên thiếu nhất');
const productionNote=add(strategy,'div',s.lastProduction?.msg||'');
productionOpt.onchange=()=>{s.autoProduction=productionOpt.checked;save()};
const scan=add(strategy,'button','Phân tích làng'),make=add(strategy,'button','Tạo hàng chờ');
const prices={1:[4600,4200,5800,4400],2:[5800,4400,4600,5200],3:[4400,5600,4200,3900]};
if(server==='TS8')prices[6]=[4560,5890,4370,4180];
function settlerPrice(){
 const id=+tribe.value;

 if(!prices[id])return;
 return s.settlerCostTribe===id&&s.settlerCost ? s.settlerCost : prices[id];
}
function analyze(){
 const list=Object.values(s.map||{});
 const fields=list.filter(t=>t.gid<=4);
 week.hidden=mode.value!=='2';
 weekTitle.textContent='Lộ trình '+(world.value==='TLR'?'x2':'x1')+' · 7 ngày dự kiến';
 weekGoal.textContent='Ngày 7 · Kiểm tra '+(s.cpGoal?s.cpGoal.toLocaleString('vi-VN'):world.value==='TLR'?'đủ':'2.000')+' điểm văn hóa theo máy chủ, ô mở rộng, 3 dân và 750 mỗi loại. Bạn gửi khai hoang.';
 const gaul=selectedGaulPlan();
 const previewWorld=world.value!==server;
 scan.disabled=previewWorld;
 const gaulOnly=mode.value==='defense';
 festival.hidden=festivalBreak.hidden=previewWorld||gaulOnly;
 make.disabled=!gaul&&gaulOnly;
 summary.textContent=previewWorld?'Xem trước '+world.value+' · Đang ở '+server:(valid()?villageTitle():'Chưa xác nhận làng')+' · '+fields.length+'/18 mỏ'+(fields.length?' · cấp '+Math.min(...fields.map(t=>t.level))+'–'+Math.max(...fields.map(t=>t.level)):'');
 if(gaul)summary.textContent+='\n'+gaul.hint;
 else if(make.disabled)summary.textContent+='\nChọn Gauls để dùng nhiệm vụ này.';
 else if(mode.value==='2')summary.textContent+='\nMỏ 5 · Nhà chính 5 · Lâu đài 10 · Tự xếp ô';
 if(previewWorld)make.disabled=true;
}
function captureTrainingCost(){
 const row=settlerRow();
 if(!row)return;
 const values=[1,2,3,4].map(i=>num(row.querySelector('[data-resource="r'+i+'"],.r'+i+' + .value,.r'+i+' + span')));
 if(values.every(n=>n>=1000&&n<=20000)){
  s.settlerCost=values;
  s.settlerCostTribe=+tribe.value;
 }
}
function analyzeAll(){
 if(s.run)return say('Dừng trước khi phân tích.');
 if(!village())return say('Chưa đọc được làng. Mở trang Tài nguyên.');
 snapshot();analyze();
 s.scanning={v:village(),stage:'fields',at:Date.now()};save();
 if(location.pathname!=='/resources')location.assign('/resources');else scanStep();
}
function scanStep(tries=0){
 const task=s.scanning;
 if(!task)return;
 if(s.run||task.v!==village()||Date.now()-task.at>60000){delete s.scanning;save();return}
 snapshot();analyze();
 if(task.bulkTarget){
  const returning=task.stage==='return';
  if(!returning&&s.townAt>=task.at){
   task.stage='return';task.at=Date.now();save();location.assign(task.screen);return;
  }
  if(returning&&s.fieldsAt>=task.at){
   delete s.scanning;save();bulkGoal.value=String(task.bulkTarget);queueBulk(true);return;
  }
  if(tries<12)return setTimeout(()=>scanStep(tries+1),500);
  delete s.scanning;save();return say('Không đọc được bản đồ. Hàng chờ được giữ nguyên. Hãy bấm Phân tích làng.');
 }
 const field=task.stage==='fields';
 if((field?s.fieldsAt:s.townAt)>=task.at){
  if(field){task.stage='town';save();location.assign('/village');return}
  delete s.scanning;save();strategy.open=true;say('Đã đọc mỏ và công trình. Kiểm tra mục tiêu rồi tạo hàng chờ.');return;
 }
 if(tries<12)return setTimeout(()=>scanStep(tries+1),500);
 delete s.scanning;save();say('Chưa đọc đủ '+(field?'18 ô tài nguyên':'cấp công trình')+'. Kiểm tra bản đồ làng.');
}
scan.onclick=analyzeAll;
make.onclick=()=>{
 if(world.value!==server)return;
 if(s.run||location.pathname!=='/village'||!village())return say('Dừng và về trung tâm làng cần lập lịch.');
 snapshot();analyze();
 if(make.disabled)return say("Nhiệm vụ chưa hỗ trợ bộ tộc này.");
 const list=Object.values(s.map||{}),fields=list.filter(t=>t.gid<=4);
 if(fields.length!==18||!s.townAt)return say('Bấm Phân tích làng trước.');
 if(s.q.some(j=>j.v!==village()||!j.popup))return say('Có mục khác làng hoặc kiểu trang.');
 if(siteConflict())return say(siteConflict());
 const targets=[];
 const order=mode.value==='2'?[2,1,4,3]:[4];
 function mines(max,from=1){
  const rank=t=>order.includes(t.gid)?order.indexOf(t.gid):order.length;
  const sorted=[...fields].sort((a,b)=>rank(a)-rank(b)||a.aid-b.aid);
  for(let n=from;n<=max;n++)for(const t of sorted)if(t.level<n)targets.push([t.gid,n,t.aid]);
 }
 const gaul=selectedGaulPlan();
 if(gaul){
  if(tribe.value!=='3'||s.tribe!==3)return say('Chỉ áp dụng cho làng Gaul.');
  targets.push(...gaul.start);
  mines(2);
  targets.push(...gaul.middle);
  mines(3);
  targets.push(...gaul.finish);
 }else if(mode.value==='support'){
  targets.push([17,1]);mines(4);targets.push([17,3]);
 }else{
  const cost=settlerPrice();
  if(!cost)return say('Chọn đúng bộ tộc.');
  if(mode.value==='3'&&s.originVillage===village())return say('Hãy chuyển sang làng 2 để lập lịch Làng 3.');
  if(list.some(t=>[26,44].includes(t.gid)))return say('Làng này có Cung điện hoặc Trung tâm chỉ huy. Không thêm Lâu đài.');
  if(mode.value==='2'){
   mines(1);targets.push([10,1],[11,1]);
   mines(2,2);targets.push([10,3],[11,3]);
   mines(4,3);targets.push([15,5],[18,1],[17,1]);
   mines(5,5);targets.push([18,3],[17,3],[25,1]);
  }else{
   mines(1);targets.push([10,1],[11,1],[15,5],[25,1]);
  }
  targets.push([25,10],[10,capLevel(Math.max(...cost.slice(0,3)))],[11,capLevel(cost[3])]);
 }
 if(mode.value==='2')targets.push([23,3]);
 if(!gaul&&partyOpt.checked)targets.push([24,1]);
 try{
  const layout=strategyLayout(list);
  const {result,missing}=planQueue(s.q,targets,true,layout);
  if(missing.length)return say('Không đủ ô trống đã xác minh hoặc thiếu công trình · '+missing.join(', ')+'. Sau đó tạo lại lịch.');
  const count=result.filter(j=>j.rush).length;
  if(!count){layout.commit();return say('Đã đạt mục tiêu xây dựng. Đã lưu vị trí nhà cho làng sau.')}
  if(!confirm(mode.selectedOptions[0].textContent+' · '+tribe.selectedOptions[0].textContent+' · '+village()+'\nƯu tiên '+count+' lượt, giữ '+(result.length-count)+' mục khác sau đó.\n'+layout.preview()+result.slice(0,8).map(j=>j.title+' → '+(j.level+1)).join('\n')))return;
  layout.commit();
  if(mode.value==='2')s.originVillage=village();
  s.q=result;render();say('Đã lập lịch. Bấm Chơi để bắt đầu.');
 }catch(e){say(e.message)}
};
function settlerRow(){
 const rows=[...document.querySelectorAll('tr,.troop,.unit,.troopDetail,.trainingUnit,[data-unit-id]')].filter(e=>e.getClientRects().length&&/\b(dan dinh cu|settlers?)\b/.test(clean(e.innerText))&&e.querySelector('input:not([type=hidden])'));
 return rows.find(r=>!rows.some(o=>o!==r&&r.contains(o)));
}
const buildSelect=add(section,'select');
buildSelect.setAttribute('aria-label','Công trình xây mới');
add(buildSelect,'option','Chọn công trình…').value='';
for(const [g,label] of Object.entries(["", "Tiều Phu", "Mỏ Đất Sét", "Mỏ sắt", "Ruộng lúa", "Xưởng Gỗ", "Lò Gạch", "Lò luyện thép", "Nhà Xay Lúa", "Lò Bánh", "Nhà Kho", "Kho Lúa", "", "Lò Rèn", "Võ Đài", "Nhà chính", "Binh Trường", "Chợ", "Đại sứ quán", "Trại Lính", "Chuồng Ngựa", "Xưởng", "Học Viện", "Hầm Ngầm", "Tòa Thị Chính", "Lâu Đài", "Cung điện", "Kho Bạc", "Phòng Thương Mại", "Doanh trại lớn", "Trại Ngựa", "Tường Thành", "Tường Đất", "Tường Rào", "Thợ xây đá", "Quán bia", "Hố bẫy", "Lâu Đài Tướng", "Kho Hàng Lớn", "Kho Lúa Lớn", "Kỳ Quan", "Tàu ngựa", "Tường đá", "Tường dã chiến", "Trung tâm Chỉ huy", "Công trình nước", "Bệnh viện"])){
 const old=buildTypes.get(clean(names[g]));
 if(old&&label&&!buildTypes.has(clean(label)))buildTypes.set(clean(label),[label,clean(names[g]),old[2]]);
}
for(const g of [37,41])buildTypes.set(clean(names[g]),[names[g],clean(names[g]),g===37?0:1]);
const groups=sections.map(label=>{const g=add(buildSelect,'optgroup');g.label=label;return g});
for(const [name,[label,,i]] of buildTypes)add(groups[i],'option',wallLabel(name,label)).value=name;
function discoverTypes(){
 if(!newSite())return;
 const i=Math.max(0,sections.findIndex((_,i)=>categoryLink(i)?.closest('.active,[aria-selected=true]')));
 for(const h of document.querySelectorAll('h2,h3,h4,.buildingName,.buildingListItem .title')){
  const label=h.innerText?.trim(),name=clean(label);
  if(!h.getClientRects().length||!/^([a-z ]{2,40})$/.test(name)||excludedSite(name)||buildTypes.has(name)||h.closest('.requirements,.prerequisites'))continue;
  buildTypes.set(name,[label,name,i]);
  if(!siteCard(name)){buildTypes.delete(name);continue}
  add(groups[i],'option',wallLabel(name,label)).value=name;
 }
}
buildSelect.addEventListener('pointerdown',discoverTypes);
buildSelect.addEventListener('focus',discoverTypes);
discoverTypes();
button('+ Xây mới',()=>{
 if(!buildTypes.has(buildSelect.value))return say('Chọn tên công trình trước.');
 let name=buildSelect.value;
 if(walls.includes(name)&&newSite()){
  const visible=walls.filter(n=>siteCard(n));
  if(visible.length!==1)return say('Chưa nhận diện được tên tường. Mở ô tường ở rìa làng.');
  name=visible[0];buildSelect.value=name;
 }
 const label=buildTypes.get(name)[0];
 if(s.run)return say('Dừng trước khi thêm.');
 if(!newSite())return say(walls.includes(name)?'Chọn vị trí tường ở rìa làng. Nếu đã thấy cấp tường, dùng + Thêm.':'Mở ô đất trống trước.');
 let j=newBuilding(name);
 if(!j&&picked&&newSite()&&rules[gidOf({name})]&&!walls.includes(name)){
  j={id:crypto.randomUUID(),v:liveVillage(),popup:true,kind:'Xây mới',name,title:label+' Cấp 0',level:0};
 }
 if(j){j.category=buildTypes.get(name)[2];j.requires=requirementRows(siteCard(name))}
 if(!j){
  const tab=categoryLink(buildTypes.get(name)[2]);
  if(tab&&!tab.closest('.active,[aria-selected=true]')&&(!tab.href||new URL(tab.href,location.href).origin===location.origin)){
   tab.click();return say('Đã chọn nhóm. Kiểm tra '+label+' rồi bấm + Xây mới lần nữa.');
  }
 }
 if(!j)return say('Không thấy riêng thẻ '+label+'. Kiểm tra '+sections[buildTypes.get(name)[2]]+'. Nếu đã có nhà, mở nhà và dùng + Thêm.');
 if(!picked||Date.now()-picked.time>120000||!/^\/(village|village\/center|dorf2\.php)$/.test(picked.screen)||
 !(/^(aid:\d+:(slot|0)|buildingSlot\d+)$/.test(picked.field)||walls.includes(name)&&/^aid:40:(31|32|33|42|43)$/.test(picked.field)))return say('Chưa xác minh được ô đất. Đóng rồi chọn lại ô trống. Xem Chẩn đoán ô.');
 if(wrongRallySlot({...j,field:picked.field}))return say('Ô 39 dành riêng cho Binh trường. Chọn đúng ô rồi thêm lại.');
 if((walls.includes(name))!==/^(aid:40:|buildingSlot40$)/.test(picked.field))return say('Ô 40 dành riêng cho tường của bộ tộc. Kiểm tra lại vị trí.');
 if(+levelGoal.value>(rules[gidOf(j)]?.max||20))return say('Cấp đích vượt mức tối đa của '+label+'.');
 if(s.q.some(x=>x.v!==j.v||!x.popup||x.screen===picked.screen&&canonical(x.field)===canonical(picked.field)))return say('Ô đã có trong lịch hoặc khác làng.');
 remember(j,picked);s.q.push(j);clearPick();render();if(+levelGoal.value>1)return appendLevels(j,1);say('Đã ghi ô '+j.field+' cho '+label+'.');arrange();
});
function enqueue(city){
 if(+levelGoal.value&&(!current()||current()?.name==='open')&&selectedChain())return;
 if(newSite())return say('Đang ở Xây Kiến Trúc Mới. Chọn tên nhà rồi bấm + Xây mới.');
 say('Đang đọc cửa sổ…');
 const j=current();
 if(!j){
  const text=clean(document.body.innerText);
  const matches=text.match(/nang toi cap\s*\d+/g)||[];
  return say('Chưa đọc được tên và cấp. '+(matches.length?'Không ghép được với tiêu đề.':'Mở chi tiết mỏ hoặc công trình rồi thử lại.'));
 }
 if(s.run)return say('Dừng trước khi thêm mục.');
 if(s.q.some(x=>x.v!==j.v||!!x.popup!==!!j.popup))return say('Chỉ thêm cùng làng và cùng kiểu cửa sổ.');
 if((city||picked?.screen==='/village')&&j.name==='open')return say('Chưa đọc được tên nhà. Mở chi tiết một công trình đã xây.');
 j.kind=city?'Công trình':/^(tieu phu|mo |rung|ruong|bai khai thac|woodcutter|clay pit|iron mine|cropland)/.test(j.name)?'Mỏ':j.name==='open'?'Ô':'Công trình';
 const slot=picked&&Date.now()-picked.time<60000?picked:null;
 if(+levelGoal.value&&(!slot||!j.popup))return say('Mở lại ô để lấy mã hoặc bấm Nối trên dòng đã có.');
 if(+levelGoal.value&&slot&&j.popup){
  remember(j,slot);
  const prev=recentBuild();
  const from=prev&&sameSite(prev,j)&&prev.name===j.name?Math.max(j.level,prev.level+1):j.level;
  return appendLevels(j,j.name==='nha kho'&&from===0?1:from);
 }
 if(s.q.some(x=>x.id===j.id||(slot?.field&&canonical(slot.field)?.startsWith('aid:')&&canonical(slot.field)===canonical(x.field))||(j.popup&&slot&&slot.target&&slots.get(x)?.target===slot.target)))return say('Ô này đã có trong danh sách.');
 if(j.popup&&slot){
  remember(j,slot);
  if(j.locator&&s.q.some(x=>x.locator===j.locator&&x.screen===j.screen))return say('Ô này đã có trong danh sách.');
 }
 clearPick();
 if(j.popup&&!j.field&&!j.locator&&!j.point)useRoute(j);
 j.cropBlocked=needsCrop(j.popup?popupRoot:one('#build'));
 s.q.push(j);
 if(j.kind==='Công trình'){render();say('Đã thêm '+j.title);return arrange()}
 const priority=prioritizeCrop();
 render();
 if(priority)return say('Đã xếp Ruộng Lúa trước công trình thiếu lương thực. Đóng chi tiết rồi bấm Chơi.');
 if(j.cropBlocked)return say('Đã thêm '+j.title+'. Hãy thêm một Ruộng Lúa để xây trước. Bù từ túi không tăng lúa dư.');
 say(j.popup?'Đã thêm. Đóng cửa sổ để chọn tiếp. Đóng hết rồi bấm Chơi.':'Đã thêm một cấp.');
}
function readSlotLevel(e,field){
 const label=e.querySelector('.labelLayer');
 const values=[e.dataset.level,e.querySelector('[data-level]')?.dataset.level,label?.textContent,e.querySelector('.level,.buildingLevel')?.textContent,e.innerText];
 for(const v of values)if(/^\d{1,2}$/.test(v?.trim()))return Number(v);
 const tip=clean([e.title,e.dataset.name,e.dataset.tooltip,e.getAttribute('aria-label')].join(' '));
 const match=tip.match(/(?:cap|level)\s*(\d+)/);
 if(match)return Number(match[1]);
 // Travian renders level zero as a blank resource badge.
 if(field&&e.matches('a.level[data-aid][data-gid]')&&e.getClientRects().length&&
    (label||e.closest('.village1,#resourceFieldContainer'))&&
    !values.some(v=>v?.trim())&&!e.matches('[aria-busy=true],.loading'))return 0;
 return null;
}
const bulkRow=add(section,'div');
const bulkGoal=add(bulkRow,'select');
bulkGoal.setAttribute('aria-label','Cấp toàn bộ tài nguyên');
for(let n=1;n<=20;n++)add(bulkGoal,'option','Cấp '+n).value=n;
const bulkButton=add(bulkRow,'button','Nâng toàn bộ tài nguyên');
bulkButton.type='button';
add(bulkRow,'div','Mỏ lên cấp 6 → Nhà kho và Kho lúa tối thiểu cấp 2. Các cấp sau tự tính theo sức chứa.');
bulkButton.onclick=()=>queueBulk(false);
function queueBulk(scanned){
 if(s.run)return say('Bấm Dừng trước khi thêm toàn bộ tài nguyên.');
 const screen=location.pathname,target=Number(bulkGoal.value);
 if(!['/resources','/dorf1.php','/village/resources'].includes(screen)||current())return say('Mở trang Tài nguyên và đóng cửa sổ chi tiết trước.');
 const v=village()||'popup';
 if(s.q.some(j=>j.v!==v))return say('Hàng chờ thuộc làng khác. Hãy kiểm tra lại làng đang mở.');
 const labels=['','Tiều Phu','Mỏ Đất Sét','Mỏ Sắt','Ruộng Lúa'];
 const fields=new Map();
 for(const a of document.querySelectorAll('a[data-aid][data-gid]')){
  const aid=Number(a.dataset.aid),gid=Number(a.dataset.gid);
  if(!Number.isInteger(aid)||aid<1||aid>18||!labels[gid]||!a.getClientRects().length)continue;
  const text=readSlotLevel(a,true);
  if(text===null)continue;
  const old=fields.get(aid);
  if(old&&(old.gid!==gid||old.level!==+text))return say('Ô '+aid+' có dữ liệu không thống nhất. Hãy tải lại trang.');
  fields.set(aid,{aid,gid,level:+text});
 }
 if(fields.size!==18)return say('Đọc được '+fields.size+'/18 ô. Chưa thêm mục nào. Hãy mở đầy đủ bản đồ tài nguyên.');
 const extra=[];
 for(const {aid,gid,level} of fields.values()){
  const label=labels[gid],name=clean(label),field='aid:'+aid+':'+gid;
  let next=level;
  for(const j of s.q){
   if((j.popup?canonical(j.field):'aid:'+j.id)!=='aid:'+aid)continue;
   if(j.name!==name||j.level>next)return say('Ô '+aid+' khác loại hoặc thiếu cấp trong hàng chờ. Kiểm tra lại trước khi thêm.');
   if(j.level===next)next++;
  }
  for(let l=next;l<target;l++)extra.push({popup:true,id:crypto.randomUUID(),v,screen,field,name,kind:'Mỏ',level:l,title:label+' Cấp '+l,chain:true});
 }
 if(!extra.length&&!s.q.some(j=>j.kind==='Mỏ'))return say('Cả 18 ô đã đạt cấp '+target+'.');
 extra.sort((a,b)=>a.level-b.level||Number(a.field.split(':')[1])-Number(b.field.split(':')[1]));
 const conflict=siteConflict();if(conflict)return say(conflict);
 try{
  // Recheck queued fields too, so an older batch can be repaired without duplicating it.
  snapshot();
  const input=[...s.q,...extra];
  const {result,missing}=planQueue(input);
  if(missing.length){
   if(!scanned&&!s.scanning&&village()&&missing.some(item=>[10,11].some(g=>item.startsWith(names[g]+' cấp ')))){
    s.scanning={v,stage:'town',at:Date.now(),bulkTarget:target,screen};save();
    location.assign(screen==='/dorf1.php'?'/dorf2.php':screen==='/village/resources'?'/village/center':'/village');return;
   }
   const hint=s.townAt?'Chọn ô và dùng + Xây mới cho công trình còn thiếu.':'Bấm Phân tích làng để đọc cấp kho.';
   const required=new Map();
   for(const item of missing){
    const [name,level]=item.split(' cấp ');
    required.set(name,Math.max(required.get(name)||0,Number(level)));
   }
   return say('Chưa đổi hàng chờ. Cần '+[...required].map(([name,n])=>name+' cấp '+n).join(', ')+'. '+hint+' Sau đó thử lại.');
  }
  const count=g=>result.filter(j=>gidOf(j)===g).length;
  const summary='Trong lịch: Nhà kho '+count(10)+' lượt · Kho lúa '+count(11)+' lượt';
  s.q=result;render();
  say('Thêm '+extra.length+' lượt mỏ đến cấp '+target+' · '+summary+'. Kiểm tra rồi bấm Chơi.'+(target>10?' Cấp trên 10 cần làng thủ đô.':''));
 }catch(e){say('Chưa lập được lịch: '+e.message)}
};

function updateCount(){

 for(const run of ui.querySelectorAll('button[data-run]')){
  run.disabled=wasLogin;run.style.opacity=run.disabled?'0.5':'1';
 }
}
function siteConflict(){
 for(const [i,a] of s.q.entries()){
  if(!a.field?.startsWith('aid:')||!a.name)continue;
  const k=s.q.findIndex(b=>sameSite(a,b)&&b.name&&a.name!==b.name&&!types.some(t=>t.rx.test(a.name)&&t.rx.test(b.name)));
  if(k>=0)return 'Ô '+a.field.split(':')[1]+' có hai tên khác nhau ở dòng '+(i+1)+' và '+(k+1)+'. Kiểm tra lại trước khi chạy.';
 }
}
function queueSite(j){
 if(!j?.v||!j.name||j.name==='open')return;
 const slot=j.popup?canonical(j.field):'aid:'+j.id;
 if(!/^aid:[1-9]\d*$/.test(slot))return;
 return JSON.stringify([j.v,slot,j.name]);
}
function pruneQueue(done,level){
 const site=queueSite(done),seen=new Set(),before=s.q.length;
 const remaining=s.q.filter(j=>{
  const k=queueSite(j);
  if(!k||!Number.isInteger(j.level))return true;
  const step=k+'@'+j.level;
  if((site&&k===site&&j.level<level)||seen.has(step)){slots.delete(j);return false}
  seen.add(step);return true;
 });
 if(before!==remaining.length){
  s.q=remaining;report('Đã bỏ '+(before-remaining.length)+' mục trùng hoặc đã đạt cấp.');render();
 }
}
function confirmedLevel(j,level){
 if(!s.run||s.q[0]!==j||!queueSite(j)||!Number.isInteger(level)||level<=j.level||level>100)return false;
 const tile=s.map?.[canonical(j.field)?.split(':')[1]];
 if(tile&&tile.gid===gidOf(j))tile.level=level;
 pruneQueue(j,level);
 if(s.q[0]===j)return false;
 delete s.resume;delete s.transfer;delete s.afterBuild;opening=false;save();
 if(!s.q.length){stop('Đã đạt các cấp trong hàng chờ.');return true}
 say('Đã đạt cấp '+level+'. Tiếp tục '+s.q[0].title);
 if(j.popup&&location.pathname==='/building'&&['/resources','/village','/dorf1.php','/dorf2.php','/village/center'].includes(j.screen)){
  location.assign(j.screen);return true;
 }
 if(j.popup&&current())s.afterBuild={name:j.name,screen:j.screen,at:Date.now()};
 save();later(j.popup?advance:tick,350);return true;
}
function skipOnMap(j){
 if(!j.popup||village()!==j.v||current())return false;
 const expected=gidOf({name:j.name});
 if(wallJob(j)){
  const g=expected;
  if(j.kind!=='Xây mới'||!j.field)j.field='aid:40:'+g;
  if(!j.screen||j.screen==='/building')j.screen='/village';
  const wall=wallSlot();
  if(!wall)return false;
  if(wall.conflict||wall.gid&&wall.gid!==g){stop('Ô 40 có loại tường khác. Kiểm tra lại hàng chờ.');return true}
  if(wall.level>j.level&&(wall.gid===g||!wall.gid&&({1:31,2:32,3:33})[s.tribe]===g))return confirmedLevel(j,wall.level);
  return false;
 }
 const aid=Number(canonical(j.field)?.split(':')[1]);
 if(!Number.isInteger(aid)||aid<1||aid>41||aid===40)return false;
 const g=expected>0?expected:gidOf(j);
 if(!(g>0)||!canonical(j.field).startsWith('aid:'))return false;
 const levels=new Set();
 for(const e of document.querySelectorAll('[data-aid="'+aid+'"][data-gid="'+g+'"]')){
  if(!e.getClientRects().length||e.closest('.underConstruction,.under-construction,.buildingList,.buildingQueue,.dialog,form')||
   !e.matches('.buildingSlot,a.level,a[href],.resourceField,[data-level]'))continue;
  const n=readSlotLevel(e,aid<=18);
  if(n!==null&&n<=20)levels.add(n);
 }
 return levels.size===1&&confirmedLevel(j,[...levels][0]);
}
// Re-read the town after the current build. Never credit a pending level as completed.
function checkPrereqs(){
 if(!s.run||!s.checkPrereqs||s.explore)return;
 if(!valid()||s.checkPrereqs.v!==liveVillage()||!s.q.length)return stop('Kiểm tra lại làng và hàng chờ.');
 if(waitForConstruction(s.q[0])){
  if(s.checkPrereqs.refresh){delete s.checkPrereqs.refresh;save()}
  return;
 }
 if(!s.checkPrereqs.refresh){
  s.checkPrereqs.refresh=true;save();
  say('Đang cập nhật cấp công trình trong làng…');
  location.assign('/village');return;
 }
 delete s.checkPrereqs;s.run=false;save();
 startQueue(s.fast,true);
}
function startQueue(fast,checked=false){
 if(s.explore){s.startAfterTrip=fast?'fast':'normal';save();return say('Sẽ bắt đầu xây ngay sau khi kiểm tra thám hiểm.')}
 if(!s.run){
  snapshot();
  if(s.q.some(j=>j.v!==liveVillage()))return say('Kiểm tra đúng làng trước khi chạy.');
  try{
   if(siteConflict())return say(siteConflict());
   const plan=planQueue(s.q);
   if(plan.missing.length&&!checked&&s.q.length&&(buildSeconds()!==null||['/resources','/dorf1.php','/village/resources'].includes(location.pathname))){
    cancelStep();delete s.reason;delete s.arm;delete s.resume;delete s.afterBuild;
    s.run=true;s.fast=fast;s.checkPrereqs={v:liveVillage()};save();
    return checkPrereqs();
   }
   if(plan.missing.length)return say('Cần bổ sung · '+plan.missing.join(', ')+'. Chọn ô rồi bấm + Xây mới.');
   s.q=plan.result;render();
   if(!s.q.length){finishVillage();return say('Các mục đã đạt cấp.')}
  }catch(e){return say(e.message)}
 }
 const conflict=siteConflict();if(conflict)return say(conflict);

 if(badRow()>=0)return say('Dòng '+(badRow()+1)+' không hợp lệ. Xóa dòng đó rồi thêm lại đúng nhà.');
 pruneQueue();
 if(!s.q.length)return;
 if(find(document.body,/^chuyen muc da chon$/))return say('Đóng hộp chuyển tài nguyên trước khi chạy.');
 if(s.run&&!s.explore){
  const skip=fast&&!s.fast&&s.q[0].openAt>Date.now()&&!opening;
  s.fast=fast;save();
  if(!skip)return;
  cancelStep();
 }else{
  delete s.reason;delete s.arm;s.fast=fast;s.explore=false;opening=false;cancelStep();s.run=true;save();
 }
 report((fast?'Chơi ngay':'Bắt đầu')+' · '+s.q.length+' mục');
 const first=s.q[0];
 if(first?.popup){
  const dest=first.screen|| (first.kind==='Mỏ'?'/resources':'/village');
  if(['/resources','/village','/dorf1.php','/dorf2.php','/village/center'].includes(dest)&&(location.pathname!==dest||newSite()||current())){
   delete s.resume;delete s.afterBuild;delete first.switching;save();location.assign(dest);return;
  }
  return advance();
 }
 return tick();
}
for(const [label,fast] of [['Chơi',false],['Chơi ngay',true]]){
 button(label,()=>{
  if(!valid())return say('Kiểm tra làng và hủy lệnh đang chờ trước khi chơi.');
  if(!s.tripAuto){
   s.tripAuto=true;save();armTrip();
  }
  sessionStorage.setItem(tourKey,JSON.stringify({fast,wait:{}}));
  if(!s.q.length&&nextVillage())return;
  if(!s.q.length)return say('Đã bật tự thám hiểm. Hàng chờ xây đang trống.');
  return startQueue(fast);
 });
 el('section').lastElementChild.dataset.run='1';
}
let cancelRaid=()=>{},raidActive=()=>false;
button('Dừng',()=>{endTour();cancelRaid();stopRewards();delete s.startAfterTrip;stop('Đã dừng. Lệnh đã gửi vẫn có hiệu lực.')});

function cancelStep(){
 clearTimeout(timer);pendingStep=null;
}
function later(fn,ms){
 cancelStep();
 const job={fn,trip:!!s.explore,due:Date.now()+ms};
 pendingStep=job;
 timer=setTimeout(()=>runStep(job),ms);
}
async function runStep(job){
 if(!job||job!==pendingStep)return;
 cancelStep();
 const {fn,trip}=job;
 if(trip!==!!s.explore||(!trip&&!s.run))return;
 try{
  if(loginPage()){loginGuard();return}
  if(!valid()||navigator.onLine===false){
   recheck();
   if(!rechecking){
    say('Chờ kết nối và xác nhận lại tài khoản, làng…');
    later(fn,10000);
   }
   return;
  }
  if(loginGuard())return;
  if(Date.now()-job.due>15000)report('Tab chạy trễ '+Math.round((Date.now()-job.due)/1000)+' giây. Đang tiếp tục.');
  await fn();
 }catch(err){if(trip)return finishTrip('Lỗi thám hiểm');stop('Lỗi khi chạy · '+String(err).slice(0,120))}
}
function recoverStep(){
 const job=pendingStep;
 if(job&&Date.now()>=job.due)runStep(job);
}
for(const event of ['visibilitychange','resume'])document.addEventListener(event,recoverStep);
for(const event of ['focus','online','pageshow'])window.addEventListener(event,recoverStep);
// Only compare timestamps while waiting. Never scan the game before the deadline.
setInterval(recoverStep,15000);
function wait(msg){if(s.explore)return finishTrip(msg);if(s.q[0]?.popup){say(msg+" Giữ cửa sổ mở.");later(tick,10000);return}say(msg+'\nKiểm tra lại sau 60 giây.');later(()=>location.reload(),60000)}
function costLine(root){
 const numbers=[];
 for(const x of root.querySelectorAll('*')){
  if(!(x instanceof HTMLElement)||!x.getClientRects().length||x.closest('button.gold,.premium'))continue;
  const v=clean(x.innerText||'').replace(/[\u200b-\u200f\ufeff]/g,'');
  if(!/^(?:\d+|\d{1,3}(?:[., ]\d{3})+)$/.test(v))continue;
  const r=x.getBoundingClientRect();
  if(!r.width||!r.height)continue;
  if([...x.children].some(y=>y.getClientRects().length&&clean(y.innerText||'')===v))continue;
  let hit=null;
  for(let p=x;p&&p!==root;p=p.parentElement){
   const t=clean(p.innerText||'');
   if(t.replace(/\D/g,'')!==v.replace(/\D/g,''))break;
   const red=['','::before','::after'].some(ps=>{
    const style=getComputedStyle(p,ps||null);
    if(ps&&['none','normal'].includes(style.content))return false;
    const [a,b,c,o=1]=(style.backgroundColor.match(/[\d.]+/g)||[]).map(Number);
    return o>0&&a>b+18&&a>c+18;
   });
   if((red||/notEnough|insufficient|missingResource|shortage|lacking/i.test(p.className))&&active(p))hit=p;
  }
  numbers.push({x:r.left,y:r.top+r.height/2,n:Number(v.replace(/\D/g,'')),hit});
 }
 for(const item of numbers.filter(x=>x.hit)){
  const line=numbers.filter(z=>Math.abs(z.y-item.y)<8).sort((a,b)=>a.x-b.x);
  const index=line.indexOf(item);
  if(index>=4||line.length<4||line.length>5)continue;
  const cell=item.hit;
  if(cell.closest('a[href]:not([href="#"]),[disabled],[aria-disabled=true],.disabled')||!active(cell))continue;
  return {cell,cost:line.slice(0,4).map(z=>z.n),index};
 }
}
function redCost(root){
 const amount=x=>{
  const t=(x.innerText||'').trim();
  return /^(?:\d+|\d{1,3}(?:[., ]\d{3})+)$/.test(t)?Number(t.replace(/\D/g,'')):NaN;
 };
 for(const cell of root.querySelectorAll('div,span,td,li,button,a')){
  if(!cell.getClientRects().length||!Number.isFinite(amount(cell))||!active(cell))continue;
  const [r,g,b,a=1]=(getComputedStyle(cell).backgroundColor.match(/[\d.]+/g)||[]).map(Number);
  if(!(a>0&&r>g+18&&r>b+18))continue;
  for(let row=cell.parentElement;row&&row!==root;row=row.parentElement){
   const items=[...row.children].filter(x=>x.getClientRects().length&&Number.isFinite(amount(x)));
   const i=items.findIndex(x=>x.contains(cell));
   if(i>=0&&i<4&&items.length>=4&&items.length<=5)
    return {cell,cost:items.slice(0,4).map(amount),index:i};
  }
 }
}
function transferPreview(ok,red){
 let box=ok.parentElement;
 while(box&&box!==document.body){
  const text=clean(box.innerText);
  const fields=[...box.querySelectorAll('input')].filter(x=>['text','number','tel'].includes(x.type)&&x.getClientRects().length);
  if(fields.length===4&&/chuyen tai nguyen.*go.*dat set.*sat.*lua/.test(text)){
   const pairs=[...text.matchAll(/([\d.,]+)\s*→\s*([\d.,]+)/g)];
   const amounts=fields.map(x=>/^\d+$/.test(x.value.trim())?Number(x.value):NaN);
   if(!amounts.some(Boolean)||!amounts.every((n,i)=>{
    const before=pairs.length===4?Number(pairs[i][1].replace(/[.,]/g,'')):num(one('#l'+(i+1)));
    const after=pairs.length===4?Number(pairs[i][2].replace(/[.,]/g,'')):before+n;
    return Number.isSafeInteger(n)&&after===before+n&&n<=Math.max(0,red.cost[i]-before);
   }))return null;
   return amounts.join(' / ');
  }
  box=box.parentElement;
 }
}
function retryResourceSite(j){
 if(!s.run||s.explore||!valid()||s.q[0]!==j||j.sent)return;
 if(j.popup&&/^aid:\d+:/.test(j.field)&&['/resources','/village','/dorf1.php','/dorf2.php','/village/center','/village/resources'].includes(j.screen)){
  delete s.resume;delete s.transfer;delete j.switching;
  j.openAt=Date.now();j.resourceWait=true;save();
  location.replace(j.screen);
 }else if(!j.popup)location.reload();
 else stop('Chưa xác minh được ô cần mở lại. Giữ mục trong hàng chờ.');
}
const heroGoods=['Gỗ','Đất sét','Sắt','Lúa'];
function neededGood(j,root){
 const stock=[1,2,3,4].map(i=>num(one('#l'+i)));
 if(!stock.every(Number.isSafeInteger))return;
 const raw=root&&deficit(root);
 const costs=rules[gidOf(j)]?.cost[j.level];
 const shortages=raw?.every(Number.isFinite)?raw:costs?.slice(0,4).map((n,i)=>Math.max(0,n-stock[i]));
 if(!shortages?.some(n=>n>0))return;
 return shortages.indexOf(Math.max(...shortages))+1;
}
function heroPage(u){
 return u.origin===location.origin&&(!u.search&&/^\/hero(?:\/(?:attributes|overview|settings))?\/?$/.test(u.pathname)||
  u.pathname==='/hero.php'&&['','?t=1'].includes(u.search));
}
function requestProduction(j){
 if(s.autoProduction===false||!s.run||s.explore||s.transfer||!valid()||s.q[0]!==j||!j.popup||j.sent||!['/resources','/village'].includes(j.screen))return false;
 const good=neededGood(j,popupRoot);
 if(!good)return false;
 const last=s.lastProduction;
 if(last&&Date.now()-last.at<(last.good===good?600000:120000))return false;
 const links=[...document.links].filter(a=>a instanceof HTMLAnchorElement&&heroPage(a)&&!paidAction(a));
 const link=links.find(a=>a.pathname==='/hero/attributes')||links[0];
 if(!link){
  productionNote.textContent='Thiếu '+heroGoods[good-1]+'. Chưa thấy liên kết Tướng. Chờ sản xuất.';
  return false;
 }
 s.productionTask={id:j.id,good,at:Date.now(),v:j.v};
 s.lastProduction={good,at:Date.now(),msg:'Đang kiểm tra sản xuất '+heroGoods[good-1]};
 delete s.resume;save();location.assign(link.href);return true;
}
function productionControl(good){
 const selectors='[name="resource"],[name="resourceType"],[name="resourceProduction"],[name="production"],[name="heroResource"],[name="hero[resource]"]';
 const candidates=[];
 for(const el of document.querySelectorAll(selectors)){
  if(!el.matches('input[type=radio],select:not([multiple])')||el.matches(':disabled')||!el.form)continue;
  const form=el.form;
  if(!active(form)||!heroPage(new URL(form.action||location.href,location.href))||paidAction(form)||form.querySelector('.price,.coin,[data-cost],.resetAttributes'))continue;
  if(!/san xuat|production|tai nguyen|resources/.test(clean(form.innerText))&&!/hero|resource/i.test(form.id))continue;
  const options=el.options?[...el.options]:[...form.elements].filter(o=>o.type==='radio'&&o.name===el.name);
  if(![1,2,3,4].every(n=>options.filter(o=>o.value===String(n)).length===1))continue;
  const option=options.find(o=>o.value===String(good));
  if(option.disabled||!el.options&&option!==el)continue;
  const label=clean([option.textContent,option.title,option.getAttribute('aria-label'),...[...(option.labels||[])].map(l=>l.textContent)].join(' '));
  const labels=[/\b(go|wood|lumber)\b/,/\b(dat set|clay)\b/,/\b(sat|iron)\b/,/\b(lua|crop|wheat|grain)\b/];
  if(labels.some((rx,i)=>i!==good-1&&rx.test(label)))continue;
  if(!labels[good-1].test(label)&&!option.closest('label,td,li')?.querySelector('.r'+good))continue;
  if([...form.elements].some(o=>o.name!==el.name&&o.matches('input[type=number],input[type=text],input[type=range]')&&o.value!==o.defaultValue))continue;
  const selected=()=>el.options?option.selected:option.checked;
  const saveButton=()=>find(form,/^(luu|luu thay doi|save|save changes|apply|ap dung)$/);
  if(!selected()&&!saveButton()&&!form.querySelector('button:disabled,input[type=submit]:disabled'))continue;
  candidates.push({selected,saveButton,choose(){
   if(el.options){el.value=option.value;el.dispatchEvent(new Event('change',{bubbles:true}))}
   else el.click();
  }});
 }
 return candidates.length===1?candidates[0]:null;
}
function continueProduction(){
 const task=s.productionTask,j=s.q[0];
 if(!task||!s.run||!valid())return;
 if(!j||task.v!==village()||task.id!==j.id){delete s.productionTask;return stop('Hàng chờ đã đổi khi kiểm tra Tướng.')}
 const finish=msg=>{
  s.lastProduction.msg=msg;productionNote.textContent=msg;
  delete s.productionTask;save();retryResourceSite(j);
 };
 const name=heroGoods[task.good-1];
 if(!heroPage(location)||s.autoProduction===false||Date.now()-task.at>20000)return finish('Chưa xác minh sản xuất '+name+'. Tiếp tục chờ.');
 if(!task.picked&&[1,2,3,4].every(i=>Number.isFinite(num(one('#l'+i))))&&neededGood(j,null)!==task.good)return finish('Nhu cầu đã đổi. Kiểm tra lại chi phí xây.');
 const control=productionControl(task.good);
 if(!control){
  if(Date.now()-task.at<5000)return later(continueProduction,500);
  return finish('Không thấy lựa chọn miễn phí cho '+name+'. Chờ tài nguyên.');
 }
 if(control.selected()&&!task.picked)return finish('Tướng đang sản xuất '+name+'.');
 if(task.saved)return finish('Đã yêu cầu sản xuất '+name+'. Kiểm tra trên trang Tướng.');
 if(!task.picked){
  task.picked=true;save();control.choose();return later(continueProduction,450);
 }
 const button=control.saveButton();
 if(!control.selected()||!button||paidAction(button)||button.formAction&&button.hasAttribute('formaction')&&!heroPage(new URL(button.formAction)))return finish('Chưa xác minh nút lưu miễn phí cho '+name+'.');
 task.saved=true;save();button.click();later(continueProduction,1500);
}
function waitResources(j,msg){
 j.resourceWait=true;save();
 if(requestProduction(j))return;
 if(nextVillage(Date.now()+120000))return;
 say(msg+' Tự xây khi nút miễn phí sẵn sàng.');
 const until=Date.now()+120000;
 function inspect(){
  if(s.q[0]!==j||j.sent||s.explore||!s.run)return;
  const c=current();
  if(c&&c.v===j.v&&c.name===j.name&&c.level===j.level){
   const r=j.popup?popupRoot:one('.upgradeBuilding,#build,#contract');
   if(r&&find(r,j.kind==='Xây mới'?buildFree:normal)){
    if(c.id!==j.id)return retryResourceSite(j);
    return tick();
   }
  }
  if(Date.now()>=until)return retryResourceSite(j);
  later(inspect,5000);
 }
 later(inspect,3000);
}
function bagUnavailable(j){
 if(!s.run||s.q[0]!==j||!valid())return;
 j.resourceWait=true;delete s.transfer;save();
 say('Túi tướng chưa bù được. Sẽ mở lại ô và chờ đủ tài nguyên.');
 later(()=>retryResourceSite(j),1500);
}
function openRed(j,red){
 if(paidAction(red.cell))return waitResources(j,"Chờ tài nguyên miễn phí.");
 const confirm=()=>find(document.body,/^chuyen muc da chon$/);
 if(confirm())return stop('Đóng cửa sổ chuyển cũ trước khi chạy.');
 say('Đang mở túi từ ô '+['gỗ','đất sét','sắt','lúa'][red.index]+' màu đỏ.');
 report('Ô đỏ '+(red.index+1)+' · Chi phí '+red.cost.join('/'));
 const inner=red.cell.querySelector('.value,.amount,span');
 if(inner&&active(inner)&&!inner.closest('button,a[href]'))inner.click();
 else red.cell.click();
 let tries=0;
 function check(){
  const ok=confirm();
  const preview=ok&&transferPreview(ok,red);
  if(!preview&&++tries<12)return later(check,400);
  if(!preview)return bagUnavailable(j);
  send(j,'used',ok,()=>confirm()===ok&&transferPreview(ok,red)===preview);
 }
 later(check,500);
}
function deficit(root){
 return [1,2,3,4].map(i=>{
 const icon=root.querySelector('.resource.r'+i+', i.r'+i);
 const cost=num(icon?.parentElement.querySelector('.value,span'));
 return Math.max(0,cost-num(one('#l'+i)));
 });
}
const buildFree=/^(xay|xay kien truc|xay dung|xay dung cap 1|build|construct)$/;
function continueTransfer(){
 const j=s.q[0],p=s.transfer;
 if(!s.run||s.explore||!j||!p)return;
 if(!j.used||j.id!==p.id||j.field!==p.field||j.v!==p.v||j.level!==p.level||j.name!==p.name)
  return stop('Mục đã thay đổi sau khi chuyển tài nguyên.');
 const age=Date.now()-p.at;
 const c=current();
 if(!c||find(document.body,/^chuyen muc da chon$/)){
  if(age<12000)return later(continueTransfer,350);
  if(!c&&location.pathname===j.screen&&!/chuyen muc da chon/.test(clean(document.body.innerText))){
   delete s.transfer;save();return advance();
  }
  return bagUnavailable(j);
 }
 const aid=new URLSearchParams(location.search).get('aid');
 if(c.name!==j.name||c.level!==j.level||c.v!==j.v||
  (aid&&j.field?.startsWith('aid:')&&aid!==j.field.split(':')[1])||
  (p.page!==location.pathname+location.search&&c.id!==j.id))
  return stop('Ô hoặc cấp đã thay đổi sau khi chuyển. Chưa bấm nâng.');
 const root=j.popup?popupRoot:one('.upgradeBuilding,#build,#contract');
 if(age<12000&&(!root||!find(root,j.kind==='Xây mới'?buildFree:normal)))return later(continueTransfer,350);
 j.id=c.id;delete s.transfer;delete s.resume;save();
 report('Đã kiểm tra lại '+j.title+' sau khi bù.');
 return tick();
}
function tick(){
 if(loginGuard()||!valid())return;
 const j=s.q[0];
 if(!j)return stop('Hết danh sách.');
 if(s.checkPrereqs)return checkPrereqs();
 if(waitForConstruction(j)||skipOnMap(j))return;
 if(!j.popup&&village()!==j.v)return stop('Không xác minh được làng đã chọn.');
 if(!navigator.locks)return stop('Trình duyệt thiếu Web Locks.');
 const c=current();
 if(j.popup){
  if(!c)return reopen(j);
  if(c.id!==j.id||c.v!==j.v)return stop('Đóng cửa sổ hiện tại rồi bấm Chơi, hoặc Gắn đúng ô đầu.');
 }else if(location.pathname!='/build.php'||new URLSearchParams(location.search).get('id')!==j.id){
  if(waitingToOpen(j))return;
  location.assign('/build.php?id='+j.id);return;
 }
 if(!c||c.name!==j.name)return stop('Không xác minh được tên hoặc cấp.');
 if(c.level>j.level&&c.v===j.v&&confirmedLevel(j,c.level))return;
 if(c.level!==j.level)return stop('Cấp đã thay đổi.');
 const root=j.popup?popupRoot:one('.upgradeBuilding')||one('#build')||one('#contract');
 if(!root)return stop('Không tìm thấy khu vực nâng cấp.');
 if(isNewBuilding(j)&&j.popup&&j.field?.startsWith('aid:')&&!j.sent&&siteCard(j.name)===root){
  const requirements=requirementRows(root);
  if(requirements.length){
   j.requires=requirements;
   try{
    const plan=planQueue(s.q);
    if(plan.missing.length)return stop('Chọn ô bằng + Xây mới cho '+plan.missing.join(', '));
    if(plan.result[0]&&plan.result[0].id!==j.id){
     s.q=plan.result;delete s.resume;render();
     location.assign(s.q[0].screen==='/resources'?'/resources':'/village');return;
    }
   }catch(e){return stop(e.message)}
  }
 }
 if(j.sent)return wait('Đã gửi nâng cấp. Đang chờ cấp mới.');
 if(needsCrop(root)){
  j.cropBlocked=true;
  if(prioritizeCrop()){
   render();
   if(location.pathname==='/building'&&j.popup&&s.q[0]!==j&&['/resources','/dorf1.php'].includes(s.q[0].screen)){
    say('Thiếu lúa dư. Đang mở bản đồ để nâng Ruộng Lúa trước.');
    location.assign(s.q[0].screen);return;
   }
   return stop('Đã ưu tiên Ruộng Lúa. Đóng chi tiết rồi bấm Chơi.');
  }
  return stop('Thiếu lúa dư. Giữ lại '+j.title+'. Thêm một Ruộng Lúa rồi chạy lại.');
 }
 delete j.cropBlocked;
 if(j.kind==='Xây mới'){
  if(!newSite()||!buildTypes.has(j.name)||j.level!==0||siteCard(j.name)!==root)return stop('Không xác nhận được '+j.title+'.');
  const free=()=>find(root,buildFree);
  const b=free();
  if(!b&&!j.used&&!j.resourceWait){
   const red=costLine(root)||redCost(root);
   if(red&&root.contains(red.cell)&&siteCard(j.name)===root){
    report('Bù cho '+j.title+' · '+j.field);
    return openRed(j,red);
   }
  }
  if(!b&&(j.used||j.resourceWait||/du tai nguyen luc|trao doi tai nguyen|thieu tai nguyen/.test(clean(root.innerText))))return waitResources(j,'Chờ tài nguyên xây '+j.title+'.');
  if(!b||b.querySelector('[class*=video i],[class*=coin i]')||b.closest('.video,.premium,.gold'))return stop('Chưa có nút xây '+buildTypes.get(j.name)[0]+' miễn phí. Giữ mục trong lịch.');
  return send(j,'sent',b,()=>siteCard(j.name)===root&&free()===b);
 }
 const upgrade=find(root,normal);
 if(upgrade&&Number(clean(upgrade.innerText||upgrade.value).match(/\d+$/)[0])===c.level+1){
  return send(j,'sent',upgrade);
 }
 if(j.used||j.resourceWait)return waitResources(j,'Chờ tài nguyên nâng '+j.title+'.');
 if(!j.used){
  const red=costLine(root)||redCost(root);
  if(red)return openRed(j,red);
 }
 const d=deficit(root);
 if(j.popup&&!d.every(Number.isFinite)){
  if(!j.used&&/du tai nguyen luc|trao doi tai nguyen/.test(clean(root.innerText)))return waitResources(j,'Chờ đủ tài nguyên. Không dùng NPC.');
  return waitResources(j,j.used?'Đã bù một phần, chờ đủ tài nguyên.':'Chờ nút nâng cấp hoặc tài nguyên.');
 }
 if(!d.every(Number.isFinite))return waitResources(j,'Đang kiểm tra tài nguyên.');
 if(!d.some(Boolean))return waitResources(j,'Chưa có nút nâng cấp khả dụng.');
 const msg='Thiếu gỗ, đất, sắt, lúa lần lượt '+d.join(' / ');
 if(j.used)return waitResources(j,msg);
 const fill=find(root,/^(use resources from (the )?hero[’']?s? inventory|lay tai nguyen tu tui tuong|su dung tai nguyen tu tui tuong|chuyen tai nguyen)$/);
 if(!fill)return waitResources(j,msg+'\nKhông thấy nút bù từ tướng.');
 const dialog=[...document.querySelectorAll('[role=dialog],.dialog')].find(x=>!x.contains(fill)&&x.getClientRects().length);
 if(dialog?.getClientRects().length)return stop('Đóng hộp thoại trước khi chạy.');
 fill.click();
 later(()=>{
  const box=[...document.querySelectorAll('[role=dialog],.dialog')].filter(x=>x.getClientRects().length&&/hero|tuong|chuyen tai nguyen/.test(clean(x.innerText)));
  const b=box[0];
  const ok=box.length===1&&find(b,/^(confirm|use resources|xac nhan|su dung tai nguyen|chuyen muc da chon)$/);
  const need=deficit(root);
  const fields=b?[...b.querySelectorAll('input:not([type=range])')].filter(x=>x.getClientRects().length):[];
  const ordered=fields.length===4&&/go.*dat set.*sat.*lua/.test(clean(b.innerText));
  if(!ok||!need.some(Boolean)||!need.every((n,i)=>{
   const input=b.querySelector('input[name="r'+(i+1)+'"]')||(ordered&&fields[i]);
   return input&&/^\d+$/.test(input.value)&&Number(input.value)===n;
  }))return bagUnavailable(j);
  send(j,'used',ok);
 },1200);
}
async function send(j,flag,b,verify=()=>true){
 const locked=await navigator.locks.request(key+j.v,{ifAvailable:true},lock=>{
  if(!valid()||!lock||current()?.name!==j.name||!verify()||!s.run||s.q[0]!==j||!b.isConnected||!active(b)||paidAction(b)||current()?.id!==j.id||current()?.v!==j.v||current()?.level!==j.level)return false;
  const k=key+JSON.stringify([j.v,j.id,j.name,j.level,flag]);
  if(Date.now()-Number(localStorage.getItem(k))<120000)return false;
  localStorage.setItem(k,String(Date.now()));
  if(flag==='sent'){
   s.lastUpgrade=Date.now();
   if(j.popup&&j.field?.startsWith('aid:')){
    const {v,name,title,field,level,screen,kind,popup}=j;
    s.lastBuild={v,name,title,field,level,screen,kind,popup,at:s.lastUpgrade};
   }
   delete s.nextAt;
   delete s.delay;
  }
  if(flag==='used'){
   s.transfer={id:j.id,field:j.field,name:j.name,v:j.v,level:j.level,at:Date.now(),page:location.pathname+location.search};
   delete s.afterBuild;delete s.resume;
  }
  j[flag]=true;if(j.popup&&flag==="sent"){s.etaFinish=Date.now()+secondsFor(j,mainLevel())*1000;s.etaMain=gidOf(j)===15?j.level+1:0;slots.delete(j);s.q.shift();
   if(!s.q.length||(j.rush&&!s.q[0]?.rush)){s.run=false;s.reason='Đã bấm mục cuối. Kiểm tra hàng xây.'}
   else s.afterBuild={name:j.name,screen:j.screen,at:Date.now()};
   render()}save();b.click();return true;
 });
 if(!locked){
  if(!s.run||s.q[0]!==j)return;
  if(flag==='used')return bagUnavailable(j);
  if(flag==='sent'){
   const c=current();
   if(c&&c.id===j.id&&c.name===j.name&&c.v===j.v&&confirmedLevel(j,c.level))return;
   if(skipOnMap(j)||waitForConstruction(j))return;
   const last=Number(localStorage.getItem(key+JSON.stringify([j.v,j.id,j.name,j.level,flag])));
   const left=last+120000-Date.now();
   if(left>0&&left<=120000){
    say('Lệnh vừa gửi. Chờ xác nhận cấp trước khi tiếp tục.');
    return later(()=>location.reload(),left+500);
   }
   if(!c&&j.popup&&!j.checkedAgain){
    j.checkedAgain=true;save();return later(advance,1500);
   }
  }
  return stop('Chưa xác nhận được lệnh trên trang hiện tại. Đã giữ mục trong lịch.');
 }
 if(j.popup&&flag==='sent'){
  if(!s.q.length){finishVillage();return}
  if(j.rush&&!s.q[0]?.rush)return stop('Đã gửi bước cuối của chiến thuật. Kiểm tra lại khi xây xong. Các mục khác vẫn được giữ.');
  say('Đã bấm nâng cấp. Đang kiểm tra hàng xây.');return later(advance,2500)}
 if(flag==='used'){
  say('Đã bấm chuyển. Đang kiểm tra nút nâng cấp…');
  return later(continueTransfer,350);
 }
 wait('Đã bấm nâng cấp.');
}
render();
// Chế độ riêng cho tab danh sách thám hiểm.
function tripRoute(u){
 return u.origin===location.origin&&(
  (/^\/(?:hero\/)?adventures?\/?$/i.test(u.pathname)&&!u.search&&!u.hash)||
  (u.pathname==='/hero.php'&&u.search==='?t=3'&&!u.hash));
}
function list(){
 return [...document.querySelectorAll('#adventureList,#adventures,.adventureList,.adventuresList,[data-testid="adventure-list"]')]
  .find(x=>x.getClientRects().length&&!x.matches('a,button,[role=button]')&&x.querySelector('tr,.adventureRow,[data-adventure-id],.adventure'))||
  (tripRoute(location)?one('#content,main'):null);
}
function tripLink(){
 let icon;
 for(const x of document.querySelectorAll('a,button,[role=button],.adventure,.adventures,.heroAdventure,.adventureButton,#heroAdventure,#adventure,#adventures')){
  if(!active(x)||!x.checkVisibility({visibilityProperty:true})||getComputedStyle(x).pointerEvents==='none'||
    x.closest('form,table,.task,.adventureRow,[data-adventure-id],.troopMovements,#movements,[inert]')||
    x.querySelector('table,button,a')||x.target&&x.target!=='_self')continue;
  const a=x.closest('a[href]');
  if(a&&a.getAttribute('href')&&!['#','javascript:void(0);','javascript:void(0)'].includes(a.getAttribute('href'))){
   if(tripRoute(new URL(a.href,location.href)))return a;
   continue;
  }
  const label=clean(x.innerText||'');
  if(label&&!/^(?:\d+|(?:cuoc )?tham hiem|adventures?)$/.test(label))continue;
  if([x,...x.querySelectorAll('img,i,span,div')].some(y=>
    /^(?:hero)?adventures?(?:button|icon|link)?$/i.test(y.id)||
    [...y.classList].some(c=>/^(?:hero)?adventures?(?:button|icon|link)?$/i.test(c))||
    [y.title,y.alt,y.getAttribute('aria-label'),y.dataset.tooltip,y.innerText].some(v=>v&&/^(?:cuoc tham hiem|tham hiem|adventures?)$/.test(clean(v)))
  ))icon??=x;
 }
 return icon;
}
let tripSearch=0;
function openTrips(){
 const now=Date.now();
 tripSearch ||= now;
 if(!s.tripOpening&&!tripRoute(location)&&!one('dialog[open],[role=dialog]:not([hidden])')){
  const link=tripLink();
  if(link){
   s.tripOpening=now;save();report('Mở thám hiểm từ '+location.pathname);
   say('Đang mở danh sách thám hiểm…');link.click();
  }
 }
 if(now-(s.tripOpening||tripSearch)<15000)return later(explore,750);
 const msg=s.tripOpening||tripRoute(location)?'Chưa nhận diện được danh sách thám hiểm.':'Chưa thấy nút thám hiểm trên '+location.pathname+'.';
 report(msg);finishTrip(msg);
}
function ready(){
 const hero=one('#heroInformation, #hero, .heroStatus, [data-hero-status]');
 const state=clean([hero?.dataset.heroStatus,hero?.innerText,...[...(hero?.querySelectorAll('[title],[aria-label]')||[])].map(x=>x.title||x.getAttribute('aria-label'))].join(' '));
 const moves=clean(one('#movements, .troopMovements')?.innerText||'');
 return !/tham hiem|adventure/.test(moves)&&
 !/dang di|tren duong|tro ve|chet|returning|on the way|dead|travelling/.test(state)&&
 /\b(home|at home|o nha|tai nha|trong lang|tai lang)\b/.test(state);
}
function tripButtons(root){
 const controls='button,a,[role=button],.button,input[type=button],input[type=submit],.textButtonV2,[data-action="explore"]';
 return [...root.querySelectorAll(controls)].filter(b=>b.getClientRects().length&&
  [b.innerText,b.value,b.title,b.getAttribute('aria-label'),b.dataset.textCollected].some(t=>t&&/^kham pha$/.test(clean(t.replace(/[\u200B-\u200D]/g,''))))&&
  !b.parentElement.closest('button,a,[role=button]'));
}
let tripReason='';
function tripWindow(){
 for(const b of tripButtons(document)){
  for(let x=b.parentElement;x&&x!==document.body;x=x.parentElement){
   if(x.matches('#adventureList,.adventureList,.adventuresList,[data-testid="adventure-list"]')||
      /cuoc tham hiem|khoang cach.*nguy hiem/.test(clean(x.innerText)))return x;
  }
  if(tripRoute(location))return one('main,#content')||document.body;
 }
 const title=[...document.querySelectorAll('h1,h2,h3,.title,[role=heading],div,span')].find(x=>
  x.childElementCount<3&&x.textContent.length<60&&clean(x.textContent)==='cuoc tham hiem'&&x.getClientRects().length);
 for(let x=title;x&&x!==document.body;x=x.parentElement){
  if(/khoang cach.*thoi gian.*nguy hiem/.test(clean(x.innerText)))return x;
 }
 return null;
}
function choice(box){
 tripReason='Tướng đang di chuyển.';
 if(/tuong cua ban dang (tren duong|tro ve|di tham hiem)/.test(clean((box.closest('[role=dialog],.contentPage,.dialog')||box).innerText)))return;
 const options=[],buttons=tripButtons(box);
 tripReason=buttons.length?'Nút Khám phá đang khóa hoặc bị ẩn.':'Chưa thấy nút Khám phá.';
 for(const b of buttons){
  if(!active(b)||b.closest('[disabled],[aria-disabled=true],[inert],.inactive,.isDisabled,.is-disabled')||
    !b.checkVisibility({opacityProperty:true,visibilityProperty:true})||getComputedStyle(b).pointerEvents==='none')continue;
  let cells;
  const evidence=/\d+\s*:\s*\d\d|\d\s*(?:mo|o|fields?)\b/;
  for(let row=b.parentElement;row&&box.contains(row);row=row.parentElement){
   const count=buttons.filter(x=>row.contains(x)).length;
   const structured=row.matches('tr,[role=row],.adventureRow,[data-adventure-id],li,.row');
   if(count===1&&row!==box&&(structured||evidence.test(clean(row.innerText)))){
    cells=[row];break;
   }
   if(count>1||row===box){
    // A CSS grid can put the cells directly under the list.
    const rect=b.getBoundingClientRect(),y=rect.top+rect.height/2;
    cells=[...row.children].filter(x=>{
     const r=x.getBoundingClientRect();
     return x.contains(b)||(r.height>0&&Math.abs(r.top+r.height/2-y)<=Math.max(12,rect.height/2));
    });
    if(buttons.filter(x=>cells.some(c=>c.contains(x))).length!==1)cells=null;
    if(count===1&&(!cells||!cells.some(x=>evidence.test(clean(x.innerText||''))))){
     cells=[row];
    }
    break;
   }
  }
  if(!cells?.length){tripReason='Không phân biệt được '+buttons.length+' nút Khám phá.';continue}
  const text=clean(cells.map(x=>x.innerText||'').join(' '));
  const info=clean([text,...cells.flatMap(c=>[c,...c.querySelectorAll('*')]).map(x=>[x.title,x.alt,x.getAttribute('aria-label'),x.getAttribute('class'),x.dataset.difficulty].join(' '))].join(' '));
  if(/hard|difficult\b|\bkho\b|gold|\bvang\b|video/.test(info)){tripReason='Bỏ qua chuyến khó, video hoặc có phí.';continue}
  const distance=text.match(/(\d+(?:[.,]\d+)?)\s*(?:mo|o|fields?)\b/);
  options.push({b,d:distance?Number(distance[1].replace(',','.')):Infinity});
 }
 return options.sort((a,b)=>a.d-b.d)[0]?.b;
}
function scheduleTrip(msg){
 s.tripAt=Date.now()+1800000+Math.floor(Math.random()*1800001);
 s.tripNote=msg;s.tripReturn=true;delete s.tripOpening;tripSearch=0;save();
}
function returnToFields(){
 if(!s.explore)return;
 delete s.tripReturn;delete s.tripOpening;delete s.tripOnce;
 s.explore=false;
 if(!s.tripAuto)delete s.tripAt;
 save();
 location.replace('/resources');
}
function finishTrip(msg){
 scheduleTrip(msg);returnToFields();
}
function sendTrip(b,verify){
 if(!navigator.locks)return finishTrip('Thiếu Web Locks.');
 return navigator.locks.request(key+'.adventure',()=>{
  if(!valid()||!s.explore||s.tripAt)return;
  if(!b.isConnected||!active(b)||paidAction(b)||!verify())return finishTrip('Trạng thái chuyến đã thay đổi.');
  const stamp=key+'.lastTrip';
  if(Date.now()-Number(localStorage.getItem(stamp))<120000)return finishTrip('Đã có lệnh thám hiểm gần đây.');
  localStorage.setItem(stamp,String(Date.now()));
  scheduleTrip('Đã bấm khám phá.');
  b.click();
  say('Đã bấm khám phá. Sắp về Tài nguyên.');
  later(()=>{
   if(b.isConnected&&active(b)&&verify()){s.tripNote='Đã bấm nhưng chưa xác nhận tướng đã đi.';save()}
   returnToFields();
  },3000);
 });
}
function explore(){
 if(!s.explore)return;
 if(s.tripReturn)return returnToFields();
 if(s.tripAt>Date.now()){
  say(s.tripNote+' Quét lại lúc '+new Date(s.tripAt).toLocaleTimeString('vi-VN')+' (30–60 phút).');
  return later(explore,s.tripAt-Date.now());
 }
 delete s.tripAt;
 const box=tripWindow(),root=box||list();
 if(!root)return openTrips();
 if(s.tripOpening&&Date.now()-s.tripOpening<2000)return later(explore,2000);
 tripSearch=0;
 if(s.tripOpening){delete s.tripOpening;save()}
 if(box){
  const b=choice(box);
  return b?sendTrip(b,()=>tripWindow()===box&&choice(box)===b):finishTrip(tripReason);
 }
 if([...document.querySelectorAll('[role=dialog],.dialog')].some(x=>x.getClientRects().length&&!x.contains(root)))
  return finishTrip('Có hộp thoại cần bạn kiểm tra.');
 if(!ready())return finishTrip('Tướng bận hoặc chưa xác minh được tướng ở nhà.');
 const rows=root.querySelectorAll('tr,.adventureRow,.adventure,[data-adventure-id]');
 for(const row of rows){
  const info=clean([row.innerText,row.innerText.replace(/Đi thám hiểm|Bắt đầu|Thám hiểm/gi,' '),...[...row.querySelectorAll('[title],[alt],[aria-label]')].map(x=>[x.title,x.alt,x.getAttribute('aria-label')].join(' '))].join(' '));
  if(!/\b(normal|easy|binh thuong|de)\b/.test(info)||/hard|difficult\b|kho|nguy hiem|vang|gold/.test(info))continue;
  const btn=find(row,/^(bat dau|di tham hiem|tham hiem|bat dau tham hiem|gui tuong|start|start adventure|send hero|go on adventure)$/);
  if(!btn)continue;
  return sendTrip(btn,ready);
 }
 finishTrip('Chưa thấy chuyến phù hợp.');
}
let tripTimer;
function armTrip(){
 clearTimeout(tripTimer);
 if(s.explore||(!s.tripAuto&&!s.tripPending))return;
 const delay=s.tripPending?0:Math.max(0,(s.tripAt||0)-Date.now());
 tripTimer=setTimeout(beginTrip,delay);
}
function beginTrip(){
 if(s.explore||(!s.tripAuto&&!s.tripPending)||!valid())return;
 if(raidActive()){tripTimer=setTimeout(beginTrip,5000);return}
 if(opening||s.scanning||s.transfer||s.productionTask||Date.now()-s.afterBuild?.at<5000||Date.now()-s.resume?.at<15000||current()||newSite()||
    document.querySelector('dialog[open],[role=dialog]:not([hidden])')){
  s.tripPending=true;save();tripTimer=setTimeout(beginTrip,5000);return;
 }
 cancelStep();tripSearch=0;
 delete s.tripPending;delete s.tripAt;delete s.tripOpening;delete s.tripReturn;
 s.explore=true;save();
 Promise.resolve().then(explore).catch(()=>finishTrip('Lỗi khi mở thám hiểm.'));
}
button('Thám hiểm ngay',()=>{
 if(s.explore)return say('Đang kiểm tra thám hiểm.');
 s.tripPending=true;save();armTrip();
});
button('Dừng thám hiểm',()=>{
 clearTimeout(tripTimer);delete s.tripAuto;delete s.tripPending;delete s.tripAt;
 if(s.explore){cancelStep();return returnToFields()}
 save();
});
window.addEventListener('pageshow',e=>{
 if(!e.persisted)return;
 if(!valid())return location.reload();
 cancelStep();opening=false;
 const latest=JSON.parse(sessionStorage.getItem(key)||'null');
 if(!latest||!Array.isArray(latest.q))return location.reload();
 s=latest;selectVillage();readPick();slots.clear();render();report('Đã đồng bộ khi quay lại trang');resumeQueue();
});
const loginFlag=key+'.loginAttempt';
let manualEntry=false,loginWaiting=false,loginTimer,loginUntil=0;
const visibleLogin=e=>e?.getClientRects().length&&getComputedStyle(e).visibility==='visible';
function loginGuard(){
 if(localStorage.getItem(pinKey)!==account){cancelStep();clearTimeout(loginTimer);return true}
 if(loginPage()&&(s.run||s.tripAuto||s.explore))sessionStorage.setItem(key+'.return','1');
 if(!loginPage()&&(loginWaiting||wasLogin)&&uid()&&did()){clearTimeout(loginTimer);location.reload();return true}
 if(!loginPage()&&!valid()){cancelStep();return true}
 if(!s.run&&!s.tripAuto&&!s.explore){loginWaiting=false;clearTimeout(loginTimer);return false}
 const pass=[...document.querySelectorAll('form input[type=password]')].find(visibleLogin);
 const routeLogin=/^\/(?:login|logout)(?:\.php)?\/?$/i.test(location.pathname);
 const game=[...document.querySelectorAll('#villageNameField,.village1,.buildingSlot,#sidebarBoxVillagelist,a.village.resourceView,a.village.buildingView')].find(visibleLogin);
 if(!pass&&!routeLogin&&game&&visibleLogin(game)){
  sessionStorage.removeItem(loginFlag);
  if(loginWaiting){
   loginWaiting=false;clearTimeout(loginTimer);resumeQueue();return true;
  }
  return false;
 }
 if(!pass&&!routeLogin&&!loginWaiting&&!sessionStorage.getItem(loginFlag))return false;
 cancelStep();
 if(!loginWaiting){loginWaiting=true;loginUntil=Date.now()+30000}
 clearTimeout(loginTimer);
 if(Date.now()<loginUntil)loginTimer=setTimeout(loginGuard,600);
 if(sessionStorage.getItem(loginFlag)){
  say('Đã bấm đăng nhập một lần. Nếu chưa vào game, hãy kiểm tra đăng nhập hoặc xác minh thủ công.');return true;
 }
 const form=pass?.form;
 const user=form&&[...form.querySelectorAll('input[autocomplete=username],input[type=email],input[type=text],input:not([type])')].find(visibleLogin);
 if(!form||!user){
  say('Chưa tìm thấy biểu mẫu đăng nhập đầy đủ.');return true;
 }
 // Chromium may paint autofilled fields before exposing their values to page scripts.
 const filled=e=>e.matches(':-webkit-autofill')||!e.matches(':placeholder-shown')&&e.value.length>0;
 if(manualEntry){say('Bạn đang nhập thông tin. Hãy bấm Đăng nhập khi hoàn tất.');return true}
 if(!filled(user)||!filled(pass)){
  say(Date.now()<loginUntil?'Đang chờ Edge tự điền hai ô đăng nhập.':'Edge chưa xác nhận tự điền. Bấm vào vùng trống trên trang để kiểm tra lại.');
  return true;
 }
 const hold=reason=>{say(reason);return true};
 const shown=selector=>[...form.querySelectorAll(selector)].some(visibleLogin);
 if(shown('input[autocomplete=one-time-code]'))return hold('Trang có ô mã dùng một lần. Hãy nhập mã thủ công.');
 if(shown('iframe[src*="captcha" i],input[name*=captcha i]'))return hold('Trang có phần CAPTCHA. Hãy kiểm tra trên trang đăng nhập.');
 if(shown('input[autocomplete=new-password]')||form.querySelectorAll('input[type=password]').length!==1)return hold('Không xác định được duy nhất một ô mật khẩu đăng nhập.');
 if(form.querySelector(':invalid'))return hold('Trình duyệt báo có ô chưa hợp lệ trong biểu mẫu đăng nhập.');
 const buttons=[...form.querySelectorAll('button,input[type=submit],input[type=button],[role=button]')].filter(b=>visibleLogin(b)&&
  [b.innerText,b.value,b.getAttribute('aria-label'),b.title].some(t=>/^(dang nhap|log ?in|sign in)$/.test(clean(t))));
 if(buttons.length!==1)return hold('Tìm thấy '+buttons.length+' nút Đăng nhập trong biểu mẫu. Hãy bấm nút xanh trực tiếp.');
 const b=buttons[0];
 if(b.matches(':disabled,.disabled,[aria-disabled=true]'))return hold('Đang chờ nút Đăng nhập được bật.');
 if((b.form&&b.form!==form)||[form.action,b.formAction||form.action].some(url=>new URL(url,location.href).origin!==location.origin))
  return hold('Đích đăng nhập khác máy chủ hiện tại. Hãy đăng nhập thủ công.');
 // Let Travian handle the click even when its form declares a GET fallback.
 const guardSubmit=e=>{
  if(e.target!==form)return;
  const submit=e.submitter;
  const method=submit?.hasAttribute('formmethod')?submit.formMethod:form.method;
  const action=submit?.hasAttribute('formaction')?submit.formAction:form.action;
  if(method!=='post'||new URL(action,location.href).origin!==location.origin)e.preventDefault();
 };
 sessionStorage.setItem(loginFlag,'1');
 say('Đang đăng nhập lại…');
 window.addEventListener('submit',guardSubmit,true);
 try{b.click()}finally{window.removeEventListener('submit',guardSubmit,true)}
 return true;
}
function wakeLogin(e){
 if(e.isTrusted&&e.type==='beforeinput'&&e.inputType==='insertText'&&e.data!=null&&loginPage()&&e.target.matches?.('input')){manualEntry=true;return}
 if(!e.isTrusted||!loginWaiting||!loginPage()||sessionStorage.getItem(loginFlag))return;
 if(e.target.closest?.('button,a,[type=submit]'))return;
 loginUntil=Date.now()+30000;
 clearTimeout(loginTimer);loginTimer=setTimeout(loginGuard,400);
}
for(const event of ['focus','beforeinput','input','change','pointerup','visibilitychange'])window.addEventListener(event,wakeLogin,true);
document.addEventListener('click',e=>{
 const a=e.target.closest?.('a,button');
 if((s.run||s.tripAuto||s.explore)&&e.isTrusted&&a&&(/^\/(logout|logout.php)\/?$/.test(a.pathname)||/^(dang xuat|log ?out|sign out)$/.test(clean(a.innerText)))){clearTimeout(tripTimer);delete s.tripAuto;delete s.startAfterTrip;delete s.tripPending;delete s.tripAt;s.explore=false;stop('Đã dừng khi bạn đăng xuất.')}
},true);
new MutationObserver(records=>{
 if(!s.run&&!s.tripAuto&&!s.explore)return;
 if(loginWaiting||records.some(r=>[...r.addedNodes].some(n=>n.nodeType===1&&(n.matches('input[type=password]')||n.querySelector('input[type=password]')))))loginGuard();
}).observe(document.body,{childList:true,subtree:true});
function resumeQueue(){
 if(raidOnly)return;
 if(loginGuard())return;
 const tour=getTour();
 if(tour?.arriving)return arrive(tour);
 if(tour&&!s.q.length&&!s.run)finishVillage();
 if(!s.parallelMode){
  if(s.explore){s.tripAuto=!s.tripOnce;s.run=false;if(s.tripAt&&!s.tripReturn)s.explore=false}
  s.parallelMode=true;save();
 }
 if(s.explore)return later(explore,500);
 armTrip();
 if(s.run&&s.checkPrereqs)return later(checkPrereqs,1200);
 if(s.run&&s.productionTask)return later(continueProduction,350);
 if(s.startAfterTrip){const fast=s.startAfterTrip==='fast';delete s.startAfterTrip;save();return startQueue(fast)}
 if(s.run&&!s.explore)pruneQueue();
 if(s.run&&!s.explore&&siteConflict())return stop(siteConflict());
 if(!s.explore&&badRow()>=0)return stop('Dòng '+(badRow()+1)+' không hợp lệ. Xóa dòng đó rồi thêm lại đúng nhà.');
 if(s.run&&!s.explore&&s.q.length&&sleepUntilBuild())return;
 if(s.run&&!s.explore&&s.transfer){
  say('Đang kiểm tra công trình sau khi bù tài nguyên…');
  return later(continueTransfer,350);
 }
if(s.run&&s.q[0]?.popup&&!s.explore){
 const waiting=s.q[0];
 if(waiting.resourceWait&&!s.resume&&location.pathname==='/building'&&(current()||newSite()))return retryResourceSite(waiting);
 say('Đang khôi phục hàng đợi sau khi tải lại…');
 let retries=0;
 later(function restoreSite(){
  if(switchCategory(s.q[0]))return later(restoreSite,500);
  const j=s.q[0],c=current(),r=s.resume;
  if(j.kind==='Xây mới'&&!c&&r?.id===j.id&&retries++<12)return later(restoreSite,500);
  if(j.kind==='Xây mới'&&newSite()&&!c)return stop('Chưa thấy '+j.title+' trong nhóm '+(sections[buildTypes.get(j.name)?.[2]]||'đã chọn')+'. Kiểm tra điều kiện xây.');
  delete s.resume;save();
  if(c&&r?.id===j.id&&Date.now()-r.at<15000&&c.name===j.name&&c.v===j.v&&confirmedLevel(j,c.level))return;
  if(c&&r?.id===j.id&&Date.now()-r.at<15000&&c.name===j.name&&c.level===j.level&&c.v===j.v){
   j.id=c.id;save();tick();
  }else advance();
 },2500);
}
else if(s.run)later(s.explore?explore:tick,2200);
else say(warning||s.reason||(s.q.length?'Đã lưu danh sách. Bấm Chơi một lần để bắt đầu.':'Mở mỏ hoặc nhà có sẵn rồi bấm + Thêm. Ô trống dùng + Xây mới.'));
}
function syncIdentity(){
 const player=sidebarLabel();
 const rows=[...document.querySelectorAll('#sidebarBoxVillagelist .listEntry,.villageList .listEntry,.villageList .village,.villageList .villageEntry,#sidebarBoxVillagelist .villageEntry')];
 const active=rows.filter(r=>r.matches('.active,[aria-current=true],[aria-current=page]'));
 const row=active.length===1?active[0]:rows.length===1?rows[0]:null;
 const id=numberId(row?.dataset.did||row?.dataset.villageId)||linkIdSafe(row);
 const xy=labelText(row).replace(/[\u200e\u200f\u202a-\u202e\u2066-\u2069]/g,'').replace(/−/g,'-').match(/\(?\s*(-?\d{1,3})\s*\|\s*(-?\d{1,3})\s*\)?$/);
 const pos=xy?'xy'+Number(xy[1])+'_'+Number(xy[2]):'';
 function linkIdSafe(r){
  const a=r?.querySelector('a[href*="newdid="]');
  return a?linkId(a):'';
 }
 return {playerId:numberId(account)||uid(true),playerKey:numberId(account)?(player?labelId(player):''):account,
  villageId:numberId(home)||(pos===home?id:''),position:numberId(home)?(id===home||(!id&&active.length===1)?pos:''):home};
}
function syncId(value){
 if(typeof value==='string')return value.trim();
 return Number.isSafeInteger(value)?numberId(value):'';
}
function checkOwner(d){
 if(!valid())throw Error('Chưa xác nhận được phiên hiện tại. Mở Tài nguyên đúng làng, tải lại rồi nhận lại.');
 if(d?.host!==location.hostname)throw Error('Sai máy chủ. Tệp '+(d?.host||'thiếu tên miền')+' · Đang mở '+location.hostname);
 const here=syncIdentity();
 function check(label,value,current,id,alias,other,local){
  const src=syncId(value);
  if(!src)throw Error('Tệp thiếu ID '+label+'. Hãy lưu lại từ máy gửi.');
  if(src===current)return;
  const a=numberId(src),b=numberId(current);
  if(!!a!==!!b){
   const remote=syncId(a?alias:id),seen=a?other:local;
   if((!remote||remote===current)&&(!seen||seen===src)&&(remote||seen))return;
  }
  throw Error('Không khớp '+label+'. Tệp #'+src+' · Máy này #'+current+'. '+(a&&b?'Chọn đúng '+label+' rồi thử lại.':'Cập nhật cả hai máy và lưu lại JSON từ máy gửi.'));
 }
 check('tài khoản',d.account,account,d.playerId,d.playerKey,here.playerId,here.playerKey);
 check('làng',d.home,home,d.villageId,d.position,here.villageId,here.position);
}
function portable(){
 return {host:location.hostname,account,home,...syncIdentity(),q:s.q.map(({id,title,level,name,v,popup,kind,screen,field,rush,cropBlocked,chain,category,detail})=>
 ({id:popup?undefined:id,title,level,name,v,popup,kind,screen,field,rush,cropBlocked,chain,category,detail}))};
}
const syncPanel=add(section,'details');
add(syncPanel,'summary','Hàng chờ · JSON / OneDrive');
const syncMsg=add(syncPanel,'div','Dừng tool trước khi lưu hoặc mở. Để đồng bộ hai máy, chọn cùng tệp trong OneDrive.');
const receive=add(syncPanel,'button','Áp dụng danh sách');
const syncList=add(syncPanel,'div');
syncList.style.cssText='max-height:150px;overflow:auto;white-space:pre-line';
function resetImport(){receive.hidden=true;pending=null;syncList.textContent=''}
receive.hidden=true;
let pending;
function syncError(e){syncPanel.open=true;syncMsg.textContent=e.message||String(e)}
function preview(d){
 syncPanel.open=true;resetImport();
 if(s.run||s.transfer)throw Error('Dừng trước khi nhận.');
 checkOwner(d);
 if(!Array.isArray(d.q)||!d.q.length)throw Error('Danh sách trống hoặc thiếu trường q.');
 const v=home;
 const q=d.q.map((j,index)=>{
  if(!j||syncId(j.v)!==syncId(d.home))throw Error('Mục '+(index+1)+' thiếu ID hoặc khác làng trong tệp.');
  if(typeof j.name!=='string'||typeof j.title!=='string'||!Number.isInteger(j.level)||j.level<0||j.level>100||
    (!j.popup&&!/^\d+$/.test(j.id))||j.screen&&!/^\/(resources|village|village\/center|village\/resources|dorf[12]\.php)$/.test(j.screen))throw Error('Dữ liệu không hợp lệ ở mục '+(index+1)+'.');
  const field=/^(aid:\d+:(\d+|slot)|buildingSlot\d+|build-\d+)$/.test(j.field)?j.field:undefined;
  const detail=/^\/(build\.php\?id=\d+|building(\/|\?id=)\d+)$/.test(j.detail)?j.detail:undefined;
  return {id:j.popup?crypto.randomUUID():String(j.id),title:j.title,name:j.name,level:j.level,v,popup:!!j.popup,screen:j.screen,kind:String(j.kind||'Ô'),field,detail,rush:!!j.rush,chain:!!j.chain,category:[0,1,2].includes(j.category)?j.category:undefined,cropBlocked:!!j.cropBlocked};
 });
 pending={q,v};receive.hidden=false;
 syncList.textContent=q.map((j,i)=>(i+1)+'. '+j.title+' → '+(j.level+1)).join('\n');
 syncList.scrollTop=0;
 syncMsg.textContent='Bấm Áp dụng danh sách để nhận '+q.length+' mục · '+q[0].title+' · '+(d.code||'Tệp')+'. Kiểm tra đúng làng. '+(v==='popup'?'Không đọc được mã làng. ':'')+(q.some(j=>j.popup&&!j.field&&!j.detail)?'Có mục cần Gắn.':'');
}
receive.onclick=()=>{
 if(!pending||!valid()||s.run||s.transfer||pending.v!==(village()||'popup'))return syncError(Error('Kiểm tra làng và dừng tool trước.'));
 if(!confirm('Đúng tài khoản và làng? Thay '+s.q.length+' mục bằng '+pending.q.length+' mục? Máy gửi phải dừng.'))return;
 cancelStep();slots.clear();clearPick();opening=false;
 if(pending.legacy)sessionStorage.setItem(legacyTaken,account);
 s={q:pending.q,autoProduction:s.autoProduction,tribe:s.tribe,strategy:s.strategy,townHall:s.townHall,run:false,explore:false};resetImport();
 render();el('ol').scrollTop=0;el('ol').scrollIntoView({block:'nearest'});syncMsg.textContent='Đã nhận. Kiểm tra danh sách rồi bấm Chơi.';say(syncMsg.textContent);
};
// A legacy queue has no player ID. Only offer a stopped, same-village local copy.
const legacyKey=server.toLowerCase()+'.queue.v1';
const legacyTaken=legacyKey+'.migrated.'+home;
if(!wasLogin&&!sessionStorage.getItem(legacyTaken)&&!s.q.length){
 for(const k of [legacyKey,legacyKey+'.v.'+home]){
  let old;
  try{old=JSON.parse(sessionStorage.getItem(k))}catch{continue}
  if(!old?.q?.length||!old.q.every(j=>j.v===home))continue;
  const migrate=add(syncPanel,'button','Xem lịch 1.1.0 trong tab · '+old.q.length+' mục');
  migrate.onclick=()=>{
   if(!valid()||s.q.length||s.run)return syncError(Error('Chỉ chuyển vào lịch trống đã dừng.'));
   if(!confirm('Lịch cũ không có ID tài khoản. Bạn xác nhận '+old.q.length+' mục của làng #'+home+' thuộc tài khoản #'+account+'?'))return;
   try{preview({host:location.hostname,account,home,q:old.q});pending.legacy=true}catch(e){syncError(e)}
  };
  break;
 }
}
const fileInput=add(syncPanel,'input');fileInput.type='file';fileInput.accept='.json';fileInput.hidden=true;
const picker={id:('travian'+server+'u'+account).slice(0,32),types:[{description:'Travian JSON',accept:{'application/json':['.json']}}]};
function queueDownload(data){
 const a=add(syncPanel,'a','Tải JSON');
 a.download=queueFileName();
 a.href=URL.createObjectURL(new Blob([JSON.stringify(data)],{type:'application/json'}));
 a.hidden=true;
 a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),60000);
 syncMsg.textContent='Đã yêu cầu trình duyệt tải '+a.download+'. Chọn thư mục OneDrive hoặc nhấn Ctrl+J rồi chuyển tệp vào OneDrive.';
}
async function exportQueue(){
  resetImport();
  if(!valid()||s.run||!s.q.length)return syncError(Error('Dừng tool và kiểm tra hàng chờ.'));
  const data=portable();data.code=new Date().toLocaleString('vi-VN');
  try{
   const win=document.defaultView;
   if(!win?.showSaveFilePicker)return queueDownload(data);
   const queueFile=queueFileName();
   const h=await win.showSaveFilePicker.call(win,{...picker,suggestedName:queueFile});
   if(!valid()||h.name!==queueFile)throw Error('Dùng đúng tên '+queueFile+' để tránh ghi nhầm.');
   const existing=await h.getFile();
   if(existing.size){
    const old=JSON.parse(await existing.text());
    checkOwner(old);
   }
   const w=await h.createWritable();await w.write(JSON.stringify(data));await w.close();
   syncMsg.textContent='Đã lưu '+h.name+' · '+data.q.length+' mục · '+data.code+'.';
  }catch(e){
   if(e.name==='AbortError')return;
   if(e.name==='NotSupportedError'||/illegal invocation/i.test(e.message))return queueDownload(data);
   syncError(Error('Chưa lưu được. '+e.message));
  }
}
add(syncPanel,'button','Lưu JSON').onclick=exportQueue;
function chooseQueue(){
 resetImport();
 if(s.run||s.transfer)return syncError(Error('Dừng tool trước khi nhận.'));
 syncMsg.textContent='Chọn '+queueFileName()+' trên máy hoặc trong OneDrive.';
 fileInput.value='';fileInput.click();
}
add(syncPanel,'button','Mở JSON').onclick=chooseQueue;
fileInput.onchange=async()=>{
 const f=fileInput.files[0];if(!f)return;
 try{preview(JSON.parse((await f.text()).replace(/^\uFEFF/,'')))}
 catch(e){resetImport();syncError(e)}
};
function cropCount(tile){
 // Travian map translation keys for unoccupied valley layouts.
 const layout=String(tile.title??'').match(/\{k\.vt\}\s*\{k\.f(\d+)\}/i);
 if(layout){
  const fields=[null,9,6,6,6,6,15,7,7,7,6,6,6][Number(layout[1])];
  if(fields)return fields;
 }
 const validate=values=>{
  if(values.length!==4||!values.every(v=>/^\d{1,2}$/.test(String(v))))return;
  const a=values.map(Number);
  if(a.every(n=>n>0)&&a.reduce((x,y)=>x+y,0)===18)return a[3];
 };
 for(const item of [tile.resourceFieldDistribution,tile.resourceField,tile.distribution,tile.resourceDistribution,tile.fieldDistribution,tile.fields,tile.resources,tile.resourceFields,tile.tileData,tile]){
  if(!item)continue;
  if(Array.isArray(item)){
   const n=validate(item.map(v=>v?.amount??v?.count??v));
   if(n)return n;
  }
  if(typeof item==='object'){
   for(const names of ['r1 r2 r3 r4','wood clay iron crop','wood clay iron wheat','lumber clay iron crop','1 2 3 4']){
    const n=validate(names.split(' ').map(k=>item[k]));
    if(n)return n;
   }
  }
 }
 for(const raw of [tile.title,tile.text,tile.name,tile.tooltip,tile.description,tile.resourceFieldDistribution,tile.resourceField,tile.distribution,tile.resourceDistribution,tile.fieldDistribution,tile.resourceFields,tile.fields,tile.resources,tile.fieldType,tile.tileData?.title,tile.tileData?.text]){
  if(typeof raw!=='string')continue;
  const text=clean(raw.replace(/&(?:lrm|rlm|#8206|#8207);|[\u2066-\u2069\u200b]/gi,'').replace(/<[^>]*>/g,' ').replace(/&(?:nbsp|#160);/gi,' ').replace(/&(?:ndash|mdash|#45|#8211);|[–—−‑]/gi,'-'));
  for(const match of text.matchAll(/(?:^|[^\d])(\d{1,2})[\s‐:,|/×x-]+(\d{1,2})[\s‐:,|/×x-]+(\d{1,2})[\s‐:,|/×x-]+(\d{1,2})(?!\d)/g)){
   const n=validate(match.slice(1));if(n)return n;
  }
  const labels=text.match(/(?:wood|go|lumber)\D*(\d+)\D*?(?:clay|dat set)\D*(\d+)\D*?(?:iron|sat)\D*(\d+)\D*?(?:crop|lua|wheat)\D*(\d+)/);
  if(labels){const n=validate(labels.slice(1));if(n)return n}
  const icons=[...raw.matchAll(/\br([1-4])\b[^>]*>(?:\s*<[^>]+>)*\s*(\d{1,2})\b/gi)];
  if(icons.length===4){
   const n=validate(icons.sort((a,b)=>a[1]-b[1]).map(m=>m[2]));if(n)return n;
  }
  const fields=text.match(/\b(\d+)\s*(?:wood|go)\D+(\d+)\s*(?:clay|dat set)\D+(\d+)\s*(?:iron|sat)\D+(\d+)\s*(?:crop|lua|wheat)/);
  if(fields){const n=validate(fields.slice(1));if(n)return n}
 }
}
function setupCroppers(){
 const panel=add(section,'details'),storeKey=key+'.croppers';
 add(panel,'summary','Tìm đất 9c và 15c');
 const inputs=['X','Y'].map(axis=>{
  const label=add(panel,'label',axis+' ');
  const i=add(label,'input');i.type='number';i.required=true;i.style.width='60px';i.setAttribute('aria-label',axis);return i;
 });
 const size=add(panel,'select');
 size.setAttribute('aria-label','Phạm vi tìm');
 for(const n of [50,100])add(size,'option','±'+n+' ô').value=n;
 const diag=add(panel,'details');add(diag,'summary','Chẩn đoán bản đồ');
 const watch=add(diag,'input');watch.placeholder='X|Y, X|Y';watch.setAttribute('aria-label','Ô kiểm tra');
 add(diag,'div','Nhập tối đa 2 tọa độ trước khi tìm để xem vì sao ô bị bỏ qua.');
 const info=add(diag,'div');info.style.overflowWrap='anywhere';
 const go=add(panel,'button','Tìm 9c và 15c'),cancel=add(panel,'button','Dừng tìm');
 const note=add(panel,'div'),results=add(panel,'div');
 note.style.color='#ffdf97';cancel.disabled=true;
 let task;
 results.hidden=true;
 const center=add(results,'small'),status=add(results,'div');
 const groups=[15,9].map(c=>{
  const group=add(results,'details');
  return {c,group,summary:add(group,'summary'),links:new Map()};
 });
 function display(d){
  results.hidden=false;
  center.textContent='Tâm ('+d.x+'|'+d.y+') · '+(d.radius?'±'+d.radius+' ô':'lịch cũ')+' · '+new Date(d.at).toLocaleString('vi-VN');
  status.textContent=d.status;
  for(const {c,group,summary,links} of groups){
   const rows=d.rows.filter(p=>p.c===c);
   const title=c+'c · '+rows.length+'/10';
   if(summary.textContent!==title)summary.textContent=title;
   const keyOf=p=>p.x+'|'+p.y;
   const keep=new Set(rows.map(keyOf));
   for(const [key,a] of links)if(!keep.has(key)){a.remove();links.delete(key)}
   let prev=summary;
   for(const p of rows){
    const key=keyOf(p);
    let a=links.get(key);
    if(!a){
     a=document.createElement('a');
     a.style.cssText='display:block;color:#c9eea4;padding:2px';
     a.href='/karte.php?x='+Number(p.x)+'&y='+Number(p.y);a.target='_blank';a.rel='noopener noreferrer';
     links.set(key,a);
    }
    const label='('+key+') · '+Math.sqrt(p.d).toFixed(2)+' ô';
    if(a.textContent!==label)a.textContent=label;
    if(prev.nextElementSibling!==a)prev.after(a);
    prev=a;
   }
  }
 }
 try{
  const old=JSON.parse(localStorage.getItem(storeKey));
  if(old){inputs[0].value=old.x;inputs[1].value=old.y;size.value=old.radius===100?100:50;display(old)}
 }catch{}
 cancel.onclick=()=>task?.abort();
 go.onclick=async()=>{
  if(task)return;
  const [x,y]=inputs.map(i=>i.valueAsNumber),radius=Number(size.value),n=200;
  if(![x,y].every(v=>Number.isInteger(v)&&Math.abs(v)<=n)){note.textContent='Nhập X và Y nguyên trong khoảng ±'+n+'.';return}
  task=new AbortController();const signal=task.signal;
  go.disabled=true;cancel.disabled=false;
  const wrap=v=>((v+n)%(2*n+1)+2*n+1)%(2*n+1)-n;
  const seen=new Set(),asked=new Set(),hits=new Map(),points=[];
  info.textContent='';
  const unknown=new Set(),formats=new Set();
  const checks=new Map();
  for(const m of watch.value.matchAll(/(-?\d+)\s*\|\s*(-?\d+)/g)){
   if(checks.size<2)checks.set(+m[1]+','+ +m[2],'chưa nhận dữ liệu');
  }
  const report=()=>{info.textContent=[...checks].map(([k,v])=>'('+k.replace(',','|')+') '+v).concat([...formats],'Ô chưa rõ '+unknown.size).join(' · ')};
  let zoom=3,stale=0;
  for(let i=-radius;i<=radius;i++)for(let j=-radius;j<=radius;j++){
   const d=i*i+j*j;points.push({x:wrap(x+i),y:wrap(y+j),d});
  }
  const order=(a,b)=>a.d-b.d||a.x-b.x||a.y-b.y;
  points.sort(order);
  const id=p=>p.x+','+p.y;
  let known=0,complete=false,rows=[],error='';
  try{
   for(let k=0;k<100;k++){
    const retry=()=>{zoom--;asked.clear();stale=0};
    if(zoom>1&&(stale>=3||(!hits.size&&k>0&&k<=2)||k===34||k===67))retry();
    const p=(!asked.size?points[0]:null)??points.find(t=>!seen.has(id(t))&&!asked.has(id(t)));
    if(!p||stale>=3){if(zoom>1){retry();continue}break}
    asked.add(id(p));
    note.textContent='Đang đọc vùng '+(k+1)+'/100 · '+seen.size+' ô đã kiểm tra.';
    if(k)await new Promise(r=>setTimeout(r,1200));
    signal.throwIfAborted();
    const response=await fetch('/api/v1/map/position',{method:'POST',credentials:'same-origin',signal:AbortSignal.any([signal,AbortSignal.timeout(15000)]),
     headers:{'Content-Type':'application/json','X-Requested-With':'XMLHttpRequest'},
     body:JSON.stringify({data:{x:p.x,y:p.y,zoomLevel:zoom,ignorePositions:[]}})});
    if(!response.ok)throw Error('Bản đồ trả lỗi HTTP '+response.status);
    const json=await response.json(),tiles=json.tiles||json.data?.tiles||json.response?.tiles;
    if(!Array.isArray(tiles)||!tiles.length)throw Error('Không đọc được danh sách ô bản đồ.');
    const nearby=[];
    const before=seen.size;
    const sample=tiles.find(t=>!t.ownerId&&!t.villageId&&!t.isOasis)||tiles[0];
    formats.add('Zoom '+zoom+' · '+Object.keys(sample).join(', '));
    for(const tile of tiles){
     const pos=tile.position||tile;
     if(![pos.x,pos.y].every(v=>/^-?\d+$/.test(v)&&Math.abs(+v)<=n))continue;
     const tx=+pos.x,ty=+pos.y,d=wrap(tx-x)**2+wrap(ty-y)**2;
     if(Math.max(Math.abs(wrap(tx-x)),Math.abs(wrap(ty-y)))>radius)continue;
     const key=tx+','+ty;
     const occupied=tile.villageId>0||tile.ownerId>0||tile.playerId>0||tile.uid>0||tile.occupied===true||tile.isOasis===true||tile.village?.id>0||tile.owner?.id>0||tile.oasis===true;
     const c=cropCount(tile);
     if(checks.has(key)&&!seen.has(key)){
      const hint=String(tile.title||tile.fieldType||'').slice(0,90);
      checks.set(key,(occupied?'Có chủ hoặc ốc đảo · ':'')+(c?c+'c':'chưa đọc được '+hint)+' · zoom '+zoom);
     }
     if(occupied){seen.add(key);unknown.delete(key);hits.delete(key);continue}
     if(c===undefined){if(!seen.has(key))unknown.add(key);continue}
     if(!seen.has(key))known++;
     seen.add(key);unknown.delete(key);
     if(c===15||c===9)hits.set(key,{x:tx,y:ty,d,c});
    }
    report();
    stale=before===seen.size?stale+1:0;
    if(!known&&zoom===1&&k>=2){diag.open=true;throw Error('Chưa đọc được phân bố lúa ở 3 mức zoom. Gửi phần Chẩn đoán bản đồ.')}
    const sorted=[...hits.values()].sort(order);
    rows=[15,9].flatMap(c=>sorted.filter(t=>t.c===c).slice(0,10));
    const gap=points.find(t=>!seen.has(id(t)));
    complete=rows.length===20&&(!gap||gap.d>Math.max(rows[9].d,rows[19].d));
    if(complete)break;
    if(rows.length)display({x,y,radius,rows,at:Date.now(),status:'Đang tìm · kết quả tạm'});
   }
  }catch(e){error=signal.aborted?'Đã dừng tìm.':e.message}
  finally{task=null;go.disabled=false;cancel.disabled=true}
  note.textContent=error;
  if(!known||error||(!rows.length&&seen.size<points.length)){
   try{const old=JSON.parse(localStorage.getItem(storeKey));if(old)display(old);else results.hidden=true}catch{}
   if(known&&!error){diag.open=true;note.textContent='Chưa tìm thấy 9c hoặc 15c trong '+seen.size+' ô đã xác định. Giữ kết quả cũ.';return}
   note.textContent+=(error?' ':'Chưa đọc được tỷ lệ tài nguyên. ')+'Giữ kết quả đã lưu trước đó.';return}
  const data={x,y,radius,rows,at:Date.now(),status:complete?'Đã đủ 10 ô mỗi loại.':seen.size===points.length?'Đã quét hết phạm vi.':'Kết quả tạm · đã xác định '+seen.size+'/'+points.length+' ô.'};
  display(data);
  try{localStorage.setItem(storeKey,JSON.stringify(data))}catch{note.textContent='Không lưu được trên máy.'}
 };
}
setupCroppers();
function setupOasisFinder(){
 const panel=add(section,'details');
 add(panel,'summary','Tìm ốc đảo');
 const animals=['Chuột','Nhện','Rắn','Dơi','Lợn rừng','Sói','Gấu','Cá sấu','Hổ','Voi'];
 const english=['rat','spider','snake','bat','wild boar','wolf','bear','crocodile','tiger','elephant'];
 const label=add(panel,'label','Loài thú '),filter=add(label,'select');
 filter.setAttribute('aria-label','Loài thú');
 add(filter,'option','Voi hoặc Gấu').value='both';
 add(filter,'option','Tất cả').value='all';
 animals.forEach((name,i)=>add(filter,'option',name).value=i+31);
 const line=add(panel,'div');
 const coords=['X','Y'].map(axis=>{
  const input=add(add(line,'label',axis+' '),'input');
  input.type='number';input.style.width='54px';input.min=-200;input.max=200;
  return input;
 });
 const range=add(line,'select');range.setAttribute('aria-label','Phạm vi ốc đảo');
 for(const n of [10,20,50,100,150])add(range,'option','±'+n+' ô').value=n;
 const here=add(panel,'button','Tọa độ làng'),go=add(panel,'button','Tìm ốc đảo'),stop=add(panel,'button','Dừng tìm');
 const direct=add(panel,'button','Kiểm tra ô X|Y');
 const note=add(panel,'div'),total=add(panel,'small'),list=add(panel,'div');
 list.style.cssText='max-height:220px;overflow:auto';
 let task,rows=[],origin='';
 stop.disabled=true;
 function draw(batch=rows){
  if(batch===rows)list.replaceChildren();
  for(const p of batch){
   const matches=Object.entries(p.units).filter(([id])=>filter.value==='all'||filter.value===id||filter.value==='both'&&['37','40'].includes(id));
   if(!matches.length)continue;
   const a=add(list,'a','('+p.x+'|'+p.y+') · '+Math.sqrt(p.d).toFixed(1)+' ô · '+matches.map(([id,n])=>animals[id-31]+' × '+n).join(', '));
   a.href='/karte.php?x='+p.x+'&y='+p.y;a.target='_blank';a.rel='noopener noreferrer';a.style.cssText='display:block;color:#c9eea4;padding:3px';
  }
  total.textContent=origin?origin+' · '+list.childElementCount+' ốc đảo phù hợp':'';
 }
 filter.value=localStorage.getItem(key+'.animal')||'both';
 filter.onchange=()=>{draw();localStorage.setItem(key+'.animal',filter.value)};
 here.onclick=()=>{
  const xy=villageLabel().xy;
  if(!xy){note.textContent='Nhập X và Y của làng.';return}
  coords.forEach((e,i)=>e.value=xy[i+1].replace('−','-'));note.textContent='';
 };
 if(!wasLogin)here.click();
 function species(v){
  const name=clean(v).replace(/[_-]/g,' ');
  if(['boar','boars','wildboar','lon rung','heo rung'].includes(name))return 35;
  const id=name.match(/^(?:u|unit|t)?(3[1-9]|40)$/);
  if(id)return +id[1];
  const i=animals.findIndex((a,i)=>[clean(a),english[i],english[i]+'s',i===5?'wolves':null,i===4?'heo rung':null].includes(name));
  return i<0?0:i+31;
 }
 function parse(data,summary=false){
  const units={};
  let known=false;
  function record(id,n){
   if(!id||n==null)return;
   const v=String(n).replace(/[\s.,\u200e\u200f]/g,'');
   if(!/^\d+$/.test(v))return;
   known=true;if(+v)units[id]=+v;
  }
  const sources=[data];
  for(const obj of sources){
   if(!obj||typeof obj!=='object')continue;
   for(const k of ['data','response','tile','oasis','tileDetails','details','mapTile','troops','animals','units','nature']){
    const child=obj[k];
    if(child&&sources.length<64&&!sources.includes(child))sources.push(child);
   }
   for(const [k,u] of Object.entries(obj)){
    if(!u||(!Array.isArray(obj)&&!species(k)&&!u?.unitId&&!u?.unitType))continue;
    const id=[u?.unitId,u?.unitType,u?.unit?.id,u?.unit,u?.type,u?.name,u?.id,Array.isArray(obj)?null:k].map(species).find(Boolean);
    record(id,u?.amount??u?.count??u?.quantity??u?.number??u?.value??u);
   }
  }
  const html=sources.flatMap(v=>typeof v==='string'?[v]:[v?.html,v?.text,v?.content,v?.tooltip]).filter(v=>typeof v==='string').join(' ');
  if(html){
   const tpl=document.createElement('template');tpl.innerHTML=html;
   const root=tpl.content;
   for(const icon of root.querySelectorAll('img,i,.unit,[data-unit-id]')){
    const id=species(icon.dataset.unitId||String(icon.className).match(/\bu(?:3[1-9]|40)\b/)?.[0]||icon.title||icon.alt);
    if(!id)continue;
    const row=icon.closest('tr,li,.troop,.unitRow')||icon.parentElement;
    const cell=row?.querySelector('.val,.value,.num,.amount,.count,.unitCount,[data-count]')||icon.closest('td')?.nextElementSibling||icon.nextElementSibling;
    record(id,cell?.dataset.count??cell?.textContent??row?.textContent?.match(/\d+/)?.[0]);
   }
   const words=clean(root.textContent);
   const spaced=clean(html.replace(/<[^>]*>/g,' ').replace(/&nbsp;/gi,' '));
   for(const line of [spaced,words]){
    for(const m of line.matchAll(/(?:^|\s)(\d[\d.,]*)\s*(chuot|nhen|ran|doi|lon rung|heo rung|soi|gau|ca sau|ho|voi|wild boars?|rats?|spiders?|snakes?|bats?|wolves|wolf|bears?|crocodiles?|tigers?|elephants?)\b/g))if(!units[species(m[2])])record(species(m[2]),m[1]);
   }
   if(/\b(no troops|no animals|khong co quan|khong co thu)\b/.test(clean(root.textContent)))known=true;
  }
  return known?units:null;
 }
 stop.onclick=()=>task?.abort();
 direct.onclick=()=>scan(true);
 go.onclick=()=>scan(false);
 async function scan(single){
  if(task)return;
  const [x,y]=coords.map(e=>e.valueAsNumber),r=single?0:+range.value;
  if(![x,y].every(v=>Number.isInteger(v)&&Math.abs(v)<=200)){note.textContent='Nhập tọa độ nguyên từ -200 đến 200.';return}
  if(!valid()){note.textContent='Kiểm tra tài khoản và làng.';return}
  task=new AbortController();const signal=task.signal;
  for(const e of [go,direct,here,range,...coords])e.disabled=true;
  stop.disabled=false;rows=[];origin='Tâm ('+x+'|'+y+') ±'+r;draw();
  const wrap=v=>((v+200)%401+401)%401-200;
  const seen=new Set(),oases=new Map(),points=[];
  let requests=0,unknown=0,checked=0;
  try{
  // Read the visible tile popup even if the map API omits animal counts.
  for(const title of document.querySelectorAll('h1,h2,h3,h4,strong,b,div,span')){
   if(section.contains(title)||!title.getClientRects().length||title.childElementCount>4)continue;
   const m=clean(title.innerText).replace(/−/g,'-').match(/^(?:oc dao bo hoang|unoccupied oasis)\s*\(\s*(-?\d+)\s*\|\s*(-?\d+)\s*\)$/);
   if(!m)continue;
   const tx=+m[1],ty=+m[2],dx=wrap(tx-x),dy=wrap(ty-y),id=tx+','+ty;
   if(oases.has(id)||Math.max(Math.abs(dx),Math.abs(dy))>r)continue;
   for(let box=title.parentElement;box&&box!==document.body&&!box.contains(section);box=box.parentElement){
    if(!/binh linh|troops/.test(clean(box.innerText)))continue;
    const units=parse(box.innerHTML);
    if(!units)continue;
    const point={x:tx,y:ty,d:dx*dx+dy*dy,units};
    oases.set(id,point);rows.push(point);draw([point]);checked++;break;
   }
  }
  async function read(path,body){
   if(requests++)await new Promise(resolve=>setTimeout(resolve,1200));
   signal.throwIfAborted();
   if(!valid())throw Error('Đã đổi làng hoặc tài khoản.');
   const res=await fetch('/api/v1/map/'+path,{method:'POST',credentials:'same-origin',headers:{'Content-Type':'application/json','X-Requested-With':'XMLHttpRequest'},body:JSON.stringify(body),signal:AbortSignal.any([signal,AbortSignal.timeout(15000)])});
   if(!res.ok)throw Error(path+' · HTTP '+res.status);
   const text=await res.text();try{return JSON.parse(text)}catch{return text}
  }
  async function details(pos){
   for(const body of [pos,{data:pos}]){
    try{
     const result=parse(await read('tile-details',body));
     if(result)return result;
    }catch(e){
     if(body!==pos||!/HTTP (400|422)$/.test(e.message))throw e;
    }
   }
   return null;
  }
  if(single){
   const units=oases.get(x+','+y)?.units||await details({x,y});
   if(units&&!rows.length){rows.push({x,y,d:0,units});draw()}
   note.textContent='('+x+'|'+y+') · '+(!units?'Chưa đọc được quân. Mở ô trên bản đồ rồi kiểm tra lại.':Object.entries(units).map(([id,n])=>animals[id-31]+' × '+n).join(', ')||'Không có quân');
   return;
  }
   for(let i=-r;i<=r;i++)for(let j=-r;j<=r;j++)points.push({x:wrap(x+i),y:wrap(y+j),d:i*i+j*j});
   points.sort((a,b)=>a.d-b.d);
   let stalled=0;
   for(const p of points){
    if(seen.has(p.x+','+p.y))continue;
    note.textContent='Đọc bản đồ · '+seen.size+'/'+points.length+' ô';
    const data=await read('position',{data:{x:p.x,y:p.y,zoomLevel:3,ignorePositions:[]}});
    const raw=data.tiles||data.data?.tiles||data.response?.tiles;
    const tiles=Array.isArray(raw)?raw:Object.values(raw||{});
    if(!Array.isArray(tiles)||!tiles.length)throw Error('Không đọc được bản đồ.');
    const nearby=[];
    const before=seen.size;
    for(const t of tiles){
     const pos=t.position||t.coordinates||t,tx=Number(pos.x),ty=Number(pos.y);
     if(![tx,ty].every(v=>Number.isInteger(v)&&Math.abs(v)<=200))continue;
     const dx=wrap(tx-x),dy=wrap(ty-y);if(Math.max(Math.abs(dx),Math.abs(dy))>r)continue;
     const id=tx+','+ty;seen.add(id);
     if(oases.has(id))continue;
     if((t.isOasis==null&&t.animals&&Object.keys(t.animals).length)||t.oasis?.troops||t.oasis?.units||/oasis|\{k\.f[ou]\}|\bu3[1-9]\b|\bu40\b/i.test([t.title,t.type,t.className,t.text,t.tooltip].join(' '))||+t.oasisType>0||+t.oasisTypeId>0||t.oasis?.animals||t.isOasis===true||+t.isOasis===1||t.oasis===true||+t.oasis>0||t.oasis?.id>0||t.oasisId>0||/\b(oasis|oc dao)\b/.test(clean([t.type,t.title,t.text,t.tooltip,t.html].join(' ')))){
      oases.set(id,{x:tx,y:ty,d:dx*dx+dy*dy,units:parse(t,true)});nearby.push(oases.get(id));
     }
    }
    for(const p of nearby.sort((a,b)=>a.d-b.d)){
     signal.throwIfAborted();
     note.textContent='Kiểm tra ốc đảo '+(checked+1)+'/'+oases.size;
     if(!p.units||!Object.keys(p.units).length){
      const pos={x:p.x,y:p.y};
      p.units=await details(pos);
     }
     checked++;
     if(!p.units)unknown++;
     else if(Object.keys(p.units).length){rows.push(p);draw([p])}
    }
    stalled=seen.size===before?stalled+1:0;
    if(stalled>=3)break;
   }
   note.textContent='Đã quét '+seen.size+'/'+points.length+' ô · '+checked+' ốc đảo · Chưa rõ quân '+unknown+'.';
  }catch(e){note.textContent=(signal.aborted?'Đã dừng.':e.message)+' Kết quả tạm · '+checked+'/'+oases.size+' ốc đảo.'}
  finally{task=null;stop.disabled=true;for(const e of [go,direct,here,range,...coords])e.disabled=false}
 };
 return panel;
}
const oasisPanel=setupOasisFinder();

function fold(title,nodes){
 const d=add(section,'details');add(d,'summary',title);
 for(const n of nodes)if(n)d.append(n);
 return d;
}
const actionByText=t=>[...section.children].find(n=>n.tagName==='BUTTON'&&n.textContent===t);
const upgradePanel=fold('Nâng cấp',[goalLabel,actionByText('+ Thêm'),bulkRow,buildSelect,actionByText('+ Xây mới')]);
const tripPanel=fold('Thám hiểm',[actionByText('Thám hiểm ngay'),actionByText('Dừng thám hiểm')]);
tripStatus=add(section,'small');statusLine.after(tripStatus);tripStatus.style.display='block';
const mapPanel=[...section.children].find(e=>e.tagName==='DETAILS'&&e.textContent.startsWith('Tìm đất'));
const settings=fold('Cài đặt và chẩn đoán',[runHelp,extra,debugBox]);
const rewardPanel=fold('Thưởng nhiệm vụ',[]);
const rewardKey=key+'.autoRewards';
const rewardLabel=add(rewardPanel,'label'),rewardAuto=add(rewardLabel,'input');
rewardAuto.type='checkbox';
rewardAuto.checked=sessionStorage.getItem(rewardKey)==='1';
rewardLabel.append(' Tự nhận nhiệm vụ thường và ngày');
add(rewardPanel,'br');
const rewardNow=add(rewardPanel,'button','Nhận ngay'),rewardStop=add(rewardPanel,'button','Dừng nhận');
const rewardInfo=add(rewardPanel,'div',rewardAuto.checked?'Đang chờ kiểm tra.':'Tự nhận đang tắt.');
add(rewardPanel,'small','Kiểm tra mỗi 10 phút khi rảnh. Chỉ nhận thưởng miễn phí có nút rõ ràng.');
let checkingRewards=false,rewardEpoch=0;
function stopRewards(){
 rewardAuto.checked=false;sessionStorage.removeItem(rewardKey);rewardEpoch++;
 rewardInfo.textContent='Đã dừng nhận thưởng.';
}
rewardStop.onclick=stopRewards;
rewardAuto.onchange=()=>{
 if(!rewardAuto.checked)return stopRewards();
 sessionStorage.setItem(rewardKey,'1');checkRewards(true);
};
rewardNow.onclick=()=>checkRewards(true);
const rewardRoots='#questDialog,#questWindow,#questOverview,#dailyQuests,#dailyRewards,.questDialog,.questWindow,.questOverview,.questList,.dailyQuests,.dailyRewards,.taskOverview,.taskList,[data-quest-id],[data-task-id]';
const rewardDialogs='dialog[open],[role=dialog],.dialog,.dialogWrapper,.modal';
function rewardVisible(e){
 return e.getClientRects().length&&getComputedStyle(e).visibility==='visible'&&!e.closest('[hidden],[aria-hidden=true],.disabled,[aria-disabled=true],:disabled,[inert]');
}
function rewardText(e){
 return clean(e.innerText||e.getAttribute('aria-label')||e.title||e.value||'').replace(/[!.]+$/,'').trim();
}
function overviewLabel(e){
 const name=rewardText(e).replace(/^[!\s]+|[!\s]+$/g,'').replace(/\s*\(\d+\)$/,'');
 return /^(tong quat nhiem vu|tong quan nhiem vu|quest overview|task overview|tasks overview)$/.test(name);
}
function overviewTrigger(){
 // The village sidebar can be a text tile with a delegated click handler.
 return [...document.querySelectorAll('span,div,h2,h3,h4,strong,b,button,a,[role=button]')].reverse().find(e=>
  e.childElementCount<6&&e.textContent.length<90&&
  !e.closest(rewardDialogs+',.shop,.premium,.gold,form,.chat,.message,.report,[data-price],[data-cost],a[href]:not([href^="#"])')&&
  overviewLabel(e)&&rewardVisible(e));
}
function questAlert(tile){
 const scopes=[...document.querySelectorAll('#questmaster,#questmasterButton,.questMaster,.questmaster,.questmasterButton,#sidebarBoxQuestmaster,[class*="questGiver" i]')];
 for(let n=tile,i=0;n&&i<4&&!n.matches('body,main,aside,#sidebarAfterContent');n=n.parentElement,i++)scopes.push(n);
 for(const scope of scopes){
  const marks=[scope,...scope.querySelectorAll('button,span,i,img,div,a,[role=button]')].reverse();
  for(const e of marks){
   if(!rewardVisible(e)||e.closest(rewardDialogs+',form,.shop,.premium,.gold,.message,.report,.chat,[data-cost],[data-price],a[href]:not([href^="#"])'))continue;
   const icon=[e.textContent,e.title,e.getAttribute('aria-label'),e.getAttribute('alt')].some(t=>t?.trim()==='!')||
    /exclamation|questAlert|questNotification|speechBubble|questBubble/i.test(e.id+' '+e.className)||
    ['::before','::after'].some(part=>getComputedStyle(e,part).content==='"!"');
   if(icon&&typeof e.click==='function')return e;
  }
 }
}
// Some task windows use plain text divs for the heading, tabs and buttons.
function villageTasksBox(root){
 const title=[...root.querySelectorAll('h1,h2,h3,h4,div,span,strong,[role=heading]')].find(e=>
  e.textContent.length<50&&clean(e.textContent)==='nhiem vu cua ban'&&rewardVisible(e));
 if(!title)return null;
 for(let box=title.parentElement;box&&box!==document.body;box=box.parentElement){
  const text=clean(box.textContent);
  if(text.includes('nhiem vu chung')&&text.includes('nhiem vu doi voi'))return root===document?box:root;
  if(box===root)break;
 }
 return null;
}
function rewardArea(){
 const dialogs=[...document.querySelectorAll(rewardDialogs)].filter(rewardVisible);
 const front=dialogs.filter(d=>!dialogs.some(x=>d!==x&&d.contains(x)));
 if(front.length>1)return false;
 const d=front[0];
 const tasksBox=villageTasksBox(d||document);
 if(tasksBox)return tasksBox;
 if(!d)return [...document.querySelectorAll(rewardRoots)].find(e=>rewardVisible(e)&&
  !overviewLabel(e)&&!e.matches('button,a,[role=button]')&&
  (!e.matches('#questOverview,.questOverview,.taskOverview')||!e.closest('#sidebarAfterContent,.sidebarBox,aside')||e.querySelector('.claimReward,.collectReward,[data-action="claimReward"]'))&&
  (e.matches('.questWindow,.questDialog,#questWindow,#questDialog')||e.querySelector('button,[role=button],.button,.claimReward,.collectReward,.rewardButton,[data-action="claimReward"],[role=tab]')))||null;
 const title=d.querySelector('h1,h2,h3,.title,.dialogTitle,[role=heading]');
 return d.matches(rewardRoots)||d.querySelector(rewardRoots)||title&&/^(tong quat nhiem vu|nhiem vu|phan thuong nhiem vu|daily quests?|quests?|task overview|tasks?|daily rewards?)\b/.test(rewardText(title))?d:false;
}
function rewardReady(){
 return !raidActive()&&valid()&&!wasLogin&&!document.hidden&&!opening&&!s.scanning&&!s.transfer&&!s.productionTask&&!s.resume&&!s.explore&&!s.tripPending&&
  (!s.tripAuto||s.tripAt>Date.now()+60000)&&(!s.run||s.buildWake>Date.now()+60000);
}
async function checkRewards(manual=false){
 if(checkingRewards||(!manual&&!rewardAuto.checked))return;
 const stamp=rewardKey+'.last';
 if(!manual&&Date.now()-Number(sessionStorage.getItem(stamp)||0)<600000)return;
 if(!rewardReady()||rewardArea()===false){
  rewardInfo.textContent='Chờ đúng làng, lịch rảnh và đóng cửa sổ khác.';return;
 }
 checkingRewards=true;rewardNow.disabled=true;
 const epoch=rewardEpoch,wait=ms=>new Promise(r=>setTimeout(r,ms));
 const eligible=()=>epoch===rewardEpoch&&rewardReady();
 const buttons=root=>[...root.querySelectorAll('button,[role=button],a,[role=tab],input[type=button],input[type=submit],#questmasterButton,.questmasterButton,#questmaster,.questMaster,.questButton,.dailyQuestButton,.claimReward,.collectReward,.rewardButton,.button,[data-action="claimReward"]')].filter(e=>
  rewardVisible(e)&&!e.closest('a[href]:not([href^="#"]),.premium,.gold,.shop,[data-price],[data-cost]')&&
  !e.querySelector('.gold,.goldIcon,.price,[data-price],[data-cost]')&&!/\b(gold|vang|buy|mua|premium|purchase)\b/.test(clean([e.title,e.getAttribute('aria-label'),e.className].join(' '))));
 const scanRewards=async lock=>{
  if(!lock||!eligible())return;
  let opened=false,count=0,found=false;
  const visited=new Set(),clicked=new WeakSet();
  let idle=0;
  rewardInfo.textContent='Đang kiểm tra nhiệm vụ…';
  for(let step=0;step<30&&eligible();step++){
   const area=rewardArea();
   if(area===false)break;
   if(!area&&!/^\/(resources|village|dorf[12]\.php)\/?$/.test(location.pathname))break;
   const choices=buttons(area||document);
   if(area&&clean(area.textContent).includes('nhiem vu cua ban')){
    const labels=[...area.querySelectorAll('span,div,strong,b,td,label')].filter(e=>!e.firstElementChild||clean(e.firstElementChild.textContent)!==clean(e.textContent));
    for(const e of labels){
     if(e.textContent.length>80||!rewardVisible(e))continue;
     const name=rewardText(e);
     if(!/^(thu thap|nhiem vu chung|nhiem vu doi voi .+)$/.test(name))continue;
     if(e.closest('a[href]:not([href^="#"]),.premium,.gold,.shop,.price,[data-price],[data-cost],.disabled,.locked,.claimed,[data-claimed=true],button,[role=button],.button')||
        e.querySelector('.gold,.price,.goldIcon,[data-price],[data-cost]')||
        /gold|premium|price|cost|mua|vang/.test(clean(e.className+' '+e.title))||
        choices.some(b=>e.contains(b)||b.contains(e)))continue;
     choices.push(e);
    }
   }
   if(!area&&!visited.has('overview')){
    const overview=overviewTrigger(),mark=questAlert(overview),tile=mark||overview;
    if(tile){
     visited.add('overview');visited.add(rewardText(tile));clicked.add(tile);
     rewardInfo.textContent=mark?'Đang bấm dấu ! của nhiệm vụ…':'Đang mở Tổng quát nhiệm vụ…';
     opened=true;tile.click();
     for(let i=0;i<20&&eligible()&&!rewardArea();i++)await wait(250);
     if(!eligible())return;
     if(!rewardArea()&&mark&&overview&&mark!==overview&&rewardVisible(overview)){
      overview.click();
      for(let i=0;i<20&&eligible()&&!rewardArea();i++)await wait(250);
      if(!eligible())return;
     }
     if(!rewardArea()){
      rewardInfo.textContent='Đã bấm Tổng quát nhiệm vụ nhưng chưa thấy bảng. Mở bảng bằng tay rồi bấm Nhận ngay.';
      return;
     }
     await wait(600);continue;
    }
   }
   if(area){
    found=true;
    const claim=choices.find(e=>/^(nhan|nhan ngay|nhan thuong|nhan phan thuong|nhan phan thuong ngay|nhan tat ca|nhan tat ca phan thuong|thu thap|thu thap phan thuong|lay phan thuong|claim|collect|claim all|collect all|(?:claim|collect)(?: all)? rewards?)$/.test(rewardText(e))&&
     !e.closest('.claimed,.locked,[data-claimed=true]')&&!/\b(confirm|spend|cost|price|xac nhan)\b/.test(clean(e.title+' '+e.className)));
    if(claim){
     if(clicked.has(claim)||count>=20||paidAction(claim))break;
     idle=0;
     const rewardTextSnapshot=rewardText(claim);
     const pendingLabels=choices.filter(e=>rewardText(e)===rewardTextSnapshot);
     const unchanged=()=>rewardVisible(claim)&&rewardText(claim)===rewardTextSnapshot&&
      pendingLabels.every(e=>rewardVisible(e)&&rewardText(e)===rewardTextSnapshot);
     rewardInfo.textContent='Đang bấm Thu thập · lượt '+(count+1);
     clicked.add(claim);claim.click();count++;
     for(let i=0;i<16&&eligible()&&unchanged();i++)await wait(250);
     await wait(450);
     if(eligible()&&!unchanged())clicked.delete(claim);
     if(eligible()&&unchanged()){
      rewardInfo.textContent='Đã bấm nhưng nút vẫn hiện sau 4 giây. Hãy kiểm tra lại trong game.';return;
     }
     continue;
    }
   }
   const next=choices.find(e=>{
    if(e.matches('[aria-selected=true],.active')||clicked.has(e))return false;
    const name=rewardText(e).replace(/\s*\(\d+\)$/,"");
    return !visited.has(name)&&(/^(nhiem vu (hang )?ngay|nhiem vu lang|nhiem vu doi voi .+|nhiem vu chung|nhiem vu the gioi|daily (quests?|tasks?|rewards?)|village tasks|world tasks)$/.test(name)||
     !area&&!visited.has('overview')&&(/^(tong quat nhiem vu|nhiem vu|quest overview|task overview|quests|tasks)$/.test(name)||e.matches('#questmasterButton,.questmasterButton')));
   });
   if(!next&&area&&!count&&idle++<6){await wait(400);continue}
   if(!next&&manual&&area&&!count){
    rewardInfo.textContent='Đã mở bảng nhưng chưa nhận diện được nút thưởng. Chọn nhiệm vụ có thưởng rồi bấm Nhận ngay.';
    sessionStorage.setItem(stamp,String(Date.now()));return;
   }
   if(!next&&opened&&area&&found){
    const close=buttons(area).find(e=>e.matches('.close,.dialogClose,[data-action=close]')||/^(dong|close)$/.test(rewardText(e)));
    if(close){close.click();opened=false;await wait(700);if(!rewardArea())continue}
   }
   if(!next)break;
   visited.add(rewardText(next).replace(/\s*\(\d+\)$/,""));clicked.add(next);
   if(!area)opened=true;
   idle=0;next.click();await wait(1600);
  }
  if(!eligible())return;
  const end=rewardArea();
  if(opened&&end){
   const close=buttons(end).find(e=>e.matches('.close,.dialogClose,[data-action=close]')||/^(dong|close)$/.test(rewardText(e)));
   close?.click();
  }
  sessionStorage.setItem(stamp,String(Date.now()));
  rewardInfo.textContent=count?'Đã bấm nhận '+count+' lần. Kiểm tra phần thưởng trong game.':found?'Chưa thấy nút nhận thưởng khả dụng.':'Mở Tổng quát nhiệm vụ hoặc Nhiệm vụ ngày rồi bấm Nhận ngay.';
 };
 try{
  if(navigator.locks)await navigator.locks.request('travian.rewards.'+account,{ifAvailable:true},lock=>lock?scanRewards(lock):void(rewardInfo.textContent='Tab khác đang kiểm tra.'));
  else await scanRewards(true);
 }catch(e){rewardInfo.textContent='Không kiểm tra được thưởng. '+e.message}
 finally{checkingRewards=false;rewardNow.disabled=false}
}
setInterval(()=>checkRewards(),15000);
setTimeout(()=>checkRewards(),3500);
section.append(upgradePanel,strategy,tripPanel,rewardPanel,mapPanel,syncPanel,settings,oasisPanel);
{
 const panel=add(section,'details');
 oasisPanel.before(panel);
 panel.dataset.secondary='1';
 add(panel,'summary','Raid');
 if(raidOnly){
  panel.dataset.raidOnly='1';
  add(panel,'div','Tab Raid riêng · Dừng raid tại đây. Giữ tab gốc mở để tiếp tục nâng cấp.');
 }else{
  const parallel=add(panel,'button','Mở Raid song song');
  parallel.onclick=()=>{
   if(!valid()||raidActive())return say('Kiểm tra làng và kết thúc lượt Raid hiện tại trước.');
   const id=crypto.randomUUID(),token=raidTabKey+'.'+id;
   localStorage.setItem(token,key);
   setTimeout(()=>localStorage.removeItem(token),120000);
   window.open('/building?id=16&tt=2#raid-'+id,'_blank','noopener');
   say('Giữ tab này để nâng cấp. Chỉ chạy một danh sách trong tab Raid riêng. Nếu không thấy tab mới, kiểm tra quyền mở cửa sổ.');
  };
 }
 function detectRace(){
  const f=document.querySelector('input[name=x]')?.form;
  if(f)for(const n of [1,2,3,6]){
   const base=(n-1)*10;
   if(f.querySelector('.u'+(base+1))&&f.querySelector('.u'+(base+4)))return n;
  }
  const ownUnits=[...document.querySelectorAll('#troops .unit,#sidebarBoxTroops .unit')];
  const races=new Set(ownUnits.map(el=>el.className.match(/\bu(\d+)\b/)?.[1]).filter(Boolean).map(n=>Math.ceil(n/10)));
  if(races.size===1&&[1,2,3,6].includes([...races][0]))return [...races][0];
  const slot=document.querySelector('.village1 [class*="tribe"],.village1[class*="tribe"],.buildingSlot[class*="tribe"]');
  return Number(slot?.className?.toString().match(/tribe([1236])\b/)?.[1]||localStorage.getItem(key+'.raidRace')||s.tribe);
 }
 const race=detectRace();
 if(race)localStorage.setItem(key+'.raidRace',race);
 if(![2,3].includes(race)){
  add(panel,'div','Mở Gửi lính để nhận diện Teutons hoặc Gauls.');
 }else{
 const gaul=race===3,base=gaul?20:10,spySlot=gaul?3:4;
 add(panel,'div',gaul?'Gauls':'Teutons');
 const help=add(panel,'details');add(help,'summary','Cách raid lần đầu');
 add(help,'div','1. Mở Binh trường → Gửi lính với biểu mẫu trống hoặc đã điền đúng dòng đầu. Nhập X|Y và số quân vào Danh sách gửi.');
 add(help,'div','2. Bấm Điền do thám để điền số trinh sát theo dòng đầu. Kiểm tra rồi tự gửi trong game.');
 add(help,'div','3. Mở báo cáo → Đọc báo cáo đang mở. Kiểm tra quân thủ, bẫy và đồng minh.');
 add(help,'div','4. Mở lại Gửi lính, chọn quân và số lượng. Điền dòng đầu để kiểm tra thủ công. Raid theo báo cáo sẽ tự gửi sau khi bạn xác nhận. Tự gửi danh sách không lọc theo báo cáo đã đọc.');
 const types=gaul?{1:['Phalanx',35,7],2:['Kiếm sĩ',45,6],4:['Sấm sét Theutates',75,19],5:['Kỵ sĩ Druidrider',35,16],6:['Haeduan',65,13]}:{1:['Chùy',60,7],2:['Giáo',40,7],3:['Rìu',50,6],5:['Paladin',110,10],6:['Kỵ sĩ Teuton',80,9]};
 const draftKey=key+(gaul?'.raidGaul42':'.raid37'),runKey=draftKey+'.run';
 const unit=add(add(panel,'label','Quân '),'select');
 for(const [id,[name]] of Object.entries(types))add(unit,'option',name).value=id;
 const qty=add(add(panel,'label',' Số quân mỗi lượt '),'input');
 qty.type='number';qty.min=1;qty.value=4;qty.style.width='60px';
 add(panel,'div','Danh sách gửi · mỗi dòng X|Y hoặc X|Y số_quân. Số riêng thay số mặc định.');
 const targets=add(panel,'textarea');targets.placeholder='12|-8\n15|6 10';targets.setAttribute('aria-label','Danh sách gửi');
 const preview=add(panel,'div');
 add(panel,'small','Mở Binh trường → Gửi quân. Chỉ nhập mục tiêu đã kiểm tra. Tự gửi một vòng, chờ ngẫu nhiên 2–200 giây mỗi lượt. Thám hiểm và nhận thưởng tự động sẽ chờ hết lượt raid.');
 add(panel,'br');
 const fillBtn=add(panel,'button','Điền dòng đầu'),scout=add(panel,'button','Điền do thám');
 const start=add(panel,'button','Tự gửi danh sách'),halt=add(panel,'button','Dừng raid');
 const status=add(panel,'div');status.style.color='#ffdf97';
 const log=add(panel,'div');
 const reportType=add(panel,'select');
 for(const [v,t] of [['raid','Báo cáo cướp'],['spy','Báo cáo do thám']])add(reportType,'option',t).value=v;
 add(panel,'div','X|Y tổng_tài_nguyên quân_gửi quân_chết · Không nhập khoảng cách. Báo cáo không tự gửi.');
 const reports=add(panel,'textarea');reports.placeholder='12|-8 240 4 0';reports.setAttribute('aria-label','Báo cáo');
 for(const t of [reports,targets]){t.rows=4;t.style.width='96%'}
 const result=add(panel,'div');
 for(const el of [preview,result,log])el.style.cssText='white-space:pre-line;max-height:145px;overflow:auto';
 const fields=[targets,qty,unit,reports,reportType];
 try{
  const draft=JSON.parse(localStorage.getItem(draftKey));
  if(draft)fields.forEach((el,i)=>el.value=draft[i]);
  else{
   const old=JSON.parse(localStorage.getItem(key+'.raid24'));
   if(old?.[0])reports.value=old[0].split('\n').map(l=>l.trim().split(/\s+/)).filter(a=>a.length===5&&a[0].includes('|')).map(([p,,n,r,k])=>[p,r,n,k].join(' ')).join('\n');
  }
 }catch{}
 function requireRaid(ok,msg){if(!ok)throw Error(msg)}
 function origin(){
  const xy=villageLabel().xy;
  if(xy)return xy.slice(1,3).map(n=>Number(n.replace('−','-')));
 }
 function parseRaid(text,report=false){
  const seen=new Set(),homeXY=origin();
  return text.replace(/[\u200e\u200f\u202a-\u202e]/g,'').replace(/−/g,'-').split('\n').flatMap((raw,i)=>{
   if(!raw.trim())return [];
   const err='Dòng '+(i+1)+' · ';
   const m=raw.trim().match(/^\(?\s*(-?\d{1,3})\s*[|,]\s*(-?\d{1,3})\s*\)?(?:\s+(.+))?$/);
   requireRaid(m&&Math.abs(+m[1])<=200&&Math.abs(+m[2])<=200,err+'Kiểm tra X|Y.');
   const x=+m[1],y=+m[2],id=x+'|'+y;
   requireRaid(!seen.has(id),err+'Trùng '+id);seen.add(id);
   const nums=m[3]?m[3].split(/\s+/):[];
   requireRaid((report?nums.length===3:nums.length<=1)&&nums.every(n=>/^\d{1,9}$/.test(n)),err+'Sai số cột hoặc số liệu.');
   const [loot,n,lost]=report?nums.map(Number):[0,Number(nums[0]??qty.value),0];
   requireRaid(Number.isSafeInteger(n)&&n>0&&n<=999999&&lost<=n,err+'Kiểm tra số quân.');
   const dist=homeXY&&Math.hypot(...homeXY.map((v,j)=>Math.abs((v-[x,y][j]+601)%401-200)));
   requireRaid(dist!==0,err+'Trùng làng xuất quân.');
   return [{x,y,id,n,loot,lost,dist}];
  });
 }
 const distance=p=>p.dist==null?'chưa đọc được tọa độ làng':p.dist.toFixed(2)+' ô';
 function refreshRaid(){
  const [name,cap,speed]=types[unit.value];
  try{
   const rows=parseRaid(targets.value);
   preview.textContent=rows.length?rows.map(p=>p.id+' · '+distance(p)+' · '+p.n+' '+name).join('\n')+'\nTổng '+rows.reduce((a,p)=>a+p.n,0)+' '+name:'';
  }catch(e){preview.textContent=e.message}
  result.replaceChildren();
  try{
   const spy=reportType.value==='spy';
   for(const p of parseRaid(reports.value,true)){
    const fill=p.loot/(cap*p.n);
    const next=p.lost||!p.loot||spy?0:fill>=.9?Math.ceil(p.n*1.25):fill<.5?Math.min(p.n,Math.max(2,Math.ceil(p.loot/(cap*.8)))):p.n;
    const row=add(result,'div',p.id+' · '+distance(p)+(p.dist?' · ~'+Math.ceil(p.dist*120/worldSpeed/(spy?(gaul?17:9):speed))+' phút khứ hồi':'')+' · ');
    if(next){
     add(row,'button','Thêm '+next+' '+name).onclick=()=>{
      try{
       if(parseRaid(targets.value).some(t=>t.id===p.id))throw Error('Đã có '+p.id);
       targets.value=(targets.value.trim()+'\n'+p.id+' '+next).trim();remember();
      }catch(e){status.textContent=e.message}
     };
    }else row.append(p.lost?'Có tổn thất · dừng':spy?p.loot+' TN nhìn thấy · kiểm tra quân thủ':'Bỏ qua');
   }
  }catch(e){result.textContent=e.message}
 }
 function remember(){localStorage.setItem(draftKey,JSON.stringify(fields.map(e=>e.value)));refreshRaid()}
 fields.forEach(el=>el.oninput=remember);refreshRaid();
 const visible=e=>e.getClientRects().length&&!e.disabled&&getComputedStyle(e).visibility!=='hidden';
 function unique(root,selector){
  const els=[...root.querySelectorAll(selector)].filter(visible);
  requireRaid(els.length===1,'Không xác định được '+selector+'. Mở Gửi quân trống.');
  return els[0];
 }
 function ready(){
  requireRaid(valid(),'Không xác minh được tài khoản hoặc làng xuất quân. Mở lại Binh trường của làng này.');
  requireRaid(!s.run,'Lịch xây đang chạy. Bấm Mở Raid song song rồi gửi ở tab mới.');
  requireRaid(!s.explore,'Tướng đang được kiểm tra. Chờ hoàn tất hoặc bấm Dừng thám hiểm.');
  requireRaid(!s.transfer,'Đang chuyển tài nguyên. Chờ hoàn tất trước khi raid.');
  requireRaid(!s.scanning,'Đang phân tích làng xuất quân. Chờ phân tích xong.');
  requireRaid(!checkingRewards,'Đang kiểm tra thưởng nhiệm vụ. Chờ hoàn tất trước khi raid.');
 }
 const troopInputs='input[name^="troop["],input[name^="t"],input[name=hero]';
 function raidChoice(f){
  const choices=[];
  for(const e of f.querySelectorAll('input[type=radio],select:not([multiple]) option,[role=radio],button[type=button][aria-pressed]')){
   const select=e.closest('select'),control=select||e;
   if(control.matches(':disabled')||e.matches(':disabled')||control.closest('[inert],[aria-disabled=true]'))continue;
   const radio=e.matches('input[type=radio]');
   const labels=[...(e.labels||[])].filter(l=>f.contains(l));
   const texts=[e.getAttribute('aria-label'),e.title,...labels.map(l=>l.textContent)];
   if(!radio)texts.push(e.textContent);
   else if(e.nextElementSibling?.matches('span,label')&&!e.nextElementSibling.querySelector('input')&&(!e.nextElementSibling.htmlFor||e.nextElementSibling.control===e))texts.push(e.nextElementSibling.textContent);
   const names=texts.map(clean).filter(Boolean);
   if(names.some(n=>/vien tro|ho tro|reinforc|tan cong thuong|normal attack|attack normal/.test(n)))continue;
   const labelled=names.some(n=>/^(?:(?:tan cong|attack)\s*[:(–—-]?\s*)?(?:cuop boc|raid)\)?$/.test(n));
   const coded=control.name==='c'&&e.value==='4';
   if(!labelled&&!coded)continue;
   if(control.name==='c'&&!['4','raid'].includes(e.value)&&!(labelled&&e.value==='on'))continue;
   if(!visible(control)&&!(radio&&(labels.some(visible)||coded||labelled)))continue;
   if(select){
    choices.push({pick(){select.value=e.value;for(const type of ['input','change'])select.dispatchEvent(new Event(type,{bubbles:true}))},ok:()=>e.isConnected&&e.selected});
   }else{
    if(!radio&&(!e.matches('button[type=button],div,span,li')||e.closest('a,button:not([type=button])')||e.querySelector('input,button')))continue;
    choices.push({pick:()=>e.click(),ok:()=>e.isConnected&&(radio?e.checked:e.getAttribute(e.hasAttribute('aria-pressed')?'aria-pressed':'aria-checked')==='true')});
   }
  }
  return choices.length===1?choices[0]:null;
 }
 function fillRaid(p,t,manualOnly=false){
  ready();
  const f=unique(document,'input[name=x]').form;
  requireRaid(f&&f.querySelector('.u'+(base+1))&&f.querySelector('.u'+(base+4)),'Chưa xác minh được biểu mẫu đúng bộ tộc.');
  const x=unique(f,'input[name=x]'),y=unique(f,'input[name=y]'),u=unique(f,'input[name=t'+t+'],input[name="troop[t'+t+']"]');
  const raid=raidChoice(f);
  const warning='Chưa xác minh được Cướp bóc. Hãy chọn thủ công và kiểm tra trước khi gửi.';
  const others=()=>[...f.querySelectorAll(troopInputs)].some(i=>i!==u&&/^(t\d+|troop\[t\d+\]|hero)$/.test(i.name)&&(['checkbox','radio'].includes(i.type)?i.checked:+i.value>0));
  const named=()=>!!f.querySelector('[name=dname]')?.value.trim();
  requireRaid(!others(),'Có thêm quân khác hoặc tướng. Kiểm tra lại Gửi lính.');
  requireRaid(!named(),'Hãy xóa tên làng để gửi theo tọa độ.');
  requireRaid([x,y].every((i,j)=>!i.value||+i.value===[p.x,p.y][j]),'Tọa độ đang điền khác '+p.id+'.');
  requireRaid(!u.value||+u.value===0||+u.value===p.n,'Số quân đang điền khác '+p.n+'.');
  const max=u.getAttribute('max')||u.dataset.max;
  requireRaid(!max||+max>=p.n,'Không đủ quân.');
  if(raid&&!raid.ok())raid.pick();
  requireRaid(manualOnly||raid?.ok(),warning);
  const values=[[x,p.x],[y,p.y],[u,p.n]];
  for(const [el,v] of values){if(el.value===String(v))continue;el.value=v;for(const ev of ['input','change'])el.dispatchEvent(new Event(ev,{bubbles:true}))}
  const verify=()=>requireRaid((manualOnly||raid?.ok())&&!others()&&!named()&&values.every(([i,v])=>i.isConnected&&i.value===String(v)&&i.checkValidity()),'Biểu mẫu thay đổi.');
  verify();return {f,verify,selected:raid?.ok()};
 }
 function manual(spy){
  try{
   const p=parseRaid(targets.value)[0];requireRaid(p,'Nhập tọa độ trước.');
   const {selected}=fillRaid(p,spy?spySlot:unit.value,true);
   status.textContent='Đã điền '+p.n+' '+(spy?'Do thám':types[unit.value][0])+' → '+p.id+'. Chưa gửi. '+(selected?'Đã chọn Cướp bóc.':'Bạn cần tự chọn Cướp bóc trước khi gửi.');
  }catch(e){status.textContent=e.message}
 }
 fillBtn.onclick=()=>manual(false);scout.onclick=()=>manual(true);
 let job=null,busy=false;
 const intelKey=key+'.raidIntel41',returnKey=draftKey+'.returns42';
 const intel=add(panel,'div');
 const readReport=add(intel,'button','Đọc báo cáo đang mở'),readReturns=add(intel,'button','Đọc Binh trường');
 const info=add(intel,'div'),returnInfo=add(intel,'div');
 for(const el of [info,returnInfo])el.style.cssText='white-space:pre-line;max-height:150px;overflow:auto';
 add(intel,'small','Chỉ xét báo cáo trong 60 phút có tài nguyên, không mất quân và toàn bộ quân thủ bằng 0. Kiểm tra bẫy, bảo hộ và đồng minh trước khi xác nhận.');
 add(intel,'div','Để trống danh sách để xét tất cả báo cáo đủ điều kiện. Mỗi báo cáo chỉ gửi một lần.');
 const safeStart=add(panel,'button','Raid theo báo cáo');
 const norm=e=>clean(e?.innerText||e?.textContent||'').replace(/[−–]/g,'-').replace(/[\u2066-\u2069]/g,'');
 const xyOf=text=>[...text.matchAll(/(-?\d{1,3})\s*\|\s*(-?\d{1,3})/g)].map(m=>+m[1]+'|'+ +m[2]);
 function stored(k,fallback){
  try{return JSON.parse(localStorage.getItem(k))??fallback}catch{return fallback}
 }
 function amount(v){
  const text=String(v).replace(/[.,\s\u200e\u200f]/g,'');
  return /^\d+$/.test(text)?Number(text):NaN;
 }
 function troopRows(root){
  return [...root.querySelectorAll('tr,[role=row],.units,.losses,.troopRow,.unitRow')].filter(visible).map(row=>{
   if(!row.cells&&row.querySelector('tr'))return null;
   const cells=[...(row.cells||row.children)];
   if(cells.length<11||cells.length>12)return null;
   const values=cells.length===11&&/^[0-9?]+$/.test(norm(cells[0]))?cells:cells.slice(1);
   const data=values.map(e=>amount(norm(e)));
   if(cells.slice(1).every(e=>!norm(e))&&row.querySelector('img,.unit,svg'))return null;
   data.el=row;return data;
  }).filter(Boolean);
 }
 function reportTime(box){
  const stamp=box.querySelector('time[datetime],[data-timestamp]');
  if(stamp?.dateTime&&/(Z|[+-]\d\d:\d\d)$/.test(stamp.dateTime))return Date.parse(stamp.dateTime);
  if(stamp?.dataset.timestamp&&/^\d{10}(\d{3})?$/.test(stamp.dataset.timestamp))return +stamp.dataset.timestamp*(stamp.dataset.timestamp.length===10?1000:1);
  const m=norm(box).match(/\b(\d{1,2})[./](\d{1,2})[./](\d{4}|\d{2})[,]?\s+(\d\d?):(\d\d):(\d\d)\b/);
  if(!m)return NaN;
  const date=new Date(+m[3]+(m[3].length===2?2000:0),+m[2]-1,+m[1],+m[4],+m[5],+m[6]);
  return date.getTime();
 }
 const fresh=r=>r&&r.at<=Date.now()&&Date.now()-r.at<=3600000;
 function showIntel(){
  const rows=Object.values(stored(intelKey,{})).sort((a,b)=>b.at-a.at);
  info.textContent=rows.map(r=>r.id+' · '+(r.block||(!fresh(r)?'Hết hạn':r.used?'Đã dùng':r.loot+' TN · đủ điều kiện'))).join('\n')||'Chưa đọc báo cáo.';
  const eta=stored(returnKey,[]).filter(r=>r.at>Date.now());
  returnInfo.textContent=eta.map(r=>r.name+' · '+r.n+' '+(types[r.t]?.[0]||'Do thám')+' · về '+new Date(r.at).toLocaleTimeString('vi-VN')).join('\n')||'Chưa có giờ quân về.';
 }
 function readBattle(){
  requireRaid(valid()&&origin(),'Chưa xác nhận được làng.');
  const roots=[...document.querySelectorAll('[id*=report i],[class*=report i],#reportWrapper,#report,.report,.reportView,.reportDetails,.dialog,.dialogWrapper,[role=dialog],#content,.contentPage,main')].filter(e=>visible(e)&&/quan tan cong|attacking troops/.test(norm(e))&&/quan phong thu|defending troops/.test(norm(e)));
  const fits=e=>/do tham|cuop boc|raid|scout/.test(norm(e).split(/quan tan cong|attacking troops/)[0]);
  let box=roots.find(fits);
  if(!box){
   for(let e=[...document.querySelectorAll('tr')].find(r=>visible(r)&&r.cells.length>=11);e&&e!==document.body;e=e.parentElement){
    if(fits(e)&&/quan phong thu|defending troops/.test(norm(e))&&/quan tan cong|attacking troops/.test(norm(e))){box=e;break}
   }
  }
  requireRaid(box,'Mở chi tiết một báo cáo do thám hoặc cướp bóc.');
  const text=norm(box).split(/thong ke|statistics/)[0],parts=text.split(/quan phong thu|defending troops/);
  const head=parts[0].split(/quan tan cong|attacking troops/);
  requireRaid(parts.length===2&&head.length===2&&/do tham|cuop boc|raid|scout/.test(head[0]),'Không rõ loại báo cáo.');
  const ids=new Set(xyOf(parts[1])),homeId=origin().join('|');
  const coords=xyOf(head[1]),ownName=clean(villageLabel().name).replace(/[`’]/g,"'");
  const from=head[1].replace(/[`’]/g,"'").split(/tu lang |from village /)[1];
  const own=coords.length?coords.every(c=>c===homeId):ownName&&from&&(from===ownName||from.startsWith(ownName+' ')&&/^(?:\d|linh\b|quan\b|troops\b)/.test(from.slice(ownName.length+1)));
  const rows=troopRows(box),attack=rows[0],loss=rows[1],def=rows[2];
  const titleCoords=xyOf(head[0]);
  if(loss&&def){
   const range=document.createRange();
   range.setStartAfter(loss.el);range.setEndBefore(def.el);
   const fragment=range.cloneContents();
   for(const a of fragment.querySelectorAll('a[href],[data-x][data-y],[title],[data-coordinates]')){
    const url=new URL(a.getAttribute('href')||'',location.href);
    if(url.origin!==location.origin)continue;
    const q=url.searchParams,x=a.dataset.x??q.get('x'),y=a.dataset.y??q.get('y');
    if(/^-?\d{1,3}$/.test(x)&&/^-?\d{1,3}$/.test(y))ids.add(+x+'|'+ +y);
    for(const pair of xyOf(clean(a.title||a.dataset.coordinates).replace(/−/g,'-')))ids.add(pair);
    const d=Number(q.get('d'));
    if(/^\/(karte\.php|map)$/.test(url.pathname)&&Number.isInteger(d)&&d>=1&&d<=401*401)ids.add(((d-1)%401-200)+'|'+(200-Math.floor((d-1)/401)));
   }
  }

  const id=[...ids][0];
  requireRaid(!id||!titleCoords.length||titleCoords.at(-1)===id,'Tiêu đề và đích khác nhau.');
  const data=stored(intelKey,{}),at=reportTime(box);
  const amounts=[...box.querySelectorAll('tr,div,li')].filter(e=>visible(e)&&/^(thuong|tai nguyen|bounty|resources|loot)\b/.test(norm(e))&&/\d/.test(norm(e))).filter((e,_,all)=>!all.some(other=>e!==other&&e.contains(other)));
  let loot=0;
  if(amounts.length===1){
   const line=norm(amounts[0]),bag=line.match(/([\d.,]+)\s*\/\s*[\d.,]+/);
   const numbers=line.match(/\d[\d.,]*/g)||[];
   if(bag)loot=amount(bag[1]);
   else if(numbers.length>=4)loot=numbers.slice(0,4).reduce((n,v)=>n+amount(v),0);
  }
  const sum=row=>row?.every(Number.isSafeInteger)?row.reduce((a,b)=>a+b,0):'?';
  const summary='Gửi '+sum(attack)+' · Mất '+sum(loss)+' · Thủ '+sum(def)+' · '+loot+' TN';
  if(ids.size!==1||ids.has(homeId)||!own)return summary+' · Chưa xác minh được tọa độ hai làng. Không tự gửi.';
  let block='';
  if(!Number.isFinite(at)||at>Date.now())block='Không rõ giờ báo cáo';
  else if(rows.length!==4||rows.some(row=>!row.every(Number.isSafeInteger))||!attack.some(Boolean)||attack.length!==loss.length)block='Thiếu dữ liệu quân';
  else if(loss.some(Boolean))block='Mất quân';
  else if(def.some(Boolean)||rows[3].some(Boolean))block='Có quân thủ hoặc giao tranh';
  else if(!loot)block='Không rõ tài nguyên hoặc trống';
  else if(/bi bat|bay sap|bao ho|dong minh|trapped|protection|allied/.test(text))block='Cần kiểm tra mục tiêu';
  const previous=data[id];
  if(previous&&previous.at>at)return 'Giữ báo cáo mới hơn của '+id;
  if(previous?.at===at&&previous.block)block=previous.block;
  data[id]={id,at:Number.isFinite(at)?at:0,loot,block,used:previous?.at===at&&!!previous.used};
  localStorage.setItem(intelKey,JSON.stringify(data));showIntel();
  return id+' · '+summary+(block?' · '+block:'');
 }
 function readRally(){
  requireRaid(valid()&&origin(),'Chưa xác nhận được làng.');
  const eta=[],homeId=origin().join('|');
  for(const table of document.querySelectorAll('table')){
   if(!visible(table))continue;
   const text=norm(table);
   const match=text.match(/(?:tro ve tu|tro lai tu|returning from|return from)\s+(.+?)(?=\s*\(?-?\d+\s*\||\s+linh\b|\s+troops\b|$)/);
   if(!match||text.match(/tro ve tu|tro lai tu|returning from|return from/g).length!==1||!xyOf(text).includes(homeId)||/tham hiem|adventure/.test(text))continue;
   const time=text.match(/\b(?:trong|in)\s*(\d{1,3}):([0-5]\d):([0-5]\d)/);
   if(!time)continue;
   const at=Date.now()+1000*(+time[1]*3600+ +time[2]*60+ +time[3]);
   const row=[...table.rows].find(r=>/^(linh|quan|troops|units)$/.test(norm(r.cells[0])));
   if(!row||row.cells.length!==12)continue;
   for(const t of [1,2,3,4,5,6]){
    const n=amount(norm(row.cells[t]));
    if(n>0)eta.push({at,n,t,name:match[1].slice(0,50)});
   }
  }
  requireRaid(eta.length,'Mở Binh trường → Tổng quát khi có quân trở về.');
  localStorage.setItem(returnKey,JSON.stringify(eta.sort((a,b)=>a.at-b.at)));showIntel();
  return 'Đã đọc '+eta.length+' nhóm quân trở về.';
 }
 for(const [button,fn] of [[readReport,readBattle],[readReturns,readRally]])button.onclick=()=>{
  try{status.textContent=fn()}catch(e){status.textContent=e.message}
 };
 showIntel();
 if(new URL(location.href).searchParams.get('tt')==='1')setTimeout(()=>{try{readRally()}catch{}},1800);
 function approved(p){
  const r=stored(intelKey,{})[p.id];
  return r?.id===p.id&&fresh(r)&&!r.block&&!r.used&&r.loot>0&&(!p.source||p.source===r.at);
 }
 function waitForTroops(p,t){
  const input=unique(document,'input[name=t'+t+'],input[name="troop[t'+t+']"]');
  const max=input.getAttribute('max')||input.dataset.max||input.closest('td')?.querySelector('.max,.available,a')?.textContent?.match(/\d[\d.,]*/)?.[0];
  let available=amount(max);
  requireRaid(Number.isSafeInteger(available),'Không đọc được số quân sẵn có.');
  if(available>=p.n)return false;
  for(const row of stored(returnKey,[])){
   if(row.t!==+t||row.at<=Date.now())continue;
   available+=row.n;
   if(available>=p.n){
    job.due=row.at+5000;transition('returning');return true;
   }
  }
  throw Error('Thiếu quân. Đọc lại Binh trường trước khi chạy.');
 }

 const write=()=>sessionStorage.setItem(runKey,JSON.stringify(job));
 function controls(){
  for(const e of [...fields,fillBtn,scout,start,safeStart,readReport,readReturns])e.disabled=!!job;
  halt.disabled=!job;result.inert=!!job;
  if(job)log.textContent=job.notes.join('\n');
 }
 function finish(msg){
  job=null;sessionStorage.removeItem(runKey);controls();status.textContent=msg;
 }
 halt.onclick=()=>finish('Đã dừng. Lệnh đã gửi vẫn có hiệu lực.');
 raidActive=()=>!!job;
 cancelRaid=()=>{if(job)halt.onclick()};
 const delay=()=>Date.now()+1000*(2+Math.floor(Math.random()*199));
 function transition(stage){
  job.stage=stage;job.at=Date.now();write();
 }
 function submit(f,final){
  const buttons=[...f.querySelectorAll('button,input[type=submit],input[type=button]')].filter(visible);
  const sendButtons=buttons.filter(b=>/^(gui|gui linh|gui quan|send|send troops|xac nhan|confirm)$/.test(clean(b.innerText||b.value)));
  const confirms=buttons.filter(b=>/^(xac nhan|confirm)$/.test(clean(b.innerText||b.value)));
  if(final)requireRaid(confirms.length===1,'Chưa thấy một nút Xác nhận duy nhất.');
  const btn=final?confirms[0]:sendButtons.length===1?sendButtons[0]:unique(f,'button[type=submit],input[type=submit],button#ok,button#troopSendForm');
  requireRaid(!paidAction(btn)&&!btn.closest('.gold,.premium,[data-cost]')&&!btn.querySelector('.gold,.price')&&!/gold|vang|mua|buy/.test(clean(btn.innerText||btn.value)),'Nút gửi không rõ.');
  requireRaid(new URL(f.action,location.href).origin===location.origin,'Sai máy chủ.');
  transition(final?'sent':'review');btn.click();
 }
 function confirmRaid(f,p,t){
  const text=norm(f);
  const matches=(name,v)=>f.querySelector('[name="'+name+'"]')?.value===String(v);
  const icon=f.querySelector('.u'+(base+Number(t)));
  const header=icon?.closest('tr');
  // table.rows spans thead and tbody, unlike nextElementSibling.
  const table=header?.closest('table');
  const rows=table?[...table.rows].slice(header.rowIndex+1).filter(visible):[];
  const troopLines=rows.filter(r=>/^(quan linh|linh|troops|units):?$/.test(norm(r.cells[0])));
  requireRaid(troopLines.length<=1,'Có nhiều dòng quân lính. Kiểm tra lại lệnh.');
  const row=troopLines[0]||rows[0];
  const prefix=document.createRange();
  prefix.selectNodeContents(f);
  if(header)prefix.setEndBefore(header.closest('table'));
  const targetText=header?clean(prefix.toString()).replace(/[−–]/g,'-').replace(/[\u2066-\u2069]/g,''):text;
  const target=targetText.match(/\b(?:muc tieu|target)\s*:\s*(.*?)(?=(?:nguoi choi|player)\s*:|$)/);
  const all=xyOf(text),home=origin()?.join('|');
  const source=header?xyOf(norm(header)):[];
  const dest=target?xyOf(target[1]):all;
  const fields=[...f.querySelectorAll('[name=x],[name=y]')];
  const hiddenTarget=matches('x',p.x)&&matches('y',p.y);
  requireRaid(fields.every(i=>i.value===String(p[i.name])),'Tọa độ ẩn khác mục tiêu.');
  requireRaid(source.every(id=>id===home)&&home!==p.id,'Không khớp làng xuất quân.');
  requireRaid((dest.length?dest.every(id=>id===p.id):!all.length&&hiddenTarget)&&
   all.every(id=>id===p.id||source.includes(id)),'Không khớp đích '+p.id+'.');
  const heading=norm(header?.closest('table')?.rows[header.rowIndex-1]);
  const raid=matches('c',4)||/\b(cuop boc|raid)\b/.test(text)||/\b(dang cuop|raiding)\b/.test(heading);
  requireRaid(raid&&!/vien tro|tiep vien|reinforcement|normal attack|tan cong:? (binh )?thuong|dang tan cong/.test(text)&&![...f.querySelectorAll('[name=c]')].some(i=>i.value!=='4'),'Không xác minh được Cướp bóc.');
  if(!header)requireRaid(![...f.querySelectorAll('tr')].some(r=>visible(r)&&/^(quan linh|linh|troops|units):?$/.test(norm(r.cells[0]))),'Không thấy cột '+types[t][0]+' ở bảng xác nhận.');
  if(header){
   requireRaid(row&&row.cells.length===header.cells.length,'Không ghép được dòng Quân lính với biểu tượng quân.');
   const slot=icon.closest('td,th')?.cellIndex;
   requireRaid(slot>0&&slot===Number(t)&&header.cells.length===12,'Không khớp cột '+types[t][0]+'.');
   for(const cell of [...row.cells].slice(1)){
    const raw=norm(cell),n=raw==='-'?0:amount(raw);
    const expected=cell.cellIndex===slot?p.n:0;
    requireRaid(Number.isSafeInteger(n)&&n===expected,'Cột quân '+cell.cellIndex+' cần '+expected+', đọc được '+(raw||'ô trống')+'.');
   }
  }
  const hidden=[...f.querySelectorAll(troopInputs)].filter(i=>/^(t\d+|troop\[t\d+\]|hero)$/.test(i.name)&&+i.value>0);
  const okHidden=hidden.length===1&&['t'+t,'troop[t'+t+']'].includes(hidden[0].name)&&+hidden[0].value===p.n;
  requireRaid(!hidden.length||okHidden,'Dữ liệu ẩn khác lệnh '+p.n+' '+types[t][0]+'.');
  requireRaid(header||okHidden,'Không đọc được biểu tượng '+types[t][0]+' hoặc số quân ẩn.');
  const name=heading.match(/(?:dang cuop|raiding)\s+(.+)$/)?.[1]||'';
  return {home,id:p.id,name:raidName(name),seconds:table?raidSeconds(table):null};
 }
 function raidSeconds(table){
  const m=norm(table).match(/\b(?:trong|in)\s*(\d{1,3}):([0-5]\d):([0-5]\d)\b/);
  return m?+m[1]*3600+ +m[2]*60+ +m[3]:null;
 }
 function raidName(s){
  return s.replace(/[`’]/g,"'").replace(/\s*\(?-?\d+\s*\|\s*-?\d+\)?$/,'').trim();
 }
 function outgoingMatch(p,t){
  const proof=job.proof;
  if(!proof||proof.id!==p.id||!proof.seconds||proof.home!==origin()?.join('|'))return false;
  const elapsed=(Date.now()-job.at)/1000;
  if(elapsed<0||elapsed>120)return false;
  const hits=[...document.querySelectorAll('table')].filter(table=>{
   if(!visible(table)||table.closest('form')?.querySelector('button#troopSendForm')||table.querySelector('table'))return false;
   const head=norm(table.rows[0]?.cells[1]);
   const target=head.match(/(?:^|\s)(?:cuop boc cua|cuop boc|raids|is raiding)\s+(.+)$/);
   if(!target||/tro ve tu|returning from|tro lai tu/.test(head))return false;
   const ids=xyOf(head);
   if(ids.length?!ids.every(id=>id===p.id):!proof.name||raidName(target[1])!==proof.name)return false;
   const row=[...table.rows].find(r=>/^(linh|quan linh|troops|units):?$/.test(norm(r.cells[0])));
   if(!row||row.cells.length!==12)return false;
   const icons=table.rows[row.rowIndex-1];
   if(!icons?.cells[+t]?.querySelector('.u'+(base+Number(t)))||!xyOf(norm(icons.cells[0])).includes(proof.home))return false;
   if(![...row.cells].slice(1).every((c,i)=>amount(norm(c))===(i+1===+t?p.n:0)))return false;
   const remaining=raidSeconds(table);
   return remaining!==null&&Math.abs(remaining+elapsed-proof.seconds)<=5;
  });
  return hits.length===1;
 }
 function raidSuccess(){return [...document.querySelectorAll('.success,.successMessage,.messageSuccess,.confirmation,[role=status]')].some(e=>visible(e)&&/da gui quan|quan da duoc gui|quan doi da duoc gui|troops (?:have been |were )?sent|troops successfully sent/.test(clean(e.innerText)))}
 async function step(){
  if(!job||busy||(!raidOnly&&document.hidden))return;
  busy=true;
  const run=job;
  try{
   ready();
   requireRaid(new URL(job.url).origin===location.origin&&['wait','review','sent','returning'].includes(job.stage),'Phiên raid không hợp lệ.');
   const p=job.rows[job.index],t=job.t;
   const title=(job.index+1)+'/'+job.rows.length+' · '+p.id+' · '+p.n+' '+types[t][0];
   if(job.safe&&job.stage!=='sent')requireRaid(approved(p),'Báo cáo đã đổi, hết hạn hoặc không còn phù hợp.');
   if(job.stage==='returning'){
    requireRaid(location.href===job.url&&job.safe,'Đã rời trang gửi quân.');
    status.textContent=title+' · Chờ quân về '+Math.max(0,Math.ceil((job.due-Date.now())/1000))+' giây';
    if(Date.now()<job.due)return;
    job.due=delay();transition('wait');location.assign(job.url);return;
   }
   requireRaid(Date.now()-job.at<300000,'Phiên raid hết hạn.');
   if(job.stage==='wait'){
    requireRaid(!raidSuccess(),'Còn thông báo gửi quân cũ.');
    const sec=Math.ceil((job.due-Date.now())/1000);
    status.textContent=title+' · Chờ '+Math.max(0,sec)+' giây';
    if(sec>0)return;
    requireRaid(location.href===job.url,'Đã rời trang gửi quân.');
    if(job.safe&&waitForTroops(p,t))return;
    const {f,verify}=fillRaid(p,t);
    await new Promise(r=>setTimeout(r,650));if(job!==run)return;
    ready();verify();submit(f,false);return;
   }
   status.textContent=title+(job.stage==='review'?' · Kiểm tra lệnh':' · Chờ game xác nhận');
   if(job.stage==='review')requireRaid(Date.now()-job.at<30000,'Quá 30 giây ở bước kiểm tra lệnh '+p.id+'.');
   const error=[...document.querySelectorAll('.error,.errorMessage,.messageError')].find(visible);
   requireRaid(!error,error?.innerText||'Game báo lỗi.');
   if(job.stage==='review'){
    const forms=[...document.forms].filter(f=>visible(f)&&!f.querySelector('input[name=x]:not([type=hidden])')&&f.querySelector('#troopSendForm,#ok,[name=checksum],.troop_details,[name=troops]'));
    if(!forms.length)return;
    requireRaid(forms.length===1,'Có nhiều biểu mẫu xác nhận.');
    job.proof=confirmRaid(forms[0],p,t);
    if(job.safe){
     const data=stored(intelKey,{});
     data[p.id].used=true;localStorage.setItem(intelKey,JSON.stringify(data));showIntel();
    }
    submit(forms[0],true);return;
   }
   const success=raidSuccess()||outgoingMatch(p,t);
   if(!success){
    requireRaid(Date.now()-job.at<30000,'Chưa xác minh được '+title+'. Kiểm tra Quân lính đang rời làng, tránh gửi trùng.');
    return;
   }
   delete job.proof;
   job.notes.push('✓ '+title);log.textContent=job.notes.join('\n');
   if(++job.index===job.rows.length)return finish('Đã gửi hết danh sách.');
   job.due=delay();transition('wait');location.assign(job.url);
  }catch(e){if(job===run)finish('Dừng · '+e.message)}
  finally{busy=false}
 }
 function launchRaids(safe){
  try{
   ready();
   let rows=parseRaid(targets.value);
   if(safe){
    const data=stored(intelKey,{});
    if(!rows.length)rows=parseRaid(Object.values(data).filter(approved).map(r=>r.id).join('\n'));
    rows=rows.filter(approved).map(p=>({...p,source:data[p.id].at}));
    requireRaid(rows.length,'Không có mỏ đủ điều kiện trong danh sách. Kiểm tra báo cáo.');
   }
   const losses=new Set(parseRaid(reports.value,true).filter(p=>p.lost).map(p=>p.id));
   requireRaid(!rows.some(p=>losses.has(p.id)),'Có mục tiêu mất quân. Trinh sát lại và cập nhật báo cáo trước.');
   requireRaid(rows.length&&origin(),'Nhập danh sách và mở làng có tọa độ.');
   unique(document,'input[name=x]');
   const url=new URL(location.href);
   requireRaid(!/action=|confirm=|checksum=|token=/i.test(url.search),'Mở trang Gửi quân ban đầu.');
   const t=unit.value;
   if(!confirm('Tự gửi Cướp bóc một vòng từ làng '+village()+'?\n'+rows.map(p=>p.id+' · '+p.n+' '+types[t][0]).join('\n')+'\nĐã kiểm tra quân thủ, đồng minh và bảo hộ?'))return;
   job={safe,rows,t,index:0,due:delay(),url:url.href,notes:[]};transition('wait');controls();step();
  }catch(e){status.textContent=e.message}
 };
 start.onclick=()=>launchRaids(false);safeStart.onclick=()=>launchRaids(true);
 try{job=JSON.parse(sessionStorage.getItem(runKey))}catch{}
 controls();if(job){panel.open=true;localStorage.setItem(key+'.open.'+panel.firstElementChild.textContent,'1')}
 setInterval(step,1000);
 }
}
for(const d of section.querySelectorAll(':scope > details')){
 if(d===oasisPanel||d.dataset.secondary)continue;
 const pref=key+'.open.'+d.firstElementChild.textContent;
 d.open=localStorage.getItem(pref)==='1'||(d===upgradePanel&&localStorage.getItem(pref)===null);
 d.ontoggle=()=>localStorage.setItem(pref,d.open?'1':'0');
}
if(raidOnly){
 const raidPanel=section.querySelector('[data-raid-only]');
 if(raidPanel){
  section.firstElementChild.textContent=server+' · Raid · 1.1.58';
  for(const child of section.children)if(child!==section.firstElementChild&&child!==collapse&&child!==raidPanel)child.style.setProperty('display','none','important');
  raidPanel.open=true;
 }
}
debugBox.addEventListener('toggle',()=>{if(debugBox.open)settings.open=true});
let rechecking=false;
function recheck(){
 if(rechecking)return;
 if(localStorage.getItem(pinKey)!==account){rechecking=true;pause(key);location.reload();return}
 if(loginPage()){loginGuard();return}
 if((uid()&&uid()!==account)||(did()&&did()!==home)||wasLogin&&valid()){
  rechecking=true;cancelStep();clearTimeout(loginTimer);location.reload();
 }
}
window.addEventListener('storage',e=>{if(e.key===pinKey)recheck()});
window.addEventListener('focus',recheck);
window.addEventListener('click',e=>{
 if(valid()||e.isTrusted||(!s.run&&!s.explore))return;
 if(loginPage()&&e.target.closest?.('form')?.querySelector('input[type=password]')&&localStorage.getItem(pinKey)===account)return;
 e.preventDefault();e.stopImmediatePropagation();recheck();
},true);
ui.addEventListener('click',e=>{
 if(!valid()&&e.target.textContent!=='Dừng'){
  e.preventDefault();e.stopImmediatePropagation();say('Chờ xác nhận đúng tài khoản và làng.');recheck();
 }
},true);
let identityTimer;
new MutationObserver(()=>{if(!identityTimer)identityTimer=setTimeout(()=>{identityTimer=0;recheck()},750)})
 .observe(document.body,{childList:true,subtree:true,attributes:true,attributeFilter:['data-current-player-id','data-current-village-id']});
// Standard x1 construction seconds and main-building modifiers from Travian Legends Knowledge Base.
const buildTimes={"1": [260, 616, 1185, 2096, 3555, 5888, 9621, 15593, 25150, 40440, 64904, 104046, 166675, 266880, 427208, 683733, 1094173, 1750877, 2801604, 4482766, 7172626, 11476402, 18362443, 29380110, 47008376], "2": [220, 552, 1083, 1933, 3292, 5468, 8950, 14520, 23432, 37691, 60506, 97010, 155416, 248865, 398385, 637616, 1020386, 1632818, 2612709, 4180535, 6689056, 10702689, 17124503, 27399406, 43839249], "3": [450, 920, 1672, 2875, 4800, 7880, 12808, 20694, 33310, 53496, 85795, 137472, 220155, 352448, 564117, 902788, 1444661, 2311658, 3698853, 5918365, 9469585, 15151536, 24242659, 38788454, 62061727], "4": [150, 440, 904, 1646, 2834, 4734, 7775, 12641, 20425, 32881, 52809, 84695, 135712, 217340, 347945, 556912, 891259, 1426214, 2282143, 3651630, 5842808, 9348693, 14958108, 23933174, 38293278], "5": [3000, 5700, 9750, 15825, 24937], "6": [2240, 4560, 8040, 13260, 21090], "7": [4080, 7320, 12180, 19470, 30405], "8": [1840, 3960, 7140, 11910, 19065], "9": [3680, 6720, 11280, 18120, 28380], "10": [2000, 2620, 3339, 4173, 5141, 6263, 7566, 9076, 10828, 12861, 15219, 17954, 21127, 24807, 29076, 34028, 39773, 46437, 54167, 63134], "11": [1600, 2156, 2800, 3549, 4416, 5423, 6591, 7946, 9517, 11340, 13454, 15907, 18752, 22053, 25881, 30322, 35474, 41450, 48382, 56423], "13": [2000, 2620, 3339, 4173, 5141, 6263, 7566, 9076, 10828, 12861, 15219, 17954, 21127, 24807, 29076, 34028, 39773, 46437, 54167, 63134], "14": [3500, 4360, 5357, 6514, 7857, 9414, 11220, 13315, 15746, 18565, 21836, 25630, 30031, 35136, 41057, 47927, 55895, 65138, 75861, 88298], "15": [2000, 2620, 3339, 4173, 5141, 6263, 7566, 9076, 10828, 12861, 15219, 17954, 21127, 24807, 29076, 34028, 39773, 46437, 54167, 63134], "16": [2000, 2620, 3339, 4173, 5141, 6263, 7566, 9076, 10828, 12861, 15219, 17954, 21127, 24807, 29076, 34028, 39773, 46437, 54167, 63134], "17": [1800, 2388, 3070, 3861, 4779, 5843, 7078, 8511, 10173, 12100, 14337, 16930, 19939, 23430, 27479, 32175, 37623, 43943, 51274, 59778], "18": [2000, 2620, 3339, 4173, 5141, 6263, 7566, 9076, 10828, 12861, 15219, 17954, 21127, 24807, 29076, 34028, 39773, 46437, 54167, 63134], "19": [2000, 2620, 3339, 4173, 5141, 6263, 7566, 9076, 10828, 12861, 15219, 17954, 21127, 24807, 29076, 34028, 39773, 46437, 54167, 63134], "20": [2200, 2852, 3608, 4485, 5503, 6683, 8053, 9641, 11484, 13622, 16101, 18977, 22314, 26184, 30674, 35881, 41923, 48930, 57059, 66489], "21": [3000, 3779, 4684, 5734, 6951, 8364, 10002, 11902, 14107, 16664, 19630, 23071, 27063, 31693, 37064, 43294, 50521, 58904, 68629, 79910], "22": [2000, 2620, 3339, 4173, 5141, 6263, 7566, 9076, 10828, 12861, 15219, 17954, 21127, 24807, 29076, 34028, 39773, 46437, 54167, 63134], "23": [300, 648, 1051, 1519, 2063, 2693, 3424, 4272, 5255, 6396], "24": [12500, 14799, 17467, 20562, 24152, 28317, 33148, 38751, 45252, 52792, 61539, 71685, 83455, 97108, 112945, 131316, 152627, 177347, 206023, 239287], "25": [2000, 2620, 3339, 4173, 5141, 6263, 7566, 9076, 10828, 12861, 15219, 17954, 21127, 24807, 29076, 34028, 39773, 46437, 54167, 63134], "26": [5000, 6100, 7375, 8856, 10573, 12564, 14875, 17555, 20664, 24270, 28453, 33306, 38935, 45464, 53039, 61825, 72017, 83840, 97554, 113463], "27": [8000, 9580, 11412, 13538, 16005, 18865, 22184, 26033, 30499, 35679, 41687, 48657, 56743, 66122, 77001, 89622, 104261, 121243, 140942, 163793], "28": [3000, 3779, 4684, 5734, 6951, 8364, 10002, 11902, 14107, 16664, 19630, 23071, 27063, 31693, 37064, 43294, 50521, 58904, 68629, 79910], "29": [2000, 2620, 3339, 4173, 5141, 6263, 7566, 9076, 10828, 12861, 15219, 17954, 21127, 24807, 29076, 34028, 39773, 46437, 54167, 63134], "30": [2200, 2852, 3608, 4485, 5503, 6683, 8053, 9641, 11484, 13622, 16101, 18977, 22314, 26184, 30674, 35881, 41923, 48930, 57059, 66489], "31": [2000, 2620, 3339, 4173, 5141, 6263, 7566, 9076, 10828, 12861, 15219, 17954, 21127, 24807, 29076, 34028, 39773, 46437, 54167, 63134], "32": [2000, 2620, 3339, 4173, 5141, 6263, 7566, 9076, 10828, 12861, 15219, 17954, 21127, 24807, 29076, 34028, 39773, 46437, 54167, 63134], "33": [2000, 2620, 3339, 4173, 5141, 6263, 7566, 9076, 10828, 12861, 15219, 17954, 21127, 24807, 29076, 34028, 39773, 46437, 54167, 63134], "34": [2200, 3152, 4256, 5537, 7023, 8747, 10746, 13066, 15756, 18877, 22498, 26697, 31569, 37220, 43775, 51379, 60200, 70432, 82301, 96070], "35": [8000, 9940, 12132, 14609, 17408, 20571, 24146, 28185, 32749, 37906, 43734, 50319, 57761, 66170, 75672, 86409, 98543, 112253, 127746, 145253], "36": [2000, 2320, 2691, 3121, 3621, 4200, 4872, 5652, 6556, 7605, 8822, 10234, 11872, 13771, 15975, 18531, 21496, 24935, 28925, 33553], "37": [2300, 2668, 3094, 3590, 4164, 4830, 5603, 6500, 7540, 8746, 10146, 11769, 13652, 15837, 18371, 21310, 24720, 28675, 33263, 38585], "38": [9000, 10740, 12758, 15099, 17815, 20966, 24620, 28860, 33777, 39482, 46099, 53775, 62679, 73007, 84989, 98887, 115009, 133711, 155404, 180569], "39": [7000, 8420, 10067, 11977, 14194, 16765, 19748, 23207, 27220, 31876, 37276, 43540, 50807, 59236, 69014, 80356, 93513, 108775, 126479, 147016], "40": [18000, 18852, 19715, 20591, 21480, 22380, 23294, 24220, 25159, 26111, 27077, 28056, 29049, 30055, 31076, 32111, 33161, 34225, 35304, 36398, 37508, 38633, 39774, 40931, 42104, 43293, 44499, 45722, 46963, 48220, 49495, 50788, 52099, 53429, 54777, 56143, 57529, 58935, 60360, 61805, 63270, 64756, 66263, 67790, 69339, 70910, 72503, 74118, 75756, 77416, 79100, 80807, 82539, 84294, 86074, 87880, 89710, 91566, 93448, 95356, 97291, 99253, 101243, 103260, 105306, 107380, 109483, 111616, 113779, 115972, 118195, 120450, 122736, 125055, 127405, 129789, 132206, 134657, 137142, 139662, 142217, 144808, 147436, 150100, 152801, 155541, 158318, 161135, 163990, 166886, 169823, 172800, 175820, 178881, 181985, 185133, 188325, 191562, 194843, 198171], "41": [2200, 3152, 4256, 5537, 7023, 8747, 10746, 13066, 15756, 18877, 22498, 26697, 31569, 37220, 43775, 51379, 60200, 70432, 82301, 96070], "42": [2000, 2620, 3339, 4173, 5141, 6263, 7566, 9076, 10828, 12861, 15219, 17954, 21127, 24807, 29076, 34028, 39773, 46437, 54167, 63134], "43": [2000, 2620, 3339, 4173, 5141, 6263, 7566, 9076, 10828, 12861, 15219, 17954, 21127, 24807, 29076, 34028, 39773, 46437, 54167, 63134], "44": [2500, 3200, 4011, 4953, 6046, 7313, 8784, 10489, 12468, 14762, 17425, 20513, 24095, 28250, 33070, 38661, 45147, 52671, 61398, 71522], "45": [2000, 2620, 3339, 4173, 5141, 6263, 7566, 9076, 10828, 12861, 15219, 17954, 21127, 24807, 29076, 34028, 39773, 46437, 54167, 63134], "46": [3000, 3779, 4684, 5734, 6951, 8364, 10002, 11902, 14107, 16664, 19630, 23071, 27063, 31693, 37064, 43294, 50521, 58904, 68629, 79910]};
const mainFactor=[5, 1.0, 0.964, 0.9292959999999999, 0.8958413439999999, 0.8635910556159999, 0.8325017776138239, 0.8025317136197262, 0.773640571929416, 0.7457895113399571, 0.7189410889317185, 0.6930592097301767, 0.6681090781798903, 0.6440571513654142, 0.6208710939162593, 0.598519734535274, 0.576973024092004, 0.5562019952246918, 0.5361787233966029, 0.5168762893543252, 0.4982687429375695];
const eta=add(section,'small');
eta.style.cssText='display:block;color:#ffdf97;white-space:pre-line';
identityLine.after(eta);
function mainLevel(){
 return Object.values(s.map||{}).find(x=>x?.gid===15)?.level??s.q.find(j=>gidOf(j)===15)?.level;
}
function secondsFor(j,main){
 const base=buildTimes[gidOf(j)]?.[Number(j.level)];
 return base?Math.round(base*(mainFactor[main]??1)/10)*10/worldSpeed:0;
}
function updateEta(){
 const now=Date.now();
 const finish=Math.max(s.buildFinish||0,s.etaFinish||0,(!s.buildUnknown&&!s.buildFinish&&s.buildWake)||0);
 if(wasLogin||(!s.q.length&&finish<=now)){eta.textContent='';return}
 let seconds=Math.max(0,(finish-now)/1000),unknown=0,random=0;
 const initial=mainLevel();
 let main=initial;
 if(s.etaMain&&finish>now)main=s.etaMain;
 for(const [i,j] of s.q.entries()){
  if(j.sent)continue;
  const time=secondsFor(j,main);
  if(!time)unknown++;
  seconds+=time;
  if(gidOf(j)===15)main=Number(j.level)+1;
  if(!s.fast){
   if(j.openAt)seconds+=Math.max(0,(j.openAt-now)/1000);
   else if(i||!s.resume||s.resume.id!==j.id){random++;seconds+=101}
  }
 }
 const mins=Math.round(seconds/60);
 const end=new Date(now+seconds*1000);
 const clock=end.toLocaleTimeString('vi-VN',{hour:'2-digit',minute:'2-digit',hour12:false});
 const day=end.toDateString()===new Date(now).toDateString()?'':' '+end.getDate()+'/'+(end.getMonth()+1);
 const margin=Math.ceil(random*99/60);
 const partial=unknown||s.buildUnknown;
 eta.textContent=(partial?'Tạm tính':s.run||!s.q.length?'Còn khoảng':'Nếu bắt đầu bây giờ')+' '+(mins>=60?Math.floor(mins/60)+' giờ ':'')+mins%60+' phút'+(margin?' (±'+margin+' phút do chờ)':'')+
  (partial?'\n'+(unknown?'Thiếu thời gian của '+unknown+' mục.':'Chưa rõ giờ xây xong.'):'\nDự kiến xong '+clock+day)+
  (initial==null?' · Tạm tính Nhà chính cấp 1':'');
 eta.title='Tính lần lượt theo thứ tự hàng chờ, tốc độ x'+worldSpeed+'. Khoảng ± chỉ tính chờ ngẫu nhiên 2–200 giây mỗi lượt. Chưa tính thiếu tài nguyên, gián đoạn hoặc đổi tốc độ.';
}
if(!wasLogin){
 const live=buildSeconds();
 if(live>0&&!s.clockRetry){s.etaFinish=Date.now()+live*1000}
}
refreshEta=updateEta;
setInterval(()=>{if(valid())updateEta()},30000);

if(!wasLogin){snapshot();captureTrainingCost();analyze()}
setTimeout(()=>{
 if(valid()&&village()!==s.owner){
  cancelStep();selectVillage();slots.clear();clearPick();render();resumeQueue();
 }
 snapshot();captureTrainingCost();analyze();
},1100);
if(!raidOnly&&!wasLogin&&s.scanning)setTimeout(()=>scanStep(),150);
save();
if(wasLogin){section.querySelector('ol').hidden=true;loginGuard()}
else{
 sessionStorage.removeItem(loginFlag);
 resumeQueue();
}
}
})();
