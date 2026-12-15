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
function diaryRead(e){
 leaveForDiary();let all=sortedDiary(),i=all.findIndex(x=>x.id===e.id)
 let top=row(app,'row bar');btn(top,'‹ 日記帳',()=>diaryHome(new Date(parseYmd(e.date).getFullYear(),parseYmd(e.date).getMonth(),1)));let g=row(top,'buttons');btn(g,'編集',()=>diaryEdit(e),'primary');btn(g,'⋯',()=>{menu('この日記');btn(dlg,'アルバムのページにする',()=>diaryToAlbum(e),'wide primary');btn(dlg,'画像にして送る（LINE・AirDropなど）',()=>prepare(()=>diaryImages(e)),'wide');btn(dlg,'🗑 この日記を削除',()=>deleteDiary(e),'wide danger')})
 let note=row(app,'note');applyNote(note,e);let h=row(note,'noteHead');el(h,'span','noteDate',dateLabel(e.date));el(h,'span','noteIcons',(e.weather||'')+(e.mood||''))
 if(e.title)el(note,'h2','noteTitle',e.title)
 if(e.pics.length){let ps=row(note,'notePics n'+Math.min(e.pics.length,4));e.pics.forEach((k,j)=>{let im=el(ps,'img');im.src=images.get(k).src;im.alt='写真'+(j+1);im.style.setProperty('--r',((j%2?1:-1)*(1.5+j%3))+'deg')})}
 if(e.text)el(note,'p','noteText',e.text)
 e.stamps.forEach((k,j)=>{let im=el(note,'img','noteStamp s'+(j%4));im.src=images.get(k).src;im.alt=''})
 let acts=row(app,'diaryActs');btn(acts,'✏️ 編集',()=>diaryEdit(e));btn(acts,'📚 アルバムのページにする',()=>diaryToAlbum(e));btn(acts,'🗑 削除',()=>deleteDiary(e),'danger')
 let nav=row(app,'row pager');btn(nav,'‹ 前の日記',()=>diaryRead(all[i-1])).disabled=i<=0;el(nav,'small','',(i+1)+' / '+all.length);btn(nav,'次の日記 ›',()=>diaryRead(all[i+1])).disabled=i>=all.length-1
}

function diaryEdit(e,date){
 leaveForDiary()
 let last=sortedDiary().at(-1),d=e?structuredClone(e):{id:id(),date:date||ymd(new Date()),weather:'',mood:'',title:'',text:'',pics:[],stamps:[],...(last?{paper:last.paper,font:last.font,ink:last.ink,size:last.size}:{})},start=JSON.stringify(d)
 // 下書き：保存しないで閉じても、次に開いたときに戻せる
 const draftKey='album.diaryDraft.'+(e?e.id:'new:'+d.date),base=JSON.stringify({...d,id:0});let restored=false
 try{let dr=JSON.parse(localStorage.getItem(draftKey)||'null');if(dr&&dr.base===base&&JSON.stringify({...dr.d,id:0})!==base){d=dr.d;restored=true}}catch{}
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
 // スタイル（紙・書体・色・大きさ）
 let sb=row(app,'styleBar'),tabsRow=row(sb,'styleTabs'),panel=row(sb,'stylePanel'),tab=''
 const styleTabs=[['paper','📄 紙'],['font','✒️ 書体'],['ink','🎨 色'],['size','🔠 大きさ']]
 function paintStyle(){applyNote(note,d);tabsRow.replaceChildren();for(let [k,n] of styleTabs)btn(tabsRow,n,()=>{tab=tab===k?'':k;paintStyle()},tab===k?'active':'');panel.replaceChildren();panel.hidden=!tab
  if(tab==='paper')for(let [k,n,bg,rule] of D_PAPERS){let b=btn(panel,n,()=>{d.paper=k;if(k==='night')d.ink='#f1ece2';else if(d.ink==='#f1ece2')d.ink='';keepDraft();paintStyle()},'paperSw'+((d.paper||'line')===k?' active':''));b.style.setProperty('--bg',bg);b.style.setProperty('--rule',rule||'transparent');b.dataset.k=k}
  if(tab==='font')for(let [n,f] of D_FONTS){let b=btn(panel,n,()=>{d.font=n;keepDraft();paintStyle()},(d.font||D_FONTS[0][0])===n?'active':'');b.style.fontFamily=f;needFont?.(f,n)}
  if(tab==='ink')for(let c of D_INKS){let b=btn(panel,'',()=>{d.ink=c;keepDraft();paintStyle()},'inkSw'+(dStyle(d).ink===c?' active':''));b.style.background=c;b.ariaLabel='インクの色'}
  if(tab==='size')for(let [k,n] of D_SIZES)btn(panel,n,()=>{d.size=k;keepDraft();paintStyle();grow()},(d.size||'m')===k?'active':'')}
 let note=row(app,'note edit'),h=row(note,'noteHead'),dt=el(h,'input','dateInput');dt.type='date';dt.value=d.date;dt.max=ymd(new Date(Date.now()+864e5*366))
 let wd=el(h,'span','dateWd');const paintWd=()=>{wd.textContent=/^\d{4}-\d\d-\d\d$/.test(dt.value)?'（'+WD[parseYmd(dt.value).getDay()]+'）':''};paintWd();dt.onchange=()=>{paintWd();keepDraft()}
 let chips=(label,list,key)=>{let r=row(note,'chips');el(r,'span','chipLabel',label);for(let v of list){let b=btn(r,v,()=>{d[key]=d[key]===v?'':v;keepDraft();Array.from(r.querySelectorAll('button')).forEach(x=>x.classList.toggle('active',x.textContent===d[key]))},d[key]===v?'active':'');b.ariaLabel=label+' '+v}}
 chips('天気',WEATHER,'weather');chips('気分',MOODS,'mood')
 let ti=el(note,'input','noteTitleIn');ti.type='text';ti.maxLength=60;ti.placeholder='タイトル（なくてもOK）';ti.value=d.title
 let ta=el(note,'textarea','noteArea');ta.maxLength=5000;ta.placeholder='きょうはどんな日だった？';ta.value=d.text
 let pr=row(note,'prompts');el(pr,'span','chipLabel','💡');for(let t of [...D_PROMPTS,'🕒 いまの時刻'])btn(pr,t.replace(/：$/,''),()=>{let ins=t.startsWith('🕒')?new Date().toLocaleTimeString('ja-JP',{hour:'2-digit',minute:'2-digit'})+'　':t.replace(/^\S+ /,'■ ');let pos=ta.selectionStart??ta.value.length,before=ta.value.slice(0,pos);if(!t.startsWith('🕒')&&before&&!before.endsWith('\n'))ins='\n'+ins;ta.focus();ta.setRangeText(ins,pos,ta.selectionEnd??pos,'end');grow();count();keepDraft()})
 let foot=row(note,'row noteFoot'),cc=el(foot,'small','charCount');const count=()=>{cc.textContent=[...ta.value.replace(/\s/g,'')].length+'字'}
 const grow=()=>{ta.style.height='auto';ta.style.height=Math.max(220,ta.scrollHeight+4)+'px'};ta.oninput=()=>{grow();count();keepDraft()};ti.oninput=keepDraft;requestAnimationFrame(grow);count()
 note.append(pr);note.insertBefore(pr,ta);note.insertBefore(foot,ta.nextSibling)
 function sync(){d.date=dt.value;d.title=ti.value;d.text=ta.value}
 let ph=row(note,'row attachHead');el(ph,'span','chipLabel','写真');let pics=row(note,'attach')
 let sh=row(note,'row attachHead');el(sh,'span','chipLabel','シール');let stamps=row(note,'attach stamps')
 function paintAttach(){
  for(let [box,list,max,add] of [[pics,d.pics,6,addPhoto],[stamps,d.stamps,6,addStamp]]){box.replaceChildren()
   list.forEach((k,j)=>{let w=el(box,'span','thumb'+(list===d.pics&&!j&&list.length>1?' main':'')),im=el(w,'img');im.src=images.get(k).src;im.alt='';if(list===d.pics&&j)im.onclick=()=>{list.unshift(...list.splice(j,1));keepDraft();paintAttach()};btn(w,'×',()=>{list.splice(j,1);keepDraft();paintAttach()},'remove').ariaLabel='外す'})
   if(list.length<max)btn(box,'＋',add,'addThumb').ariaLabel='追加'}
 }
 function addPhoto(){sync();menu('写真を入れる');btn(dlg,'端末から選ぶ',()=>{dlg.close();choose(true,keys=>{d.pics.push(...keys.slice(0,6-d.pics.length));keepDraft();paintAttach()})},'wide primary')
  let ps=books.flatMap(b=>b.photos).filter(p=>!p.video&&!d.pics.includes(p.key)).sort((x,y)=>y.date-x.date).slice(0,60)
  if(ps.length){el(dlg,'p','tip','アルバムの写真から');let g=row(dlg,'gallery pickGrid');for(let p of ps){let b=btn(g,'',()=>{dlg.close();if(d.pics.length<6)d.pics.push(p.key);keepDraft();paintAttach()});let im=el(b,'img');im.src=images.get(p.key).src;im.alt=p.name||''}}}
 function addStamp(){sync();menu('シールを貼る');stickerSection(dlg,k=>{dlg.close();if(d.stamps.length<6)d.stamps.push(k);keepDraft();paintAttach()},addStamp)}
 paintAttach();paintStyle()
 if(restored)status('保存していない下書きを戻しました')
 if(d.pics.length>1)el(note,'small','picTip','写真をタップすると、いちばん前（大きく出る写真）にできます')
 if(e)btn(app,'🗑 この日記を削除',()=>deleteDiary(e),'wide danger diaryDel')
 if(!e)setTimeout(()=>ta.focus({preventScroll:true}),50)
}

function wrapLines(text,font,max){let g=cv(1,1).getContext('2d');g.font=font;let out=[]
 for(let para of text.split('\n')){let line='';for(let ch of para){if(line&&g.measureText(line+ch).width>max&&!/[、。，．,.・：；？！?!ー」』）)】〉》ぁぃぅぇぉっゃゅょァィゥェォッャュョ…]/.test(ch)){out.push(line);line=/^[\s　]$/.test(ch)?'':ch}else line+=ch}out.push(line)}
 while(out.length&&!out[out.length-1].trim())out.pop();return out}

function diaryPages(e){
 let st=dStyle(e),pat={line:2,grid:1}[st.p[0]]||0,pages=[],page=()=>{let p={bg:st.p[2],pattern:pat,items:[]};pages.push(p);return p},p=page()
 p.items.push(piece('text',500,92,32,{text:dateLabel(e.date)+'　'+(e.weather||'')+(e.mood||''),font:'sans-serif',color:st.p[0]==='night'?'#b9b3c8':'#86716a'}))
 let y=170;if(e.title){p.items.push(piece('text',500,y,54,{text:e.title,font:st.font,color:st.ink}));y+=90}
 let n=e.pics.length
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
 e.stamps.forEach((k,j)=>{let [x,yy,r]=spots[j%6],tp=pages[j<2?0:pages.length-1];tp.items.push(piece('sticker',x,yy,190,{src:k,rot:r}))})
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
