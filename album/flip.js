function turnable(sheet,total,index,makeNext,show){
 const parent=sheet.parentNode,reduced=matchMedia('(prefers-reduced-motion: reduce)').matches
 let start=null,dir=0,progress=0,back,fold,busy=false,dead=false,frameId
 const valid=d=>Math.abs(d)===1&&index+d>=0&&index+d<total
 function clean(){
  back?.remove();fold?.remove();back=fold=null
  sheet.style.clipPath='';sheet.style.webkitClipPath=''
  parent.classList.remove('turning');dir=progress=0
 }
 function position(d,p){
  if(!valid(d)||reduced)return
  if(d!==dir){
   clean();dir=d
   back=makeNext(index+d);back.className='leaf nextLeaf';parent.prepend(back)
   fold=el(parent,'div','leaf fold');parent.classList.add('turning')
  }
  progress=p
  const wave=Math.sin(Math.PI*p),edge=100*(d===1?1-p:p),bend=wave*1.6*d
  const cut=d===1?'polygon(0 0,'+(edge+bend)+'% 0,'+edge+'% 50%,'+(edge-bend)+'% 100%,0 100%)':'polygon('+(edge+bend)+'% 0,100% 0,100% 100%,'+(edge-bend)+'% 100%)'
  sheet.style.clipPath=cut;sheet.style.webkitClipPath=cut
  const size=wave*19
  fold.style.width=size+'%';fold.style.left=(edge-(d===1?0:size))+'%'
  fold.style.transform='skewX('+(-Math.atan(bend*.02*sheet.clientWidth/sheet.clientHeight))+'rad)'
  fold.style.background='linear-gradient('+(d===1?90:270)+'deg,#b9ad9e,#eddfcc 10%,#fffdf6 43%,#faf4eb 85%,#e6dbca)'
  fold.style.boxShadow=(d*6)+'px 0 14px #25191147,'+(-d*4)+'px 0 12px #32241820'
 }
 function move(d,commit=true,manual=false){
  if(dead||busy||start||!valid(d))return
  if(reduced){if(commit)show(index+d);return}
  const from=d===dir?progress:0,to=commit?1:0,begin=performance.now(),duration=manual?100+180*Math.abs(to-from):320
  busy=true
  function frame(now){
   if(dead||!sheet.isConnected){clean();return}
   let f=clamp((now-begin)/duration,0,1)
   let ease=manual?1-Math.pow(1-f,3):.5-.5*Math.cos(Math.PI*f)
   position(d,from+(to-from)*ease)
   if(f<1){frameId=requestAnimationFrame(frame);return}
   let next=back;clean();busy=false
   if(commit)show(index+d,next)
  }
  frameId=requestAnimationFrame(frame)
 }
 move.cancel=()=>{dead=true;start=null;cancelAnimationFrame(frameId);clean()}
 sheet.draggable=false;sheet.style.touchAction='pan-y pinch-zoom';sheet.style.webkitUserSelect='none';sheet.style.userSelect='none'
 sheet.addEventListener('touchmove',e=>{if(start&&start.axis==='x'&&e.cancelable)e.preventDefault()},{passive:false})
 sheet.onpointerdown=e=>{
  if(dead||!e.isPrimary||busy||start||e.button!==0)return
  let r=sheet.getBoundingClientRect()
  start={x:e.clientX,y:e.clientY,id:e.pointerId,t:performance.now(),width:r.width,edge:(e.clientX-r.left)/r.width,max:0,last:0,axis:''}
  sheet.setPointerCapture(e.pointerId)
 }
 sheet.onpointermove=e=>{
  if(!start||start.id!==e.pointerId)return
  let dx=start.x-e.clientX,dy=start.y-e.clientY,ax=Math.abs(dx),ay=Math.abs(dy)
  start.max=Math.max(start.max,ax,ay)
  if(!start.axis&&start.max>=6)start.axis=ax>ay*.7?'x':'y'
  if(start.axis!=='x')return
  const d=Math.sign(dx);start.last=dx
  if(!valid(d)||ax<3){clean();return}
  position(d,Math.min(.995,ax/start.width))
 }
 sheet.onpointerup=sheet.onpointercancel=sheet.onlostpointercapture=e=>{
  if(!start||start.id!==e.pointerId)return
  let s=start;start=null
  if(e.type!=='pointerup'){if(dir)move(dir,false,true);return}
  let dx=s.x-e.clientX,dy=s.y-e.clientY,ax=Math.abs(dx),dt=performance.now()-s.t
  if(Math.max(s.max,ax,Math.abs(dy))<8){
   if(dt<500){if(s.edge<.35)move(-1);else if(s.edge>.65)move(1)}
   return
  }
  let d=Math.sign(dx)
  if(s.axis==='y'||!valid(d)||ax<Math.abs(dy)*.7||dir&&dir!==d){if(dir)move(dir,false,true);return}
  const commit=ax>Math.min(s.width*.14,56)||(dt<380&&ax>=18&&ax>=s.max*.6)
  if(commit||dir)move(d,commit,true)
 }
 return move
}
function photoReader(b,photos,custom=false,first=0,host=null){
 let length=custom?b.pages.length:photos.length,serial=0
 if(!length)return
 let i=first,markKey='album.mark.'+b.id+(custom?':p':':f'),mark=0
 try{mark=+localStorage.getItem(markKey)||0}catch{}
 if(mark>length)mark=0
 const BACK=length+1
 function page(k){
  let c=cv(1120,1400),ctx=c.getContext('2d')
  if(k===BACK){backCover(c,b);return c}
  if(!k){cover(c,b);if(!b.photo&&source(b)){
   let im=new Image;im.onload=()=>{let x=205,y=281,w=740,h=647;ctx.fillStyle=b.color;ctx.fillRect(182,267,790,690);ctx.fillStyle='#fff8ea';ctx.fillRect(x-12,y-12,w+24,h+24);ctx.drawImage(im,0,0,im.width,im.height, x,y,w,h)};im.src=source(b)
  }return c}
  if(custom){draw(c,b.pages[k-1]);return c}
  let photo=photos[k-1]
  function print(im){
   ctx.fillStyle='#fffaf0';ctx.fillRect(0,0,c.width,c.height)
   let scale=Math.min(974/im.width,1144/im.height),w=im.width*scale,h=im.height*scale,x=(1120-w)/2,y=654-h/2
   ctx.save();ctx.shadowColor='#39211535';ctx.shadowBlur=22;ctx.shadowOffsetY=8;ctx.fillStyle='white';ctx.fillRect(x-16,y-16,w+32,h+32);ctx.restore();ctx.drawImage(im,x,y,w,h)
   ctx.fillStyle='#765f56';ctx.textAlign='center';ctx.font='34px serif';ctx.fillText('—   '+String(k).padStart(2,'0')+'   —',560,1329)
  }
  print(images.get(photo.key))
  if(!photo.video)readKey('orig:'+photo.key).then(async blob=>{if(!blob||!c.isConnected)return;let u=URL.createObjectURL(blob);try{let im=new Image;im.src=u;await im.decode();if(c.isConnected)print(im)}finally{URL.revokeObjectURL(u)}}).catch(()=>{})
  return c
 }
 let shift
 let box=host||dlg;if(host){host.replaceChildren();host.className='reader inlineReader'}else{menu(b.title);dlg.className='reader'}
 const live=()=>host?host.isConnected:dlg.open
 let stage=row(box,'leafStage'),nav=row(box,'row readNav')
 let prev=btn(nav,'‹ 前へ',()=>shift(-1)),counter=el(nav,'small'),next=btn(nav,'開く ›',()=>shift(1),'primary')
 counter.setAttribute('aria-live','polite')
 let range=el(box,'input');range.type='range';range.min=0;range.max=BACK;range.ariaLabel='ページ移動'
 let foot=row(box,'readFoot')
 btn(foot,'表紙',()=>show(0),'ghost')
 if(mark&&!first)btn(foot,'🔖 しおりのページへ',()=>show(mark),'markBtn');else el(foot,'span','readTip','左右にスワイプでめくる')
 btn(foot,'裏表紙',()=>show(BACK),'ghost')
 range.onchange=()=>show(+range.value)
 function show(k,ready){
  if(!live()||k<0||k>BACK)return
  shift?.cancel();i=k
  let sheet=ready||page(i);sheet.className='paperFront';stage.replaceChildren(sheet)
  if(i&&i<=length&&!custom&&photos[i-1].video)movieControl(stage,photos[i-1])
  if(i&&i<=length&&custom){
   let clips=b.pages[i-1].items.map(t=>b.photos.find(p=>p.video&&p.key===t.src)).filter(Boolean)
   if(clips.length){let links=row(stage,'clipLinks');clips.forEach((p,j)=>btn(links,'▶ 動画 '+(j+1),()=>{movieControl(stage,p);let play=stage.querySelector('.playMovie');play.click();play.remove()}))}
  }
  if(i&&i<=length){mark=i;try{localStorage.setItem(markKey,i)}catch{}el(stage,'i','ribbon')}
  shift=turnable(sheet,BACK+1,i,page,show)
  prev.disabled=!i;next.disabled=i===BACK;next.textContent=i?'次へ ›':'開く ›'
  counter.textContent=i===BACK?'裏表紙':i?i+' / '+length:'表紙　·　'+length+'ページ';range.value=i
  foot.firstChild.disabled=!i;foot.lastChild.disabled=i===BACK
 }
 const key=e=>{if(e.target.tagName==='INPUT')return;if(['ArrowLeft','ArrowRight'].includes(e.key)){e.preventDefault();shift(e.key==='ArrowLeft'?-1:1)}}
 if(host){const onKey=e=>{if(!host.isConnected){removeEventListener('keydown',onKey);return}if(!dlg.open)key(e)};addEventListener('keydown',onKey)}
 else{dlg.onkeydown=key;dlg.onclose=()=>{shift?.cancel();dlg.onkeydown=null;dlg.className='';dlg.onclose=null;dlg.replaceChildren()}}
 show(i)
}
