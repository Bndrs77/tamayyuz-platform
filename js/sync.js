/* الدخول والمزامنة مع Supabase — المفتاح أدناه عام بطبيعته، والحماية بسياسات RLS في قاعدة البيانات */
const SB=supabase.createClient('https://riklsbzjnfsagyulpdbg.supabase.co','sb_publishable_SxrEvcABQfCGjurw3SDVwQ_XRWaObuY');
let CH=null,UID=null,BASE={},SBASE='{}',pushT=null,busy=false,again=false,recov=false,lateRender=false;
const PLANK={o:1,d:1,rec:1};
/* تسلسل ثابت الترتيب لأن jsonb يعيد ترتيب المفاتيح */
const stab=x=>Array.isArray(x)?'['+x.map(stab).join(',')+']':x&&typeof x=='object'?'{'+Object.keys(x).filter(k=>x[k]!==undefined).sort().map(k=>JSON.stringify(k)+':'+stab(x[k])).join(',')+'}':JSON.stringify(x??null);
const same=(a,b)=>stab(a)===stab(b);
const isId=x=>typeof x=='string'&&/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/.test(x);
function newId(){if(crypto.randomUUID)return crypto.randomUUID();const b=crypto.getRandomValues(new Uint8Array(16));b[6]=b[6]&15|64;b[8]=b[8]&63|128;const h=[...b].map(x=>x.toString(16).padStart(2,'0')).join('');return h.replace(/^(.{8})(.{4})(.{4})(.{4})/,'$1-$2-$3-$4-')}
const ALLK=['pr','1_t','1_x','1_r','2_r',...keys(1),...keys(2)];
/* تنظيف أي بيانات قادمة من ملف أو من السحابة قبل عرضها */
function cleanPlan(p){if(!p||typeof p!='object'||!Array.isArray(p.m)||!Array.isArray(p.a))return null;const q={m:ASP.map((_,i)=>p.m[i]?1:0),a:PRC.map((_,i)=>p.a[i]?1:0),obs:Number.isInteger(p.obs)&&p.obs>=0&&p.obs<OBS.length?p.obs:-1};for(const k in PLANK)q[k]=String(p[k]??'').slice(0,500);if(Number.isInteger(p.w)&&NM[p.w])q.w=p.w;if(p.e)q.e=1;return q}
const cleanEv=a=>(Array.isArray(a)?a:[]).filter(e=>e&&typeof e.u=='string'&&/^[\w-]{4,40}$/.test(e.u)&&EV.some(v=>v[0]==e.k)&&(e.p==1||e.p==2)&&isFinite(e.d)&&Number.isInteger(e.at)).slice(-400).map(e=>({u:e.u,k:e.k,p:e.p,d:+e.d,at:e.at}));
function clean(o){if(!o||typeof o!='object')return null;const name=String(o.name??'').trim().slice(0,200);if(!name)return null;const g={};ALLK.forEach(k=>{const v=o.g&&o.g[k];if(typeof v=='number'&&isFinite(v)&&v>=0&&v<=mx(k))g[k]=v});const s=auto40({id:isId(o.id)?o.id:newId(),i:Number.isInteger(o.i)&&o.i>0?o.i:0,name,cls:String(o.cls??'').trim().slice(0,50)||CL[0],g});const p=cleanPlan(o.plan);if(p)s.plan=p;const e=cleanEv(o.ev);if(e.length)s.ev=e;return s}
function renum(){const u=new Set();seq=Math.max(0,...S.map(s=>s.i))+1;S.forEach(s=>{if(!s.i||u.has(s.i))s.i=seq++;u.add(s.i)});S.sort((a,b)=>a.i-b.i)}
const toRow=s=>{const g={};ALLK.forEach(k=>{if(s.g[k]!=null)g[k]=s.g[k]});return{id:s.id,num:s.i,name:s.name,class:s.cls,grades:g,plan:s.plan||null,evals:s.ev||[]}};
const fromRow=r=>clean({id:r.id,i:r.num,name:r.name,cls:r.class,g:r.grades,plan:r.plan,ev:r.evals});
const LK=()=>'tmz:'+UID;
function cache(){if(!UID)return;try{localStorage.setItem(LK(),JSON.stringify({S,SET,BASE,SBASE}))}catch(e){}}
function diff(){const up=[],ids=new Set();S.forEach(s=>{ids.add(s.id);const r=toRow(s);if(!BASE[s.id]||!same(BASE[s.id],r))up.push(r)});return{up,del:Object.keys(BASE).filter(i=>!ids.has(i)),set:stab(SET)!==SBASE}}
const dirty=()=>{const d=diff();return d.up.length||d.del.length||d.set};
function status(t,c){const e=$('#sync');if(e){e.textContent=t;e.dataset.c=c}}
function changed(){if(!UID)return;cache();status('تغييرات لم تُرفع بعد…','w');clearTimeout(pushT);pushT=setTimeout(sync,1200)}
/* دمج ثلاثي: ما تغيّر هنا يبقى، وما تغيّر على جهاز آخر يُؤخذ، حتى داخل درجات الطالب الواحد */
function merge(rows){const R=new Map(rows.map(r=>[r.id,toRow(fromRow(r)||{id:r.id,i:r.num,name:r.name,cls:r.class,g:{}})])),L=new Map(S.map(s=>[s.id,toRow(s)])),out=[];
new Set([...L.keys(),...R.keys()]).forEach(id=>{const l=L.get(id),r=R.get(id),b=BASE[id];
if(!l){if(!b)out.push(r);return}
if(!r){if(!b||!same(l,b))out.push(l);return}
const p=(x,y,z)=>z!==undefined&&same(x,z)?y:x,B=b||{grades:{}},m={id};
['num','name','class','plan'].forEach(k=>m[k]=b?p(l[k],r[k],b[k]):l[k]);
m.grades={};ALLK.forEach(k=>{const v=same(l.grades[k],B.grades[k])?r.grades[k]:l.grades[k];if(v!=null)m.grades[k]=v});
/* التقييمات: اتحاد الجهازين مع احترام ما حُذف في أيٍّ منهما */
const has=(a,u)=>a.some(e=>e.u==u),be=b&&b.evals||[];m.evals=[...r.evals,...l.evals.filter(e=>!has(r.evals,e.u))].filter(e=>!has(be,e.u)||has(l.evals,e.u)&&has(r.evals,e.u)).sort((a,b)=>a.at-b.at);out.push(m)});
BASE=Object.fromEntries(R);const before=stab(S);S=out.map(fromRow).filter(Boolean);renum();return before!==stab(S)}
async function pull(){const out=[];for(let f=0;;f+=1000){const{data,error}=await SB.from('students').select('id,num,name,class,grades,plan,evals').order('id').range(f,f+999);if(error)throw error;out.push(...data);if(data.length<1000)break}
const q=await SB.from('settings').select('data').maybeSingle();if(q.error)throw q.error;
let ch=merge(out);if(q.data){const r=cleanSet(q.data.data),b=JSON.parse(SBASE),n={};Object.keys(DEF).forEach(k=>{const v=(SET[k]??'')===(b[k]??'')?r[k]:SET[k];if(v!=null)n[k]=v});if(!same(n,SET)){SET=n;ch=true}SBASE=stab(r)}
cache();return ch}
const cleanSet=d=>{const n={};if(d&&typeof d=='object')Object.keys(DEF).forEach(k=>{if(typeof d[k]=='string')n[k]=d[k].slice(0,200)});return n};
async function push(){const d=diff();
for(let i=0;i<d.up.length;i+=300){const c=d.up.slice(i,i+300),{error}=await SB.from('students').upsert(c);if(error)throw error;c.forEach(r=>BASE[r.id]=r);cache()}
for(let i=0;i<d.del.length;i+=100){const c=d.del.slice(i,i+100),{error}=await SB.from('students').delete().in('id',c);if(error)throw error;c.forEach(x=>delete BASE[x]);cache()}
if(d.set){const v=stab(SET),{error}=await SB.from('settings').upsert({owner:UID,data:JSON.parse(v)});if(error)throw error;SBASE=v}cache()}
async function sync(full){if(!UID)return false;if(busy){again=again||(full===true?'full':true);return false}
busy=true;clearTimeout(pushT);status('جارٍ الحفظ…','w');const me=UID;let ok=false;
try{const{data}=await SB.auth.getSession();if(!data.session||data.session.user.id!==me)throw new Error('session');
if(full===true&&await pull())softRender();if(UID===me)await push();ok=true}
catch(e){console.warn('sync',e&&e.message)}
busy=false;if(UID!==me)return ok;
if(!ok)status('غير متصل — محفوظ على هذا الجهاز','e');else if(dirty()){again=again||true}else status('محفوظ في السحابة ✓','k');
if(again&&ok){const f=again=='full';again=false;clearTimeout(pushT);pushT=setTimeout(()=>sync(f),300)}else if(!ok){again=false;clearTimeout(pushT);pushT=setTimeout(()=>sync(true),20000)}
return ok}
/* لا نعيد الرسم أثناء الكتابة حتى لا يضيع المؤشر */
function softRender(){if($('#sht').open)return;const a=document.activeElement;if(a&&a.closest&&a.closest('#main')&&/INPUT|TEXTAREA|SELECT/.test(a.tagName)){if(lateRender)return;lateRender=true;a.addEventListener('blur',()=>setTimeout(()=>{lateRender=false;softRender()},400),{once:true})}else render()}
async function saveNow(){toast(await sync(true)?'تم الحفظ في السحابة ✓':busy?'الحفظ جارٍ…':'تعذّر الاتصال، عملك محفوظ على هذا الجهاز وسيُرفع تلقائياً')}
document.addEventListener('visibilitychange',()=>{if(UID)sync(document.visibilityState=='visible')});
window.addEventListener('online',()=>sync(true));
window.addEventListener('beforeunload',e=>{if(UID&&dirty()){e.preventDefault();e.returnValue=''}});

/* ===== الدخول ===== */
let AM='in',AMSG='';
const AERR=e=>{const m=(e&&(e.code||e.message)||'')+'';return /invalid_credentials|Invalid login/.test(m)?'البريد أو كلمة المرور غير صحيحة.':/email_not_confirmed/.test(m)?'لم يُؤكَّد البريد بعد. افتح رسالة التأكيد في بريدك ثم سجّل الدخول.':/weak_password/.test(m)?'كلمة المرور ضعيفة. اختر كلمة أطول.':/user_already_exists|already registered/.test(m)?'هذا البريد مسجّل من قبل. سجّل الدخول.':/rate_limit|429/.test(m)?'محاولات كثيرة. انتظر قليلاً ثم أعد المحاولة.':/not_authorized/.test(m)?'لا يمكن إرسال رسالة التأكيد لهذا البريد. استخدم بريد حسابك في Supabase.':/signup_disabled/.test(m)?'إنشاء الحسابات مغلق.':/same_password/.test(m)?'اختر كلمة مرور مختلفة عن السابقة.':'تعذّر الاتصال. تحقق من الإنترنت وأعد المحاولة.'};
function authView(){document.body.classList.add('out');$('#nav').innerHTML=$('#cls').innerHTML='';['#menu','#sht'].forEach(q=>{if($(q).open)$(q).close()});status('','');
const T={in:['تسجيل الدخول','دخول'],up:['إنشاء حساب','إنشاء الحساب'],fg:['استعادة كلمة المرور','إرسال رابط الاستعادة'],np:['كلمة مرور جديدة','حفظ كلمة المرور']}[AM];
$('#main').innerHTML=`<form class="card auth" onsubmit="authGo(event)"><div class="mark" aria-hidden="true">ت</div><h2>${T[0]}</h2>${AM!='np'?'<label>البريد الإلكتروني<input type="email" id="em" dir="ltr" autocomplete="username" required></label>':''}${AM!='fg'?`<label>كلمة المرور<input type="password" id="pw" dir="ltr" minlength="${AM=='in'?1:8}" autocomplete="${AM=='in'?'current':'new'}-password" required></label>`:''}<button class="btn" id="ago">${T[1]}</button><p id="amsg" role="status">${esc(AMSG)}</p>${AM=='np'?'':`<div class="alinks">${AM!='in'?'<button type="button" class="btn gh" onclick="aMode(\'in\')">تسجيل الدخول</button>':'<button type="button" class="btn gh" onclick="aMode(\'up\')">حساب جديد</button><button type="button" class="btn gh" onclick="aMode(\'fg\')">نسيت كلمة المرور</button>'}</div>`}</form>`}
function aMode(m,msg){AM=m;AMSG=msg||'';authView()}
async function authGo(ev){ev.preventDefault();const b=$('#ago'),em=$('#em')?$('#em').value.trim():'',pw=$('#pw')?$('#pw').value:'',o=/^http/.test(location.protocol)?{redirectTo:location.origin+location.pathname}:{};b.disabled=true;$('#amsg').textContent='';let r;
try{if(AM=='in')r=await SB.auth.signInWithPassword({email:em,password:pw});
else if(AM=='up'){r=await SB.auth.signUp({email:em,password:pw,options:o.redirectTo?{emailRedirectTo:o.redirectTo}:{}});if(!r.error&&!r.data.session)return aMode('in','أرسلنا رسالة تأكيد إلى بريدك. افتح الرابط فيها ثم سجّل الدخول هنا.')}
else if(AM=='fg'){r=await SB.auth.resetPasswordForEmail(em,o);if(!r.error)return aMode('in','إن كان البريد مسجّلاً فستصلك رسالة فيها رابط الاستعادة.')}
else{r=await SB.auth.updateUser({password:pw});if(!r.error){recov=false;const{data}=await SB.auth.getSession();if(data.session)await enter(data.session.user);return}}}catch(e){r={error:e}}
if(r.error){b.disabled=false;$('#amsg').textContent=AERR(r.error)}}
async function enter(u){if(UID===u.id)return;UID=u.id;S=[];SET={};BASE={};SBASE='{}';undo=null;IMP=null;tab='home';
let had=false;try{const c=JSON.parse(localStorage.getItem(LK())||'null');if(c){S=c.S.map(clean).filter(Boolean);SET=cleanSet(c.SET);BASE=c.BASE||{};SBASE=c.SBASE||'{}';had=true;renum()}}catch(e){S=[];BASE={};SBASE='{}'}
document.body.classList.remove('out');if(had)render();else $('#main').innerHTML='<div class="card note">جارٍ تحميل بياناتك…</div>';
live();const ok=await sync(true);if(UID===u.id&&!had){render();if(!ok)toast('تعذّر تحميل بياناتك من السحابة. ستُعاد المحاولة تلقائياً.')}}
/* تعديل من جهاز آخر يصل فوراً؛ نتجاهل صدى ما رفعه هذا الجهاز */
let rtT=null;function live(){dead();const me=UID,on=event=>({event,schema:'public',table:'students',filter:'owner=eq.'+me}),fn=e=>{const r=e.new&&fromRow(e.new);if(UID!==me||r&&BASE[r.id]&&same(BASE[r.id],toRow(r)))return;clearTimeout(rtT);rtT=setTimeout(()=>sync(true),900)};
CH=SB.channel('students-'+me).on('postgres_changes',on('INSERT'),fn).on('postgres_changes',on('UPDATE'),fn).subscribe()}
function dead(){clearTimeout(rtT);if(CH){SB.removeChannel(CH);CH=null}}
async function logout(){if(dirty()&&!await sync()&&dirty()&&!await ask('لديك تغييرات لم تُرفع إلى السحابة وستُفقد عند الخروج. الخروج على أي حال؟','خروج'))return;
clearTimeout(pushT);dead();try{localStorage.removeItem(LK());localStorage.removeItem(WK())}catch(e){}UID=null;S=[];SET={};BASE={};SBASE='{}';await SB.auth.signOut({scope:'local'});aMode('in')}
SB.auth.onAuthStateChange((ev,ses)=>setTimeout(()=>{if(ev=='PASSWORD_RECOVERY'){recov=true;aMode('np')}else if(recov)return;else if(ses&&ses.user)enter(ses.user);else if(ev=='SIGNED_OUT'&&UID){cache();dead();UID=null;S=[];SET={};aMode('in','انتهت الجلسة. سجّل الدخول من جديد.')}else if(!UID)authView()},0));
