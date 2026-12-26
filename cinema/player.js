const controls=$('#controls'),playBtn=$('#play'),sound=$('#sound'),expand=$('#expand'),seek=$('#scrub'),glow=$('#reflection')
const light=glow.getContext('2d',{alpha:true})
const level=$('#level')
let current=null,muted=false,volume=1,idleTimer,glowTimer,held=false,wasRunning=false,lastTouch=0
const full=()=>document.fullscreenElement===frame||document.webkitFullscreenElement===frame||frame.classList.contains('wide')
const timeCode=secs=>{const n=Math.max(0,Math.floor(secs||0));return Math.floor(n/60)+':'+String(n%60).padStart(2,'0')}
function describe(btn,name){btn.title=name;btn.setAttribute('aria-label',name)}
function awaken(){
 clearTimeout(idleTimer)
 viewer.classList.remove('idle')
 if(current&&!current.paused&&!held){
   idleTimer=setTimeout(()=>{
     if(current&&!current.paused&&!held&&!controls.matches(':has(:focus-visible)'))viewer.classList.add('idle')
   },2300)
 }
}
function progress(){
 const v=current;if(!v)return
 const total=v.duration||0,t=v.currentTime
 seek.max=total||1
 if(!held)seek.value=t
 seek.style.setProperty('--progress',(total?t/total*100:0)+'%')
 seek.setAttribute('aria-valuetext',timeCode(t)+' of '+timeCode(total))
 $('#elapsed').textContent=timeCode(t)
 $('#remaining').textContent='−'+timeCode(Math.ceil(total-t))
}
function refreshControls(){
 const v=current;if(!v)return
 controls.dataset.state=v.ended?'ended':v.paused?'paused':'playing'
 controls.classList.toggle('muted',v.muted||!v.volume)
 describe(playBtn,v.ended?'Replay':v.paused?'Play':'Pause')
 describe(sound,sound.disabled?'No audio track':v.muted||!v.volume?'Unmute':'Mute')
 level.value=v.muted?0:v.volume
 level.style.setProperty('--progress',Number(level.value)*100+'%')
 level.setAttribute('aria-valuetext',Math.round(Number(level.value)*100)+'%')
 describe(expand,full()?'Exit fullscreen':'Enter fullscreen')
 controls.classList.toggle('fullscreen',full())
 progress();awaken()
}
function drawLight(){
 if(!current||document.hidden||(reduce.matches&&!current.paused&&glow.classList.contains('on'))||full()||current.readyState<2)return
 paintSpill(current,light,!glow.classList.contains('on')||current.paused)
 glow.classList.add('on')
}
function stopLight(){clearInterval(glowTimer)}
function clearPlayer(){
 frame.querySelectorAll(".carry").forEach(c=>c.remove())
 clearTimeout(idleTimer);stopLight()
 held=false;wasRunning=false
 viewer.classList.remove('idle')
 controls.hidden=true
 glow.classList.remove('on')
 const v=current;current=null
 if(v){v.pause();v.removeAttribute('src');v.load()}
 media.replaceChildren();media.classList.remove('ready','fallback')
}
function resume(v){
 v.play().catch(err=>{
   if(v!==current||err.name==='AbortError')return
   if(err.name==='NotAllowedError'&&!v.muted){v.muted=true;resume(v)}
   else refreshControls()
 })
}
function playPause(){
 if(!current)return
 if(current.paused){if(current.ended)current.currentTime=0;resume(current)}
 else current.pause()
 refreshControls()
}
function toggleSound(){
 if(!current||sound.disabled)return
 if(!current.volume&&!level.hidden){
   current.volume=volume||1
   muted=current.muted=false
 }else muted=current.muted=!current.muted
 refreshControls()
}
async function toggleFull(){
 if(!current)return
 try{
   if(document.fullscreenElement)await document.exitFullscreen()
   else if(document.webkitFullscreenElement)document.webkitExitFullscreen()
   else if(frame.classList.contains('wide'))frame.classList.remove('wide')
   else if(frame.requestFullscreen)await frame.requestFullscreen()
   else if(frame.webkitRequestFullscreen)frame.webkitRequestFullscreen()
   else frame.classList.add('wide')
 }catch{frame.classList.toggle('wide')}
 refreshControls()
}
function playerKeys(e){
 if(!current||(viewer.classList.contains('feature')&&!visiblePiece))return false
 const k=e.key.toLowerCase()
 if(e.target===level&&k.startsWith('arrow'))return false
 if(k==='escape'&&full()){e.preventDefault();toggleFull();return true}
 if(k==='m')toggleSound()
 else if(k==='f')toggleFull()
 else if(k==='k'||k===' '&&(!e.target.closest('button,a')||e.target.id==='back'||e.target.id==='play'))playPause()
 else if(k==='arrowright'||k==='arrowleft'){
   current.currentTime=clamp(current.currentTime+(k==='arrowright'?1:-1)*(e.shiftKey?10:5),0,current.duration||0)
   progress();awaken()
 }else return false
 e.preventDefault();return true
}
function player(p,key,options={}){
 clearPlayer()
 const cut=p[6].local
 if(!cut)return
 const v=current=document.createElement('video')
 if(options.poster)v.poster=options.poster
 if(options.position>0)v.addEventListener('loadedmetadata',()=>{if(current===v)v.currentTime=Math.min(v.duration,options.position)},{once:true})
 v.controls=false;v.playsInline=true;v.preload='auto';v.disablePictureInPicture=true
 v.loop=!!options.loop
 v.defaultMuted=v.muted=muted||!cut[2]
 if(options.loop&&!options.stop)v.autoplay=true
 v.setAttribute('aria-label',p[1]+' · '+cut[0])
 v.setAttribute('playsinline','')
 sound.disabled=!cut[2]
 // On iOS the hardware buttons own volume. Don't show an inert slider.
 level.hidden=true
 if(cut[2]){
   try{
     v.volume=.5
     if(v.volume===.5){v.volume=volume;level.hidden=false}
   }catch{}
 }
 controls.hidden=false
 media.append(v)
 v.addEventListener('loadeddata',()=>{if(current===v){media.classList.add('ready');drawLight()}})
 v.addEventListener('playing',()=>{if(current===v){media.classList.add('ready');stopLight();drawLight();glowTimer=setInterval(drawLight,125)}})
 for(let evt of ['loadedmetadata','durationchange','play','playing','pause','ended','volumechange'])v.addEventListener(evt,()=>{
   if(v!==current)return
   if(v.paused){stopLight();drawLight()}
   refreshControls()
 })
 v.ontimeupdate=()=>{if(current===v)progress()}
 v.onseeked=()=>{if(current===v)drawLight()}
 v.onerror=()=>{
   if(v!==current||seq!==key)return
   clearPlayer()
   const retry=document.createElement('button')
   retry.textContent='Retry playback';retry.onclick=()=>player(p,key,options)
   media.classList.add('fallback','ready');media.append(retry)
 }
 v.src=p[6].fileUrl||'/films/'+p[0]+'.mp4'
 refreshControls();if(!options.stop)resume(v)
}
playBtn.onclick=playPause;sound.onclick=toggleSound;expand.onclick=toggleFull
media.addEventListener('pointerdown',e=>{if(e.pointerType==='touch')lastTouch=performance.now()})
media.onclick=e=>{
 if(!current||e.target.closest('button'))return
 if(viewer.classList.contains('idle')&&performance.now()-lastTouch<600){awaken();return}
 playPause()
}
viewer.addEventListener('pointermove',e=>{if(current&&e.pointerType!=='touch')awaken()})
controls.addEventListener('focusin',awaken)
controls.addEventListener('focusout',awaken)
level.oninput=()=>{
 if(!current||level.hidden)return
 const value=Number(level.value)
 if(value>0)volume=value
 current.volume=value
 current.muted=muted=!value
 refreshControls()
}
seek.onpointerdown=e=>{
 if(!current)return
 held=true;wasRunning=!current.paused
 if(wasRunning)current.pause()
 awaken()
}
seek.oninput=()=>{if(current){current.currentTime=Number(seek.value);progress();awaken()}}
function finishSeek(){if(!held)return;if(wasRunning&&current)resume(current);held=wasRunning=false;awaken()}
window.addEventListener('pointerup',finishSeek)
window.addEventListener('pointercancel',finishSeek)
for(let evt of ['fullscreenchange','webkitfullscreenchange'])document.addEventListener(evt,()=>{refreshControls();drawLight()})
