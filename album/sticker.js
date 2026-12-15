// 自分の写真からシールを作る（形・ふち・色・つや・文字にこだわれる。2本指で拡大・回転）
let stickerEdit=false
const SHAPES=[['circle','⭕ 丸'],['heart','♡ ハート'],['star','☆ 星'],['square','▢ 四角'],['cloud','☁ 雲'],['flower','✿ 花'],['bubble','💬 ふきだし'],['stamp','✉ 切手'],['free','✂ なぞる']]
const BORDERS=[[0,'なし'],[8,'細い'],[16,'ふつう'],[26,'太い']]
const BORDER_COLORS=['#ffffff','#ffd9e3','#fff0a6','#d2ecff','#d8f0cc','#e9dcff','#2b2b2b']
const FILTERS=[['','そのまま'],['retro','レトロ'],['mono','モノクロ'],['vivid','あざやか'],['soft','ふんわり'],['cool','クール']]
const SHINES=[['','なし'],['gloss','つや'],['holo','ホログラム']]
const LABEL_FONTS=[['pop','ポップ','800 VAR "Zen Maru Gothic",sans-serif'],['hand','手書き','600 VAR "Klee One",cursive'],['retro','レトロ','700 VAR "Kaisei Decol",serif']]

function bites(p,pts,r,gap){ // 切手のギザギザ（時計回りに辺をたどり、内側へ半円をくりぬく）
 p.moveTo(...pts[0])
 for(let k=0;k<pts.length;k++){let [x0,y0]=pts[k],[x1,y1]=pts[(k+1)%pts.length],len=Math.hypot(x1-x0,y1-y0),n=Math.max(1,Math.round(len/gap)),th=Math.atan2(y1-y0,x1-x0)
  for(let j=0;j<n;j++){let t=(j+.5)/n,cx=x0+(x1-x0)*t,cy=y0+(y1-y0)*t;p.lineTo(cx-Math.cos(th)*r,cy-Math.sin(th)*r);p.arc(cx,cy,r,th+Math.PI,th,true)}
  p.lineTo(x1,y1)}
 p.closePath()}
function shapePath(shape,lasso){
 let p=new Path2D(),circ=(x,y,r)=>{p.moveTo(x+r,y);p.arc(x,y,r,0,Math.PI*2)}
 if(shape==='circle')p.arc(300,300,250,0,Math.PI*2)
 else if(shape==='heart'){p.moveTo(300,535);p.bezierCurveTo(140,430,45,320,58,195);p.bezierCurveTo(72,72,245,40,300,165);p.bezierCurveTo(355,40,528,72,542,195);p.bezierCurveTo(555,320,460,430,300,535);p.closePath()}
 else if(shape==='star'){for(let i=0;i<10;i++){let r=i%2?122:272,t=-Math.PI/2+i*Math.PI/5,x=300+r*Math.cos(t),y=322+r*Math.sin(t);i?p.lineTo(x,y):p.moveTo(x,y)}p.closePath()}
 else if(shape==='square'){let a=55,b=545,r=56;p.moveTo(a+r,a);p.arcTo(b,a,b,b,r);p.arcTo(b,b,a,b,r);p.arcTo(a,b,a,a,r);p.arcTo(a,a,b,a,r);p.closePath()}
 else if(shape==='cloud'){for(let [x,y,r] of [[300,330,150],[160,370,105],[440,370,105],[225,245,118],[385,255,108],[300,410,120]])circ(x,y,r)}
 else if(shape==='flower'){for(let k=0;k<6;k++){let t=k*Math.PI/3-Math.PI/2;circ(300+Math.cos(t)*158,300+Math.sin(t)*158,112)}circ(300,300,170)}
 else if(shape==='bubble'){let a=60,b=540,t=80,u=440,r=70;p.moveTo(a+r,t);p.arcTo(b,t,b,u,r);p.arcTo(b,u,a,u,r);p.arcTo(a,u,a,t,r);p.arcTo(a,t,b,t,r);p.closePath();p.moveTo(170,420);p.lineTo(300,420);p.lineTo(150,560);p.closePath()}
 else if(shape==='stamp')bites(p,[[70,50],[530,50],[530,550],[70,550]],15,38)
 else{if(lasso.length<8)return null;p.moveTo(...lasso[0]);for(let i=1;i<lasso.length-1;i++){let [x,y]=lasso[i],[nx,ny]=lasso[i+1];p.quadraticCurveTo(x,y,(x+nx)/2,(y+ny)/2)}p.closePath()}
 return p
}
function filterImage(src,kind){
 if(!kind)return src
 let c=cv(src.width,src.height),g=c.getContext('2d');g.drawImage(src,0,0);let img=g.getImageData(0,0,c.width,c.height),d=img.data
 for(let k=0;k<d.length;k+=4){let r=d[k],gg=d[k+1],b=d[k+2],l=.3*r+.59*gg+.11*b
  if(kind==='mono'){let v=(l-128)*1.12+128;r=gg=b=v}
  else if(kind==='retro'){let sr=l*1.07+28,sg=l*.95+14,sb=l*.78;r=r*.35+sr*.65;gg=gg*.35+sg*.65;b=b*.35+sb*.65;r=(r-128)*.9+128+6;gg=(gg-128)*.9+128;b=(b-128)*.9+120}
  else if(kind==='vivid'){r=l+(r-l)*1.4;gg=l+(gg-l)*1.4;b=l+(b-l)*1.4;r=(r-128)*1.08+128;gg=(gg-128)*1.08+128;b=(b-128)*1.08+128}
  else if(kind==='soft'){r=(r-128)*.85+128+22;gg=(gg-128)*.85+128+16;b=(b-128)*.85+128+18}
  else if(kind==='cool'){r=r*.9;gg=gg*.98+4;b=b*1.08+12}
  d[k]=r;d[k+1]=gg;d[k+2]=b}
 g.putImageData(img,0,0);return c}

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
 let base=await loadSticker(srcKey);if(!dlg.open)return;wait.remove()
 let S={shape:'circle',bw:16,bc:'#ffffff',glitter:false,filter:'',shine:'',text:'',tc:'#e0507a',font:'pop'},T={z:1,x:0,y:0,r:0},lasso=[],prevLasso=[],drawing=false,src=base,tab='shape'
 let c=cv(600,600),ctx=c.getContext('2d');c.className='makerCanvas';dlg.append(c)
 let tip=el(dlg,'p','tip makerTip'),tabs=row(dlg,'makerTabs'),panel=row(dlg,'makerPanel')
 const iw=()=>src.width,ih=()=>src.height
 function photo(g,alpha){let s=Math.max(600/iw(),600/ih())*T.z;g.save();g.globalAlpha=alpha;g.translate(300+T.x,300+T.y);g.rotate(T.r);g.drawImage(src,-iw()*s/2,-ih()*s/2,iw()*s,ih()*s);g.restore()}
 function labelFont(size){return LABEL_FONTS.find(f=>f[0]===S.font)[2].replace('VAR',size+'px')}
 function composite(g,path){
  if(S.bw){g.save();g.lineJoin='round';g.lineWidth=S.bw*2;g.strokeStyle=S.bc;g.fillStyle=S.bc;g.stroke(path);g.fill(path)
   if(S.glitter){g.globalCompositeOperation='source-atop';let r=rng(77);for(let k=0;k<900;k++){g.fillStyle=['#ffd76a','#ffffff','#ff9ec4','#9fdcff','#c9a6ff'][k%5];g.globalAlpha=.5+r()*.5;let x=r()*640-20,y=r()*640-20,s=1+r()*3.2;g.beginPath();g.arc(x,y,s,0,7);g.fill()}}
   g.restore()}
  g.save();g.clip(path);photo(g,1);g.restore()
  if(S.text){let size=S.text.length>8?40:52;g.save();g.font=labelFont(size);needFont(labelFont(size).split(' ').slice(2).join(' '),S.text);g.textAlign='center';g.textBaseline='middle';g.lineJoin='round';g.lineWidth=size*.32;g.strokeStyle='#fff';let y=S.shape==='heart'?400:S.shape==='bubble'?260:470;g.strokeText(S.text,300,y,500);g.fillStyle=S.tc;g.fillText(S.text,300,y,500);g.restore()}
  if(S.shine){g.save();g.globalCompositeOperation='source-atop'
   if(S.shine==='gloss'){let gr=g.createLinearGradient(0,0,600,600);gr.addColorStop(0,'#ffffff00');gr.addColorStop(.28,'#ffffff00');gr.addColorStop(.36,'#ffffff8c');gr.addColorStop(.42,'#ffffff00');gr.addColorStop(.5,'#ffffff30');gr.addColorStop(.55,'#ffffff00');g.fillStyle=gr;g.fillRect(-40,-40,680,680)}
   else{let gr=g.createLinearGradient(0,600,600,0);['#ff6ec7','#ffd36e','#7cffb2','#6ec8ff','#b36eff','#ff6ec7'].forEach((col,k)=>gr.addColorStop(k/5,col));g.globalAlpha=.28;g.fillStyle=gr;g.fillRect(-40,-40,680,680)}
   g.restore()}
 }
 function paint(){
  ctx.clearRect(0,0,600,600)
  let path=drawing?null:shapePath(S.shape,lasso)
  if(S.shape==='free'&&(drawing||!path)){photo(ctx,1);if(lasso.length>1){ctx.save();ctx.lineWidth=6;ctx.lineCap=ctx.lineJoin='round';ctx.strokeStyle='#fff';ctx.beginPath();lasso.forEach(([x,y])=>ctx.lineTo(x,y));ctx.stroke();ctx.setLineDash([14,10]);ctx.strokeStyle='#cb466a';ctx.stroke();ctx.restore()}}
  else{photo(ctx,.22);ctx.save();ctx.shadowColor='#2b141e40';ctx.shadowBlur=14;ctx.shadowOffsetY=5;let o=cv(600,600);composite(o.getContext('2d'),path);ctx.drawImage(o,0,0);ctx.restore()}
  tip.textContent=S.shape==='free'?(lasso.length&&!drawing?'もう一度なぞるとやり直せます。2本指で写真を拡大・回転':'1本指で形をなぞる／2本指で写真を拡大・回転・移動'):'1本指で移動／2本指でつまんで拡大・回転'
 }
 function tabsPaint(){tabs.replaceChildren();for(let [k,n] of [['shape','形'],['border','ふち'],['finish','仕上げ'],['text','文字']])btn(tabs,n,()=>{tab=k;tabsPaint()},tab===k?'active':'');panelPaint()}
 function panelPaint(){panel.replaceChildren()
  if(tab==='shape'){let g=row(panel,'shapeGrid');for(let [k,n] of SHAPES)btn(g,n,()=>{S.shape=k;if(k==='free')lasso=[];panelPaint();paint()},S.shape===k?'active':'')
   let r=row(panel,'tools');btn(r,'↺ 位置をもとに戻す',()=>{T={z:1,x:0,y:0,r:0};paint()})}
  if(tab==='border'){let r=row(panel,'tools');for(let [k,n] of BORDERS)btn(r,n,()=>{S.bw=k;panelPaint();paint()},S.bw===k?'active':'')
   el(panel,'p','tip','ふちの色');let cr=row(panel,'colors');for(let col of BORDER_COLORS){let b=btn(cr,'',()=>{S.bc=col;if(!S.bw)S.bw=16;panelPaint();paint()},S.bc===col?'picked':'');b.style.background=col;b.ariaLabel='ふちの色'}
   let gl=row(panel,'tools');btn(gl,S.glitter?'✨ キラキラ：オン':'✨ キラキラ：オフ',()=>{S.glitter=!S.glitter;if(!S.bw)S.bw=16;panelPaint();paint()},S.glitter?'active':'')}
  if(tab==='finish'){el(panel,'p','tip','写真の色');let r=row(panel,'tools');for(let [k,n] of FILTERS)btn(r,n,()=>{S.filter=k;src=filterImage(base,k);panelPaint();paint()},S.filter===k?'active':'')
   el(panel,'p','tip','光り方');r=row(panel,'tools');for(let [k,n] of SHINES)btn(r,n,()=>{S.shine=k;panelPaint();paint()},S.shine===k?'active':'')}
  if(tab==='text'){let inp=el(panel,'input');inp.type='text';inp.maxLength=14;inp.placeholder='例：HAPPY／なまえ／2026.12';inp.value=S.text;inp.oninput=()=>{S.text=inp.value.trim();paint()}
   let r=row(panel,'tools');for(let [k,n] of LABEL_FONTS)btn(r,n,()=>{S.font=k;panelPaint();paint()},S.font===k?'active':'')
   let cr=row(panel,'colors');for(let col of ['#e0507a','#ff8a3d','#f2b233','#3fa877','#3d7fd6','#8a5cd6','#3b3035']){let b=btn(cr,'',()=>{S.tc=col;panelPaint();paint()},S.tc===col?'picked':'');b.style.background=col;b.ariaLabel='文字の色'}}
 }
 // 指の操作：1本＝移動（なぞる形では線を描く）、2本＝拡大・回転・移動
 const pts=new Map;let G=null
 const pt=e=>{let r=c.getBoundingClientRect();return [(e.clientX-r.left)*600/r.width,(e.clientY-r.top)*600/r.height]}
 const startG=()=>{let P=[...pts.values()],m=mid(P);return {m,d:P.length>1?dist(P):0,a:P.length>1?Math.atan2(P[1][1]-P[0][1],P[1][0]-P[0][0]):0,T:{...T}}}
 c.onpointerdown=e=>{e.preventDefault();try{c.setPointerCapture(e.pointerId)}catch{}pts.set(e.pointerId,pt(e))
  if(pts.size===2){if(drawing){drawing=false;lasso=prevLasso}G=startG();paint();return}
  if(pts.size>2)return
  if(S.shape==='free'){prevLasso=lasso;lasso=[pt(e)];drawing=true}else G=startG();paint()}
 c.onpointermove=e=>{if(!pts.has(e.pointerId))return;pts.set(e.pointerId,pt(e))
  if(drawing){let [x,y]=pt(e),l=lasso[lasso.length-1];if(Math.hypot(x-l[0],y-l[1])>4)lasso.push([x,y]);paint();return}
  if(!G)return;let P=[...pts.values()],m=mid(P),k=1,da=0
  if(P.length>1&&G.d){k=dist(P)/G.d;da=Math.atan2(P[1][1]-P[0][1],P[1][0]-P[0][0])-G.a}
  let z=clamp(G.T.z*k,.3,6);k=z/G.T.z
  let vx=G.m[0]-(300+G.T.x),vy=G.m[1]-(300+G.T.y),cs=Math.cos(da),sn=Math.sin(da)
  T={z,r:G.T.r+da,x:m[0]-300-(vx*cs-vy*sn)*k,y:m[1]-300-(vx*sn+vy*cs)*k};T.x=clamp(T.x,-900,900);T.y=clamp(T.y,-900,900);paint()}
 c.onpointerup=c.onpointercancel=e=>{if(!pts.delete(e.pointerId))return
  if(drawing&&!pts.size){drawing=false;if(lasso.length<8)lasso=prevLasso}
  G=pts.size?startG():null;paint()}
 c.onwheel=e=>{e.preventDefault();T.z=clamp(T.z*(e.deltaY<0?1.08:1/1.08),.3,6);paint()}
 let r=row(dlg,'row makerFoot');btn(r,'‹ 戻る',()=>onBack?onBack():stickerMaker(null,onDone,onBack),'ghost')
 btn(r,'シールにする',async e=>{
  let path=shapePath(S.shape,lasso);if(!path){alert('切り抜きたい形を、指でなぞってください');return}
  e.target.disabled=true
  try{let pad=S.bw+4,big=cv(600+pad*2,600+pad*2),g=big.getContext('2d');g.translate(pad,pad);composite(g,path)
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
 tabsPaint();paint()
}
