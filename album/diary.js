// 日記帳
const WEATHER=['☀️','⛅','☁️','☔','⛄'],MOODS=['😊','😆','🥰','😌','😢','😤','😴']
// 日記の紙・書体・インク・文字の大きさ
const D_PAPERS=[['line','罫線','#fffdf6','#ecdcd3'],['grid','方眼','#fcfbf6','#dce5ec'],['plain','無地','#fffdf8',''],['pink','さくら','#fff3f5','#f1d0d8'],['kraft','クラフト','#ecdcc1','#d3bc97'],['night','夜空','#2e3346','#454d69']]
const D_FONTS=[['明朝','"Yu Mincho","Hiragino Mincho ProN",serif'],['手書き','"Klee One",cursive'],['えんぴつ','"Yomogi",cursive'],['まる文字','"Zen Maru Gothic",sans-serif'],['ゴシック','sans-serif']]
const D_INKS=['#3b3035','#2f4f7a','#8a3a4e','#3f6b4f','#7a5530','#f1ece2']
const D_SIZES=[['s','小',14],['m','中',16],['l','大',19]]
const D_PROMPTS=['☀️ きょうのよかったこと：','🍙 食べたもの：','👥 会った人：','💗 うれしかったこと：','🙏 ありがとう：','✨ 明日やりたいこと：']
function dStyle(e){let p=D_PAPERS.find(x=>x[0]===e.paper)||D_PAPERS[0],f=D_FONTS.find(x=>x[0]===e.font)||D_FONTS[0],sz=D_SIZES.find(x=>x[0]===e.size)||D_SIZES[1];return {p,font:f[1],ink:e.ink||(p[0]==='night'?'#f1ece2':D_INKS[0]),size:sz[2]}}
function applyNote(note,e){let s=dStyle(e);note.dataset.paper=s.p[0];for(let [k,v] of [['--paper',s.p[2]],['--rule',s.p[3]||'transparent'],['--dfont',s.font],['--ink',s.ink],['--dsize',s.size+'px'],['--lh',Math.round(s.size*1.95)+'px']])note.style.setProperty(k,v);needFont?.(s.font,(e.title||'')+(e.text||'').slice(0,200))}
const pad2=n=>String(n).padStart(2,'0'),ymd=d=>d.getFullYear()+'-'+pad2(d.getMonth()+1)+'-'+pad2(d.getDate()),WD='日月火水木金土'
const parseYmd=s=>{let [y,m,d]=s.split('-').map(Number);return new Date(y,m-1,d)}
const dateLabel=s=>{let d=parseYmd(s);return d.getFullYear()+'年'+(d.getMonth()+1)+'月'+d.getDate()+'日（'+WD[d.getDay()]+'）'}
const sortedDiary=()=>[...extra.diary].sort((x,y)=>x.date<y.date?-1:x.date>y.date?1:(x.updated||0)-(y.updated||0))
let diaryMonth=null

function leaveForDiary(){inGallery=false;a=null;historyList=[];future=[];if(dlg.open)dlg.close();window.scrollTo(0,0);app.replaceChildren()}

function diaryCard(before){
 let today=ymd(new Date()),t=extra.diary.filter(d=>d.date===today),card=row(app,'diaryCard');before.before(card)
 let open=btn(card,'',()=>diaryHome(),'diaryOpen');el(open,'span','diaryIcon','📔')
 let txt=el(open,'span','diaryText');el(txt,'strong','','日記帳');el(txt,'small','',t.length?'きょう：'+(t[0].title||t[0].text.split('\n')[0]||'書きました').slice(0,24):extra.diary.length?'きょうの日記はまだです':'毎日の小さなことを書いてみよう')
 btn(card,t.length?'読む':'＋ 書く',()=>t.length?diaryRead(t[0]):diaryEdit(null,today),t.length?'':'primary')
}

function diaryHome(month){
 leaveForDiary();let now=new Date(),today=ymd(now)
 diaryMonth=month||diaryMonth||new Date(now.getFullYear(),now.getMonth(),1)
 let y=diaryMonth.getFullYear(),m=diaryMonth.getMonth(),prefix=y+'-'+pad2(m+1)
 let top=row(app,'row bar');btn(top,'‹ アルバム',home);el(top,'h2','diaryTitle','📔 日記帳');btn(top,'＋ 書く',()=>diaryEdit(null,today),'primary')
 let cal=row(app,'diaryCal'),head=row(cal);btn(head,'‹',()=>diaryHome(new Date(y,m-1,1)),'ghost').ariaLabel='前の月';let mt=el(head,'button','monthTitle',y+'年'+(m+1)+'月');mt.onclick=()=>diaryHome(new Date(now.getFullYear(),now.getMonth(),1));btn(head,'›',()=>diaryHome(new Date(y,m+1,1)),'ghost').ariaLabel='次の月'
 let grid=row(cal,'calGrid');for(let w of WD)el(grid,'span','wd',w)
 let first=new Date(y,m,1).getDay(),days=new Date(y,m+1,0).getDate()
 for(let i=0;i<first;i++)el(grid,'span')
 for(let d=1;d<=days;d++){let key=prefix+'-'+pad2(d),es=extra.diary.filter(e=>e.date===key)
  let b=btn(grid,'',()=>es.length?diaryRead(es[0]):diaryEdit(null,key),'day'+(key===today?' today':'')+(es.length?' has':'')+(key>today?' future':''))
  el(b,'span','n',d);if(es.length)el(b,'span','m',es[0].mood||es[0].weather||'✎');b.ariaLabel=(m+1)+'月'+d+'日'+(es.length?' 日記あり':'')}
 if(prefix===today.slice(0,7)){let past=sortedDiary().filter(e=>e.date.slice(5)===today.slice(5)&&e.date<today).reverse()
  if(past.length){let box=row(app,'memory');el(box,'p','memoryHead','✨ 思い出の日');for(let e of past)entryCard(box,e,(now.getFullYear()-+e.date.slice(0,4))+'年前のきょう')}}
 let list=sortedDiary().filter(e=>e.date.startsWith(prefix)).reverse()
 let wrap=row(app,'entryList')
 if(!list.length){let empty=row(wrap,'empty');el(empty,'h2','','この月の日記はまだありません');el(empty,'p','','カレンダーの日付をタップすると、その日の日記が書けます。');btn(empty,'＋ きょうの日記を書く',()=>diaryEdit(null,today),'primary')}
 for(let e of list)entryCard(wrap,e)
}

function entryCard(p,e,label=''){
 let d=parseYmd(e.date),b=btn(p,'',()=>diaryRead(e),'entryCard'),day=el(b,'span','entryDay');el(day,'b','',d.getDate());el(day,'small','',WD[d.getDay()])
 let body=el(b,'span','entryBody');el(body,'small','',(label?label+'　':'')+dateLabel(e.date)+'　'+(e.weather||'')+(e.mood||''));el(body,'strong','',e.title||e.text.split('\n')[0].slice(0,30)||'（写真の日記）');if(e.title&&e.text)el(body,'span','excerpt',e.text.replace(/\s+/g,' ').slice(0,80))
 let pic=e.pics[0]||e.stamps[0];if(pic){let im=el(b,'img','entryPic');im.src=images.get(pic).src;im.alt=''}
}

async function deleteDiary(e){if(!confirm(dateLabel(e.date)+'の日記を削除しますか？\n（元に戻せません）'))return;let prev=extra.diary;extra.diary=prev.filter(x=>x.id!==e.id);if(!await save()){extra.diary=prev;alert('削除できませんでした。');return}if(dlg.open)dlg.close();status('日記を削除しました');diaryHome(new Date(parseYmd(e.date).getFullYear(),parseYmd(e.date).getMonth(),1))}
// 写真・シールを日記の紙に貼る（位置は紙の幅・高さに対する割合）
const PIC_SPOTS=(n,j)=>n===1?{x:.66,y:.68,w:.5,r:-3}:{x:.29+.42*(j%2),y:Math.min(.86,.6+.22*Math.floor(j/2)),w:.38,r:(j%2?1:-1)*(2+j%3)}
const STAMP_SPOTS=[[.86,.1,14],[.14,.93,-10],[.86,.91,8],[.14,.1,-12],[.9,.5,10],[.1,.5,-8]]
function placeOf(e,t,j){let p=(t==='p'?e.pp:e.sp)?.[j];if(p)return p;if(t==='p')return PIC_SPOTS(e.pics.length,j);let s=STAMP_SPOTS[j%6];return {x:s[0],y:s[1],w:.2,r:s[2]}}
function ensurePos(d){d.pp=d.pics.map((k,j)=>({...placeOf(d,'p',j)}));d.sp=d.stamps.map((k,j)=>({...placeOf(d,'s',j)}))}
function pinStyle(pin,p){pin.style.left=p.x*100+'%';pin.style.top=p.y*100+'%';pin.style.width=p.w*100+'%';pin.style.transform='translate(-50%,-50%) rotate('+(p.r||0)+'deg)';pin.style.zIndex=1+(p.z||0)}
function drawPins(layer,e,onPin){layer.replaceChildren()
 for(let [t,list] of [['p',e.pics],['s',e.stamps]])list.forEach((k,j)=>{let p=placeOf(e,t,j),pin=el(layer,'div','pin '+(t==='p'?'photo':'stamp')),im=el(pin,'img');im.src=images.get(k)?.src||'';im.alt=t==='p'?'写真':'シール';im.draggable=false;pinStyle(pin,p);pin.dataset.t=t;pin.dataset.j=j;onPin?.(pin,t,j)})}
// 日記の紙を、画面の残りの高さにぴったり合わせる（スクロールなし）
function fitNote(note,after){const f=()=>{if(!note.isConnected){removeEventListener('resize',f);return}let below=0;for(let s=note.nextElementSibling;s;s=s.nextElementSibling){let cs=getComputedStyle(s);below+=s.offsetHeight+parseFloat(cs.marginTop)+parseFloat(cs.marginBottom)}
  note.style.maxHeight='';note.style.height=Math.max(260,Math.floor(innerHeight-note.getBoundingClientRect().top-scrollY-below-12))+'px';after?.()};addEventListener('resize',f);requestAnimationFrame(f);return f}

function diaryRead(e){
 leaveForDiary();let all=sortedDiary(),i=all.findIndex(x=>x.id===e.id)
 let top=row(app,'row bar');btn(top,'‹ 日記帳',()=>diaryHome(new Date(parseYmd(e.date).getFullYear(),parseYmd(e.date).getMonth(),1)));let g=row(top,'buttons');btn(g,'✏️ 編集',()=>diaryEdit(e),'primary');btn(g,'⋯',()=>{menu('この日記');btn(dlg,'📚 アルバムのページにする',()=>diaryToAlbum(e),'wide primary');btn(dlg,'画像にして送る（LINE・AirDropなど）',()=>prepare(()=>diaryImages(e)),'wide');btn(dlg,'🗑 この日記を削除',()=>deleteDiary(e),'wide danger')}).ariaLabel='その他'
 let note=row(app,'note page');applyNote(note,e);let h=row(note,'noteHead');el(h,'span','noteDate',dateLabel(e.date));el(h,'span','noteIcons',(e.weather||'')+(e.mood||''))
 if(e.title)el(note,'h2','noteTitle',e.title)
 if(e.text)el(note,'p','noteText',e.text)
 let layer=row(note,'noteLayer');drawPins(layer,e)
 let nav=row(app,'row pager');btn(nav,'‹ 前の日記',()=>diaryRead(all[i-1])).disabled=i<=0;el(nav,'small','',(i+1)+' / '+all.length);btn(nav,'次の日記 ›',()=>diaryRead(all[i+1])).disabled=i>=all.length-1
 // 文が長い日は、紙に入るまで文字を小さくする
 // それでも入らない日は「つづき」でめくる（紙はスクロールしない）
 let more=el(nav,'button','moreBtn','つづき ▼');more.hidden=true;nav.insertBefore(more,nav.children[1])
 const shrink=()=>{let s=dStyle(e).size;note.scrollTop=0;const set=v=>{note.style.setProperty('--dsize',v+'px');note.style.setProperty('--lh',Math.round(v*1.9)+'px')};set(s);while(note.scrollHeight>note.clientHeight+1&&s>12)set(--s);more.hidden=note.scrollHeight<=note.clientHeight+1;more.textContent='つづき ▼'}
 more.onclick=()=>{let lh=parseFloat(getComputedStyle(note).getPropertyValue('--lh'))||30,step=Math.max(lh,Math.floor((note.clientHeight-lh*2)/lh)*lh),end=note.scrollHeight-note.clientHeight;let to=note.scrollTop>=end-1?0:Math.min(end,note.scrollTop+step);note.scrollTo({top:to,behavior:'smooth'});more.textContent=to>=end-1?'▲ はじめから':'つづき ▼'}
 fitNote(note,shrink)
}

function diaryEdit(e,date){
 leaveForDiary()
 let last=sortedDiary().at(-1),d=e?structuredClone(e):{id:id(),date:date||ymd(new Date()),weather:'',mood:'',title:'',text:'',pics:[],stamps:[],...(last?{paper:last.paper,font:last.font,ink:last.ink,size:last.size}:{})};ensurePos(d);let start=JSON.stringify(d)
 // 下書き：保存しないで閉じても、次に開いたときに戻せる
 const draftKey='album.diaryDraft.'+(e?e.id:'new:'+d.date),base=JSON.stringify({...d,id:0});let restored=false
 try{let dr=JSON.parse(localStorage.getItem(draftKey)||'null');if(dr&&dr.base===base&&JSON.stringify({...dr.d,id:0})!==base){d=dr.d;ensurePos(d);restored=true}}catch{}
 const dropDraft=()=>{try{localStorage.removeItem(draftKey)}catch{}}
 let draftTimer=0;const keepDraft=()=>{clearTimeout(draftTimer);draftTimer=setTimeout(()=>{sync();try{localStorage.setItem(draftKey,JSON.stringify({base,d}))}catch{}},400)}
 const back=()=>e?diaryRead(e):diaryHome()
 let top=row(app,'row bar');btn(top,'キャンセル',()=>{sync();if(JSON.stringify(d)!==start&&!confirm('書いた内容を保存せずに戻りますか？'))return;dropDraft();back()},'ghost');el(top,'h2','',e?'日記を編集':'日記を書く');let saveBtn=btn(top,'保存',async()=>{
  sync();if(!d.title.trim()&&!d.text.trim()&&!d.pics.length&&!d.stamps.length){ta.focus();return}
  if(!/^\d{4}-\d\d-\d\d$/.test(d.date)){alert('日付を選んでください');return}
  d.title=d.title.trim();d.updated=Date.now();saveBtn.disabled=true
  let prev=extra.diary;extra.diary=e?prev.map(x=>x.id===e.id?d:x):[...prev,d]
  if(!await save()){extra.diary=prev;saveBtn.disabled=false;alert('保存できませんでした。端末の空き容量をご確認ください。');return}
  dropDraft();diaryRead(d)},'primary')
 // 道具（1行）：貼る・紙・書体・色・大きさ・書き出し
 let sb=row(app,'styleBar'),tabsRow=row(sb,'styleTabs dTools'),panel=row(sb,'stylePanel'),tab=''
 const tools=[['photo','📷 写真'],['stamp','🌟 シール'],['paper','📄 紙'],['font','✒️ 書体'],['ink','🎨 色'],['size','🔠 大きさ'],['hint','💡 書き出し']]
 const insert=t=>{let ins=t.startsWith('🕒')?new Date().toLocaleTimeString('ja-JP',{hour:'2-digit',minute:'2-digit'})+'　':t.replace(/^\S+ /,'■ ');let pos=ta.selectionStart??ta.value.length,before=ta.value.slice(0,pos);if(!t.startsWith('🕒')&&before&&!before.endsWith('\n'))ins='\n'+ins;ta.focus();ta.setRangeText(ins,pos,ta.selectionEnd??pos,'end');count();keepDraft()}
 function paintStyle(){applyNote(note,d);tabsRow.replaceChildren();for(let [k,n] of tools)btn(tabsRow,n,()=>{if(k==='photo')return addPhoto();if(k==='stamp')return addStamp();tab=tab===k?'':k;paintStyle()},tab===k?'active':'');panel.replaceChildren();panel.hidden=!tab
  if(tab==='paper')for(let [k,n,bg,rule] of D_PAPERS){let b=btn(panel,n,()=>{d.paper=k;if(k==='night')d.ink='#f1ece2';else if(d.ink==='#f1ece2')d.ink='';keepDraft();paintStyle()},'paperSw'+((d.paper||'line')===k?' active':''));b.style.setProperty('--bg',bg);b.style.setProperty('--rule',rule||'transparent');b.dataset.k=k}
  if(tab==='font')for(let [n,f] of D_FONTS){let b=btn(panel,n,()=>{d.font=n;keepDraft();paintStyle()},(d.font||D_FONTS[0][0])===n?'active':'');b.style.fontFamily=f;needFont?.(f,n)}
  if(tab==='ink')for(let c of D_INKS){let b=btn(panel,'',()=>{d.ink=c;keepDraft();paintStyle()},'inkSw'+(dStyle(d).ink===c?' active':''));b.style.background=c;b.ariaLabel='インクの色'}
  if(tab==='size')for(let [k,n] of D_SIZES)btn(panel,n,()=>{d.size=k;keepDraft();paintStyle()},(d.size||'m')===k?'active':'')
  if(tab==='weather'||tab==='mood'){let list=tab==='weather'?WEATHER:MOODS;el(panel,'span','chipLabel',tab==='weather'?'天気':'気分');for(let v of list)btn(panel,v,()=>{d[tab]=d[tab]===v?'':v;keepDraft();tab='';paintStyle();paintIcons()},d[tab]===v?'active':'').ariaLabel=v}
  if(tab==='hint')for(let t of [...D_PROMPTS,'🕒 いまの時刻'])btn(panel,t.replace(/：$/,''),()=>{tab='';paintStyle();insert(t)})}
 let note=row(app,'note edit page'),h=row(note,'noteHead'),dt=el(h,'input','dateInput');dt.type='date';dt.value=d.date;dt.max=ymd(new Date(Date.now()+864e5*366))
 let wd=el(h,'span','dateWd');const paintWd=()=>{wd.textContent=/^\d{4}-\d\d-\d\d$/.test(dt.value)?'（'+WD[parseYmd(dt.value).getDay()]+'）':''};paintWd();dt.onchange=()=>{paintWd();keepDraft()}
 let wb=btn(h,'',()=>{tab=tab==='weather'?'':'weather';paintStyle()},'iconPick'),mb=btn(h,'',()=>{tab=tab==='mood'?'':'mood';paintStyle()},'iconPick')
 const paintIcons=()=>{wb.textContent=d.weather||'天気';mb.textContent=d.mood||'気分';wb.ariaLabel='天気';mb.ariaLabel='気分'};paintIcons()
 let ti=el(note,'input','noteTitleIn');ti.type='text';ti.maxLength=60;ti.placeholder='タイトル（なくてもOK）';ti.value=d.title
 let ta=el(note,'textarea','noteArea');ta.maxLength=5000;ta.placeholder='きょうはどんな日だった？';ta.value=d.text
 let foot=row(note,'row noteFoot'),cc=el(foot,'small','charCount');el(foot,'small','pinTip','指で動かせます・◢で大きさ');const count=()=>{cc.textContent=[...ta.value.replace(/\s/g,'')].length+'字'}
 ta.oninput=()=>{count();keepDraft()};ti.oninput=keepDraft;count()
 ta.onfocus=ti.onfocus=()=>{note.classList.add('typing');select(null)};ta.onblur=ti.onblur=()=>note.classList.remove('typing')
 function sync(){d.date=dt.value;d.title=ti.value;d.text=ta.value}
 // 貼ったもの：ドラッグで移動、2本指で拡大・回転、◢でも拡大・回転、×で外す
 let layer=row(note,'noteLayer'),sel=null,zTop=Math.max(0,...d.pp.map(p=>p.z||0),...d.sp.map(p=>p.z||0))
 const posOf=(t,j)=>(t==='p'?d.pp:d.sp)[j]
 function select(s){sel=s;for(let pin of layer.children)pin.classList.toggle('sel',!!s&&pin.dataset.t===s.t&&+pin.dataset.j===s.j)}
 function paintPins(){drawPins(layer,d,(pin,t,j)=>{
  let x=el(pin,'button','pinX','×');x.ariaLabel='外す';x.onpointerdown=ev=>ev.stopPropagation();x.onclick=ev=>{ev.stopPropagation();(t==='p'?d.pics:d.stamps).splice(j,1);(t==='p'?d.pp:d.sp).splice(j,1);sel=null;keepDraft();paintPins()}
  let hd=el(pin,'span','pinH','◢');hd.ariaHidden='true'
  const pts=new Map;let g=null
  const startG=()=>{let p=posOf(t,j),r=layer.getBoundingClientRect(),P=[...pts.values()];g={p0:{...p},W:r.width,H:r.height,P0:P.map(a=>[...a])};if(P.length>1){g.d0=Math.hypot(P[1][0]-P[0][0],P[1][1]-P[0][1]);g.a0=Math.atan2(P[1][1]-P[0][1],P[1][0]-P[0][0])}}
  pin.onpointerdown=ev=>{ev.preventDefault();ev.stopPropagation();document.activeElement?.blur?.();try{pin.setPointerCapture(ev.pointerId)}catch{}
   if(!sel||sel.t!==t||sel.j!==j){let p=posOf(t,j);p.z=++zTop;pin.style.zIndex=1+p.z;select({t,j})}
   pts.set(ev.pointerId,[ev.clientX,ev.clientY]);startG();if(ev.target===hd&&pts.size===1){let b=pin.getBoundingClientRect();g.c=[b.left+b.width/2,b.top+b.height/2];g.hd=true;g.d0=Math.hypot(ev.clientX-g.c[0],ev.clientY-g.c[1]);g.a0=Math.atan2(ev.clientY-g.c[1],ev.clientX-g.c[0])}}
  pin.onpointermove=ev=>{if(!pts.has(ev.pointerId)||!g)return;pts.set(ev.pointerId,[ev.clientX,ev.clientY]);let p=posOf(t,j),P=[...pts.values()]
   if(g.hd){let dd=Math.hypot(ev.clientX-g.c[0],ev.clientY-g.c[1]),aa=Math.atan2(ev.clientY-g.c[1],ev.clientX-g.c[0]);p.w=Math.min(.95,Math.max(.08,g.p0.w*dd/Math.max(10,g.d0)));p.r=Math.round(g.p0.r+(aa-g.a0)*180/Math.PI)}
   else if(P.length>1&&g.d0){let dd=Math.hypot(P[1][0]-P[0][0],P[1][1]-P[0][1]),aa=Math.atan2(P[1][1]-P[0][1],P[1][0]-P[0][0]);p.w=Math.min(.95,Math.max(.08,g.p0.w*dd/Math.max(10,g.d0)));p.r=Math.round(g.p0.r+(aa-g.a0)*180/Math.PI);let cx=(P[0][0]+P[1][0]-g.P0[0][0]-g.P0[1][0])/2,cy=(P[0][1]+P[1][1]-g.P0[0][1]-g.P0[1][1])/2;p.x=Math.min(1,Math.max(0,g.p0.x+cx/g.W));p.y=Math.min(1,Math.max(0,g.p0.y+cy/g.H))}
   else{p.x=Math.min(1,Math.max(0,g.p0.x+(P[0][0]-g.P0[0][0])/g.W));p.y=Math.min(1,Math.max(0,g.p0.y+(P[0][1]-g.P0[0][1])/g.H))}
   pinStyle(pin,p)}
  pin.onpointerup=pin.onpointercancel=ev=>{if(!pts.delete(ev.pointerId))return;g=null;if(pts.size)startG();else keepDraft()}
 });if(sel)select(sel)}
 note.addEventListener('pointerdown',ev=>{if(!ev.target.closest('.pin'))select(null)})
 function place(t,k){let list=t==='p'?d.pics:d.stamps,pos=t==='p'?d.pp:d.sp;if(list.length>=6){status('6つまで貼れます');return}list.push(k);let c=list.length-1;pos.push(t==='p'?{x:.34+.32*(c%2),y:.5+.16*(Math.floor(c/2)%3),w:.46,r:(Math.random()*8-4)|0,z:++zTop}:{x:.3+.4*(c%2),y:.3+.12*(Math.floor(c/2)%4),w:.24,r:(Math.random()*20-10)|0,z:++zTop});sel={t,j:list.length-1};keepDraft();paintPins()}
 function addPhoto(){sync();if(d.pics.length>=6){status('写真は6枚まで貼れます');return}menu('写真を貼る');btn(dlg,'端末から選ぶ',()=>{dlg.close();choose(true,keys=>{for(let k of keys.slice(0,6-d.pics.length))place('p',k)})},'wide primary')
  let ps=books.flatMap(b=>b.photos).filter(p=>!p.video&&!d.pics.includes(p.key)).sort((x,y)=>y.date-x.date).slice(0,60)
  if(ps.length){el(dlg,'p','tip','アルバムの写真から');let g=row(dlg,'gallery pickGrid');for(let p of ps){let b=btn(g,'',()=>{dlg.close();place('p',p.key)});let im=el(b,'img');im.src=images.get(p.key).src;im.alt=p.name||''}}}
 function addStamp(){sync();if(d.stamps.length>=6){status('シールは6枚まで貼れます');return}menu('シールを貼る');stickerSection(dlg,k=>{dlg.close();place('s',k)},addStamp)}
 paintPins();paintStyle();fitNote(note)
 if(restored)status('保存していない下書きを戻しました')
 if(!e)setTimeout(()=>ta.focus({preventScroll:true}),50)
}

function wrapLines(text,font,max){let g=cv(1,1).getContext('2d');g.font=font;let out=[]
 for(let para of text.split('\n')){let line='';for(let ch of para){if(line&&g.measureText(line+ch).width>max&&!/[、。，．,.・：；？！?!ー」』）)】〉》ぁぃぅぇぉっゃゅょァィゥェォッャュョ…]/.test(ch)){out.push(line);line=/^[\s　]$/.test(ch)?'':ch}else line+=ch}out.push(line)}
 while(out.length&&!out[out.length-1].trim())out.pop();return out}

function diaryPages(e){
 const placed=!!(e.pp||e.sp)
 let st=dStyle(e),pat={line:2,grid:1}[st.p[0]]||0,pages=[],page=()=>{let p={bg:st.p[2],pattern:pat,items:[]};pages.push(p);return p},p=page()
 p.items.push(piece('text',500,92,32,{text:dateLabel(e.date)+'　'+(e.weather||'')+(e.mood||''),font:'sans-serif',color:st.p[0]==='night'?'#b9b3c8':'#86716a'}))
 let y=170;if(e.title){p.items.push(piece('text',500,y,54,{text:e.title,font:st.font,color:st.ink}));y+=90}
 let n=placed?0:e.pics.length
 if(placed)e.pics.forEach((k,j)=>{let im=images.get(k),q=placeOf(e,'p',j),w=q.w*1000;let it=picture(k,q.x*1000,q.y*1250,w,w*im.height/im.width);it.size=w;it.rot=q.r||0;p.items.push(it)})
 if(n){let cols=n===1?1:n<=4?2:3,rows=Math.ceil(n/cols),H=n===1?520:rows>1?560:360,cw=880/cols,ch=H/rows
  e.pics.forEach((k,j)=>{let im=images.get(k),c=j%cols,r=Math.floor(j/cols),w=Math.min(cw*.86,ch*.82*im.width/im.height);let it=picture(k,500+(c-(cols-1)/2)*cw,y+ch*(r+.5),w,ch*.82);it.size=w;it.rot=(j%2?1:-1)*(2+j%3);p.items.push(it)})
  y+=H+40}
 const size=Math.round(34*st.size/16),lh=size*1.3,lines=wrapLines(e.text,size+'px '+st.font,860)
 let i=0
 while(i<lines.length){let room=Math.floor((1190-y)/lh);if(room<3){p=page();y=90;continue}
  let chunk=lines.slice(i,i+room);i+=chunk.length
  p.items.push(piece('text',500,y+chunk.length*lh/2,size,{text:chunk.join('\n'),font:st.font,color:st.ink,align:'left'}))
  if(i<lines.length){p=page();y=90}}
 const spots=[[855,120,14],[140,1150,-10],[860,1140,8],[150,135,-12],[880,640,10],[120,640,-8]]
 e.stamps.forEach((k,j)=>{if(placed){let q=placeOf(e,'s',j);pages[0].items.push(piece('sticker',q.x*1000,q.y*1250,q.w*1000,{src:k,rot:q.r||0}));return}let [x,yy,r]=spots[j%6],tp=pages[j<2?0:pages.length-1];tp.items.push(piece('sticker',x,yy,190,{src:k,rot:r}))})
 return pages
}

function diaryToAlbum(e){
 async function put(b,create){let ps=diaryPages(e);let empty=b.pages.length===1&&!b.pages[0].items.length,start=empty?0:b.pages.length
  let prev=b.pages;b.pages=empty?ps:[...prev,...ps];for(let k of e.pics)if(!b.photos.some(p=>p.key===k))b.photos.unshift({key:k,name:'日記の写真',date:Date.now()})
  if(create)books.unshift(b)
  if(!await save()){b.pages=prev;if(create)books.shift();alert('保存できませんでした。');return}
  dlg.close();openBook(b,false);n=start;render(true);status(dateLabel(e.date)+'の日記をページにしました')}
 menu('どのアルバムに入れる？');el(dlg,'p','tip','日記の文と写真・シールが、新しいページとして最後に追加されます。あとから自由に動かせます。')
 btn(dlg,'＋ 新しく「日記帳」アルバムを作る',()=>{let b=make('日記帳',1,'#b4865d');b.styleId=2;put(b,true)},'wide primary')
 for(let b of books){let r=btn(dlg,'',()=>put(b,false),'pickrow');if(source(b))el(r,'img').src=source(b);el(r,'strong','',b.title);el(r,'small','',b.pages.length+'ページ')}
}
