// The Donda teaser includes a pillarbox. Apply the same framing to the
// image and its light for WebGL, the index and the no-WebGL fallback.
export const previewInset=key=>key==='donda-sessions' ? 88/940 : 0
export function projection(scene,planes,refresh){
 const canvas=document.createElement('canvas')
 const gl=canvas.getContext('webgl2',{alpha:true,antialias:true,premultipliedAlpha:true,depth:false,powerPreference:'low-power'})
 if(!gl)return null
 const vert=`#version 300 es
 precision highp float;
 in vec2 uv;
 out vec2 plane;
 uniform vec2 viewport;
 uniform vec3 origin;
 uniform vec4 params;
 uniform vec4 rot;
 uniform float bend;
 void main(){
   float width=params.x;
   float height=params.y;
   float focal=params.z;
   float u=uv.x;
   float angle=clamp(u,-.5,.5)*1.15;
   float beyond=u-clamp(u,-.5,.5);
   float curvature=1.-cos(angle);
   float px=mix(u,sin(angle)*.9194+beyond,bend);
   float pz=bend*curvature;
   float py=uv.y*height*(1.+bend*(.54*curvature-.054));
   float x=px*width;
   float y=py*rot.z-pz*width*rot.w;
   float z=py*rot.w+pz*width*rot.z;
   vec3 eye=origin+vec3(x*rot.x+z*rot.y,y,-x*rot.y+z*rot.x);
   float div=1.-eye.z/focal;
   gl_Position=vec4(2.*eye.x/viewport.x, -2.*eye.y/viewport.y+params.w*div,0.,div);
   plane=vec2(u,uv.y);
 }`
 const frag=`#version 300 es
 precision highp float;
 in vec2 plane;
 out vec4 color;
 uniform float bend;
 uniform vec4 params;
 uniform vec4 controls;
 uniform vec4 colors;
 uniform float lift;
 uniform sampler2D image;
 uniform sampler2D movie;
 uniform sampler2D outgoing;
 uniform vec4 dissolve;
 uniform float progress;
 uniform float movieInset;
 vec3 sampleScreen(vec2 p,float lod){
   vec3 still=textureLod(image,p,lod).rgb;
   if(dissolve.w>0.){
     vec2 q=clamp(plane,vec2(-.499),vec2(.499))*dissolve.xy+.5+vec2(0.,dissolve.z);
     float ratio=float(textureSize(outgoing,0).x)/float(textureSize(image,0).x);
     vec3 prior=textureLod(outgoing,q,lod+log2(ratio)).rgb;
     still=mix(still,prior,dissolve.w);
   }
   if(progress<=0.)return still;
   vec2 filmSize=vec2(textureSize(movie,0));
   float relation=(params.x/params.y)/(filmSize.x/filmSize.y);
   vec2 videoUV=clamp(plane,vec2(-.499),vec2(.499))*min(vec2(1.),vec2(relation,1./relation))+.5;
   videoUV=.5+(videoUV-.5)*(1.-2.*movieInset);
   return mix(still,textureLod(movie,videoUV,max(0.,lod-.45)).rgb,progress);
 }
 uniform vec2 crop;uniform float offsetY;
 float luminance(vec3 v){return dot(v,vec3(.2126,.7152,.0722));}
 // Normal CDF. The reference's 10–90% fade is 52px on a 643px-high window.
 float bell(float x){
   x=clamp(x,-4.,4.);
   return .5+.5*tanh(.79788456*x*(1.+.044715*x*x));
 }
 void main(){
   float opacity=controls.x,depth=controls.y,night=controls.z,focus=controls.w;
   vec2 unit=vec2(params.x/params.y,1.);
   vec2 inset=(.5-abs(plane))*unit;
   vec2 grad=fwidth(inset);
   vec2 sigma=sqrt(vec2(.0314*.0314)+.085*grad*grad);
   vec2 z=inset/sigma;
   // Convolve both edges separately. A small correction rounds their intersection
   // like the .08 corner setting on the original 2.39 Fusion rectangle.
   float coverage=bell(z.x)*bell(z.y)*(1.-.37*exp(-.22*dot(z,z)));
   float edge=min(inset.x,inset.y);
   // A rounded contour and two soft falloffs, both fully transparent
   // before the edge of the curved mesh.
   float outD=max(0.,length(max(.085-inset,vec2(0.)))-.085);
   vec2 p=clamp(plane,vec2(-.499),vec2(.499))*crop+.5+vec2(0.,offsetY*(1.-crop.y));
   float size=max(1.,float(textureSize(image,0).x)*crop.x/unit.x);
   float lod=clamp(log2(max(fwidth(p.x)*float(textureSize(image,0).x),1.))-.34,0.,5.);
   vec3 base=colors.rgb;
   float power=(1.-depth*.81)*(.92+.22*lift);
   float haze=(.164*exp(-outD*outD/.012)+.071*exp(-outD*outD/.044))*(1.-smoothstep(.26,.45,outD));
   float spill=haze*power*(1.-coverage)*mix(.43,.92,night);
   if(coverage<.0001&&spill<.00015){color=vec4(0.);return;}
   vec3 wash=sampleScreen(p,log2(size)+log2(.090+outD*.55));
   float l=luminance(wash);
   vec3 tint=clamp(mix(vec3(l),wash,1.32),vec3(.0),vec3(1.));
   vec3 aura=mix(wash,mix(base,tint,.94),night);
   // Block the more distant screens beneath the feather of the near one.
   float block=(1.-coverage-spill)*.50*exp(-20.*outD)*(1.-depth);
   vec3 printColor=vec3(0.);
   if(coverage>.0001){
     float softness=1.-smoothstep(-.022,.076,edge);
     float nearLod=max(lod,log2(size*.020));
     vec3 raw=sampleScreen(p,lod+depth*3.45);
     vec3 local=sampleScreen(p,nearLod+depth*1.35);
     vec3 film=mix(raw,local,.56*softness);
     // Light leaks most at bright details and never forms a uniform outline.
     vec3 bloom=max(vec3(0.),local-.49)*vec3(1.,.78,.56);
     film+=(1.-film)*bloom*(.075+.12*softness);
     printColor=mix(film,base,depth);
   }
   color=vec4(printColor*coverage+aura*spill+base*block,coverage+spill+block)*opacity;
 }
`
 function compile(type,src){let s=gl.createShader(type);gl.shaderSource(s,src);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));return s}
 const program=gl.createProgram();gl.attachShader(program,compile(gl.VERTEX_SHADER,vert));gl.attachShader(program,compile(gl.FRAGMENT_SHADER,frag));gl.linkProgram(program)
 if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program))
 gl.useProgram(program)
 const U=Object.fromEntries(['viewport','origin','params','rot','bend','controls','colors','crop','lift','offsetY','movie','movieInset','progress','outgoing','dissolve'].map(n=>[n,gl.getUniformLocation(program,n)]))
 const videoTexture=gl.createTexture()
 gl.uniform1i(U.movie,1)
 gl.uniform1i(U.outgoing,2)
 gl.activeTexture(gl.TEXTURE1)
 gl.bindTexture(gl.TEXTURE_2D,videoTexture)
 gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,1,1,0,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array(4))
 for(let wrap of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,wrap,gl.CLAMP_TO_EDGE)
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR)
 gl.activeTexture(gl.TEXTURE2);gl.bindTexture(gl.TEXTURE_2D,videoTexture)
 gl.activeTexture(gl.TEXTURE0)
 let uploaded=null,time=-1
 const coords=[]
 for(const i of [-.84,-.65,...Array.from({length:49},(_,i)=>i/48-.5),.65,.84])coords.push(i,-1,i,1)
 gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(coords),gl.STATIC_DRAW)
 let attr=gl.getAttribLocation(program,'uv');gl.enableVertexAttribArray(attr);gl.vertexAttribPointer(attr,2,gl.FLOAT,false,0,0)
 gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA)
 canvas.id='optics';scene.prepend(canvas)
 let ready=false
 Promise.all(planes.map(async pl=>{
   const im=pl.print;await im.decode()
   pl.tex=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,pl.tex)
   gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,im)
   for(let wrap of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,wrap,gl.CLAMP_TO_EDGE)
   gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);gl.generateMipmap(gl.TEXTURE_2D)
   pl.aspect=im.naturalWidth/im.naturalHeight
 })).then(()=>{ready=true;scene.classList.add('lit');refresh()})
 canvas.addEventListener('webglcontextlost',()=>{ready=false;scene.classList.remove('lit');canvas.remove()})
 return (w,h,dy,F,night,list)=>{
   if(!ready)return
   let res=Math.min(devicePixelRatio,2,Math.sqrt(3600000/(w*h)))
   let W=Math.round(w*res),H=Math.round(h*res)
   if(canvas.width!==W||canvas.height!==H){canvas.width=W;canvas.height=H;gl.viewport(0,0,W,H)}
   gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT)
   gl.uniform2f(U.viewport,w,h)
   for(const {i,x,y,z,width,height,yaw,pitch,depth,opacity,zoom,curve,lift,replace,blend} of list.sort((a,b)=>a.z-b.z)){
    if(opacity<.001)continue
    const pl=planes[i],r=width/height/pl.aspect,ry=yaw*Math.PI/180,rx=pitch*Math.PI/180
    const video=pl.movie
    const moving=video&&video.readyState>=2&&video.videoWidth>0
    if(moving&&(video!==uploaded||video.currentTime!==time)){
      gl.activeTexture(gl.TEXTURE1)
      gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,video)
      gl.generateMipmap(gl.TEXTURE_2D)
      gl.activeTexture(gl.TEXTURE0)
      uploaded=video;time=video.currentTime
    }else if(!moving&&uploaded&&!uploaded.isConnected)uploaded=null
    let strength=moving?pl.mix:0
    if(!moving&&pl.fadeFrom>0){
      strength=pl.fadeFrom*Math.max(0,1-(performance.now()-pl.fadeAt)/215)
      if(strength>0)refresh();else pl.fadeFrom=0
    }
    gl.uniform1f(U.progress,strength)
    if(strength>0)gl.uniform1f(U.movieInset,previewInset(pl.el.dataset.key))
    if(blend){
      const prior=planes[replace],aspect=width/height/prior.aspect
      gl.activeTexture(gl.TEXTURE2)
      gl.bindTexture(gl.TEXTURE_2D,prior.tex)
      gl.activeTexture(gl.TEXTURE0)
      gl.uniform4f(U.dissolve,Math.min(1,aspect),Math.min(1,1/aspect),prior.el.dataset.key==='3333'?-.29*(1-Math.min(1,1/aspect)):0,blend)
    }else gl.uniform4f(U.dissolve,1,1,0,0)
    gl.bindTexture(gl.TEXTURE_2D,pl.tex)
    gl.uniform2f(U.crop,Math.min(1,r),Math.min(1,1/r))
    gl.uniform3f(U.origin,x,y,z)
    gl.uniform4f(U.params,width,height,F,-dy*2/h)
    gl.uniform4f(U.rot,Math.cos(ry),Math.sin(ry),Math.cos(rx),Math.sin(rx))
    gl.uniform1f(U.bend,curve)
    gl.uniform4f(U.controls,opacity,depth,+night,zoom)
    gl.uniform4f(U.colors,...(night?[8/255,9/255,12/255]:[242/255,239/255,232/255]),ry)
    gl.uniform1f(U.lift,lift);gl.uniform1f(U.offsetY,pl.el.dataset.key==='3333'?-.29:0.)
    gl.drawArrays(gl.TRIANGLE_STRIP,0,coords.length/2)
   }
 }
}
