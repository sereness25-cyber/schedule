// ピンチで拡大縮小・写真の位置合わせ・昔のアルバムのようなポケット
// 枠(W×H)の中に写真をどう置くか。st={z:ズーム,x,y:0〜1の位置}
function fitRect(iw,ih,W,H,st){let s=Math.max(W/iw,H/ih)*Math.max(1,st?.z||1),w=iw*s,h=ih*s;return {x:(W-w)*(st?.x??.5),y:(H-h)*(st?.y??.5),w,h}}
function applyFit(img,im,W,H,st){let r=fitRect(im.naturalWidth||im.width,im.naturalHeight||im.height,W,H,st);Object.assign(img.style,{position:'absolute',left:r.x/W*100+'%',top:r.y/H*100+'%',width:r.w/W*100+'%',height:r.h/H*100+'%',maxWidth:'none',objectFit:'fill',inset:'auto'})}
const dist=P=>Math.hypot(P[0][0]-P[1][0],P[0][1]-P[1][1]),mid=P=>P.length>1?[(P[0][0]+P[1][0])/2,(P[0][1]+P[1][1])/2]:P[0]

// 指1本で位置、2本でつまんで拡大縮小
function framer(box,info,st,onChange,onNoRoom){
 let pts=new Map,g=null
 box.style.touchAction='none'
 const start=()=>{let P=[...pts.values()];return {r:box.getBoundingClientRect(),z:st.z||1,x:st.x??.5,y:st.y??.5,d0:P.length>1?dist(P):0,m0:mid(P)}}
 box.onpointerdown=e=>{e.preventDefault();try{box.setPointerCapture(e.pointerId)}catch{}pts.set(e.pointerId,[e.clientX,e.clientY]);g=start()}
 box.onpointermove=e=>{if(!pts.has(e.pointerId)||!g)return;pts.set(e.pointerId,[e.clientX,e.clientY]);let P=[...pts.values()],{iw,ih,W,H}=info(),z=g.z
  if(P.length>1&&g.d0)z=clamp(g.z*dist(P)/g.d0,1,5)
  let m=mid(P),s=Math.max(W/iw,H/ih)*z,ow=iw*s-W,oh=ih*s-H
  // 枠と写真の形が同じで動かす余白がないときは、少し拡大して動かせるようにする
  if(P.length===1&&ow<=.5&&oh<=.5&&Math.hypot(m[0]-g.m0[0],m[1]-g.m0[1])>6){z=g.z=Math.max(g.z,1.25);s=Math.max(W/iw,H/ih)*z;ow=iw*s-W;oh=ih*s-H;onNoRoom?.()}
  st.z=z;st.x=ow>.5?clamp(g.x-(m[0]-g.m0[0])*(W/g.r.width)/ow,0,1):.5;st.y=oh>.5?clamp(g.y-(m[1]-g.m0[1])*(H/g.r.height)/oh,0,1):.5;onChange(false)}
 box.onpointerup=box.onpointercancel=e=>{if(!pts.delete(e.pointerId))return;if(pts.size)g=start();else{g=null;onChange(true)}}
 box.onwheel=e=>{e.preventDefault();st.z=clamp((st.z||1)*(e.deltaY<0?1.08:1/1.08),1,5);onChange(true)}
}

// 写真の中の位置・ズームを決める画面（ページの写真・ポケットの写真）
function cropMenu(i,aspect,title='写真の位置と大きさ'){
 menu(title);let tip=el(dlg,'p','tip','指でつまんで拡大・縮小、ドラッグで写真の位置を動かせます。')
 let im=images.get(i.src),box=row(dlg,'framer'),pic=el(box,'img');pic.src=im.src;pic.alt='';pic.draggable=false
 let st={...(i.fit||{})},ar=i.ar,W=1000,H
 const info=()=>({iw:im.width,ih:im.height,W,H})
 const show=()=>applyFit(pic,im,W,H,st)
 const setAspect=v=>{aspect=v;box.style.aspectRatio=v;H=1000/v;show()}
 setAspect(aspect)
 if(i.type==='pocket'&&i.style&&i.style!=='film'){let cover=el(box,'div','pocketCover');cover.style.background=(i.color||'#fffaf3')+'d9';cover.style.color=isDarkColor(i.color||'#fffaf3')?'#fff':'#4a3a32';cover.textContent='ここはポケットに隠れます'}
 framer(box,info,st,()=>show(),()=>{tip.textContent='写真が枠いっぱいなので、少し拡大しました。ドラッグで位置を動かせます。';tip.classList.add('flash')})
 // 四角い写真は、枠の形を変えて切り抜ける
 let shape=i.type==='photo'?(i.shape||(i.crop?'square':'rect')):''
 if(shape==='rect'&&i.frame!=='polaroid'){el(dlg,'p','tip','枠の形');let fr=row(dlg,'tools frameShapes'),own=im.width/im.height
  const opts=[['写真のまま',0],['横長',4/3],['ワイド',16/9],['縦長',3/4],['正方形',1]]
  const paint=()=>{[...fr.children].forEach((b,j)=>b.classList.toggle('active',(opts[j][1]||0)===(ar||0)))}
  for(let [n,v] of opts)btn(fr,n,()=>{ar=v||undefined;setAspect(v||own);paint()});paint()}
 let r=row(dlg,'tools');btn(r,'元に戻す',()=>{for(let k in st)delete st[k];show()});btn(r,'決定',()=>{dlg.close();change(()=>{if(shape==='rect'){if(ar)i.ar=+ar.toFixed(4);else delete i.ar}if((st.z||1)<=1.001&&Math.abs((st.x??.5)-.5)<.002&&Math.abs((st.y??.5)-.5)<.002)delete i.fit;else i.fit={z:+(st.z||1).toFixed(3),x:+(st.x??.5).toFixed(3),y:+(st.y??.5).toFixed(3)}})},'primary')
}
function photoAspect(i){let im=images.get(i.src),shape=i.shape||(i.crop?'square':'rect');if(i.frame==='polaroid'&&!['rect','square'].includes(shape))shape='square';return shape==='rect'?(i.ar||im.width/im.height):1}

// ---- ページの上でのピンチ（2本指で、選んだ素材の大きさと向きを変える）----
const touches=new Map;let pinch=null
function sizeRange(i){return ['art','pen'].includes(i.type)?[.1,5]:i.type==='text'||i.type==='stamp'?[10,400]:[10,1600]}
function hitIndex(x,y,pad=18){for(let j=boxes.length-1;j>=0;j--){let b=boxes[j],dx=x-b.x,dy=y-b.y,cs=Math.cos(b.rad),sn=Math.sin(b.rad);if(Math.abs(dx*cs+dy*sn)<b.w/2+pad&&Math.abs(dy*cs-dx*sn)<b.h/2+pad)return j}return -1}
function pinchStart(){
 let P=[...touches.values()];if(P.length<2)return false
 if(sel<0||!item()){let m=mid(P);sel=hitIndex(m[0],m[1],40);if(sel<0){let j=hitIndex(P[0][0],P[0][1]);sel=j}}
 if(sel<0||!item())return false
 drag=null;pinch={d0:dist(P),a0:Math.atan2(P[1][1]-P[0][1],P[1][0]-P[0][0]),size:item().size,rot:item().rot,pushed:false};controls();repaint();return true}
function pinchMove(){let P=[...touches.values()],i=item();if(P.length<2||!i||!pinch)return
 if(!pinch.pushed){before();pinch.pushed=true}
 let [lo,hi]=sizeRange(i),d=dist(P),an=Math.atan2(P[1][1]-P[0][1],P[1][0]-P[0][0])
 i.size=clamp(pinch.size*d/pinch.d0,lo,hi);let r=pinch.rot+(an-pinch.a0)*180/Math.PI;r=((r+180)%360+360)%360-180;if(Math.abs(r)<3)r=0;i.rot=Math.round(r);repaint()}
function pinchEnd(){if(!pinch)return;if(touches.size<2){let p=pinch;pinch=null;if(p.pushed)save();controls();repaint()}}

// ---- ポケット ----
const POCKET_STYLES=[['film','透明ポケット'],['paper','紙ポケット'],['lace','レースポケット']]
const POCKET_COLORS=['#c9a77c','#e7c9c3','#b9c8d4','#c3cdb4','#e4d6b8','#3d4a63']
function drawPocket(c,i,scale){
 let w=i.size,h=w*(i.ar||1.4),style=i.style||'film',im=i.src&&images.get(i.src),pad=w*.045,ow=w+pad*2,oh=h+pad*2
 const photo=(dy=0)=>{if(!im)return;let r=fitRect(im.width,im.height,w,h,i.fit);c.save();c.beginPath();c.rect(-w/2,-h/2+dy,w,h);c.clip();c.drawImage(im,-w/2+r.x,-h/2+dy+r.y,r.w,r.h);c.restore()}
 const empty=(dy=0)=>{if(im)return;c.save();c.strokeStyle='#8a7a7055';c.lineWidth=3;c.setLineDash([12,10]);c.strokeRect(-w/2+10,-h/2+10+dy,w-20,h-20);c.fillStyle='#8a7a7088';c.font=Math.max(18,w*.07)+'px sans-serif';c.textAlign='center';c.textBaseline='middle';c.fillText('＋ 写真',0,dy);c.restore()}
 if(style==='film'){
  c.save();c.fillStyle='#00000014';c.fillRect(-ow/2,-oh/2,ow,oh);c.restore()
  c.save();c.shadowColor='#0000002a';c.shadowBlur=6*scale;c.shadowOffsetY=3*scale;c.fillStyle=im?'#fff':'#ffffff55';c.fillRect(-w/2,-h/2,w,h);c.restore()
  photo();empty()
  let gl=c.createLinearGradient(-ow/2,-oh/2,ow/2,oh/2);gl.addColorStop(0,'#ffffff40');gl.addColorStop(.32,'#ffffff12');gl.addColorStop(.36,'#ffffff38');gl.addColorStop(.44,'#ffffff0a');gl.addColorStop(1,'#ffffff22')
  c.fillStyle=gl;c.fillRect(-ow/2,-oh/2,ow,oh)
  c.strokeStyle='#ffffffb0';c.lineWidth=2.5;c.strokeRect(-ow/2,-oh/2,ow,oh)
  c.save();c.strokeStyle='#ffffff99';c.setLineDash([2,5]);c.lineWidth=2;c.strokeRect(-ow/2+5,-oh/2+5,ow-10,oh-10);c.restore()
  c.fillStyle='#ffffffcc';c.fillRect(-ow/2,-oh/2,ow,4);c.fillStyle='#0000001f';c.fillRect(-ow/2,-oh/2+4,ow,2)
  return [ow,oh]}
 // 紙・レースのポケット：写真が上から少しのぞく（全体の高さが枠に収まるように写真を少し小さく）
 h=h/1.27;let peek=h*.34,ph=h*.72,col=i.color||(style==='lace'?'#fffaf3':POCKET_COLORS[0]),cy=pad-.6*peek;c.translate(0,-cy)
 let ptop=-h/2-peek+pad,top=h/2-ph-peek*.2+pad,pw=w+pad*2,nr=Math.min(w*.11,60),body=new Path2D()
 c.save();c.shadowColor='#25160033';c.shadowBlur=10*scale;c.shadowOffsetY=5*scale;c.fillStyle=im?'#fff':'#ffffff66';c.fillRect(-w/2,ptop,w,h);c.restore()
 if(im){let r=fitRect(im.width,im.height,w,h,i.fit);c.save();c.beginPath();c.rect(-w/2,ptop,w,h);c.clip();c.drawImage(im,-w/2+r.x,ptop+r.y,r.w,r.h);c.restore()}
 else{c.save();c.strokeStyle='#8a7a7055';c.lineWidth=3;c.setLineDash([12,10]);c.strokeRect(-w/2+10,ptop+10,w-20,top-ptop+20);c.fillStyle='#8a7a70aa';c.font=Math.max(18,w*.07)+'px sans-serif';c.textAlign='center';c.textBaseline='middle';c.fillText('＋ 写真',0,(ptop+top)/2-nr*.3);c.restore()}
 body.moveTo(-pw/2,top);body.lineTo(-nr,top);body.arc(0,top,nr,Math.PI,0,true);body.lineTo(pw/2,top);body.lineTo(pw/2,top+ph);body.lineTo(-pw/2,top+ph);body.closePath()
 c.save();c.shadowColor='#2516003d';c.shadowBlur=12*scale;c.shadowOffsetY=-2*scale;c.fillStyle=col;c.fill(body);c.restore()
 if(style==='paper'){let r=rng(strSeed(col));c.save();c.clip(body);c.globalAlpha=.1;for(let k=0;k<ph*pw/90;k++){c.fillStyle=r()<.5?'#000':'#fff';c.fillRect(-pw/2+r()*pw,top+r()*ph,2,2)}c.restore()}
 if(style==='lace'){c.save();c.strokeStyle='#d9c3ad';c.lineWidth=1.5;c.stroke(body);c.fillStyle=col;for(let x=-pw/2;x<=pw/2+1;x+=pw/14){c.beginPath();c.arc(x,top+ph,pw/28,0,Math.PI);c.fill();c.stroke();c.beginPath();c.arc(x,top+ph+pw/60,pw/120,0,7);c.stroke()}c.restore()}
 let m=pad*.9,yy=top+m*.6;c.save();c.strokeStyle=isDarkColor(col)?'#ffffff88':'#5b463566';c.setLineDash([9,7]);c.lineWidth=2.4;c.beginPath();c.moveTo(nr+m*.4,yy);c.lineTo(pw/2-m,yy);c.lineTo(pw/2-m,top+ph-m);c.lineTo(-pw/2+m,top+ph-m);c.lineTo(-pw/2+m,yy);c.lineTo(-nr-m*.4,yy);c.stroke();c.restore()
 if(i.label){c.save();c.fillStyle=isDarkColor(col)?'#fffaf0':'#4a3a32';c.font=Math.max(18,w*.075)+'px '+FONTS[3][1];needFont(FONTS[3][1],i.label);c.textAlign='center';c.textBaseline='middle';c.fillText(i.label,0,top+ph*.58,pw*.8);c.restore()}
 return [pw,top+ph-ptop+4]
}
const isDarkColor=c=>{let n=parseInt(c.slice(1),16);return ((n>>16)*.3+((n>>8)&255)*.59+(n&255)*.11)<110}

const POCKET_LAYOUTS=[['1つ（大きく）',[[500,600,640,1.32]]],['2つ（横長）',[[500,330,700,.66],[500,900,700,.66]]],['4つ（縦長）',[[275,335,380,1.36],[725,335,380,1.36],[275,915,380,1.36],[725,915,380,1.36]]],['6つ（横長）',[[275,230,400,.68],[725,230,400,.68],[275,630,400,.68],[725,630,400,.68],[275,1030,400,.68],[725,1030,400,.68]]],['1つ追加',null]]
function pocketMenu(){menu('ポケット');el(dlg,'p','tip','昔のアルバムのように、ポケットに写真を入れられます。写真をポケットの上まで動かして離しても入ります。')
 let style='film';let r=row(dlg,'tools');const sty=()=>Array.from(r.children).forEach((b,k)=>b.classList.toggle('active',POCKET_STYLES[k][0]===style));for(let [k,n] of POCKET_STYLES)btn(r,n,()=>{style=k;sty()});sty()
 el(dlg,'p','stickerHead','並べ方');let g=row(dlg,'pocketGrid')
 for(let [name,lay] of POCKET_LAYOUTS){let b=btn(g,'',()=>{dlg.close();change(()=>{
   if(!lay){add(piece('pocket',500,600,420,{ar:1.36,style,color:style==='paper'?POCKET_COLORS[0]:undefined}));return}
   if(pg().items.length){a.pages.splice(++n,0,blank())}
   for(let [x,y,w,ar] of lay)pg().items.push(piece('pocket',x,y,w,{ar,style,color:style==='paper'?POCKET_COLORS[0]:undefined}));sel=-1})
   status('ポケットをタップすると、写真を入れられます')})
  b.append(previewCanvas(54,68,c=>{c.scale(.054,.054);c.fillStyle='#fbf6ee';c.fillRect(0,0,1000,1250);(lay||[[500,600,420,1.36]]).forEach(([x,y,w,ar])=>{c.save();c.translate(x,y);drawPocket(c,{size:w,ar,style},.05);c.restore()})}));el(b,'small','',name)}
}
function pocketAspect(i){let ar=i.ar||1.4;return (i.style&&i.style!=='film')?1.27/ar:1/ar}
function pocketPick(i){
 menu(i.src?'写真を入れかえる':'ポケットに写真を入れる')
 let empties=pg().items.filter(q=>q.type==='pocket'&&!q.src)
 btn(dlg,'端末から選ぶ'+(empties.length>1&&!i.src?'（まとめて入れられます）':''),()=>{dlg.close();choose(!i.src&&empties.length>1,keys=>fillPockets(i,keys))},'wide primary')
 let ps=a.photos.filter(p=>!p.video);if(ps.length){el(dlg,'p','tip','このアルバムの写真から');let g=row(dlg,'gallery pickGrid');for(let p of ps){let b=btn(g,'',()=>{dlg.close();fillPockets(i,[p.key])});let im=el(b,'img');im.src=images.get(p.key).src;im.alt=p.name||''}}
}
function fillPockets(first,keys){change(()=>{for(let k of keys)if(!a.photos.some(p=>p.key===k))a.photos.unshift({key:k,name:'ポケットの写真',date:Date.now()})
 let targets=[first,...pg().items.filter(q=>q.type==='pocket'&&!q.src&&q!==first)]
 keys.forEach((k,j)=>{let t=targets[j];if(t){t.src=k;delete t.fit}})})
 if(keys.length===1&&first.src){cropMenu(first,pocketAspect(first),'ポケットの写真の位置と大きさ');let t=dlg.querySelector('.tip');if(t)t.textContent='ポケットに入れました。ドラッグで位置、2本指で拡大・縮小できます。あとから、ポケットをもう一度タップしても調整できます。'}}
function pocketStyleMenu(i){menu('ポケットの種類');let r=row(dlg,'tools');for(let [k,n] of POCKET_STYLES)btn(r,n,()=>{change(()=>{i.style=k;if(k==='paper'&&!i.color)i.color=POCKET_COLORS[0];if(k==='lace')delete i.color});pocketStyleMenu(i)},(i.style||'film')===k?'active':'')
 let ar=row(dlg,'tools');for(let [n,v] of [['縦長',1.36],['正方形',1],['横長',.68]])btn(ar,n,()=>{change(()=>i.ar=v);pocketStyleMenu(i)},Math.abs((i.ar||1.4)-v)<.05?'active':'')
 if(i.style==='paper'){el(dlg,'p','tip','ポケットの色');palette(dlg,POCKET_COLORS,k=>{change(()=>i.color=k);pocketStyleMenu(i)})}
 if(i.style&&i.style!=='film'){let l=el(dlg,'label','','ポケットに書く'),inp=el(l,'input');inp.type='text';inp.maxLength=20;inp.placeholder='例：2026 夏';inp.value=i.label||'';inp.onchange=()=>change(()=>{let v=inp.value.trim();if(v)i.label=v;else delete i.label})}}
// 写真をポケットの上で離したら中に入れる
function dropIntoPocket(){let i=item();if(!i||i.type!=='photo')return false
 let items=pg().items,k=-1;for(let j=items.length-1;j>=0;j--){if(j===sel||items[j].type!=='pocket'||!boxes[j])continue;let b=boxes[j],dx=i.x-b.x,dy=i.y-b.y,cs=Math.cos(b.rad),sn=Math.sin(b.rad);if(Math.abs(dx*cs+dy*sn)<b.w/2&&Math.abs(dy*cs-dx*sn)<b.h/2){k=j;break}}
 if(k<0)return false
 let p=items[k];if(p.src&&!confirm('このポケットの写真と入れかえますか？'))return false
 p.src=i.src;delete p.fit;items.splice(sel,1);sel=k>sel?k-1:k;setTimeout(()=>status('ポケットに入れました。もう一度タップすると、写真の位置・大きさを調整できます'),700);return true}
