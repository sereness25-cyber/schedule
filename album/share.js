// 他の人と共有する（画像で送る／アルバムごと送る）。サーバーは使わず、LINE・AirDrop・メールなどで送る
const ro=b=>!!b?.shared?.readonly
const safeName=s=>(s||'album').replace(/[\\/:*?"<>|\s]+/g,'_').slice(0,40)
const sizeText=n=>n>1048576?(n/1048576).toFixed(1)+'MB':Math.max(1,Math.round(n/1024))+'KB'
const toBlob=(c,type='image/jpeg',q=.9)=>new Promise((ok,no)=>c.toBlob(b=>b?ok(b):no(Error()),type,q))
async function rawImage(key,max=1600){
 let raw=await readKey('orig:'+key).catch(()=>null)
 if(raw&&raw.type.startsWith('image/')&&!/svg/.test(raw.type)){let u=URL.createObjectURL(raw);try{let im=new Image;im.src=u;await im.decode();let s=Math.min(1,max/Math.max(im.width,im.height)),c=cv(Math.max(1,Math.round(im.width*s)),Math.max(1,Math.round(im.height*s)));c.getContext('2d').drawImage(im,0,0,c.width,c.height);return c}catch{}finally{URL.revokeObjectURL(u)}}
 return images.get(key)
}

function shareMenu(b){
 menu('「'+b.title+'」を共有');el(dlg,'p','tip','LINE・AirDrop・メールなどで送れます。')
 if(!ro(b)){btn(dlg,b.together?'👥　みんなで編集（招待する）':'👥　みんなで編集する',()=>b.together?inviteMenu(b):togetherMenu(b),'wide primary');el(dlg,'p','tip','招待した人と、同じアルバムを一緒に編集できます。');el(dlg,'hr')}
 btn(dlg,'🖼　ページを画像で送る',()=>prepare(()=>albumImages(b)),'wide')
 el(dlg,'p','tip','表紙と各ページが画像になります。アプリがない人も、そのまま見られます。')
 if(ro(b)){el(dlg,'p','tip','このアルバムは「見るだけ」で受け取ったので、アルバムごと送ることはできません。');return}
 el(dlg,'hr');btn(dlg,'📚　アルバムごと送る',()=>packMenu(b),'wide')
 el(dlg,'p','tip','相手も「わたしのアルバム」で、表紙からページをめくって見られます。')
}

function packMenu(b){
 menu('アルバムごと送る')
 let check=(text,on)=>{let l=el(dlg,'label','checkRow'),c=el(l,'input');c.type='checkbox';c.checked=on;el(l,'span','',text);return c}
 let only=check('見るだけにする（相手は編集できません）',true),vids=b.photos.some(p=>p.video)?check('動画も入れる（ファイルが大きくなります）',false):null
 btn(dlg,'送る準備をする',()=>prepare(()=>albumFile(b,{readonly:only.checked,videos:!!vids?.checked})),'wide primary')
 el(dlg,'p','tip','受け取った人は、ファイルを「ファイル」アプリに保存してから、わたしのアルバムの「受け取ったアルバムを開く」で開きます。写真はきれいなまま、少し軽くして送ります。')
 btn(dlg,'‹ 戻る',()=>shareMenu(b),'wide ghost')
}

async function prepare(make){
 let busy=el(document.body,'dialog');busy.textContent='送る準備をしています…';busy.oncancel=e=>e.preventDefault();busy.showModal();let files
 try{files=await make();if(!files.length)throw Error()}catch{alert('準備できませんでした。端末の空き容量をご確認ください。');return}finally{busy.close();busy.remove()}
 menu('送る準備ができました');el(dlg,'p','tip',files.length+'個のファイル（合計 '+sizeText(files.reduce((s,f)=>s+f.size,0))+'）')
 let can=false;try{can=!!navigator.canShare?.({files})}catch{}
 const save=()=>files.forEach((f,i)=>setTimeout(()=>download(f,f.name),i*350))
 btn(dlg,can?'送る（LINE・AirDropなど）':'端末に保存する',async()=>{if(!can){save();return}try{await navigator.share({files});dlg.close();status('共有しました')}catch(e){if(e.name!=='AbortError'){alert('送れませんでした。「端末に保存する」から保存して送ってください。')}}},'wide primary')
 if(can)btn(dlg,'端末に保存する',save,'wide')
}

async function coverCanvas(b){
 let c=cv(1200,1500);cover(c,b)
 if(!b.photo&&source(b)){let im=new Image;im.src=source(b);try{await im.decode();let g=c.getContext('2d'),x=220,y=301,w=792,h=693;g.fillStyle=b.color;g.fillRect(195,286,846,739);g.fillStyle='#fff8ea';g.fillRect(x-13,y-13,w+26,h+26);g.drawImage(im,x,y,w,h)}catch{}}
 return c
}
async function printPhoto(key,k){
 let c=cv(1200,1500),g=c.getContext('2d'),im=await rawImage(key);g.fillStyle='#fffaf0';g.fillRect(0,0,1200,1500)
 let s=Math.min(1044/im.width,1226/im.height),w=im.width*s,h=im.height*s,x=(1200-w)/2,y=700-h/2
 g.save();g.shadowColor='#39211535';g.shadowBlur=24;g.shadowOffsetY=9;g.fillStyle='white';g.fillRect(x-17,y-17,w+34,h+34);g.restore();g.drawImage(im,x,y,w,h)
 g.fillStyle='#765f56';g.textAlign='center';g.font='36px serif';g.fillText('—   '+String(k).padStart(2,'0')+'   —',600,1424);return c
}
async function albumImages(b){
 let name=safeName(b.title),out=[],add=async(c,i)=>out.push(new File([await toBlob(c)],name+'-'+String(i).padStart(2,'0')+'.jpg',{type:'image/jpeg'}))
 await add(await coverCanvas(b),0)
 if(b.pages.some(p=>p.items.length)){let i=0;for(let p of b.pages.slice(0,40)){let c=cv(1200,1500);draw(c,p);await add(c,++i)}}
 else{let i=0;for(let p of b.photos.filter(p=>!p.video).slice(0,40))await add(await printPhoto(p.key,i+1),++i)}
 return out
}

async function albumFile(b,{readonly,videos}){
 let data=structuredClone(b);data.id=id();data.star=false;data.shared={readonly,at:Date.now()};delete data.locked;delete data.together;data.pages.forEach(p=>delete p.pid)
 if(!videos)data.photos=data.photos.filter(p=>!p.video)
 let meta={format:'album2',books:[data],extra:null,files:[]},parts=[]
 for(let k of refs([data])){
  let thumb=blobData(images.get(k).src),raw=await readKey('orig:'+k).catch(()=>null),isVid=data.photos.some(p=>p.key===k&&p.video)
  if(raw&&raw.type.startsWith('video/')&&!isVid)raw=null
  if(raw&&raw.type.startsWith('image/')){let c=await rawImage(k,1600);if(c instanceof HTMLCanvasElement)raw=await toBlob(c,'image/jpeg',.86)}
  if(isVid&&!raw)throw Error()
  meta.files.push([k,thumb.size,thumb.type,raw?.size||0,raw?.type||'']);parts.push(thumb);if(raw)parts.push(raw)
 }
 let json=new TextEncoder().encode(JSON.stringify(meta)),prefix=new ArrayBuffer(8),v=new DataView(prefix);v.setUint32(0,0x57414c32);v.setUint32(4,json.length)
 return [new File([prefix,json,...parts],safeName(b.title)+'.walbum',{type:'application/octet-stream'})]
}

async function diaryImages(e){
 let ps=diaryPages(e),out=[]
 for(let [i,p] of ps.entries()){let c=cv(1200,1500);draw(c,p);out.push(new File([await toBlob(c)],'diary-'+e.date+(ps.length>1?'-'+(i+1):'')+'.jpg',{type:'image/jpeg'}))}
 return out
}
async function pageImage(p,k){let c=cv(1200,1500);draw(c,p);return [new File([await toBlob(c)],safeName(a.title)+'-'+k+'.jpg',{type:'image/jpeg'})]}
function receive(){$('restore').value='';$('restore').click()}
