// みんなで編集（招待リンクを知っている人どうしで、同じアルバムを編集できる）。Firebase（スケジュール帳と同じプロジェクト）を使う
const FB_CONF={ apiKey:'AIzaSyBsSOVFDmUW3yddp1FCkBtBrTo3QN3eoQM', authDomain:'schedule-282d0.firebaseapp.com', projectId:'schedule-282d0', storageBucket:'schedule-282d0.firebasestorage.app', messagingSenderId:'953379914823', appId:'1:953379914823:web:c6d58ec8b9d2614af71d62' }
const FB_V='https://www.gstatic.com/firebasejs/10.12.2/'
let fbp=null
function fbLoad(){return fbp??=(async()=>{
 const [A,U,F]=await Promise.all(['app','auth','firestore'].map(n=>import(FB_V+'firebase-'+n+'.js')))
 const app=A.initializeApp(FB_CONF,'album'),auth=U.getAuth(app),db=F.getFirestore(app)
 if(new URLSearchParams(location.search).has('emu')){U.connectAuthEmulator(auth,'http://127.0.0.1:9099',{disableWarnings:true});F.connectFirestoreEmulator(db,'127.0.0.1',8085)}
 await auth.authStateReady();if(!auth.currentUser)await U.signInAnonymously(auth)
 return {F,U,auth,db,uid:auth.currentUser.uid}
})().catch(e=>{fbp=null;throw e})}

const hash=s=>{let h=0x811c9dc5;for(let i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,16777619)}return (h>>>0).toString(36)+s.length.toString(36)}
const pageJson=p=>JSON.stringify({bg:p.bg,pattern:p.pattern,paper:p.paper,tint:p.tint,items:p.items})
const metaOf=b=>({title:b.title,color:b.color,theme:b.theme||0,styleId:b.styleId??null,photo:b.photo||null,cover:b.cover||null,photos:b.photos.filter(p=>!p.video).map(p=>({key:p.key,name:p.name||'',date:p.date||0}))})
const bookOf=id=>books.find(b=>b.together?.id===id)
const myName=()=>{try{return localStorage.getItem('album.name')||''}catch{return ''}}
const syncs=new Map()
function st(id){if(!syncs.has(id))syncs.set(id,{album:null,pages:new Map,pagesLoaded:false,ready:false,unsub:[],timer:0,applyT:0,busy:false,again:false,status:''});return syncs.get(id)}
function setSync(id,text){st(id).status=text;document.querySelectorAll('[data-sync]').forEach(e=>{if(e.dataset.sync===id)e.textContent=text})}
function base(b){return b.together.base??={pages:{},meta:'',order:'',photos:[]}}
function fixPids(b){let seen=new Set;for(let p of b.pages){if(!p.pid||seen.has(p.pid))p.pid=id();seen.add(p.pid)}}

function isDirty(b){let B=base(b),seen=new Set
 for(let p of b.pages){if(!p.pid||seen.has(p.pid)||B.pages[p.pid]!==hash(pageJson(p)))return true;seen.add(p.pid)}
 if(Object.keys(B.pages).some(k=>!seen.has(k)))return true
 return hash(JSON.stringify(metaOf(b)))!==B.meta||hash(b.pages.map(p=>p.pid).join())!==B.order}

function queuePush(){for(let b of books){if(!b.together)continue;let s=st(b.together.id);if(!s.ready)continue;clearTimeout(s.timer);s.timer=setTimeout(()=>push(b.together.id),1200)}}

async function picData(k){let thumb=images.get(k).src,full=''
 try{let raw=await readKey('orig:'+k);if(raw&&raw.type.startsWith('image/')){let c=await rawImage(k,1400);if(c instanceof HTMLCanvasElement){for(let q of [.82,.68,.55]){full=c.toDataURL('image/jpeg',q);if(full.length<800000)break}if(full.length>=800000)full=''}}}catch{}
 return {thumb,full}}

async function push(id){
 let b=bookOf(id),s=st(id);if(!b||!s.ready)return;if(s.busy){s.again=true;return}
 s.busy=true;let wrote=false
 try{const {F,db}=await fbLoad();fixPids(b);let B=base(b)
  let up=new Set(b.together.up||[]),need=[...refs([b])].filter(k=>!up.has(k)&&images.has(k))
  for(let [i,k] of need.entries()){setSync(id,'写真をアップロード中 '+(i+1)+' / '+need.length);await F.setDoc(F.doc(db,'albums',id,'pics',k),await picData(k));up.add(k);b.together.up=[...up];wrote=true}
  setSync(id,'同期中…')
  for(let p of b.pages){let j=pageJson(p),h=hash(j);if(B.pages[p.pid]!==h){await F.setDoc(F.doc(db,'albums',id,'pages',p.pid),{data:j,at:F.serverTimestamp()});B.pages[p.pid]=h;wrote=true}}
  for(let k of Object.keys(B.pages))if(!b.pages.some(p=>p.pid===k)){await F.deleteDoc(F.doc(db,'albums',id,'pages',k));delete B.pages[k];wrote=true}
  let order=b.pages.map(p=>p.pid),m=metaOf(b)
  for(let p of s.album?.order||[])if(!order.includes(p)&&!(p in B.pages)&&s.pages.has(p))order.push(p)
  for(let p of s.album?.photos||[])if(!m.photos.some(x=>x.key===p.key)&&!B.photos.includes(p.key))m.photos.push(p)
  let mh=hash(JSON.stringify(metaOf(b))),oh=hash(b.pages.map(p=>p.pid).join())
  if(mh!==B.meta||oh!==B.order){const {uid}=await fbLoad();await F.setDoc(F.doc(db,'albums',id),{...m,order,updatedAt:F.serverTimestamp(),by:myName(),byId:uid},{merge:true});B.meta=mh;B.order=oh;B.photos=m.photos.map(p=>p.key);wrote=true}
  setSync(id,'👥 同期済み')
 }catch(e){console.warn(e);setSync(id,'オフライン（つながったら同期します）');setTimeout(queuePush,15000)}
 finally{s.busy=false;if(wrote)save();if(s.again){s.again=false;queuePush()}apply(id)}
}

function apply(id){let s=st(id);clearTimeout(s.applyT);s.applyT=setTimeout(()=>doApply(id),250)}
async function doApply(id){
 let b=bookOf(id),s=st(id);if(!b||!s.album||!s.pagesLoaded)return
 if(s.busy||drag||(dlg.open&&a===b)){s.applyT=setTimeout(()=>doApply(id),1500);return}
 let A=s.album,order=A.order||[]
 if(!b.together.fresh){s.ready=true;if(isDirty(b)){push(id);return}}
 if(order.some(p=>!s.pages.has(p))){return}
 let pages=order.map(p=>({...JSON.parse(s.pages.get(p)),pid:p})),videos=b.photos.filter(p=>p.video)
 let photos=[...(A.photos||[]).filter(p=>!videos.some(v=>v.key===p.key)),...videos]
 let next={title:A.title||b.title,color:A.color||b.color,theme:A.theme||0,styleId:A.styleId??undefined,photo:A.photo||null,cover:A.cover||undefined,photos,pages}
 if(!pages.length)next.pages=[{...blank(),pid:id()}]
 let same=JSON.stringify([next.title,next.color,next.theme,next.styleId,next.photo,next.cover,next.photos,next.pages])===JSON.stringify([b.title,b.color,b.theme,b.styleId,b.photo,b.cover,b.photos,b.pages])
 let raw=new Map
 if(!same){const {F,db}=await fbLoad()
  let keys=new Set(refs([{...b,...next}]));for(let k of keys){if(images.has(k))continue
   let snap=await F.getDoc(F.doc(db,'albums',id,'pics',k));if(!snap.exists()){s.applyT=setTimeout(()=>doApply(id),3000);return}
   let d=snap.data();images.set(k,await decode(d.thumb));if(d.full)try{raw.set(k,blobData(d.full))}catch{}}
  if(bookOf(id)!==b)return
  if(!b.together.fresh&&isDirty(b)){push(id);return}
 }
 let B=base(b);B.pages=Object.fromEntries(pages.map(p=>[p.pid,hash(pageJson(p))]));B.order=hash(order.join());B.meta=hash(JSON.stringify(metaOf({...b,...next})));B.photos=(A.photos||[]).map(p=>p.key)
 b.together.up=[...new Set([...(b.together.up||[]),...refs([{...b,...next}])])]
 let wasFresh=b.together.fresh;delete b.together.fresh;s.ready=true
 if(same&&!wasFresh){save();return}
 Object.assign(b,next);if(next.styleId===undefined)delete b.styleId;if(next.cover===undefined)delete b.cover
 await save(raw)
 if(!wasFresh&&A.byId&&fbp){let {uid}=await fbLoad();if(A.byId!==uid)status((A.by||'だれか')+'さんが「'+b.title+'」を更新しました')}
 if(a===b){historyList=[];future=[];if(inGallery)gallery(b);else if($('paper')){n=Math.min(n,b.pages.length-1);sel=-1;render()}}
 else if(!a&&$('shelf'))home()
}

async function startSync(b){let id=b.together.id,s=st(id);if(s.unsub.length)return
 try{const {F,db}=await fbLoad();setSync(id,'つないでいます…')
  s.unsub.push(F.onSnapshot(F.doc(db,'albums',id),snap=>{
   if(!snap.exists()){if(s.album||!bookOf(id)?.together?.fresh)endTogether(id,'共有が終了しました。この端末のアルバムは残ります。');return}
   s.album=snap.data();apply(id)},()=>setSync(id,'つながりません')))
  s.unsub.push(F.onSnapshot(F.collection(db,'albums',id,'pages'),qs=>{
   qs.docChanges().forEach(c=>{if(c.type==='removed')s.pages.delete(c.doc.id);else s.pages.set(c.doc.id,c.doc.data().data)});s.pagesLoaded=true;apply(id)},()=>setSync(id,'つながりません')))
 }catch(e){console.warn(e);setSync(id,'オフライン');setTimeout(()=>{if(bookOf(id))startSync(bookOf(id))},20000)}}
function stopSync(id){let s=st(id);s.unsub.forEach(f=>f());syncs.delete(id)}
async function endTogether(id,msg){let b=bookOf(id);stopSync(id);if(b){delete b.together;await save()}if(msg)status(msg);if(a===b&&inGallery)gallery(b)}

function askName(){let n=myName();if(n)return n;n=(prompt('みんなに表示するあなたの名前（ニックネームでOK）','')||'').trim().slice(0,20)||'なまえなし';try{localStorage.setItem('album.name',n)}catch{}return n}

function togetherMenu(b){
 if(b.together){menu('👥 みんなで編集');el(dlg,'p','tip','招待リンクを知っている人と、このアルバムを一緒に編集しています。状態：'+(st(b.together.id).status||'—'))
  btn(dlg,'招待する',()=>inviteMenu(b),'wide primary')
  btn(dlg,'みんなで編集をやめる',async()=>{let owner=b.together.owner
   if(!confirm('この端末では、みんなで編集をやめますか？\nアルバムはこの端末に残ります。'))return
   let id=b.together.id
   if(owner&&confirm('インターネット上の共有データも削除しますか？\n（ほかの人も同期できなくなります）'))try{const {F,db}=await fbLoad();for(let sub of ['pages','pics']){let qs=await F.getDocs(F.collection(db,'albums',id,sub));for(let d of qs.docs)await F.deleteDoc(d.ref)}await F.deleteDoc(F.doc(db,'albums',id))}catch{alert('インターネット上のデータを削除できませんでした。')}
   dlg.close();await endTogether(id,'みんなで編集をやめました');if(a===b)gallery(b)},'wide danger')
  return}
 if(ro(b)){alert('見るだけで受け取ったアルバムは、みんなで編集にできません。');return}
 menu('👥 みんなで編集する')
 for(let t of ['招待リンクを送った人と、このアルバムを一緒に編集できます。だれかが変えると、みんなのアルバムにすぐ反映されます。','写真はインターネット上（Firebase）に保存されます。リンクを知っている人は、だれでも見たり編集したりできるので、送る相手に気をつけてください。','動画は共有されません（この端末だけに残ります）。'])el(dlg,'p','tip','・'+t)
 btn(dlg,'はじめる',async e=>{askName();e.target.disabled=true;e.target.textContent='準備中…'
  try{const {F,db,uid}=await fbLoad();let id=window.crypto.randomUUID()
   await F.setDoc(F.doc(db,'albums',id),{owner:uid,createdAt:F.serverTimestamp(),title:b.title})
   b.together={id,owner:true,up:[],base:{pages:{},meta:'',order:'',photos:[]}};fixPids(b)
   let s=st(id);s.ready=true;s.album={order:[],photos:[]};s.pagesLoaded=true;await save()
   dlg.close();if(a===b&&inGallery)gallery(b);await push(id);startSync(b);inviteMenu(b)
  }catch(err){console.warn(err);e.target.disabled=false;e.target.textContent='はじめる';alert('はじめられませんでした。インターネットにつながっているか確認してください。')}},'wide primary')
}
function inviteLink(b){return location.origin+location.pathname+'#join='+b.together.id}
function inviteMenu(b){menu('招待する');el(dlg,'p','tip','このリンクを送った人は、「わたしのアルバム」でこのアルバムを一緒に編集できます。')
 let i=el(dlg,'input');i.type='text';i.readOnly=true;i.value=inviteLink(b);i.onclick=()=>i.select()
 if(navigator.share)btn(dlg,'招待を送る（LINE・メールなど）',()=>navigator.share({title:b.title,text:'「'+b.title+'」を一緒に編集しよう📚',url:inviteLink(b)}).catch(()=>{}),'wide primary')
 btn(dlg,'リンクをコピー',async e=>{try{await navigator.clipboard.writeText(inviteLink(b));e.target.textContent='コピーしました'}catch{i.select()}},'wide')}

async function checkJoin(){
 let m=location.hash.match(/^#join=([0-9a-f-]{36})$/);if(!m)return;history.replaceState(null,'',location.pathname+location.search);let id=m[1]
 let have=bookOf(id);if(have){gallery(have);return}
 if(!confirm('みんなで編集するアルバムに招待されました。参加しますか？'))return
 askName();status('参加しています…')
 try{const {F,db}=await fbLoad();let snap=await F.getDoc(F.doc(db,'albums',id));if(!snap.exists())throw Error('gone')
  let A=snap.data(),b=make(A.title||'みんなのアルバム',A.theme||0,A.color||colors[0]);b.together={id,fresh:true,up:[],base:{pages:{},meta:'',order:'',photos:[]}};books.unshift(b)
  gallery(b,'読み込み中…');startSync(b)
 }catch(e){status('参加できませんでした',true);alert(e.message==='gone'?'このアルバムの共有は終了しています。':'参加できませんでした。インターネットにつながっているか確認してください。')}}

function togetherBoot(){for(let b of books)if(b.together)startSync(b);checkJoin();addEventListener('hashchange',checkJoin)}
