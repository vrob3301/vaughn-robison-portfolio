// Optical edge profile shared with the carousel. Cache by shape, independent
// of device pixel ratio. Only the opacity mask is rasterized, never the movie.
const masks=new Map()
function windowMask(w,h){
 const aspect=Math.min(6,Math.max(1/6,w/h))
 const width=Math.round(160*Math.max(1,aspect)),height=Math.round(160*Math.max(1,1/aspect))
 const key=width+'x'+height
 if(masks.has(key))return masks.get(key)
 const c=document.createElement('canvas')
 c.width=width;c.height=height
 const ctx=c.getContext('2d'),out=ctx.createImageData(width,height)
 // Gently taper the frame inside the original picture. No zoom or crop.
 const sigma=3.22+.68*Math.min(1,(Math.max(aspect,1/aspect)-1)*1.8), inset=1.94*sigma
 function axis(length){
   return Array.from({length},(_,i)=>{
     const z=(Math.min(i,length-1-i)-inset)/sigma
     const a=.5+.5*Math.tanh(.79788456*z*(1+.044715*z*z))
     return {alpha:Math.max(0,(a-.026)/.974),corner:Math.exp(-.22*z*z)}
   })
 }
 const x=axis(width),y=axis(height)
 for(let j=0,k=3;j<height;j++)for(let i=0;i<width;i++,k+=4)
    out.data[k]=255*x[i].alpha*y[j].alpha*(1-.37*x[i].corner*y[j].corner)
 ctx.putImageData(out,0,0)
 const url='url("'+c.toDataURL()+'")'
 if(masks.size>48)masks.delete(masks.keys().next().value)
 masks.set(key,url)
 return url
}
function fitWindow(el,w,h){
 if(w<2||h<2)return
 el.style.setProperty('--window',windowMask(w,h))
 el.parentElement.style.setProperty('--short',Math.min(w,h)+'px')
}
const artSize=new ResizeObserver(entries=>{
 for(const {target,contentRect:{width,height}} of entries)fitWindow(target,width,height)
})
function setExhibit(image){
 // Project-relative paths only. Allow the original lazy image to load first.
 const spill=()=>image.parentElement?.style.setProperty('--image','url("'+image.src+'")')
 if(image.complete&&image.naturalWidth)spill()
 else image.onload=spill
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
// Extend the outside 4% of each side into a low-res light field.
// A blue backdrop with a red subject should cast blue, without a red border.
const sample=document.createElement('canvas')
sample.width=sample.height=64
const colors=sample.getContext('2d',{alpha:false})
function paintSpill(video,ctx,instant){
 colors.drawImage(video,0,0,64,64)
 ctx.globalAlpha=instant?1:.61
 // Each stretch is drawn once, with no overlap on animated frames.
 const a=[[1,2,0,13],[3,58,13,38],[61,2,51,13]]
 for(const [x,w,dx,dw] of a)for(const [y,h,dy,dh] of a)
   ctx.drawImage(sample,x,y,w,h,dx,dy,dw,dh)
 ctx.globalAlpha=1
}
function pressCredit(ctx){
 const {png,width}=pressMarks[ctx.sourceLabel]
 const label=esc(ctx.sourceLabel)
 return '<aside><p>'+esc(ctx.text)+'</p><a class="press" href="'+esc(ctx.sourceUrl)+'" target="_blank" rel="noopener noreferrer" aria-label="'+label+' (opens in a new tab)" title="'+label+'"><img alt="'+label+'" width="'+width+'" src="'+png+'"></a></aside>'
}
