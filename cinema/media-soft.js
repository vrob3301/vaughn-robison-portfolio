// Signed distance in units of the shorter side. The glow and the picture
// follow the same rounded contour, even when switching aspect ratios.
function edgeDistance(x,y,w,h,r=.108){
 const dx=Math.abs(x-w/2)-w/2+r,dy=Math.abs(y-h/2)-h/2+r
 return r-Math.hypot(Math.max(0,dx),Math.max(0,dy))-Math.min(0,Math.max(dx,dy))
}
const masks=new Map()
function windowMask(w,h,softness=1){
 const aspect=Math.min(6,Math.max(1/6,w/h))
 const width=Math.round(160*Math.max(1,aspect)),height=Math.round(160*Math.max(1,1/aspect))
 const key=width+'x'+height+'@'+softness
 if(masks.has(key))return masks.get(key)
 const c=document.createElement('canvas')
 c.width=width;c.height=height
 const ctx=c.getContext('2d'),out=ctx.createImageData(width,height)
 // Smooth falloff with a flat derivative at both ends and no crop or scaling.
 for(let y=0,k=3;y<height;y++)for(let x=0;x<width;x++,k+=4){
   const d=edgeDistance((x+.5)/160,(y+.5)/160,width/160,height/160,.108*softness)
   const a=clamp((d/softness-.002)/.096,0,1)
   out.data[k]=255*a*a*(3-2*a)
 }
 ctx.putImageData(out,0,0)
 const url='url("'+c.toDataURL()+'")'
 if(masks.size>48)masks.delete(masks.keys().next().value)
 masks.set(key,url)
 return url
}
function fitWindow(el,w,h){
 if(w<2||h<2)return
 if(el.parentElement.classList.contains('g-picture')||el.closest('#lightbox.artFull')){
   fitCover(el,w,h)
   return
 }
 el.style.setProperty('--window',windowMask(w,h))
 el.parentElement.style.setProperty('--short',Math.min(w,h)+'px')
}
const artSize=new ResizeObserver(entries=>{
 for(const {target,contentRect:{width,height}} of entries)fitWindow(target,width,height)
})
// Social formats share one object-fit:contain box. Keep the halo on the
// actual print, even on the tall Story and the wide header.
function fitCover(img,w,h){
 if(!img.naturalWidth||!w||!h)return
 const holder=img.parentElement,scale=Math.min(w/img.naturalWidth,h/img.naturalHeight)
 const width=img.naturalWidth*scale,height=img.naturalHeight*scale
 holder.style.setProperty('--art-width',width+'px')
 holder.style.setProperty('--art-height',height+'px')
 holder.style.setProperty('--short',Math.min(width,height)+'px')
 if(holder.classList.contains('g-picture')){
   // Allow for the type that runs almost to the edge of the tour posters.
   const softness=holder.closest('.cb-pages') ? .16 : holder.dataset.art<2 ? .72 : .32
   img.style.setProperty('--window',windowMask(width,height,softness))
 }
}
function setExhibit(image){
 // Project-relative paths only. Allow the original lazy image to load first.
 const spill=()=>{
   if(!image.isConnected||!image.naturalWidth)return
   // Reuse the browser's selected srcset asset, including on retina displays.
   const holder=image.closest('.thumb')||image.parentElement
   holder.style.setProperty('--image','url("'+(image.currentSrc||image.src)+'")')
   if(image.closest('.g-picture,#lightbox.artFull'))fitCover(image,image.clientWidth,image.clientHeight)
 }
 image.onload=spill
 if(image.complete&&image.naturalWidth)spill()
}
function prepareArt(){
 artSize.disconnect()
 artSize.observe($('#frame .aperture'))
 artSize.observe($('#lightbox img'))
 for(const img of document.querySelectorAll('#galleryItems img')){
   artSize.observe(img)
   setExhibit(img)
 }
}
// Render the spill with transparent pixels all the way out to the perimeter.
// A variable blur on an opaque video layer can expose the layer's bounds in Safari.
const tint=document.createElement('canvas'),falloff=document.createElement('canvas')
const colors=tint.getContext('2d',{alpha:false})
const feather=falloff.getContext('2d')
const softened=document.createElement('canvas')
const downsample=softened.getContext('2d',{alpha:false})
// Align the on-page aperture and light with the picture inside the
// vertical Donda trailer. Keep the original file intact for fullscreen.
const filmInsets={'donda-sessions':[66/760,398/1350]}
const fullPicture=[0,0]
let columns,rows
const strips=(pixels,size,pad)=>[[0,1,0,pad],[0,pixels,pad,size],[pixels-1,1,pad+size,pad]]
function paintSpill(video,ctx,[u,v]=fullPicture){
 const aspect=video.videoWidth*(1-2*u)/(video.videoHeight*(1-2*v))
 if(!Number.isFinite(aspect)||!aspect)return
 const w=Math.round(100*Math.max(1,aspect)),h=Math.round(100*Math.max(1,1/aspect))
 const pad=36,W=w+2*pad,H=h+2*pad
 // The player and hover previews share the sampler but own separate output surfaces.
 if(ctx.canvas.width!==W||ctx.canvas.height!==H){
   ctx.canvas.width=W;ctx.canvas.height=H
 }
 if(falloff.width!==W||falloff.height!==H){
   falloff.width=W;falloff.height=H
   tint.width=Math.round(w/10);tint.height=Math.round(h/10)
   const alpha=feather.createImageData(W,H)
   for(let y=0,k=3;y<H;y++)for(let x=0;x<W;x++,k+=4){
     const d=edgeDistance((x+.5-pad)/100,(y+.5-pad)/100,w/100,h/100)
     const t=Math.max(0,.04-d),end=clamp((d+.354)/.12,0,1)
     const haze=.68*Math.exp(-t*t/.012)+.32*Math.exp(-t*t/.044)
     alpha.data[k]=255*haze*end*end*(3-2*end)
   }
   feather.putImageData(alpha,0,0)
   softened.width=tint.width*4;softened.height=tint.height*4
   columns=strips(tint.width,w,pad);rows=strips(tint.height,h,pad)
   downsample.imageSmoothingQuality='high'
   colors.imageSmoothingQuality='high'
 }
 // Soften spatially, never across time. A hard cut replaces every sample,
 // including the outermost color, with no trace of the previous scene.
 const x=u*video.videoWidth,y=v*video.videoHeight
 downsample.drawImage(video,x,y,video.videoWidth-2*x,video.videoHeight-2*y,0,0,softened.width,softened.height)
 colors.drawImage(softened,0,0,tint.width,tint.height)
 ctx.clearRect(0,0,W,H)
 // Extend the outer texels so that bright subjects don't color the opposite edge.
 for(const [x,sw,left,dw] of columns)for(const [y,sh,top,dh] of rows)
   ctx.drawImage(tint,x,y,sw,sh,left,top,dw,dh)
 ctx.globalCompositeOperation='destination-in'
 ctx.drawImage(falloff,0,0)
 ctx.globalCompositeOperation='source-over'
}
function pressCredit(ctx){
 const {png,width}=pressMarks[ctx.sourceLabel]
 const label=esc(ctx.sourceLabel)
 const mark='<img alt="'+label+'" width="'+width+'" src="'+png+'">'
 const credit=ctx.sourceUrl
   ? '<a class="press" href="'+esc(ctx.sourceUrl)+'" target="_blank" rel="noopener noreferrer" aria-label="'+label+' (opens in a new tab)" title="'+label+'">'+mark+'</a>'
   : '<span class="press">'+mark+'</span>'
 return '<aside><p>'+esc(ctx.text)+'</p>'+credit+'</aside>'
}
