// 表紙・裏表紙：写真の上に文字をのせる、裏表紙を作る
const TITLE_POS=[['bottom','下'],['middle','まんなか'],['top','上'],['none','なし']]
// 500×660の座標で、写真の上に文字を書く
function faceText(c,text,pos='bottom'){if(!text||pos==='none')return
 let size=Math.max(26,Math.min(54,620/Math.max(4,[...text].length))),y=pos==='top'?96:pos==='middle'?330:575
 c.save();c.font='bold '+size+'px "Kaisei Decol",serif';needFont?.('"Kaisei Decol"',text);c.textAlign='center';c.textBaseline='middle'
 c.shadowColor='#000a';c.shadowBlur=14;c.fillStyle='#fffdf6';c.fillText(text,256,y,420);c.shadowBlur=4;c.shadowColor='#0007';c.fillText(text,256,y,420);c.restore()}
// 写真を全面に敷いた表紙（裏表紙）。im は画像、f={color,cover,title,titlePos}
function photoFace(out,f,im){let c=out.getContext('2d');c.save();c.scale(out.width/500,out.height/660);c.fillStyle=f.color||'#bc7388';c.fillRect(0,0,500,660)
 if(im){let fr=fitRect(im.naturalWidth||im.width,im.naturalHeight||im.height,500,660,f.cover);c.drawImage(im,fr.x,fr.y,fr.w,fr.h)}
 let g=c.createLinearGradient(0,0,40,0);g.addColorStop(0,'#0003');g.addColorStop(.4,'#fff2');g.addColorStop(.6,'#0002');g.addColorStop(1,'#0000');c.fillStyle=g;c.fillRect(0,0,40,660)
 faceText(c,f.title,f.titlePos);c.restore()}
// 裏表紙。写真がなければ布の無地に小さな飾り
function backCover(out,b){let f={color:b.color,...(b.back||{})}
 if(f.photo&&images.has(f.photo)){photoFace(out,f,images.get(f.photo));return Promise.resolve()}
 if(styles[f.styleId]){photoFace(out,f,null);let im=new Image;im.src=source(f);return im.decode().then(()=>photoFace(out,f,im)).catch(()=>{})}
 let c=out.getContext('2d');c.save();c.scale(out.width/500,out.height/660);c.fillStyle=f.color;c.fillRect(0,0,500,660)
 c.strokeStyle='#ffebb884';c.lineWidth=2;c.strokeRect(22,24,436,612)
 let g=c.createLinearGradient(460,0,500,0);g.addColorStop(0,'#0000');g.addColorStop(.5,'#fff2');g.addColorStop(1,'#0003');c.fillStyle=g;c.fillRect(460,0,40,660)
 c.textAlign='center';c.fillStyle='#ffe5ad';c.font='26px Georgia';c.fillText('✦',240,300)
 if(f.title&&f.titlePos!=='none'){c.fillStyle='#fff6de';c.font='30px "Kaisei Decol",serif';needFont?.('"Kaisei Decol"',f.title);c.fillText(f.title,240,f.titlePos==='top'?110:f.titlePos==='middle'?360:560,380)}
 c.restore();return Promise.resolve()}
// 本棚・プレビュー用の表紙（DOM）に、写真の上の文字をのせる
function faceTitle(wrap,f){if(!f.title||f.titlePos==='none')return;el(wrap,'b','coverTitle t-'+(f.titlePos||'bottom'),f.title)}
