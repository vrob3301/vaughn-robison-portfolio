// Unit vectors keep the entire collection on a single rotating sphere.
// A short rotation about a screen-plane axis brings any project to the pole.
const clamp=(v,lo,hi)=>Math.max(lo,Math.min(hi,v))
function sphere(n){
 const points=Array.from({length:n},(_,i)=>{
   const y=1-2*(i+.5)/n,r=Math.sqrt(1-y*y),a=i*Math.PI*(3-Math.sqrt(5))
   return [r*Math.cos(a),y,r*Math.sin(a)]
 })
 // Walk neighboring points so stepping through the collection feels continuous.
 const ordered=[points.shift()]
 while(points.length){
   const [a,b,c]=ordered.at(-1)
   let score=-Infinity,next=0
   points.forEach(([x,y,z],i)=>{
     const d=a*x+b*y+c*z
     if(d>score){score=d;next=i}
   })
   ordered.push(points.splice(next,1)[0])
 }
 return ordered
}
function rotate(points,u,v,angle){
 const c=Math.cos(angle),s=Math.sin(angle)
 return points.map(([x,y,z])=>{
   const dot=(x*u+y*v)*(1-c)
   return [x*c+v*z*s+u*dot,y*c-u*z*s+v*dot,z*c+(u*y-v*x)*s]
 })
}
function toFront(points,i){
 const [x,y,z]=points[i],r=Math.hypot(x,y)
 return {u:r>1e-6?y/r:0,v:r>1e-6?-x/r:1,angle:Math.atan2(r,z)}
}
function closest(points){
 let near=0
 for(let i=1;i<points.length;i++)if(points[i][2]>points[near][2])near=i
 return near
}

// At rest give distant thumbnails breathing room. While turning they can
// pass naturally behind nearer screens. All tests use projected coordinates.
function distribute(cards,W,H){
 const n=cards.length
 for(let k=0;k<26;k++){
   let worst=0
   for(let i=0;i<n;i++){
     const a=cards[i]
     for(let j=i+1;j<n;j++){
       const b=cards[j],dx=b.x-a.x,dy=b.y-a.y
       const sx=(a.bw+b.bw)*.58,sy=(a.bh+b.bh)*.64
       if(Math.abs(dx)>=sx||Math.abs(dy)>=sy)continue
       const nx=dx/sx,ny=dy/sy,r=Math.pow(nx**4+ny**4,.25)
       if(r>=1)continue
       const shift=(1-r)*.91,share=a.weight/(a.weight+b.weight)
       const x=r<1e-6?sx*shift:dx/r*shift,y=r<1e-6?0:dy/r*shift
       a.x-=x*share;a.y-=y*share
       b.x+=x*(1-share);b.y+=y*(1-share)
       worst=Math.max(worst,shift)
     }
     const ex=Math.max(0,(W-a.bw)*.5),ey=Math.max(0,(H-a.bh)*.5)
     a.x=clamp(a.x,-ex,ex);a.y=clamp(a.y,-ey,ey)
   }
   if(worst<.002)break
 }
}

export function spatialView(count,request,reduce){
 const initial=sphere(count)
 let pose=initial,turn=null,chosen=0,scale=1,target=1,last=0,layout=null
 let gesture=null,offsets=null
 const focalIndex=()=>chosen
 function stopAnimation(){
   turn=null;target=scale
 }
 function focus(i,instant=false){
   const {u,v,angle}=toFront(pose,i)
   chosen=i
   if(instant||reduce.matches||angle<.001){
     pose=rotate(pose,u,v,angle);turn=null;offsets=null;layout=null
   }else{
     turn={u,v,angle,from:pose,start:performance.now(),duration:360+Math.min(320,angle*128),before:offsets,end:rotate(pose,u,v,angle)}
   }
   request()
 }
 function reset(i){
   stopAnimation()
   gesture=null;pose=initial;scale=target=1;last=0
   focus(i,true)
 }
 function setZoom(value,instant=false){
   target=clamp(value,.78,3.15)
   if(instant||reduce.matches)scale=target
   request()
 }
 function begin(x,y){
   stopAnimation()
   gesture={x,y,at:performance.now(),vx:0,vy:0,origin:pose,before:offsets}
 }
 function move(x,y,w,h){
   if(!gesture)return
   const g=gesture,now=performance.now()
   const dx=(x-g.x)/w,dy=(y-g.y)/h,r=Math.hypot(dx,dy)
   if(!r){pose=g.origin;offsets=g.before;chosen=closest(pose);layout=null;request();return}
   const factor=2.5/scale
   pose=rotate(g.origin,-dy/r,dx/r,r*factor)
   const dt=Math.max(8,now-g.at)
   g.vx=clamp(g.vx*.4+.6*(dx-(g.dx||0))*factor/dt,-.008,.008)
   g.vy=clamp(g.vy*.4+.6*(dy-(g.dy||0))*factor/dt,-.008,.008)
   g.dx=dx;g.dy=dy;g.at=now
   offsets=blend(g.before,null,Math.min(1,r*factor*1.85))
   chosen=closest(pose);layout=null;request()
 }
 function finish(cancel=false){
   if(!gesture)return
   const {at,vx,vy}=gesture
   gesture=null
   const speed=Math.hypot(vx,vy)
   let targetPose=pose
   if(!cancel&&!reduce.matches&&performance.now()-at<100&&speed>.0002)
     targetPose=rotate(pose,-vy/speed,vx/speed,Math.min(.64,speed*104))
   focus(closest(targetPose))
 }
 // Resolve overlap only for the destination pose. Blending the resulting
 // offsets avoids neighbors swapping places mid-turn as they pass each other.
 function blend(a,b,t){
   return initial.map((_,i)=>[(a?.[i]?.[0]||0)*(1-t)+(b?.[i]?.[0]||0)*t,
     (a?.[i]?.[1]||0)*(1-t)+(b?.[i]?.[1]||0)*t])
 }
 function advance(now,w,h){
   if(turn){
     const t=reduce.matches?1:clamp((now-turn.start)/turn.duration,0,1)
     const f=t*t*(3-2*t)
     pose=rotate(turn.from,turn.u,turn.v,turn.angle*f)
     if(!turn.after)turn.after=project(turn.end,w,h,true).offsets
     offsets=blend(turn.before,turn.after,f)
     if(t===1)turn=null
     layout=null
   }
   if(scale!==target){
     scale+=(target-scale)*(1-Math.exp(-clamp(now-last,8,36)/85))
     if(Math.abs(target-scale)<.003||reduce.matches)scale=target
   }
   last=now
   if(turn||scale!==target)request()
 }
 function project(points,w,h,settle){
   const top=h<=520?62:Math.max(88,h*.13)
   const bottom=h<=520?h*.66:h*.717
   const mid=(top+bottom)/2,W=w*.935,H=bottom-top
   const size=Math.sqrt(W*H*2.35*.365/count)
   const rx=(W-size*.92)*.47,ry=(H-size*.41)*.47
   const cards=points.map(([x,y,z],i)=>{
     const dist=1-.34*z,pole=Math.max(0,(z-.85)/.15)**2
     const width=size*(1+.48*pole)/dist
     const X=x*rx/dist,Y=y*ry/dist
     return {i,x:X,y:Y,rawX:X,rawY:Y,z,width,
       bw:width*(1-.17*x*x),bh:width/2.35*(1+.12*Math.abs(x)),
       weight:pole>.999?0:1-.55*z,yaw:x*35,pitch:-y*19}
   })
   if(settle)distribute(cards,W,H)
   return {w,h,mid,cards,offsets:settle?cards.map(c=>[c.x-c.rawX,c.y-c.rawY]):offsets}
 }
 function render(w,h,now){
   advance(now,w,h)
   if(!layout||layout.w!==w||layout.h!==h){
     layout=project(pose,w,h,!offsets||(!turn&&!gesture&&(layout?.w!==w||layout?.h!==h)))
     offsets=layout.offsets
   }
   const {mid,cards}=layout
   // Zoom from the optical center. Near screens move faster than the rear.
   const F=Math.max(w*.96,h)
   const items=cards.map(({i,rawX,rawY,z,width,yaw,pitch})=>{
     const distance=1-.34*z
     const magnify=1+(scale-1)*(1+z*.17)
     const k=distance*magnify
     return {i,x:(rawX+offsets[i][0])*k,y:(rawY+offsets[i][1])*k,
       z:(1-distance)*F,width:width*k,yaw,pitch,depth:.115*(1-Math.max(0,(z-.85)/.15))+(1-z)*.176}
   })
   return {items,F,mid,scale}
 }
 return {reset,focus,begin,move,finish,render,setZoom,focalIndex,zoom:()=>target}
}
