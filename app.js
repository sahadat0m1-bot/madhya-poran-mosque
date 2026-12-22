const $=s=>document.querySelector(s), M=$('#m');
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const bn=s=>String(s).replace(/\d/g,d=>'০১২৩৪৫৬৭৮৯'[d]);
const en=s=>String(s).replace(/[০-৯]/g,d=>'০১২৩৪৫৬৭৮৯'.indexOf(d)).replace(/[,\s]/g,'');
const tk=n=>'৳ '+bn(Math.round(n).toLocaleString('en-IN'));
const today=()=>new Date(Date.now()-new Date().getTimezoneOffset()*6e4).toISOString().slice(0,10);
const MONTHS=['2026-11','2026-12','2027-01','2027-02','2027-03','2027-04','2027-05','2027-06','2027-07','2027-08','2027-09','2027-10'];
const MN='জানুয়ারি ফেব্রুয়ারি মার্চ এপ্রিল মে জুন জুলাই আগস্ট সেপ্টেম্বর অক্টোবর নভেম্বর ডিসেম্বর'.split(' ');
const month=k=>MN[+k.slice(5)-1]+' '+bn(k.slice(0,4));
const empty=()=>({app:'poran-mosque',donors:[],payments:[],tx:[],notes:[],log:[],nextId:1,receipt:0,lastBackup:'',history:[],admins:[],meat:{season:'কুরবানীর মাংস বিতরণ',items:[]},meatOld:[],contacts:[['জাতীয় জরুরী সেবা','পুলিশ, ফায়ার সার্ভিস, অ্যাম্বুলেন্স','999'],['নারী ও শিশু নির্যাতন প্রতিরোধ হেল্পলাইন','','109'],['স্বাস্থ্য বাতায়ন','স্বাস্থ্য পরামর্শ','16263'],['ফায়ার সার্ভিস','অগ্নিকাণ্ড','16163'],['সরকারি তথ্য সেবা','','333'],['দুর্নীতি দমন কমিশন (দুদক)','','106'],['ইউনিয়ন পরিষদ / থানা','নম্বর যোগ করুন',''],['নিকটস্থ হাসপাতাল / ডাক্তার','নম্বর যোগ করুন','']].map(([title,note,number],i)=>({id:'c'+i,title,note,number})),
 info:{address:'মধ্য পরান, সুন্দরগঞ্জ, গাইবান্ধা',year:'১৯২০',people:[['ইমাম','ইমাম'],['মুয়াজ্জিন','মুয়াজ্জিন'],['কমিটি','সভাপতি'],['কমিটি','সহ-সভাপতি'],['কমিটি','সাধারণ সম্পাদক'],['কমিটি','কোষাধ্যক্ষ']].map(([group,role],i)=>({id:'p'+i,group,role,name:'',mobile:''}))},
 stages:['ভিত্তি (বেজ)','কলাম ও দেয়াল','ছাদ ঢালাই','পলেস্তারা','মেঝে ও টাইলস','দরজা ও জানালা','বিদ্যুৎ ও পানি','রং ও ফিনিশিং'].map((name,i)=>({name,p:0,now:i===0}))});
let S=empty(),DB;

const req=r=>new Promise((ok,no)=>{r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error)});
const FB_URL='https://modhoparanjamemosjid-default-rtdb.asia-southeast1.firebasedatabase.app/state.json';
const toArr=x=>Array.isArray(x)?x:(x&&typeof x==='object'?Object.values(x):[]);
function normState(raw){const e=empty(),d={...e,...(raw||{})};
  for(const k of ['donors','payments','tx','notes','log','history','admins','meatOld'])d[k]=toArr(d[k]);
  d.stages=toArr(d.stages).length?toArr(d.stages):e.stages;
  d.contacts=toArr(d.contacts).length?toArr(d.contacts):e.contacts;
  const m=d.meat&&typeof d.meat==='object'?d.meat:e.meat;
  d.meat={season:m.season||e.meat.season,items:toArr(m.items)};
  const inf=d.info&&typeof d.info==='object'?d.info:e.info;
  d.info={address:inf.address||e.info.address,year:inf.year||e.info.year,people:toArr(inf.people).length?toArr(inf.people):e.info.people};
  return d}
function idbPut(val){return new Promise(ok=>{if(!DB)return ok();const t=DB.transaction('s','readwrite');t.objectStore('s').put(val,'state');t.oncomplete=ok;t.onabort=()=>ok()})}
async function fbPush(val){try{const r=await fetch(FB_URL,{method:'PUT',headers:{'Content-Type':'application/json'},body:JSON.stringify(val)});if(!r.ok)throw Error(r.status)}catch(err){console.warn('Firebase sync push failed:',err)}}
async function fbPull(){try{const r=await fetch(FB_URL,{cache:'no-store'});if(!r.ok)return null;const d=await r.json();return d&&typeof d==='object'?d:null}catch(err){console.warn('Firebase sync pull failed:',err);return null}}
let fbSrc=null,fbLastJson='';
window.syncNow=async()=>{const remote=await fbPull();if(remote&&remote.app==='poran-mosque'){const next=normState(remote);fbLastJson=JSON.stringify(next);S=next;await idbPut(S);route()}};
function fbListen(){if(typeof EventSource==='undefined'||fbSrc)return;
  try{fbSrc=new EventSource(FB_URL);
    fbSrc.addEventListener('put',async e=>{try{const msg=JSON.parse(e.data);if(!msg||!msg.data||typeof msg.data!=='object')return;
      const fresh=msg.path==='/'?msg.data:await fbPull();
      if(fresh&&fresh.app==='poran-mosque'){const next=normState(fresh);const js=JSON.stringify(next);if(js===fbLastJson)return;fbLastJson=js;S=next;await idbPut(S);
        const ae=document.activeElement;if(!ae||!/^(INPUT|TEXTAREA|SELECT)$/.test(ae.tagName))route()}}catch(_){}});
    fbSrc.onerror=()=>{try{fbSrc.close()}catch(_){}fbSrc=null;setTimeout(fbListen,10000)};
  }catch(_){}}
async function load(){const o=indexedDB.open('mosque',1);o.onupgradeneeded=()=>o.result.createObjectStore('s');DB=await req(o);
  S=normState(await req(DB.transaction('s').objectStore('s').get('state')));navigator.storage?.persist?.();
  const remote=await fbPull();
  if(remote&&remote.app==='poran-mosque'){S=normState(remote);fbLastJson=JSON.stringify(S);await idbPut(S)}
  else if(remote===null&&(S.donors.length||S.payments.length||S.tx.length||S.admins.length)){fbLastJson=JSON.stringify(S);await fbPush(S)}
  fbListen()}
async function save(what){if(what)S.log.push({at:new Date().toISOString(),what,by:ADMIN});
  S.updatedAt=new Date().toISOString();fbLastJson=JSON.stringify(S);
  await new Promise(ok=>{const t=DB.transaction('s','readwrite');t.objectStore('s').put(S,'state');t.oncomplete=ok;t.onabort=()=>alert('সংরক্ষণ হয়নি! ফোনের জায়গা দেখুন।')});
  await fbPush(S)}

const KINDS=['কিস্তি','সাধারণ অনুদান','বিশেষ অনুদান','নাম প্রকাশে অনিচ্ছুক অনুদান'];
const kindOf=p=>p.type||KINDS[0];
const nameOf=p=>p.name||S.donors.find(d=>d.id===p.donor)?.name||'';
let ADMIN='',tries=0;
const isAdmin=()=>!S.admins.length||!!ADMIN, PUBLIC=['','home','money','work','appeal','login','donors','donor','receipts','receipt','meat','contact','info'];
async function hashPw(pw,salt){const k=await crypto.subtle.importKey('raw',new TextEncoder().encode(pw),'PBKDF2',false,['deriveBits']);
 return [...new Uint8Array(await crypto.subtle.deriveBits({name:'PBKDF2',hash:'SHA-256',salt:new TextEncoder().encode(salt),iterations:150000},k,256))].map(b=>b.toString(16).padStart(2,'0')).join('')}
const live=a=>a.filter(x=>!x.void), sum=a=>a.reduce((t,x)=>t+x.amount,0);
const paid=d=>sum(live(S.payments).filter(p=>p.donor===d.id&&kindOf(p)===KINDS[0]));
const due=d=>Math.max((d.pledge||0)-paid(d),0);
function num(v,blank){v=en(v);if(v===''&&blank)return null;if(!/^\d+$/.test(v))throw Error('টাকার ঘরে শুধু সংখ্যা লিখুন');return +v}

const field=(l,n,v='',x='')=>`<label>${l}<input name="${n}" value="${esc(v)}" ${x}></label>`;
const select=(l,n,opts,v)=>`<label>${l}<select name="${n}">${opts.map(o=>{const[k,t]=Array.isArray(o)?o:[o,o];return`<option value="${esc(k)}" ${k===v?'selected':''}>${esc(t)}</option>`}).join('')}</select></label>`;
function form(sel,fn){$(sel).onsubmit=async e=>{e.preventDefault();const b=e.target.querySelector('button');b.disabled=true;
  try{await fn(Object.fromEntries(new FormData(e.target)))}catch(x){alert(x.message)}b.disabled=false}}
const METHODS=['হাতে হাতে','বিকাশ','নগদ (Nagad)','ব্যাংক','অন্যান্য'];

const V={};
const ICON={cal:'M4 6h16v14H4zM4 10h16M8 3v5M16 3v5M8 14h3',down:'M12 4v14M6 12l6 6 6-6',up:'M12 20V6M6 12l6-6 6 6',dl:'M12 4v11M7 11l5 5 5-5M5 20h14',phone:'M6.6 3h3l1.5 4.5-2 1.5a12 12 0 006 6l1.5-2L21 14.5v3a3 3 0 01-3.3 3A17 17 0 013.5 6.3 3 3 0 016.6 3zM15 3a6 6 0 016 6M15 7a2 2 0 012 2',mosque:'M3 21v-8h18v8M6 13a6 6 0 0112 0M12 7V3M10.500 4.500h3M3 21h18',gift:'M4 10h16v10H4zM3 7h18v3H3zM12 7v13M12 7C10 3 6 4 7.500 7M12 7c2-4 6-3 4.500 0',home:'M3 11l9-8 9 8M5 10v10h5v-6h4v6h5V10',plus:'M12 5v14M5 12h14',users:'M9 11a4 4 0 100-8 4 4 0 000 8zM2 21c0-4 3-6 7-6s7 2 7 6M17 4a4 4 0 010 7M18 15c2.5.5 4 2.5 4 6',
 receipt:'M6 3h12v18l-3-2-3 2-3-2-3 2zM9 8h6M9 12h6',money:'M3 7h18v12H3zM3 7l13-4v4M16 13h2',work:'M4 21V9l8-5 8 5v12M9 21v-6h6v6',save:'M12 3v12M7 10l5 5 5-5M4 21h16'};
const icon=n=>`<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${ICON[n]}"/></svg>`;
const pct=(a,b)=>b?Math.min(100,Math.round(a*100/b)):0;
const bar=p=>`<div class="bar"><i style="width:${p}%"></i></div>`;

// সহিহ হাদিসের ভাবার্থ, সূত্রসহ। প্রতিদিন একটি করে বদলায়।
const HADITH=[['যে ব্যক্তি আল্লাহর সন্তুষ্টির জন্য মসজিদ নির্মাণ করে, আল্লাহ তার জন্য জান্নাতে অনুরূপ ঘর নির্মাণ করেন।','সহিহ বুখারি ৪৫০, সহিহ মুসলিম ৫৩৩'],
 ['মানুষ মারা গেলে তার আমল বন্ধ হয়ে যায়, তিনটি ছাড়া: সদকায়ে জারিয়া, উপকারী জ্ঞান এবং নেক সন্তান যে তার জন্য দোয়া করে।','সহিহ মুসলিম ১৬৩১'],
 ['দান করলে সম্পদ কমে না।','সহিহ মুসলিম ২৫৮৮'],
 ['আল্লাহর কাছে সবচেয়ে প্রিয় জায়গা হলো মসজিদ।','সহিহ মুসলিম ৬৭১'],
 ['অর্ধেক খেজুর দান করে হলেও জাহান্নামের আগুন থেকে বাঁচো।','সহিহ বুখারি ও মুসলিম'],
 ['আল্লাহর কাছে সবচেয়ে প্রিয় আমল তা-ই, যা নিয়মিত করা হয়, অল্প হলেও।','সহিহ বুখারি']];
function showHadith(step){hadith=(hadith+step)%HADITH.length;const h=$('#hd');if(!h)return;h.querySelector('q').textContent=HADITH[hadith][0];h.querySelector('cite').textContent=HADITH[hadith][1]}
setInterval(()=>showHadith(1),10000);
let hadith=Math.floor(Date.now()/864e5)%HADITH.length;
// সূর্যের অবস্থান থেকে নামাজের সময় (ঘণ্টায়, বাংলাদেশ সময় UTC+6)
function prayerTimes(y,m,d,lat,lng,{fajr=18,isha=18,asr=2}={}){
 const R=Math.PI/180,sin=a=>Math.sin(a*R),cos=a=>Math.cos(a*R),tan=a=>Math.tan(a*R),fix=(a,n)=>((a%n)+n)%n;
 const jd=Date.UTC(y,m-1,d)/864e5+2440587.5-lng/360;
 const sun=h=>{const D=jd+h/24-2451545,g=fix(357.529+.98560028*D,360),q=fix(280.459+.98564736*D,360),L=fix(q+1.915*sin(g)+.02*sin(2*g),360),e=23.439-3.6e-7*D;
  return{dec:Math.asin(sin(e)*sin(L))/R,eq:q/15-fix(Math.atan2(cos(e)*sin(L),cos(L))/R/15,24)}};
 const noon=h=>fix(12-sun(h).eq,24);
 const at=(angle,h,before)=>{const{dec}=sun(h),t=Math.acos((-sin(angle)-sin(dec)*sin(lat))/(cos(dec)*cos(lat)))/R/15;return noon(h)+(before?-t:t)};
 const asrAt=h=>at(-Math.atan(1/(asr+tan(Math.abs(lat-sun(h).dec))))/R,h);
 const z=6-lng/15;
 return[at(fajr,5,true),at(.833,6,true),noon(12),asrAt(15),at(.833,18),at(isha,19)].map(t=>t+z)}

const PN=['ফজর','সূর্যোদয়','যোহর','আছর','মাগরিব','এশা'];
// জেলা শহরের আনুমানিক অবস্থান (অক্ষাংশ, দ্রাঘিমাংশ)
const PLACES=Object.fromEntries(`সুন্দরগঞ্জ 25.56 89.52|ঢাকা 23.81 90.41|গাইবান্ধা 25.33 89.53|রংপুর 25.74 89.28|বগুড়া 24.85 89.37|দিনাজপুর 25.63 88.64|কুড়িগ্রাম 25.81 89.64|লালমনিরহাট 25.92 89.45|নীলফামারী 25.93 88.86|পঞ্চগড় 26.33 88.55|ঠাকুরগাঁও 26.03 88.46|জয়পুরহাট 25.10 89.02|নওগাঁ 24.80 88.94|রাজশাহী 24.37 88.60|নাটোর 24.41 88.99|চাঁপাইনবাবগঞ্জ 24.60 88.27|পাবনা 24.01 89.23|সিরাজগঞ্জ 24.45 89.70|ময়মনসিংহ 24.75 90.40|জামালপুর 24.94 89.94|শেরপুর 25.02 90.01|নেত্রকোনা 24.88 90.73|কিশোরগঞ্জ 24.43 90.78|টাঙ্গাইল 24.25 89.92|গাজীপুর 24.00 90.42|নরসিংদী 23.92 90.72|নারায়ণগঞ্জ 23.62 90.50|মুন্সিগঞ্জ 23.54 90.53|মানিকগঞ্জ 23.86 90.00|ফরিদপুর 23.61 89.84|রাজবাড়ী 23.76 89.64|গোপালগঞ্জ 23.01 89.83|মাদারীপুর 23.16 90.19|শরীয়তপুর 23.24 90.43|সিলেট 24.89 91.87|সুনামগঞ্জ 25.07 91.40|হবিগঞ্জ 24.38 91.42|মৌলভীবাজার 24.48 91.78|চট্টগ্রাম 22.36 91.78|কক্সবাজার 21.43 92.01|কুমিল্লা 23.46 91.18|ব্রাহ্মণবাড়িয়া 23.96 91.11|চাঁদপুর 23.23 90.67|ফেনী 23.02 91.40|নোয়াখালী 22.87 91.10|লক্ষ্মীপুর 22.94 90.83|খাগড়াছড়ি 23.12 91.98|রাঙ্গামাটি 22.65 92.18|বান্দরবান 22.20 92.22|খুলনা 22.85 89.54|যশোর 23.17 89.21|সাতক্ষীরা 22.72 89.07|বাগেরহাট 22.66 89.79|নড়াইল 23.17 89.50|মাগুরা 23.49 89.42|ঝিনাইদহ 23.54 89.17|কুষ্টিয়া 23.90 89.12|চুয়াডাঙ্গা 23.64 88.84|মেহেরপুর 23.76 88.63|বরিশাল 22.70 90.37|পটুয়াখালী 22.36 90.33|ভোলা 22.69 90.65|পিরোজপুর 22.58 89.97|ঝালকাঠি 22.64 90.20|বরগুনা 22.15 90.13`.split('|').map(x=>{const[n,a,o]=x.split(' ');return[n,[+a,+o]]}));
const METHOD={mwl:['মুসলিম ওয়ার্ল্ড লীগ',18,17],karachi:['করাচি',18,18],egypt:['মিশর',19.5,17.5],isna:['উত্তর আমেরিকা (ISNA)',15,15]};
const store={get(k,d){try{return JSON.parse(localStorage.getItem(k))??d}catch{return d}},set(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch{}}};
let PR=store.get('pray',{place:'সুন্দরগঞ্জ',at:null,method:'mwl',asr:2});
const coords=()=>PR.at||PLACES[PR.place]||PLACES['সুন্দরগঞ্জ'];
function prayerState(ms){const local=new Date(ms+6*36e5),h=local.getUTCHours()+local.getUTCMinutes()/60+local.getUTCSeconds()/3600,[,fajr,isha]=METHOD[PR.method];
 const day=o=>{const d=new Date(+local+o*864e5);return prayerTimes(d.getUTCFullYear(),d.getUTCMonth()+1,d.getUTCDate(),...coords(),{fajr,isha,asr:PR.asr}).map(t=>Math.round(t*60)/60)};
 const t=day(0);let i=t.findIndex((x,k)=>k!==1&&x>h),left,tomorrow=i<0;
 if(tomorrow){i=0;left=24-h+day(1)[0]}else left=t[i]-h;return{t,i,left,h,local,tomorrow}}
const clock=x=>{const n=Math.round(x*60);return bn((Math.floor(n/60)%12||12)+':'+String(n%60).padStart(2,'0'))};
// বাংলাদেশের সংশোধিত বাংলা পঞ্জিকা: ১ বৈশাখ = ১৪ এপ্রিল
function bangla(local){const y=local.getUTCFullYear(),t=Date.UTC(y,local.getUTCMonth(),local.getUTCDate()),sy=t>=Date.UTC(y,3,14)?y:y-1;
 const leap=new Date(Date.UTC(sy+1,1,29)).getUTCMonth()===1,len=[31,31,31,31,31,31,30,30,30,30,leap?30:29,30];
 let d=(t-Date.UTC(sy,3,14))/864e5,m=0;while(d>=len[m])d-=len[m++];
 return`${bn(d+1)} ${'বৈশাখ জ্যৈষ্ঠ আষাঢ় শ্রাবণ ভাদ্র আশ্বিন কার্তিক অগ্রহায়ণ পৌষ মাঘ ফাল্গুন চৈত্র'.split(' ')[m]}, ${bn(sy-593)} বঙ্গাব্দ`}
function hijri(local){try{const p=Object.fromEntries(new Intl.DateTimeFormat('en-u-ca-islamic-umalqura',{day:'numeric',month:'numeric',year:'numeric',timeZone:'UTC'}).formatToParts(new Date(+local-864e5)).map(x=>[x.type,x.value]));
 return`${bn(p.day)} ${['মুহাররম','সফর','রবিউল আউয়াল','রবিউস সানি','জমাদিউল আউয়াল','জমাদিউস সানি','রজব','শাবান','রমজান','শাওয়াল','জিলকদ','জিলহজ'][p.month-1]}, ${bn(parseInt(p.year))} হিজরি`}catch{return''}}
const ic=d=>`<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg>`;
const MOON='M15 4a8 8 0 1 0 5 13A7 7 0 0 1 15 4z';
const WI=[MOON+'M19 4v3M17.5 5.5h3','M2 19h20M6 19a6 6 0 0 1 12 0M12 6v3M5 10l2 2M19 10l-2 2','M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8zM12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M19 5l-2 2M7 17l-2 2',
 'M8 19h10a4 4 0 0 0 0-8 6 6 0 0 0-11 2 3 3 0 0 0 1 6zM15 3v2M21 6l-1.5 1.5M9 6l1.5 1.5',MOON,MOON+'M18 6l.8 1.7 1.7.8-1.7.8L18 11l-.8-1.7-1.7-.8 1.7-.8z'];
const prayerHTML=()=>`<h2>আজকের নামাজের সময়</h2><section class="card pray">
 <div class="loc"><input id="pl" list="places" value="${esc(PR.at?'আমার অবস্থান':PR.place)}" aria-label="লোকেশন"><datalist id="places">${Object.keys(PLACES).map(n=>`<option value="${n}">`).join('')}</datalist><button id="gps" type="button" aria-label="আমার অবস্থান নিন">${ic('M12 7a5 5 0 1 0 0 10 5 5 0 0 0 0-10zM12 2v4M12 18v4M2 12h4M18 12h4')}</button></div>
 <div id="dates"></div><div class="now" id="now"></div><div id="next"></div><div class="fast" id="fast"></div><div class="waqt" id="waqt"></div>
 <div class="opts"><select id="mt" aria-label="হিসাবের পদ্ধতি">${Object.entries(METHOD).map(([k,v])=>`<option value="${k}" ${k===PR.method?'selected':''}>${v[0]}</option>`).join('')}</select><select id="as" aria-label="আছরের মত"><option value="2">আছর: হানাফি</option><option value="1" ${PR.asr===1?'selected':''}>আছর: শাফেয়ী</option></select></div>
 <small id="ang"></small><small>সময়গুলো স্বয়ংক্রিয় হিসাব, ১-২ মিনিট কমবেশি হতে পারে। হিজরি তারিখ চাঁদ দেখার ওপর নির্ভরশীল।</small></section>`;
function drawPrayer(){if(!$('#waqt'))return;const{t,i,left,h,local,tomorrow}=prayerState(Date.now()),s=Math.max(0,Math.floor(left*3600)),H=local.getUTCHours(),two=n=>String(n).padStart(2,'0');
 $('#dates').innerHTML=`${local.toLocaleDateString('bn-BD',{weekday:'long',timeZone:'UTC'})}, ${bangla(local)}<br>${local.toLocaleDateString('en-US',{weekday:'long',month:'long',day:'numeric',year:'numeric',timeZone:'UTC'})}<em>${hijri(local)}</em>`;
 $('#now').innerHTML=bn(`${H%12||12}:${two(local.getUTCMinutes())}:${two(local.getUTCSeconds())}`)+` <span>${H<12?'AM':'PM'}</span>`;
 const part=t[i]<4?'রাত':t[i]<6?'ভোর':t[i]<12?'সকাল':t[i]<14.5?'দুপুর':t[i]<18?'বিকাল':t[i]<20?'সন্ধ্যা':'রাত';
 $('#next').innerHTML=`পরবর্তী: <b>${PN[i]}</b> · ${part} ${clock(t[i])}<span class="left">${bn(Math.floor(s/3600))} ঘণ্টা ${bn(Math.floor(s/60)%60)} মিনিট ${bn(s%60)} সেকেন্ড বাকি</span>`;
 $('#fast').innerHTML=`<span>${ic('M7 3v18M4 3v5a3 3 0 0 0 6 0V3M17 21V3c-3 2-4 6-3 10h3')} সাহরী ${clock(t[0])}</span><span>${ic('M3 12h18a9 8 0 0 1-18 0zM8 8c0-2 2-2 2-4M14 8c0-2 2-2 2-4')} ইফতার ${clock(t[4])}</span>`;
 $('#waqt').innerHTML=t.map((x,k)=>`<div class="${k===i?'on':!tomorrow&&x<=h?'past':''}">${ic(WI[k])}<span>${PN[k]}</span><b>${clock(x)}</b></div>`).join('');
 $('#ang').textContent=`ফজর: ${METHOD[PR.method][1]}° | এশা: ${METHOD[PR.method][2]}°`}
function wirePrayer(){const keep=()=>{store.set('pray',PR);drawPrayer()},pl=$('#pl');
 pl.onfocus=()=>pl.value='';pl.onblur=()=>{if(!pl.value)pl.value=PR.at?'আমার অবস্থান':PR.place};
 pl.onchange=()=>{if(PLACES[pl.value]){PR.place=pl.value;PR.at=null;keep();pl.blur()}};
 $('#mt').onchange=e=>{PR.method=e.target.value;keep()};$('#as').onchange=e=>{PR.asr=+e.target.value;keep()};
 $('#gps').onclick=()=>{const fail=()=>alert('অবস্থান পাওয়া যায়নি। ফোনের Location চালু করে অনুমতি দিন, অথবা জেলার নাম বেছে নিন।');
  if(!navigator.geolocation)return fail();
  navigator.geolocation.getCurrentPosition(p=>{const{latitude:a,longitude:o}=p.coords;if(a<20||a>27||o<87.5||o>93)return alert('এই হিসাব শুধু বাংলাদেশের জন্য।');PR.at=[a,o];pl.value='আমার অবস্থান';keep()},fail,{timeout:15000})};
 drawPrayer()}
setInterval(drawPrayer,1000);

// সর্বশেষ ৫টি বৈধ জমা (বাতিল রসিদ বাদ)
function ticker(){const last=live(S.payments).slice(-5).reverse();
 const line=last.length?'সাম্প্রতিক অনুদান: '+last.map(p=>`${esc(nameOf(p))} <b>${tk(p.amount)}</b>`).join(', '):'নতুন অনুদান জমা হলে দাতার নাম ও পরিমাণ এখানে দেখা যাবে';
 return`<div class="ticker"><span class="live"><i></i>লাইভ</span><div><p style="animation-duration:${14+last.length*5}s">${line}</p></div></div>`}

// মাসিক/নির্দিষ্ট সময়ের আয়-ব্যয় (হোম) ও বিবরণী ছবি
const rpData=(a,b)=>{const P=live(S.payments).filter(p=>p.date>=a&&p.date<=b),T=live(S.tx).filter(t=>t.date>=a&&t.date<=b);
 const grp=l=>{const m={};l.forEach(([c,v])=>{(m[c]=m[c]||{v:0,n:0}).v+=v;m[c].n++});return Object.entries(m).sort((x,y)=>y[1].v-x[1].v)};
 const inc=[...P.map(p=>[p.cat||kindOf(p),p.amount]),...T.filter(t=>t.kind==='আয়').map(t=>[t.cat,t.amount])],ex=T.filter(t=>t.kind==='ব্যয়');
 return{inc:inc.reduce((s,x)=>s+x[1],0),exp:sum(ex),ic:grp(inc),ec:grp(ex.map(t=>[t.cat,t.amount])),ex:[...ex].sort((x,y)=>x.date<y.date?-1:1)}};
const rpHTML=(a,b)=>{const t=today(),mk=t.slice(0,7),pm=(()=>{const d=new Date(+mk.slice(0,4),+mk.slice(5)-2,1);return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')})(),
 first=[...S.payments.map(p=>p.date),...S.tx.map(x=>x.date)].filter(Boolean).sort()[0]||t,
 ranges=[['এ মাস',mk+'-01',t],['গত মাস',pm+'-01',pm+'-'+String(new Date(+pm.slice(0,4),+pm.slice(5),0).getDate()).padStart(2,'0')],['সব সময়',first,t]],
 r=rpData(a,b),tot=r.inc+r.exp,bal=r.inc-r.exp;
 return`<section class="card rp"><div class="rph"><b>${icon('cal')}আয়-ব্যয়ের হিসাব</b></div>
 <div class="chips">${ranges.map(([l,x,y],i)=>`<button data-r="${i}" class="${x===a&&y===b?'cur':''}">${l}</button>`).join('')}</div>
 <div class="rpd"><label><small>শুরুর তারিখ</small><input type="date" id="rp1" value="${a}" max="${t}"></label><label><small>শেষ তারিখ</small><input type="date" id="rp2" value="${b}" max="${t}"></label></div>
 <div class="rpt"><div class="in"><i>${icon('down')}</i><div><small>মোট আয়</small><b>${tk(r.inc)}</b></div></div><div class="ex"><i>${icon('up')}</i><div><small>মোট ব্যয়</small><b>${tk(r.exp)}</b></div></div></div>
 <div class="rpb"><i style="width:${tot?r.inc*100/tot:50}%"></i><u style="width:${tot?r.exp*100/tot:50}%"></u></div>
 <div class="rpf"><span>${bal<0?'ঘাটতি':'অবশিষ্ট স্থিতি'} <b class="${bal<0?'neg':''}">${tk(Math.abs(bal))}</b></span><button id="rpd" class="ghost">${icon('dl')} বিবরণী ডাউনলোড</button></div></section>`};
function wireRP(){const box=$('#rp');if(!box)return;const t=today();let a=t.slice(0,7)+'-01',b=t;
 const set=()=>{box.innerHTML=rpHTML(a,b);
  box.querySelectorAll('[data-r]').forEach(x=>x.onclick=()=>{const m=x.textContent;const f=m==='এ মাস'?[t.slice(0,7)+'-01',t]:m==='গত মাস'?(()=>{const d=new Date(+t.slice(0,4),+t.slice(5,7)-2,1),k=d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0');return[k+'-01',k+'-'+String(new Date(d.getFullYear(),d.getMonth()+1,0).getDate()).padStart(2,'0')]})():[[...S.payments.map(p=>p.date),...S.tx.map(y=>y.date)].filter(Boolean).sort()[0]||t,t];[a,b]=f;set()});
  $('#rp1').onchange=e=>{if(!e.target.value)return;a=e.target.value;if(b<a)b=a;set()};$('#rp2').onchange=e=>{if(!e.target.value)return;b=e.target.value;if(a>b)a=b;set()};
  $('#rpd').onclick=async e=>{const bt=e.currentTarget;bt.disabled=true;try{download(await rpImage(a,b),`hisab-${a}_${b}.jpg`)}catch(x){alert('বিবরণী বানানো যায়নি: '+x.message)}bt.disabled=false}};set()}
async function rpImage(a,b){await document.fonts.ready;const r=rpData(a,b),W=900,c=document.createElement('canvas');c.width=W;c.height=3600;const g=c.getContext('2d'),F="'SolaimanLipi','Noto Sans Bengali',sans-serif";
 g.fillStyle='#fff';g.fillRect(0,0,W,3600);const lg=new Image();lg.src='logo.png';await lg.decode();const lh=130;g.drawImage(lg,W/2-lg.width*lh/lg.height/2,12,lg.width*lh/lg.height,lh);
 g.fillStyle='#D4AF37';g.fillRect(0,158,W,6);
 const T=(t,x,y,s=28,col='#16251e',al='left',mw)=>{g.fillStyle=col;g.font=`${s}px ${F}`;g.textAlign=al;mw?g.fillText(t,x,y,mw):g.fillText(t,x,y)};
 const L=(y,col='#e3efe9')=>{g.fillStyle=col;g.fillRect(50,y,W-100,2)};
 T('মধ্য পরান জামে মসজিদ · সুন্দরগঞ্জ, গাইবান্ধা',W/2,205,25,'#4d5f56','center');T('আয়-ব্যয়ের সংক্ষিপ্ত বিবরণী',W/2,258,40,'#0B5D3B','center');
 T(`${bn(a.split('-').reverse().join('/'))} থেকে ${bn(b.split('-').reverse().join('/'))} পর্যন্ত`,W/2,302,28,'#16251e','center');
 const bal=r.inc-r.exp,box=(x,l,v,bg,col)=>{g.fillStyle=bg;g.beginPath();g.roundRect(x,335,250,120,18);g.fill();T(l,x+125,382,26,'#4d5f56','center');T(v,x+125,430,36,col,'center',230)};
 box(50,'মোট আয়',tk(r.inc),'#e8f5ef','#0B5D3B');box(325,'মোট ব্যয়',tk(r.exp),'#fdeeea','#C0524A');box(600,bal<0?'ঘাটতি':'অবশিষ্ট স্থিতি',tk(Math.abs(bal)),'#fbf3da',bal<0?'#C0524A':'#8a6a0b');
 let y=520;const tot=r.inc+r.exp;g.fillStyle='#0B5D3B';g.beginPath();g.roundRect(50,y-14,tot?(W-100)*r.inc/tot:(W-100)/2,14,7);g.fill();if(tot&&r.exp){g.fillStyle='#C0524A';g.beginPath();g.roundRect(50+(W-100)*r.inc/tot,y-14,(W-100)*r.exp/tot,14,7);g.fill()}y+=30;
 const sec=(title,rows,col)=>{y+=62;T(title,50,y,32,col);y+=16;L(y);y+=8;if(!rows.length){y+=40;T('এই সময়ে কোনো হিসাব নেই',50,y,26,'#5c6f66')}rows.forEach(([c,o])=>{y+=48;T(c,50,y,27,'#16251e','left',470);T(bn(o.n)+' টি',560,y,23,'#5c6f66');T(tk(o.v),W-50,y,27,col,'right')});y+=14};
 sec('আয়ের খাত',r.ic,'#0B5D3B');sec('ব্যয়ের খাত',r.ec,'#C0524A');
 if(r.ex.length){y+=62;T('ব্যয়ের তালিকা',50,y,32,'#C0524A');y+=16;L(y);y+=8;const MAXR=18;r.ex.slice(0,MAXR).forEach(t=>{y+=46;T(bn(t.date.slice(8)+'/'+t.date.slice(5,7)),50,y,23,'#5c6f66');T(t.cat+(t.text?' — '+t.text:''),150,y,26,'#16251e','left',560);T(tk(t.amount),W-50,y,26,'#16251e','right')});
  if(r.ex.length>MAXR){y+=46;T(`… আরও ${bn(r.ex.length-MAXR)} টি ব্যয় আছে`,50,y,24,'#5c6f66')}y+=14}
 y+=40;L(y,'#D4AF37');y+=44;T('তৈরির তারিখ: '+bn(today()),50,y,23,'#5c6f66');T('মধ্য পরান জামে মসজিদ অ্যাপ',W-50,y,23,'#5c6f66','right');y+=46;
 const o=document.createElement('canvas');o.width=W;o.height=y;o.getContext('2d').drawImage(c,0,0);return new Promise(res=>o.toBlob(res,'image/jpeg',.92))}
V.home=()=>{const ins=sum(live(S.payments).filter(p=>kindOf(p)===KINDS[0])),other=sum(live(S.payments))-ins,inc=ins+other+sum(live(S.tx).filter(t=>t.kind==='আয়')),exp=sum(live(S.tx).filter(t=>t.kind==='ব্যয়')),m=today().slice(0,7);
 const pledge=S.donors.reduce((t,d)=>t+(d.pledge||0),0),left=S.donors.reduce((t,d)=>t+due(d),0),got=pledge-left;
 const by=MONTHS.map(k=>sum(live(S.payments).filter(p=>p.date.startsWith(k)))),top=Math.max(...by,1);
 const tiles=[['new','plus','টাকা জমা','নতুন রসিদ কাটুন'],['donors','users','দাতা','তালিকা ও যোগাযোগ'],['receipts','receipt','রসিদ','পুরোনো রসিদ খুঁজুন'],['money','money','আয়-ব্যয়','হিসাব ও চার্ট'],['work','work','নির্মাণ','কাজের অগ্রগতি'],['meat','gift','মাংস বিতরণ','কুরবানীর তালিকা'],['data','save','Backup','তথ্য সংরক্ষণ'],['contact','phone','জরুরী যোগাযোগ','জরুরী প্রয়োজনে যোগাযোগ'],['info','mosque','মসজিদের তথ্য','ইমাম, মুয়াজ্জিন ও কমিটি']];
 const stat=(l,v)=>`<div class="card"><small>${l}</small><b>${v}</b></div>`;
 const recent=S.payments.slice(-4).reverse();
 M.innerHTML=`${ticker()}<button class="hadith" id="hd" aria-label="পরের হাদিস"><span>হাদিসের বাণী</span><q>${HADITH[hadith][0]}</q><cite>${HADITH[hadith][1]}</cite></button>
 <section class="hero"><small>বর্তমান তহবিল</small><strong>${tk(inc-exp)}</strong><div class="split"><span>মোট আয় <b>${tk(inc)}</b></span><span>মোট ব্যয় <b>${tk(exp)}</b></span></div></section>
 <div class="tiles">${tiles.map(([h,i,l,s])=>`<a href="#${h}">${icon(i)}<b>${l}</b><small>${s}</small></a>`).join('')}</div>
 <div class="card"><b>অঙ্গীকার আদায়ের অগ্রগতি · ${bn(pct(got,pledge))}%</b>${bar(pct(got,pledge))}<small>মোট অঙ্গীকার ${tk(pledge)} · বকেয়া ${tk(left)}</small></div>
 <div class="three">${stat('দাতা',bn(S.donors.length))}${stat('এ মাসে জমা',tk(sum(live(S.payments).filter(p=>p.date.startsWith(m)))))}${stat('অন্যান্য দান',tk(other))}</div>
 <div id="rp"></div>
 <section class="card donate"><b>মসজিদ নির্মাণে দান করুন</b><div class="logos"><img src="bkash.png" alt="বিকাশ"><img src="nagad.png" alt="নগদ"></div><small>বিকাশ ও নগদ পার্সোনাল (Send Money)</small><strong>01740180188</strong><button id="cp">নম্বর কপি করুন</button><a class="btn alt" href="#appeal">সাহায্যের আবেদন ছবি বানান</a></section>
 ${workCard()}<div><h2>সাম্প্রতিক জমা</h2>${recent.map(rcard).join('')||'<div class="card"><small>এখনো কোনো জমা নেই</small></div>'}</div>
 <h2>মাসভিত্তিক জমা</h2><div class="card chart">${MONTHS.map((k,i)=>`<div title="${month(k)}: ${tk(by[i])}"><span><i style="height:${by[i]*100/top}%"></i></span><small>${MN[+k.slice(5)-1].slice(0,3)}</small></div>`).join('')}</div>
 ${prayerHTML()}
 <footer>মধ্য পরান, সুন্দরগঞ্জ, গাইবান্ধা · প্রতিষ্ঠা ১৯২০<br>Made by <a class="mk" href="https://www.facebook.com/mdpalashsarker.43" target="_blank" rel="noopener">Md Palash Sarker</a></footer>`;
 $('#cp').onclick=async e=>{const b=e.target;try{await navigator.clipboard.writeText('01740180188');b.textContent='কপি হয়েছে ✓'}catch{b.textContent='কপি হলো না, নম্বরটি চেপে ধরে কপি করুন'}};
 $('#hd').onclick=()=>showHadith(1);wirePrayer();wireRP()};

const avatar=n=>`<em>${bn(esc(n||'—'))}</em>`;
function pager(box,items,draw,per=20){let page=1;const pages=Math.max(1,Math.ceil(items.length/per));
 const show=()=>{const nums=[...new Set([1,page-1,page,page+1,pages])].filter(n=>n>=1&&n<=pages);
  box.innerHTML=(items.slice((page-1)*per,page*per).map(draw).join('')||'<div class="card"><small>তথ্য পাওয়া যায়নি</small></div>')+(pages>1?`<div class="pager"><button data-p="${page-1}" ${page===1?'disabled':''} aria-label="পূর্ববর্তী">‹ আগের</button>${nums.map((n,i)=>(i&&n-nums[i-1]>1?'<span>…</span>':'')+`<button data-p="${n}" class="${n===page?'cur':''}">${bn(n)}</button>`).join('')}<button data-p="${page+1}" ${page===pages?'disabled':''} aria-label="পরবর্তী">পরের ›</button></div>`:'');
  box.querySelectorAll('[data-p]').forEach(b=>b.onclick=()=>{page=+b.dataset.p;show();box.scrollIntoView()})};show()}
const overall=()=>Math.round(S.stages.reduce((t,x)=>t+x.p,0)/(S.stages.length||1));
const ring=(p,big)=>`<div class="ring ${big?'big':''}" style="--p:${p}"><b>${bn(p)}%</b></div>`;
const workCard=()=>{const c=S.stages.find(x=>x.now&&x.p<100);return`<a class="card row mid" href="#work">${ring(overall())}<div><b>মসজিদ নির্মাণের অগ্রগতি</b><small>${c?'এখন চলছে: '+esc(c.name)+' ('+bn(c.p)+'%)':'বিস্তারিত দেখুন'}</small></div></a>`};
const COL=['#0B5D3B','#138A83','#D4AF37','#7BAE7F','#C9733B','#5B7DB1','#9B6A9E','#8A8F8C'];
function donut(title,map){const e=Object.entries(map).filter(x=>x[1]>0).sort((a,b)=>b[1]-a[1]),t=e.reduce((a,x)=>a+x[1],0);let at=0;
 const g=e.map(([,v],i)=>`${COL[i%8]} ${at}% ${at+=v*100/t}%`).join(',');
 return`<div class="card"><b>${title}</b><div class="donut" style="background:${t?`conic-gradient(${g})`:'#e3efe9'}"><span>${tk(t)}</span></div>${e.map(([k,v],i)=>`<div class="key"><i style="background:${COL[i%8]}"></i>${esc(k)}<b>${tk(v)}</b></div>`).join('')||'<small>এখনো কোনো হিসাব নেই</small>'}</div>`}
V.donors=()=>{M.innerHTML=`<a class="btn adm" href="#edit">+ নতুন দাতা</a><div class="card"><input id="q" placeholder="নাম, মোবাইল বা ক্রম লিখুন">${select('এলাকা','a',[['','সব এলাকা'],...[...new Set(S.donors.map(d=>d.address).filter(Boolean))]],'')}</div><p id="n"></p><div id="list"></div>`;
 const draw=()=>{const q=$('#q').value.trim(),a=$('[name=a]').value;
  const r=S.donors.filter(d=>(!a||d.address===a)&&(!q||d.name.includes(q)||d.mobile.includes(en(q))||d.serial===en(q)));
  $('#n').textContent=bn(r.length)+' জন দাতা';
  pager($('#list'),r,d=>`<div class="donor"><a class="card row" href="#donor/${d.id}">${avatar(d.serial)}<div><b>${esc(d.name)}</b><small>${esc([d.guardian,d.address].filter(Boolean).join(' · '))}</small>${d.pledge?bar(pct(paid(d),d.pledge))+'<small>বকেয়া '+tk(due(d))+'</small>':''}</div></a>${callable(d)?`<a class="call" href="tel:${d.mobile}" aria-label="${esc(d.name)} কে কল করুন"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6.6 3h3l1.5 4.5-2 1.5a12 12 0 0 0 6 6l1.5-2L21 14.5v3a3 3 0 0 1-3.3 3A17 17 0 0 1 3.5 6.3 3 3 0 0 1 6.6 3z"/></svg></a>`:''}</div>`)};
 $('#q').oninput=$('[name=a]').onchange=draw;draw()};

V.edit=id=>{const d=S.donors.find(x=>x.id===+id)||{serial:'',name:'',guardian:'',mobile:'',address:'',pledge:null,monthly:null,note:''};
 M.innerHTML=`<form id="f">${field('ক্রমিক নম্বর','serial',d.serial)}${field('দাতার নাম','name',d.name,'required')}${field('পিতা/স্বামীর নাম','guardian',d.guardian)}${field('মোবাইল','mobile',d.mobile,'inputmode="tel"')}${field('এলাকা/ঠিকানা','address',d.address)}
 ${field('মোট অঙ্গীকার (টাকা)','pledge',d.pledge??'','inputmode="numeric"')}${field('মাসিক কিস্তি (টাকা)','monthly',d.monthly??'','inputmode="numeric"')}${field('মন্তব্য','note',d.note)}<button>সংরক্ষণ করুন</button></form>`;
 form('#f',async v=>{v.name=v.name.trim();if(!v.name)throw Error('নাম লিখুন');v.mobile=en(v.mobile);v.pledge=num(v.pledge,1);v.monthly=num(v.monthly,1);
  const same=S.donors.filter(x=>x.id!==d.id&&(x.name===v.name||(v.mobile&&x.mobile===v.mobile)));
  if(same.length&&!confirm('একই নাম বা মোবাইল আছে:\n'+same.slice(0,5).map(x=>`${x.serial}. ${x.name} (${x.guardian})`).join('\n')+'\nতবুও সংরক্ষণ করবেন?'))return;
  let t=d;if(d.id){const old=JSON.stringify(d);Object.assign(d,v);await save('দাতা সংশোধন, আগে: '+old)}else{t={...v,id:S.nextId++,created:today()};S.donors.push(t);await save('নতুন দাতা '+t.id)}
  location.hash='donor/'+t.id})};

function monthStatus(d){const now=today().slice(0,7);return MONTHS.map(k=>{const p=sum(live(S.payments).filter(x=>x.donor===d.id&&x.month===k&&kindOf(x)===KINDS[0]));
 const s=!d.monthly?(p?'জমা':'—'):p>=d.monthly?(k>now?'অগ্রিম জমা':'পরিশোধিত'):p?'আংশিক জমা':k<=now?'বকেয়া':'—';return`<div class="${p?(s==='আংশিক জমা'?'part':'full'):s==='বকেয়া'?'late':''}"><small>${month(k)}</small><b>${s}</b>${p?'<small>'+tk(p)+'</small>':''}</div>`}).join('')}
V.donor=id=>{const d=S.donors.find(x=>x.id===+id);if(!d)return V.donors();
 M.innerHTML=`<section class="hero"><p>ক্রমিক ${bn(esc(d.serial||'—'))}</p><strong class="nm">${esc(d.name)}</strong><small>${esc([d.guardian,d.address].filter(Boolean).join(' · '))}</small><div class="split"><span>অঙ্গীকার <b>${d.pledge!=null?tk(d.pledge):'—'}</b></span><span>জমা <b>${tk(paid(d))}</b></span><span>বকেয়া <b>${tk(due(d))}</b></span></div></section>
 ${callable(d)?`<a class="btn" href="tel:${d.mobile}">${esc(d.name)} কে কল করুন (${d.mobile})</a>`:d.mobile?`<div class="card">মোবাইল ${esc(d.mobile)} — নম্বরটি যাচাই করুন</div>`:''}${d.pledge?`<div class="card row mid">${ring(pct(paid(d),d.pledge))}<div><b>অঙ্গীকার আদায়</b></div></div>`:''}${d.note?`<div class="card"><small>${esc(d.note)}</small></div>`:''}
 <div class="adm"><a class="btn" href="#new/${d.id}">টাকা জমা নিন (রসিদ)</a><a class="btn alt" href="#edit/${d.id}">তথ্য সংশোধন</a>${remind(d)}</div>
 <h2>মাসের হিসাব</h2><div class="months">${monthStatus(d)}</div><h2>এই দাতার রসিদ</h2>${S.payments.filter(p=>p.donor===d.id).reverse().map(rcard).join('')||'<p>তথ্য পাওয়া যায়নি</p>'}`};

const callable=d=>/^01[3-9]\d{8}$/.test(d.mobile);
const rcard=p=>`<a class="card row mid ${p.void?'void':''}" href="#receipt/${p.id}"><em class="in">৳</em><div><b>${esc(nameOf(p))}</b><small>${esc(p.no)} · ${bn(p.date)} · ${esc(kindOf(p))}</small></div><b>${tk(p.amount)}</b></a>`;
const label=d=>`${d.serial}. ${d.name}${d.guardian?' ('+d.guardian+')':''} #${d.id}`;

V.new=id=>{const d0=S.donors.find(x=>x.id===+id),now=today().slice(0,7);
 M.innerHTML=`<h2>টাকা জমা নিন</h2><form id="f" class="card">
 ${field('দাতার নাম (লিখুন, তালিকা থেকে বেছে নিন)','who',d0?label(d0):'','list="dl" autocomplete="off" required placeholder="নাম লিখতে শুরু করুন"')}<datalist id="dl">${S.donors.map(x=>`<option value="${esc(label(x))}">`).join('')}</datalist><div id="info"></div>
 ${field('টাকার পরিমাণ','amount','','inputmode="numeric" required')}${field('ফোন নম্বর (ইচ্ছা হলে)','mobile','','inputmode="tel"')}${field('জমার তারিখ','date',today(),'type="date"')}${select('মাধ্যম','method',METHODS)}${field('গ্রহণকারীর নাম','by',localStorage.by||'')}<button>জমা করে রসিদ বানান</button><small>শুধু নাম ও টাকা লেখা জরুরি, বাকিগুলো ফাঁকা রাখলেও চলবে। নাম প্রকাশ না চাইলে “নাম প্রকাশে অনিচ্ছুক” লিখুন।</small></form>`;
 const find=t=>{t=t.trim();if(!t)return{};const e=S.donors.find(o=>label(o)===t);if(e)return{x:e};const m=S.donors.filter(o=>o.name===t);return m.length===1?{x:m[0]}:m.length>1?{many:true}:{}};
 const show=()=>{const{x,many}=find($('[name=who]').value),t=$('[name=who]').value.trim();
  $('#info').innerHTML=x?`<div class="card"><b>✓ তালিকার দাতা: ${esc(x.name)}</b><small>${esc([x.guardian,x.address].filter(Boolean).join(' · '))}</small>${x.pledge?'<small>বকেয়া '+tk(due(x))+'</small>':''}</div>`:many?'<small>একই নামে একাধিক দাতা আছে, তালিকা থেকে বেছে নিন।</small>':t?`<small>তালিকায় নেই, “${esc(t)}” নামে সাধারণ অনুদানের রসিদ হবে।</small>`:''};
 $('[name=who]').oninput=show;show();
 form('#f',async v=>{v.amount=num(v.amount);if(!v.amount)throw Error('টাকার পরিমাণ লিখুন');const t=v.who.trim(),{x,many}=find(t);
  if(many)throw Error('একই নামে একাধিক দাতা আছেন। তালিকা থেকে বেছে নিন।');
  const name=x?x.name:t,type=x?KINDS[0]:/অনিচ্ছুক/.test(t)?KINDS[3]:KINDS[1],date=v.date||today(),mobile=en(v.mobile||'');if(!name)throw Error('নাম লিখুন');if(mobile&&!/^01[3-9]\d{8}$/.test(mobile))throw Error('ফোন নম্বর ১১ সংখ্যার হতে হবে (যেমন 017XXXXXXXX), অথবা ঘরটি ফাঁকা রাখুন');
  if(!confirm(`${name}\n${tk(v.amount)}\nজমা করবেন?`))return;localStorage.by=v.by;
  const p={type,amount:v.amount,date,month:x?(MONTHS.includes(date.slice(0,7))?date.slice(0,7):MONTHS[0]):'',method:v.method,txn:'',by:v.by,memo:'',mobile,
   name,guardian:x?x.guardian:'',address:x?x.address:'',donor:x?x.id:null,id:S.nextId++,no:'MPM-'+String(++S.receipt).padStart(5,'0')};
  S.payments.push(p);await save('জমা '+p.no);location.hash='receipt/'+p.id})};

V.appeal=async()=>{await document.fonts.ready;const c=document.createElement('canvas');c.width=1080;c.height=1080;const g=c.getContext('2d');g.textAlign='center';
 const box=(y,h,col)=>{g.fillStyle=col;g.fillRect(0,y,1080,h)},text=(t,y,s,col,w=600)=>{g.fillStyle=col;g.font=`${w} ${s}px 'SolaimanLipi','Noto Sans Bengali',sans-serif`;g.fillText(t,540,y,1000)};
 box(0,1080,'#F1F8F5');box(0,330,'#ffffff');box(330,12,'#D4AF37');const lg=new Image();lg.src='logo.png';await lg.decode();g.drawImage(lg,540-lg.width*195/lg.height/2,8,lg.width*195/lg.height,195);
 text('নির্মাণকাজে সাহায্যের আবেদন',262,46,'#0B5D3B');text('মধ্য পরান, সুন্দরগঞ্জ, গাইবান্ধা · স্থাপিত ১৯২০',311,28,'#4d5f56',400);
 text('আল্লাহর ঘর নির্মাণে আপনিও শরিক হোন',440,48,'#0B5D3B');
 const p=overall();if(p){text('কাজের অগ্রগতি '+bn(p)+'%',530,40,'#16251e');g.fillStyle='#d9e8e1';g.fillRect(190,560,700,34);g.fillStyle='#D4AF37';g.fillRect(190,560,7*p,34)}
 g.fillStyle='#fff';g.fillRect(250,600,580,80);
 for(const[src,x]of[['bkash.png',390],['nagad.png',690]]){const im=new Image();im.src=src;await im.decode();const w=im.width*70/im.height;g.drawImage(im,x-w/2,605,w,70)}
 text('বিকাশ ও নগদ পার্সোনাল (Send Money)',725,38,'#5c6f66',500);text('01740180188',835,96,'#0B5D3B',700);
 text('“'+HADITH[0][0].split(', আল্লাহ')[0]+',',920,32,'#16251e',400);text('আল্লাহ'+HADITH[0][0].split(', আল্লাহ')[1]+'”',968,32,'#16251e',400);text(HADITH[0][1],1030,28,'#5c6f66',400);
 M.innerHTML=`<img src="${c.toDataURL('image/jpeg',.92)}" alt="সাহায্যের আবেদন"><button id="dl">JPG ছবি ডাউনলোড করুন</button><button id="sh" class="alt">পাঠান (WhatsApp, Facebook)</button>`;
 $('#dl').onclick=()=>c.toBlob(b=>download(b,'mosque-appeal.jpg'),'image/jpeg',.92);$('#sh').onclick=()=>c.toBlob(b=>give(b,'mosque-appeal.jpg'),'image/jpeg',.92)};

function remind(d){if(!due(d)||!/^01[3-9]\d{8}$/.test(d.mobile))return'';
 const t=encodeURIComponent(`আসসালামু আলাইকুম ${d.name}। মধ্য পরান জামে মসজিদে আপনার অঙ্গীকারের ${tk(due(d))} বাকি আছে। সুবিধামতো দেওয়ার বিনীত অনুরোধ রইল। বিকাশ/নগদ পার্সোনাল: 01740180188। জাযাকাল্লাহ খাইরান।`);
 return`<div class="card"><b>বকেয়া স্মরণ করান</b><a class="btn alt" href="https://wa.me/88${d.mobile}?text=${t}" target="_blank" rel="noopener">WhatsApp বার্তা</a><a class="btn alt" href="sms:${d.mobile}?body=${t}">SMS</a></div>`}

V.login=()=>{
 if(!isAdmin()){M.innerHTML=`<h2>অ্যাডমিন প্যানেল</h2><p>প্রবেশ করতে নাম ও পাসওয়ার্ড দিন।</p><form id="f" class="card">${select('আপনার নাম','name',S.admins.map(a=>a.name))}${field('পাসওয়ার্ড','pw','','type="password" required autocomplete="current-password"')}<button>প্রবেশ করুন</button></form>`;
  return form('#f',async v=>{if(tries>=5){await new Promise(r=>setTimeout(r,30000));tries=0}
   const a=S.admins.find(x=>x.name===v.name);if(!a||await hashPw(v.pw,a.salt)!==a.hash){tries++;throw Error('পাসওয়ার্ড সঠিক নয়')}
   tries=0;ADMIN=a.name;location.hash='home';route()})}
 M.innerHTML=`<h2>অ্যাডমিন প্যানেল</h2>${ADMIN?`<div class="card">প্রবেশ করেছেন: <b>${esc(ADMIN)}</b></div>`:''}${S.admins.map((a,i)=>`<div class="card key"><b>${esc(a.name)}</b>${S.admins.length>1?`<a href="#" data-del="${i}">সরান</a>`:''}</div>`).join('')}
 <form id="f" class="card"><b>${S.admins.length?'নতুন অ্যাডমিন যোগ করুন':'প্রথম অ্যাডমিন তৈরি করুন'}</b>${field('নাম','name','','required')}${field('পাসওয়ার্ড (অন্তত ৬ অক্ষর)','pw','','type="password" required autocomplete="new-password"')}<button>যোগ করুন</button><small>পাসওয়ার্ড লিখে নিরাপদ জায়গায় রাখুন।</small></form>
 ${ADMIN?'<button id="out" class="alt">লগআউট (দর্শক মোড)</button>':''}`;
 form('#f',async v=>{const name=v.name.trim();if(!name||v.pw.length<6)throw Error('নাম ও অন্তত ৬ অক্ষরের পাসওয়ার্ড দিন');if(S.admins.some(a=>a.name===name))throw Error('এই নামে অ্যাডমিন আছে');
  const salt=[...crypto.getRandomValues(new Uint8Array(16))].join('-'),hash=await hashPw(v.pw,salt);S.admins.push({name,salt,hash});ADMIN=ADMIN||name;await save('অ্যাডমিন যোগ '+name);route()});
 M.querySelectorAll('[data-del]').forEach(b=>b.onclick=async e=>{e.preventDefault();const a=S.admins[b.dataset.del];if(!confirm(a.name+' কে সরাবেন?'))return;S.admins.splice(b.dataset.del,1);if(a.name===ADMIN)ADMIN='';await save('অ্যাডমিন সরানো '+a.name);route()});
 if($('#out'))$('#out').onclick=()=>{ADMIN='';location.hash='home';route()}};

V.receipts=()=>{M.innerHTML=`<a class="btn adm" href="#new">+ নতুন রসিদ</a><input id="q" placeholder="রসিদ নম্বর বা নাম লিখুন">${select('ধরন','k',[['','সব ধরন'],...KINDS],'')}<p id="n"></p><div id="list"></div>`;
 const draw=()=>{const q=$('#q').value.trim(),k=$('[name=k]').value;
  const r=S.payments.filter(p=>(!k||kindOf(p)===k)&&(!q||nameOf(p).includes(q)||p.no.includes(en(q).toUpperCase()))).reverse();
  $('#n').textContent=`${bn(r.length)}টি রসিদ · মোট ${tk(sum(live(r)))} (বাতিল বাদে)`;pager($('#list'),r,rcard)};
 $('#q').oninput=$('[name=k]').onchange=draw;draw()};

const W='শূন্য এক দুই তিন চার পাঁচ ছয় সাত আট নয় দশ এগারো বারো তেরো চৌদ্দ পনেরো ষোলো সতেরো আঠারো উনিশ বিশ একুশ বাইশ তেইশ চব্বিশ পঁচিশ ছাব্বিশ সাতাশ আটাশ উনত্রিশ ত্রিশ একত্রিশ বত্রিশ তেত্রিশ চৌত্রিশ পঁয়ত্রিশ ছত্রিশ সাঁইত্রিশ আটত্রিশ উনচল্লিশ চল্লিশ একচল্লিশ বিয়াল্লিশ তেতাল্লিশ চুয়াল্লিশ পঁয়তাল্লিশ ছেচল্লিশ সাতচল্লিশ আটচল্লিশ উনপঞ্চাশ পঞ্চাশ একান্ন বায়ান্ন তিপ্পান্ন চুয়ান্ন পঞ্চান্ন ছাপ্পান্ন সাতান্ন আটান্ন উনষাট ষাট একষট্টি বাষট্টি তেষট্টি চৌষট্টি পঁয়ষট্টি ছেষট্টি সাতষট্টি আটষট্টি উনসত্তর সত্তর একাত্তর বাহাত্তর তিয়াত্তর চুয়াত্তর পঁচাত্তর ছিয়াত্তর সাতাত্তর আটাত্তর উনআশি আশি একাশি বিরাশি তিরাশি চুরাশি পঁচাশি ছিয়াশি সাতাশি আটাশি উননব্বই নব্বই একানব্বই বিরানব্বই তিরানব্বই চুরানব্বই পঁচানব্বই ছিয়ানব্বই সাতানব্বই আটানব্বই নিরানব্বই'.split(' ');
function words(n){if(n<100)return W[n];for(const[v,t]of[[1e7,'কোটি'],[1e5,'লক্ষ'],[1e3,'হাজার'],[100,'শত']])if(n>=v){const r=n%v;return words(Math.floor(n/v))+' '+t+(r?' '+words(r):'')}}

V.receipt=async id=>{const p=S.payments.find(x=>x.id===+id),d=S.donors.find(x=>x.id===p.donor);
 await document.fonts.ready;const c=document.createElement('canvas');c.width=900;c.height=1000;const g=c.getContext('2d');
 g.fillStyle='#fff';g.fillRect(0,0,900,1000);g.fillStyle='#ffffff';g.fillRect(0,0,900,200);g.fillStyle='#D4AF37';g.fillRect(0,200,900,8);const lg=new Image();lg.src='logo.png';await lg.decode();g.drawImage(lg,450-lg.width*130/lg.height/2,10,lg.width*130/lg.height,130);
 const text=(t,x,y,s=30,col='#16251e')=>{g.fillStyle=col;g.font=`${s}px 'SolaimanLipi','Noto Sans Bengali',sans-serif`;g.fillText(t,x,y,880-x)};
 g.textAlign='center';text('মধ্য পরান, সুন্দরগঞ্জ, গাইবান্ধা · স্থাপিত ১৯২০',450,180,26,'#4d5f56');text('অনুদান রসিদ',450,255,36,'#0B5D3B');g.textAlign='left';
 [['রসিদ নম্বর',p.no],['তারিখ',bn(p.date)],['দাতার নাম',nameOf(p)],['পিতা/স্বামী',p.guardian??d?.guardian],['ঠিকানা',p.address??d?.address],['বাবদ',kindOf(p)],['কিস্তির মাস',p.month&&month(p.month)],['অনুদানের পরিমাণ',tk(p.amount)],['কথায়',words(p.amount)+' টাকা মাত্র'],['মাধ্যম',p.method],['Transaction ID',p.txn],['গ্রহণকারী',p.by],['মন্তব্য',p.memo]]
  .filter(r=>r[1]).forEach(([l,v],i)=>{text(l+':',60,310+i*46,28,'#5c6f66');text(v,320,310+i*46)});
 text('স্বাক্ষর: ______________________',500,930);
 if(p.void){g.save();g.translate(450,520);g.rotate(-.4);g.textAlign='center';text('বাতিল',0,0,150,'rgba(190,0,0,.55)');g.restore()}
 const url=c.toDataURL('image/jpeg',.92);
 M.innerHTML=`<img src="${url}" alt="রসিদ ${esc(p.no)}"><button id="dl">JPG ছবি ডাউনলোড করুন</button><button id="sh" class="alt">রসিদ পাঠান (WhatsApp ইত্যাদি)</button><a class="btn adm" href="#new">+ আরেকটি রসিদ</a><a class="btn alt" href="${d?'#donor/'+d.id:'#receipts'}">${d?'দাতার পাতায় ফিরুন':'রসিদের তালিকা'}</a>${p.void?`<p>বাতিলের কারণ: ${esc(p.void)}</p>`:'<button id="vd" class="alt adm">ভুল হয়েছে: রসিদ বাতিল করুন</button>'}`;
 $('#dl').onclick=()=>c.toBlob(b=>download(b,p.no+'.jpg'),'image/jpeg',.92);
 $('#sh').onclick=()=>c.toBlob(b=>give(b,p.no+'.jpg'),'image/jpeg',.92);
 if($('#vd'))$('#vd').onclick=()=>voidIt(p,'রসিদ '+p.no)};

const NATIVE=()=>!!window.Capacitor?.isNativePlatform?.();
const PLUG={};const plug=n=>PLUG[n]||(PLUG[n]=window.Capacitor?.Plugins?.[n]||window.Capacitor?.registerPlugin?.(n));
async function nativeSave(blob,name){try{const data=await new Promise(r=>{const f=new FileReader();f.onload=()=>r(f.result.split(',')[1]);f.readAsDataURL(blob)});
 const{uri}=await plug('Filesystem').writeFile({path:name,data,directory:'CACHE'});await plug('Share').share({title:name,files:[uri],dialogTitle:'সেভ বা পাঠান'});return true}
 catch(e){if(/cancel/i.test(String(e.message||e)))return false;alert('ফাইল সেভ হয়নি: '+(e.message||e));return false}}
async function give(blob,name){if(NATIVE())return nativeSave(blob,name);const f=new File([blob],name,{type:blob.type});
 if(navigator.canShare?.({files:[f]})){try{await navigator.share({files:[f]});return true}catch(e){if(e.name==='AbortError')return false}}
 download(blob,name);return true}
function download(blob,name){if(NATIVE())return void nativeSave(blob,name);const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=name;a.click()}
async function voidIt(x,label){const why=prompt('বাতিলের কারণ লিখুন');if(why?.trim()){x.void=why.trim();await save('বাতিল '+label+': '+x.void);route()}}

const EXP=['ইট','বালু','সিমেন্ট','রড','শ্রমিকের মজুরি','পরিবহন','নির্মাণসামগ্রী','বিদ্যুৎ','পানি','রক্ষণাবেক্ষণ','অন্যান্য ব্যয়','অন্যান্য আয়'];
V.money=()=>{const tx=live(S.tx),out=tx.filter(t=>t.kind==='ব্যয়'),oth=tx.filter(t=>t.kind==='আয়'),group=(a,key)=>a.reduce((m,x)=>(m[key(x)]=(m[key(x)]||0)+x.amount,m),{});
 const income=sum(live(S.payments))+sum(oth),spent=sum(out),max=Math.max(income,spent,1);
 const rows=MONTHS.map(k=>[k,sum(live(S.payments).filter(p=>p.date.startsWith(k)))+sum(oth.filter(t=>t.date.startsWith(k))),sum(out.filter(t=>t.date.startsWith(k)))]);
 const extra=[...new Set(tx.map(t=>t.date.slice(0,7)))].filter(k=>!MONTHS.includes(k)).sort().map(k=>[k,sum(oth.filter(t=>t.date.startsWith(k))),sum(out.filter(t=>t.date.startsWith(k)))]);
 const all=[...extra,...rows],top=Math.max(...all.flatMap(r=>[r[1],r[2]]),1);
 M.innerHTML=`<div class="card"><b>আয় বনাম ব্যয়</b>${[['আয়',income,'#0B5D3B'],['ব্যয়',spent,'#C9733B']].map(([l,v,c])=>`<div class="key">${l}<b>${tk(v)}</b></div><div class="bar tall"><i style="width:${v*100/max}%;background:${c}"></i></div>`).join('')}<small>হাতে আছে ${tk(income-spent)}</small></div>
 <details><summary class="btn">+ ব্যয় বা অন্যান্য আয় লিখুন</summary><form id="f" class="card">${select('খাত','cat',EXP)}${field('টাকা','amount','','inputmode="numeric" required')}${field('তারিখ','date',today(),'type="date" required')}${field('বিবরণ / ভাউচার','text')}<button>সংরক্ষণ করুন</button><small>কিস্তি ও দান “টাকা জমা” থেকে নিন।</small></form></details>
 ${donut('কোথায় ব্যয় হলো',group(out,t=>t.cat))}${donut('কোথা থেকে এলো',group([...live(S.payments),...oth],x=>x.cat||kindOf(x)))}
 <div class="card"><b>মাস অনুযায়ী</b><small><span class="dot" style="background:#0B5D3B"></span>আয় <span class="dot" style="background:#C9733B"></span>ব্যয়</small><div class="chart">${all.map(([k,i,e])=>`<div title="${month(k)}: আয় ${tk(i)}, ব্যয় ${tk(e)}"><span><i style="height:${i*100/top}%"></i><i class="o" style="height:${e*100/top}%"></i></span><small>${MN[+k.slice(5)-1].slice(0,3)}</small></div>`).join('')}</div></div>
 <h2>লেনদেন</h2><div id="list"></div>`;
 pager($('#list'),[...S.tx].reverse(),t=>`<div class="card row mid ${t.void?'void':''}"><em class="${t.kind==='আয়'?'in':'ex'}">${t.kind==='আয়'?'↓':'↑'}</em><div><b>${esc(t.cat)}</b><small>${bn(t.date)} ${esc(t.text)} ${t.void?'(বাতিল: '+esc(t.void)+')':''}</small></div><div><b>${tk(t.amount)}</b>${t.void?'':`<a href="#" data-v="${t.id}">বাতিল</a>`}</div></div>`,10);
 $('#list').onclick=e=>{const id=e.target.dataset.v;if(id){e.preventDefault();voidIt(S.tx.find(t=>t.id===+id),'লেনদেন')}};
 form('#f',async v=>{v.amount=num(v.amount);if(!v.amount)throw Error('টাকার পরিমাণ লিখুন');v.kind=v.cat==='অন্যান্য আয়'?'আয়':'ব্যয়';
  S.tx.push({...v,id:S.nextId++});await save('লেনদেন '+v.kind+' '+v.amount);route()})};

V.work=()=>{const state=x=>x.p>=100?'সম্পন্ন':x.p>0||x.now?'চলছে':'বাকি';
 M.innerHTML=`<section class="hero center">${ring(overall(),true)}<p>মসজিদ নির্মাণের মোট অগ্রগতি</p><div class="split">${['সম্পন্ন','চলছে','বাকি'].map(k=>`<span>${k} <b>${bn(S.stages.filter(x=>state(x)===k).length)} ধাপ</b></span>`).join('')}</div></section>
 <h2>ধাপে ধাপে</h2>${S.stages.map((x,i)=>`<div class="card step ${state(x)==='চলছে'?'live':''}"><div class="key"><b>${bn(i+1)}. ${esc(x.name)}</b><b>${bn(x.p)}%</b></div>${bar(x.p)}<small>${state(x)}</small></div>`).join('')}
 <details><summary class="btn">অগ্রগতি আপডেট করুন</summary><form id="s" class="card">${select('কোন ধাপ','i',S.stages.map((x,i)=>[String(i),x.name]),'0')}<label>কত শতাংশ হয়েছে: <output id="o"></output><input type="range" name="p" min="0" max="100" step="5"></label>${field('তারিখ','date',today(),'type="date" required')}${field('কী কাজ হলো','text')}<button>আপডেট করুন</button></form></details>
 <h2>অগ্রগতির ইতিহাস</h2><div id="hist"></div>
 <details><summary class="btn alt">সভা, কমিটি ও নোটিশ</summary><form id="f" class="card">${select('বিষয়','type',['সভা ও সিদ্ধান্ত','কমিটি সদস্য','নোটিশ','নির্মাণ আপডেট'])}${field('তারিখ','date',today(),'type="date"')}${field('শিরোনাম / নাম','title','','required')}<label>বিবরণ<textarea name="text" rows="3"></textarea></label><button>সংরক্ষণ করুন</button></form>${[...S.notes].reverse().map(n=>`<div class="card"><small>${esc(n.type)} · ${bn(n.date)}</small><b>${esc(n.title)}</b><div>${esc(n.text)}</div></div>`).join('')}</details>`;
 pager($('#hist'),[...S.history].reverse(),h=>`<div class="card"><small>${bn(h.date)}</small><b>${esc(h.name)}: ${bn(h.from)}% → ${bn(h.p)}%</b><div>${esc(h.text)}</div></div>`,5);
 const f=$('#s'),sync=()=>{f.p.value=S.stages[f.i.value].p;$('#o').textContent=bn(f.p.value)+'%'};f.i.onchange=sync;f.p.oninput=()=>$('#o').textContent=bn(f.p.value)+'%';sync();
 form('#s',async v=>{const x=S.stages[v.i],p=+v.p;S.history.push({name:x.name,from:x.p,p,date:v.date,text:v.text});x.p=p;x.now=p<100;await save('নির্মাণ '+x.name+' '+p+'%');route()});
 form('#f',async v=>{S.notes.push({...v,id:S.nextId++});await save(v.type);route()})};

const meatStat=()=>{const a=S.meat.items.filter(x=>!x.off),g=a.filter(x=>x.got);return{all:a.length,got:g.length,left:a.length-g.length}};
V.meat=()=>{const m=meatStat(),p=m.all?Math.round(m.got*100/m.all):0;let f='all';
 M.innerHTML=`<section class="hero"><p>${esc(S.meat.season)}</p><div class="row mid">${ring(p)}<div><strong>${bn(m.got)} / ${bn(m.all)}</strong><small>জনকে বিতরণ হয়েছে · বাকি ${bn(m.left)} জন</small></div></div></section>
 <div class="adm"><a class="btn" href="#meatadd">+ নতুন নাম যোগ করুন</a><button id="fromd" class="alt">দাতা তালিকা থেকে নাম আনুন</button><button id="newm" class="alt">নতুন মৌসুমের তালিকা শুরু</button></div>
 <div class="card"><input id="q" placeholder="নাম, এলাকা বা মোবাইল লিখুন"><div class="tabs">${[['all','সব'],['left','বাকি'],['got','পেয়েছেন'],['off','বাতিল']].map(([k,t])=>`<button data-f="${k}" class="${k==='all'?'cur':''}">${t}</button>`).join('')}</div></div><p id="n"></p><div id="list"></div>`;
 const draw=()=>{const q=$('#q').value.trim();
  const r=S.meat.items.filter(x=>(f==='off'?x.off:!x.off&&(f==='all'||(f==='got'?x.got:!x.got)))&&(!q||[x.name,x.address,x.guardian].some(v=>(v||'').includes(q))||(x.mobile||'').includes(en(q))));
  $('#n').textContent=bn(r.length)+' জন';
  pager($('#list'),r,x=>`<div class="card meat ${x.off?'void':''}"><div class="row mid pc"><div><b>${esc(x.name)}</b><small>${esc([x.guardian,x.address].filter(Boolean).join(' · '))}${x.shares>1?' · '+bn(x.shares)+' ভাগ':''}</small><small>${x.off?'বাতিল: '+esc(x.off):x.got?'✔ পেয়েছেন · '+bn(x.got):'বিতরণ বাকি'}</small></div>${callable(x)?`<a class="call" href="tel:${x.mobile}" aria-label="কল করুন"><svg viewBox="0 0 24 24"><path d="M6.6 3h3l1.5 4.5-2 1.5a12 12 0 0 0 6 6l1.5-2L21 14.5v3a3 3 0 0 1-3.3 3A17 17 0 0 1 3.5 6.3 3 3 0 0 1 6.6 3z"/></svg></a>`:''}</div>
   <div class="adm acts">${x.off?`<button data-a="on" data-i="${x.id}">তালিকায় ফিরিয়ে আনুন</button>`:`<button data-a="got" data-i="${x.id}" class="${x.got?'alt':''}">${x.got?'ভুল হয়েছে, ফেরান':'✔ দেওয়া হয়েছে'}</button><a class="btn alt" href="#meatadd/${x.id}">সংশোধন</a><button data-a="off" data-i="${x.id}" class="alt">বাতিল</button>`}</div></div>`)};
 M.querySelectorAll('[data-f]').forEach(b=>b.onclick=()=>{f=b.dataset.f;M.querySelectorAll('[data-f]').forEach(x=>x.classList.toggle('cur',x===b));draw()});$('#q').oninput=draw;draw();
 $('#list').onclick=async e=>{const b=e.target.closest('[data-a]');if(!b)return;const x=S.meat.items.find(y=>y.id===+b.dataset.i);if(!x)return;
  if(b.dataset.a==='got'){if(x.got){if(!confirm(x.name+' — "পেয়েছেন" চিহ্ন তুলে নেবেন?'))return;x.got=''}else{x.got=today();x.by=ADMIN||''}await save('মাংস '+(x.got?'দেওয়া হয়েছে: ':'চিহ্ন ফেরানো: ')+x.name)}
  else if(b.dataset.a==='off'){const why=prompt(x.name+' কে বাতিল করার কারণ লিখুন');if(!why?.trim())return;x.off=why.trim();await save('মাংস তালিকা থেকে বাতিল: '+x.name+' — '+x.off)}
  else{x.off='';await save('মাংস তালিকায় ফেরানো: '+x.name)}V.meat()};
 $('#fromd').onclick=async()=>{const have=new Set(S.meat.items.map(x=>x.donor).filter(Boolean)),add=S.donors.filter(d=>!have.has(d.id));
  if(!add.length)return alert('দাতা তালিকার সবাই আগে থেকেই আছেন।');if(!confirm(bn(add.length)+' জন দাতার নাম মাংসের তালিকায় যোগ হবে। চালিয়ে যাবেন?\n(পরে যে কাউকে বাতিল করা যাবে)'))return;
  add.forEach(d=>S.meat.items.push({id:S.nextId++,donor:d.id,name:d.name,guardian:d.guardian,address:d.address,mobile:d.mobile,shares:1,got:'',off:''}));await save('দাতা তালিকা থেকে মাংসের তালিকায় যোগ: '+add.length);V.meat()};
 $('#newm').onclick=async()=>{const n=prompt('নতুন মৌসুমের নাম (যেমন: কুরবানী ১৪৪৮)');if(!n?.trim())return;if(!confirm('এখনকার তালিকা সংরক্ষণাগারে রাখা হবে (মুছবে না) এবং নতুন খালি তালিকা শুরু হবে।'))return;
  S.meatOld.push(S.meat);S.meat={season:n.trim(),items:[]};await save('নতুন মাংস বিতরণ মৌসুম: '+n.trim());V.meat()}};
V.meatadd=id=>{const x=S.meat.items.find(y=>y.id===+id)||{name:'',guardian:'',address:'',mobile:'',shares:1};
 M.innerHTML=`<h2>${x.id?'তথ্য সংশোধন':'নতুন নাম'}</h2><form id="f">${field('নাম','name',x.name,'required')}${field('পিতা/স্বামীর নাম','guardian',x.guardian)}${field('এলাকা/ঠিকানা','address',x.address)}${field('মোবাইল (না থাকলে ফাঁকা)','mobile',x.mobile,'inputmode="tel"')}${field('কত ভাগ','shares',x.shares||1,'inputmode="numeric"')}<button>সংরক্ষণ করুন</button></form>`;
 form('#f',async v=>{v.name=v.name.trim();if(!v.name)throw Error('নাম লিখুন');v.mobile=en(v.mobile).trim();if(v.mobile&&!/^01[3-9]\d{8}$/.test(v.mobile))throw Error('মোবাইল নম্বর ঠিক নয় (১১ সংখ্যা)');v.shares=num(v.shares,1)||1;
  const dup=S.meat.items.find(y=>y.id!==x.id&&!y.off&&y.name===v.name&&(y.address||'')===(v.address||''));if(dup&&!confirm('একই নাম ও এলাকা আগে থেকেই আছে। তবুও যোগ করবেন?'))return;
  if(x.id){Object.assign(x,v);await save('মাংসের তালিকায় সংশোধন: '+v.name)}else{S.meat.items.push({...v,id:S.nextId++,donor:null,got:'',off:''});await save('মাংসের তালিকায় নতুন: '+v.name)}location.hash='meat'})};
const telOk=n=>/^\+?\d{3,15}$/.test(String(n||'').replace(/[\s-]/g,''));
const telA=(n,l)=>telOk(n)?`<a class="call" href="tel:${String(n).replace(/[\s-]/g,'')}" aria-label="${esc(l)} কে কল করুন"><svg viewBox="0 0 24 24"><path d="M6.6 3h3l1.5 4.5-2 1.5a12 12 0 0 0 6 6l1.5-2L21 14.5v3a3 3 0 0 1-3.3 3A17 17 0 0 1 3.5 6.3 3 3 0 0 1 6.6 3z"/></svg></a>`:'';
V.contact=()=>{M.innerHTML=`<h2>জরুরী যোগাযোগ</h2><a class="btn adm" href="#contactedit">+ নতুন নম্বর যোগ করুন</a>
 ${S.contacts.map(c=>`<div class="donor"><div class="card row mid pc"><div><b>${esc(c.title)}</b><small>${esc(c.note||'')}</small><b class="tel">${c.number?bn(esc(c.number)):'<small>নম্বর যোগ করা হয়নি</small>'}</b></div></div>${telA(c.number,c.title)}</div>
 <div class="adm acts2"><a class="btn alt" href="#contactedit/${c.id}">সংশোধন</a><button data-d="${c.id}" class="alt">সরান</button></div>`).join('')}`;
 M.querySelectorAll('[data-d]').forEach(b=>b.onclick=async()=>{const c=S.contacts.find(x=>String(x.id)===b.dataset.d);if(!confirm(c.title+' তালিকা থেকে সরাবেন?'))return;S.contacts=S.contacts.filter(x=>x!==c);await save('জরুরী নম্বর সরানো: '+c.title);V.contact()})};
V.contactedit=id=>{const c=S.contacts.find(x=>String(x.id)===id)||{title:'',number:'',note:''};
 M.innerHTML=`<h2>${c.id?'সংশোধন':'নতুন নম্বর'}</h2><form id="f">${field('কার/কোন সেবার নম্বর','title',c.title,'required')}${field('নম্বর','number',c.number,'inputmode="tel"')}${field('বিবরণ (ঐচ্ছিক)','note',c.note)}<button>সংরক্ষণ করুন</button></form>`;
 form('#f',async v=>{v.title=v.title.trim();if(!v.title)throw Error('নাম লিখুন');v.number=en(v.number).trim();if(v.number&&!telOk(v.number))throw Error('নম্বর ঠিক নয় (শুধু সংখ্যা)');
  if(c.id)Object.assign(c,v);else S.contacts.push({...v,id:S.nextId++});await save('জরুরী নম্বর: '+v.title);location.hash='contact'})};
V.info=()=>{const gs=['ইমাম','মুয়াজ্জিন','কমিটি'];
 M.innerHTML=`<section class="hero"><p>মসজিদের তথ্য</p><strong>মধ্য পরান জামে মসজিদ</strong><small>${esc(S.info.address)} · স্থাপিত ${bn(S.info.year)}</small></section><a class="btn adm" href="#personedit">+ নতুন ব্যক্তি যোগ করুন</a>
 ${gs.map(g=>`<h2>${g==='কমিটি'?'বর্তমান কমিটি':g}</h2>${S.info.people.filter(p=>p.group===g).map(p=>`<div class="donor"><div class="card row mid pc"><div><small>${esc(p.role)}</small><b>${p.name?esc(p.name):'<small>নাম যোগ করা হয়নি</small>'}</b>${p.mobile?`<small>${bn(esc(p.mobile))}</small>`:''}</div></div>${telA(p.mobile,p.name||p.role)}</div><div class="adm acts2"><a class="btn alt" href="#personedit/${p.id}">সংশোধন</a><button data-d="${p.id}" class="alt">সরান</button></div>`).join('')||'<div class="card"><small>তথ্য যোগ করা হয়নি</small></div>'}`).join('')}`;
 M.querySelectorAll('[data-d]').forEach(b=>b.onclick=async()=>{const p=S.info.people.find(x=>String(x.id)===b.dataset.d);if(!confirm((p.name||p.role)+' কে তালিকা থেকে সরাবেন?'))return;S.info.people=S.info.people.filter(x=>x!==p);await save('মসজিদের তথ্য থেকে সরানো: '+(p.name||p.role));V.info()})};
V.personedit=id=>{const p=S.info.people.find(x=>String(x.id)===id)||{group:'কমিটি',role:'সদস্য',name:'',mobile:''};
 M.innerHTML=`<h2>${p.id?'সংশোধন':'নতুন ব্যক্তি'}</h2><form id="f">${select('বিভাগ','group',['ইমাম','মুয়াজ্জিন','কমিটি'],p.group)}${field('পদবি (যেমন: সভাপতি)','role',p.role,'required')}${field('নাম','name',p.name)}${field('মোবাইল (না থাকলে ফাঁকা)','mobile',p.mobile,'inputmode="tel"')}<button>সংরক্ষণ করুন</button></form>`;
 form('#f',async v=>{v.role=v.role.trim();if(!v.role)throw Error('পদবি লিখুন');v.name=v.name.trim();v.mobile=en(v.mobile).trim();if(v.mobile&&!telOk(v.mobile))throw Error('মোবাইল নম্বর ঠিক নয়');
  if(p.id)Object.assign(p,v);else S.info.people.push({...v,id:S.nextId++});await save('মসজিদের তথ্য: '+(v.name||v.role));location.hash='info'})};
V.data=()=>{M.innerHTML=`<h2>Backup</h2><p>সব তথ্য শুধু এই ফোনে আছে। প্রতিবার টাকা জমা নেওয়ার দিন Backup নিয়ে অন্য কোথাও পাঠিয়ে রাখুন।</p><button id="bk">এখনই Backup নিন</button>
 <h2>ফাইল থেকে তথ্য আনুন</h2><p>Backup ফাইল অথবা দাতা তালিকার ফাইল বেছে নিন। আনার আগে সংখ্যা দেখানো হবে।</p><input type="file" id="in" accept=".json,.txt,application/json">`;
 $('#bk').onclick=async()=>{const old=S.lastBackup;S.lastBackup=today();if(await give(new Blob([JSON.stringify({...S,admins:[]})],{type:'text/plain'}),`mosque-backup-${today()}.txt`))await save('Backup');else S.lastBackup=old};
 $('#in').onchange=async e=>{try{const j=JSON.parse(await e.target.files[0].text());await importData(j)}catch(x){alert('ফাইলটি আনা যায়নি: '+x.message)}e.target.value=''}};

async function importData(j){
 if(j.app==='poran-register'){if(S.donors.length)throw Error('দাতা তালিকা আগে থেকেই আছে। দুইবার আনা হবে না।');
  if(!confirm(`${bn(j.donors.length)} জন দাতা পাওয়া গেছে। অনুমোদন করে আনবেন?`))return;
  j.donors.forEach(d=>S.donors.push({...d,id:S.nextId++,created:today()}));await save('রেজিস্টার থেকে দাতা আনা: '+j.donors.length)}
 else if(j.app==='poran-mosque'){if(!confirm(`Backup-এ ${bn(j.donors.length)} জন দাতা ও ${bn(j.payments.length)}টি জমা আছে।\nএখনকার তথ্যের জায়গায় এটি বসবে। চালিয়ে যাবেন?`))return;
  await new Promise(ok=>{const t=DB.transaction('s','readwrite');t.objectStore('s').put(S,'before-restore');t.oncomplete=ok});
  const r=Math.max(S.receipt,j.receipt);S={...empty(),...j,receipt:r,admins:S.admins};await save('Backup থেকে ফেরত আনা')}
 else throw Error('অচেনা ফাইল');
 location.hash='home';route()}

function route(){let[p,id]=location.hash.slice(1).split('/');const ok=isAdmin();document.body.classList.toggle('viewer',!ok);$('#pf').classList.toggle('in',!!ADMIN);
 if(!ok&&!PUBLIC.includes(p))p='login';(V[p]||V.home)(id);scrollTo(0,0);
 const SEC={'':'home',home:'home',meat:'home',contact:'home',info:'home',appeal:'home',login:'data',donors:'donors',donor:'donors',edit:'donors',new:'donors',receipts:'donors',receipt:'donors',money:'money',work:'work',data:'data'};
 document.querySelectorAll('nav a').forEach(a=>a.classList.toggle('on',a.hash==='#'+(SEC[p||'home']||'')));movePill()}
function movePill(){const a=document.querySelector('nav a.on'),pl=$('#npill');if(!pl)return;if(!a||!a.offsetWidth){pl.style.opacity=0;return}pl.style.opacity=1;pl.style.width=(a.offsetWidth-16)+'px';pl.style.transform=`translateX(${a.offsetLeft+8}px)`}
addEventListener('resize',movePill);
// প্রথমবার চালুর সময় অ্যাপের সঙ্গে দেওয়া দাতা তালিকা একবারই বসে (পরে আর কখনো নয়)
async function seedOnce(){if(S.seeded||S.donors.length)return;try{const r=await fetch('seed.json');if(!r.ok)return;const j=await r.json();
 if(j.app!=='poran-register'||!j.donors?.length)return;j.donors.forEach(d=>S.donors.push({...d,id:S.nextId++,created:today()}));S.seeded=true;await save('অ্যাপের সঙ্গে দেওয়া দাতা তালিকা বসেছে: '+j.donors.length)}catch(x){}}
onhashchange=route;load().then(seedOnce).then(route);
// ব্যাক বোতাম: আগের পাতায় ফেরা; হোমে দুইবার চাপলে বের হওয়া
(()=>{const st=[location.hash.slice(1)||'home'];let pop=false,last=0;const cur=()=>location.hash.slice(1)||'home';
 addEventListener('hashchange',()=>{if(pop){pop=false;return}const c=cur();if(st[st.length-1]!==c)st.push(c)});
 const toast=m=>{let e=$('#tst');if(!e){e=document.createElement('div');e.id='tst';document.body.appendChild(e)}e.textContent=m;e.classList.add('show');clearTimeout(toast.t);toast.t=setTimeout(()=>e.classList.remove('show'),1800)};
 const go=h=>{if(location.hash.slice(1)!==h){pop=true;location.hash=h}else route()};
 window.goBack=()=>{if(st.length>1){st.pop();go(st[st.length-1])}else if(cur()!=='home'&&cur()!==''){st[0]='home';go('home')}
  else if(Date.now()-last<2000){try{plug('App').exitApp()}catch(x){}}else{last=Date.now();toast('বের হতে আবার ব্যাক চাপুন')}};
 if(NATIVE()){try{plug('App').addListener('backButton',()=>goBack())}catch(x){}}})();

// নিচে টেনে রিফ্রেশ (pull to refresh)
(()=>{const el=document.createElement('div');el.id='ptr';el.innerHTML='<svg viewBox="0 0 24 24"><path d="M20 12a8 8 0 1 1-2.500-5.800M20 4v5h-5"/></svg>';document.body.appendChild(el);
 let y0=null,dy=0,busy=false;
 addEventListener('touchstart',e=>{y0=(scrollY<=0&&!busy&&e.touches.length===1&&!e.target.closest?.('input,select,textarea,[type=range]'))?e.touches[0].clientY:null;dy=0},{passive:true});
 addEventListener('touchmove',e=>{if(y0==null)return;dy=e.touches[0].clientY-y0;if(dy<=0){el.style.opacity=0;return}
  const d=Math.min(dy,110)*.6;el.style.opacity=Math.min(dy/80,1);el.style.transform=`translate(-50%,${d}px) rotate(${dy*3}deg)`},{passive:true});
 addEventListener('touchend',async()=>{if(y0==null)return;const go=dy>90;y0=null;
  if(!go){el.style.opacity=0;el.style.transform='translate(-50%,0)';return}
  busy=true;el.classList.add('spin');el.style.transform='translate(-50%,56px)';el.style.opacity=1;
  try{await load();route();if(window.syncNow)await syncNow()}catch(x){}
  setTimeout(()=>{el.classList.remove('spin');el.style.opacity=0;el.style.transform='translate(-50%,0)';busy=false},700)})})();
if('serviceWorker'in navigator)navigator.serviceWorker.register('sw.js');