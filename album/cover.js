// 表紙・裏表紙：写真の上に文字をのせる、裏表紙を作る
const TITLE_POS=[['bottom','下'],['middle','まんなか'],['top','上'],['none','なし']]
const TEXT_SIZES=[['s','小',.5],['m','中',.72],['l','大',1]]
// 表紙にのせる文字の一覧（タイトル＋追加した文字）
function faceItems(f){let out=[];if(f.title&&f.titlePos!=='none')out.push({t:f.title,pos:f.titlePos||'bottom',size:'l'});for(let l of f.lines||[])if(l.t)out.push({pos:'bottom',size:'m',...l});return out}
// 500×660の座標で、写真の上に文字を書く（同じ位置の文字は上下に並べる）
function faceText(c,f,cx=256){let items=faceItems(f);if(!items.length)return
 const px=it=>{let k=(TEXT_SIZES.find(z=>z[0]===it.size)||TEXT_SIZES[2])[2];return Math.max(16,Math.min(56,640/Math.max(4,[...it.t].length)))*k}
 for(let pos of ['top','middle','bottom']){let g=items.filter(it=>it.pos===pos);if(!g.length)continue
  let hs=g.map(it=>px(it)*1.32),total=hs.reduce((a,b)=>a+b,0),y=pos==='top'?62:pos==='middle'?330-total/2:612-total
  g.forEach((it,j)=>{let size=px(it),cy=y+hs[j]/2;y+=hs[j]
   c.save();c.font='bold '+size+'px "Kaisei Decol",serif';needFont?.('"Kaisei Decol"',it.t);c.textAlign='center';c.textBaseline='middle'
   c.shadowColor='#000a';c.shadowBlur=14;c.fillStyle='#fffdf6';c.fillText(it.t,cx,cy,420);c.shadowBlur=4;c.shadowColor='#0007';c.fillText(it.t,cx,cy,420);c.restore()})}}
// 写真を全面に敷いた表紙（裏表紙）。im は画像、f={color,cover,title,titlePos}
function photoFace(out,f,im){let c=out.getContext('2d');c.save();c.scale(out.width/500,out.height/660);c.fillStyle=f.color||'#bc7388';c.fillRect(0,0,500,660)
 if(im){let fr=fitRect(im.naturalWidth||im.width,im.naturalHeight||im.height,500,660,f.cover);c.drawImage(im,fr.x,fr.y,fr.w,fr.h)}
 let g=c.createLinearGradient(0,0,40,0);g.addColorStop(0,'#0003');g.addColorStop(.4,'#fff2');g.addColorStop(.6,'#0002');g.addColorStop(1,'#0000');c.fillStyle=g;c.fillRect(0,0,40,660)
 faceText(c,f);c.restore()}
// 裏表紙。写真がなければ布の無地に小さな飾り
function backCover(out,b){let f={color:b.color,...(b.back||{})}
 if(f.photo&&images.has(f.photo)){photoFace(out,f,images.get(f.photo));return Promise.resolve()}
 if(styles[f.styleId]){photoFace(out,f,null);let im=new Image;im.src=source(f);return im.decode().then(()=>photoFace(out,f,im)).catch(()=>{})}
 let c=out.getContext('2d');c.save();c.scale(out.width/500,out.height/660);c.fillStyle=f.color;c.fillRect(0,0,500,660)
 c.strokeStyle='#ffebb884';c.lineWidth=2;c.strokeRect(22,24,436,612)
 let g=c.createLinearGradient(460,0,500,0);g.addColorStop(0,'#0000');g.addColorStop(.5,'#fff2');g.addColorStop(1,'#0003');c.fillStyle=g;c.fillRect(460,0,40,660)
 c.textAlign='center';c.fillStyle='#ffe5ad';c.font='26px Georgia';c.fillText('✦',240,faceItems(f).some(i=>i.pos==='middle')?200:300)
 faceText(c,f,240)
 c.restore();return Promise.resolve()}
// 本棚・プレビュー用の表紙（DOM）に、写真の上の文字をのせる
function faceTitle(wrap,f){let items=faceItems(f);for(let pos of ['top','middle','bottom']){let g=items.filter(it=>it.pos===pos);if(!g.length)continue;let box=el(wrap,'span','coverTexts t-'+pos);for(let it of g){let k=(TEXT_SIZES.find(z=>z[0]===it.size)||TEXT_SIZES[2])[2];let b=el(box,'b','coverTitle',it.t);b.style.fontSize='calc('+(Math.max(16,Math.min(56,640/Math.max(4,[...it.t].length)))*k/5)+'cqw)'}}}
// 表紙の画面：文字を何個も追加できる
function linesEditor(box,f,paint){box.replaceChildren();f.lines=f.lines||[]
 f.lines.forEach((l,j)=>{let r=row(box,'row lineRow'),inp=el(r,'input');inp.type='text';inp.maxLength=30;inp.placeholder='文字 '+(j+2);inp.value=l.t||'';inp.oninput=()=>{l.t=inp.value.trim();paint()}
  let ps=el(r,'select');ps.ariaLabel='位置';for(let [k,n] of TITLE_POS.slice(0,3))el(ps,'option','',n).value=k;ps.value=l.pos||'bottom';ps.onchange=()=>{l.pos=ps.value;paint()}
  let ss=el(r,'select');ss.ariaLabel='大きさ';for(let [k,n] of TEXT_SIZES)el(ss,'option','',n).value=k;ss.value=l.size||'m';ss.onchange=()=>{l.size=ss.value;paint()}
  btn(r,'✕',()=>{f.lines.splice(j,1);linesEditor(box,f,paint);paint()},'ghost').ariaLabel='この文字を消す'})
 if(f.lines.length<6)btn(box,'＋ 文字を追加',()=>{f.lines.push({t:'',pos:'bottom',size:'m'});linesEditor(box,f,paint);box.querySelector('.lineRow:last-of-type input')?.focus()},'link addLine')}
