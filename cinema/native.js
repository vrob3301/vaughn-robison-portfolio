import {spatialView} from './orbit.js'
import {projection,previewInset} from './scope.js'
import {spring} from 'motion'
// Keep the archive order independent from the opening film.
const lead=projects.find(p=>p[0]==='in-whose-name')
const pjs=lead?[lead,...projects.filter(p=>p!==lead)]:projects
const $=s=>document.querySelector(s),stage=$('#stage'),field=$('#field'),index=$('#all'),menu=$('#menu'),reduce=matchMedia('(prefers-reduced-motion:reduce)'),fine=matchMedia('(hover:hover) and (pointer:fine)'),N=pjs.length,mod=n=>((n%N)+N)%N,clamp=(x,a,b)=>Math.max(a,Math.min(x,b)),mix=(x,y,t)=>x+(y-x)*t,url=p=>'https://vaughn-robison.com/work/'+p[0]

let w,h,phone,low,selection=-1,mode='front',raf=0,drag=null
const axis=()=>({x:0,to:0,anim:null}),spin=axis(),orbit=axis(),pan=axis(),rise=axis(),lifts=pjs.map(axis),axes=[spin,orbit,pan,rise,...lifts]
function hover(i){
 if(i==null||i<0)endPreview()
 else if(!drag)queuePreview(pjs[i],planes[i].el,planes[i])
 for(let j=0;j<N;j++){let t=+(j===i&&!reduce.matches);if(lifts[j].to!==t)go(lifts[j],t)}
}
function stop(a,v){a.anim=null;a.x=a.to=v}
function go(a,v,instant=false){
 if(reduce.matches||instant||Math.abs(v-a.x)<.00005)stop(a,v)
 else{a.to=v;a.anim=spring({keyframes:[a.x,v],duration:lifts.includes(a)?400:500,bounce:a===spin?.2:0});a.at=performance.now()}
 request()
}
function request(){if(!raf)raf=requestAnimationFrame(loop)}
function loop(t){raf=0;for(const a of axes){if(a.anim){let r=a.anim.next(Math.max(0,t-a.at));a.x=r.value;if(r.done||reduce.matches)stop(a,a.to)}}paint();if(axes.some(a=>a.anim))request()}
const planes=pjs.map((p,i)=>{
 const el=document.createElement('button'),sh=document.createElement('div'),tick=document.createElement('button')
 sh.className='shadow';el.className='plate';el.tabIndex=-1;el.dataset.i=i;el.dataset.key=p[0]
 el.innerHTML='<img class="bloom" alt=""><span class="surface"><img class="print" alt=""><div class="veil"><img alt="" class="mist"></div><div class="skin"></div><div class="edge"></div><div class="fog"></div></span>'
 el.querySelectorAll('img').forEach(im=>{im.src=p[5];im.draggable=false})
 el.setAttribute('aria-label',p[1]);field.append(sh,el)
 tick.tabIndex=-1;tick.innerHTML='<i></i>';tick.title=p[1];tick.setAttribute('aria-label','Show '+p[1]);tick.onclick=e=>pick(i,e.detail===0);$('#ticks').append(tick);el.onclick=e=>{if(e.detail===0&&!drag)openFrame(i,true)}
 return {el,sh,tick,fog:el.querySelector(".fog"),blur:el.querySelector('.mist'),glare:el.querySelector('.skin'),bloom:el.querySelector('.bloom'),print:el.querySelector('.print')}
})
let project;try{project=projection(stage,planes,request)}catch(err){console.warn(err)}
function label(i){
 if(i===selection)return
 planes[selection]?.el.removeAttribute('aria-current')
 selection=i;planes[i].el.setAttribute('aria-current','true')
 let p=pjs[i];$('#title').textContent=p[1];$('#detail').textContent=p[3];$('#number').textContent=String(i+1).padStart(2,'0');$('#detail').hidden=!p[3]
 const caption=$('#label'),staticFrame=p[6].carouselOnly&&mode==='front'
 caption.disabled=!!staticFrame
 if(staticFrame)caption.removeAttribute('title')
 else caption.title=(p[6].carouselOnly?'Show in carousel: ':'Open ')+p[1]
 planes.forEach((pl,j)=>{
   pl.tick.setAttribute('aria-pressed',i===j)
   pl.tick.tabIndex=i===j?0:-1
 })
}
function measure(){
 w=stage.clientWidth;h=stage.clientHeight;if(!w||!h)return
 phone=w<741&&w/h<1.1;low=h<=690
 const bw=Math.min(w*(phone?.77:.445),h*(low?.56:.745)),bh=bw/2.35
 field.base=bw;field.ht=bh
 for(let pl of planes){for(let node of [pl.sh,pl.el]){Object.assign(node.style,{width:bw+'px',height:bh+'px',left:-bw/2+'px',top:-bh/2+'px'})}}
 paint()
}
const space=spatialView(N,request,reduce)
const zoomBar=$('#orbitScale'),scaleReadout=$('#scaleReadout')
function paint(){
 const pos=spin.x,oi=clamp(orbit.x,0,1),a=field.base,b=field.ht
 if(!a)return
 const globe=oi>0?space.render(w,h,performance.now()):null
 const draws=[],curr=mode==='orbit'?space.focalIndex():mod(Math.round(pos))
 label(curr)
 const center=mix(h*(low?.445:.475),globe?.mid||h/2,oi)
 const persp=mix((phone?1.35:1.83)*a,globe?.F||a,oi)
 field.style.perspective=persp+'px'
 field.style.transform='translateY('+(center-h*.5)+'px)'
 if(globe){
   const text=Number(globe.scale.toFixed(1))+'×'
   if(scaleReadout.textContent!==text)scaleReadout.textContent=text
 }
 const lit=stage.classList.contains('lit')
 for(const [i,pl] of planes.entries()){
  const rel=mod(i-pos+N/2)-N/2,cell=globe?.items[i]
  const onRing=rel>-3&&rel<4
  const {el,sh}=pl
  if(!onRing&&!cell){el.hidden=sh.hidden=true;continue}
  el.hidden=false
  const lift=lifts[i].x
  let x=0,y=0,z=0,width=a,yaw=0,pitch=0,depth=0,visible=0,bend=0,s=0,front=0
  if(onRing&&oi<1){
   // The outgoing and incoming planes share the same orbit for a full
   // project step at the back. Fade by angular position, in either direction.
   const t=rel*Math.PI/3,c=Math.cos(t),d=1-c
   s=Math.sin(t);front=Math.max(0,1-d*2)
   x=(phone?1.16:1.235)*s*a+pan.x*d*a*.036
   y=-d*(phone?.46:.31)*a+rise.x*d*a*.023-lift*a*.008
   z=-d*1.22*a
   yaw=(s*.67+pan.x*.021)*180/Math.PI;pitch=rise.x*-2.2
   const f=clamp(Math.min(rel+3,4-rel),0,1)
   visible=f*f*(3-2*f)
   depth=clamp((d-.05)*.43,0,.76)*(1-lift*.60)
   width=a*(1+lift*.023)
   bend=.14+.19*Math.abs(Math.sin(pos*Math.PI))+.08*lift
  }
  if(cell){
   const spread=onRing?oi:1
   const factor=onRing?1:.18+.82*oi
   x=mix(x,cell.x*factor,spread)
   y=mix(y,cell.y*factor,spread)
   z=mix(z,cell.z-(1-factor)*persp,spread)
   width=mix(width,cell.width*factor*(1+lift*.09),spread)
   yaw=mix(yaw,cell.yaw,spread);pitch=mix(pitch,cell.pitch,spread)
   depth=mix(depth,cell.depth*(1-lift*.8),spread)
   bend=mix(bend,.21+.05*lift,spread)
   visible=mix(visible,1,oi)
  }
  const scale=width/a
  const draw={i,x,y,z,width,height:width/2.35,yaw,pitch,depth,opacity:visible,zoom:0,curve:bend,lift}
  if(!cell&&N>6&&rel>3){
    // Do the dissolve in the shader, before edge light and alpha blending.
    draw.replace=mod(i-6);draw.blend=1-visible;draw.opacity=1
  }
  if(cell||rel>=-2||N<=6)draws.push(draw)
  el.style.transform='translate3d('+x+'px,'+y+'px,'+z+'px) rotateY('+yaw+'deg) rotateX('+pitch+'deg) scale('+scale+')'
  el.style.zIndex=String(5000+Math.round(z))
  el.style.opacity=visible;el.style.pointerEvents=visible<.49||i===curr&&mode==='front'&&pjs[i][6].carouselOnly?'none':'auto'
  if(!lit){
   pl.fog.style.opacity=depth
   pl.blur.style.opacity=Math.min(1,depth*2.5)
   pl.glare.style.opacity=(.025+.36*Math.abs(s))*(1-oi)
   pl.bloom.style.opacity=(.22+.16*front+.08*lift)*(1-oi*.4)
  }
  sh.hidden=oi>=1||!onRing
  if(!sh.hidden){
   sh.style.transform='translate3d('+x+'px,'+(y+lift*a*.008+b*.5+a*.088)+'px,'+z+'px) scale('+(1.08-.35*Math.abs(s))+',.14)'
   sh.style.opacity=visible*(1-oi)*.68
  }
 }
 if(project)project(w,h,center-h*.5,persp,document.body.classList.contains('dark'),draws)
}
function view(v,instant=false){
 const top=v==='orbit'
 if(top&&mode!=='orbit'){
   const i=mod(Math.round(spin.to))
   stop(spin,i);space.reset(i)
 }else if(!top&&mode==='orbit')stop(spin,space.focalIndex())
 if(mode!==v&&pjs[selection]?.[6].carouselOnly){
   planes[selection].el.removeAttribute('aria-current')
   selection=-1
 }
 mode=v;relax()
 $('#gallery').classList.toggle('orbiting',top)
 $('#gallery').setAttribute('aria-roledescription',top?'3D project gallery':'carousel')
 $('#tilt span').textContent=top?'Front':'Orbit'
 $('#tilt').setAttribute('aria-pressed',top)
 $('#meter').hidden=top;zoomBar.hidden=!top
 go(orbit,+top,instant)
}
function adjustZoom(factor){
 hover(-1)
 space.setZoom(factor===0?1:space.zoom()*factor)
}
$('#zoomIn').onclick=()=>adjustZoom(1.3)
$('#zoomOut').onclick=()=>adjustZoom(1/1.3)
scaleReadout.onclick=()=>adjustZoom(0)
function turn(k,instant=false){hover(-1);go(spin,Math.round(k),instant)}
function pick(i,instant=false){
 if(mode==='orbit'){hover(-1);space.focus(i,instant);return}
 const n=Math.round(spin.x),delta=mod(i-n+N/2)-N/2
 turn(n+delta,instant||Math.abs(delta)>3)
}
function showSlide(p,instant){
 if(!index.hidden)list(false)
 if(mode==='orbit')view('front',instant)
 pick(pjs.indexOf(p),instant)
}
function openFrame(i,instant=false,snap){
 if(pjs[i][6].carouselOnly){showSlide(pjs[i],instant);return}
 const from=planes[i].el.getBoundingClientRect()
 if(mode!=='orbit'||space.focalIndex()!==i)pick(i,instant)
 screen(pjs[i],from,false,instant)
 if(snap&&!pjs[i][6].caseStudy&&!instant&&!reduce.matches){
   $('#frame .aperture').append(snap)
   snap.animate([{opacity:1},{opacity:1,offset:.17},{opacity:0}],{duration:420,fill:'both',easing:'ease-out'}).finished.then(()=>snap.remove())
 }
}
function step(k,instant=false){if(active){navigate(k);return}
 if(mode==='orbit'){pick(mod(space.focalIndex()+k));return}
 turn(Math.round(spin.to)+k,instant)}
$('#next').onclick=e=>step(1,!e.detail);$('#prev').onclick=e=>step(-1,!e.detail)
$('#label').onclick=e=>openFrame(selection,!e.detail)
$('#tilt').onclick=e=>view(mode==='front'?'orbit':'front',!e.detail)
const themeSwitches=document.querySelectorAll('.themeSwitch')
function toggleTheme(){
 const dark=document.body.classList.toggle('dark')
 for(const button of themeSwitches)button.setAttribute('aria-pressed',String(dark))
 request()
}
for(const button of themeSwitches)button.onclick=toggleTheme
function relax(){hover(-1);go(pan,0);go(rise,0)}
const fingers=new Map()
function span(){
 const [a,b]=fingers.values()
 return Math.max(1,Math.hypot(a.x-b.x,a.y-b.y))
}
function orbitDown(e){
 if(e.button!==0||fingers.size>=2)return
 fingers.set(e.pointerId,{x:e.clientX,y:e.clientY})
 stage.setPointerCapture(e.pointerId)
 if(fingers.size===2){
   drag={pinch:true,span:span(),scale:space.zoom()}
   relax()
   return
 }
 const el=e.target.closest('.plate')
 drag={id:e.pointerId,chosen:el?+el.dataset.i:null,x:e.clientX,y:e.clientY,snap:previewStill(el)}
 relax()
}
function orbitMove(e){
 if(!fingers.has(e.pointerId)||!drag)return
 fingers.set(e.pointerId,{x:e.clientX,y:e.clientY})
 if(drag.pinch){
   if(fingers.size===2)space.setZoom(drag.scale*span()/drag.span,true)
   return
 }
 if(!drag.route){
   if(Math.hypot(e.clientX-drag.x,e.clientY-drag.y)<6)return
   drag.route='orbit';stage.classList.add('grabbing')
   space.begin(drag.x,drag.y)
 }
 space.move(e.clientX,e.clientY,w,h*.7)
}
function orbitUp(e){
 if(!fingers.delete(e.pointerId)||!drag)return
 const d=drag
 if(fingers.size)return
 drag=null;stage.classList.remove('grabbing');hover(-1)
 if(d.pinch||d.route){
   space.finish(e.type!=='pointerup')
   return
 }
 if(e.type!=='pointerup'||d.chosen===null)return
 if(d.chosen===space.focalIndex()||pjs[d.chosen][6].carouselOnly){
   guardTap(e)
   openFrame(d.chosen,false,d.snap)
 }else pick(d.chosen)
}
function guardTap(e){
 if(e.pointerType!=='touch'&&e.pointerType!=='pen')return
 const guard=new AbortController(),opts={signal:guard.signal,capture:true,once:true}
 document.addEventListener('click',event=>{
   if(event.detail&&event.target.closest('#viewer')){event.stopImmediatePropagation();event.preventDefault()}
   guard.abort()
 },opts)
 document.addEventListener('pointerdown',()=>guard.abort(),opts)
 setTimeout(()=>guard.abort(),600)
}
stage.onpointerdown=e=>{
 if(mode==='orbit')return orbitDown(e)
 if(!e.isPrimary||e.button!==0)return
 let el=e.target.closest('.plate')
 drag={snap:previewStill(el),id:e.pointerId,x:e.clientX,y:e.clientY,origin:spin.x,last:e.clientX,time:e.timeStamp,velocity:0,chosen:el?+el.dataset.i:null,route:null,unit:Math.min(field.base*.94,w*.50)}
 stop(spin,spin.x);stage.setPointerCapture(e.pointerId);relax();hover(drag.chosen)
}
stage.onpointermove=e=>{
 if(mode==='orbit'&&drag)return orbitMove(e)
 if(!drag){
  if(fine.matches&&!reduce.matches&&e.pointerType==='mouse'){
    hover(e.target.closest(".plate")?+e.target.closest(".plate").dataset.i:-1)
    if(mode==='orbit')return
    go(pan,(e.clientX/w-.5)*2);go(rise,(e.clientY/h-.5)*2)
  }return
 }
 if(e.pointerId!==drag.id)return
 let dx=e.clientX-drag.x,dy=e.clientY-drag.y
 if(!drag.route&&Math.hypot(dx,dy)>7){hover(-1);drag.route=Math.abs(dx)>Math.abs(dy)*.8?'x':'y';stage.classList.add('grabbing');if(drag.route==='y')space.reset(mod(Math.round(spin.x)))}
 if(drag.route==='x'){
  let dt=e.timeStamp-drag.time
  if(dt>0){let rate=(drag.last-e.clientX)/(drag.unit*dt);drag.velocity=dt>90?rate:.55*drag.velocity+.45*rate;drag.time=e.timeStamp;drag.last=e.clientX}
  let next=drag.origin-dx/drag.unit;stop(spin,reduce.matches?Math.round(next):next)
 }else if(drag.route==='y'&&!reduce.matches){stop(orbit,clamp(-dy/(h*.36),0,1))}
 request()
}
function release(e){
 if(fingers.has(e.pointerId))return orbitUp(e)
 if(!drag||drag.id!==e.pointerId)return
 let d=drag;drag=null;hover(-1);stage.classList.remove('grabbing')
 if(e.type==='pointercancel'||e.type==='lostpointercapture'){turn(spin.x);view(mode);return}
 let dx=e.clientX-d.x,dy=e.clientY-d.y
 if(d.route==='x'){
  let v=e.timeStamp-d.time>95?0:d.velocity
  let target=d.origin-dx/d.unit+clamp(v*75,-.7,.7)
  if(Math.abs(dx)>Math.min(44,d.unit*.3)&&Math.round(target)===Math.round(d.origin))target=Math.round(d.origin)-Math.sign(dx)
  turn(target)
 }else if(d.route==='y'){
  turn(spin.x)
  view(dy< -40?'orbit':'front')
 }else if(d.chosen!==null){
   guardTap(e)
   openFrame(d.chosen,false,d.snap)
 }else turn(spin.x)
}
stage.onpointerup=stage.onpointercancel=stage.onlostpointercapture=release
stage.onpointerleave=()=>{if(!drag)relax()}
let wheelLast=0,dist=0,latched=false
stage.addEventListener('wheel',e=>{
 if(drag||active)return
 if(mode==='orbit'){
   e.preventDefault()
   const delta=e.deltaY||e.deltaX
   adjustZoom(Math.exp(-clamp(delta*(e.deltaMode?22:1)*(e.ctrlKey?.011:.0019),-.36,.36)))
   return
 }
 if(e.ctrlKey)return;e.preventDefault()
 let delta=Math.abs(e.deltaX)>Math.abs(e.deltaY)?e.deltaX:e.deltaY
 if(e.timeStamp-wheelLast>135||delta*dist<0){dist=0;latched=false}
 wheelLast=e.timeStamp;dist+=delta*(e.deltaMode?30:1)
 if(!latched&&Math.abs(dist)>20){step(Math.sign(dist));latched=true}
},{passive:false})
const archiveLabel=menu.innerHTML
function setArchiveButton(open){
 menu.setAttribute('aria-expanded',String(open))
 menu.innerHTML=open?'Close <span>×</span>':archiveLabel
}
function list(show){endPreview();document.body.classList.toggle("listing",show);index.hidden=!show;$('#gallery').hidden=show;setArchiveButton(show);if(show){index.scrollTop=0;relax()}else measure()}
menu.onclick=()=>{
 const bio=!biography.hidden
 if(bio)replaceBio()
 if(active){
   shut(false,true)
   $('.filters button').click()
   list(true)
 }else if(!bio||index.hidden)list(index.hidden)
}
$('#home').onclick=e=>{if(e.metaKey||e.ctrlKey||e.shiftKey||e.altKey)return;e.preventDefault();if(!biography.hidden)replaceBio();if(active)shut(false,true);list(false);view('front',!e.detail);turn(Math.round(spin.x/N)*N,!e.detail)}
document.onkeydown=e=>{if(e.altKey||e.metaKey||e.ctrlKey)return
 if(!biography.hidden){if(e.key==='Escape')exitBio();return}
 if(active){if(!dialog.open&&playerKeys(e))return;if(e.key==='Escape'){if(dialog.open)dialog.close();else if(reading)notes(false);else shut()}else if(!e.target.closest('video,input')){if(e.key==='ArrowLeft')dialog.open?picture(photoIndex-1):navigate(-1);if(e.key==='ArrowRight')dialog.open?picture(photoIndex+1):navigate(1)}return}
 if(e.key==='Escape'){endPreview();if(!index.hidden){list(false);menu.focus()}else view('front',true)}
 if(!index.hidden||drag)return
 if(mode==='orbit'&&e.key==='Enter'&&!e.target.closest('a,button')){e.preventDefault();openFrame(selection,true);return}
 if(mode==='orbit'&&['+','=','-','0'].includes(e.key)){
   e.preventDefault();adjustZoom(e.key==='0'?0:e.key==='-'?1/1.3:1.3);return
 }
 if(e.key==='ArrowRight'||e.key==='ArrowLeft'){e.preventDefault();step(e.key==='ArrowRight'?1:-1,true)}
 if(e.key==='ArrowUp'||e.key==='ArrowDown'){e.preventDefault();view(e.key==='ArrowUp'?'orbit':'front',true)}
}
let indexProjects=projects
for(let name of ['All','Film','Music','Commercial','Live','Design']){
 let f=document.createElement('button');f.textContent=name;$('.filters').append(f);f.onclick=()=>{endPreview();
 document.querySelectorAll('.filters button').forEach(b=>b.setAttribute('aria-pressed',b===f))
 indexProjects=name==='All'?projects:projects.filter(p=>p[2]===name)
 $('#head h1 sup').textContent=indexProjects.length
 $('#head h1 span').textContent=name==='All'?'All work':name
 $('#rows').innerHTML=indexProjects.map((p,i)=>'<a class="row" data-key="'+p[0]+'" href="/work/'+p[0]+'"><span class="mono">'+String(i+1).padStart(2,'0')+'</span><span class="thumb"><span class="surface"><img alt="" loading="lazy" src="'+p[5]+'"></span></span><strong>'+p[1]+'</strong>'+(p[3]?'<span class="context">'+p[3]+'</span>':'')+'<svg width="14" height="14" viewBox="0 0 16 16"><path d="M2 14L14 2M3 2H14V13"/></svg></a>').join('')
 for(const image of index.querySelectorAll('.thumb img'))setExhibit(image)
 index.scrollTop=0}}
//__PREVIEW__
//__VIEWER__
if(new URLSearchParams(location.search).get('lights')==='on'&&document.body.classList.contains('dark'))$('#theme').click()
$('#count').textContent=String(N).padStart(2,'0')
if(/^#(?:work\/[a-z0-9-]+|about(?:\/(?:education|faith))?|contact|publications)$/.test(location.hash)){
 const legacy=location.hash.slice(1).replace('about/','about#')
 history.replaceState(null,'','/'+legacy)
}
$('.filters button').click();measure();restoreFiles().finally(syncLocation);window.addEventListener('resize',measure);reduce.addEventListener('change',relax)
