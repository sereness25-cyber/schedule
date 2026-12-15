const isMovie=f=>f.type.startsWith('video/')||/\.(mp4|m4v|mov|webm|ogv|3gp)$/i.test(f.name)
function durationText(s){s=Math.floor(s||0);return Math.floor(s/60)+':'+String(s%60).padStart(2,'0')}
function countMedia(items){let m=items.filter(x=>x.video).length;return m?(items.length>m?(items.length-m)+'枚・':'')+m+'本':items.length+'枚'}
function videoBadge(button,p){if(!p.video)return;button.classList.add('movieTile');el(button,'span','duration','▶ '+durationText(p.duration))}
function videoPreview(url){
 return new Promise((resolve,reject)=>{
 let v=document.createElement('video'),timer=setTimeout(()=>finish(false),20000),done=false
 v.muted=true;v.playsInline=true;v.preload='auto'
 function finish(result){if(done)return;done=true;clearTimeout(timer);v.onerror=v.onloadeddata=v.onseeked=v.onloadedmetadata=null;v.pause();v.removeAttribute('src');v.load();result?resolve(result):reject(Error('Unsupported video'))}
 function capture(){if(done||v.readyState<2)return;try{let w=v.videoWidth,h=v.videoHeight;if(!w||!h)return finish(false);let s=Math.min(1,480/Math.max(w,h)),c=cv(Math.max(1,Math.round(w*s)),Math.max(1,Math.round(h*s)));c.getContext('2d').drawImage(v,0,0,c.width,c.height);finish({thumb:c.toDataURL('image/jpeg',.85),duration:Number.isFinite(v.duration)?v.duration:0})}catch{finish(false)}}
 v.onloadedmetadata=()=>{try{if(v.duration>0.12)v.currentTime=Math.min(.35,v.duration/3)}catch{}}
 v.onloadeddata=()=>{if(!v.seeking)capture()};v.onseeked=capture;v.onerror=()=>finish(false);v.src=url;v.load()
 })
}
function movieControl(stage,p,raw=null){
 let button=btn(stage,'▶　'+durationText(p.duration),async()=>{
 let panel=el(document.body,'dialog','movieDialog'),bar=row(panel);el(bar,'strong','',p.name||'動画');btn(bar,'閉じる',()=>panel.close())
 let player=el(panel,'video');player.playsInline=true;player.controls=true;player.poster=images.get(p.key).src
 let url;panel.onclose=()=>{player.pause();player.removeAttribute('src');player.load();if(url)URL.revokeObjectURL(url);panel.remove()}
 panel.showModal()
 try{let file=raw||await readKey('orig:'+p.key);if(!panel.open)return;if(!file)throw Error()
 url=URL.createObjectURL(file);player.src=url;await player.play()
 }catch(e){if(panel.open&&e.name!=='NotAllowedError'&&e.name!=='AbortError')el(panel,'p','','このブラウザで再生できません。写真・動画一覧から元の動画を取り出せます。')}
 },'playMovie')
 button.ariaLabel='動画を再生 '+durationText(p.duration)
}
async function mediaBackup(data,ex=null){
 let meta={format:'album2',books:structuredClone(data),extra:ex?structuredClone(ex):null,files:[]},parts=[]
 for(let k of new Set([...refs(meta.books),...(ex?extraRefs(ex):[])])){let thumb=blobData(images.get(k).src),raw=await readKey('orig:'+k)
 if(!raw&&meta.books.some(b=>b.photos.some(p=>p.key===k&&p.video)))throw Error()
 meta.files.push([k,thumb.size,thumb.type,raw?.size||0,raw?.type||'']);parts.push(thumb);if(raw)parts.push(raw)}
 let json=new TextEncoder().encode(JSON.stringify(meta)),prefix=new ArrayBuffer(8),v=new DataView(prefix);v.setUint32(0,0x57414c32);v.setUint32(4,json.length)
 return new Blob([prefix,json,...parts],{type:'application/octet-stream'})
}
async function unpackAlbum(f){
 let h=new DataView(await f.slice(0,8).arrayBuffer());if(h.getUint32(0)!==0x57414c32)return JSON.parse(await f.text())
 let start=h.getUint32(4)+8;if(start>f.size)throw Error()
 let meta=JSON.parse(await f.slice(8,start).text());if(meta.format!=='album2')throw Error()
 let pics=Object.create(null),binary=new Map()
 for(let [key,sz,t,bytes,mime] of meta.files){
 if(!Number.isSafeInteger(sz)||sz<=0||!Number.isSafeInteger(bytes)||bytes<0||start+sz+bytes>f.size||!/^image\/(jpeg|png|webp)$/.test(t))throw Error()
 pics[key]=await asData(f.slice(start,start+sz,t));start+=sz
 if(bytes){if(!/^(image|video)\/[a-z0-9.+-]+$/i.test(mime)||/svg/i.test(mime))throw Error();binary.set(key,f.slice(start,start+bytes,mime));start+=bytes}
 }
 if(start!==f.size)throw Error()
 for(let b of meta.books)for(let p of b.photos)if(p.video&&!binary.get(p.key)?.type.startsWith('video/'))throw Error()
 return {format:'album1',books:meta.books,extra:meta.extra||null,pics,binary}
}
