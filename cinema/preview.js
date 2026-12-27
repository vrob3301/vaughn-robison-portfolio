// Only one silent decoder may be active, including in the project index.
let preview=null
const delay=1550
function previewStill(el){
 const v=preview?.clip
 if(!v||preview.node!==el||v.readyState<2)return
 const copy=document.createElement('canvas')
 copy.width=v.videoWidth;copy.height=v.videoHeight;copy.className='carry'
 copy.setAttribute('aria-hidden','true')
 copy.getContext('2d').drawImage(v,0,0)
 return copy
}
function endPreview(){
 const ticket=preview
 if(!ticket)return
 preview=null
 clearTimeout(ticket.timer)
 const {clip,plane,node}=ticket
 if(clip){
   clip.pause()
   if(ticket.callback)clip.cancelVideoFrameCallback?.(ticket.callback)
   cancelAnimationFrame(ticket.raf)
   if(plane){
     plane.fadeAt=performance.now();plane.fadeFrom=plane.mix||0
     plane.movie=null;plane.mix=0;request()
   }
   ticket.halo?.remove()
   node.classList.remove('running')
   clip.remove()
   clip.removeAttribute('src')
   clip.load()
 }
}
function queuePreview(p,node,plane){
 if(preview?.node===node)return
 endPreview()
 if(!(p?.[6].local||p?.[6].hoverPreview)||!node||active||drag||document.hidden||reduce.matches)return
 const ticket=preview={node,plane}
 ticket.timer=setTimeout(()=>{
   if(preview!==ticket||active||!node.isConnected||node.hidden||document.hidden)return
   const clip=ticket.clip=document.createElement('video')
   clip.className='teaser'
   clip.muted=clip.defaultMuted=clip.loop=clip.playsInline=true
   clip.setAttribute('muted','')
   clip.setAttribute('aria-hidden','true')
   clip.disablePictureInPicture=true
   clip.src=p[6].fileUrl||'/films/'+p[0]+'-preview.mp4'
   if(p[6].fileUrl)clip.addEventListener('loadedmetadata',()=>{
     if(preview===ticket&&clip.duration>4)clip.currentTime=Math.min(10,clip.duration*.12)
   },{once:true})
   const inset=previewInset(p[0])
   if(inset)clip.style.transform='scale('+1/(1-2*inset)+')'
   const crop=[inset,inset]
   node.querySelector('.surface').append(clip)
   let start=0
   function nextFrame(){
     if(preview!==ticket)return
     if(clip.readyState>=2){
       if(!start){start=performance.now();node.classList.add('running')}
       if(plane&&stage.classList.contains('lit')){
         plane.movie=clip
         plane.mix=clamp((performance.now()-start)/380,0,1)
         request()
       }else{
         // One decoder feeds both the thumbnail and its edge light.
         if(!ticket.halo){
           const halo=ticket.halo=document.createElement('canvas')
           halo.className='preview-halo'
           halo.setAttribute('aria-hidden','true')
           ticket.ctx=halo.getContext('2d')
           node.append(halo)
         }
         paintSpill(clip,ticket.ctx,crop)
       }
     }
     if(clip.requestVideoFrameCallback)ticket.callback=clip.requestVideoFrameCallback(nextFrame)
     else ticket.raf=requestAnimationFrame(nextFrame)
   }
   clip.onerror=()=>{if(preview===ticket)endPreview()}
   clip.play().then(nextFrame).catch(()=>{if(preview===ticket)endPreview()})
 },delay)
}
function previewRow(e){
 const row=e.target.closest('.row')
 if(!row||e.type==='pointerover'&&e.pointerType==='touch')return
 queuePreview(projects.find(p=>p[0]===row.dataset.key),row.querySelector('.thumb'))
}
$('#rows').addEventListener('focusin',previewRow)
$('#rows').addEventListener('pointerover',previewRow)
for(const evt of ['pointerout','focusout'])$('#rows').addEventListener(evt,e=>{
 const row=e.target.closest('.row')
 if(row&&!row.contains(e.relatedTarget))endPreview()
})
index.addEventListener('scroll',endPreview,{passive:true})
stage.addEventListener('pointerover',e=>{
 const tile=e.target.closest('.plate')
 if(tile&&!drag&&e.pointerType==='mouse')hover(+tile.dataset.i)
})
stage.addEventListener('pointerout',e=>{
 const tile=e.target.closest('.plate')
 if(tile&&!drag&&!tile.contains(e.relatedTarget))hover(-1)
})
$('#label').addEventListener('focus',e=>{if(e.target.matches(':focus-visible'))hover(selection)})
$('#label').addEventListener('blur',()=>hover(-1))
window.addEventListener('blur',endPreview)
window.addEventListener('pagehide',endPreview)
document.addEventListener('visibilitychange',()=>{if(document.hidden)endPreview()})

reduce.addEventListener('change',()=>{if(reduce.matches)endPreview()})
