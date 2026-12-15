// アルバムらしさ：テーマ台紙・写真の飾り・柄テープ・スタンプ・手書きフォント・本を開く演出
const FONTS=[['明朝体','serif'],['ゴシック','sans-serif'],['丸文字','"Zen Maru Gothic",ui-rounded,sans-serif'],['手書き風','"Klee One",cursive'],['やわらか手書き','"Yomogi",cursive'],['レトロ','"Kaisei Decol",serif'],['ドット','"DotGothic16",monospace']]
const TAPE_COLORS=['#d98c8c','#e8b4bf','#d5a047','#9fb98f','#709780','#77a5bd','#9b85ac','#c9b79c','#3d4a63']
const TAPE_PATTERNS=[['dot','ドット'],['stripe','ストライプ'],['check','チェック'],['flower','花'],['grid','方眼'],['plain','無地']]
function rng(a){return()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
const strSeed=s=>{let h=7;for(let i=0;i<s.length;i++)h=Math.imul(h^s.charCodeAt(i),16777619);return h>>>0}

// ---- 手書きフォントの読み込み ----
const fontDone=new Set;let fontT=0
function needFont(font,text){
 let fam=font.match(/"([^"]+)"/);if(!fam||!document.fonts)return
 let spec='40px "'+fam[1]+'"';try{if(document.fonts.check(spec,text))return}catch{return}
 let key=spec+'|'+text;if(fontDone.has(key))return;fontDone.add(key)
 document.fonts.load(spec,text).then(()=>{clearTimeout(fontT);fontT=setTimeout(()=>{if($('paper'))repaint()},80)}).catch(()=>{})
}
function preloadFonts(){for(let b of books)for(let p of b.pages)for(let i of p.items){if(i.type==='text')needFont(i.font,i.text);if(i.caption)needFont(FONTS[3][1],i.caption);if(i.type==='stamp')needFont(stampFont(i),i.text)}}

// ---- テーマ台紙 ----
const KUSUMI=['#e7d5d1','#d3dce2','#d9ddcf','#e6ddd2','#ddd3e0','#d8cfc4']
const PAPERS={
 kraft:{name:'クラフト紙',bg:'#c8a57a',tex(g,r){for(let i=0;i<5200;i++){g.fillStyle=r()<.5?'#6b4a2a':'#f4e2c4';g.globalAlpha=.08+r()*.18;g.fillRect(r()*1000,r()*1250,1+r()*2.4,1+r()*1.4)}g.globalAlpha=.14;g.strokeStyle='#5c3d20';g.lineWidth=1.3;for(let i=0;i<260;i++){let x=r()*1000,y=r()*1250,a=r()*6.3,l=6+r()*22;g.beginPath();g.moveTo(x,y);g.lineTo(x+Math.cos(a)*l,y+Math.sin(a)*l);g.stroke()}}},
 grid:{name:'方眼',bg:'#fbfaf4',direct(c){for(let x=0;x<=1000;x+=40){c.fillStyle=x%200?'#9db4c832':'#7d99b25a';c.fillRect(x,0,x%200?1.5:2.5,1250)}for(let y=25;y<=1250;y+=40){c.fillStyle=(y-25)%200?'#9db4c832':'#7d99b25a';c.fillRect(0,y,1000,(y-25)%200?1.5:2.5)}}},
 antique:{name:'アンティーク',bg:'#ead9b6',tex(g,r){let v=g.createRadialGradient(500,625,330,500,625,860);v.addColorStop(0,'#0000');v.addColorStop(1,'#7a4f1e66');g.fillStyle=v;g.fillRect(0,0,1000,1250)
  for(let i=0;i<9;i++){let x=r()*1000,y=r()*1250,s=30+r()*110,gr=g.createRadialGradient(x,y,0,x,y,s);gr.addColorStop(0,'#8a5a2212');gr.addColorStop(.7,'#8a5a220c');gr.addColorStop(1,'#0000');g.fillStyle=gr;g.fillRect(x-s,y-s,s*2,s*2)}
  for(let i=0;i<180;i++){g.fillStyle='#7a4f1e';g.globalAlpha=.05+r()*.18;g.beginPath();g.arc(r()*1000,r()*1250,.6+r()*2.6,0,7);g.fill()}
  g.globalAlpha=.06;for(let i=0;i<3000;i++){g.fillStyle=r()<.5?'#000':'#fff';g.fillRect(r()*1000,r()*1250,1.5,1.5)}}},
 black:{name:'黒台紙',bg:'#26221f',dark:true,tex(g,r){g.globalAlpha=.07;for(let i=0;i<6000;i++){g.fillStyle=r()<.5?'#fff':'#000';g.fillRect(r()*1000,r()*1250,1.6,1.6)}g.globalAlpha=1;g.strokeStyle='#ffffff10';g.lineWidth=2;g.strokeRect(36,36,928,1178)}},
 stars:{name:'星空',bg:'#1a2342',dark:true,tex(g,r){let v=g.createLinearGradient(0,0,0,1250);v.addColorStop(0,'#0e1530');v.addColorStop(.6,'#22305a');v.addColorStop(1,'#3d4a7a');g.fillStyle=v;g.fillRect(0,0,1000,1250)
  for(let i=0;i<320;i++){g.fillStyle='#fff';g.globalAlpha=.25+r()*.65;g.beginPath();g.arc(r()*1000,r()*1250,.5+r()*1.6,0,7);g.fill()}
  g.globalAlpha=1;for(let i=0;i<12;i++){let x=r()*1000,y=r()*1100,s=7+r()*12;g.shadowColor='#fff8d0';g.shadowBlur=14;g.fillStyle='#fff6d8';g.beginPath();g.moveTo(x,y-s);g.quadraticCurveTo(x,y,x+s,y);g.quadraticCurveTo(x,y,x,y+s);g.quadraticCurveTo(x,y,x-s,y);g.quadraticCurveTo(x,y,x,y-s);g.fill()}
  g.shadowBlur=26;g.shadowColor='#fff3c4';g.fillStyle='#fdf3cf';g.beginPath();g.arc(830,150,46,0,7);g.fill();g.shadowBlur=0;g.globalCompositeOperation='destination-out';g.beginPath();g.arc(852,134,42,0,7);g.fill();g.globalCompositeOperation='source-over'}},
 linen:{name:'くすみカラー',bg:KUSUMI[0],colors:KUSUMI,tex(g,r){g.globalAlpha=.05;g.fillStyle='#000';for(let y=0;y<1250;y+=4)g.fillRect(0,y+r()*2,1000,1);for(let x=0;x<1000;x+=4)g.fillRect(x+r()*2,0,1,1250);g.globalAlpha=.08;for(let i=0;i<2500;i++){g.fillStyle=r()<.5?'#fff':'#000';g.fillRect(r()*1000,r()*1250,1.5,1.5)}}},
 lace:{name:'レース',bg:'#f5ece0',direct(c){c.save();c.fillStyle='#fffdf9';c.strokeStyle='#d8c2aa';c.lineWidth=2
  const edge=(len,fn)=>{for(let t=0;t<len;t+=50)fn(t)}
  edge(1000,x=>{for(let y of [0,1250]){c.beginPath();c.arc(x+25,y,30,0,7);c.fill();c.stroke();c.beginPath();c.arc(x+25,y+(y?-14:14),5,0,7);c.stroke()}})
  edge(1250,y=>{for(let x of [0,1000]){c.beginPath();c.arc(x,y+25,30,0,7);c.fill();c.stroke();c.beginPath();c.arc(x+(x?-14:14),y+25,5,0,7);c.stroke()}})
  c.setLineDash([6,8]);c.strokeStyle='#d9c3ad';c.strokeRect(58,58,884,1134);c.restore()}},
 gingham:{name:'ギンガム',bg:'#ffffff',colors:['#e8a5b3','#9fc0d8','#a8c49a','#e7c07a'],direct(c,p){c.save();c.fillStyle=p.tint||'#e8a5b3';c.globalAlpha=.28;for(let x=0;x<1000;x+=60)c.fillRect(x,0,30,1250);for(let y=0;y<1250;y+=60)c.fillRect(0,y,1000,30);c.restore()}},
}
const texCache=new Map
function isDarkPage(p){return PAPERS[p.paper]?.dark||p.bg==='#303b44'}
function drawPaper(c,p){
 c.fillStyle=p.bg;c.fillRect(0,0,1000,1250)
 let d=PAPERS[p.paper]
 if(!d){if(p.pattern){c.fillStyle='#98774e32';for(let y=35;y<1250;y+=40){if(p.pattern===1){for(let x=20;x<1000;x+=40)c.fillRect(x,y,3,3)}else c.fillRect(0,y,1000,2)}}return}
 if(d.tex){let k=p.paper;if(!texCache.has(k)){let t=cv(1000,1250),g=t.getContext('2d');d.tex(g,rng(strSeed(k)));texCache.set(k,t)}c.drawImage(texCache.get(k),0,0)}
 if(d.direct)d.direct(c,p)
}

// ---- 写真の飾りと形 ----
const PHOTO_SHAPES=[['rect','元の比率'],['square','正方形'],['round','角丸'],['circle','丸'],['heart','ハート']]
const PHOTO_FRAMES=[['none','なし'],['white','白ふち'],['polaroid','ポラロイド'],['deckle','ギザふち'],['corners','フォトコーナー'],['tape','テープ留め']]
function shapePath2(shape,w,h){let p=new Path2D(),x=-w/2,y=-h/2
 if(shape==='circle')p.ellipse(0,0,w/2,h/2,0,0,Math.PI*2)
 else if(shape==='heart'){let s=w/520;p.moveTo(0,235*s);p.bezierCurveTo(-160*s,130*s,-255*s,20*s,-242*s,-105*s);p.bezierCurveTo(-228*s,-228*s,-55*s,-260*s,0,-135*s);p.bezierCurveTo(55*s,-260*s,228*s,-228*s,242*s,-105*s);p.bezierCurveTo(255*s,20*s,160*s,130*s,0,235*s);p.closePath()}
 else if(shape==='round'){let r=Math.min(w,h)*.09;p.roundRect?p.roundRect(x,y,w,h,r):p.rect(x,y,w,h)}
 else p.rect(x,y,w,h)
 return p}
function deckle(w,h,pad){let p=new Path2D(),x0=-w/2-pad,y0=-h/2-pad,x1=w/2+pad,y1=h/2+pad,s=Math.max(8,pad*.7),n
 p.moveTo(x0,y0);n=Math.round((x1-x0)/s);for(let i=1;i<=n;i++)p.quadraticCurveTo(x0+(i-.5)*(x1-x0)/n,y0-s*.45,x0+i*(x1-x0)/n,y0)
 n=Math.round((y1-y0)/s);for(let i=1;i<=n;i++)p.quadraticCurveTo(x1+s*.45,y0+(i-.5)*(y1-y0)/n,x1,y0+i*(y1-y0)/n)
 n=Math.round((x1-x0)/s);for(let i=1;i<=n;i++)p.quadraticCurveTo(x1-(i-.5)*(x1-x0)/n,y1+s*.45,x1-i*(x1-x0)/n,y1)
 n=Math.round((y1-y0)/s);for(let i=1;i<=n;i++)p.quadraticCurveTo(x0-s*.45,y1-(i-.5)*(y1-y0)/n,x0,y1-i*(y1-y0)/n)
 p.closePath();return p}
function shade(c,scale,k=1){c.shadowColor='#25160044';c.shadowBlur=14*scale*k;c.shadowOffsetY=8*scale*k}
function drawPhoto(c,i,im,scale){
 let shape=i.shape||(i.crop?'square':'rect'),frame=i.frame||(i.border?'white':'none')
 if(frame==='polaroid'&&!['rect','square'].includes(shape))shape='square'
 let w=i.size,h=shape==='rect'?(i.ar?w/i.ar:w*im.height/im.width):w,sx=0,sy=0,sw=im.width,sh=im.height
 if(shape!=='rect'){let z=Math.min(sw,sh);sx=(sw-z)/2;sy=(sh-z)/2;sw=sh=z}
 let pad=Math.max(10,w*.04),ow=w,oh=h,dy=0
 if(frame==='polaroid'){pad=w*.055;let bottom=w*.24;ow=w+pad*2;oh=h+pad+bottom;dy=-(bottom-pad)/2;c.save();shade(c,scale);c.fillStyle='#fffefa';c.fillRect(-ow/2,-oh/2,ow,oh);c.restore()
  if(i.caption){let f=Math.max(14,bottom*.36);c.save();c.font=f+'px '+FONTS[3][1];needFont(FONTS[3][1],i.caption);c.fillStyle='#4a4040';c.textAlign='center';c.textBaseline='middle';c.fillText(i.caption,0,oh/2-bottom/2,w);c.restore()}}
 else if(frame==='white'){c.save();shade(c,scale);c.fillStyle='white';if(shape==='rect'||shape==='square'){ow=w+pad*2;oh=h+pad*2;c.fillRect(-ow/2,-oh/2,ow,oh)}else{let p=shapePath2(shape,w,h);c.lineJoin='round';c.lineWidth=pad*2;c.strokeStyle='white';c.stroke(p);c.fill(p);ow=w+pad*2;oh=h+pad*2}c.restore()}
 else if(frame==='deckle'){pad=Math.max(14,w*.06);ow=w+pad*2.6;oh=h+pad*2.6;c.save();shade(c,scale);c.fillStyle='#fbf8f0';c.fill(deckle(w,h,pad*1.3));c.restore()}
 else if(frame==='none'||frame==='corners'||frame==='tape'){c.save();shade(c,scale,.6);c.fillStyle='#0000';let p=shapePath2(shape,w,h);c.fillStyle='#fff';c.fill(p);c.restore()}
 c.save();c.translate(0,dy);c.clip(shapePath2(shape,w,h));let fr=fitRect(im.width,im.height,w,h,i.fit);c.drawImage(im,-w/2+fr.x,-h/2+fr.y,fr.w,fr.h);c.restore()
 if(i.video){let r=Math.max(22,Math.min(w,h)*.11);c.save();c.translate(0,dy);c.fillStyle='#1b1419a8';c.beginPath();c.arc(0,0,r,0,Math.PI*2);c.fill();c.strokeStyle='#fffc';c.lineWidth=Math.max(2,r*.08);c.stroke();c.fillStyle='#fff';c.beginPath();c.moveTo(-r*.32,-r*.45);c.lineTo(r*.52,0);c.lineTo(-r*.32,r*.45);c.closePath();c.fill();c.restore()}
 if(frame==='corners'){let s=Math.max(26,w*.11);c.save();c.fillStyle=i.cc||'#2e2724';c.shadowColor='#0004';c.shadowBlur=3*scale;for(let [kx,ky] of [[-1,-1],[1,-1],[1,1],[-1,1]]){let x=kx*(w/2+s*.18),y=ky*(h/2+s*.18);c.beginPath();c.moveTo(x,y);c.lineTo(x-kx*s,y);c.lineTo(x,y-ky*s);c.closePath();c.fill()}c.restore();ow=w+s*.4;oh=h+s*.4}
 if(frame==='tape'){let tw=Math.max(90,w*.36);for(let [kx,r] of [[-1,-40],[1,40]]){c.save();c.translate(kx*w/2*.86,-h/2+tw*.02);c.rotate(r*Math.PI/180);drawTape(c,{size:tw,color:i.tc||'#e8b4bf',pattern:i.tp||'stripe'});c.restore()}oh=h+tw*.3}
 return [ow,oh]
}

// ---- マスキングテープ ----
function drawTape(c,i){let w=i.size,h=w*.26,teeth=7,r=rng(strSeed(String(Math.round(w))+i.color)),p=new Path2D()
 p.moveTo(-w/2,-h/2);p.lineTo(w/2,-h/2);for(let t=1;t<=teeth;t++)p.lineTo(w/2+(t%2?-1:1)*h*.05-r()*h*.04,-h/2+t*h/teeth)
 p.lineTo(-w/2,h/2);for(let t=1;t<=teeth;t++)p.lineTo(-w/2+(t%2?1:-1)*h*.05+r()*h*.04,h/2-t*h/teeth);p.closePath()
 c.save();c.clip(p);c.globalAlpha=.84;c.fillStyle=i.color;c.fillRect(-w/2-9,-h/2,w+18,h);c.fillStyle='#ffffff8c';c.strokeStyle='#ffffff80'
 let pat=i.pattern||'dot'
 if(pat==='dot')for(let j=-5;j<=5;j++){c.beginPath();c.arc(w*j/11,0,h*.09,0,7);c.fill()}
 if(pat==='stripe'){c.lineWidth=h*.16;for(let x=-w/2-h;x<w/2+h;x+=h*.42){c.beginPath();c.moveTo(x,h/2);c.lineTo(x+h,-h/2);c.stroke()}}
 if(pat==='check'){c.globalAlpha=.32;c.fillStyle='#fff';for(let x=-w/2;x<w/2;x+=h*.5)c.fillRect(x,-h/2,h*.25,h);for(let y=-h/2;y<h/2;y+=h*.5)c.fillRect(-w/2,y,w,h*.25)}
 if(pat==='flower'){for(let x=-w/2+h*.4;x<w/2;x+=h*.8){let y=(Math.round(x/h)%2?.18:-.18)*h;for(let k=0;k<5;k++){c.beginPath();c.arc(x+Math.cos(k*1.2566)*h*.1,y+Math.sin(k*1.2566)*h*.1,h*.075,0,7);c.fill()}c.fillStyle='#f6d36b';c.beginPath();c.arc(x,y,h*.05,0,7);c.fill();c.fillStyle='#ffffff8c'}}
 if(pat==='grid'){c.lineWidth=1.6;for(let x=-w/2;x<w/2;x+=h*.25){c.beginPath();c.moveTo(x,-h/2);c.lineTo(x,h/2);c.stroke()}for(let y=-h/2;y<h/2;y+=h*.25){c.beginPath();c.moveTo(-w/2,y);c.lineTo(w/2,y);c.stroke()}}
 c.globalAlpha=.18;c.fillStyle='#fff';c.fillRect(-w/2,-h/2,w,h*.18);c.restore();return [w,h]}

// ---- スタンプ ----
const stampFont=i=>i.style==='date'?'"DotGothic16",monospace':'"Kaisei Decol",serif'
const stampCache=new Map
function drawStamp(c,i){
 let f=stampFont(i);needFont(f,i.text)
 if(i.style==='date'){c.save();c.font='bold '+i.size+'px '+f;c.textAlign='center';c.textBaseline='middle';let w=c.measureText(i.text).width;c.shadowColor='#ff8a3d';c.shadowBlur=i.size*.35;c.fillStyle=i.color||'#ff7b22';c.globalAlpha=.92;c.fillText(i.text,0,0);c.shadowBlur=0;c.globalAlpha=.28;c.fillStyle='#fff1c0';c.fillText(i.text,0,0);c.restore();return [w+10,i.size*1.1]}
 let key=[i.style,i.text,i.color,i.size,document.fonts?.check?.('40px "Kaisei Decol"',i.text)].join('|')
 if(!stampCache.has(key)){if(stampCache.size>60)stampCache.clear()
  let m=cv(10,10).getContext('2d');m.font='bold '+i.size+'px '+f;let lines=i.text.split('\n'),tw=Math.max(...lines.map(t=>m.measureText(t).width)),lh=i.size*1.15,th=lh*lines.length
  let round=i.style==='circle',W=round?Math.max(tw,th)+i.size*1.4:tw+i.size*1.1,H=round?W:th+i.size*.8,o=cv(Math.ceil(W+8),Math.ceil(H+8)),g=o.getContext('2d'),r=rng(strSeed(key))
  g.translate(o.width/2,o.height/2);g.strokeStyle=g.fillStyle=i.color||'#c0392b';g.lineWidth=Math.max(3,i.size*.08)
  if(round){g.beginPath();g.arc(0,0,W/2-2,0,7);g.stroke();g.lineWidth/=2;g.beginPath();g.arc(0,0,W/2-i.size*.28,0,7);g.stroke()}else{g.beginPath();g.roundRect?g.roundRect(-W/2+2,-H/2+2,W-4,H-4,i.size*.18):g.rect(-W/2+2,-H/2+2,W-4,H-4);g.stroke()}
  g.font='bold '+i.size+'px '+f;g.textAlign='center';g.textBaseline='middle';lines.forEach((t,k)=>g.fillText(t,0,(k-(lines.length-1)/2)*lh))
  g.globalCompositeOperation='destination-out';for(let k=0;k<W*H/260;k++){g.globalAlpha=.25+r()*.75;g.beginPath();g.arc((r()-.5)*W,(r()-.5)*H,.6+r()*2.2,0,7);g.fill()}
  stampCache.set(key,o)}
 let o=stampCache.get(key);c.save();c.globalAlpha=.88;c.drawImage(o,-o.width/2,-o.height/2);c.restore();return [o.width,o.height]
}
const today2=()=>{let d=new Date();return "'"+String(d.getFullYear()).slice(2)+' '+String(d.getMonth()+1).padStart(2,' ')+' '+String(d.getDate()).padStart(2,'0')}
const STAMPS=[['📅 日付',()=>({style:'date',text:today2(),color:'#ff7b22',size:54})],['MEMORIES',()=>({style:'rubber',text:'MEMORIES',color:'#b5443a',size:50})],['HAPPY DAY',()=>({style:'rubber',text:'HAPPY DAY',color:'#2f4f7a',size:48})],['TRIP',()=>({style:'rubber',text:'TRIP',color:'#3f6b52',size:56})],['LOVE',()=>({style:'circle',text:'LOVE',color:'#c0506e',size:46})],['おでかけ',()=>({style:'rubber',text:'おでかけ',color:'#9a5a2a',size:50})],['記念日',()=>({style:'circle',text:'記念日',color:'#b5443a',size:44})],['日付の丸印',()=>{let d=new Date();return {style:'circle',text:d.getFullYear()+'\n'+(d.getMonth()+1)+'.'+d.getDate(),color:'#2f4f7a',size:38}}]]

// ---- メニュー ----
function previewCanvas(w,h,fn){let c=cv(w*2,h*2),g=c.getContext('2d');g.scale(2,2);fn(g);c.style.width=w+'px';return c}
function decoMenu(){
 menu('シール・テープ・スタンプ')
 stickerSection(dlg,k=>{dlg.close();change(()=>add(piece('sticker',500,560,360,{src:k})))},decoMenu)
 el(dlg,'p','stickerHead','スタンプ');let s=row(dlg,'tools stampRow')
 for(let [t,mk] of STAMPS)btn(s,t,()=>{dlg.close();let d=mk();change(()=>add(piece('stamp',500,240,d.size,d)))})
 el(dlg,'p','stickerHead','マスキングテープ');let tg=row(dlg,'tapeGrid')
 TAPE_PATTERNS.forEach(([pt,name],k)=>{let color=TAPE_COLORS[(k*2+1)%TAPE_COLORS.length],b=btn(tg,'',()=>{dlg.close();change(()=>add(piece('tape',500,190,300,{rot:-8,color,pattern:pt})))});b.ariaLabel=name+'のテープ';b.append(previewCanvas(120,44,g=>{g.translate(60,22);drawTape(g,{size:108,color,pattern:pt})}))})
 el(dlg,'p','tip','貼ったあとに、柄と色を変えられます。')
 el(dlg,'p','stickerHead','絵文字シール');let r=row(dlg,'tools');for(let text of ['🌷','🌿','🐈','☕','🌙','✨','🎀','🍓','🌸','🧸','💌','🌈'])btn(r,text,()=>{dlg.close();change(()=>add(piece('text',500,500,156,{text})))}).style.fontSize='24px'
}
function photoStyle(i){
 menu('写真の飾りと形')
 let pv=row(dlg,'photoPreview'),c=cv(360,360);pv.append(c);let g=c.getContext('2d');g.fillStyle=pg().bg;g.fillRect(0,0,360,360);g.translate(180,180);let im=images.get(i.src),t={...i,size:200,rot:0};drawPhoto(g,t,im,.36)
 el(dlg,'p','stickerHead','形');let r=row(dlg,'tools');for(let [k,n] of PHOTO_SHAPES)btn(r,n,()=>{change(()=>{i.shape=k;delete i.crop});photoStyle(i)},(i.shape||(i.crop?'square':'rect'))===k?'active':'')
 el(dlg,'p','stickerHead','飾り');r=row(dlg,'tools');for(let [k,n] of PHOTO_FRAMES)btn(r,n,()=>{change(()=>{i.frame=k;delete i.border});photoStyle(i)},(i.frame||(i.border?'white':'none'))===k?'active':'')
 let f=i.frame||(i.border?'white':'none')
 if(f==='polaroid'){let l=el(dlg,'label','','ひとこと'),inp=el(l,'input');inp.type='text';inp.maxLength=30;inp.placeholder='例：海へ行った日';inp.value=i.caption||'';inp.onchange=()=>{change(()=>i.caption=inp.value.trim());photoStyle(i)}}
 if(f==='corners'){el(dlg,'p','tip','コーナーの色');palette(dlg,['#2e2724','#f4ede2','#b08a4a','#8a3b3b','#2f4f7a'],k=>{change(()=>i.cc=k);photoStyle(i)})}
 if(f==='tape'){el(dlg,'p','tip','テープの色');palette(dlg,TAPE_COLORS,k=>{change(()=>i.tc=k);photoStyle(i)})}
}
function tapeStyle(i){menu('テープの柄と色');let r=row(dlg,'tools');for(let [k,n] of TAPE_PATTERNS)btn(r,n,()=>{change(()=>i.pattern=k);tapeStyle(i)},(i.pattern||'dot')===k?'active':'');palette(dlg,TAPE_COLORS,k=>{change(()=>i.color=k);tapeStyle(i)})}
function stampForm(i){menu('スタンプを編集');let t=el(dlg,i.style==='circle'?'textarea':'input');if(t.tagName==='INPUT')t.type='text';else t.rows=2;t.maxLength=24;t.value=i.text
 palette(dlg,i.style==='date'?['#ff7b22','#e5484d','#f2b233']:['#b5443a','#2f4f7a','#3f6b52','#c0506e','#9a5a2a','#3b3535'],k=>{change(()=>i.color=k);stampForm(i)})
 btn(dlg,'決定',()=>{if(!t.value.trim())return;dlg.close();change(()=>i.text=t.value.trim())},'wide primary')}

function paperMenu(){menu('台紙を選ぶ')
 el(dlg,'p','stickerHead','テーマ台紙');let g=row(dlg,'paperGrid')
 for(let [k,d] of Object.entries(PAPERS)){let b=btn(g,'',()=>{if(d.colors)return paperColors2(k);dlg.close();change(()=>{let p=pg();p.paper=k;p.bg=d.bg;p.pattern=0})},pg().paper===k?'active':'');b.append(previewCanvas(64,80,c=>{c.scale(.064,.064);drawPaper(c,{paper:k,bg:d.bg,tint:d.colors?.[0]})}));el(b,'small','',d.name)}
 el(dlg,'p','stickerHead','シンプル');palette(dlg,paperColors,bg=>{dlg.close();change(()=>{let p=pg();delete p.paper;delete p.tint;p.bg=bg})});let t=row(dlg,'tools');['無地','ドット','罫線'].forEach((s,k)=>btn(t,s,()=>{dlg.close();change(()=>{let p=pg();delete p.paper;p.pattern=k})},!pg().paper&&pg().pattern===k?'active':''))
 el(dlg,'hr');btn(dlg,'この台紙を全ページに使う',()=>{if(!confirm('すべてのページの台紙を、いまのページと同じにしますか？'))return;dlg.close();change(()=>{let p=pg();for(let q of a.pages){q.bg=p.bg;q.pattern=p.pattern;if(p.paper){q.paper=p.paper;if(p.tint)q.tint=p.tint;else delete q.tint}else{delete q.paper;delete q.tint}}})},'wide')}
function paperColors2(k){let d=PAPERS[k];menu(d.name);let g=row(dlg,'paperGrid')
 for(let col of d.colors){let b=btn(g,'',()=>{dlg.close();change(()=>{let p=pg();p.paper=k;p.pattern=0;if(k==='gingham'){p.bg=d.bg;p.tint=col}else{p.bg=col;delete p.tint}})});b.append(previewCanvas(64,80,c=>{c.scale(.064,.064);drawPaper(c,{paper:k,bg:k==='gingham'?d.bg:col,tint:col})}))}
 btn(dlg,'‹ 戻る',paperMenu,'wide ghost')}

// ---- 本棚から本を開く演出 ----
function openAnim(src,b,done){
 if(matchMedia('(prefers-reduced-motion: reduce)').matches||!src.animate)return done()
 let r=src.getBoundingClientRect(),W=Math.min(innerWidth*.74,innerHeight*.6*.757),H=W/.757
 let ov=el(document.body,'div','bookOpen'),bk=el(ov,'div','boBook'),pg0=el(bk,'div','boPage'),cov=el(bk,'div','boCover')
 el(pg0,'span','boTitle',b.title);el(pg0,'span','boSub',countMedia(b.photos))
 let face=src.cloneNode(true);face.querySelectorAll('canvas').forEach((cc,k)=>{let o=src.querySelectorAll('canvas')[k];cc.getContext('2d').drawImage(o,0,0)});face.className=src.className+' boFace';cov.append(face)
 Object.assign(bk.style,{left:(innerWidth-W)/2+'px',top:(innerHeight-H)/2+'px',width:W+'px',height:H+'px'})
 let sx=r.width/W,sy=r.height/H,tx=r.left+r.width/2-innerWidth/2,ty=r.top+r.height/2-innerHeight/2
 ov.animate([{background:'#2a1a2000'},{background:'#2a1a2066'}],{duration:400,fill:'forwards'})
 bk.animate([{transform:`translate(${tx}px,${ty}px) scale(${sx},${sy})`},{transform:'none'}],{duration:420,easing:'cubic-bezier(.3,.7,.2,1)',fill:'forwards'})
 let flip=cov.animate([{transform:'perspective(1800px) rotateY(0)'},{transform:'perspective(1800px) rotateY(-168deg)'}],{delay:380,duration:620,easing:'cubic-bezier(.45,.05,.35,1)',fill:'forwards'})
 flip.onfinish=()=>{done();ov.animate([{opacity:1},{opacity:0}],{duration:220,fill:'forwards'}).onfinish=()=>ov.remove()}
 ov.onclick=()=>{flip.finish()}
}
