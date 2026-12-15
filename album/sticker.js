// 自分の写真からシールを作る
let stickerEdit=false
const SHAPES=[['circle','⭕ 丸'],['heart','♡ ハート'],['star','☆ 星'],['square','▢ 四角'],['free','✂ なぞる']]
const BORDERS=[[0,'ふちなし'],[9,'細いふち'],[20,'太いふち']]

function shapePath(shape,lasso){
 let p=new Path2D()
 if(shape==='circle')p.arc(300,300,250,0,Math.PI*2)
 else if(shape==='heart'){p.moveTo(300,535);p.bezierCurveTo(140,430,45,320,58,195);p.bezierCurveTo(72,72,245,40,300,165);p.bezierCurveTo(355,40,528,72,542,195);p.bezierCurveTo(555,320,460,430,300,535);p.closePath()}
 else if(shape==='star'){for(let i=0;i<10;i++){let r=i%2?122:272,t=-Math.PI/2+i*Math.PI/5,x=300+r*Math.cos(t),y=322+r*Math.sin(t);i?p.lineTo(x,y):p.moveTo(x,y)}p.closePath()}
 else if(shape==='square'){let a=55,b=545,r=56;p.moveTo(a+r,a);p.arcTo(b,a,b,b,r);p.arcTo(b,b,a,b,r);p.arcTo(a,b,a,a,r);p.arcTo(a,a,b,a,r);p.closePath()}
 else{if(lasso.length<8)return null;p.moveTo(...lasso[0]);for(let i=1;i<lasso.length-1;i++){let [x,y]=lasso[i],[nx,ny]=lasso[i+1];p.quadraticCurveTo(x,y,(x+nx)/2,(y+ny)/2)}p.closePath()}
 return p
}

function stickerSection(p,onPick,reopen){
 let r=row(p);el(r,'p','stickerHead','マイシール');if(extra.stickers.length)btn(r,stickerEdit?'完了':'整理',()=>{stickerEdit=!stickerEdit;reopen()},'link')
 let g=row(p,'stickerGrid'+(stickerEdit?' editing':''))
 if(!stickerEdit){let make=btn(g,'',()=>stickerMaker(null,k=>onPick(k),reopen),'makeSticker');make.innerHTML='<b>＋</b>写真から作る'}
 for(let k of extra.stickers){let b=btn(g,'',async()=>{
  if(stickerEdit){if(!confirm('このシールをマイシールから消しますか？\nすでに貼ったシールはそのまま残ります。'))return;let prev=extra.stickers;extra.stickers=prev.filter(x=>x!==k);if(!await save())extra.stickers=prev;reopen();return}
  onPick(k)});let im=el(b,'img');im.src=images.get(k).src;im.alt='マイシール'}
 if(!extra.stickers.length)el(p,'p','tip','お気に入りの写真を、丸やハート、指でなぞった形に切り抜いてシールにできます。')
}

async function loadSticker(key){
 let im=images.get(key)
 try{let raw=await readKey('orig:'+key);if(raw&&raw.type.startsWith('image/')&&!/svg/.test(raw.type)){let u=URL.createObjectURL(raw);try{let big=new Image;big.src=u;await big.decode();let s=Math.min(1,1400/Math.max(big.width,big.height)),c=cv(Math.max(1,Math.round(big.width*s)),Math.max(1,Math.round(big.height*s)));c.getContext('2d').drawImage(big,0,0,c.width,c.height);im=c}finally{URL.revokeObjectURL(u)}}}catch{}
 return im
}

async function stickerMaker(srcKey,onDone,onBack){
 if(!srcKey){
  menu('シールにする写真');dlg.className=''
  btn(dlg,'端末から選ぶ',()=>choose(false,([k])=>stickerMaker(k,onDone,onBack)),'wide primary')
  let pics=(a?.photos.length?a.photos:books.flatMap(b=>b.photos)).filter(p=>!p.video).slice(0,60)
  if(pics.length){el(dlg,'p','tip',a?'このアルバムの写真から':'アルバムの写真から');let g=row(dlg,'gallery pickGrid');for(let p of pics){let b=btn(g,'',()=>stickerMaker(p.key,onDone,onBack));let im=el(b,'img');im.src=images.get(p.key).src;im.alt=p.name||'写真'}}
  if(onBack)btn(dlg,'‹ 戻る',onBack,'wide ghost')
  return
 }
 menu('シールを作る');dlg.className='maker';let wait=el(dlg,'p','tip','写真を読み込み中…')
 let im=await loadSticker(srcKey);if(!dlg.open)return;wait.remove()
 let shape='circle',bw=20,zoom=1,ox=0,oy=0,lasso=[],drawing=false,drag=null
 let c=cv(600,600),ctx=c.getContext('2d');c.className='makerCanvas';dlg.append(c)
 let tip=el(dlg,'p','tip makerTip')
 let shapes=row(dlg,'tools makerShapes'),zl=el(dlg,'label','','ズーム'),zr=el(zl,'input');zr.type='range';zr.min=1;zr.max=3;zr.step=.01;zr.value=1;zr.oninput=()=>{zoom=+zr.value;paint()}
 let borders=row(dlg,'tools makerBorders')
 function photo(g,alpha){let s=Math.max(600/im.width,600/im.height)*zoom,w=im.width*s,h=im.height*s;g.save();g.globalAlpha=alpha;g.drawImage(im,300-w/2+ox,300-h/2+oy,w,h);g.restore()}
 function composite(g,path){if(bw){g.save();g.lineJoin='round';g.lineWidth=bw*2;g.strokeStyle='#fff';g.fillStyle='#fff';g.shadowColor='#0000';g.stroke(path);g.fill(path);g.restore()}g.save();g.clip(path);photo(g,1);g.restore()}
 function paint(){
  ctx.clearRect(0,0,600,600)
  let path=drawing?null:shapePath(shape,lasso)
  if(shape==='free'&&(drawing||!path)){photo(ctx,1);if(lasso.length>1){ctx.save();ctx.lineWidth=6;ctx.lineCap=ctx.lineJoin='round';ctx.strokeStyle='#fff';ctx.beginPath();lasso.forEach(([x,y])=>ctx.lineTo(x,y));ctx.stroke();ctx.setLineDash([14,10]);ctx.strokeStyle='#cb466a';ctx.stroke();ctx.restore()}}
  else{photo(ctx,.22);ctx.save();ctx.shadowColor='#2b141e40';ctx.shadowBlur=14;ctx.shadowOffsetY=5;composite(ctx,path);ctx.restore()}
  tip.textContent=shape==='free'?(lasso.length&&!drawing?'もう一度なぞると、やり直せます':'切り抜きたい形を、指でぐるっとなぞってね'):'写真を指で動かして、位置を合わせてね'
  zl.hidden=shape==='free'
  Array.from(shapes.children).forEach((b,i)=>b.classList.toggle('active',SHAPES[i][0]===shape))
  Array.from(borders.children).forEach((b,i)=>b.classList.toggle('active',BORDERS[i][0]===bw))
 }
 for(let [k,t] of SHAPES)btn(shapes,t,()=>{shape=k;if(k==='free'){lasso=[]}paint()})
 for(let [k,t] of BORDERS)btn(borders,t,()=>{bw=k;paint()})
 const pt=e=>{let r=c.getBoundingClientRect();return [(e.clientX-r.left)*600/r.width,(e.clientY-r.top)*600/r.height]}
 c.onpointerdown=e=>{if(!e.isPrimary)return;c.setPointerCapture(e.pointerId);let [x,y]=pt(e);if(shape==='free'){lasso=[[x,y]];drawing=true}else drag={x,y,ox,oy};paint()}
 c.onpointermove=e=>{if(!e.isPrimary)return;let [x,y]=pt(e);if(drawing){let l=lasso[lasso.length-1];if(Math.hypot(x-l[0],y-l[1])>4)lasso.push([x,y]);paint()}else if(drag){ox=clamp(drag.ox+x-drag.x,-600,600);oy=clamp(drag.oy+y-drag.y,-600,600);paint()}}
 c.onpointerup=c.onpointercancel=()=>{if(drawing&&lasso.length<8)lasso=[];drawing=false;drag=null;paint()}
 let r=row(dlg,'row makerFoot');btn(r,'‹ 戻る',()=>onBack?onBack():stickerMaker(null,onDone,onBack),'ghost')
 btn(r,'シールにする',async e=>{
  let path=shapePath(shape,lasso);if(!path){alert('切り抜きたい形を、指でなぞってください');return}
  e.target.disabled=true
  try{let pad=bw+4,big=cv(600+pad*2,600+pad*2),g=big.getContext('2d');g.translate(pad,pad);composite(g,path)
   let d=g.getImageData(0,0,big.width,big.height).data,x0=big.width,y0=big.height,x1=0,y1=0
   for(let y=0;y<big.height;y+=2)for(let x=0;x<big.width;x+=2)if(d[(y*big.width+x)*4+3]>8){if(x<x0)x0=x;if(x>x1)x1=x;if(y<y0)y0=y;if(y>y1)y1=y}
   if(x1<=x0||y1<=y0)throw Error()
   x0=Math.max(0,x0-2);y0=Math.max(0,y0-2);x1=Math.min(big.width,x1+3);y1=Math.min(big.height,y1+3)
   let out=cv(x1-x0,y1-y0);out.getContext('2d').drawImage(big,-x0,-y0)
   let k=id();images.set(k,await decode(out.toDataURL('image/png')));extra.stickers.unshift(k)
   if(!await save()){extra.stickers.shift();images.delete(k);throw Error()}
   onDone(k)
  }catch{e.target.disabled=false;alert('シールを保存できませんでした。端末の空き容量をご確認ください。')}
 },'primary')
 paint()
}
