import {projection} from './scope.js'
import {spring} from 'motion'
// Keep the archive order independent from the opening film.
const lead=projects.find(p=>p[0]==='in-whose-name')
const pjs=lead?[lead,...projects.filter(p=>p!==lead)]:projects
const $=s=>document.querySelector(s),stage=$('#stage'),field=$('#field'),index=$('#all'),menu=$('#menu'),reduce=matchMedia('(prefers-reduced-motion:reduce)'),fine=matchMedia('(hover:hover) and (pointer:fine)'),N=pjs.length,mod=n=>((n%N)+N)%N,clamp=(x,a,b)=>Math.max(a,Math.min(x,b)),mix=(x,y,t)=>x+(y-x)*t,url=p=>'https://vaughn-robison.com/work/'+p[0]

let w,h,phone,low,selection=-1,mode='front',raf=0,drag=null,skip=false
const axis=()=>({x:0,to:0,anim:null}),spin=axis(),orbit=axis(),zoom=axis(),pan=axis(),rise=axis(),lifts=pjs.map(axis),axes=[spin,orbit,zoom,pan,rise,...lifts]
function hover(i){
 if(i==null||i<0)endPreview()
 else if(!drag)queuePreview(pjs[i],planes[i].el,planes[i])
 for(let j=0;j<N;j++){let t=+(j===i&&mode!=='zoom'&&!reduce.matches);if(lifts[j].to!==t)go(lifts[j],t)}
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
 el.innerHTML='<img class="bloom" alt=""><img class="print" alt=""><div class="veil"><img alt="" class="mist"></div><div class="skin"></div><div class="edge"></div><div class="fog"></div>'
 el.querySelectorAll('img').forEach(im=>{im.src=p[5];im.draggable=false})
 el.setAttribute('aria-label',p[1]);field.append(sh,el)
 tick.innerHTML='<i></i>';tick.title=p[1];tick.setAttribute('aria-label','Show '+p[1]);tick.onclick=e=>pick(i,e.detail===0);$('#ticks').append(tick);el.onclick=e=>{if(e.detail===0&&!drag)openFrame(i,true)}
 return {el,sh,tick,fog:el.querySelector(".fog"),blur:el.querySelector('.mist'),glare:el.querySelector('.skin'),bloom:el.querySelector('.bloom'),print:el.querySelector('.print')}
})
let project;try{project=projection(stage,planes,request)}catch(err){console.warn(err)}
function label(i){
 if(i===selection)return;selection=i
 let p=pjs[i];$('#title').textContent=p[1];$('#detail').textContent=p[3];$('#number').textContent=String(i+1).padStart(2,'0');$('#label').title='Open '+p[1]
 planes.forEach((pl,j)=>pl.tick.setAttribute('aria-pressed',i===j))
}
function measure(){
 w=stage.clientWidth;h=stage.clientHeight;if(!w||!h)return
 phone=w<741&&w/h<1.1;low=h<=690
 const bw=Math.min(w*(phone?.77:.445),h*(low?.56:.745)),bh=bw/2.35
 field.base=bw;field.ht=bh
 for(let pl of planes){for(let node of [pl.sh,pl.el]){Object.assign(node.style,{width:bw+'px',height:bh+'px',left:-bw/2+'px',top:-bh/2+'px'})}}
 paint()
}
function paint(){
 let pos=spin.x,oi=clamp(orbit.x,0,1.02),zi=clamp(zoom.x,0,1.02),a=field.base,b=field.ht
 if(!a)return
 let draws=[];let curr=mod(Math.round(pos));label(curr)
 const wide=Math.min(w*(phone?.32:.295),h*(low?.228:.269)),size=mix(a,wide,oi),persp=mix(phone?1.35:1.83,4.7,oi)*size
 const center=mix(h*(low?.445:phone?.475:.475),h*(low?.566:phone?.59:.62),oi)
 const rx=mix(phone?1.16:1.235,1.28,oi),rz=mix(1.22,.67,oi),drop=mix(phone?.46:.31,1.03,oi)
 field.style.perspective=persp+'px';field.style.transform='translateY('+mix(center-h*.5,-h*(low?.09:.065),zi)+'px)'
 for(const [i,pl] of planes.entries()){
  // Recycle a six-screen ring at the rear, where the incoming and outgoing
  // screens occupy exactly the same position and orientation.
  const rel=mod(i-pos+N/2)-N/2
  if(rel<=-2.60||rel>=3.60){pl.el.hidden=pl.sh.hidden=true;continue}
  pl.el.hidden=pl.sh.hidden=false
  let t=rel*Math.PI/3,c=Math.cos(t),s=Math.sin(t),d=1-c,front=Math.max(0,1-d*2)
  let z=-d*rz*size, x=rx*s*size+pan.x*d*size*.036,y=-d*drop*size+rise.x*d*size*.023
  let yaw=(s*mix(.67,.37,oi)+pan.x*.021)*180/Math.PI, pitch=rise.x*-2.2+oi*20
  let fading=clamp((d-.08)*.48,0,.84)*(1-oi),blur=clamp(d*1.08,0,1)*(1-oi)
  let ratio=size/a,focusScale=Math.min(w*(phone?.94:.87)/a,h*(low?.47:.595)/b)
  ratio=mix(ratio,focusScale,zi)
  let angle=1-zi
  let move='translate3d('+x*angle+'px,'+y*angle+'px,'+z*angle+'px)'
  let visible=clamp(Math.min(rel+2.60,3.60-rel)/.20,0,1)
  const adjacent=Math.acos(clamp(c,-1,1))/(Math.PI/3)
  if(zi>0){visible*=1-clamp((adjacent-.55)*zi*2.35,0,1);move='translate3d('+mix(x,Math.sign(s)*adjacent*w*(phone?1.04:.96),zi)+'px,'+y*angle+'px,'+z*angle+'px)'}
  let {el,sh,glare,bloom,print}=pl
  let lift=lifts[i].x*(1-zi),bend=(1-zi)*(.14+.19*Math.abs(Math.sin(pos*Math.PI))+.23*oi+.08*lift);
  let factor=1+lift*.023
  draws.push({i,x:mix(x,Math.sign(s)*adjacent*w*(phone?1.04:.96),zi),lift,y:y*angle-lift*size*.008,z:z*angle,width:a*ratio*factor,height:b*ratio*factor,yaw:yaw*angle,pitch:pitch*angle,depth:clamp((d-.05)*.43,0,.76)*(1-oi*.94)*(1-zi)*(1-lift*.60),opacity:visible,zoom:zi,curve:bend})
  el.style.transform=move+' rotateY('+yaw*angle+'deg) rotateX('+pitch*angle+'deg) scale('+ratio+')'
  el.style.zIndex=String(1000+Math.round(c*900))
  pl.fog.style.opacity=fading*(1-zi);el.style.opacity=visible;el.style.pointerEvents=visible<.08?'none':'auto'
  pl.blur.style.opacity=blur*(1-zi)
  glare.style.opacity=(.025+.36*Math.abs(s))*(1-zi)
  bloom.style.opacity=(.22+.16*front+.08*lift)*(1-oi*.4)
  sh.style.transform='translate3d('+x+'px,'+(y+size*(b/a*.5+.088))+'px,'+z+'px) scale('+size/a*(1.08-.35*Math.abs(s))+','+size/a*.14+')'
  sh.style.opacity=visible*(1-zi)*(1-oi*.55)*.68
 }
 if(project)project(w,h,mix(center-h*.5,-h*(low?.09:.065),zi),persp,document.body.classList.contains("dark"),draws)
}
function view(v,instant=false){
 mode=v;hover(-1);document.body.classList.toggle("cinema",v==="zoom")
 const large=v==='zoom',top=v==='orbit'
 go(orbit,+top,instant);go(zoom,+large,instant)
 $('#tilt span').textContent=large?'Close':top?'Front':'Orbit'
 $('#tilt').setAttribute('aria-pressed',v!=='front')
 $('#meter').hidden=large
 $('#label').title='Open '+pjs[selection][1]
}
function turn(k,instant=false){hover(-1);go(spin,Math.round(k),instant)}
function pick(i,instant=false){
 const n=Math.round(spin.x),delta=mod(i-n+N/2)-N/2
 turn(n+delta,instant||Math.abs(delta)>3)
}
function openFrame(i,instant=false,snap){
 const from=planes[i].el.getBoundingClientRect()
 pick(i,instant)
 screen(pjs[i],from,false,instant)
 if(snap&&!pjs[i][6].caseStudy&&!instant&&!reduce.matches){
   $('#frame .aperture').append(snap)
   snap.animate([{opacity:1},{opacity:1,offset:.17},{opacity:0}],{duration:420,fill:'both',easing:'ease-out'}).finished.then(()=>snap.remove())
 }
}
function step(k,instant=false){if(active){navigate(k);return}turn(Math.round(spin.to)+k,instant)}
$('#next').onclick=e=>step(1,!e.detail);$('#prev').onclick=e=>step(-1,!e.detail)
$('#label').onclick=e=>openFrame(selection,!e.detail)
$('#tilt').onclick=e=>view(mode==='front'?'orbit':'front',!e.detail)
$('#theme').onclick=()=>{let d=document.body.classList.toggle('dark');$('#theme span').textContent=d?'Lights on':'Lights off';$('#theme').setAttribute('aria-pressed',d);request()}
function relax(){hover(-1);go(pan,0);go(rise,0)}
stage.onpointerdown=e=>{
 if(!e.isPrimary||e.button!==0)return
 let el=e.target.closest('.plate')
 drag={snap:previewStill(el),id:e.pointerId,x:e.clientX,y:e.clientY,origin:spin.x,last:e.clientX,time:e.timeStamp,velocity:0,chosen:el?+el.dataset.i:null,route:null,unit:mode==='zoom'?w*.88:Math.min(field.base*.94,w*.50)}
 stop(spin,spin.x);stage.setPointerCapture(e.pointerId);relax();hover(drag.chosen)
}
stage.onpointermove=e=>{
 if(!drag){
  if(fine.matches&&!reduce.matches&&mode!=='zoom'&&e.pointerType==='mouse'){
    hover(e.target.closest(".plate")?+e.target.closest(".plate").dataset.i:-1);go(pan,(e.clientX/w-.5)*2);go(rise,(e.clientY/h-.5)*2)
  }return
 }
 if(e.pointerId!==drag.id)return
 let dx=e.clientX-drag.x,dy=e.clientY-drag.y
 if(!drag.route&&Math.hypot(dx,dy)>7){hover(-1);drag.route=Math.abs(dx)>Math.abs(dy)*.8?'x':'y';stage.classList.add('grabbing')}
 if(drag.route==='x'){
  let dt=e.timeStamp-drag.time
  if(dt>0){let rate=(drag.last-e.clientX)/(drag.unit*dt);drag.velocity=dt>90?rate:.55*drag.velocity+.45*rate;drag.time=e.timeStamp;drag.last=e.clientX}
  let next=drag.origin-dx/drag.unit;stop(spin,reduce.matches?Math.round(next):next)
 }else if(drag.route==='y'&&mode!=='zoom'&&!reduce.matches){stop(orbit,clamp((mode==='orbit'?1:0)-dy/(h*.36),0,1))}
 request()
}
function release(e){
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
  if(mode==='zoom'){if(Math.abs(dy)>38)view('front')}
  else view(Math.abs(dy)>40?(dy<0?'orbit':'front'):mode)
 }else if(d.chosen!==null){
   // Mobile browsers can retarget the compatibility click to the newly expanded screen.
   // Consume only this tap, never a fresh pointer-down or keyboard activation.
   if(e.pointerType==='touch'||e.pointerType==='pen'){
     const guard=new AbortController(),opts={signal:guard.signal,capture:true,once:true}
     document.addEventListener('click',event=>{
       if(event.detail&&event.target.closest('#viewer')){event.stopImmediatePropagation();event.preventDefault()}
       guard.abort()
     },opts)
     document.addEventListener('pointerdown',()=>guard.abort(),opts)
     setTimeout(()=>guard.abort(),600)
   }
   openFrame(d.chosen,false,d.snap)
 }
 else{turn(spin.x);if(mode==='zoom')view('front')}
}
stage.onpointerup=stage.onpointercancel=stage.onlostpointercapture=release
stage.onpointerleave=()=>{if(!drag)relax()}
let wheelLast=0,dist=0,latched=false
stage.addEventListener('wheel',e=>{
 if(e.ctrlKey||drag||active)return;e.preventDefault()
 let delta=Math.abs(e.deltaX)>Math.abs(e.deltaY)?e.deltaX:e.deltaY
 if(e.timeStamp-wheelLast>135||delta*dist<0){dist=0;latched=false}
 wheelLast=e.timeStamp;dist+=delta*(e.deltaMode?30:1)
 if(!latched&&Math.abs(dist)>20){step(Math.sign(dist));latched=true}
},{passive:false})
function list(show){endPreview();document.body.classList.toggle("listing",show);index.hidden=!show;$('#gallery').hidden=show;menu.setAttribute('aria-expanded',show);menu.innerHTML=show?'Close <span>×</span>':'Index <span>+</span>';if(show){index.scrollTop=0;relax()}else measure()}
menu.onclick=()=>{if(!biography.hidden){replaceBio();if(active)shut(false,true);list(true);return}if(active){shut(false,true);list(true)}else list(index.hidden)};$('#home').onclick=e=>{if(e.metaKey||e.ctrlKey||e.shiftKey||e.altKey)return;e.preventDefault();if(!biography.hidden)replaceBio();if(active)shut(false,true);list(false);turn(Math.round(spin.x/N)*N,!e.detail);view('front',!e.detail)}
document.onkeydown=e=>{if(e.altKey||e.metaKey||e.ctrlKey)return
 if(!biography.hidden){if(e.key==='Escape')exitBio();return}
 if(active){if(!dialog.open&&playerKeys(e))return;if(e.key==='Escape'){if(dialog.open)dialog.close();else if(reading)notes(false);else shut()}else if(!e.target.closest('video,input')){if(e.key==='ArrowLeft')dialog.open?picture(photoIndex-1):navigate(-1);if(e.key==='ArrowRight')dialog.open?picture(photoIndex+1):navigate(1)}return}
 if(e.key==='Escape'){endPreview();if(!index.hidden){list(false);menu.focus()}else view('front',true)}
 if(!index.hidden||drag)return
 if(e.key==='ArrowRight'||e.key==='ArrowLeft'){e.preventDefault();step(e.key==='ArrowRight'?1:-1,true)}
 if(e.key==='ArrowUp'||e.key==='ArrowDown'){e.preventDefault();view(e.key==='ArrowUp'?'orbit':'front',true)}
}
for(let name of ['All','Film','Music','Commercial','Live','Design']){
 let f=document.createElement('button');f.textContent=name;$('.filters').append(f);f.onclick=()=>{endPreview();
 document.querySelectorAll('.filters button').forEach(b=>b.setAttribute('aria-pressed',b===f))
 $('#rows').innerHTML=projects.map((p,i)=>name==='All'||p[2]===name?'<a class="row" data-key="'+p[0]+'" href="/work/'+p[0]+'"><span class="mono">'+String(i+1).padStart(2,'0')+'</span><span class="thumb"><img alt="" loading="lazy" src="'+p[5]+'"></span><strong>'+p[1]+'</strong><span class="context">'+p[3]+'</span><svg width="14" height="14" viewBox="0 0 16 16"><path d="M2 14L14 2M3 2H14V13"/></svg></a>':'').join('')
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
